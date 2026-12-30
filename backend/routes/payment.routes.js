const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const ctrl = require('../controllers/payment.controller');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');

// Razorpay webhook (no JWT auth; verified via HMAC signature)
router.post('/webhook', ctrl.handleWebhook);

router.post(
  '/create-order',
  protect,
  authorize('seeker', 'admin'),
  [body('booking_id').isInt({ min: 1 }).withMessage('Valid booking_id is required')],
  validate,
  ctrl.createOrder
);

router.post('/verify', protect, authorize('seeker', 'admin'), ctrl.verifyPayment);
router.get('/history', protect, ctrl.getPaymentHistory);
router.get('/:id/receipt', protect, ctrl.getReceipt);
router.post('/:id/refund', protect, authorize('admin'), ctrl.refundPayment);

module.exports = router;
