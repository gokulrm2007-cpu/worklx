const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const AdminSetting = sequelize.define(
  'AdminSetting',
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    setting_key: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
    },
    setting_value: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    group_name: {
      type: DataTypes.STRING(50),
      allowNull: false,
      defaultValue: 'platform',
    },
    description: {
      type: DataTypes.STRING(300),
      allowNull: true,
    },
    updated_by: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
    },
  },
  {
    tableName: 'admin_settings',
    underscored: true,
    indexes: [
      { unique: true, fields: ['setting_key'] },
      { fields: ['group_name'] },
    ],
  }
);

module.exports = AdminSetting;
