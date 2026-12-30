const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { User } = require('../models');

const getAccessSecret = () =>
  process.env.JWT_ACCESS_SECRET || process.env.JWT_SECRET || 'dev_worklx_access_secret_change_in_prod';

const getRefreshSecret = () =>
  process.env.JWT_REFRESH_SECRET || 'dev_worklx_refresh_secret_change_in_prod';

const signAccessToken = (user) =>
  jwt.sign(
    {
      sub: user.id,
      role: user.role,
      tv: user.token_version || 0,
    },
    getAccessSecret(),
    { expiresIn: process.env.JWT_ACCESS_EXPIRES || '15m' }
  );

const signRefreshToken = (user) =>
  jwt.sign(
    {
      sub: user.id,
      role: user.role,
      tv: user.token_version || 0,
      jti: crypto.randomBytes(12).toString('hex'),
    },
    getRefreshSecret(),
    { expiresIn: process.env.JWT_REFRESH_EXPIRES || '7d' }
  );

const setAuthCookies = (res, refreshToken) => {
  const isProd = process.env.NODE_ENV === 'production';
  const secure = process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === 'true' : isProd;
  const csrfToken = crypto.randomBytes(16).toString('hex');

  res.cookie('worklx_refresh', refreshToken, {
    httpOnly: true,
    secure,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/api/auth',
  });

  // Double-submit CSRF cookie readable by frontend JS
  res.cookie('worklx_csrf', csrfToken, {
    httpOnly: false,
    secure,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });

  return csrfToken;
};

const clearAuthCookies = (res) => {
  const isProd = process.env.NODE_ENV === 'production';
  const secure = process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === 'true' : isProd;
  res.clearCookie('worklx_refresh', { path: '/api/auth', secure, sameSite: isProd ? 'none' : 'lax' });
  res.clearCookie('worklx_csrf', { path: '/', secure, sameSite: isProd ? 'none' : 'lax' });
};

const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (!token) {
      return res.status(401).json({ success: false, message: 'Authentication required. Please log in.' });
    }

    const decoded = jwt.verify(token, getAccessSecret());
    const user = await User.findByPk(decoded.sub);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Account no longer exists.' });
    }
    if (!user.is_active || user.is_suspended) {
      return res.status(403).json({
        success: false,
        message: user.suspension_reason
          ? `Account suspended: ${user.suspension_reason}`
          : 'Your account has been blocked or suspended. Contact support.',
      });
    }
    if ((user.token_version || 0) !== (decoded.tv || 0)) {
      return res.status(401).json({ success: false, message: 'Session invalidated. Please log in again.' });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, code: 'TOKEN_EXPIRED', message: 'Access token expired.' });
    }
    return res.status(401).json({ success: false, message: 'Invalid authentication token.' });
  }
};

const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (token) {
      const decoded = jwt.verify(token, getAccessSecret());
      const user = await User.findByPk(decoded.sub);
      if (user && user.is_active && !user.is_suspended && (user.token_version || 0) === (decoded.tv || 0)) {
        req.user = user;
      }
    }
  } catch (_) {
    // Ignore invalid optional token
  }
  next();
};

const authorize = (...roles) => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Authentication required.' });
  }
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: `Access denied. Requires ${roles.join(' or ')} privileges.`,
    });
  }
  next();
};

const verifyCsrfForCookie = (req, res, next) => {
  // Only enforce when cookie-based refresh token is used in non-test environments
  if (process.env.NODE_ENV === 'production' && req.cookies?.worklx_refresh && !req.body?.refreshToken) {
    const cookieToken = req.cookies?.worklx_csrf;
    const headerToken = req.headers['x-csrf-token'];
    if (!cookieToken || !headerToken || cookieToken !== headerToken) {
      return res.status(403).json({ success: false, message: 'Invalid CSRF token.' });
    }
  }
  next();
};

module.exports = {
  getAccessSecret,
  getRefreshSecret,
  signAccessToken,
  signRefreshToken,
  setAuthCookies,
  clearAuthCookies,
  protect,
  optionalAuth,
  authorize,
  verifyCsrfForCookie,
};
