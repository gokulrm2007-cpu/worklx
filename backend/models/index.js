const { sequelize } = require('../config/database');
const User = require('./User');
const ServiceCategory = require('./ServiceCategory');
const WorkerProfile = require('./WorkerProfile');
const WorkerService = require('./WorkerService');
const Booking = require('./Booking');
const BookingStatusHistory = require('./BookingStatusHistory');
const Payment = require('./Payment');
const Review = require('./Review');
const Conversation = require('./Conversation');
const Message = require('./Message');
const Notification = require('./Notification');
const WorkerLocation = require('./WorkerLocation');
const Dispute = require('./Dispute');
const PasswordReset = require('./PasswordReset');
const EmailVerification = require('./EmailVerification');
const AdminSetting = require('./AdminSetting');

// User <-> WorkerProfile (1:1)
User.hasOne(WorkerProfile, { foreignKey: 'user_id', as: 'workerProfile', onDelete: 'CASCADE' });
WorkerProfile.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// ServiceCategory <-> WorkerProfile (1:N)
ServiceCategory.hasMany(WorkerProfile, { foreignKey: 'category_id', as: 'workers' });
WorkerProfile.belongsTo(ServiceCategory, { foreignKey: 'category_id', as: 'category' });

// WorkerProfile <-> WorkerService (1:N)
WorkerProfile.hasMany(WorkerService, {
  foreignKey: 'worker_profile_id',
  as: 'services',
  onDelete: 'CASCADE',
});
WorkerService.belongsTo(WorkerProfile, { foreignKey: 'worker_profile_id', as: 'workerProfile' });
ServiceCategory.hasMany(WorkerService, { foreignKey: 'category_id', as: 'workerServices' });
WorkerService.belongsTo(ServiceCategory, { foreignKey: 'category_id', as: 'category' });

// Bookings
User.hasMany(Booking, { foreignKey: 'seeker_id', as: 'seekerBookings' });
Booking.belongsTo(User, { foreignKey: 'seeker_id', as: 'seeker' });

User.hasMany(Booking, { foreignKey: 'worker_user_id', as: 'workerBookings' });
Booking.belongsTo(User, { foreignKey: 'worker_user_id', as: 'workerUser' });

WorkerProfile.hasMany(Booking, { foreignKey: 'worker_profile_id', as: 'bookings' });
Booking.belongsTo(WorkerProfile, { foreignKey: 'worker_profile_id', as: 'workerProfile' });

ServiceCategory.hasMany(Booking, { foreignKey: 'category_id', as: 'bookings' });
Booking.belongsTo(ServiceCategory, { foreignKey: 'category_id', as: 'category' });

WorkerService.hasMany(Booking, { foreignKey: 'service_id', as: 'bookings' });
Booking.belongsTo(WorkerService, { foreignKey: 'service_id', as: 'service' });

// BookingStatusHistory
Booking.hasMany(BookingStatusHistory, {
  foreignKey: 'booking_id',
  as: 'statusHistory',
  onDelete: 'CASCADE',
});
BookingStatusHistory.belongsTo(Booking, { foreignKey: 'booking_id', as: 'booking' });
BookingStatusHistory.belongsTo(User, { foreignKey: 'changed_by', as: 'changedByUser' });

// Payments
Booking.hasMany(Payment, { foreignKey: 'booking_id', as: 'payments', onDelete: 'CASCADE' });
Payment.belongsTo(Booking, { foreignKey: 'booking_id', as: 'booking' });
User.hasMany(Payment, { foreignKey: 'seeker_id', as: 'paymentsMade' });
Payment.belongsTo(User, { foreignKey: 'seeker_id', as: 'seeker' });
User.hasMany(Payment, { foreignKey: 'worker_user_id', as: 'paymentsReceived' });
Payment.belongsTo(User, { foreignKey: 'worker_user_id', as: 'workerUser' });

// Reviews
Booking.hasOne(Review, { foreignKey: 'booking_id', as: 'review', onDelete: 'CASCADE' });
Review.belongsTo(Booking, { foreignKey: 'booking_id', as: 'booking' });
User.hasMany(Review, { foreignKey: 'seeker_id', as: 'reviewsGiven' });
Review.belongsTo(User, { foreignKey: 'seeker_id', as: 'seeker' });
WorkerProfile.hasMany(Review, { foreignKey: 'worker_profile_id', as: 'reviews', onDelete: 'CASCADE' });
Review.belongsTo(WorkerProfile, { foreignKey: 'worker_profile_id', as: 'workerProfile' });
User.hasMany(Review, { foreignKey: 'worker_user_id', as: 'reviewsReceived' });
Review.belongsTo(User, { foreignKey: 'worker_user_id', as: 'workerUser' });

// Conversations & Messages
Booking.hasOne(Conversation, { foreignKey: 'booking_id', as: 'conversation', onDelete: 'SET NULL' });
Conversation.belongsTo(Booking, { foreignKey: 'booking_id', as: 'booking' });
User.hasMany(Conversation, { foreignKey: 'seeker_id', as: 'seekerConversations' });
Conversation.belongsTo(User, { foreignKey: 'seeker_id', as: 'seeker' });
User.hasMany(Conversation, { foreignKey: 'worker_user_id', as: 'workerConversations' });
Conversation.belongsTo(User, { foreignKey: 'worker_user_id', as: 'workerUser' });

Conversation.hasMany(Message, { foreignKey: 'conversation_id', as: 'messages', onDelete: 'CASCADE' });
Message.belongsTo(Conversation, { foreignKey: 'conversation_id', as: 'conversation' });
Message.belongsTo(User, { foreignKey: 'sender_id', as: 'sender' });
Message.belongsTo(User, { foreignKey: 'receiver_id', as: 'receiver' });

// Notifications
User.hasMany(Notification, { foreignKey: 'user_id', as: 'notifications', onDelete: 'CASCADE' });
Notification.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// WorkerLocations
Booking.hasMany(WorkerLocation, { foreignKey: 'booking_id', as: 'locations', onDelete: 'CASCADE' });
WorkerLocation.belongsTo(Booking, { foreignKey: 'booking_id', as: 'booking' });
WorkerProfile.hasMany(WorkerLocation, { foreignKey: 'worker_profile_id', as: 'locationHistory' });
WorkerLocation.belongsTo(WorkerProfile, { foreignKey: 'worker_profile_id', as: 'workerProfile' });

// Disputes
Booking.hasMany(Dispute, { foreignKey: 'booking_id', as: 'disputes', onDelete: 'CASCADE' });
Dispute.belongsTo(Booking, { foreignKey: 'booking_id', as: 'booking' });
Dispute.belongsTo(User, { foreignKey: 'raised_by', as: 'raisedByUser' });
Dispute.belongsTo(User, { foreignKey: 'resolved_by', as: 'resolvedByUser' });

// PasswordResets & EmailVerifications
User.hasMany(PasswordReset, { foreignKey: 'user_id', as: 'passwordResets', onDelete: 'CASCADE' });
PasswordReset.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

User.hasMany(EmailVerification, {
  foreignKey: 'user_id',
  as: 'emailVerifications',
  onDelete: 'CASCADE',
});
EmailVerification.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// AdminSetting updated_by
AdminSetting.belongsTo(User, { foreignKey: 'updated_by', as: 'updatedByUser' });

module.exports = {
  sequelize,
  User,
  ServiceCategory,
  WorkerProfile,
  WorkerService,
  Booking,
  BookingStatusHistory,
  Payment,
  Review,
  Conversation,
  Message,
  Notification,
  WorkerLocation,
  Dispute,
  PasswordReset,
  EmailVerification,
  AdminSetting,
};
