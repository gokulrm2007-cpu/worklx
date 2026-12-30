const express = require('express');
const router = express.Router();
const { ServiceCategory, WorkerProfile } = require('../models');
const { asyncHandler } = require('../utils/helpers');

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const categories = await ServiceCategory.findAll({
      where: { is_active: true },
      order: [['sort_order', 'ASC'], ['name', 'ASC']],
    });

    const enriched = await Promise.all(
      categories.map(async (c) => ({
        ...c.toJSON(),
        workerCount: await WorkerProfile.count({ where: { category_id: c.id, approval_status: 'approved' } }),
      }))
    );

    res.json({ success: true, categories: enriched });
  })
);

module.exports = router;
