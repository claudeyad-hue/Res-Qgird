import nodemailer from 'nodemailer';
import env from '../config/env.js';

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);

export function assertEmailConfigured() {
  const configured = env.EMAIL_PROVIDER === 'resend'
    ? Boolean(env.RESEND_API_KEY && env.RESEND_FROM)
    : env.EMAIL_PROVIDER === 'mailjet'
      ? Boolean(env.MAILJET_API_KEY && env.MAILJET_API_SECRET && env.MAILJET_FROM)
      : env.EMAIL_PROVIDER === 'smtp' && Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASSWORD && env.SMTP_FROM);
  if (!configured) {
    const error = new Error('Email delivery is not configured. Contact the system administrator.');
    error.statusCode = 503;
    error.errorCode = 'EMAIL_DELIVERY_NOT_CONFIGURED';
    throw error;
  }
}

function getTransport() {
  return nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    requireTLS: env.SMTP_REQUIRE_TLS,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD },
    // Fail quickly on blocked Railway egress or an unreachable SMTP server.
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
}

async function sendWithResend({ to, subject, text, html }) {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ from: env.RESEND_FROM, to: [to], subject, text, html }),
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    const error = new Error('Resend email API rejected the request.');
    error.providerStatus = response.status;
    throw error;
  }
}

async function sendWithMailjet({ to, subject, text, html }) {
  const authorization = Buffer.from(`${env.MAILJET_API_KEY}:${env.MAILJET_API_SECRET}`).toString('base64');
  const response = await fetch('https://api.mailjet.com/v3.1/send', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${authorization}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ Messages: [{
      From: { Email: env.MAILJET_FROM },
      To: [{ Email: to }],
      Subject: subject,
      TextPart: text,
      HTMLPart: html,
    }] }),
    signal: AbortSignal.timeout(10_000),
  });

  const result = await response.json().catch(() => null);
  if (!response.ok || result?.Messages?.[0]?.Status !== 'success') {
    const error = new Error('Mailjet email API rejected the request.');
    error.providerStatus = response.status;
    throw error;
  }
}

export async function sendActionEmail({ to, subject, heading, message, actionUrl, actionLabel }) {
  assertEmailConfigured();
  const safeHeading = escapeHtml(heading);
  const safeMessage = escapeHtml(message);
  const safeUrl = escapeHtml(actionUrl);
  const safeLabel = escapeHtml(actionLabel);
  const text = `${heading}\n\n${message}\n\n${actionLabel}: ${actionUrl}\n\nIf you did not request this, you can ignore this message.`;
  const html = `<main style="font-family:Arial,sans-serif;max-width:560px;margin:auto"><h1>${safeHeading}</h1><p>${safeMessage}</p><p><a href="${safeUrl}" style="display:inline-block;padding:12px 18px;background:#b91c1c;color:#fff;text-decoration:none;border-radius:6px">${safeLabel}</a></p><p>If you did not request this, you can ignore this message.</p></main>`;
  try {
    if (env.EMAIL_PROVIDER === 'resend') {
      await sendWithResend({ to, subject, text, html });
    } else if (env.EMAIL_PROVIDER === 'mailjet') {
      await sendWithMailjet({ to, subject, text, html });
    } else {
      const transport = getTransport();
      try { await transport.sendMail({ from: env.SMTP_FROM, to, subject, text, html }); }
      finally { transport.close(); }
    }
  } catch (cause) {
    // Keep delivery secrets, recipient addresses, message content and server
    // responses out of logs while preserving enough detail to troubleshoot.
    console.error(`${env.EMAIL_PROVIDER} email delivery failed`, {
      code: typeof cause?.code === 'string' ? cause.code : 'UNKNOWN',
      responseCode: Number.isInteger(cause?.responseCode) ? cause.responseCode : undefined,
      command: typeof cause?.command === 'string' ? cause.command : undefined,
      providerStatus: Number.isInteger(cause?.providerStatus) ? cause.providerStatus : undefined,
    });
    const error = new Error('Email could not be sent. Try again later or contact the system administrator.');
    error.statusCode = 503;
    error.errorCode = 'EMAIL_DELIVERY_FAILED';
    throw error;
  }
}

export default { sendActionEmail };
