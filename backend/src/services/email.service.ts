import { allowedOrigins } from "../config/env";
import { PlatformSettings } from "../models/platform-settings.model";

const client = allowedOrigins[0];
let warned = false;

// Resend-compatible HTTPS API. Never log recipients, provider responses or links.
export async function sendEmail(to: string, subject: string, text: string): Promise<boolean> {
  if (process.env.NODE_ENV === "test") return false;
  const key = process.env.EMAIL_API_KEY || process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) {
    if (!warned) {
      console.warn("Email delivery disabled: configure EMAIL_FROM and EMAIL_API_KEY.");
      warned = true;
    }
    return false;
  }

  try {
    const endpoint = new URL(process.env.EMAIL_PROVIDER_URL || "https://api.resend.com/emails");
    if (endpoint.protocol !== "https:" || endpoint.username || endpoint.password) {
      throw new Error("Invalid provider URL");
    }
    const settings = await PlatformSettings.findOne({key:"singleton"}).select("emailSenderName emailReplyTo").lean();
    const name = settings?.emailSenderName?.replace(/[<>\r\n"]/g,"").trim();
    const sender = name && !from.includes("<") ? `${name} <${from}>` : from;
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from:sender, reply_to:settings?.emailReplyTo || undefined,
        to: [to], subject: subject.replace(/[\r\n]+/g, " "), text }),
      signal: AbortSignal.timeout(8000),
      redirect: "error",
    });
    await response.body?.cancel();
    if (!response.ok) console.error(`Email delivery rejected (HTTP ${response.status}).`);
    return response.ok;
  } catch {
    // The account or draw has already been committed. Do not roll it back or
    // expose account existence via a different password-reset response.
    console.error("Email delivery failed. Check provider configuration and availability.");
    return false;
  }
}

export function sendNotificationEmail(to: string, title: string, body: string, href: string) {
  const link = href ? `\n\n${new URL(href, client).href}` : "";
  return sendEmail(to, `MegaDraw · ${title}`, `${body}${link}`);
}

export async function sendVerificationEmail(to: string, token: string) {
  const url = new URL("/verify-email", client);
  url.searchParams.set("token", token);
  await sendEmail(
    to,
    "Verify your MegaDraw account",
    `Confirm your email address to participate in MegaDraw:\n${url}\nThis link expires in 24 hours.`,
  );
}

export async function sendPasswordResetEmail(to: string, token: string) {
  const url = new URL("/reset-password", client);
  url.searchParams.set("token", token);
  await sendEmail(
    to,
    "Reset your MegaDraw password",
    `Choose a new password:\n${url}\nThis link expires in 1 hour. If you didn't request it, ignore this email.`,
  );
}
