const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const { body } = require('express-validator');
const dotenv = require('dotenv');

const originalEnv = process.env.NODE_ENV;
dotenv.config();
if (originalEnv === 'test') {
  process.env.NODE_ENV = 'test';
}

const { connectDB, getDBStatus } = require('./config/database');
const { initSockets } = require('./sockets');
const { uploadDir } = require('./middleware/upload');
const errorHandler = require('./middleware/errorHandler');
const validate = require('./middleware/validate');
const { sendEmail } = require('./services/email.service');
const { sanitizeText } = require('./utils/helpers');
const { hasRazorpayKeys, isMockModeAllowed } = require('./services/payment.service');

const app = express();
const server = http.createServer(app);
const PORT = Number(process.env.PORT || 5000);

// Allowed CORS origins
const defaultOrigins = ['http://localhost:5173', 'http://127.0.0.1:5173', `http://localhost:${PORT}`];
const envOrigins = (process.env.CORS_ORIGINS || process.env.CLIENT_URL || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);
const allowedOrigins = Array.from(new Set([...defaultOrigins, ...envOrigins]));

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin) || allowedOrigins.includes('*')) {
      return callback(null, true);
    }
    return callback(new Error(`Origin ${origin} not allowed by CORS`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token', 'x-razorpay-signature'],
};

// Socket.io
const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    credentials: true,
    methods: ['GET', 'POST'],
  },
});
initSockets(io);

// Security & core middleware
app.set('trust proxy', 1);
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
  })
);
app.use(cors(corsOptions));
app.use(cookieParser());

// Preserve raw body for Razorpay webhook signature verification
app.use(
  express.json({
    limit: '2mb',
    verify: (req, _res, buf) => {
      if (req.originalUrl?.includes('/api/payments/webhook')) {
        req.rawBody = buf.toString('utf8');
      }
    },
  })
);
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// Rate limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.RATE_LIMIT_MAX || 400),
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: { success: false, message: 'Too many requests, please slow down and try again.' },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.AUTH_RATE_LIMIT_MAX || 40),
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: { success: false, message: 'Too many authentication attempts. Try again in 15 minutes.' },
});

app.use('/api', apiLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth/forgot-password', authLimiter);

// Uploaded media assets
app.use('/uploads', express.static(uploadDir));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'WORKLX – Worker Hiring & Service Marketplace API',
    tagline: 'Hire Trusted Skilled Workers',
    version: '2.0.0',
    database: getDBStatus(),
    payments: {
      mode: hasRazorpayKeys() ? 'razorpay' : isMockModeAllowed() ? 'mock_test' : 'unconfigured',
      razorpayConfigured: hasRazorpayKeys(),
    },
    timestamp: new Date().toISOString(),
  });
});

// Public config endpoint
app.get('/api/config/public', (_req, res) => {
  res.json({
    success: true,
    paymentMode: hasRazorpayKeys() ? 'razorpay' : 'mock_test',
    razorpayKeyId: hasRazorpayKeys() ? process.env.RAZORPAY_KEY_ID : null,
    demoAccountsEnabled: process.env.NODE_ENV !== 'production',
  });
});

// Public contact form endpoint
app.post(
  '/api/contact',
  [
    body('name').trim().isLength({ min: 2 }).withMessage('Name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('message').trim().isLength({ min: 10 }).withMessage('Message must be at least 10 characters'),
  ],
  validate,
  async (req, res) => {
    const name = sanitizeText(req.body.name);
    const email = sanitizeText(req.body.email);
    const message = sanitizeText(req.body.message);
    await sendEmail({
      to: process.env.CONTACT_EMAIL || process.env.EMAIL_FROM || 'support@worklx.local',
      subject: `WORKLX Contact Inquiry from ${name}`,
      title: 'New Contact Form Submission',
      text: `From: ${name} (${email})\n\n${message}`,
      html: `<p><strong>Name:</strong> ${name}</p><p><strong>Email:</strong> ${email}</p><p>${message}</p>`,
    });
    res.json({ success: true, message: 'Thank you for reaching out! Our team will respond shortly.' });
  }
);

// API Routes
app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/categories', require('./routes/category.routes'));
app.use('/api/workers', require('./routes/worker.routes'));
app.use('/api/bookings', require('./routes/booking.routes'));
app.use('/api/payments', require('./routes/payment.routes'));
app.use('/api/reviews', require('./routes/review.routes'));
app.use('/api/messages', require('./routes/message.routes'));
app.use('/api/notifications', require('./routes/notification.routes'));
app.use('/api/admin', require('./routes/admin.routes'));

// 404 handler for unknown API paths
app.use('/api/*', (_req, res) => {
  res.status(404).json({ success: false, message: 'API endpoint not found.' });
});

// Serve frontend SPA build when deployed as a unified service
const frontendDist = path.join(__dirname, '../frontend/dist');
app.use(express.static(frontendDist));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) return next();
  res.sendFile(path.join(frontendDist, 'index.html'), (err) => {
    if (err) next();
  });
});

app.use(errorHandler);

if (process.env.NODE_ENV !== 'test') {
  connectDB().then(() => {
    server.listen(PORT, () => {
      console.log('=======================================================');
      console.log(`WORKLX API v2.0 running on http://localhost:${PORT}`);
      console.log(`Tagline: "Hire Trusted Skilled Workers"`);
      console.log(`Health Check: http://localhost:${PORT}/api/health`);
      console.log(`Payment Mode: ${hasRazorpayKeys() ? 'RAZORPAY LIVE/SANDBOX' : 'TEST MODE (MOCK)'}`);
      console.log('=======================================================');
    });
  });
}

module.exports = { app, server, io };
