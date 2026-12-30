# WORKLX – Worker Hiring & Service Marketplace

> **Tagline:** *Hire Trusted Skilled Workers*

A complete, production-ready, responsive full-stack service marketplace built with **React 18 + Vite + Tailwind CSS**, **Node.js + Express + Socket.io**, and **MySQL (MySQL2 + Sequelize ORM)**.

---

## Key Features

- **Separate Authentication Entry Points**:
  - Dedicated login portals: `/login/seeker`, `/login/worker`, `/login/admin` (tabbed/card UI on `/login`)
  - Seeker & Worker registration (`/register/seeker`, `/register/worker`) with profile photo upload
  - **No public admin registration** — admins are created securely via CLI (`npm run create-admin`)
  - JWT access tokens + HTTP-only refresh cookie + CSRF double-submit token + bcryptjs hashing
  - Email verification (OTP + verification link) and Forgot/Reset password flows
- **Seeker Marketplace & Dashboard**:
  - Search by category, city, skills, hourly price, ratings, experience, availability, or nearby GPS
  - Interactive **Leaflet + OpenStreetMap** worker discovery & live tracking map
  - Complete booking workflow with server-side price calculation and overlapping-slot prevention
- **Worker Dashboard**:
  - Earnings, booking counts, pending requests, completed jobs, average ratings
  - Availability toggle, profile/photo editor, custom service packages (hourly/fixed)
  - Accept, reject, start, and complete jobs + live GPS sharing (with clearly-labelled Demo Simulator)
- **Real-Time Communication & Notifications**:
  - Socket.io 1-to-1 participant-only chat with typing indicators, online/offline presence, read receipts, quick replies, and mute toggle
  - Persistent MySQL notifications + real-time toast alerts + Nodemailer email integration
- **Payments (Razorpay + TEST MODE)**:
  - Razorpay checkout (UPI, debit/credit cards, net banking)
  - Backend **HMAC-SHA256** cryptographic signature verification (`crypto.timingSafeEqual`)
  - Webhook verification & admin refunds
  - Clearly labelled **TEST MODE** when Razorpay keys are not set (never claims real money)
- **Admin Dashboard**:
  - 5 Recharts visualizations (Monthly revenue/GBV, booking status, user growth, category distribution, payment stats)
  - User management (block/suspend), worker verification (approve/reject/suspend), booking & dispute resolution, payment refunds, category CRUD, review moderation, platform settings

---

## Project Structure

```
worklx/
  backend/
    config/         # Sequelize CLI & MySQL connection config
    controllers/    # Modular Express controllers
    middleware/     # JWT/RBAC auth, CSRF, validation, uploads, error handler
    migrations/     # Sequelize MySQL migrations (16 tables)
    models/         # All 16 Sequelize models + associations
    routes/         # Express REST API routes
    scripts/        # create-admin.js & dev-only seed-demo.js
    seeders/        # Production-safe category & settings seeder
    services/       # Nodemailer, Razorpay/TEST payment, notification service
    sockets/        # Socket.io auth, chat, presence, live tracking
    tests/          # Automated end-to-end API test suite
    uploads/        # Uploaded profile photos
    server.js       # Express + Socket.io entry point
    render.yaml     # Render deployment blueprint
    .env.example
  frontend/
    src/
      components/   # Navbar, Footer, WorkerCard, WorkerMap, ProtectedRoute, etc.
      context/      # AuthContext, SocketContext
      layouts/      # DashboardLayout
      pages/
        auth/       # Login, Register, VerifyEmail, Forgot/Reset Password
        seeker/     # Dashboard, BookingCreate, Bookings, Detail, Payment, History
        worker/     # Dashboard, Bookings, ProfileEdit, Earnings, Reviews
        admin/      # Analytics, Users, Workers, Bookings, Payments, Categories, Reviews, Settings
      services/     # Axios API client with auto token refresh
      utils/        # Formatters & icon mapper
    vercel.json     # Vercel SPA rewrite rules
    .env.example
  package.json
  .gitignore
  README.md
```

---

## 1. Install Dependencies

```bash
npm install
npm run install-all
```

## 2. Configure MySQL

Create a MySQL database named `worklx` (MySQL 8+ recommended):

```sql
CREATE DATABASE worklx CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Copy environment templates:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Update `backend/.env` with your MySQL credentials (`DATABASE_URL` or `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`).

## 3. Run Migrations & Seed Production Data

```bash
npm run migrate   # Creates all 16 MySQL tables, indexes & foreign keys
npm run seed      # Seeds the 12 default service categories & platform settings
```

## 4. Create the First Admin Account (Secure)

Never hardcode admin passwords in code. Set environment variables and run:

```bash
# PowerShell
$env:ADMIN_NAME="Site Admin"
$env:ADMIN_EMAIL="admin@yourdomain.com"
$env:ADMIN_PASSWORD="StrongUniquePassword#2026"
npm run create-admin

# Bash / Linux / macOS
ADMIN_NAME="Site Admin" ADMIN_EMAIL="admin@yourdomain.com" ADMIN_PASSWORD="StrongUniquePassword#2026" npm run create-admin
```

*(Optional — Development ONLY)* To populate clearly-labelled test accounts (`@worklx.test`):

```bash
npm run seed:demo
```

| Role | Demo Email | Password |
|---|---|---|
| Seeker | `seeker@worklx.test` | `WorklxDemo@123` |
| Worker | `worker@worklx.test` | `WorklxDemo@123` |
| Admin | `admin@worklx.test` | `WorklxDemo@123` |

> Never run `seed:demo` with `--force-demo` against a live production database.

## 5. Run Frontend & Backend

```bash
npm run dev
```

- Frontend (Vite): `http://localhost:5173`
- Backend API & Socket.io: `http://localhost:5000`
- Health Check: `http://localhost:5000/api/health`

## 6. Run Automated Tests

```bash
npm test
```

## 7. Deploy to Production

### Database (Railway MySQL / Managed MySQL)
1. Provision a managed MySQL instance (Railway, Aiven, AWS RDS, etc.).
2. Copy the `DATABASE_URL` (`mysql://user:pass@host:port/dbname`).
3. Set `DB_SSL=true` if required by your provider.
4. Run `npm run migrate`, `npm run seed`, and `npm run create-admin` pointing to the production `DATABASE_URL`.

### Backend (Render or Railway)
1. Deploy the `backend/` directory as a Node.js web service.
   - Build command: `npm install`
   - Start command: `npm start`
   - Health check path: `/api/health`
2. Configure environment variables:
   - `NODE_ENV=production`
   - `DATABASE_URL=<your-managed-mysql-url>`
   - `DB_SSL=true`
   - `JWT_ACCESS_SECRET=<random-64-char-secret>`
   - `JWT_REFRESH_SECRET=<random-64-char-secret>`
   - `COOKIE_SECURE=true`
   - `CLIENT_URL=https://your-app.vercel.app`
   - `CORS_ORIGINS=https://your-app.vercel.app`
   - `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` (for live payments; set `ENABLE_MOCK_PAYMENTS=false`)
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`

### Frontend (Vercel)
1. Import the GitHub repository into Vercel and set **Root Directory** to `frontend`.
2. Add environment variables:
   - `VITE_API_URL=https://your-backend.onrender.com/api`
   - `VITE_SOCKET_URL=https://your-backend.onrender.com`
   - `VITE_RAZORPAY_KEY_ID=<public-key-id-only>`
3. `frontend/vercel.json` is already configured with SPA rewrites.
4. Deploy!
