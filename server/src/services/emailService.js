
import nodemailer from 'nodemailer';
import { ENV } from '../config/env.js';

const transporter = nodemailer.createTransport({
  host: ENV.SMTP_HOST,
  port: ENV.SMTP_PORT,
  secure: ENV.SMTP_PORT === 465,
  auth: {
    user: ENV.SMTP_USER,
    pass: ENV.SMTP_PASS,
  },
});

export async function sendEmail({ to, subject, text, html }) {
  if (!ENV.SMTP_USER || !ENV.SMTP_PASS || !ENV.SMTP_FROM_EMAIL) {
    throw new Error('SMTP configuration is incomplete.');
  }

  return transporter.sendMail({
    from: `"${ENV.SMTP_FROM_NAME}" <${ENV.SMTP_FROM_EMAIL}>`,
    to,
    subject,
    text,
    html,
  });
}

export async function verifyEmailConnection() {
  return transporter.verify();
}
