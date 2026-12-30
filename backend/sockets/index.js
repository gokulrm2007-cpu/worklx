const jwt = require('jsonwebtoken');
const { getAccessSecret } = require('../middleware/auth');
const { User, Conversation, Booking, WorkerProfile, WorkerLocation } = require('../models');
const { haversineKm } = require('../utils/helpers');
const { setIO } = require('../services/notification.service');

const onlineUsers = new Map(); // userId -> Set<socketId>

const isUserOnline = (userId) => {
  const set = onlineUsers.get(Number(userId));
  return Boolean(set && set.size > 0);
};

const getOnlineUserIds = () => Array.from(onlineUsers.keys());

const initSockets = (io) => {
  setIO(io);

  // Optional JWT authentication on socket handshake
  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers?.authorization || '').replace(/^Bearer\s+/i, '');
      if (!token) {
        return next(new Error('Authentication required'));
      }
      const decoded = jwt.verify(token, getAccessSecret());
      const user = await User.findByPk(decoded.sub, {
        attributes: ['id', 'full_name', 'role', 'avatar_url', 'is_active', 'is_suspended', 'token_version'],
      });
      if (!user || !user.is_active || user.is_suspended || (user.token_version || 0) !== (decoded.tv || 0)) {
        return next(new Error('Invalid socket session'));
      }
      socket.user = user;
      next();
    } catch (_) {
      next(new Error('Authentication failed'));
    }
  });

  io.on('connection', (socket) => {
    const userId = Number(socket.user.id);
    if (!onlineUsers.has(userId)) {
      onlineUsers.set(userId, new Set());
    }
    onlineUsers.get(userId).add(socket.id);

    socket.join(`user_${userId}`);
    if (socket.user.role === 'admin') {
      socket.join('admins');
    }

    io.emit('user_presence', { userId, online: true });
    socket.emit('online_users_snapshot', { userIds: getOnlineUserIds() });

    // Authorized conversation room join
    socket.on('join_conversation', async (conversationId, ack) => {
      try {
        const conv = await Conversation.findByPk(conversationId);
        if (!conv) return ack?.({ ok: false, message: 'Conversation not found' });
        const allowed =
          conv.seeker_id === userId ||
          conv.worker_user_id === userId ||
          socket.user.role === 'admin';
        if (!allowed) return ack?.({ ok: false, message: 'Not authorized for this conversation' });
        socket.join(`conversation_${conv.id}`);
        ack?.({ ok: true });
      } catch (err) {
        ack?.({ ok: false, message: err.message });
      }
    });

    socket.on('leave_conversation', (conversationId) => {
      socket.leave(`conversation_${conversationId}`);
    });

    socket.on('typing', ({ conversationId, isTyping }) => {
      if (!conversationId) return;
      socket.to(`conversation_${conversationId}`).emit('user_typing', {
        conversationId: Number(conversationId),
        userId,
        userName: socket.user.full_name,
        isTyping: Boolean(isTyping),
      });
    });

    // Authorized booking tracking room join
    socket.on('join_booking_room', async (bookingId, ack) => {
      try {
        const booking = await Booking.findByPk(bookingId);
        if (!booking) return ack?.({ ok: false, message: 'Booking not found' });
        const allowed =
          booking.seeker_id === userId ||
          booking.worker_user_id === userId ||
          socket.user.role === 'admin';
        if (!allowed) return ack?.({ ok: false, message: 'Not authorized' });
        socket.join(`booking_${booking.id}`);
        ack?.({ ok: true });
      } catch (err) {
        ack?.({ ok: false, message: err.message });
      }
    });

    // Live worker location broadcast (strictly worker of that booking)
    socket.on('update_worker_location', async ({ bookingId, latitude, longitude, heading, speed, accuracy, source }) => {
      try {
        if (!bookingId || latitude === undefined || longitude === undefined) return;
        const booking = await Booking.findByPk(bookingId);
        if (!booking || booking.worker_user_id !== userId) return;

        const profile = await WorkerProfile.findOne({ where: { user_id: userId } });
        if (!profile) return;

        const locSource = source === 'demo_simulator' ? 'demo_simulator' : 'gps';
        const loc = await WorkerLocation.create({
          booking_id: booking.id,
          worker_profile_id: profile.id,
          worker_user_id: userId,
          latitude,
          longitude,
          heading: heading ?? null,
          speed: speed ?? null,
          accuracy: accuracy ?? null,
          source: locSource,
          is_sharing: true,
        });

        const distanceKm = haversineKm(latitude, longitude, booking.latitude, booking.longitude);
        const etaMinutes = distanceKm !== null ? Math.max(2, Math.round((distanceKm / 25) * 60)) : null;

        io.to(`booking_${booking.id}`).emit('worker_location_updated', {
          bookingId: booking.id,
          latitude: Number(latitude),
          longitude: Number(longitude),
          heading,
          speed,
          accuracy,
          source: locSource,
          distanceKm,
          etaMinutes,
          updatedAt: loc.created_at,
        });
      } catch (err) {
        console.error('[WORKLX Socket] Location update error:', err.message);
      }
    });

    socket.on('disconnect', () => {
      const set = onlineUsers.get(userId);
      if (set) {
        set.delete(socket.id);
        if (set.size === 0) {
          onlineUsers.delete(userId);
          io.emit('user_presence', { userId, online: false });
        }
      }
    });
  });
};

module.exports = { initSockets, isUserOnline, getOnlineUserIds };
