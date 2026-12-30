const { Op } = require('sequelize');
const { Conversation, Message, Booking, User } = require('../models');
const { notify, getIO } = require('../services/notification.service');
const { isUserOnline } = require('../sockets');
const { sanitizeText, asyncHandler } = require('../utils/helpers');

const isParticipant = (conv, user) =>
  user.role === 'admin' || conv.seeker_id === user.id || conv.worker_user_id === user.id;

// GET /api/messages/conversations
const listConversations = asyncHandler(async (req, res) => {
  const where =
    req.user.role === 'admin'
      ? {}
      : {
          [Op.or]: [{ seeker_id: req.user.id }, { worker_user_id: req.user.id }],
        };

  const convs = await Conversation.findAll({
    where,
    include: [
      { model: User, as: 'seeker', attributes: ['id', 'full_name', 'avatar_url', 'role', 'city'] },
      { model: User, as: 'workerUser', attributes: ['id', 'full_name', 'avatar_url', 'role', 'city'] },
      { model: Booking, as: 'booking', attributes: ['id', 'booking_code', 'service_title', 'status', 'booking_date'] },
    ],
    order: [['last_message_at', 'DESC'], ['updated_at', 'DESC']],
  });

  const enriched = await Promise.all(
    convs.map(async (c) => {
      const unreadCount = await Message.count({
        where: { conversation_id: c.id, receiver_id: req.user.id, is_read: false },
      });
      const json = c.toJSON();
      const otherUser = req.user.id === c.seeker_id ? json.workerUser : json.seeker;
      return {
        ...json,
        unreadCount,
        otherUser: otherUser ? { ...otherUser, online: isUserOnline(otherUser.id) } : null,
      };
    })
  );

  res.json({ success: true, conversations: enriched });
});

// POST /api/messages/conversations (Get or create conversation for a booking)
const createOrGetConversation = asyncHandler(async (req, res) => {
  const { booking_id } = req.body;
  if (!booking_id) {
    return res.status(400).json({ success: false, message: 'booking_id is required.' });
  }
  const booking = await Booking.findByPk(booking_id);
  if (!booking) return res.status(404).json({ success: false, message: 'Booking not found.' });

  if (
    req.user.role !== 'admin' &&
    booking.seeker_id !== req.user.id &&
    booking.worker_user_id !== req.user.id
  ) {
    return res.status(403).json({ success: false, message: 'Only booking participants can open this conversation.' });
  }

  const [conversation] = await Conversation.findOrCreate({
    where: { booking_id: booking.id },
    defaults: {
      seeker_id: booking.seeker_id,
      worker_user_id: booking.worker_user_id,
      last_message_at: new Date(),
      last_message_preview: `Booking ${booking.booking_code}`,
    },
  });

  res.json({ success: true, conversation });
});

// GET /api/messages/:conversationId
const getMessages = asyncHandler(async (req, res) => {
  const conv = await Conversation.findByPk(req.params.conversationId, {
    include: [
      { model: User, as: 'seeker', attributes: ['id', 'full_name', 'avatar_url', 'role'] },
      { model: User, as: 'workerUser', attributes: ['id', 'full_name', 'avatar_url', 'role'] },
      { model: Booking, as: 'booking', attributes: ['id', 'booking_code', 'service_title', 'status', 'booking_date'] },
    ],
  });
  if (!conv) return res.status(404).json({ success: false, message: 'Conversation not found.' });
  if (!isParticipant(conv, req.user)) {
    return res.status(403).json({ success: false, message: 'Access denied. Only booking participants may view this conversation.' });
  }

  const messages = await Message.findAll({
    where: { conversation_id: conv.id },
    include: [{ model: User, as: 'sender', attributes: ['id', 'full_name', 'avatar_url', 'role'] }],
    order: [['created_at', 'ASC']],
  });

  // Mark incoming messages as read automatically
  const [updatedCount] = await Message.update(
    { is_read: true, read_at: new Date() },
    { where: { conversation_id: conv.id, receiver_id: req.user.id, is_read: false } }
  );

  if (updatedCount > 0) {
    const io = getIO();
    if (io) {
      io.to(`conversation_${conv.id}`).emit('messages_read', {
        conversationId: conv.id,
        readBy: req.user.id,
        readAt: new Date().toISOString(),
      });
    }
  }

  const otherUser =
    req.user.id === conv.seeker_id ? conv.workerUser?.toJSON() : conv.seeker?.toJSON();

  res.json({
    success: true,
    conversation: {
      ...conv.toJSON(),
      otherUser: otherUser ? { ...otherUser, online: isUserOnline(otherUser.id) } : null,
    },
    messages,
  });
});

// POST /api/messages
const sendMessage = asyncHandler(async (req, res) => {
  const { conversation_id, body, message_type } = req.body;
  const text = sanitizeText(body || '');
  if (!text) return res.status(400).json({ success: false, message: 'Message body cannot be empty.' });

  const conv = await Conversation.findByPk(conversation_id);
  if (!conv) return res.status(404).json({ success: false, message: 'Conversation not found.' });
  if (!isParticipant(conv, req.user)) {
    return res.status(403).json({ success: false, message: 'Only booking participants may send messages here.' });
  }

  const receiverId = req.user.id === conv.seeker_id ? conv.worker_user_id : conv.seeker_id;

  const message = await Message.create({
    conversation_id: conv.id,
    sender_id: req.user.id,
    receiver_id: receiverId,
    body: text,
    message_type: ['text', 'quick_reply'].includes(message_type) ? message_type : 'text',
    is_read: false,
  });

  await conv.update({
    last_message_at: new Date(),
    last_message_preview: text.slice(0, 120),
  });

  const payload = {
    ...message.toJSON(),
    sender: {
      id: req.user.id,
      full_name: req.user.full_name,
      avatar_url: req.user.avatar_url,
      role: req.user.role,
    },
  };

  const io = getIO();
  if (io) {
    io.to(`conversation_${conv.id}`).emit('new_message', payload);
    io.to(`user_${receiverId}`).emit('conversation_updated', {
      conversationId: conv.id,
      lastMessagePreview: text.slice(0, 120),
      lastMessageAt: new Date().toISOString(),
      fromUserId: req.user.id,
    });
  }

  notify({
    userId: receiverId,
    type: 'new_message',
    title: `Message from ${req.user.full_name}`,
    message: text.slice(0, 140),
    link: `/messages/${conv.id}`,
    data: { conversationId: conv.id },
  }).catch(() => {});

  res.status(201).json({ success: true, message: payload });
});

// PATCH /api/messages/:conversationId/read
const markConversationRead = asyncHandler(async (req, res) => {
  const conv = await Conversation.findByPk(req.params.conversationId);
  if (!conv || !isParticipant(conv, req.user)) {
    return res.status(403).json({ success: false, message: 'Not authorized.' });
  }
  await Message.update(
    { is_read: true, read_at: new Date() },
    { where: { conversation_id: conv.id, receiver_id: req.user.id, is_read: false } }
  );
  res.json({ success: true, message: 'Conversation marked as read.' });
});

module.exports = {
  listConversations,
  createOrGetConversation,
  getMessages,
  sendMessage,
  markConversationRead,
};
