import nodemailer from 'nodemailer';
import { config } from '../config.js';

const transport = config.smtp.host ? nodemailer.createTransport({ host: config.smtp.host, port: config.smtp.port, secure: config.smtp.port === 465, auth: config.smtp.user ? { user: config.smtp.user, pass: config.smtp.pass } : undefined }) : null;
export const emailEnabled = !!transport;

export async function sendMail({ to, subject, text, link }) {
  if (!transport) { console.log(`\n[email:dev] To: ${to}\n${subject}\n${link}\n`); return false; }
  await transport.sendMail({ from: config.smtp.from, to, subject, text: `${text}\n\n${link}`, html: `<p>${text}</p><p><a href="${link}">${link}</a></p>` });
  return true;
}
