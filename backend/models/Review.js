const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Review = sequelize.define(
  'Review',
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    booking_id: {
      type: DataTypes.INTEGER.UNSIGNED,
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
    rating: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      validate: { min: 1, max: 5 },
    },
    comment: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    is_flagged: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    is_hidden: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    admin_note: {
      type: DataTypes.STRING(400),
      allowNull: true,
    },
  },
  {
    tableName: 'reviews',
    underscored: true,
    indexes: [
      { unique: true, fields: ['booking_id'] },
      { fields: ['worker_profile_id'] },
      { fields: ['seeker_id'] },
      { fields: ['is_hidden'] },
    ],
  }
);

module.exports = Review;
