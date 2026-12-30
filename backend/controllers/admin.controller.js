const { Op } = require('sequelize');
const {
  User,
  WorkerProfile,
  ServiceCategory,
  Booking,
  Payment,
  Review,
  Dispute,
  AdminSetting,
} = require('../models');
const { notify } = require('../services/notification.service');
const { recalculateWorkerRating } = require('./review.controller');
const { getPublicFileUrl } = require('../middleware/upload');
const { slugify, sanitizeText, getPagination, asyncHandler } = require('../utils/helpers');

// GET /api/admin/dashboard
const getDashboard = asyncHandler(async (_req, res) => {
  const [
    totalUsers,
    totalSeekers,
    totalWorkers,
    verifiedWorkers,
    pendingWorkers,
    bookings,
    payments,
    categories,
    openDisputes,
    users,
  ] = await Promise.all([
    User.count(),
    User.count({ where: { role: 'seeker' } }),
    User.count({ where: { role: 'worker' } }),
    WorkerProfile.count({ where: { approval_status: 'approved', is_verified: true } }),
    WorkerProfile.count({ where: { approval_status: 'pending' } }),
    Booking.findAll({ attributes: ['id', 'status', 'total_amount', 'created_at', 'category_id'] }),
    Payment.findAll({ attributes: ['id', 'status', 'amount', 'platform_fee', 'payment_mode', 'created_at'] }),
    ServiceCategory.findAll({
      include: [{ model: WorkerProfile, as: 'workers', attributes: ['id'], required: false }],
      order: [['sort_order', 'ASC']],
    }),
    Dispute.count({ where: { status: { [Op.in]: ['open', 'investigating'] } } }),
    User.findAll({ attributes: ['role', 'created_at'] }),
  ]);

  const paidPayments = payments.filter((p) => p.status === 'paid');
  const gbv = paidPayments.reduce((s, p) => s + Number(p.amount || 0), 0);
  const revenue = paidPayments.reduce((s, p) => s + Number(p.platform_fee || 0), 0);

  // Build last 6 months chart series
  const months = [];
  const now = new Date();
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleString('en-US', { month: 'short' });
    months.push({ key, label });
  }

  const toIsoMonth = (row) => {
    const raw = row?.created_at || row?.createdAt || row?.dataValues?.created_at;
    const d = raw ? new Date(raw) : new Date();
    return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 7);
  };

  const monthlyRevenue = months.map(({ key, label }) => {
    const mPaid = paidPayments.filter((p) => toIsoMonth(p) === key);
    return {
      month: label,
      gbv: Number(mPaid.reduce((s, p) => s + Number(p.amount || 0), 0).toFixed(2)),
      revenue: Number(mPaid.reduce((s, p) => s + Number(p.platform_fee || 0), 0).toFixed(2)),
    };
  });

  const userGrowth = months.map(({ key, label }) => ({
    month: label,
    seekers: users.filter((u) => u.role === 'seeker' && toIsoMonth(u) === key).length,
    workers: users.filter((u) => u.role === 'worker' && toIsoMonth(u) === key).length,
  }));

  const bookingStatusCounts = ['Pending', 'Accepted', 'Confirmed', 'In Progress', 'Completed', 'Cancelled', 'Rejected'].map((status) => ({
    status,
    count: bookings.filter((b) => b.status === status).length,
  }));

  const paymentStats = ['paid', 'pending', 'created', 'failed', 'refunded'].map((status) => ({
    status: status.charAt(0).toUpperCase() + status.slice(1),
    count: payments.filter((p) => p.status === status).length,
    amount: Number(
      payments
        .filter((p) => p.status === status)
        .reduce((s, p) => s + Number(p.amount || 0), 0)
        .toFixed(2)
    ),
  }));

  const categoryDistribution = categories
    .map((c) => ({ name: c.name, workers: (c.workers || []).length }))
    .filter((c) => c.workers > 0);

  res.json({
    success: true,
    stats: {
      totalUsers,
      totalSeekers,
      totalWorkers,
      verifiedWorkers,
      pendingWorkers,
      totalBookings: bookings.length,
      completedBookings: bookings.filter((b) => b.status === 'Completed').length,
      cancelledBookings: bookings.filter((b) => b.status === 'Cancelled').length,
      totalTransactions: payments.length,
      grossBookingVolume: Number(gbv.toFixed(2)),
      platformRevenue: Number(revenue.toFixed(2)),
      openDisputes,
    },
    charts: {
      monthlyRevenue,
      bookingStatusCounts,
      userGrowth,
      categoryDistribution,
      paymentStats,
    },
  });
});

// GET /api/admin/users
const listUsers = asyncHandler(async (req, res) => {
  const { page, limit, offset } = getPagination(req.query, 20);
  const { q, role, status } = req.query;
  const where = {};
  if (role && role !== 'all') where.role = role;
  if (status === 'suspended') where.is_suspended = true;
  else if (status === 'active') where.is_suspended = false;
  if (q) {
    where[Op.or] = [
      { full_name: { [Op.like]: `%${q}%` } },
      { email: { [Op.like]: `%${q}%` } },
      { city: { [Op.like]: `%${q}%` } },
    ];
  }

  const { count, rows } = await User.findAndCountAll({
    where,
    include: [{ model: WorkerProfile, as: 'workerProfile', required: false, attributes: ['id', 'approval_status', 'is_verified', 'completed_jobs', 'avg_rating'] }],
    order: [['created_at', 'DESC']],
    limit,
    offset,
  });

  res.json({
    success: true,
    users: rows,
    pagination: { page, limit, total: count, pages: Math.max(1, Math.ceil(count / limit)) },
  });
});

// PATCH /api/admin/users/:id/status (block/unblock/suspend)
const updateUserStatus = asyncHandler(async (req, res) => {
  const user = await User.findByPk(req.params.id);
  if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
  if (user.id === req.user.id) {
    return res.status(400).json({ success: false, message: 'You cannot suspend your own admin account.' });
  }

  const { is_suspended, is_active, reason } = req.body;
  const updates = {};
  if (is_suspended !== undefined) {
    updates.is_suspended = Boolean(is_suspended);
    updates.suspension_reason = is_suspended ? sanitizeText(reason || 'Suspended by administrator') : null;
    if (is_suspended) updates.token_version = (user.token_version || 0) + 1;
  }
  if (is_active !== undefined) {
    updates.is_active = Boolean(is_active);
    if (!is_active) updates.token_version = (user.token_version || 0) + 1;
  }

  await user.update(updates);
  res.json({ success: true, message: 'User status updated.', user });
});

// GET /api/admin/workers
const listWorkers = asyncHandler(async (req, res) => {
  const { status, q } = req.query;
  const where = {};
  if (status && status !== 'all') where.approval_status = status;

  const workers = await WorkerProfile.findAll({
    where,
    include: [
      {
        model: User,
        as: 'user',
        attributes: ['id', 'full_name', 'email', 'phone', 'avatar_url', 'city', 'is_suspended', 'is_email_verified', 'created_at'],
        ...(q ? { where: { [Op.or]: [{ full_name: { [Op.like]: `%${q}%` } }, { email: { [Op.like]: `%${q}%` } }] } } : {}),
      },
      { model: ServiceCategory, as: 'category', attributes: ['id', 'name', 'slug'] },
    ],
    order: [['created_at', 'DESC']],
  });

  res.json({ success: true, workers });
});

// PATCH /api/admin/workers/:id/approve
const approveWorker = asyncHandler(async (req, res) => {
  const worker = await WorkerProfile.findByPk(req.params.id);
  if (!worker) return res.status(404).json({ success: false, message: 'Worker profile not found.' });

  await worker.update({
    approval_status: 'approved',
    is_verified: true,
    approved_at: new Date(),
    verification_notes: sanitizeText(req.body.notes || 'Verified by administrator'),
  });

  notify({
    userId: worker.user_id,
    type: 'worker_approved',
    title: 'Profile Approved & Verified!',
    message: 'Congratulations! Your WORKLX worker profile is now verified and visible to customers.',
    link: '/worker/dashboard',
    email: true,
  }).catch(() => {});

  res.json({ success: true, message: 'Worker approved and verified.', worker });
});

// PATCH /api/admin/workers/:id/reject
const rejectWorker = asyncHandler(async (req, res) => {
  const worker = await WorkerProfile.findByPk(req.params.id);
  if (!worker) return res.status(404).json({ success: false, message: 'Worker profile not found.' });

  const notes = sanitizeText(req.body.notes || 'Verification requirements not met');
  await worker.update({
    approval_status: 'rejected',
    is_verified: false,
    verification_notes: notes,
  });

  notify({
    userId: worker.user_id,
    type: 'worker_rejected',
    title: 'Profile Verification Update',
    message: `Your worker verification was declined: ${notes}`,
    link: '/worker/profile',
    email: true,
  }).catch(() => {});

  res.json({ success: true, message: 'Worker rejected.', worker });
});

// PATCH /api/admin/workers/:id/suspend
const suspendWorker = asyncHandler(async (req, res) => {
  const worker = await WorkerProfile.findByPk(req.params.id);
  if (!worker) return res.status(404).json({ success: false, message: 'Worker profile not found.' });

  await worker.update({
    approval_status: 'suspended',
    is_verified: false,
    is_available: false,
    verification_notes: sanitizeText(req.body.notes || 'Suspended by administrator'),
  });

  res.json({ success: true, message: 'Worker suspended.', worker });
});

// GET /api/admin/bookings
const listAllBookings = asyncHandler(async (req, res) => {
  const { q, status } = req.query;
  const where = {};
  if (status && status !== 'all') where.status = status;
  if (q) where.booking_code = { [Op.like]: `%${q}%` };

  const bookings = await Booking.findAll({
    where,
    include: [
      { model: User, as: 'seeker', attributes: ['id', 'full_name', 'email', 'phone'] },
      { model: User, as: 'workerUser', attributes: ['id', 'full_name', 'email', 'phone'] },
      { model: ServiceCategory, as: 'category', attributes: ['id', 'name'] },
      { model: Dispute, as: 'disputes' },
    ],
    order: [['created_at', 'DESC']],
    limit: 100,
  });

  res.json({ success: true, bookings });
});

// GET /api/admin/disputes
const listDisputes = asyncHandler(async (req, res) => {
  const disputes = await Dispute.findAll({
    include: [
      { model: Booking, as: 'booking', include: [{ model: User, as: 'seeker', attributes: ['id', 'full_name'] }, { model: User, as: 'workerUser', attributes: ['id', 'full_name'] }] },
      { model: User, as: 'raisedByUser', attributes: ['id', 'full_name', 'role'] },
      { model: User, as: 'resolvedByUser', attributes: ['id', 'full_name'] },
    ],
    order: [['created_at', 'DESC']],
  });
  res.json({ success: true, disputes });
});

// PATCH /api/admin/disputes/:id/resolve
const resolveDispute = asyncHandler(async (req, res) => {
  const dispute = await Dispute.findByPk(req.params.id);
  if (!dispute) return res.status(404).json({ success: false, message: 'Dispute not found.' });

  await dispute.update({
    status: req.body.status || 'resolved',
    resolution_note: sanitizeText(req.body.resolution_note || ''),
    resolved_by: req.user.id,
    resolved_at: new Date(),
  });

  notify({
    userId: dispute.raised_by,
    type: 'dispute_resolved',
    title: 'Dispute Updated',
    message: `Your dispute status is now "${dispute.status}". ${dispute.resolution_note || ''}`,
    link: `/bookings/${dispute.booking_id}`,
  }).catch(() => {});

  res.json({ success: true, message: 'Dispute updated.', dispute });
});

// GET /api/admin/payments
const listAllPayments = asyncHandler(async (req, res) => {
  const payments = await Payment.findAll({
    include: [
      { model: Booking, as: 'booking', attributes: ['id', 'booking_code', 'service_title', 'status'] },
      { model: User, as: 'seeker', attributes: ['id', 'full_name', 'email'] },
      { model: User, as: 'workerUser', attributes: ['id', 'full_name', 'email'] },
    ],
    order: [['created_at', 'DESC']],
    limit: 150,
  });

  const paid = payments.filter((p) => p.status === 'paid');
  res.json({
    success: true,
    summary: {
      totalVolume: Number(paid.reduce((s, p) => s + Number(p.amount), 0).toFixed(2)),
      platformRevenue: Number(paid.reduce((s, p) => s + Number(p.platform_fee), 0).toFixed(2)),
      refundedTotal: Number(
        payments.filter((p) => p.status === 'refunded').reduce((s, p) => s + Number(p.amount), 0).toFixed(2)
      ),
    },
    payments,
  });
});

// Categories CRUD
const listCategories = asyncHandler(async (_req, res) => {
  const categories = await ServiceCategory.findAll({ order: [['sort_order', 'ASC'], ['name', 'ASC']] });
  res.json({ success: true, categories });
});

const createCategory = asyncHandler(async (req, res) => {
  const name = sanitizeText(req.body.name);
  const slug = slugify(req.body.slug || name);
  const icon = req.file ? getPublicFileUrl(req, req.file.filename) : sanitizeText(req.body.icon || 'Wrench');
  const category = await ServiceCategory.create({
    name,
    slug,
    description: sanitizeText(req.body.description || ''),
    icon,
    base_rate: Math.max(50, Number(req.body.base_rate || 350)),
    is_active: req.body.is_active !== false,
    sort_order: Number(req.body.sort_order || 99),
  });
  res.status(201).json({ success: true, message: 'Category created.', category });
});

const updateCategory = asyncHandler(async (req, res) => {
  const category = await ServiceCategory.findByPk(req.params.id);
  if (!category) return res.status(404).json({ success: false, message: 'Category not found.' });
  await category.update({
    name: req.body.name !== undefined ? sanitizeText(req.body.name) : category.name,
    slug: req.body.name !== undefined ? slugify(req.body.name) : category.slug,
    description: req.body.description !== undefined ? sanitizeText(req.body.description) : category.description,
    icon: req.file ? getPublicFileUrl(req, req.file.filename) : req.body.icon !== undefined ? sanitizeText(req.body.icon) : category.icon,
    base_rate: req.body.base_rate !== undefined ? Math.max(50, Number(req.body.base_rate)) : category.base_rate,
    is_active: req.body.is_active !== undefined ? Boolean(req.body.is_active) : category.is_active,
  });
  res.json({ success: true, message: 'Category updated.', category });
});

const deleteCategory = asyncHandler(async (req, res) => {
  const inUse = await WorkerProfile.count({ where: { category_id: req.params.id } });
  if (inUse > 0) {
    return res.status(400).json({
      success: false,
      message: `Cannot delete category used by ${inUse} worker(s). Deactivate it instead.`,
    });
  }
  const deleted = await ServiceCategory.destroy({ where: { id: req.params.id } });
  if (!deleted) return res.status(404).json({ success: false, message: 'Category not found.' });
  res.json({ success: true, message: 'Category deleted.' });
});

// Reviews Moderation
const listAllReviews = asyncHandler(async (_req, res) => {
  const reviews = await Review.findAll({
    include: [
      { model: User, as: 'seeker', attributes: ['id', 'full_name', 'email'] },
      { model: User, as: 'workerUser', attributes: ['id', 'full_name', 'email'] },
      { model: Booking, as: 'booking', attributes: ['id', 'booking_code', 'service_title'] },
    ],
    order: [['created_at', 'DESC']],
  });
  res.json({ success: true, reviews });
});

const moderateReview = asyncHandler(async (req, res) => {
  const review = await Review.findByPk(req.params.id);
  if (!review) return res.status(404).json({ success: false, message: 'Review not found.' });
  await review.update({
    is_hidden: req.body.is_hidden !== undefined ? Boolean(req.body.is_hidden) : review.is_hidden,
    is_flagged: req.body.is_flagged !== undefined ? Boolean(req.body.is_flagged) : review.is_flagged,
    admin_note: req.body.admin_note !== undefined ? sanitizeText(req.body.admin_note) : review.admin_note,
  });
  await recalculateWorkerRating(review.worker_profile_id);
  res.json({ success: true, message: 'Review updated.', review });
});

const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findByPk(req.params.id);
  if (!review) return res.status(404).json({ success: false, message: 'Review not found.' });
  const wpId = review.worker_profile_id;
  await review.destroy();
  await recalculateWorkerRating(wpId);
  res.json({ success: true, message: 'Review removed.' });
});

// Admin Settings
const getSettings = asyncHandler(async (_req, res) => {
  const rows = await AdminSetting.findAll({ order: [['group_name', 'ASC'], ['setting_key', 'ASC']] });
  res.json({ success: true, settings: rows });
});

const updateSettings = asyncHandler(async (req, res) => {
  const entries = req.body.settings || req.body;
  const pairs = Array.isArray(entries)
    ? entries.map((e) => [e.setting_key, e.setting_value])
    : Object.entries(entries);

  for (const [key, val] of pairs) {
    if (!key) continue;
    const [setting, created] = await AdminSetting.findOrCreate({
      where: { setting_key: String(key) },
      defaults: { setting_value: String(val), group_name: 'platform', updated_by: req.user.id },
    });
    if (!created) {
      await setting.update({ setting_value: String(val), updated_by: req.user.id });
    }
  }
  const rows = await AdminSetting.findAll({ order: [['group_name', 'ASC'], ['setting_key', 'ASC']] });
  res.json({ success: true, message: 'Settings saved.', settings: rows });
});

module.exports = {
  getDashboard,
  listUsers,
  updateUserStatus,
  listWorkers,
  approveWorker,
  rejectWorker,
  suspendWorker,
  listAllBookings,
  listDisputes,
  resolveDispute,
  listAllPayments,
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  listAllReviews,
  moderateReview,
  deleteReview,
  getSettings,
  updateSettings,
};
