const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Op } = require('sequelize');
const {
  sequelize,
  User,
  WorkerProfile,
  ServiceCategory,
  PasswordReset,
  EmailVerification,
} = require('../models');
const {
  getRefreshSecret,
  signAccessToken,
  signRefreshToken,
  setAuthCookies,
  clearAuthCookies,
} = require('../middleware/auth');
const { sendEmail } = require('../services/email.service');
const { notifyAdmins } = require('../services/notification.service');
const { getPublicFileUrl } = require('../middleware/upload');
const {
  hashToken,
  generateRandomToken,
  generateOtp,
  sanitizeText,
  asyncHandler,
} = require('../utils/helpers');

const buildUserPayload = async (userId) => {
  const user = await User.findByPk(userId, {
    include: [
      {
        model: WorkerProfile,
        as: 'workerProfile',
        required: false,
        include: [{ model: ServiceCategory, as: 'category', attributes: ['id', 'name', 'slug', 'icon'] }],
      },
    ],
  });
  return user;
};

const issueEmailVerification = async (user) => {
  const rawToken = generateRandomToken(24);
  const otp = generateOtp();
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

  await EmailVerification.create({
    user_id: user.id,
    token_hash: hashToken(rawToken),
    otp_code_hash: hashToken(otp),
    expires_at: expiresAt,
  });

  const verifyUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/verify-email?token=${rawToken}&email=${encodeURIComponent(user.email)}`;
  await sendEmail({
    to: user.email,
    subject: 'Verify your WORKLX email address',
    title: 'Confirm your email address',
    text: `Your WORKLX verification OTP is ${otp}. Or visit: ${verifyUrl}`,
    html: `<p>Welcome to WORKLX, <strong>${user.full_name}</strong>!</p>
      <p>Use this 6-digit verification code:</p>
      <div style="font-size:28px;font-weight:700;letter-spacing:6px;padding:14px 20px;background:#eff6ff;color:#1d4ed8;border-radius:10px;display:inline-block;margin:8px 0;">${otp}</div>
      <p>Or click below to verify directly:</p>
      <p><a href="${verifyUrl}" style="background:#2563eb;color:#fff;padding:10px 20px;border-radius:8px;text-decoration:none;display:inline-block;">Verify Email</a></p>`,
  });

  return {
    verificationSent: true,
    // Expose OTP preview ONLY in development/test when SMTP is not configured
    ...(process.env.NODE_ENV !== 'production' && !process.env.SMTP_HOST ? { devPreviewOtp: otp, devPreviewToken: rawToken } : {}),
  };
};

// POST /api/auth/register
const register = asyncHandler(async (req, res) => {
  const role = String(req.body.role || 'seeker').toLowerCase();

  // Never allow public admin registration!
  if (role === 'admin' || !['seeker', 'worker'].includes(role)) {
    return res.status(403).json({
      success: false,
      message: 'Public registration is only available for Seeker and Worker accounts.',
    });
  }

  const email = String(req.body.email || '').trim().toLowerCase();
  const existing = await User.findOne({ where: { email } });
  if (existing) {
    return res.status(409).json({
      success: false,
      message: 'An account with this email address already exists.',
    });
  }

  const passwordHash = await bcrypt.hash(req.body.password, 12);
  const avatarUrl = req.file ? getPublicFileUrl(req, req.file.filename) : req.body.avatar_url || null;

  const transaction = await sequelize.transaction();
  let createdUser;

  try {
    createdUser = await User.create(
      {
        full_name: sanitizeText(req.body.full_name || req.body.name),
        email,
        phone: sanitizeText(req.body.phone || ''),
        password_hash: passwordHash,
        role,
        avatar_url: avatarUrl,
        city: sanitizeText(req.body.city || ''),
        address: sanitizeText(req.body.address || ''),
        is_email_verified: false,
        is_active: true,
        is_suspended: false,
      },
      { transaction }
    );

    if (role === 'worker') {
      let categoryId = req.body.category_id;
      if (!categoryId && req.body.category) {
        const cat = await ServiceCategory.findOne({
          where: { [Op.or]: [{ slug: req.body.category }, { name: req.body.category }] },
          transaction,
        });
        categoryId = cat?.id;
      }
      if (!categoryId) {
        const fallback = await ServiceCategory.findOne({ order: [['sort_order', 'ASC']], transaction });
        categoryId = fallback?.id;
      }

      let skills = req.body.skills || [];
      if (typeof skills === 'string') {
        try {
          const parsed = JSON.parse(skills);
          skills = Array.isArray(parsed) ? parsed : skills.split(',').map((s) => s.trim()).filter(Boolean);
        } catch {
          skills = skills.split(',').map((s) => s.trim()).filter(Boolean);
        }
      }

      const city = sanitizeText(req.body.city || 'Bengaluru');
      const address = sanitizeText(req.body.address || city);

      await WorkerProfile.create(
        {
          user_id: createdUser.id,
          category_id: Number(categoryId),
          headline: sanitizeText(req.body.headline || ''),
          bio: sanitizeText(req.body.bio || req.body.description || ''),
          skills,
          experience_years: Math.max(0, Number(req.body.experience_years ?? req.body.experience ?? 0)),
          hourly_rate: Math.max(50, Number(req.body.hourly_rate ?? 400)),
          city,
          address,
          latitude: req.body.latitude ? Number(req.body.latitude) : null,
          longitude: req.body.longitude ? Number(req.body.longitude) : null,
          is_available:
            req.body.is_available === undefined
              ? true
              : String(req.body.is_available) === 'true' || req.body.is_available === true,
          approval_status: 'pending',
          is_verified: false,
        },
        { transaction }
      );
    }

    await transaction.commit();
  } catch (err) {
    await transaction.rollback();
    throw err;
  }

  const verificationMeta = await issueEmailVerification(createdUser).catch(() => ({ verificationSent: false }));

  if (role === 'worker') {
    notifyAdmins({
      type: 'worker_pending',
      title: 'New Worker Awaiting Approval',
      message: `${createdUser.full_name} registered as a worker and is pending verification.`,
      link: '/admin/workers',
      data: { userId: createdUser.id },
    }).catch(() => {});
  }

  const fullUser = await buildUserPayload(createdUser.id);
  const accessToken = signAccessToken(createdUser);
  const refreshToken = signRefreshToken(createdUser);
  setAuthCookies(res, refreshToken);

  res.status(201).json({
    success: true,
    message:
      role === 'worker'
        ? 'Worker account created! Your profile is pending admin verification. Please verify your email.'
        : 'Account created successfully! Please verify your email address.',
    accessToken,
    refreshToken,
    user: fullUser,
    ...verificationMeta,
  });
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const expectedRole = req.body.expectedRole ? String(req.body.expectedRole).toLowerCase() : null;

  const user = await User.scope('withPassword').findOne({ where: { email } });
  if (!user) {
    return res.status(401).json({ success: false, message: 'Invalid email address or password.' });
  }

  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) {
    return res.status(401).json({ success: false, message: 'Invalid email address or password.' });
  }

  if (expectedRole && user.role !== expectedRole) {
    return res.status(403).json({
      success: false,
      message: `This account is registered as a ${user.role}. Please use the "${user.role.charAt(0).toUpperCase() + user.role.slice(1)} Login" tab.`,
    });
  }

  if (!user.is_active || user.is_suspended) {
    return res.status(403).json({
      success: false,
      message: user.suspension_reason
        ? `Account suspended: ${user.suspension_reason}`
        : 'Your account has been suspended. Please contact support.',
    });
  }

  await user.update({ last_login_at: new Date() });

  const fullUser = await buildUserPayload(user.id);
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  setAuthCookies(res, refreshToken);

  const redirectTo =
    user.role === 'admin'
      ? '/admin/dashboard'
      : user.role === 'worker'
        ? '/worker/dashboard'
        : '/seeker/dashboard';

  res.json({
    success: true,
    message: 'Signed in successfully.',
    accessToken,
    refreshToken,
    redirectTo,
    user: fullUser,
  });
});

// POST /api/auth/logout
const logout = asyncHandler(async (req, res) => {
  clearAuthCookies(res);
  res.json({ success: true, message: 'Logged out successfully.' });
});

// POST /api/auth/refresh
const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.worklx_refresh || req.body?.refreshToken;
  if (!token) {
    return res.status(401).json({ success: false, message: 'No refresh token provided.' });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, getRefreshSecret());
  } catch {
    clearAuthCookies(res);
    return res.status(401).json({ success: false, message: 'Refresh token invalid or expired.' });
  }

  const user = await User.findByPk(decoded.sub);
  if (!user || !user.is_active || user.is_suspended || (user.token_version || 0) !== (decoded.tv || 0)) {
    clearAuthCookies(res);
    return res.status(401).json({ success: false, message: 'Session is no longer valid.' });
  }

  const newAccessToken = signAccessToken(user);
  const newRefreshToken = signRefreshToken(user);
  setAuthCookies(res, newRefreshToken);

  res.json({
    success: true,
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
  });
});

// GET /api/auth/me
const getMe = asyncHandler(async (req, res) => {
  const fullUser = await buildUserPayload(req.user.id);
  res.json({ success: true, user: fullUser });
});

// PUT /api/auth/profile
const updateProfile = asyncHandler(async (req, res) => {
  const updates = {};
  if (req.body.full_name !== undefined) updates.full_name = sanitizeText(req.body.full_name);
  if (req.body.phone !== undefined) updates.phone = sanitizeText(req.body.phone);
  if (req.body.city !== undefined) updates.city = sanitizeText(req.body.city);
  if (req.body.address !== undefined) updates.address = sanitizeText(req.body.address);
  if (req.file) updates.avatar_url = getPublicFileUrl(req, req.file.filename);
  else if (req.body.avatar_url !== undefined) updates.avatar_url = sanitizeText(req.body.avatar_url);

  await req.user.update(updates);
  const fullUser = await buildUserPayload(req.user.id);
  res.json({ success: true, message: 'Profile updated successfully.', user: fullUser });
});

// PUT /api/auth/change-password
const changePassword = asyncHandler(async (req, res) => {
  const user = await User.scope('withPassword').findByPk(req.user.id);
  const { currentPassword, newPassword } = req.body;
  const ok = await bcrypt.compare(String(currentPassword || ''), user.password_hash);
  if (!ok) {
    return res.status(400).json({ success: false, message: 'Current password is incorrect.' });
  }
  const passwordHash = await bcrypt.hash(String(newPassword), 12);
  await user.update({
    password_hash: passwordHash,
    token_version: (user.token_version || 0) + 1,
  });
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  setAuthCookies(res, refreshToken);
  res.json({ success: true, message: 'Password changed successfully.', accessToken, refreshToken });
});

// POST /api/auth/forgot-password
const forgotPassword = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const user = await User.findOne({ where: { email } });

  // Prevent email enumeration
  if (!user) {
    return res.json({
      success: true,
      message: 'If an account with that email exists, a password reset link and OTP have been sent.',
    });
  }

  const rawToken = generateRandomToken(24);
  const otp = generateOtp();
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

  await PasswordReset.create({
    user_id: user.id,
    token_hash: hashToken(rawToken),
    otp_code_hash: hashToken(otp),
    expires_at: expiresAt,
  });

  const resetUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/reset-password?token=${rawToken}&email=${encodeURIComponent(user.email)}`;
  await sendEmail({
    to: user.email,
    subject: 'Reset your WORKLX password',
    title: 'Password Reset Request',
    text: `Your password reset OTP is ${otp} (valid 30 mins). Reset link: ${resetUrl}`,
    html: `<p>Hi ${user.full_name},</p>
      <p>Use this 6-digit OTP to reset your password (expires in 30 minutes):</p>
      <div style="font-size:28px;font-weight:700;letter-spacing:6px;padding:14px 20px;background:#fef3c7;color:#92400e;border-radius:10px;display:inline-block;margin:8px 0;">${otp}</div>
      <p>Or click below:</p>
      <p><a href="${resetUrl}" style="background:#2563eb;color:#fff;padding:10px 20px;border-radius:8px;text-decoration:none;display:inline-block;">Reset Password</a></p>`,
  });

  res.json({
    success: true,
    message: 'If an account with that email exists, a password reset link and OTP have been sent.',
    ...(process.env.NODE_ENV !== 'production' && !process.env.SMTP_HOST ? { devPreviewToken: rawToken, devPreviewOtp: otp } : {}),
  });
});

// POST /api/auth/reset-password
const resetPassword = asyncHandler(async (req, res) => {
  const { email, token, otp, password } = req.body;
  const user = await User.scope('withPassword').findOne({
    where: { email: String(email || '').trim().toLowerCase() },
  });
  if (!user) {
    return res.status(400).json({ success: false, message: 'Invalid or expired reset request.' });
  }

  const orConditions = [];
  if (token) orConditions.push({ token_hash: hashToken(token) });
  if (otp) orConditions.push({ otp_code_hash: hashToken(otp) });
  if (orConditions.length === 0) {
    return res.status(400).json({ success: false, message: 'Provide either a reset token or OTP.' });
  }

  const record = await PasswordReset.findOne({
    where: {
      user_id: user.id,
      used_at: null,
      expires_at: { [Op.gt]: new Date() },
      [Op.or]: orConditions,
    },
    order: [['created_at', 'DESC']],
  });

  if (!record) {
    return res.status(400).json({ success: false, message: 'Invalid or expired reset token/OTP.' });
  }

  const passwordHash = await bcrypt.hash(String(password), 12);
  await sequelize.transaction(async (t) => {
    await user.update(
      { password_hash: passwordHash, token_version: (user.token_version || 0) + 1 },
      { transaction: t }
    );
    await record.update({ used_at: new Date() }, { transaction: t });
  });

  res.json({ success: true, message: 'Password reset successfully. Please log in.' });
});

// POST /api/auth/verify-email
const verifyEmail = asyncHandler(async (req, res) => {
  const { email, token, otp } = req.body;
  const user = await User.findOne({ where: { email: String(email || '').trim().toLowerCase() } });
  if (!user) {
    return res.status(400).json({ success: false, message: 'User not found.' });
  }
  if (user.is_email_verified) {
    return res.json({ success: true, message: 'Email is already verified.' });
  }

  const orConditions = [];
  if (token) orConditions.push({ token_hash: hashToken(token) });
  if (otp) orConditions.push({ otp_code_hash: hashToken(otp) });
  if (orConditions.length === 0) {
    return res.status(400).json({ success: false, message: 'Provide a verification token or OTP.' });
  }

  const record = await EmailVerification.findOne({
    where: {
      user_id: user.id,
      verified_at: null,
      expires_at: { [Op.gt]: new Date() },
      [Op.or]: orConditions,
    },
    order: [['created_at', 'DESC']],
  });

  if (!record) {
    return res.status(400).json({ success: false, message: 'Invalid or expired verification code.' });
  }

  await sequelize.transaction(async (t) => {
    await user.update({ is_email_verified: true }, { transaction: t });
    await record.update({ verified_at: new Date() }, { transaction: t });
  });

  res.json({ success: true, message: 'Email verified successfully!' });
});

// POST /api/auth/resend-verification
const resendVerification = asyncHandler(async (req, res) => {
  const email = String(req.body.email || req.user?.email || '').trim().toLowerCase();
  const user = await User.findOne({ where: { email } });
  if (!user) {
    return res.json({ success: true, message: 'If the account exists, a new verification code was sent.' });
  }
  if (user.is_email_verified) {
    return res.json({ success: true, message: 'Email is already verified.' });
  }
  const meta = await issueEmailVerification(user);
  res.json({ success: true, message: 'Verification code resent.', ...meta });
});

module.exports = {
  register,
  login,
  logout,
  refresh,
  getMe,
  updateProfile,
  changePassword,
  forgotPassword,
  resetPassword,
  verifyEmail,
  resendVerification,
};
