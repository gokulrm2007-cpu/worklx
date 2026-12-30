const { Op } = require('sequelize');
const {
  sequelize,
  Booking,
  BookingStatusHistory,
  WorkerProfile,
  WorkerService,
  ServiceCategory,
  User,
  Conversation,
  Review,
  WorkerLocation,
  Dispute,
  Payment,
} = require('../models');
const { notify, getIO } = require('../services/notification.service');
const { getFeeConfig } = require('../utils/settings');
const {
  generateBookingCode,
  sanitizeText,
  timeToMinutes,
  minutesToTime,
  haversineKm,
  getPagination,
  asyncHandler,
} = require('../utils/helpers');

const BOOKING_INCLUDE = [
  { model: User, as: 'seeker', attributes: ['id', 'full_name', 'email', 'phone', 'avatar_url', 'city'] },
  { model: User, as: 'workerUser', attributes: ['id', 'full_name', 'email', 'phone', 'avatar_url', 'city'] },
  {
    model: WorkerProfile,
    as: 'workerProfile',
    attributes: ['id', 'headline', 'hourly_rate', 'avg_rating', 'is_verified', 'latitude', 'longitude', 'city'],
  },
  { model: ServiceCategory, as: 'category', attributes: ['id', 'name', 'slug', 'icon'] },
  { model: Review, as: 'review', required: false },
  { model: Conversation, as: 'conversation', attributes: ['id'], required: false },
];

const canAccessBooking = (booking, user) =>
  user.role === 'admin' || booking.seeker_id === user.id || booking.worker_user_id === user.id;

// POST /api/bookings (Seeker creates booking)
const createBooking = asyncHandler(async (req, res) => {
  const {
    worker_profile_id,
    service_id,
    service_title,
    booking_date,
    start_time,
    duration_hours,
    service_address,
    latitude,
    longitude,
    instructions,
  } = req.body;

  const duration = Math.min(12, Math.max(1, Number(duration_hours || 2)));
  const startMins = timeToMinutes(start_time);
  const endMins = startMins + Math.round(duration * 60);
  const end_time = minutesToTime(endMins);

  const feeConfig = await getFeeConfig();

  const transaction = await sequelize.transaction();
  let booking;
  let conversation;
  let worker;

  try {
    worker = await WorkerProfile.findByPk(worker_profile_id, { transaction });
    if (!worker) {
      await transaction.rollback();
      return res.status(404).json({ success: false, message: 'Selected worker not found.' });
    }
    if (worker.user_id === req.user.id) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: 'You cannot book your own profile.' });
    }
    if (worker.approval_status !== 'approved') {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: 'This worker is not yet approved for bookings.' });
    }
    if (!worker.is_available) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: 'This worker is currently unavailable.' });
    }

    // Prevent overlapping active bookings on the same date
    const existingSameDay = await Booking.findAll({
      where: {
        worker_profile_id: worker.id,
        booking_date,
        status: { [Op.in]: ['Pending', 'Accepted', 'Confirmed', 'In Progress'] },
      },
      transaction,
    });

    const hasOverlap = existingSameDay.some((b) => {
      const bStart = timeToMinutes(b.start_time);
      const bEnd = timeToMinutes(b.end_time);
      return startMins < bEnd && endMins > bStart;
    });

    if (hasOverlap) {
      await transaction.rollback();
      return res.status(409).json({
        success: false,
        message: 'This time slot overlaps with an existing booking for the worker. Please pick another time.',
      });
    }

    let resolvedTitle = sanitizeText(service_title || 'General Service');
    let hourlyRate = Number(worker.hourly_rate);
    let subtotal = Number((hourlyRate * duration).toFixed(2));
    let resolvedServiceId = null;

    if (service_id) {
      const svc = await WorkerService.findOne({
        where: { id: service_id, worker_profile_id: worker.id, is_active: true },
        transaction,
      });
      if (svc) {
        resolvedServiceId = svc.id;
        resolvedTitle = svc.title;
        if (svc.pricing_type === 'fixed') {
          subtotal = Number(svc.price);
          hourlyRate = Number((subtotal / duration).toFixed(2));
        } else {
          hourlyRate = Number(svc.price);
          subtotal = Number((hourlyRate * duration).toFixed(2));
        }
      }
    }

    const serviceFee = Number(feeConfig.serviceFeeFlat.toFixed(2));
    const commission = Number(((subtotal * feeConfig.commissionPercent) / 100).toFixed(2));
    const totalAmount = Number((subtotal + serviceFee).toFixed(2));

    booking = await Booking.create(
      {
        booking_code: generateBookingCode(),
        seeker_id: req.user.id,
        worker_profile_id: worker.id,
        worker_user_id: worker.user_id,
        category_id: worker.category_id,
        service_id: resolvedServiceId,
        service_title: resolvedTitle,
        booking_date,
        start_time,
        end_time,
        duration_hours: duration,
        service_address: sanitizeText(service_address),
        latitude: latitude !== undefined && latitude !== '' ? Number(latitude) : null,
        longitude: longitude !== undefined && longitude !== '' ? Number(longitude) : null,
        instructions: sanitizeText(instructions || ''),
        hourly_rate: hourlyRate,
        subtotal,
        service_fee: serviceFee,
        platform_commission: commission,
        total_amount: totalAmount,
        status: 'Pending',
        payment_status: 'unpaid',
      },
      { transaction }
    );

    await BookingStatusHistory.create(
      {
        booking_id: booking.id,
        from_status: null,
        to_status: 'Pending',
        changed_by: req.user.id,
        note: 'Booking created by customer',
      },
      { transaction }
    );

    conversation = await Conversation.create(
      {
        booking_id: booking.id,
        seeker_id: req.user.id,
        worker_user_id: worker.user_id,
        last_message_at: new Date(),
        last_message_preview: `Booking ${booking.booking_code} created for ${resolvedTitle}`,
      },
      { transaction }
    );

    await transaction.commit();
  } catch (err) {
    await transaction.rollback();
    throw err;
  }

  // Notifications (real-time + DB + email)
  notify({
    userId: req.user.id,
    type: 'booking_created',
    title: 'Booking Created',
    message: `Your booking ${booking.booking_code} (${booking.service_title}) has been submitted and is waiting for worker confirmation.`,
    link: `/bookings/${booking.id}`,
    data: { bookingId: booking.id, bookingCode: booking.booking_code },
    email: true,
  }).catch(() => {});

  notify({
    userId: worker.user_id,
    type: 'booking_request',
    title: 'New Booking Request',
    message: `${req.user.full_name} requested ${booking.service_title} on ${booking.booking_date} at ${booking.start_time} (${booking.booking_code}).`,
    link: '/worker/bookings',
    data: { bookingId: booking.id, bookingCode: booking.booking_code },
    email: true,
  }).catch(() => {});

  const fullBooking = await Booking.findByPk(booking.id, { include: BOOKING_INCLUDE });
  res.status(201).json({
    success: true,
    message: 'Booking created successfully!',
    booking: fullBooking,
    conversationId: conversation.id,
  });
});

// GET /api/bookings/my-bookings
const getMyBookings = asyncHandler(async (req, res) => {
  const { page, limit, offset } = getPagination(req.query, 20);
  const where = {};

  if (req.user.role === 'seeker') where.seeker_id = req.user.id;
  else if (req.user.role === 'worker') where.worker_user_id = req.user.id;

  if (req.query.status && req.query.status !== 'all') {
    where.status = req.query.status;
  }

  const { count, rows } = await Booking.findAndCountAll({
    where,
    include: BOOKING_INCLUDE,
    order: [['created_at', 'DESC']],
    limit,
    offset,
  });

  res.json({
    success: true,
    bookings: rows,
    pagination: { page, limit, total: count, pages: Math.max(1, Math.ceil(count / limit)) },
  });
});

// GET /api/bookings/:id
const getBookingById = asyncHandler(async (req, res) => {
  const booking = await Booking.findByPk(req.params.id, {
    include: [
      ...BOOKING_INCLUDE,
      {
        model: BookingStatusHistory,
        as: 'statusHistory',
        include: [{ model: User, as: 'changedByUser', attributes: ['id', 'full_name', 'role'] }],
      },
      { model: Payment, as: 'payments' },
      { model: Dispute, as: 'disputes' },
    ],
    order: [[{ model: BookingStatusHistory, as: 'statusHistory' }, 'created_at', 'ASC']],
  });

  if (!booking) return res.status(404).json({ success: false, message: 'Booking not found.' });
  if (!canAccessBooking(booking, req.user)) {
    return res.status(403).json({ success: false, message: 'Not authorized to view this booking.' });
  }

  res.json({ success: true, booking });
});

// PATCH /api/bookings/:id/status
const updateBookingStatus = asyncHandler(async (req, res) => {
  const { status, note } = req.body;
  const booking = await Booking.findByPk(req.params.id);
  if (!booking) return res.status(404).json({ success: false, message: 'Booking not found.' });
  if (!canAccessBooking(booking, req.user)) {
    return res.status(403).json({ success: false, message: 'Not authorized to update this booking.' });
  }

  const allowedTransitions = {
    Pending: ['Accepted', 'Rejected', 'Cancelled'],
    Accepted: ['Confirmed', 'In Progress', 'Cancelled'],
    Confirmed: ['In Progress', 'Cancelled'],
    'In Progress': ['Completed', 'Cancelled'],
    Rejected: [],
    Completed: [],
    Cancelled: [],
  };

  const allowedNext = allowedTransitions[booking.status] || [];
  if (!allowedNext.includes(status)) {
    return res.status(400).json({
      success: false,
      message: `Cannot transition booking from "${booking.status}" to "${status}".`,
    });
  }

  // Enforce role permissions on status changes
  const isWorker = booking.worker_user_id === req.user.id;
  const isSeeker = booking.seeker_id === req.user.id;
  const isAdmin = req.user.role === 'admin';

  if (['Accepted', 'Rejected', 'In Progress', 'Completed'].includes(status) && !isWorker && !isAdmin) {
    return res.status(403).json({ success: false, message: 'Only the assigned worker can perform this action.' });
  }
  if (status === 'Confirmed' && !isSeeker && !isAdmin) {
    return res.status(403).json({ success: false, message: 'Only the customer or admin can confirm this booking.' });
  }

  const prevStatus = booking.status;

  await sequelize.transaction(async (t) => {
    await booking.update(
      {
        status,
        ...(status === 'Cancelled' ? { cancelled_by: req.user.id, cancellation_reason: sanitizeText(note || '') } : {}),
      },
      { transaction: t }
    );

    await BookingStatusHistory.create(
      {
        booking_id: booking.id,
        from_status: prevStatus,
        to_status: status,
        changed_by: req.user.id,
        note: sanitizeText(note || `Status updated to ${status}`),
      },
      { transaction: t }
    );

    if (status === 'Completed') {
      await WorkerProfile.increment('completed_jobs', {
        by: 1,
        where: { id: booking.worker_profile_id },
        transaction: t,
      });
    }
  });

  // Notify opposite party
  const io = getIO();
  if (io) {
    io.to(`booking_${booking.id}`).emit('booking_status_updated', {
      bookingId: booking.id,
      status,
      prevStatus,
    });
  }

  const notifyMap = {
    Accepted: { to: booking.seeker_id, type: 'booking_accepted', title: 'Booking Accepted', msg: `Your booking ${booking.booking_code} was accepted! Proceed to payment to confirm.` },
    Rejected: { to: booking.seeker_id, type: 'booking_rejected', title: 'Booking Rejected', msg: `Your booking ${booking.booking_code} was rejected by the worker.` },
    Confirmed: { to: booking.worker_user_id, type: 'booking_confirmed', title: 'Booking Confirmed', msg: `Customer confirmed booking ${booking.booking_code}.` },
    'In Progress': { to: booking.seeker_id, type: 'job_started', title: 'Job Started', msg: `Your worker has started ${booking.service_title} (${booking.booking_code}).` },
    Completed: { to: booking.seeker_id, type: 'job_completed', title: 'Job Completed', msg: `Your job ${booking.booking_code} is complete! Please leave a review.` },
    Cancelled: {
      to: isWorker ? booking.seeker_id : booking.worker_user_id,
      type: 'booking_cancelled',
      title: 'Booking Cancelled',
      msg: `Booking ${booking.booking_code} was cancelled.${note ? ` Reason: ${note}` : ''}`,
    },
  };

  if (notifyMap[status]) {
    const info = notifyMap[status];
    notify({
      userId: info.to,
      type: info.type,
      title: info.title,
      message: info.msg,
      link: info.to === booking.seeker_id ? `/bookings/${booking.id}` : '/worker/bookings',
      data: { bookingId: booking.id, status },
      email: true,
    }).catch(() => {});
  }

  const updated = await Booking.findByPk(booking.id, { include: BOOKING_INCLUDE });
  res.json({ success: true, message: `Booking status updated to ${status}.`, booking: updated });
});

// PATCH /api/bookings/:id/cancel
const cancelBooking = asyncHandler(async (req, res, next) => {
  req.body = { status: 'Cancelled', note: req.body?.reason || req.body?.note || 'Cancelled by user' };
  return updateBookingStatus(req, res, next);
});

// GET /api/bookings/:id/tracking
const getBookingTracking = asyncHandler(async (req, res) => {
  const booking = await Booking.findByPk(req.params.id, { include: BOOKING_INCLUDE });
  if (!booking) return res.status(404).json({ success: false, message: 'Booking not found.' });
  if (!canAccessBooking(booking, req.user)) {
    return res.status(403).json({ success: false, message: 'Not authorized.' });
  }

  const latestLocation = await WorkerLocation.findOne({
    where: { booking_id: booking.id },
    order: [['created_at', 'DESC']],
  });

  const seekerLat = booking.latitude !== null ? Number(booking.latitude) : null;
  const seekerLng = booking.longitude !== null ? Number(booking.longitude) : null;

  let distanceKm = null;
  let etaMinutes = null;
  if (latestLocation && seekerLat !== null && seekerLng !== null) {
    distanceKm = haversineKm(latestLocation.latitude, latestLocation.longitude, seekerLat, seekerLng);
    etaMinutes = distanceKm !== null ? Math.max(2, Math.round((distanceKm / 25) * 60)) : null;
  }

  res.json({
    success: true,
    booking: {
      id: booking.id,
      booking_code: booking.booking_code,
      status: booking.status,
      service_title: booking.service_title,
      service_address: booking.service_address,
      seekerLocation: seekerLat !== null && seekerLng !== null ? { latitude: seekerLat, longitude: seekerLng } : null,
      worker: booking.workerUser,
      workerBaseLocation:
        booking.workerProfile?.latitude && booking.workerProfile?.longitude
          ? {
              latitude: Number(booking.workerProfile.latitude),
              longitude: Number(booking.workerProfile.longitude),
            }
          : null,
    },
    latestLocation,
    distanceKm,
    etaMinutes,
  });
});

// POST /api/bookings/:id/location (Worker posts GPS or clearly labeled demo simulator coords)
const postWorkerLocation = asyncHandler(async (req, res) => {
  const booking = await Booking.findByPk(req.params.id);
  if (!booking) return res.status(404).json({ success: false, message: 'Booking not found.' });
  if (booking.worker_user_id !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Only the assigned worker can share location.' });
  }

  const source = req.body.source === 'demo_simulator' ? 'demo_simulator' : 'gps';
  const loc = await WorkerLocation.create({
    booking_id: booking.id,
    worker_profile_id: booking.worker_profile_id,
    worker_user_id: booking.worker_user_id,
    latitude: Number(req.body.latitude),
    longitude: Number(req.body.longitude),
    heading: req.body.heading ?? null,
    speed: req.body.speed ?? null,
    accuracy: req.body.accuracy ?? null,
    source,
    is_sharing: true,
  });

  const distanceKm = haversineKm(loc.latitude, loc.longitude, booking.latitude, booking.longitude);
  const etaMinutes = distanceKm !== null ? Math.max(2, Math.round((distanceKm / 25) * 60)) : null;

  const io = getIO();
  if (io) {
    io.to(`booking_${booking.id}`).emit('worker_location_updated', {
      bookingId: booking.id,
      latitude: Number(loc.latitude),
      longitude: Number(loc.longitude),
      source,
      distanceKm,
      etaMinutes,
      updatedAt: loc.created_at,
    });
  }

  res.status(201).json({ success: true, location: loc, distanceKm, etaMinutes });
});

// POST /api/bookings/:id/dispute
const raiseDispute = asyncHandler(async (req, res) => {
  const booking = await Booking.findByPk(req.params.id);
  if (!booking) return res.status(404).json({ success: false, message: 'Booking not found.' });
  if (!canAccessBooking(booking, req.user)) {
    return res.status(403).json({ success: false, message: 'Not authorized.' });
  }

  const dispute = await Dispute.create({
    booking_id: booking.id,
    raised_by: req.user.id,
    reason: sanitizeText(req.body.reason),
    description: sanitizeText(req.body.description),
    status: 'open',
  });

  res.status(201).json({ success: true, message: 'Dispute submitted for admin review.', dispute });
});

module.exports = {
  createBooking,
  getMyBookings,
  getBookingById,
  updateBookingStatus,
  cancelBooking,
  getBookingTracking,
  postWorkerLocation,
  raiseDispute,
};
