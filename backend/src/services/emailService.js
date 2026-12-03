import nodemailer from 'nodemailer';
import env from '../config/env.js';

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);

export function assertEmailConfigured() {
  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASSWORD || !env.SMTP_FROM) {
    const error = new Error('Email delivery is not configured. Contact the system administrator.');
    error.statusCode = 503;
    error.errorCode = 'EMAIL_DELIVERY_NOT_CONFIGURED';
    throw error;
  }
}

function getTransport() {
  assertEmailConfigured();
  return nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD },
  });
}

export async function sendActionEmail({ to, subject, heading, message, actionUrl, actionLabel }) {
  const transport = getTransport();
  const safeHeading = escapeHtml(heading);
  const safeMessage = escapeHtml(message);
  const safeUrl = escapeHtml(actionUrl);
  const safeLabel = escapeHtml(actionLabel);
  try {
    await transport.sendMail({
      from: env.SMTP_FROM,
      to,
      subject,
      text: `${heading}\n\n${message}\n\n${actionLabel}: ${actionUrl}\n\nIf you did not request this, you can ignore this message.`,
      html: `<main style="font-family:Arial,sans-serif;max-width:560px;margin:auto"><h1>${safeHeading}</h1><p>${safeMessage}</p><p><a href="${safeUrl}" style="display:inline-block;padding:12px 18px;background:#b91c1c;color:#fff;text-decoration:none;border-radius:6px">${safeLabel}</a></p><p>If you did not request this, you can ignore this message.</p></main>`,
    });
  } catch {
    const error = new Error('Email could not be sent. Try again later or contact the system administrator.');
    error.statusCode = 503;
    error.errorCode = 'EMAIL_DELIVERY_FAILED';
    throw error;
  }
}

export default { sendActionEmail };
