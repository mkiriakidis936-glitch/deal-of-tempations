import { query } from './db.js';

// Αποστολή email μέσω Resend (RESEND_API_KEY + MAIL_FROM στο Railway). Χωρίς αυτά δεν στέλνεται τίποτα.
// Ένα σύστημα για όλα: επαναφορά κωδικού, αίτηση ελήφθη, εγκρίθηκε, υπενθύμιση βραδιάς.
export const mailConfigured = () => !!(process.env.RESEND_API_KEY && process.env.MAIL_FROM);
const validEmail = (e) => typeof e === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());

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

const siteUrl = () => String(process.env.PUBLIC_URL || '').replace(/\/$/, '');
const SIGN = '\n\n— DEAL OF TEMPATIONS';
const firstName = (rec) => String(rec?.name || '').trim().split(/\s+/)[0] || '';
const whenText = (iso) => new Date(iso).toLocaleString('el-GR', { timeZone: 'Europe/Athens', weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

// Δεν σταματά ποτέ την αίτηση/έγκριση αν αποτύχει το email.
const safeSend = (to, subject, text) => (validEmail(to) ? sendEmail(to.trim(), subject, text).catch((e) => { console.error('[mail]', e.message); return false; }) : Promise.resolve(false));

// 24.0.0 · Bachelorette Edition: ίδια 3 μηνύματα, δικά του κείμενα (ποτέ σε πρόβες — το Admin δεν στέλνει για rehearsal).
const isBach = (rec) => rec?.formType === 'bachelorette';
const bachBride = (rec) => String(rec?.bachRole === 'bride' ? rec?.name : rec?.brideName || '').trim().split(/\s+/)[0] || 'της Νύφης';
const BACH_SIGN = '\n\n🛑 Το ΣΤΟΠ σταματά τα πάντα, το ΠΑΣΟ κοστίζει μόνο 2 πόντους και η νύφη έχει ένα Βέτο.\n\n— Deal of Temptation · Bachelorette Edition';
function bachReceived(rec) {
  return safeSend(rec?.email, 'Η αίτησή σου για το Bachelorette ελήφθη',
    `Γεια σου ${firstName(rec)}!\n\nΗ αίτησή σου για το Bachelorette ελήφθη — μόλις εγκριθεί, θα πάρεις τα επόμενα βήματα.${BACH_SIGN}`);
}
function bachApproved(rec) {
  const when = rec?.calendarDate ? `\n\nΗ βραδιά: ${whenText(rec.calendarDate)}` : rec?.eventDate ? `\n\nΗ βραδιά: ${rec.eventDate}` : '';
  const secret = rec?.bachRole === 'bride' ? '' : '\n\n🤫 Κρυφή σημείωση για τις φίλες: ό,τι μυστικό ή ιστορία στείλατε μένει κρυφό από τη νύφη ως τη στιγμή του παιχνιδιού. Ετοιμάστε σαγιονάρες, κάλτσες, πιτζάμα/μαγιό και το χρώμα bachelorette της παρέας!';
  return safeSend(rec?.email, 'Είσαι στη λίστα της Νύφης ✨',
    `Γεια σου ${firstName(rec)}!\n\nΕίσαι στη λίστα της Νύφης ✨${when}\n\nΛίγο πριν τη βραδιά θα πάρεις διεύθυνση και κωδικό.${secret}${BACH_SIGN}`);
}
const bachReminder = (data) => ({
  subject: `Αύριο το Bachelorette της ${bachBride(data)} 🥂`,
  text: `Γεια σου ${firstName(data)}!\n\nΑύριο το Bachelorette της ${bachBride(data)} 🥂 — ${whenText(data.calendarDate)}\nΦόρτισε το κινητό σου — εκεί θα παίζεις.\nΘυμήσου: τα όριά σου ισχύουν πάντα (ό,τι δήλωσες στο «Τι δεν θέλεις να γίνει»), υπάρχει πάντα επιλογή χωρίς αλκοόλ, το ΣΤΟΠ σταματά τα πάντα και το ΠΑΣΟ κοστίζει μόνο −2 πόντους.${siteUrl() ? `\n\n${siteUrl()}/site` : ''}\n\n— Deal of Temptation · Bachelorette Edition`,
});

// 1 · Αίτηση ελήφθη (αμέσως μετά τη φόρμα /forms)
export function mailIntakeReceived(rec) {
  if (isBach(rec)) return bachReceived(rec); // 24.0.0
  return safeSend(rec?.email, 'Η αίτησή σου ελήφθη',
    `Γεια σου ${firstName(rec)}!\n\nΗ αίτησή σου για το DEAL OF TEMPATIONS ελήφθη. Η διοργανώτρια θα τη δει και θα πάρεις νέο email μόλις εγκριθεί.${SIGN}`);
}

// 2 · Εγκρίθηκε (όταν πατηθεί «Έγκριση» στο Admin)
export function mailIntakeApproved(rec) {
  if (isBach(rec)) return bachApproved(rec); // 24.0.0
  const when = rec?.calendarDate ? `\n\nΗ βραδιά σου: ${whenText(rec.calendarDate)}` : '';
  return safeSend(rec?.email, 'Η θέση σου επιβεβαιώθηκε ✨',
    `Γεια σου ${firstName(rec)}!\n\nΗ θέση σου στο DEAL OF TEMPATIONS επιβεβαιώθηκε.${when}\n\nΛίγο πριν τη βραδιά θα πάρεις διεύθυνση και κωδικό.${SIGN}`);
}

// 3 · Υπενθύμιση ~1 μέρα πριν (για εγκεκριμένες με ορισμένη «Βραδιά» στις Αιτήσεις). Μία φορά ανά αίτηση.
export async function sendIntakeReminders(now = Date.now()) {
  if (!mailConfigured()) return 0;
  const { rows } = await query(
    "SELECT id, data FROM records WHERE entity = 'PajamaIntake' AND (data->>'approved') = 'true' AND data->>'calendarDate' IS NOT NULL AND data->>'reminderSentAt' IS NULL AND data->>'email' IS NOT NULL",
  );
  let sent = 0;
  for (const { id, data } of rows) {
    const at = Date.parse(data.calendarDate);
    if (!Number.isFinite(at) || at - now > 26 * 3600_000 || at < now) continue; // από 26 ώρες πριν ως την ώρα της
    const ok = isBach(data) ? await safeSend(data.email, bachReminder(data).subject, bachReminder(data).text) : await safeSend(data.email, 'Αύριο η βραδιά σου 🎬',
      `Γεια σου ${firstName(data)}!\n\nΣε υπενθυμίζουμε ότι η βραδιά σου στο DEAL OF TEMPATIONS είναι ${whenText(data.calendarDate)}\nΦόρτισε το κινητό σου — εκεί θα παίζεις.${siteUrl() ? `\n\n${siteUrl()}/site` : ''}${SIGN}`);
    if (ok) {
      await query("UPDATE records SET data = data || $1::jsonb, updated_date = now() WHERE id = $2 AND entity = 'PajamaIntake'", [JSON.stringify({ reminderSentAt: new Date(now).toISOString() }), id]);
      sent += 1;
    }
  }
  return sent;
}

export function startIntakeReminders() {
  const t = setInterval(() => { sendIntakeReminders().catch((e) => console.error('[mail-reminder]', e.message)); }, 15 * 60_000);
  t.unref?.();
}
