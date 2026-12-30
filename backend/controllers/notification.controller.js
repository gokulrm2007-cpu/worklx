const { Notification } = require('../models');
const { getPagination, asyncHandler } = require('../utils/helpers');

// GET /api/notifications
const listNotifications = asyncHandler(async (req, res) => {
  const { page, limit, offset } = getPagination(req.query, 20);
  const where = { user_id: req.user.id };
  if (req.query.unreadOnly === 'true') where.is_read = false;

  const [{ count, rows }, unreadCount] = await Promise.all([
    Notification.findAndCountAll({
      where,
      order: [['created_at', 'DESC']],
      limit,
      offset,
    }),
    Notification.count({ where: { user_id: req.user.id, is_read: false } }),
  ]);

  res.json({
    success: true,
    notifications: rows,
    unreadCount,
    pagination: { page, limit, total: count, pages: Math.max(1, Math.ceil(count / limit)) },
  });
});

// PATCH /api/notifications/:id/read
const markAsRead = asyncHandler(async (req, res) => {
  const notif = await Notification.findOne({ where: { id: req.params.id, user_id: req.user.id } });
  if (!notif) return res.status(404).json({ success: false, message: 'Notification not found.' });
  await notif.update({ is_read: true, read_at: new Date() });
  const unreadCount = await Notification.count({ where: { user_id: req.user.id, is_read: false } });
  res.json({ success: true, notification: notif, unreadCount });
});

// PATCH /api/notifications/read-all
const markAllRead = asyncHandler(async (req, res) => {
  await Notification.update(
    { is_read: true, read_at: new Date() },
    { where: { user_id: req.user.id, is_read: false } }
  );
  res.json({ success: true, unreadCount: 0, message: 'All notifications marked as read.' });
});

// DELETE /api/notifications/:id
const deleteNotification = asyncHandler(async (req, res) => {
  const deleted = await Notification.destroy({ where: { id: req.params.id, user_id: req.user.id } });
  if (!deleted) return res.status(404).json({ success: false, message: 'Notification not found.' });
  res.json({ success: true, message: 'Notification deleted.' });
});

module.exports = { listNotifications, markAsRead, markAllRead, deleteNotification };
