/**
 * WORKLX Automated End-to-End API Test Suite
 * Tests all 18+ critical flows against real Sequelize models, Express controllers,
 * JWT auth, RBAC, transactions, HMAC payment verification, notifications, chat, and admin ops.
 *
 * Uses MySQL when TEST_DATABASE_URL / DB_HOST is running, or isolated Sequelize SQLite in-memory
 * strictly for automated CI/local test runs when no MySQL daemon is present.
 */
process.env.NODE_ENV = 'test';
if (!process.env.TEST_DATABASE_URL && !process.env.USE_MYSQL_FOR_TESTS) {
  process.env.DB_DIALECT = 'sqlite';
  process.env.SQLITE_STORAGE = ':memory:';
}

const assert = require('assert');
const bcrypt = require('bcryptjs');
const request = require('supertest');
const { app } = require('../server');
const { sequelize, User, ServiceCategory, AdminSetting } = require('../models');
const { CATEGORIES, DEFAULT_SETTINGS } = require('../scripts/seed-demo');

const runTests = async () => {
  let passed = 0;
  const test = async (name, fn) => {
    try {
      await fn();
      passed += 1;
      console.log(`  PASS  ${name}`);
    } catch (err) {
      console.error(`  FAIL  ${name}`);
      console.error(`        ${err.message}`);
      process.exitCode = 1;
      throw err;
    }
  };

  console.log(`\nRunning WORKLX API Tests (dialect: ${sequelize.getDialect()})...\n`);

  // Prepare fresh schema + categories + settings + provisioned admin (never public registration)
  await sequelize.sync({ force: true });
  for (const cat of CATEGORIES) {
    await ServiceCategory.create({ ...cat, is_active: true });
  }
  for (const s of DEFAULT_SETTINGS) {
    await AdminSetting.create(s);
  }
  const adminPasswordHash = await bcrypt.hash('AdminStrongPass@2026', 10);
  await User.create({
    full_name: 'Test Admin',
    email: 'admin@worklx-test.internal',
    password_hash: adminPasswordHash,
    role: 'admin',
    city: 'Bengaluru',
    is_email_verified: true,
    is_active: true,
  });

  const electricianCat = await ServiceCategory.findOne({ where: { slug: 'electrician' } });

  let seekerToken = '';
  let workerToken = '';
  let workerProfileId = null;
  let otherSeekerToken = '';
  let adminToken = '';
  let bookingId = null;
  let conversationId = null;
  let paymentId = null;

  await test('1. Health check endpoint responds OK', async () => {
    const res = await request(app).get('/api/health');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.status, 'ok');
    assert.strictEqual(res.body.tagline, 'Hire Trusted Skilled Workers');
  });

  await test('2. Categories seeded (12 default categories)', async () => {
    const res = await request(app).get('/api/categories');
    assert.strictEqual(res.status, 200);
    assert.ok(res.body.categories.length >= 12);
  });

  await test('3. Public admin registration is strictly blocked (403)', async () => {
    const res = await request(app).post('/api/auth/register').send({
      full_name: 'Hacker',
      email: 'hacker@example.com',
      password: 'Password123!',
      role: 'admin',
    });
    assert.strictEqual(res.status, 403);
  });

  await test('4. Seeker registration succeeds and hashes password', async () => {
    const res = await request(app).post('/api/auth/register').send({
      full_name: 'Alice Seeker',
      email: 'alice@example.com',
      phone: '9876543210',
      password: 'SeekerPass123!',
      city: 'Bengaluru',
      address: '10 MG Road, Bengaluru',
      role: 'seeker',
    });
    assert.strictEqual(res.status, 201);
    assert.ok(res.body.accessToken);
    assert.strictEqual(res.body.user.role, 'seeker');
    assert.strictEqual(res.body.user.password_hash, undefined);
    seekerToken = res.body.accessToken;
  });

  await test('5. Duplicate email registration rejected (409)', async () => {
    const res = await request(app).post('/api/auth/register').send({
      full_name: 'Alice Clone',
      email: 'alice@example.com',
      password: 'SeekerPass123!',
      role: 'seeker',
    });
    assert.strictEqual(res.status, 409);
  });

  await test('6. Worker registration succeeds (starts pending, not publicly listed)', async () => {
    const res = await request(app).post('/api/auth/register').send({
      full_name: 'Bob Electrician',
      email: 'bob@example.com',
      phone: '9988776655',
      password: 'WorkerPass123!',
      city: 'Bengaluru',
      address: 'Koramangala, Bengaluru',
      category_id: electricianCat.id,
      skills: 'Wiring,MCB,Inverter',
      experience_years: 7,
      hourly_rate: 500,
      bio: 'Experienced licensed electrician.',
      role: 'worker',
    });
    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.body.user.role, 'worker');
    assert.strictEqual(res.body.user.workerProfile.approval_status, 'pending');
    workerToken = res.body.accessToken;
    workerProfileId = res.body.user.workerProfile.id;

    // Unapproved worker should NOT appear in public discovery
    const listRes = await request(app).get('/api/workers');
    assert.strictEqual(listRes.body.workers.length, 0);
  });

  await test('7. Invalid password login rejected (401)', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'WrongPassword!',
      expectedRole: 'seeker',
    });
    assert.strictEqual(res.status, 401);
  });

  await test('8. Wrong-role login tab rejected (403)', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'SeekerPass123!',
      expectedRole: 'worker',
    });
    assert.strictEqual(res.status, 403);
  });

  await test('9. Admin login succeeds with provisioned admin account', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'admin@worklx-test.internal',
      password: 'AdminStrongPass@2026',
      expectedRole: 'admin',
    });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.redirectTo, '/admin/dashboard');
    adminToken = res.body.accessToken;
  });

  await test('10. Role-based access blocks seeker & worker from admin routes (403)', async () => {
    const r1 = await request(app).get('/api/admin/dashboard').set('Authorization', `Bearer ${seekerToken}`);
    const r2 = await request(app).get('/api/admin/users').set('Authorization', `Bearer ${workerToken}`);
    assert.strictEqual(r1.status, 403);
    assert.strictEqual(r2.status, 403);
  });

  await test('11. Admin approves worker → worker becomes discoverable & verified', async () => {
    const approveRes = await request(app)
      .patch(`/api/admin/workers/${workerProfileId}/approve`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ notes: 'License verified' });
    assert.strictEqual(approveRes.status, 200);
    assert.strictEqual(approveRes.body.worker.is_verified, true);

    const listRes = await request(app).get('/api/workers?category=electrician&city=Bengaluru');
    assert.strictEqual(listRes.status, 200);
    assert.strictEqual(listRes.body.workers.length, 1);
    assert.strictEqual(listRes.body.workers[0].id, workerProfileId);
  });

  await test('12. Booking creation computes charges server-side & auto-generates booking code', async () => {
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    const res = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${seekerToken}`)
      .send({
        worker_profile_id: workerProfileId,
        service_title: 'Switchboard Upgrade',
        booking_date: tomorrow,
        start_time: '10:00',
        duration_hours: 2,
        service_address: '10 MG Road, Indiranagar, Bengaluru',
        instructions: 'Bring 32A MCB',
      });
    assert.strictEqual(res.status, 201);
    assert.ok(res.body.booking.booking_code.startsWith('WLX-'));
    assert.strictEqual(Number(res.body.booking.subtotal), 1000);
    assert.strictEqual(Number(res.body.booking.total_amount), 1049);
    bookingId = res.body.booking.id;
    conversationId = res.body.conversationId;
  });

  await test('13. Overlapping booking for same worker slot is rejected (409)', async () => {
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    const res = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${seekerToken}`)
      .send({
        worker_profile_id: workerProfileId,
        service_title: 'Another Job',
        booking_date: tomorrow,
        start_time: '11:00',
        duration_hours: 2,
        service_address: '10 MG Road, Bengaluru',
      });
    assert.strictEqual(res.status, 409);
  });

  await test('14. Worker accepts booking', async () => {
    const res = await request(app)
      .patch(`/api/bookings/${bookingId}/status`)
      .set('Authorization', `Bearer ${workerToken}`)
      .send({ status: 'Accepted' });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.booking.status, 'Accepted');
  });

  await test('15. Payment order creation, forged signature rejection (400), and valid HMAC verify (200)', async () => {
    const orderRes = await request(app)
      .post('/api/payments/create-order')
      .set('Authorization', `Bearer ${seekerToken}`)
      .send({ booking_id: bookingId, payment_method: 'upi' });
    assert.strictEqual(orderRes.status, 201);
    assert.strictEqual(orderRes.body.order.mode, 'mock_test');
    paymentId = orderRes.body.payment.id;
    const mock = orderRes.body.mockCheckoutPayload;

    // Forged signature MUST fail
    const badRes = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${seekerToken}`)
      .send({
        payment_id: paymentId,
        razorpay_order_id: mock.razorpay_order_id,
        razorpay_payment_id: mock.razorpay_payment_id,
        razorpay_signature: 'forged_invalid_signature',
      });
    assert.strictEqual(badRes.status, 400);

    // Valid signature succeeds and confirms booking
    const goodRes = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${seekerToken}`)
      .send({
        payment_id: paymentId,
        razorpay_order_id: mock.razorpay_order_id,
        razorpay_payment_id: mock.razorpay_payment_id,
        razorpay_signature: mock.razorpay_signature,
      });
    assert.strictEqual(goodRes.status, 200);
    assert.strictEqual(goodRes.body.payment.status, 'paid');
  });

  await test('16. Messaging enforces participant-only access', async () => {
    // Register unrelated seeker
    const reg = await request(app).post('/api/auth/register').send({
      full_name: 'Charlie Outsider',
      email: 'charlie@example.com',
      password: 'Password123!',
      role: 'seeker',
    });
    otherSeekerToken = reg.body.accessToken;

    const blocked = await request(app)
      .get(`/api/messages/${conversationId}`)
      .set('Authorization', `Bearer ${otherSeekerToken}`);
    assert.strictEqual(blocked.status, 403);

    const sendOk = await request(app)
      .post('/api/messages')
      .set('Authorization', `Bearer ${seekerToken}`)
      .send({ conversation_id: conversationId, body: 'Hello Bob, see you tomorrow!' });
    assert.strictEqual(sendOk.status, 201);
  });

  await test('17. Worker completes job & Seeker submits review (updates worker rating)', async () => {
    const startRes = await request(app)
      .patch(`/api/bookings/${bookingId}/status`)
      .set('Authorization', `Bearer ${workerToken}`)
      .send({ status: 'In Progress' });
    assert.strictEqual(startRes.status, 200);

    const doneRes = await request(app)
      .patch(`/api/bookings/${bookingId}/status`)
      .set('Authorization', `Bearer ${workerToken}`)
      .send({ status: 'Completed' });
    assert.strictEqual(doneRes.status, 200);

    const revRes = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${seekerToken}`)
      .send({ booking_id: bookingId, rating: 5, comment: 'Clean and punctual work!' });
    assert.strictEqual(revRes.status, 201);
    assert.strictEqual(revRes.body.workerRating.avg, 5);
    assert.strictEqual(revRes.body.workerRating.total, 1);
  });

  await test('18. Notifications persisted in DB & mark-as-read works', async () => {
    const res = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${seekerToken}`);
    assert.strictEqual(res.status, 200);
    assert.ok(res.body.notifications.length >= 2);
    const readRes = await request(app)
      .patch('/api/notifications/read-all')
      .set('Authorization', `Bearer ${seekerToken}`);
    assert.strictEqual(readRes.status, 200);
    assert.strictEqual(readRes.body.unreadCount, 0);
  });

  await test('19. Admin dashboard KPIs, category creation, and settings update work', async () => {
    const dash = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.strictEqual(dash.status, 200);
    assert.strictEqual(dash.body.stats.completedBookings, 1);
    assert.ok(dash.body.stats.platformRevenue > 0);
    assert.strictEqual(dash.body.charts.monthlyRevenue.length, 6);

    const catRes = await request(app)
      .post('/api/admin/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Solar Installer', icon: 'Zap', base_rate: 750 });
    assert.strictEqual(catRes.status, 201);

    const setRes = await request(app)
      .put('/api/admin/settings')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ service_fee_flat: '59' });
    assert.strictEqual(setRes.status, 200);
  });

  await test('20. Admin refund flow succeeds', async () => {
    const res = await request(app)
      .post(`/api/admin/payments/${paymentId}/refund`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reason: 'Customer satisfaction test refund' });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.payment.status, 'refunded');
  });

  console.log(`\nAll ${passed} tests PASSED successfully!\n`);
  await sequelize.close();
};

runTests().catch((err) => {
  console.error('\nTest suite aborted:', err.message);
  process.exit(1);
});
