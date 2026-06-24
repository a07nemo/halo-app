// Pluggable transactional email.
//
// No ESP is wired by default, so emails are logged to the server console —
// enough to exercise password-reset / verification flows end-to-end in dev
// (copy the link from the logs). To go live, implement a provider branch
// below (SendGrid/Resend/SES/SMTP) and the rest of the app is unchanged.

const FROM = process.env.MAIL_FROM || "Halo <no-reply@halo.app>";

export async function sendMail({ to, subject, text }) {
  // Example provider hook (left unconfigured):
  // if (process.env.RESEND_API_KEY) {
  //   await fetch("https://api.resend.com/emails", { method: "POST", headers: {...}, body: ... });
  //   return { delivered: true };
  // }
  console.log(
    `\n[mailer] (dev — no provider configured)\n  from: ${FROM}\n  to:   ${to}\n  subj: ${subject}\n  ${text.replace(/\n/g, "\n  ")}\n`,
  );
  return { delivered: false, dev: true };
}
