import nodemailer from "nodemailer";
import { z } from "zod";
import type { FeedbackTicket } from "@/lib/types";

export const DEFAULT_FEEDBACK_INBOX = "bhowmicksamragnyee@gmail.com";

export interface FeedbackEmailPayload {
  ticket: Pick<
    FeedbackTicket,
    "ticket_type" | "scheme_id" | "subject" | "description" | "contact_email"
  > & {
    id?: string | null;
    created_at?: string | null;
  };
  schemeName?: string | null;
  submittedByName?: string | null;
  submittedByEmail?: string | null;
}

export type FeedbackEmailResult =
  | { status: "sent" }
  | { status: "skipped"; reason: "not_configured" | "invalid_recipient" }
  | { status: "failed" };

const emailSchema = z.string().trim().email().max(254);

const TICKET_TYPE_LABELS: Record<FeedbackTicket["ticket_type"], string> = {
  feedback: "General Feedback",
  scheme_correction: "Scheme Rule / Data Correction",
  broken_link: "Broken Official URL",
  support: "Platform Help / Support",
};

function stripHeaderCrlf(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function resolveSmtpConfig() {
  const recipientRaw = (
    process.env.FEEDBACK_TO_EMAIL || DEFAULT_FEEDBACK_INBOX
  ).trim();
  const user = (process.env.SMTP_USER || "").trim();
  const rawPass = process.env.SMTP_PASS || "";
  const explicitHost = (process.env.SMTP_HOST || "").trim();
  const host =
    explicitHost ||
    (user.toLowerCase().endsWith("@gmail.com") ? "smtp.gmail.com" : "");
  const pass =
    host.toLowerCase() === "smtp.gmail.com"
      ? rawPass.replace(/\s+/g, "")
      : rawPass;

  if (!recipientRaw || !user || !pass || !host) {
    return null;
  }

  const recipientCheck = emailSchema.safeParse(recipientRaw);
  if (!recipientCheck.success) {
    return "invalid_recipient" as const;
  }

  const parsedPort = Number.parseInt(process.env.SMTP_PORT || "587", 10);
  const port =
    Number.isFinite(parsedPort) && parsedPort > 0 && parsedPort <= 65535
      ? parsedPort
      : 587;

  const fromRaw = (process.env.SMTP_FROM || "").trim();
  const from = stripHeaderCrlf(fromRaw || `GovtConnect Feedback <${user}>`);

  return {
    host,
    port,
    secure: port === 465,
    user,
    pass,
    from,
    to: stripHeaderCrlf(recipientCheck.data),
  };
}

export function isFeedbackEmailConfigured(): boolean {
  const config = resolveSmtpConfig();
  return Boolean(config && config !== "invalid_recipient");
}

export async function sendFeedbackEmailNotification(
  payload: FeedbackEmailPayload
): Promise<FeedbackEmailResult> {
  const config = resolveSmtpConfig();
  if (!config) {
    return { status: "skipped", reason: "not_configured" };
  }
  if (config === "invalid_recipient") {
    console.warn("[feedback-mailer] Invalid FEEDBACK_TO_EMAIL configuration.");
    return { status: "skipped", reason: "invalid_recipient" };
  }

  const { ticket, schemeName, submittedByName, submittedByEmail } = payload;
  const typeLabel = TICKET_TYPE_LABELS[ticket.ticket_type] || ticket.ticket_type;
  const cleanSubject = stripHeaderCrlf(ticket.subject).slice(0, 140);
  const emailSubject = `[GovtConnect ${typeLabel}] ${cleanSubject}`;

  const replyToCandidate = ticket.contact_email || submittedByEmail || "";
  const replyToCheck = emailSchema.safeParse(replyToCandidate);
  const replyTo = replyToCheck.success
    ? stripHeaderCrlf(replyToCheck.data)
    : undefined;

  const submittedAt = ticket.created_at || new Date().toISOString();
  const senderDisplay =
    replyTo ||
    (submittedByName
      ? `${submittedByName} (no email provided)`
      : "Anonymous visitor");

  const lines = [
    "New feedback submission received on GovtConnect.",
    "",
    `Type: ${typeLabel}`,
    `Subject: ${ticket.subject}`,
    `From / Reply-To: ${senderDisplay}`,
    schemeName
      ? `Related Scheme: ${schemeName}`
      : ticket.scheme_id
        ? `Related Scheme ID: ${ticket.scheme_id}`
        : null,
    submittedByName ? `Signed-in User: ${submittedByName}` : null,
    `Submitted At: ${submittedAt}`,
    ticket.id ? `Ticket ID: ${ticket.id}` : null,
    "",
    "Message:",
    "----------------------------------------",
    ticket.description,
    "----------------------------------------",
  ].filter((line): line is string => line !== null);

  const textBody = lines.join("\n");

  const safeType = escapeHtml(typeLabel);
  const safeSubject = escapeHtml(ticket.subject);
  const safeSender = escapeHtml(senderDisplay);
  const safeScheme = escapeHtml(
    schemeName || ticket.scheme_id || "None / General"
  );
  const safeSubmittedBy = submittedByName ? escapeHtml(submittedByName) : null;
  const safeDate = escapeHtml(submittedAt);
  const safeTicketId = ticket.id ? escapeHtml(ticket.id) : null;
  const safeDescription = escapeHtml(ticket.description).replace(
    /\r?\n/g,
    "<br />"
  );

  const htmlBody = `<!DOCTYPE html>
<html lang="en">
  <body style="font-family: Arial, sans-serif; color: #0f172a; line-height: 1.5; margin: 0; padding: 16px; background: #f8fafc;">
    <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
      <div style="background: #0f2744; color: #ffffff; padding: 16px 20px;">
        <h2 style="margin: 0; font-size: 16px;">New GovtConnect ${safeType}</h2>
      </div>
      <div style="padding: 20px;">
        <table style="width: 100%; border-collapse: collapse; font-size: 14px; margin-bottom: 16px;">
          <tr>
            <td style="padding: 6px 0; color: #475569; font-weight: 600; width: 140px;">Subject</td>
            <td style="padding: 6px 0; color: #0f172a;">${safeSubject}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #475569; font-weight: 600;">From / Reply-To</td>
            <td style="padding: 6px 0; color: #0f172a;">${safeSender}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #475569; font-weight: 600;">Related Scheme</td>
            <td style="padding: 6px 0; color: #0f172a;">${safeScheme}</td>
          </tr>
          ${
            safeSubmittedBy
              ? `<tr>
            <td style="padding: 6px 0; color: #475569; font-weight: 600;">Signed-in User</td>
            <td style="padding: 6px 0; color: #0f172a;">${safeSubmittedBy}</td>
          </tr>`
              : ""
          }
          <tr>
            <td style="padding: 6px 0; color: #475569; font-weight: 600;">Submitted At</td>
            <td style="padding: 6px 0; color: #0f172a;">${safeDate}</td>
          </tr>
          ${
            safeTicketId
              ? `<tr>
            <td style="padding: 6px 0; color: #475569; font-weight: 600;">Ticket ID</td>
            <td style="padding: 6px 0; color: #475569; font-family: monospace; font-size: 12px;">${safeTicketId}</td>
          </tr>`
              : ""
          }
        </table>
        <div style="border-top: 1px solid #e2e8f0; padding-top: 14px;">
          <p style="margin: 0 0 8px 0; font-size: 13px; font-weight: 600; color: #475569;">Message</p>
          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 14px; font-size: 14px; color: #0f172a;">
            ${safeDescription}
          </div>
        </div>
        ${
          replyTo
            ? `<p style="margin: 14px 0 0 0; font-size: 12px; color: #64748b;">Tip: Hit Reply in your email client to respond directly to ${escapeHtml(replyTo)}.</p>`
            : ""
        }
      </div>
    </div>
  </body>
</html>`;

  try {
    const transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: {
        user: config.user,
        pass: config.pass,
      },
      connectionTimeout: 4000,
      greetingTimeout: 4000,
      socketTimeout: 5000,
    });

    await transporter.sendMail({
      from: config.from,
      to: config.to,
      replyTo,
      subject: emailSubject,
      text: textBody,
      html: htmlBody,
    });

    return { status: "sent" };
  } catch (err) {
    const code =
      err && typeof err === "object" && "code" in err
        ? String((err as { code?: unknown }).code || "UNKNOWN")
        : "UNKNOWN";
    console.error(
      `[feedback-mailer] Failed to deliver feedback email (${code}).`
    );
    return { status: "failed" };
  }
}
