import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

let transporter = null;
if (env.smtp.host) {
  transporter = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.port === 465,
    auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined,
  });
}

/** Sends an email. Without SMTP configured it prints to the console (handy in development). */
export async function sendMail({ to, subject, text }) {
  if (!transporter) {
    console.log(`\n[mail:dev] To: ${to}\n[mail:dev] Subject: ${subject}\n[mail:dev] ${text}\n`);
    return;
  }
  try {
    await transporter.sendMail({ from: env.smtp.from, to, subject, text });
  } catch (err) {
    console.error('Mail error:', err.message);
  }
}
