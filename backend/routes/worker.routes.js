const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const ctrl = require('../controllers/worker.controller');
const { protect, optionalAuth, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { uploadImage } = require('../middleware/upload');

// Worker-authenticated self routes (must come before /:id!)
router.get('/me/profile', protect, authorize('worker'), ctrl.getMyWorkerProfile);
router.get('/me/stats', protect, authorize('worker'), ctrl.getMyStats);
router.get('/me/earnings', protect, authorize('worker'), ctrl.getMyEarnings);
router.put('/profile', protect, authorize('worker'), uploadImage.single('avatar'), ctrl.updateMyWorkerProfile);
router.put('/availability', protect, authorize('worker'), ctrl.updateAvailability);
router.post(
  '/services',
  protect,
  authorize('worker'),
  [
    body('title').trim().isLength({ min: 2 }).withMessage('Service title is required'),
    body('price').isFloat({ min: 50 }).withMessage('Price must be at least 50'),
  ],
  validate,
  ctrl.addService
);
router.put('/services/:serviceId', protect, authorize('worker'), ctrl.updateService);
router.delete('/services/:serviceId', protect, authorize('worker'), ctrl.deleteService);

// Public discovery routes
router.get('/', optionalAuth, ctrl.listWorkers);
router.get('/:id', optionalAuth, ctrl.getWorkerById);

module.exports = router;
