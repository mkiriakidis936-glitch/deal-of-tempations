// Αποστολή email μέσω Resend (RESEND_API_KEY + MAIL_FROM στο Railway). Χωρίς αυτά δεν στέλνεται τίποτα.
// 27.0.0 · Μόνο για επαναφορά κωδικού (προαιρετικό). Τα email αιτήσεων/έγκρισης/υπενθύμισης αφαιρέθηκαν.
export const mailConfigured = () => !!(process.env.RESEND_API_KEY && process.env.MAIL_FROM);

export async function sendEmail(to, subject, text) {
  if (!mailConfigured()) {
    console.warn(`[mail:not-configured] Email delivery is disabled; message not sent to ${to}.`);
    return false;
  }
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.MAIL_FROM, to, subject, text }),
  });
  if (!r.ok) { console.error('[mail] Resend error', r.status, await r.text()); return false; }
  return true;
}

