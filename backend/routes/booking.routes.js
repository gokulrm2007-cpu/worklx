const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const ctrl = require('../controllers/booking.controller');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');

router.post(
  '/',
  protect,
  authorize('seeker', 'admin'),
  [
    body('worker_profile_id').isInt({ min: 1 }).withMessage('Valid worker profile is required'),
    body('booking_date').isDate().withMessage('Valid booking date (YYYY-MM-DD) is required'),
    body('start_time').matches(/^\d{2}:\d{2}$/).withMessage('Valid start time (HH:MM) is required'),
    body('service_address').trim().isLength({ min: 5 }).withMessage('Service address is required'),
  ],
  validate,
  ctrl.createBooking
);

router.get('/my-bookings', protect, ctrl.getMyBookings);
router.get('/:id', protect, ctrl.getBookingById);
router.get('/:id/tracking', protect, ctrl.getBookingTracking);
router.post(
  '/:id/location',
  protect,
  authorize('worker', 'admin'),
  [
    body('latitude').isFloat({ min: -90, max: 90 }),
    body('longitude').isFloat({ min: -180, max: 180 }),
  ],
  validate,
  ctrl.postWorkerLocation
);
router.patch(
  '/:id/status',
  protect,
  [
    body('status').isIn(['Pending', 'Accepted', 'Rejected', 'Confirmed', 'In Progress', 'Completed', 'Cancelled']),
  ],
  validate,
  ctrl.updateBookingStatus
);
router.patch('/:id/cancel', protect, ctrl.cancelBooking);
router.post(
  '/:id/dispute',
  protect,
  [
    body('reason').trim().isLength({ min: 3 }).withMessage('Reason is required'),
    body('description').trim().isLength({ min: 10 }).withMessage('Please describe the issue'),
  ],
  validate,
  ctrl.raiseDispute
);

module.exports = router;
