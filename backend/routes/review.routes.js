const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const ctrl = require('../controllers/review.controller');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');

router.post(
  '/',
  protect,
  authorize('seeker'),
  [
    body('booking_id').isInt({ min: 1 }).withMessage('Valid booking_id is required'),
    body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  ],
  validate,
  ctrl.createReview
);
router.get('/my-reviews', protect, ctrl.getMyReviews);
router.get('/worker/:workerId', ctrl.getWorkerReviews);

module.exports = router;
