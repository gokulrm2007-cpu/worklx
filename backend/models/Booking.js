const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Booking = sequelize.define(
  'Booking',
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    booking_code: {
      type: DataTypes.STRING(32),
      allowNull: false,
      unique: true,
    },
    seeker_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    worker_profile_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    worker_user_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    category_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    service_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
    },
    service_title: {
      type: DataTypes.STRING(160),
      allowNull: false,
    },
    booking_date: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    start_time: {
      type: DataTypes.STRING(10),
      allowNull: false,
    },
    end_time: {
      type: DataTypes.STRING(10),
      allowNull: false,
    },
    duration_hours: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: false,
      defaultValue: 2.0,
    },
    service_address: {
      type: DataTypes.STRING(500),
      allowNull: false,
    },
    latitude: {
      type: DataTypes.DECIMAL(10, 7),
      allowNull: true,
    },
    longitude: {
      type: DataTypes.DECIMAL(10, 7),
      allowNull: true,
    },
    instructions: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    hourly_rate: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    subtotal: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    service_fee: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0.0,
    },
    platform_commission: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0.0,
    },
    total_amount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM(
        'Pending',
        'Accepted',
        'Rejected',
        'Confirmed',
        'In Progress',
        'Completed',
        'Cancelled'
      ),
      allowNull: false,
      defaultValue: 'Pending',
    },
    payment_status: {
      type: DataTypes.ENUM('unpaid', 'pending', 'paid', 'failed', 'refunded'),
      allowNull: false,
      defaultValue: 'unpaid',
    },
    cancelled_by: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
    },
    cancellation_reason: {
      type: DataTypes.STRING(300),
      allowNull: true,
    },
  },
  {
    tableName: 'bookings',
    underscored: true,
    indexes: [
      { unique: true, fields: ['booking_code'] },
      { fields: ['seeker_id'] },
      { fields: ['worker_profile_id', 'booking_date'] },
      { fields: ['worker_user_id'] },
      { fields: ['status'] },
      { fields: ['payment_status'] },
    ],
  }
);

module.exports = Booking;
