const { sequelize, Review, Booking, WorkerProfile, User } = require('../models');
const { notify } = require('../services/notification.service');
const { sanitizeText, asyncHandler } = require('../utils/helpers');

const recalculateWorkerRating = async (workerProfileId, transaction) => {
  const rows = await Review.findAll({
    where: { worker_profile_id: workerProfileId, is_hidden: false },
    attributes: ['rating'],
    transaction,
  });
  const total = rows.length;
  const avg = total > 0 ? Number((rows.reduce((s, r) => s + Number(r.rating), 0) / total).toFixed(2)) : 0;
  await WorkerProfile.update(
    { avg_rating: avg, total_reviews: total },
    { where: { id: workerProfileId }, transaction }
  );
  return { avg, total };
};

// POST /api/reviews
const createReview = asyncHandler(async (req, res) => {
  const { booking_id, rating, comment } = req.body;
  const booking = await Booking.findByPk(booking_id);
  if (!booking) return res.status(404).json({ success: false, message: 'Booking not found.' });

  if (booking.seeker_id !== req.user.id) {
    return res.status(403).json({ success: false, message: 'Only the customer who booked can submit a review.' });
  }
  if (booking.status !== 'Completed') {
    return res.status(400).json({ success: false, message: 'Reviews can only be submitted for completed bookings.' });
  }

  const existing = await Review.findOne({ where: { booking_id: booking.id } });
  if (existing) {
    return res.status(409).json({ success: false, message: 'You have already reviewed this booking.' });
  }

  const numRating = Math.min(5, Math.max(1, Math.round(Number(rating))));
  let review;
  let updatedStats;

  await sequelize.transaction(async (t) => {
    review = await Review.create(
      {
        booking_id: booking.id,
        seeker_id: req.user.id,
        worker_profile_id: booking.worker_profile_id,
        worker_user_id: booking.worker_user_id,
        rating: numRating,
        comment: sanitizeText(comment || ''),
      },
      { transaction: t }
    );
    updatedStats = await recalculateWorkerRating(booking.worker_profile_id, t);
  });

  notify({
    userId: booking.worker_user_id,
    type: 'review_received',
    title: `New ${numRating}-Star Review`,
    message: `${req.user.full_name} rated your service for ${booking.booking_code} with ${numRating}/5 stars.`,
    link: '/worker/reviews',
    data: { reviewId: review.id, rating: numRating },
    email: true,
  }).catch(() => {});

  const fullReview = await Review.findByPk(review.id, {
    include: [{ model: User, as: 'seeker', attributes: ['id', 'full_name', 'avatar_url', 'city'] }],
  });

  res.status(201).json({
    success: true,
    message: 'Thank you for your review!',
    review: fullReview,
    workerRating: updatedStats,
  });
});

// GET /api/reviews/worker/:workerId
const getWorkerReviews = asyncHandler(async (req, res) => {
  const id = Number(req.params.workerId);
  const worker = await WorkerProfile.findOne({
    where: { [require('sequelize').Op.or]: [{ id }, { user_id: id }] },
  });
  if (!worker) return res.status(404).json({ success: false, message: 'Worker not found.' });

  const reviews = await Review.findAll({
    where: { worker_profile_id: worker.id, is_hidden: false },
    include: [
      { model: User, as: 'seeker', attributes: ['id', 'full_name', 'avatar_url', 'city'] },
      { model: Booking, as: 'booking', attributes: ['id', 'booking_code', 'service_title'] },
    ],
    order: [['created_at', 'DESC']],
  });

  const distribution = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: reviews.filter((r) => Number(r.rating) === star).length,
  }));

  res.json({
    success: true,
    avgRating: Number(worker.avg_rating || 0),
    totalReviews: reviews.length,
    distribution,
    reviews,
  });
});

// GET /api/reviews/my-reviews
const getMyReviews = asyncHandler(async (req, res) => {
  const where =
    req.user.role === 'worker' ? { worker_user_id: req.user.id } : { seeker_id: req.user.id };

  const reviews = await Review.findAll({
    where,
    include: [
      { model: User, as: 'seeker', attributes: ['id', 'full_name', 'avatar_url', 'city'] },
      { model: User, as: 'workerUser', attributes: ['id', 'full_name', 'avatar_url'] },
      { model: Booking, as: 'booking', attributes: ['id', 'booking_code', 'service_title', 'booking_date'] },
    ],
    order: [['created_at', 'DESC']],
  });

  res.json({ success: true, reviews });
});

module.exports = { createReview, getWorkerReviews, getMyReviews, recalculateWorkerRating };
