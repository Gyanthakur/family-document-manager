import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import nodemailer from 'nodemailer';

const BRAND_LOGO_PATH = fileURLToPath(new URL('../../client/public/logo-email.jpg', import.meta.url));
let smtpTransport;

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
}

export function createSmtpTransport() {
  const { SMTP_USER, SMTP_PASSWORD } = process.env;
  if (!SMTP_USER || !SMTP_PASSWORD) {
    const error = new Error('Password reset email is not configured. Set SMTP_USER and SMTP_PASSWORD in the server environment.');
    error.status = 503;
    throw error;
  }

  const port = Number(process.env.SMTP_PORT || 587);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    const error = new Error('SMTP_PORT must be a valid port number.');
    error.status = 503;
    throw error;
  }

  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const password = host === 'smtp.gmail.com' ? SMTP_PASSWORD.replace(/\s/g, '') : SMTP_PASSWORD;
  if (host === 'smtp.gmail.com' && password.length !== 16) {
    const error = new Error('Gmail SMTP requires a 16-character App Password. Do not use your regular Gmail password.');
    error.status = 503;
    throw error;
  }

  if (!smtpTransport) {
    smtpTransport = nodemailer.createTransport({
      host,
      port,
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: SMTP_USER.trim(),
        pass: password
      },
      pool: true,
      maxConnections: 1,
      maxMessages: 100
    });
  }
  return smtpTransport;
}

export async function sendPasswordResetOtpEmail(transporter, { recipient, otp }) {
  const hasLocalLogo = existsSync(BRAND_LOGO_PATH);
  const logoSource = hasLocalLogo
    ? 'cid:family-vault-logo'
    : new URL('/logo-email.jpg', process.env.FRONTEND_URL || 'http://localhost:5173').toString();
  const logoUrl = escapeHtml(logoSource);
  const safeOtp = escapeHtml(otp);
  const year = new Date().getFullYear();
  const text = `Your Family Vault password reset code is ${otp}.\n\nThis code expires in 5 minutes and can only be used once. If you did not request a password reset, you can ignore this email.`;
  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Your Family Vault verification code</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f4f6fb;font-family:Arial,Helvetica,sans-serif;color:#192238;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">Your password reset code expires in 5 minutes.</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="width:100%;background-color:#f4f6fb;">
      <tr>
        <td align="center" style="padding:32px 14px;">
          <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="width:100%;max-width:600px;background-color:#ffffff;border:1px solid #e5e9f1;border-radius:16px;overflow:hidden;">
            <tr>
              <td align="center" style="padding:28px 24px 22px;">
                <img src="${logoUrl}" width="132" alt="Family Vault" style="display:block;width:132px;max-width:45%;height:auto;margin:0 auto 12px;">
                <div style="font-size:22px;font-weight:700;letter-spacing:-.4px;color:#192238;">Family Vault</div>
                <div style="margin-top:5px;font-size:13px;color:#737d93;">Private family documents</div>
              </td>
            </tr>
            <tr>
              <td style="padding:28px 32px 34px;border-top:1px solid #eef0f5;">
                <div style="margin-bottom:10px;font-size:12px;font-weight:700;letter-spacing:1.1px;text-transform:uppercase;color:#c94836;">Password reset verification</div>
                <h1 style="margin:0 0 12px;font-size:24px;line-height:1.3;color:#192238;">Your verification code</h1>
                <p style="margin:0 0 22px;font-size:15px;line-height:1.65;color:#596579;">Use this one-time code to continue resetting your password. Enter it on the verification screen:</p>
                <div style="padding:20px 12px;border:1px solid #f0d9d4;border-radius:12px;background-color:#fff8f6;text-align:center;">
                  <div style="font-size:32px;font-weight:700;letter-spacing:9px;line-height:1.3;color:#c94836;">${safeOtp}</div>
                  <div style="margin-top:8px;font-size:12px;color:#737d93;">Expires in 5 minutes</div>
                </div>
                <p style="margin:22px 0 0;font-size:13px;line-height:1.6;color:#737d93;">For your security, this code can only be used once. We will never ask you to share it with anyone.</p>
                <p style="margin:16px 0 0;font-size:13px;line-height:1.6;color:#737d93;">If you didn’t request a password reset, you can safely ignore this email. Your password has not been changed.</p>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:20px 24px 24px;border-top:1px solid #eef0f5;background-color:#fafbfe;">
                <div style="font-size:12px;line-height:1.7;color:#737d93;">&copy; ${year} Family Vault &middot; Secure family storage</div>
                <div style="margin-top:4px;font-size:12px;color:#929bad;">Built with care by Gyan Thakur</div>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: recipient,
    subject: 'Your Family Vault password reset code',
    text,
    html,
    ...(hasLocalLogo ? {
      attachments: [{
        filename: 'family-vault-logo.jpg',
        path: BRAND_LOGO_PATH,
        cid: 'family-vault-logo'
      }]
    } : {})
  });
}
