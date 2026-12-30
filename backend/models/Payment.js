const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Payment = sequelize.define(
  'Payment',
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    booking_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    seeker_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    worker_user_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    amount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    currency: {
      type: DataTypes.STRING(10),
      allowNull: false,
      defaultValue: 'INR',
    },
    platform_fee: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0.0,
    },
    worker_payout: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0.0,
    },
    payment_mode: {
      type: DataTypes.ENUM('razorpay', 'mock_test'),
      allowNull: false,
      defaultValue: 'mock_test',
    },
    payment_method: {
      type: DataTypes.ENUM('razorpay', 'upi', 'debit_card', 'credit_card', 'net_banking', 'test_mode'),
      allowNull: false,
      defaultValue: 'razorpay',
    },
    razorpay_order_id: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    razorpay_payment_id: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    razorpay_signature: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    transaction_id: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
    },
    status: {
      type: DataTypes.ENUM('created', 'pending', 'paid', 'failed', 'refunded'),
      allowNull: false,
      defaultValue: 'created',
    },
    failure_reason: {
      type: DataTypes.STRING(400),
      allowNull: true,
    },
    refund_id: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    refund_reason: {
      type: DataTypes.STRING(400),
      allowNull: true,
    },
    refunded_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    metadata: {
      type: DataTypes.JSON,
      allowNull: true,
    },
  },
  {
    tableName: 'payments',
    underscored: true,
    indexes: [
      { unique: true, fields: ['transaction_id'] },
      { fields: ['booking_id'] },
      { fields: ['seeker_id'] },
      { fields: ['worker_user_id'] },
      { fields: ['status'] },
      { fields: ['razorpay_order_id'] },
    ],
  }
);

module.exports = Payment;
