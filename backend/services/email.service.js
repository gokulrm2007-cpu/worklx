const nodemailer = require('nodemailer');
const { getSetting } = require('../utils/settings');

let cachedTransporter = null;

const getTransporter = () => {
  if (cachedTransporter) return cachedTransporter;
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    return null;
  }

  cachedTransporter = nodemailer.createTransport({
    host,
    port: Number(process.env.SMTP_PORT || 587),
    secure: String(process.env.SMTP_SECURE || 'false').toLowerCase() === 'true',
    auth: { user, pass },
  });
  return cachedTransporter;
};

const wrapHtml = (title, bodyHtml) => `
  <div style="font-family:Inter,Arial,sans-serif;background:#f8fafc;padding:24px;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:16px;border:1px solid #e2e8f0;overflow:hidden;">
      <div style="background:linear-gradient(135deg,#2563eb,#7c3aed);padding:20px 28px;color:#ffffff;">
        <h1 style="margin:0;font-size:20px;letter-spacing:0.04em;">WORKLX</h1>
        <p style="margin:4px 0 0;font-size:12px;opacity:0.9;">Hire Trusted Skilled Workers</p>
      </div>
      <div style="padding:28px;color:#0f172a;font-size:14px;line-height:1.6;">
        <h2 style="margin:0 0 12px;font-size:18px;color:#0f172a;">${title}</h2>
        ${bodyHtml}
      </div>
      <div style="padding:16px 28px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">
        This is an automated message from WORKLX Marketplace. Please do not share OTPs or reset links with anyone.
      </div>
    </div>
  </div>
`;

const sendEmail = async ({ to, subject, title, html, text }) => {
  try {
    const enabled = await getSetting('email_notifications_enabled').catch(() => 'true');
    if (String(enabled).toLowerCase() === 'false') {
      return { sent: false, mode: 'disabled' };
    }

    const transporter = getTransporter();
    const from = process.env.EMAIL_FROM || 'WORKLX <no-reply@worklx.local>';

    if (!transporter) {
      if (process.env.NODE_ENV !== 'test') {
        console.log(`[WORKLX Email Preview] To: ${to} | Subject: ${subject}`);
        if (text) console.log(`  ${text}`);
      }
      return { sent: true, mode: 'console_preview' };
    }

    await transporter.sendMail({
      from,
      to,
      subject,
      text: text || subject,
      html: wrapHtml(title || subject, html || `<p>${text || subject}</p>`),
    });
    return { sent: true, mode: 'smtp' };
  } catch (error) {
    console.error('[WORKLX Email] Failed to send email:', error.message);
    return { sent: false, error: error.message };
  }
};

module.exports = { sendEmail };
