const { AdminSetting } = require('../models');

const DEFAULTS = {
  service_fee_flat: '49',
  platform_commission_percent: '10',
  currency: 'INR',
  support_email: 'support@worklx.com',
  email_notifications_enabled: 'true',
  require_worker_approval: 'true',
};

const getSetting = async (key) => {
  const row = await AdminSetting.findOne({ where: { setting_key: key } });
  return row ? row.setting_value : DEFAULTS[key] ?? null;
};

const getFeeConfig = async () => {
  const [serviceFeeRaw, commissionRaw, currencyRaw] = await Promise.all([
    getSetting('service_fee_flat'),
    getSetting('platform_commission_percent'),
    getSetting('currency'),
  ]);
  return {
    serviceFeeFlat: Math.max(0, Number(serviceFeeRaw ?? 49)),
    commissionPercent: Math.min(50, Math.max(0, Number(commissionRaw ?? 10))),
    currency: currencyRaw || 'INR',
  };
};

module.exports = { getSetting, getFeeConfig, DEFAULTS };
