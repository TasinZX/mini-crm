import { Resend } from 'resend';

const apiKey = process.env.RESEND_API_KEY;
const resend = apiKey && !apiKey.includes('placeholder') ? new Resend(apiKey) : null;

export async function sendReminderEmail(user, tasks) {
  const list = tasks
    .map(t => {
      const who = t.contact ? ` — ${t.contact.name}${t.contact.businessName ? ` (${t.contact.businessName})` : ''}` : '';
      return `• ${t.title}${who}`;
    })
    .join('\n');

  const count = tasks.length;
  const subject = `You have ${count} task${count > 1 ? 's' : ''} due today`;
  const text = `Good morning ${user.name.split(' ')[0]}!\n\n`
    + `You have ${count} task${count > 1 ? 's' : ''} due today:\n\n${list}\n\n`
    + `Log in to your CRM to take action.\n\n— Mini CRM`;

  // No real email provider configured (dev) — log instead of failing.
  if (!resend) {
    console.log(`[email:dev] To ${user.email} — ${subject}\n${text}`);
    return;
  }

  try {
    await resend.emails.send({
      from: 'CRM <noreply@yourdomain.com>',
      to: user.email,
      subject,
      text
    });
  } catch (err) {
    console.error('Failed to send reminder email:', err);
  }
}
