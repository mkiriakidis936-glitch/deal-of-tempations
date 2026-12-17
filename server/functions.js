import crypto from 'node:crypto';
import express from 'express';
import { requireAdmin } from './auth.js';
import { entityApi } from './entities.js';
import { pool } from './db.js';

// ---- port of appApi/shared/archiveLogic.ts ----
async function archiveSessionData({ sessionCode, mode, winner, playerNames, stats, confessions, highlights, showScenes, episodeSchedule, eventHistory }) {
  const eventDate = new Date().toISOString().split('T')[0];
  const names = [...new Set((Array.isArray(playerNames) ? playerNames : []).filter((name) => typeof name === 'string' && name.trim()).map((name) => name.trim()))];
  const safeStats = stats && typeof stats === 'object' && !Array.isArray(stats) ? stats : {};
  const safeConfessions = Array.isArray(confessions) ? confessions : [];
  const safeHighlights = Array.isArray(highlights) ? highlights : [];
  const safeShowScenes = (Array.isArray(showScenes) ? showScenes : [])
    .filter((scene) => scene && typeof scene === 'object' && !Array.isArray(scene))
    .slice(-100)
    .map((scene) => ({
      id: String(scene.id ?? '').slice(0, 80),
      type: String(scene.type ?? 'scene').slice(0, 40),
      title: String(scene.title ?? scene.actName ?? '').slice(0, 160),
      subtitle: String(scene.subtitle ?? '').slice(0, 240),
      content: String(scene.content ?? '').slice(0, 2000),
      phase: String(scene.phase ?? '').slice(0, 30),
      timestamp: Number.isFinite(Number(scene.timestamp)) ? Number(scene.timestamp) : null,
      revealedAt: Number.isFinite(Number(scene.revealedAt)) ? Number(scene.revealedAt) : null,
    }));
  const safeEventHistory = (Array.isArray(eventHistory) ? eventHistory : [])
    .filter((event) => event && typeof event === 'object' && !Array.isArray(event))
    .slice(0, 200)
    .map((event) => ({
      type: String(event.type ?? 'event').slice(0, 60),
      player: String(event.player ?? '').slice(0, 120),
      team: String(event.team ?? '').slice(0, 40),
      detail: String(event.detail ?? event.description ?? event.message ?? '').slice(0, 1000),
      timestamp: Number.isFinite(Number(event.timestamp)) ? Number(event.timestamp) : null,
      round: Number.isFinite(Number(event.round)) ? Number(event.round) : null,
    }));
  const safeEpisodeSchedule = (Array.isArray(episodeSchedule) ? episodeSchedule : [])
    .filter((item) => item && typeof item === 'object' && !Array.isArray(item))
    .slice(0, 30)
    .map((item) => ({
      title: String(item.title ?? '').slice(0, 160),
      desc: String(item.desc ?? '').slice(0, 500),
      start: Number.isFinite(Number(item.start)) ? Number(item.start) : null,
      end: Number.isFinite(Number(item.end)) ? Number(item.end) : null,
    }));
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    // Serialize retries for the same session and chapter numbering across sessions.
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1)::bigint)', [sessionCode]);
    await client.query('SELECT pg_advisory_xact_lock(11235813)');

    const insertRecord = async (entity, data) => {
      const id = crypto.randomUUID();
      await client.query(
        'INSERT INTO records (id, entity, data) VALUES ($1, $2, $3::jsonb)',
        [id, entity, JSON.stringify(data)],
      );
      return id;
    };

    const source=(await client.query("SELECT id,data FROM records WHERE entity='GameSession' AND data->>'sessionCode'=$1 LIMIT 1 FOR SHARE",[sessionCode])).rows[0];
    if (source?.data.state?.rehearsal) {
      await client.query('COMMIT');
      return { rehearsal:true };
    }
    const ids=source?.data.participantRefs||{};
    const people=(source?.data.state?.players||[]).map(p=>({id:p.id,name:p.name,participantId:ids[p.id]||null}));
    const { rows: archives } = await client.query(
      "SELECT id, data FROM records WHERE entity = 'SessionArchive' AND data->>'sessionCode' = $1 ORDER BY created_date DESC LIMIT 1",
      [sessionCode],
    );
    const archiveId = archives[0]?.id || await insertRecord('SessionArchive', {
      sessionCode, mode, winner: winner || '', playerNames: names, stats: safeStats,
      sessionId:source?.id||'', dotEventId:source?.data.dotEventId||'', eventTitle:source?.data.event?.title||'', participants:people,
      confessions: safeConfessions, highlights: safeHighlights, showScenes: safeShowScenes,
      episodeSchedule: safeEpisodeSchedule, eventHistory: safeEventHistory, eventDate, volume: 1,
      shareToken: crypto.randomBytes(16).toString('base64url'),
      // 10.0.0 · ⭐ Στιγμές που κράτησες στο Control Room → ιδιωτικό άλμπουμ της βραδιάς (κοινοποίηση μόνο αν το ενεργοποιήσεις)
      memoryPhotos: (Array.isArray(source?.data.state?.keptMoments) ? source.data.state.keptMoments : []).map((m) => m?.url).filter((u) => typeof u === 'string' && u.startsWith('/')).slice(0, 30),
    });

    const { rows: chronicles } = await client.query(
      "SELECT id, data FROM records WHERE entity = 'Chronicle' AND data->>'sessionCode' = $1 ORDER BY created_date DESC LIMIT 1",
      [sessionCode],
    );
    let chronicleTitle = chronicles[0]?.data?.title || `Κεφάλαιο ${sessionCode}`;
    let chapter = Number(chronicles[0]?.data?.chapter) || null;
    if (!chronicles[0]) {
      const { rows: last } = await client.query(
        "SELECT COALESCE(MAX((data->>'chapter')::int), 0) AS chapter FROM records WHERE entity = 'Chronicle' AND data->>'volume' = '1' AND data->>'chapter' ~ '^[0-9]+$'",
      );
      chapter = Number(last[0]?.chapter || 0) + 1;
      const chronicleText = [
        `Το τραπέζι στήθηκε για «${mode}».`,
        winner ? `Νικήτρια της βραδιάς: ${winner}.` : '',
        names.length ? `Στο τραπέζι κάθισαν: ${names.join(', ')}.` : '',
        safeHighlights.length ? `Έμειναν: ${safeHighlights.join(' · ')}.` : '',
        safeConfessions.length ? `Καταγράφηκαν ${safeConfessions.length} εξομολογήσεις στο Vault.` : '',
        safeShowScenes.length ? `Καταγράφηκαν ${safeShowScenes.length} σκηνές τηλεοπτικής παραγωγής.` : '',
        safeEventHistory.length ? `Αποθηκεύτηκαν ${safeEventHistory.length} συμβάντα του επεισοδίου.` : '',
      ].filter(Boolean).join(' ');
      await insertRecord('Chronicle', {
        volume: 1, chapter, sessionCode, title: chronicleTitle, content: chronicleText,
        characters: names, eventDate,
      });
    }

    // lastSessionCode makes profile increments idempotent if a previous attempt was retried.
    for (const name of names) {
      const participantId=people.find(p=>p.name===name)?.participantId||'';
      const { rows: profiles } = await client.query(
        "SELECT id, data FROM records WHERE entity = 'PlayerProfile' AND (($2<>'' AND data->>'participantId'=$2) OR ($2='' AND COALESCE(data->>'participantId','')='' AND data->>'playerName'=$1)) ORDER BY created_date ASC LIMIT 1 FOR UPDATE",
        [name,participantId],
      );
      const profile = profiles[0];
      const isWinner = name === winner;
      if (profile) {
        const processed = Array.isArray(profile.data?.processedSessionCodes) ? profile.data.processedSessionCodes : [];
        if (!processed.includes(sessionCode)) {
          const alreadyCounted = profile.data?.lastSessionCode === sessionCode;
          const next = {
            ...profile.data,
            totalSessions: (profile.data?.totalSessions || 0) + (alreadyCounted ? 0 : 1),
            totalWins: (profile.data?.totalWins || 0) + (!alreadyCounted && isWinner ? 1 : 0),
            lastSessionCode: alreadyCounted ? profile.data.lastSessionCode : sessionCode,
            processedSessionCodes: [...processed, sessionCode],
          };
          await client.query(
            'UPDATE records SET data = $1::jsonb, updated_date = now() WHERE id = $2',
            [JSON.stringify(next), profile.id],
          );
        }
      } else {
        await insertRecord('PlayerProfile', {
          playerName: name, participantId, totalSessions: 1, totalWins: isWinner ? 1 : 0, lastSessionCode: sessionCode, processedSessionCodes: [sessionCode],
        });
      }
    }

    for (const confession of safeConfessions) {
      if (!confession || typeof confession !== 'object' || Array.isArray(confession)) continue;
      const entry = {
        playerName: confession.playerName || 'Unknown',
        confession: confession.text || confession.confession || '',
        confessionType: confession.type || 'truth',
        sessionCode,
        eventDate,
      };
      if (!entry.confession) continue;
      const { rowCount } = await client.query(
        "SELECT 1 FROM records WHERE entity = 'BlackmailVault' AND data->>'sessionCode' = $1 AND data->>'playerName' = $2 AND data->>'confession' = $3 LIMIT 1",
        [sessionCode, entry.playerName, entry.confession],
      );
      if (!rowCount) await insertRecord('BlackmailVault', entry);
    }

    await client.query('COMMIT');
    return { archiveId, chronicleTitle, chapter };
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}
function timingSafeEqual(a, b) {
  const ab = Buffer.from(a), bb = Buffer.from(b);
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
}

export function functionRoutes() {
  const r = express.Router();

  // POST /api/functions/archiveSession  (admin only)
  r.post('/archiveSession', requireAdmin, async (req, res) => {
    const { sessionCode, mode } = req.body || {};
    if (!sessionCode || !mode) return res.status(400).json({ error: 'sessionCode and mode required' });
    res.json({ success: true, ...(await archiveSessionData(req.body)) });
  });

  // GET /api/functions/controlPanelApi  — read-only, protected by X-Control-Panel-Key
  // (για την ξεχωριστή εφαρμογή CONTROL PANEL)
  r.get('/controlPanelApi', async (req, res) => {
    const expected = process.env.CONTROL_PANEL_API_KEY || '';
    const provided = String(req.get('x-control-panel-key') || '');
    if (!expected) return res.status(503).json({ error: 'API key not configured' });
    if (!provided || !timingSafeEqual(provided, expected)) return res.status(401).json({ error: 'Unauthorized' });

    const [session] = await entityApi.filter('GameSession', {}, { sort: '-created_date', limit: 1 });
    if (!session) return res.json({ active: false, session: null });
    const state = session.state || {};

    let intakes = [];
    try {
      intakes = (await entityApi.filter('PlayerIntake', {}, { sort: '-created_date', limit: 100 })).map((i) => ({
        id: i.id, name: i.name, accommodation: i.accommodation ?? null, shoeType: i.shoeType ?? null, shoeSize: i.shoeSize ?? null,
        nailColor: i.nailColor ?? null, intensity: i.intensity ?? null, comfortTruth: i.comfortTruth ?? null,
        comfortDare: i.comfortDare ?? null, comfortTickle: i.comfortTickle ?? null, comfortBondage: i.comfortBondage ?? null,
        comfortDrinking: i.comfortDrinking ?? null, secrets: i.secrets ?? null, musicPreferences: i.musicPreferences ?? null,
        allergies: i.allergies ?? null, dressCode: i.dressCode ?? null, safeWordConfirmed: i.safeWordConfirmed ?? false,
      }));
    } catch { /* non-critical */ }

    res.json({
      active: true,
      intakes,
      session: {
        id: session.id, sessionCode: session.sessionCode, mode: session.mode, duration: session.duration, intensity: session.intensity,
        stage: state.stage ?? session.stage ?? 0, round: state.round ?? null, currentTeam: state.currentTeam ?? null,
        currentPlayerId: state.currentPlayerId ?? null,
        players: Array.isArray(state.players) ? state.players.map((p) => ({
          id: p.id, name: p.name, footwearLevel: p.footwearLevel ?? null, penaltyStep: p.penaltyStep ?? 0, tokens: p.tokens ?? 0,
          bounty: p.bounty ?? 0, team: p.team ?? null, isChief: !!p.isChief, role: p.role ?? null, position: p.position ?? null,
        })) : [],
        activeCard: state.activeCard ?? null,
        history: Array.isArray(state.history) ? state.history.slice(-50) : [],
        updatedAt: session.updated_date,
      },
    });
  });

  return r;
}
