const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Conversation = sequelize.define(
  'Conversation',
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    booking_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      unique: true,
    },
    seeker_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    worker_user_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    last_message_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    last_message_preview: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
  },
  {
    tableName: 'conversations',
    underscored: true,
    indexes: [
      { unique: true, fields: ['booking_id'] },
      { fields: ['seeker_id'] },
      { fields: ['worker_user_id'] },
      { fields: ['last_message_at'] },
    ],
  }
);

module.exports = Conversation;
