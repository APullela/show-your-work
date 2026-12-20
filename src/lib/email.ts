import { NAME } from "./site";
import "server-only";
import nodemailer from "nodemailer";

/** Email is optional. Without it, the app hides confirmation codes and password resets. */
export const emailEnabled = () => Boolean(process.env.EMAIL_USER && process.env.EMAIL_APP_PASSWORD);

const COPY = {
  "email-verification": { subject: `is your ${NAME} code`, line: "Type this code to confirm your email." },
  "forget-password": { subject: "is your password reset code", line: "Type this code to choose a new password." },
};
export type CodeFor = keyof typeof COPY;
export const isCodeFor = (type: string): type is CodeFor => type in COPY;

export async function sendEmail(to: string, email: { subject: string; text: string; html: string }) {
  const port = Number(process.env.EMAIL_PORT) || 465;
  const transport = nodemailer.createTransport({
    host: process.env.EMAIL_HOST || "smtp.gmail.com",
    port,
    secure: port === 465,
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_APP_PASSWORD },
    connectionTimeout: 10_000,
  });
  await transport.sendMail({ from: { name: NAME, address: process.env.EMAIL_USER! }, to, ...email });
}

export async function sendCode(to: string, code: string, type: CodeFor) {
  const { subject, line } = COPY[type];
  const after = "It works for 10 minutes. If you didn't ask for it, you can ignore this email. Please don't reply, nobody reads this inbox.";
  await sendEmail(to, {
    subject: `${code} ${subject}`,
    text: `${line}\n\n${code}\n\n${after}`,
    html: `<div style="background:#ffd23f;padding:32px 16px;font-family:Arial,sans-serif;color:#1c1d3b"><div style="max-width:420px;margin:auto;background:#fff;border:2px solid #1c1d3b;border-radius:18px;padding:28px"><p style="margin:0;font-weight:bold">${NAME}</p><p style="font-size:17px">${line}</p><p style="font-size:34px;font-weight:bold;letter-spacing:8px;margin:18px 0">${code}</p><p style="color:#55567a">${after}</p></div></div>`,
  });
}
