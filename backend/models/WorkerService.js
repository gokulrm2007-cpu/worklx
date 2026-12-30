const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const WorkerService = sequelize.define(
  'WorkerService',
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    worker_profile_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    category_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    title: {
      type: DataTypes.STRING(140),
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      validate: { min: 0 },
    },
    pricing_type: {
      type: DataTypes.ENUM('hourly', 'fixed'),
      allowNull: false,
      defaultValue: 'hourly',
    },
    duration_minutes: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 60,
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
  },
  {
    tableName: 'worker_services',
    underscored: true,
    indexes: [
      { fields: ['worker_profile_id'] },
      { fields: ['category_id'] },
      { fields: ['is_active'] },
    ],
  }
);

module.exports = WorkerService;
