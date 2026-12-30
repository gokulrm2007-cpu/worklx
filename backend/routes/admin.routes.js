const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const ctrl = require('../controllers/admin.controller');
const paymentCtrl = require('../controllers/payment.controller');
const { protect, authorize } = require('../middleware/auth');
const { uploadImage } = require('../middleware/upload');
const validate = require('../middleware/validate');

router.use(protect, authorize('admin'));

router.get('/dashboard', ctrl.getDashboard);

// Users
router.get('/users', ctrl.listUsers);
router.patch('/users/:id/status', ctrl.updateUserStatus);

// Workers
router.get('/workers', ctrl.listWorkers);
router.patch('/workers/:id/approve', ctrl.approveWorker);
router.patch('/workers/:id/reject', ctrl.rejectWorker);
router.patch('/workers/:id/suspend', ctrl.suspendWorker);

// Bookings & Disputes
router.get('/bookings', ctrl.listAllBookings);
router.get('/disputes', ctrl.listDisputes);
router.patch('/disputes/:id/resolve', ctrl.resolveDispute);

// Payments
router.get('/payments', ctrl.listAllPayments);
router.post('/payments/:id/refund', paymentCtrl.refundPayment);

// Categories
router.get('/categories', ctrl.listCategories);
router.post(
  '/categories',
  uploadImage.single('iconFile'),
  [body('name').trim().isLength({ min: 2 }).withMessage('Category name is required')],
  validate,
  ctrl.createCategory
);
router.put('/categories/:id', uploadImage.single('iconFile'), ctrl.updateCategory);
router.delete('/categories/:id', ctrl.deleteCategory);

// Reviews
router.get('/reviews', ctrl.listAllReviews);
router.patch('/reviews/:id', ctrl.moderateReview);
router.delete('/reviews/:id', ctrl.deleteReview);

// Settings
router.get('/settings', ctrl.getSettings);
router.put('/settings', ctrl.updateSettings);

module.exports = router;
