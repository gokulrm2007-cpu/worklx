const { Notification, User } = require('../models');
const { sendEmail } = require('./email.service');

let ioInstance = null;

const setIO = (io) => {
  ioInstance = io;
};

const getIO = () => ioInstance;

const notify = async ({ userId, type, title, message, link = null, data = null, email = false, emailSubject = null }) => {
  try {
    const notification = await Notification.create({
      user_id: userId,
      type: type || 'general',
      title,
      message,
      link,
      data,
      is_read: false,
    });

    if (ioInstance) {
      ioInstance.to(`user_${userId}`).emit('new_notification', notification.toJSON());
    }

    if (email) {
      const user = await User.findByPk(userId, { attributes: ['email', 'full_name'] });
      if (user?.email) {
        sendEmail({
          to: user.email,
          subject: emailSubject || `WORKLX: ${title}`,
          title,
          text: message,
          html: `<p>Hi ${user.full_name},</p><p>${message}</p>${
            link ? `<p style="margin-top:16px;"><a href="${(process.env.CLIENT_URL || 'http://localhost:5173')}${link}" style="background:#2563eb;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;display:inline-block;">Open in WORKLX</a></p>` : ''
          }`,
        }).catch(() => {});
      }
    }

    return notification;
  } catch (err) {
    console.error('[WORKLX Notification] Error:', err.message);
    return null;
  }
};

const notifyAdmins = async ({ type, title, message, link = '/admin/dashboard', data = null }) => {
  const admins = await User.findAll({ where: { role: 'admin', is_active: true }, attributes: ['id'] });
  return Promise.all(
    admins.map((admin) => notify({ userId: admin.id, type, title, message, link, data }))
  );
};

module.exports = { setIO, getIO, notify, notifyAdmins };
