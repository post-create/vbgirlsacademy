const nodemailer = require("nodemailer");

// Outgoing mail (e.g. "Send selvevaluering") over plain SMTP, so any mail
// provider works. Set in .env / Coolify:
//
//   SMTP_HOST   e.g. smtp.mail.me.com (iCloud) or smtp.gmail.com
//   SMTP_PORT   587 (STARTTLS, default) or 465 (implicit TLS)
//   SMTP_USER   the account's login — for iCloud the full iCloud address
//   SMTP_PASS   an app-specific password, never the normal login password
//   MAIL_FROM   sender address shown to players; defaults to SMTP_USER. For
//               iCloud it must be one of the account's own addresses/aliases.
//
// The old GMAIL_USER / GMAIL_APP_PASSWORD pair still works as a fallback, so
// an existing Gmail setup keeps sending until it's switched over.

function settings() {
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    const port = Number(process.env.SMTP_PORT) || 587;
    return {
      transport: {
        host: process.env.SMTP_HOST,
        port,
        secure: port === 465, // 587 upgrades with STARTTLS
        requireTLS: port !== 465,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      },
      from: process.env.MAIL_FROM || process.env.SMTP_USER,
    };
  }
  if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
    return {
      transport: {
        service: "gmail",
        auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD },
      },
      from: process.env.MAIL_FROM || process.env.GMAIL_USER,
    };
  }
  return null;
}

let transporter = null;

function getTransporter(cfg) {
  if (!transporter) transporter = nodemailer.createTransport(cfg.transport);
  return transporter;
}

function isConfigured() {
  return Boolean(settings());
}

async function sendMail({ to, subject, text, html }) {
  const cfg = settings();
  if (!cfg) {
    throw new Error("Mail is not configured (set SMTP_HOST, SMTP_USER and SMTP_PASS)");
  }
  return getTransporter(cfg).sendMail({
    from: `"VB Pige Akademi" <${cfg.from}>`,
    to,
    subject,
    text,
    html,
  });
}

module.exports = { sendMail, isConfigured };
