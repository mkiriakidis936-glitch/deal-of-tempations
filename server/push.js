import express from 'express';
import webpush from 'web-push';
import { query } from './db.js';
import { requireAdmin } from './auth.js';
import { pinOk } from './entities.js';
import { reminderDue } from '../src/lib/marathonDays.js'; // 22.1.0

// VAPID κλειδιά: από env (VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY) ή, αν λείπουν, δημιουργούνται μία φορά και μένουν στη βάση.
let ready = null;
function init() {
  ready ||= (async () => {
    let pub = process.env.VAPID_PUBLIC_KEY;
    let priv = process.env.VAPID_PRIVATE_KEY;
    if (!pub || !priv) {
      const read = async () => Object.fromEntries((await query("SELECT key, value FROM server_secrets WHERE key IN ('vapid_public','vapid_private')")).rows.map((r) => [r.key, r.value]));
      let m = await read();
      if (!m.vapid_public || !m.vapid_private) {
        const k = webpush.generateVAPIDKeys();
        await query("INSERT INTO server_secrets (key, value) VALUES ('vapid_public',$1),('vapid_private',$2) ON CONFLICT (key) DO NOTHING", [k.publicKey, k.privateKey]);
        m = await read();
      }
      pub = m.vapid_public; priv = m.vapid_private;
    }
    const admin = (process.env.ADMIN_EMAILS || '').split(',')[0].trim();
    const subject = process.env.VAPID_SUBJECT || (admin ? `mailto:${admin}` : 'mailto:admin@example.com');
    webpush.setVapidDetails(subject, pub, priv);
    return pub;
  })().catch((e) => { ready = null; throw e; });
  return ready;
}

const clip = (s, n) => String(s ?? '').trim().slice(0, n);

export async function notifyAdmins({ title, body, url }) {
  await init();
  await query('INSERT INTO notifications (title, body, url) VALUES ($1,$2,$3)', [title, body || '', url || '/admin']);
  const { rows } = await query('SELECT endpoint, subscription FROM push_subscriptions WHERE user_id IS NOT NULL');
  const payload = JSON.stringify({ title, body, url: url || '/admin' });
  await Promise.all(rows.map(async (row) => {
    try {
      await webpush.sendNotification(row.subscription, payload, { TTL: 60 * 60 * 24, urgency: 'high' });
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) await query('DELETE FROM push_subscriptions WHERE endpoint = $1', [row.endpoint]);
      else console.error('[push] αποτυχία αποστολής:', e.statusCode || e.message);
    }
  }));
}

export async function notifyPlayerMission(sessionCode, playerId, mission) {
  if (!sessionCode || !playerId || !mission?.title) return;
  await init();
  const { rows } = await query(
    'SELECT endpoint, subscription FROM push_subscriptions WHERE session_code = $1 AND player_id = $2',
    [sessionCode, playerId],
  );
  const payload = JSON.stringify({
    playerId,sessionCode,title: 'Μυστική αποστολή',
    body: clip(mission.title, 120),
    url: `/play?code=${encodeURIComponent(sessionCode)}`,
  });
  await Promise.all(rows.map(async (row) => {
    try {
      await webpush.sendNotification(row.subscription, payload, { TTL: 60 * 60, urgency: 'high', timeout:10000 });
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) {
        await query('DELETE FROM push_subscriptions WHERE endpoint = $1', [row.endpoint]);
      } else {
        console.error('[player-push] αποτυχία αποστολής:', e.statusCode || e.message);
      }
    }
  }));
}

// Ειδοποίηση παιχνιδιού (π.χ. Villa Takeover) στο κινητό μίας παίκτριας.
// 23.1.0 · Αποστολή σε μία συγκεκριμένη συνδρομή (προσωπική σελίδα /me). false = η συνδρομή έληξε.
export async function sendToSubscription(sub, { title, body, url }) {
  await init();
  try { await webpush.sendNotification(sub, JSON.stringify({ title: clip(title, 60), body: clip(body, 200), url: url || '/' }), { TTL: 60 * 60 * 12, urgency: 'high', timeout: 10000 }); return true; }
  catch (e) { if (e.statusCode === 404 || e.statusCode === 410) return false; console.error('[me-push]', e.statusCode || e.message); return true; }
}

export async function notifyPlayerAlert(sessionCode, playerId, alert) {
  if (!sessionCode || !playerId || !alert?.title) return;
  await init();
  const { rows } = await query('SELECT endpoint, subscription FROM push_subscriptions WHERE session_code = $1 AND player_id = $2', [sessionCode, playerId]);
  let accepted=0;
  const payload = JSON.stringify({ playerId,sessionCode,title: clip(alert.title, 60), body: clip(alert.text, 160), url: `/play?code=${encodeURIComponent(sessionCode)}` });
  await Promise.all(rows.map(async (row) => {
    try {
      await webpush.sendNotification(row.subscription, payload, { TTL: 60 * 60, urgency: 'high', timeout:10000 });
      accepted++;
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) await query('DELETE FROM push_subscriptions WHERE endpoint = $1', [row.endpoint]);
      else console.error('[player-push] αποτυχία αποστολής:', e.statusCode || e.message);
    }
  }));
  return {accepted,total:rows.length};
}

// 22.1.0 · Μαραθώνιος 48h/72h: 15′ πριν από την ώρα που έβαλε το Tablet για την επόμενη πράξη,
// ειδοποίηση σε όλα τα κινητά της παρτίδας. Μία φορά ανά πράξη & ώρα (αν αλλάξει η ώρα, ξαναστέλνεται).
const remindersSent = new Set();
export async function sendMarathonReminders(now = Date.now()) {
  const { rows } = await query(
    "SELECT data FROM records WHERE entity = 'GameSession' AND data->'state'->'mg'->'cg'->'schedule' IS NOT NULL AND updated_date > now() - interval '5 days'",
  );
  let sent = 0;
  for (const { data } of rows) {
    const code = data?.sessionCode;
    const cg = data?.state?.mg?.cg;
    const due = code && cg ? reminderDue(cg, now) : null;
    if (!due) continue;
    const key = `${code}:${due.index}:${due.at}`;
    if (remindersSent.has(key)) continue;
    remindersSent.add(key);
    const mins = Math.max(1, Math.round((due.at - now) / 60_000));
    const alert = { title: `⏰ Σε ${mins}′ ξεκινάμε`, text: `Πράξη ${due.index + 1} · ${due.title} (${due.continent}) · Ημέρα ${due.day}` };
    const players = (Array.isArray(data.state.players) ? data.state.players : []).filter((p) => p?.id && !p.bot);
    await Promise.all(players.map((p) => notifyPlayerAlert(code, p.id, alert).catch((e) => console.error('[marathon-push]', e.message))));
    sent += 1;
  }
  return sent;
}
export function startMarathonReminders() {
  const t = setInterval(() => { sendMarathonReminders().catch((e) => console.error('[marathon-push]', e.message)); }, 60_000);
  t.unref?.();
}

// Καλείται από το entities.js μόλις αποθηκευτεί νέα εγγραφή (δημόσιες φόρμες).
export function notifyNewSubmission(entity, rec) {
  let msg = null;
  const name = clip(rec.name, 80) || 'Κάποια κοπέλα';
  if (entity === 'PlayerIntake') {
    const mode = clip(rec.gameMode || rec.vipGameMode, 80);
    msg = { title: '📝 Νέα αίτηση συμμετοχής', body: `${name} υπέβαλε νέα αίτηση${mode ? ` · ${mode}` : ''} μέσω της δημόσιας φόρμας`, url: '/admin?tab=inbox' };
  } else if (entity === 'InvitationRSVP' && rec.event === 'pajama') {
    msg = { title: '🩴 Νέα κράτηση θέσης', body: `${name} κράτησε θέση στο /pajama-invite`, url: '/admin?tab=inbox' };
  } else if (entity === 'VIPInvitationSubmission') {
    msg = { title: '✦ Νέο VIP Ερωτηματολόγιο', body: `${clip(rec.displayName || name, 80)} συμπλήρωσε το VIP Questionnaire`, url: '/admin?tab=invitations' };
  } else if (entity === 'PajamaIntake') {
    const modes = Array.isArray(rec.preferredModes) && rec.preferredModes.length ? ` · ${clip(rec.preferredModes.join(', '), 80)}` : '';
    msg = { title: '📝 Νέα αίτηση συμμετοχής', body: `${name} υπέβαλε νέα αίτηση μέσω της δημόσιας φόρμας${modes}`, url: '/admin?tab=inbox' };
  }
  if (msg) notifyAdmins(msg).catch((e) => console.error('[push] notify error:', e.message));
}

export function pushRoutes() {
  const r = express.Router();

  r.get('/public-key', async (_req, res) => res.json({ key: await init() }));

  r.post('/player-subscribe', async (req, res) => {
    const sessionCode = String(req.body?.sessionCode || '').trim().toUpperCase();
    const playerId = String(req.body?.playerId || '').trim();
    const sub = req.body?.subscription;
    if (!sessionCode || !playerId || !sub?.endpoint || !sub?.keys?.p256dh || !sub?.keys?.auth) {
      return res.status(400).json({ error: 'Μη έγκυρη συνδρομή παίκτριας' });
    }
    const { rows: sessions } = await query(
      "SELECT data FROM records WHERE entity = 'GameSession' AND data->>'sessionCode' = $1 LIMIT 1",
      [sessionCode],
    );
    if (!sessions[0] || !pinOk(sessions[0].data?.state || {}, playerId, req.body?.pin)) return res.status(404).json({ error: 'Δεν βρέθηκε η παίκτρια στη συνεδρία' });
    await query(
      `INSERT INTO push_subscriptions (endpoint, user_id, subscription, device, session_code, player_id)
       VALUES ($1,NULL,$2,$3,$4,$5)
       ON CONFLICT (endpoint) DO UPDATE SET user_id = COALESCE(push_subscriptions.user_id, EXCLUDED.user_id), subscription = EXCLUDED.subscription, device = EXCLUDED.device,
         session_code = EXCLUDED.session_code, player_id = EXCLUDED.player_id`,
      [sub.endpoint, sub, clip(req.body.device, 80), sessionCode, playerId],
    );
    res.json({ success: true });
  });

  r.post('/personal',requireAdmin,async(req,res)=>{
    const code=clip(req.body?.code,64).toUpperCase(),playerId=clip(req.body?.playerId,128),text=clip(req.body?.text,160);
    if(!code||!playerId||!text)return res.status(400).json({error:'Διάλεξε παίκτρια και γράψε μήνυμα.'});
    const {rows}=await query("SELECT data->'state' AS state FROM records WHERE entity='GameSession' AND data->>'sessionCode'=$1",[code]);
    if(rows.length!==1||rows[0].state?.rehearsal||!rows[0].state?.players?.some(p=>String(p.id)===playerId))return res.status(404).json({error:'Δεν βρέθηκε ενεργή παίκτρια.'});
    res.json(await notifyPlayerAlert(code,playerId,{title:'Μήνυμα διοργανώτριας',text}));
  });
  r.get('/session/:code', requireAdmin, async (req, res) => {
    const { rows } = await query('SELECT DISTINCT player_id FROM push_subscriptions WHERE session_code = $1 AND player_id IS NOT NULL', [String(req.params.code || '').trim().toUpperCase()]);
    res.json({ players: rows.map((row) => row.player_id) });
  });
  r.post('/player-unsubscribe', async (req, res) => {
    const sessionCode = String(req.body?.sessionCode || '').trim().toUpperCase();
    const playerId = String(req.body?.playerId || '').trim();
    await query(
      'UPDATE push_subscriptions SET session_code = NULL, player_id = NULL WHERE endpoint = $1 AND session_code = $2 AND player_id = $3',
      [String(req.body?.endpoint || ''), sessionCode, playerId],
    );
    res.json({ success: true });
  });

  r.post('/subscribe', requireAdmin, async (req, res) => {
    const sub = req.body?.subscription;
    if (!sub?.endpoint || !sub?.keys?.p256dh || !sub?.keys?.auth) return res.status(400).json({ error: 'Μη έγκυρη συνδρομή' });
    await query(
      `INSERT INTO push_subscriptions (endpoint, user_id, subscription, device) VALUES ($1,$2,$3,$4)
       ON CONFLICT (endpoint) DO UPDATE SET user_id = EXCLUDED.user_id, subscription = EXCLUDED.subscription, device = EXCLUDED.device`,
      [sub.endpoint, req.user.id, sub, clip(req.body.device, 80)],
    );
    res.json({ success: true });
  });

  r.post('/unsubscribe', requireAdmin, async (req, res) => {
    await query('DELETE FROM push_subscriptions WHERE endpoint = $1', [String(req.body?.endpoint || '')]);
    res.json({ success: true });
  });

  r.get('/status', requireAdmin, async (_req, res) => {
    const devices = (await query('SELECT md5(endpoint) AS id, device, created_date, user_id IS NOT NULL AS admin, session_code, player_id FROM push_subscriptions ORDER BY created_date DESC')).rows;
    const history = (await query('SELECT id, title, body, url, created_date FROM notifications ORDER BY created_date DESC LIMIT 30')).rows;
    res.json({ devices, history });
  });

  r.delete('/notifications', requireAdmin, async (_req, res) => {
    const result = await query('DELETE FROM notifications');
    res.json({ success: true, deleted: result.rowCount || 0 });
  });

  r.delete('/notifications/:id', requireAdmin, async (req, res) => {
    const result = await query('DELETE FROM notifications WHERE id = $1 RETURNING id', [req.params.id]);
    if (!result.rowCount) return res.status(404).json({ error: 'Η ειδοποίηση δεν βρέθηκε.' });
    res.json({ success: true });
  });

  r.post('/test', requireAdmin, async (req, res) => {
    await init();
    const id = String(req.body?.deviceId || '');
    const { rows } = await query("SELECT endpoint, subscription, user_id, session_code FROM push_subscriptions WHERE CASE WHEN $1::text='' THEN user_id IS NOT NULL ELSE md5(endpoint)=$1 END", [id]);
    let accepted=0, expired=0;
    await Promise.all(rows.map(async row=>{
      const url=row.user_id ? '/admin?tab=notifications' : '/play?code='+encodeURIComponent(row.session_code);
      try {
        await webpush.sendNotification(row.subscription,JSON.stringify({title:'Δοκιμή',body:'DEAL OF TEMPATIONS',url}),{TTL:60,urgency:'high',timeout:10000});
        accepted++;
      } catch(e) {
        if([404,410].includes(e.statusCode)){
          expired++;
          await query('DELETE FROM push_subscriptions WHERE endpoint=$1',[row.endpoint]);
        }
      }
    }));
    const failed=rows.length-accepted-expired;
    const message=rows.length ? 'Αποδοχή από υπηρεσία push '+accepted+'/'+rows.length+' · Ληγμένες '+expired+' · Αποτυχίες '+failed : 'Δεν βρέθηκε ενεργή συνδρομή.';
    await query("INSERT INTO notifications (title, body, url) VALUES ('Δοκιμή', $1, '/admin?tab=notifications')",[message]);
    res.json({success:accepted>0 && accepted===rows.length,accepted,expired,failed,message});
  });

  return r;
}
