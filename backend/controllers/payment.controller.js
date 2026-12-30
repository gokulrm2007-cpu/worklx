const crypto = require('crypto');
const { sequelize, Booking, BookingStatusHistory, Payment, WorkerProfile, User } = require('../models');
const paymentService = require('../services/payment.service');
const { notify } = require('../services/notification.service');
const { generateTransactionId, asyncHandler } = require('../utils/helpers');

// POST /api/payments/create-order
const createOrder = asyncHandler(async (req, res) => {
  const { booking_id, payment_method, preferred_mode } = req.body;
  const booking = await Booking.findByPk(booking_id);
  if (!booking) return res.status(404).json({ success: false, message: 'Booking not found.' });

  if (booking.seeker_id !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Only the booking customer can pay for this booking.' });
  }
  if (booking.payment_status === 'paid') {
    return res.status(400).json({ success: false, message: 'This booking is already paid.' });
  }
  if (['Cancelled', 'Rejected'].includes(booking.status)) {
    return res.status(400).json({ success: false, message: 'Cannot pay for a cancelled or rejected booking.' });
  }

  // Always compute amount server-side from persisted booking
  const amount = Number(booking.total_amount);
  const platformFee = Number((Number(booking.service_fee) + Number(booking.platform_commission)).toFixed(2));
  const workerPayout = Number(Math.max(0, amount - platformFee).toFixed(2));

  const order = await paymentService.createOrder({
    amountInr: amount,
    receipt: booking.booking_code,
    notes: { bookingId: String(booking.id), bookingCode: booking.booking_code },
    preferredMode: preferred_mode,
  });

  const payment = await Payment.create({
    booking_id: booking.id,
    seeker_id: booking.seeker_id,
    worker_user_id: booking.worker_user_id,
    amount,
    currency: order.currency || 'INR',
    platform_fee: platformFee,
    worker_payout: workerPayout,
    payment_mode: order.mode,
    payment_method: order.mode === 'mock_test' ? 'test_mode' : payment_method || 'razorpay',
    razorpay_order_id: order.orderId,
    transaction_id: generateTransactionId(order.mode === 'mock_test' ? 'TEST' : 'TXN'),
    status: 'created',
    metadata: {
      booking_code: booking.booking_code,
      mode: order.mode,
      isTestMode: order.mode === 'mock_test',
    },
  });

  await booking.update({ payment_status: 'pending' });

  // For TEST MODE only, generate a signed simulated payment payload so backend still verifies HMAC signature!
  let mockCheckoutPayload = null;
  if (order.mode === 'mock_test') {
    const simulatedPaymentId = `pay_test_${crypto.randomBytes(6).toString('hex')}`;
    const simulatedSignature = paymentService.signMockPayment(order.orderId, simulatedPaymentId);
    mockCheckoutPayload = {
      razorpay_order_id: order.orderId,
      razorpay_payment_id: simulatedPaymentId,
      razorpay_signature: simulatedSignature,
      warning: 'TEST MODE ONLY — Simulated payment. No real money is charged.',
    };
  }

  res.status(201).json({
    success: true,
    order,
    payment: {
      id: payment.id,
      transaction_id: payment.transaction_id,
      amount: payment.amount,
      currency: payment.currency,
      platform_fee: payment.platform_fee,
      worker_payout: payment.worker_payout,
      payment_mode: payment.payment_mode,
      status: payment.status,
    },
    ...(mockCheckoutPayload ? { mockCheckoutPayload } : {}),
  });
});

// POST /api/payments/verify
const verifyPayment = asyncHandler(async (req, res) => {
  const {
    payment_id,
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    payment_method,
    simulate_failure,
  } = req.body;

  const payment = payment_id
    ? await Payment.findByPk(payment_id)
    : await Payment.findOne({ where: { razorpay_order_id } });

  if (!payment) return res.status(404).json({ success: false, message: 'Payment record not found.' });
  if (payment.seeker_id !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Not authorized to verify this payment.' });
  }
  if (payment.status === 'paid') {
    return res.json({ success: true, message: 'Payment already verified.', payment });
  }

  if (simulate_failure && payment.payment_mode === 'mock_test') {
    await payment.update({ status: 'failed', failure_reason: 'Simulated payment failure (TEST MODE)' });
    await Booking.update({ payment_status: 'failed' }, { where: { id: payment.booking_id } });
    return res.status(400).json({ success: false, message: 'Payment failed (TEST MODE simulation).' });
  }

  // Strictly verify cryptographic HMAC-SHA256 signature on backend
  const isValid = paymentService.verifySignature({
    mode: payment.payment_mode,
    orderId: payment.razorpay_order_id,
    paymentId: razorpay_payment_id,
    signature: razorpay_signature,
  });

  if (!isValid) {
    await payment.update({
      status: 'failed',
      failure_reason: 'Invalid payment signature verification failed.',
    });
    await Booking.update({ payment_status: 'failed' }, { where: { id: payment.booking_id } });
    return res.status(400).json({
      success: false,
      message: 'Payment signature verification failed. Transaction rejected for security.',
    });
  }

  const booking = await Booking.findByPk(payment.booking_id);

  await sequelize.transaction(async (t) => {
    await payment.update(
      {
        status: 'paid',
        razorpay_payment_id,
        razorpay_signature,
        payment_method: payment_method || payment.payment_method,
      },
      { transaction: t }
    );

    if (booking) {
      const prevStatus = booking.status;
      const nextStatus = ['Pending', 'Accepted'].includes(booking.status) ? 'Confirmed' : booking.status;
      await booking.update({ payment_status: 'paid', status: nextStatus }, { transaction: t });

      if (nextStatus !== prevStatus) {
        await BookingStatusHistory.create(
          {
            booking_id: booking.id,
            from_status: prevStatus,
            to_status: nextStatus,
            changed_by: req.user.id,
            note: `Payment verified (${payment.payment_mode === 'mock_test' ? 'TEST MODE' : 'Razorpay'})`,
          },
          { transaction: t }
        );
      }

      await WorkerProfile.increment('total_earnings', {
        by: Number(payment.worker_payout),
        where: { id: booking.worker_profile_id },
        transaction: t,
      });
    }
  });

  if (booking) {
    const modeLabel = payment.payment_mode === 'mock_test' ? ' (TEST MODE)' : '';
    notify({
      userId: booking.seeker_id,
      type: 'payment_success',
      title: `Payment Successful${modeLabel}`,
      message: `Payment of ₹${Number(payment.amount).toFixed(2)} for ${booking.booking_code} is confirmed. Receipt: ${payment.transaction_id}`,
      link: `/bookings/${booking.id}`,
      data: { paymentId: payment.id, transactionId: payment.transaction_id },
      email: true,
    }).catch(() => {});

    notify({
      userId: booking.worker_user_id,
      type: 'payment_received',
      title: `Booking Paid${modeLabel}`,
      message: `Customer completed payment for ${booking.booking_code}. Your estimated payout: ₹${Number(payment.worker_payout).toFixed(2)}.`,
      link: '/worker/earnings',
      data: { bookingId: booking.id },
      email: true,
    }).catch(() => {});
  }

  res.json({
    success: true,
    message:
      payment.payment_mode === 'mock_test'
        ? 'TEST MODE payment verified successfully (no real money charged).'
        : 'Payment verified and confirmed!',
    payment,
  });
});

// GET /api/payments/history
const getPaymentHistory = asyncHandler(async (req, res) => {
  const where = {};
  if (req.user.role === 'seeker') where.seeker_id = req.user.id;
  else if (req.user.role === 'worker') where.worker_user_id = req.user.id;

  const payments = await Payment.findAll({
    where,
    include: [
      { model: Booking, as: 'booking', attributes: ['id', 'booking_code', 'service_title', 'booking_date', 'status'] },
      { model: User, as: 'seeker', attributes: ['id', 'full_name', 'email'] },
      { model: User, as: 'workerUser', attributes: ['id', 'full_name', 'email'] },
    ],
    order: [['created_at', 'DESC']],
  });

  res.json({ success: true, payments });
});

// GET /api/payments/:id/receipt
const getReceipt = asyncHandler(async (req, res) => {
  const payment = await Payment.findByPk(req.params.id, {
    include: [
      { model: Booking, as: 'booking' },
      { model: User, as: 'seeker', attributes: ['id', 'full_name', 'email', 'phone', 'city'] },
      { model: User, as: 'workerUser', attributes: ['id', 'full_name', 'email', 'phone', 'city'] },
    ],
  });
  if (!payment) return res.status(404).json({ success: false, message: 'Receipt not found.' });
  if (
    req.user.role !== 'admin' &&
    payment.seeker_id !== req.user.id &&
    payment.worker_user_id !== req.user.id
  ) {
    return res.status(403).json({ success: false, message: 'Not authorized to view this receipt.' });
  }
  res.json({ success: true, receipt: payment });
});

// POST /api/payments/webhook (Razorpay server-to-server webhook)
const handleWebhook = asyncHandler(async (req, res) => {
  const signature = req.headers['x-razorpay-signature'];
  const rawBody = req.rawBody || JSON.stringify(req.body);
  if (!paymentService.verifyWebhookSignature(rawBody, signature)) {
    return res.status(400).json({ success: false, message: 'Invalid webhook signature.' });
  }

  const event = req.body?.event;
  const entity = req.body?.payload?.payment?.entity;

  if (entity?.order_id) {
    const payment = await Payment.findOne({ where: { razorpay_order_id: entity.order_id } });
    if (payment) {
      if (event === 'payment.captured' && payment.status !== 'paid') {
        await payment.update({ status: 'paid', razorpay_payment_id: entity.id });
        await Booking.update({ payment_status: 'paid', status: 'Confirmed' }, { where: { id: payment.booking_id } });
      } else if (event === 'payment.failed' && payment.status !== 'paid') {
        await payment.update({ status: 'failed', failure_reason: entity.error_description || 'Payment failed' });
        await Booking.update({ payment_status: 'failed' }, { where: { id: payment.booking_id } });
      }
    }
  }

  res.json({ received: true });
});

// POST /api/payments/:id/refund (Admin only)
const refundPayment = asyncHandler(async (req, res) => {
  const payment = await Payment.findByPk(req.params.id);
  if (!payment) return res.status(404).json({ success: false, message: 'Payment not found.' });
  if (payment.status !== 'paid') {
    return res.status(400).json({ success: false, message: 'Only paid transactions can be refunded.' });
  }

  const refund = await paymentService.refundPayment({
    mode: payment.payment_mode,
    paymentId: payment.razorpay_payment_id,
    amountInr: payment.amount,
    notes: { reason: req.body.reason || 'Admin refund' },
  });

  await sequelize.transaction(async (t) => {
    await payment.update(
      {
        status: 'refunded',
        refund_id: refund.refundId,
        refund_reason: req.body.reason || 'Refunded by administrator',
        refunded_at: new Date(),
      },
      { transaction: t }
    );
    await Booking.update({ payment_status: 'refunded' }, { where: { id: payment.booking_id }, transaction: t });
  });

  notify({
    userId: payment.seeker_id,
    type: 'payment_refunded',
    title: 'Refund Initiated',
    message: `A refund of ₹${Number(payment.amount).toFixed(2)} (${refund.refundId}) has been processed.`,
    link: '/payments',
    email: true,
  }).catch(() => {});

  res.json({ success: true, message: 'Refund processed successfully.', payment });
});

module.exports = {
  createOrder,
  verifyPayment,
  getPaymentHistory,
  getReceipt,
  handleWebhook,
  refundPayment,
};
