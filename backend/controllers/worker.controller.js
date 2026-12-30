const { Op } = require('sequelize');
const {
  User,
  WorkerProfile,
  WorkerService,
  ServiceCategory,
  Review,
  Booking,
  Payment,
} = require('../models');
const { getPublicFileUrl } = require('../middleware/upload');
const { sanitizeText, haversineKm, getPagination, asyncHandler } = require('../utils/helpers');

const WORKER_INCLUDES = [
  {
    model: User,
    as: 'user',
    attributes: ['id', 'full_name', 'avatar_url', 'city', 'is_active', 'is_suspended', 'is_email_verified', 'last_login_at'],
    where: { is_active: true, is_suspended: false },
  },
  {
    model: ServiceCategory,
    as: 'category',
    attributes: ['id', 'name', 'slug', 'icon', 'base_rate'],
  },
  {
    model: WorkerService,
    as: 'services',
    where: { is_active: true },
    required: false,
  },
];

// GET /api/workers (Public discovery with full search/filter/nearby)
const listWorkers = asyncHandler(async (req, res) => {
  const { page, limit, offset } = getPagination(req.query, 12);
  const {
    q,
    category,
    city,
    skills,
    minRate,
    maxRate,
    minRating,
    minExperience,
    available,
    sort,
    lat,
    lng,
    includeUnverified,
  } = req.query;

  const where = {};
  // Only approved workers appear publicly as verified professionals (admins may request all)
  if (!(req.user?.role === 'admin' && includeUnverified === 'true')) {
    where.approval_status = 'approved';
  }

  if (available === 'true') where.is_available = true;
  if (city) where.city = { [Op.like]: `%${String(city).trim()}%` };
  if (minRate || maxRate) {
    where.hourly_rate = {};
    if (minRate) where.hourly_rate[Op.gte] = Number(minRate);
    if (maxRate) where.hourly_rate[Op.lte] = Number(maxRate);
  }
  if (minRating) where.avg_rating = { [Op.gte]: Number(minRating) };
  if (minExperience) where.experience_years = { [Op.gte]: Number(minExperience) };

  const include = [
    { ...WORKER_INCLUDES[0] },
    {
      ...WORKER_INCLUDES[1],
      ...(category && category !== 'all'
        ? {
            where: {
              [Op.or]: [
                { slug: category },
                ...(Number.isInteger(Number(category)) ? [{ id: Number(category) }] : []),
                { name: { [Op.like]: `%${category}%` } },
              ],
            },
          }
        : {}),
    },
    WORKER_INCLUDES[2],
  ];

  let order = [['avg_rating', 'DESC'], ['completed_jobs', 'DESC']];
  if (sort === 'rate_asc') order = [['hourly_rate', 'ASC']];
  else if (sort === 'rate_desc') order = [['hourly_rate', 'DESC']];
  else if (sort === 'experience') order = [['experience_years', 'DESC']];
  else if (sort === 'jobs') order = [['completed_jobs', 'DESC']];
  else if (sort === 'newest') order = [['created_at', 'DESC']];

  const rows = await WorkerProfile.findAll({ where, include, order });

  // Apply keyword & skill filters safely across dialects (MySQL JSON + SQLite JSON)
  let filtered = rows.map((r) => {
    const json = r.toJSON();
    if (lat !== undefined && lng !== undefined && json.latitude !== null && json.longitude !== null) {
      json.distanceKm = haversineKm(lat, lng, json.latitude, json.longitude);
    } else {
      json.distanceKm = null;
    }
    return json;
  });

  if (q) {
    const term = String(q).trim().toLowerCase();
    filtered = filtered.filter((w) => {
      const skillStr = Array.isArray(w.skills) ? w.skills.join(' ') : String(w.skills || '');
      const svcStr = (w.services || []).map((s) => `${s.title} ${s.description || ''}`).join(' ');
      return (
        String(w.user?.full_name || '').toLowerCase().includes(term) ||
        String(w.headline || '').toLowerCase().includes(term) ||
        String(w.bio || '').toLowerCase().includes(term) ||
        String(w.city || '').toLowerCase().includes(term) ||
        String(w.category?.name || '').toLowerCase().includes(term) ||
        skillStr.toLowerCase().includes(term) ||
        svcStr.toLowerCase().includes(term)
      );
    });
  }

  if (skills) {
    const reqSkills = String(skills).split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
    if (reqSkills.length > 0) {
      filtered = filtered.filter((w) => {
        const wSkills = (Array.isArray(w.skills) ? w.skills : []).map((s) => String(s).toLowerCase());
        return reqSkills.some((rs) => wSkills.some((ws) => ws.includes(rs)));
      });
    }
  }

  if (sort === 'nearby' && lat !== undefined && lng !== undefined) {
    filtered.sort((a, b) => (a.distanceKm ?? 99999) - (b.distanceKm ?? 99999));
  }

  const total = filtered.length;
  const paginated = filtered.slice(offset, offset + limit);

  res.json({
    success: true,
    workers: paginated,
    pagination: {
      page,
      limit,
      total,
      pages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

// GET /api/workers/:id
const getWorkerById = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const worker = await WorkerProfile.findOne({
    where: { [Op.or]: [{ id }, { user_id: id }] },
    include: [
      {
        model: User,
        as: 'user',
        attributes: ['id', 'full_name', 'avatar_url', 'city', 'is_email_verified', 'created_at'],
      },
      {
        model: ServiceCategory,
        as: 'category',
        attributes: ['id', 'name', 'slug', 'icon', 'base_rate'],
      },
      {
        model: WorkerService,
        as: 'services',
        where: { is_active: true },
        required: false,
      },
    ],
  });

  if (!worker) {
    return res.status(404).json({ success: false, message: 'Worker profile not found.' });
  }

  // Only allow owner or admin to view unapproved/rejected profiles
  if (
    worker.approval_status !== 'approved' &&
    req.user?.id !== worker.user_id &&
    req.user?.role !== 'admin'
  ) {
    return res.status(404).json({ success: false, message: 'Worker profile is not publicly available.' });
  }

  const reviews = await Review.findAll({
    where: { worker_profile_id: worker.id, is_hidden: false },
    include: [{ model: User, as: 'seeker', attributes: ['id', 'full_name', 'avatar_url', 'city'] }],
    order: [['created_at', 'DESC']],
    limit: 20,
  });

  res.json({
    success: true,
    worker: {
      ...worker.toJSON(),
      reviews,
    },
  });
});

// GET /api/workers/me/profile
const getMyWorkerProfile = asyncHandler(async (req, res) => {
  const worker = await WorkerProfile.findOne({
    where: { user_id: req.user.id },
    include: [
      { model: User, as: 'user', attributes: ['id', 'full_name', 'email', 'phone', 'avatar_url', 'city', 'address', 'is_email_verified'] },
      { model: ServiceCategory, as: 'category' },
      { model: WorkerService, as: 'services' },
    ],
  });
  if (!worker) {
    return res.status(404).json({ success: false, message: 'Worker profile not found.' });
  }
  res.json({ success: true, worker });
});

// PUT /api/workers/profile
const updateMyWorkerProfile = asyncHandler(async (req, res) => {
  const worker = await WorkerProfile.findOne({ where: { user_id: req.user.id } });
  if (!worker) {
    return res.status(404).json({ success: false, message: 'Worker profile not found.' });
  }

  const updates = {};
  if (req.body.headline !== undefined) updates.headline = sanitizeText(req.body.headline);
  if (req.body.bio !== undefined) updates.bio = sanitizeText(req.body.bio);
  if (req.body.city !== undefined) updates.city = sanitizeText(req.body.city);
  if (req.body.address !== undefined) updates.address = sanitizeText(req.body.address);
  if (req.body.experience_years !== undefined) updates.experience_years = Math.max(0, Number(req.body.experience_years));
  if (req.body.hourly_rate !== undefined) updates.hourly_rate = Math.max(50, Number(req.body.hourly_rate));
  if (req.body.category_id !== undefined) updates.category_id = Number(req.body.category_id);
  if (req.body.latitude !== undefined && req.body.latitude !== '') updates.latitude = Number(req.body.latitude);
  if (req.body.longitude !== undefined && req.body.longitude !== '') updates.longitude = Number(req.body.longitude);
  if (req.body.skills !== undefined) {
    let skills = req.body.skills;
    if (typeof skills === 'string') {
      try {
        const parsed = JSON.parse(skills);
        skills = Array.isArray(parsed) ? parsed : skills.split(',').map((s) => s.trim()).filter(Boolean);
      } catch {
        skills = skills.split(',').map((s) => s.trim()).filter(Boolean);
      }
    }
    updates.skills = Array.isArray(skills) ? skills.map(sanitizeText).filter(Boolean) : [];
  }

  await worker.update(updates);

  if (req.file) {
    const url = getPublicFileUrl(req, req.file.filename);
    await req.user.update({ avatar_url: url });
  }
  if (req.body.full_name || req.body.phone) {
    await req.user.update({
      ...(req.body.full_name ? { full_name: sanitizeText(req.body.full_name) } : {}),
      ...(req.body.phone ? { phone: sanitizeText(req.body.phone) } : {}),
    });
  }

  const refreshed = await WorkerProfile.findByPk(worker.id, {
    include: [
      { model: User, as: 'user', attributes: ['id', 'full_name', 'email', 'phone', 'avatar_url', 'city', 'address', 'is_email_verified'] },
      { model: ServiceCategory, as: 'category' },
      { model: WorkerService, as: 'services' },
    ],
  });

  res.json({ success: true, message: 'Worker profile updated.', worker: refreshed });
});

// PUT /api/workers/availability
const updateAvailability = asyncHandler(async (req, res) => {
  const worker = await WorkerProfile.findOne({ where: { user_id: req.user.id } });
  if (!worker) {
    return res.status(404).json({ success: false, message: 'Worker profile not found.' });
  }
  const isAvailable = Boolean(req.body.is_available);
  await worker.update({ is_available: isAvailable });
  res.json({
    success: true,
    message: isAvailable ? 'You are now marked as Available.' : 'You are now marked as Unavailable.',
    is_available: isAvailable,
  });
});

// POST /api/workers/services
const addService = asyncHandler(async (req, res) => {
  const worker = await WorkerProfile.findOne({ where: { user_id: req.user.id } });
  if (!worker) return res.status(404).json({ success: false, message: 'Worker profile not found.' });

  const service = await WorkerService.create({
    worker_profile_id: worker.id,
    category_id: Number(req.body.category_id || worker.category_id),
    title: sanitizeText(req.body.title),
    description: sanitizeText(req.body.description || ''),
    price: Math.max(50, Number(req.body.price)),
    pricing_type: req.body.pricing_type === 'fixed' ? 'fixed' : 'hourly',
    duration_minutes: Math.max(15, Number(req.body.duration_minutes || 60)),
    is_active: true,
  });

  res.status(201).json({ success: true, message: 'Service added.', service });
});

// PUT /api/workers/services/:serviceId
const updateService = asyncHandler(async (req, res) => {
  const worker = await WorkerProfile.findOne({ where: { user_id: req.user.id } });
  const service = await WorkerService.findOne({
    where: { id: req.params.serviceId, worker_profile_id: worker?.id },
  });
  if (!service) return res.status(404).json({ success: false, message: 'Service not found.' });

  await service.update({
    title: req.body.title !== undefined ? sanitizeText(req.body.title) : service.title,
    description: req.body.description !== undefined ? sanitizeText(req.body.description) : service.description,
    price: req.body.price !== undefined ? Math.max(50, Number(req.body.price)) : service.price,
    pricing_type: req.body.pricing_type !== undefined ? req.body.pricing_type : service.pricing_type,
    duration_minutes: req.body.duration_minutes !== undefined ? Number(req.body.duration_minutes) : service.duration_minutes,
    is_active: req.body.is_active !== undefined ? Boolean(req.body.is_active) : service.is_active,
  });

  res.json({ success: true, message: 'Service updated.', service });
});

// DELETE /api/workers/services/:serviceId
const deleteService = asyncHandler(async (req, res) => {
  const worker = await WorkerProfile.findOne({ where: { user_id: req.user.id } });
  const deleted = await WorkerService.destroy({
    where: { id: req.params.serviceId, worker_profile_id: worker?.id },
  });
  if (!deleted) return res.status(404).json({ success: false, message: 'Service not found.' });
  res.json({ success: true, message: 'Service removed.' });
});

// GET /api/workers/me/stats
const getMyStats = asyncHandler(async (req, res) => {
  const worker = await WorkerProfile.findOne({ where: { user_id: req.user.id } });
  if (!worker) return res.status(404).json({ success: false, message: 'Worker profile not found.' });

  const bookings = await Booking.findAll({
    where: { worker_user_id: req.user.id },
    attributes: ['status', 'total_amount', 'subtotal', 'platform_commission', 'payment_status', 'created_at'],
  });

  const payments = await Payment.findAll({
    where: { worker_user_id: req.user.id, status: 'paid' },
    attributes: ['worker_payout', 'created_at'],
  });

  const totalEarnings = payments.reduce((sum, p) => sum + Number(p.worker_payout || 0), 0);

  const stats = {
    totalEarnings: Number(totalEarnings.toFixed(2)),
    totalBookings: bookings.length,
    pendingRequests: bookings.filter((b) => b.status === 'Pending').length,
    acceptedBookings: bookings.filter((b) => ['Accepted', 'Confirmed', 'In Progress'].includes(b.status)).length,
    completedJobs: bookings.filter((b) => b.status === 'Completed').length,
    avgRating: Number(worker.avg_rating || 0),
    totalReviews: worker.total_reviews || 0,
    isAvailable: worker.is_available,
    approvalStatus: worker.approval_status,
    isVerified: worker.is_verified,
  };

  res.json({ success: true, stats });
});

// GET /api/workers/me/earnings
const getMyEarnings = asyncHandler(async (req, res) => {
  const payments = await Payment.findAll({
    where: { worker_user_id: req.user.id },
    include: [
      { model: Booking, as: 'booking', attributes: ['id', 'booking_code', 'service_title', 'booking_date', 'status'] },
      { model: User, as: 'seeker', attributes: ['id', 'full_name'] },
    ],
    order: [['created_at', 'DESC']],
  });

  const paid = payments.filter((p) => p.status === 'paid');
  const totalPayout = paid.reduce((s, p) => s + Number(p.worker_payout || 0), 0);
  const totalFees = paid.reduce((s, p) => s + Number(p.platform_fee || 0), 0);

  res.json({
    success: true,
    summary: {
      totalPayout: Number(totalPayout.toFixed(2)),
      totalFees: Number(totalFees.toFixed(2)),
      paidCount: paid.length,
    },
    payments,
  });
});

module.exports = {
  listWorkers,
  getWorkerById,
  getMyWorkerProfile,
  updateMyWorkerProfile,
  updateAvailability,
  addService,
  updateService,
  deleteService,
  getMyStats,
  getMyEarnings,
};
