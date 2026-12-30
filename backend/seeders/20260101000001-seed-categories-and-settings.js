'use strict';

const DEFAULT_CATEGORIES = [
  { name: 'Electrician', slug: 'electrician', icon: 'Zap', base_rate: 450, sort_order: 1, description: 'Wiring, switchboard repairs, inverter setup, lighting & electrical safety audits.' },
  { name: 'Plumber', slug: 'plumber', icon: 'Droplets', base_rate: 400, sort_order: 2, description: 'Leak detection, pipe fittings, bathroom installations & drain cleaning.' },
  { name: 'Carpenter', slug: 'carpenter', icon: 'Hammer', base_rate: 500, sort_order: 3, description: 'Custom furniture, doors, wardrobes, modular fittings & wood repairs.' },
  { name: 'Painter', slug: 'painter', icon: 'Paintbrush', base_rate: 420, sort_order: 4, description: 'Interior & exterior wall painting, waterproofing, texture & polish work.' },
  { name: 'Cleaning', slug: 'cleaning', icon: 'Sparkles', base_rate: 350, sort_order: 5, description: 'Deep home cleaning, kitchen & bathroom sanitization, sofa & carpet care.' },
  { name: 'AC Repair', slug: 'ac-repair', icon: 'Wind', base_rate: 550, sort_order: 6, description: 'AC servicing, gas refilling, installation, cooling issues & PCB diagnostics.' },
  { name: 'Appliance Repair', slug: 'appliance-repair', icon: 'Tv', base_rate: 480, sort_order: 7, description: 'Washing machine, refrigerator, microwave, geyser & RO purifier service.' },
  { name: 'Construction', slug: 'construction', icon: 'HardHat', base_rate: 650, sort_order: 8, description: 'Masonry, tiling, renovation, plastering, flooring & structural repairs.' },
  { name: 'Gardening', slug: 'gardening', icon: 'Leaf', base_rate: 320, sort_order: 9, description: 'Lawn mowing, landscaping, balcony gardens, pruning & plant maintenance.' },
  { name: 'Home Maintenance', slug: 'home-maintenance', icon: 'Home', base_rate: 380, sort_order: 10, description: 'General handyman jobs, drilling, curtain mounting, locks & minor fixes.' },
  { name: 'Mechanic', slug: 'mechanic', icon: 'Wrench', base_rate: 500, sort_order: 11, description: 'Two-wheeler & car servicing, jump starts, brake checks & diagnostics.' },
  { name: 'Computer Technician', slug: 'computer-technician', icon: 'Laptop', base_rate: 520, sort_order: 12, description: 'Laptop repair, OS setup, Wi-Fi networking, CCTV & data recovery.' },
];

const DEFAULT_SETTINGS = [
  { setting_key: 'platform_name', setting_value: 'WORKLX', group_name: 'platform', description: 'Marketplace display name' },
  { setting_key: 'platform_tagline', setting_value: 'Hire Trusted Skilled Workers', group_name: 'platform', description: 'Marketplace tagline' },
  { setting_key: 'service_fee_flat', setting_value: '49', group_name: 'fees', description: 'Flat customer service/convenience fee in INR' },
  { setting_key: 'platform_commission_percent', setting_value: '10', group_name: 'fees', description: 'Platform commission percentage deducted from booking subtotal' },
  { setting_key: 'currency', setting_value: 'INR', group_name: 'fees', description: 'Default marketplace currency' },
  { setting_key: 'support_email', setting_value: 'support@worklx.com', group_name: 'email', description: 'Public support email address' },
  { setting_key: 'email_notifications_enabled', setting_value: 'true', group_name: 'email', description: 'Send transactional email notifications via Nodemailer' },
  { setting_key: 'require_worker_approval', setting_value: 'true', group_name: 'platform', description: 'Require admin approval before workers appear as verified' },
  { setting_key: 'mock_payment_notice', setting_value: 'TEST MODE payments do not charge real money.', group_name: 'payments', description: 'Banner shown when Razorpay is in mock test mode' },
];

module.exports = {
  async up(queryInterface) {
    const now = new Date();
    for (const cat of DEFAULT_CATEGORIES) {
      const [existing] = await queryInterface.sequelize.query(
        'SELECT id FROM service_categories WHERE slug = :slug LIMIT 1',
        { replacements: { slug: cat.slug } }
      );
      if (!existing || existing.length === 0) {
        await queryInterface.bulkInsert('service_categories', [
          { ...cat, is_active: true, created_at: now, updated_at: now },
        ]);
      }
    }

    for (const s of DEFAULT_SETTINGS) {
      const [existing] = await queryInterface.sequelize.query(
        'SELECT id FROM admin_settings WHERE setting_key = :key LIMIT 1',
        { replacements: { key: s.setting_key } }
      );
      if (!existing || existing.length === 0) {
        await queryInterface.bulkInsert('admin_settings', [
          { ...s, created_at: now, updated_at: now },
        ]);
      }
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('admin_settings', {
      setting_key: DEFAULT_SETTINGS.map((s) => s.setting_key),
    });
    await queryInterface.bulkDelete('service_categories', {
      slug: DEFAULT_CATEGORIES.map((c) => c.slug),
    });
  },
};
