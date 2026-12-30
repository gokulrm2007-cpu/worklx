/**
 * Secure Admin Account Provisioning Script
 * Usage:
 *   ADMIN_NAME="Admin" ADMIN_EMAIL="admin@domain.com" ADMIN_PASSWORD="StrongPassword!" npm run create-admin
 * Never hardcodes production credentials.
 */
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { sequelize, User } = require('../models');

async function createAdmin() {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  const fullName = (process.env.ADMIN_NAME || 'Platform Administrator').trim();

  if (!email || !email.includes('@')) {
    console.error('ERROR: Provide a valid ADMIN_EMAIL environment variable.');
    process.exit(1);
  }
  if (!password || password.length < 10) {
    console.error('ERROR: Provide an ADMIN_PASSWORD with at least 10 characters.');
    process.exit(1);
  }

  try {
    await sequelize.authenticate();
    const existing = await User.scope('withPassword').findOne({ where: { email } });
    const passwordHash = await bcrypt.hash(password, 12);

    if (existing) {
      if (existing.role !== 'admin') {
        console.error(`ERROR: Email ${email} is already registered with role "${existing.role}". Aborting.`);
        process.exit(1);
      }
      await existing.update({
        full_name: fullName,
        password_hash: passwordHash,
        is_email_verified: true,
        is_active: true,
        is_suspended: false,
      });
      console.log(`[WORKLX] Updated existing admin account: ${email}`);
    } else {
      await User.create({
        full_name: fullName,
        email,
        password_hash: passwordHash,
        role: 'admin',
        city: 'Headquarters',
        is_email_verified: true,
        is_active: true,
        is_suspended: false,
      });
      console.log(`[WORKLX] Created new admin account: ${email}`);
    }
    process.exit(0);
  } catch (err) {
    console.error('[WORKLX] Failed to create admin:', err.message);
    process.exit(1);
  }
}

createAdmin();
