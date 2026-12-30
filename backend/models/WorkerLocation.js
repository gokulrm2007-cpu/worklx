const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const WorkerLocation = sequelize.define(
  'WorkerLocation',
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
    worker_profile_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    worker_user_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    latitude: {
      type: DataTypes.DECIMAL(10, 7),
      allowNull: false,
    },
    longitude: {
      type: DataTypes.DECIMAL(10, 7),
      allowNull: false,
    },
    heading: {
      type: DataTypes.DECIMAL(6, 2),
      allowNull: true,
    },
    speed: {
      type: DataTypes.DECIMAL(6, 2),
      allowNull: true,
    },
    accuracy: {
      type: DataTypes.DECIMAL(8, 2),
      allowNull: true,
    },
    source: {
      type: DataTypes.ENUM('gps', 'demo_simulator'),
      allowNull: false,
      defaultValue: 'gps',
    },
    is_sharing: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
  },
  {
    tableName: 'worker_locations',
    underscored: true,
    indexes: [
      { fields: ['booking_id', 'created_at'] },
      { fields: ['worker_profile_id'] },
    ],
  }
);

module.exports = WorkerLocation;
