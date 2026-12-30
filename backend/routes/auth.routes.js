const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const ctrl = require('../controllers/auth.controller');
const { protect, verifyCsrfForCookie } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { uploadImage } = require('../middleware/upload');

router.post(
  '/register',
  uploadImage.single('avatar'),
  [
    body('email').isEmail().withMessage('Valid email address is required'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters long'),
    body('full_name').optional().isLength({ min: 2 }).withMessage('Full name must be at least 2 characters'),
    body('role').optional().isIn(['seeker', 'worker', 'admin']),
  ],
  validate,
  ctrl.register
);

router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Valid email address is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  validate,
  ctrl.login
);

router.post('/logout', verifyCsrfForCookie, ctrl.logout);
router.post('/refresh', verifyCsrfForCookie, ctrl.refresh);
router.get('/me', protect, ctrl.getMe);
router.put('/profile', protect, uploadImage.single('avatar'), ctrl.updateProfile);

router.put(
  '/change-password',
  protect,
  [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword').isLength({ min: 8 }).withMessage('New password must be at least 8 characters'),
  ],
  validate,
  ctrl.changePassword
);

router.post(
  '/forgot-password',
  [body('email').isEmail().withMessage('Valid email address is required')],
  validate,
  ctrl.forgotPassword
);

router.post(
  '/reset-password',
  [
    body('email').isEmail().withMessage('Valid email address is required'),
    body('password').isLength({ min: 8 }).withMessage('New password must be at least 8 characters'),
  ],
  validate,
  ctrl.resetPassword
);

router.post(
  '/verify-email',
  [body('email').isEmail().withMessage('Valid email address is required')],
  validate,
  ctrl.verifyEmail
);

router.post('/resend-verification', ctrl.resendVerification);

module.exports = router;
