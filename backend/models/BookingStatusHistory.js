const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const BookingStatusHistory = sequelize.define(
  'BookingStatusHistory',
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
    from_status: {
      type: DataTypes.STRING(40),
      allowNull: true,
    },
    to_status: {
      type: DataTypes.STRING(40),
      allowNull: false,
    },
    changed_by: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
    },
    note: {
      type: DataTypes.STRING(400),
      allowNull: true,
    },
  },
  {
    tableName: 'booking_status_history',
    underscored: true,
    indexes: [{ fields: ['booking_id'] }],
  }
);

module.exports = BookingStatusHistory;
