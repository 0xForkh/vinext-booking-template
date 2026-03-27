import { getEnv } from "./env";
import type { Booking } from "./types";

interface EmailMessage {
  to: string;
  subject: string;
  html: string;
}

async function sendEmail(msg: EmailMessage): Promise<void> {
  const env = getEnv();
  if (!env.SMTP_HOST) {
    console.log(`[email] SMTP not configured, skipping: ${msg.subject}`);
    return;
  }

  // Use MailChannels or a fetch-based SMTP relay from Workers
  // For production, configure a transactional email service (Resend, Mailgun, etc.)
  // This is a placeholder that logs — replace with your email provider's API
  try {
    const response = await fetch(`https://${env.SMTP_HOST}/api/send`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.SMTP_PASS}`,
      },
      body: JSON.stringify({
        from: env.FROM_EMAIL,
        to: msg.to,
        subject: msg.subject,
        html: msg.html,
      }),
    });
    if (!response.ok) {
      console.error(`[email] Send failed: ${response.status}`);
    }
  } catch (err) {
    console.error("[email] Send error:", err);
  }
}

export async function notifyAdminNewBooking(booking: Booking): Promise<void> {
  const env = getEnv();
  await sendEmail({
    to: env.BUSINESS_EMAIL,
    subject: `New booking — ${booking.name} (${booking.date})`,
    html: `
      <h2>New Booking</h2>
      <table style="border-collapse:collapse;font-family:sans-serif;">
        <tr><td style="padding:4px 12px;font-weight:bold;">Date</td><td style="padding:4px 12px;">${booking.date}</td></tr>
        <tr><td style="padding:4px 12px;font-weight:bold;">Time</td><td style="padding:4px 12px;">${booking.start_time}</td></tr>
        <tr><td style="padding:4px 12px;font-weight:bold;">Guests</td><td style="padding:4px 12px;">${booking.guests}</td></tr>
        <tr><td style="padding:4px 12px;font-weight:bold;">Name</td><td style="padding:4px 12px;">${booking.name}</td></tr>
        <tr><td style="padding:4px 12px;font-weight:bold;">Phone</td><td style="padding:4px 12px;">${booking.phone}</td></tr>
        <tr><td style="padding:4px 12px;font-weight:bold;">Email</td><td style="padding:4px 12px;">${booking.email}</td></tr>
        ${booking.notes ? `<tr><td style="padding:4px 12px;font-weight:bold;">Notes</td><td style="padding:4px 12px;">${booking.notes}</td></tr>` : ""}
      </table>
      <p style="margin-top:16px;color:#888;">Log in to the admin panel to confirm or reject.</p>
    `,
  });
}

export async function sendCustomerConfirmation(booking: Booking): Promise<void> {
  const env = getEnv();
  const isFr = booking.locale === "fr";

  await sendEmail({
    to: booking.email,
    subject: isFr
      ? `Votre réservation — ${env.BUSINESS_NAME}`
      : `Your booking — ${env.BUSINESS_NAME}`,
    html: `
      <h2>${isFr ? "Merci pour votre réservation !" : "Thank you for your booking!"}</h2>
      <table style="border-collapse:collapse;font-family:sans-serif;">
        <tr><td style="padding:4px 12px;font-weight:bold;">${isFr ? "Date" : "Date"}</td><td style="padding:4px 12px;">${booking.date}</td></tr>
        <tr><td style="padding:4px 12px;font-weight:bold;">${isFr ? "Horaire" : "Time"}</td><td style="padding:4px 12px;">${booking.start_time}</td></tr>
        <tr><td style="padding:4px 12px;font-weight:bold;">${isFr ? "Personnes" : "Guests"}</td><td style="padding:4px 12px;">${booking.guests}</td></tr>
      </table>
      <p style="margin-top:16px;">${isFr ? "Votre réservation est en attente de confirmation." : "Your booking is pending confirmation. We'll be in touch shortly."}</p>
      <p style="color:#888;">${env.BUSINESS_NAME} — ${env.BUSINESS_ADDRESS}<br/>${env.BUSINESS_PHONE}</p>
    `,
  });
}

export async function sendBookingStatusEmail(booking: Booking, newStatus: "confirmed" | "cancelled"): Promise<void> {
  const env = getEnv();
  const isFr = booking.locale === "fr";
  const confirmed = newStatus === "confirmed";

  await sendEmail({
    to: booking.email,
    subject: isFr
      ? `Réservation ${confirmed ? "confirmée" : "annulée"} — ${env.BUSINESS_NAME}`
      : `Booking ${confirmed ? "Confirmed" : "Cancelled"} — ${env.BUSINESS_NAME}`,
    html: `
      <h2>${isFr
        ? (confirmed ? "Votre réservation est confirmée !" : "Réservation annulée")
        : (confirmed ? "Your booking is confirmed!" : "Booking Cancelled")}</h2>
      <p>${isFr
        ? `Bonjour ${booking.name}, votre réservation du ${booking.date} à ${booking.start_time} a été ${confirmed ? "confirmée" : "annulée"}.`
        : `Hello ${booking.name}, your booking on ${booking.date} at ${booking.start_time} has been ${confirmed ? "confirmed" : "cancelled"}.`}</p>
      ${confirmed
        ? `<p>${isFr ? "Nous avons hâte de vous accueillir !" : "We look forward to welcoming you!"}</p>`
        : `<p>${isFr ? "N'hésitez pas à nous contacter pour toute question." : "Please contact us with any questions."}</p>`}
      <p style="color:#888;">${env.BUSINESS_NAME} — ${env.BUSINESS_ADDRESS}<br/>${env.BUSINESS_PHONE}</p>
    `,
  });
}
