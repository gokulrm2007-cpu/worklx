const crypto = require('crypto');
const Razorpay = require('razorpay');

const hasRazorpayKeys = () =>
  Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

const isMockModeAllowed = () => {
  if (hasRazorpayKeys()) return false;
  return String(process.env.ENABLE_MOCK_PAYMENTS || 'true').toLowerCase() === 'true';
};

const getMockSecret = () =>
  process.env.MOCK_PAYMENT_SECRET ||
  process.env.JWT_ACCESS_SECRET ||
  'worklx_test_mode_hmac_secret';

const getRazorpayClient = () => {
  if (!hasRazorpayKeys()) return null;
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
};

const timingSafeMatch = (expected, actual) => {
  if (!expected || !actual) return false;
  const bufA = Buffer.from(String(expected));
  const bufB = Buffer.from(String(actual));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
};

const createOrder = async ({ amountInr, receipt, notes = {}, preferredMode }) => {
  const amountPaise = Math.round(Number(amountInr) * 100);
  const useMock = preferredMode === 'mock_test' || !hasRazorpayKeys();

  if (useMock) {
    if (process.env.NODE_ENV === 'production' && !isMockModeAllowed() && String(process.env.ENABLE_MOCK_PAYMENTS).toLowerCase() !== 'true') {
      throw Object.assign(new Error('Razorpay payment gateway is not configured.'), { statusCode: 503 });
    }
    const orderId = `order_test_${crypto.randomBytes(8).toString('hex')}`;
    return {
      orderId,
      amount: amountPaise,
      currency: 'INR',
      mode: 'mock_test',
      keyId: null,
      notice: 'TEST MODE: Simulated checkout. No real money is charged.',
    };
  }

  const client = getRazorpayClient();
  const order = await client.orders.create({
    amount: amountPaise,
    currency: 'INR',
    receipt: String(receipt).slice(0, 40),
    notes,
  });

  return {
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
    mode: 'razorpay',
    keyId: process.env.RAZORPAY_KEY_ID,
  };
};

// Generates a server-side signed token for TEST MODE verification (so frontend cannot fake arbitrary signatures)
const signMockPayment = (orderId, paymentId) =>
  crypto.createHmac('sha256', getMockSecret()).update(`${orderId}|${paymentId}`).digest('hex');

const verifySignature = ({ mode, orderId, paymentId, signature }) => {
  if (mode === 'mock_test') {
    const expected = signMockPayment(orderId, paymentId);
    return timingSafeMatch(expected, signature);
  }

  if (!hasRazorpayKeys()) return false;
  const expected = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  return timingSafeMatch(expected, signature);
};

const verifyWebhookSignature = (rawBody, signature) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !signature) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  return timingSafeMatch(expected, signature);
};

const refundPayment = async ({ mode, paymentId, amountInr, notes = {} }) => {
  if (mode === 'mock_test') {
    return {
      refundId: `rfnd_test_${crypto.randomBytes(6).toString('hex')}`,
      status: 'processed',
      mode: 'mock_test',
    };
  }
  const client = getRazorpayClient();
  if (!client) {
    throw Object.assign(new Error('Razorpay is not configured for refunds.'), { statusCode: 503 });
  }
  const refund = await client.payments.refund(paymentId, {
    amount: Math.round(Number(amountInr) * 100),
    notes,
  });
  return {
    refundId: refund.id,
    status: refund.status,
    mode: 'razorpay',
  };
};

module.exports = {
  hasRazorpayKeys,
  isMockModeAllowed,
  createOrder,
  signMockPayment,
  verifySignature,
  verifyWebhookSignature,
  refundPayment,
};
