import crypto from 'node:crypto';
import express from 'express';
import { query, pool } from './db.js';
import { createRealtimeBus } from './realtimeBus.js';
import { requireAdmin, hasStreamTicket } from './auth.js';
import { notifyNewSubmission, notifyPlayerMission, notifyPlayerAlert } from './push.js';
import { mailIntakeReceived, mailIntakeApproved } from './mail.js';
import { isValidConsentEntry } from '../src/lib/consent.js';
import fsSelfie from 'node:fs/promises';
import pathSelfie from 'node:path';
import { UPLOAD_DIR } from './media.js';

// Entities that used to live in appApi/entities/*.jsonc
export const ENTITIES = [
  'Achievement', 'AppSetting', 'BlackmailVault', 'Chronicle', 'GameContent',
  'DotEvent', 'GameSession', 'GameSessionSnapshot', 'Haunting', 'Interest', 'InvitationRSVP', 'Memorial', 'Participation', 'PajamaContent', 'PajamaIntake',
  'PlayerIntake', 'PlayerPresence', 'PlayerProfile', 'SessionArchive', 'VIPInvitation', 'VIPInvitationSubmission',
  'PublicFormSubmission', 'VIPAccessSession', 'ShowProduction', 'ProductionConsent', 'ProductionCue',
];

// Who may do what. Default for every operation is "public" (the phones/TV
// screens at the party are not logged in); anything listed here is tightened.
//   read   = filter / get / stream      count = count
const ADMIN = 'admin';
const rules = {
  DotEvent: { read: ADMIN, create: ADMIN, update: ADMIN, delete: ADMIN },
  Interest: { read: ADMIN, update: ADMIN, delete: ADMIN },
  Participation: { read: ADMIN, update: ADMIN, delete: ADMIN },
  // personal answers: anyone can submit the form, only admins can read them
  // Δημιουργούνται ΜΟΝΟ από τις ελεγμένες διαδρομές (/invitation-intake, /vip-invitations/:token/submit, /public-forms/:type).
  PlayerIntake:       { read: ADMIN, create: ADMIN, update: ADMIN, delete: ADMIN },
  PlayerPresence:     { read: ADMIN, create: ADMIN, update: ADMIN, delete: ADMIN },
  PajamaIntake:       { read: ADMIN, update: ADMIN, delete: ADMIN },
  InvitationRSVP:     { read: ADMIN, update: ADMIN, delete: ADMIN },
  VIPInvitation: { read: ADMIN, create: ADMIN, update: ADMIN, delete: ADMIN },
  VIPInvitationSubmission: { read: ADMIN, create: ADMIN, update: ADMIN, delete: ADMIN },
  PublicFormSubmission: { read: ADMIN, create: ADMIN, update: ADMIN, delete: ADMIN },
  // Παλιές οντότητες χωρίς χρήση στην εφαρμογή: κανείς ανώνυμος δεν τις διαβάζει/γράφει/σβήνει.
  Haunting: { read: ADMIN, create: ADMIN, update: ADMIN, delete: ADMIN },
  Memorial: { read: ADMIN, create: ADMIN, update: ADMIN, delete: ADMIN },
  // Reality-show production plans are private and editable only by administrators.
  ShowProduction: { read: ADMIN, create: ADMIN, update: ADMIN, delete: ADMIN },
  // Η συγκατάθεση καταχωρείται ΜΟΝΟ από τη διοργανώτρια (Admin → Παραγωγή & ροή).
  ProductionConsent: { read: ADMIN, create: ADMIN, update: ADMIN, delete: ADMIN },
  ProductionCue: { create: ADMIN, update: ADMIN, delete: ADMIN },
  Achievement:        { create: ADMIN, update: ADMIN, delete: ADMIN },
  // configuration / content: everybody reads, only admins change
  AppSetting:     { create: ADMIN, update: ADMIN, delete: ADMIN },
  VIPAccessSession: { read: ADMIN, create: ADMIN, update: ADMIN, delete: ADMIN },
  GameContent:    { create: ADMIN, update: ADMIN, delete: ADMIN },
  PajamaContent:  { create: ADMIN, update: ADMIN, delete: ADMIN },
  // Private game records and player profiles are visible only to administrators.
  BlackmailVault: { read: ADMIN, create: ADMIN, update: ADMIN, delete: ADMIN },
  PlayerProfile:  { read: ADMIN, create: ADMIN, update: ADMIN, delete: ADMIN },
  SessionArchive: { read: ADMIN, create: ADMIN, update: ADMIN, delete: ADMIN },
  Chronicle:      { read: ADMIN, create: ADMIN, update: ADMIN, delete: ADMIN },
  // Sessions are created and deleted by the Game Master. Player writes use the
  // session-scoped, validated update path below.
  GameSession:     { create: ADMIN, delete: ADMIN },
  GameSessionSnapshot: { read: ADMIN, create: ADMIN, update: ADMIN, delete: ADMIN },
};
const needsAdmin = (entity, op) => (rules[entity]?.[op] || 'public') === ADMIN;
const isAdmin = (req) => req.user?.role === 'admin';

// Ρυθμίσεις μόνο για το Admin: ονόματα παικτριών, προσκλήσεις, ιστορικό εκδόσεων, κονσόλα AV, σενάρια, ρεκόρ.
// Οι υπόλοιπες (φωτογραφίες, κείμενα Site, περιεχόμενο modes, σχεδίαση) μένουν δημόσιες για TV, κινητά και Site.
const ADMIN_ONLY_SETTINGS = new Set(['gift_wardrobe', 'admin_gift_vault', 'show_casting_plan', 'digital_invitations', 'admin_site_versions', 'av_control_room_v1', 'admin_custom_scenarios', 'all_time_records', 'movie_page']); // 14.0.0 · movie_page: μόνο μέσω /api/movie (κρυφός κωδικός)
// Πεδία που ορίζει ΜΟΝΟ η διοργανώτρια: μια δημόσια φόρμα δεν μπορεί να «αυτο-εγκριθεί».
const ADMIN_ONLY_FIELDS = ['approved', 'approvalStatus', 'approvedAt', 'approvedDate', 'approvedBy', 'approvals', 'rejected', 'rejectedAt', 'role', 'adminNotes', 'reviewedAt', 'reviewedBy'];
export const stripAdminOnlyFields = (data) => {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return data;
  const clean = { ...data };
  for (const field of ADMIN_ONLY_FIELDS) delete clean[field];
  return clean;
};
export const isAdminOnlySetting = (entity, data) => entity === 'AppSetting' && !!data &&
  (ADMIN_ONLY_SETTINGS.has(String(data.key || '')) || String(data.key || '').startsWith('admin_setting_versions_') ||
    String(data.key || '').startsWith('bach_book_')); // 24.0.0 · «Το Βιβλίο της Νύφης»: μόνο για το Admin
const DOT_EVENT_PHASES = {
  one_night: ['arrival', 'preparation', 'start', 'show_game_1', 'break', 'show_game_2', 'final_round', 'close'],
  villa_48h: ['arrival', 'day_1', 'afternoon', 'night_1', 'dawn_morning', 'day_2', 'final_show', 'finale', 'close'],
};
const DOT_EVENT_STATUSES = ['prep', 'arrival', 'active', 'closing', 'completed'];
const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const sameJson = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const withoutKeys = (value, keys) => Object.fromEntries(Object.entries(value || {}).filter(([key]) => !keys.includes(key)));
const sameExceptKeys = (before, after, keys) => sameJson(withoutKeys(before, keys), withoutKeys(after, keys));
const noChangesOutsideKeys = (before, after, keys) => {
  if (!isObject(before) || !isObject(after)) return false;
  return Object.entries(after).every(([key, value]) =>
    keys.includes(key) || (Object.prototype.hasOwnProperty.call(before, key) && sameJson(before[key], value))
  );
};
const onlyOwnMapEntryChanged = (before, after, playerId) => {
  if (!isObject(before) || !isObject(after)) return false;
  return Object.entries(after).every(([key, value]) =>
    key === playerId || key.startsWith('__redacted_') || (Object.prototype.hasOwnProperty.call(before, key) && sameJson(before[key], value))
  );
};
const sameKey = (a, b) => a === undefined || b === undefined || a === null || b === null || String(a) === String(b);
const isNewIdentity = (target, patch) => !sameKey(target.id, patch.id) || !sameKey(target.at, patch.at);
const withoutRedacted = (value) => {
  if (Array.isArray(value)) return value.map(withoutRedacted);
  if (!isObject(value)) return value;
  return Object.fromEntries(Object.entries(value).filter(([k]) => !k.startsWith('__redacted_')).map(([k, v]) => [k, withoutRedacted(v)]));
};
export const deepMerge = (target, patch, field = '', allowClear = false) => {
  if (Array.isArray(target) && Array.isArray(patch)) {
    if (patch.length === 0 && allowClear) return [];
    if (field === 'players' || field === 'confessions') {
      const key = field === 'players' ? 'id' : 'playerId';
      const merged = new Map(target.map((item) => [item?.[key], item]));
      for (const item of patch) {
        const id = item?.[key];
        if (id == null) continue;
        merged.set(id, merged.has(id) ? deepMerge(merged.get(id), item, '', allowClear) : item);
      }
      return [...merged.values()];
    }
    if (field === 'history') {
      const entries = new Map();
      for (const item of [...patch, ...target]) {
        const key = item?.timestamp != null
          ? `${item.timestamp}:${item.type || ''}:${item.player || item.voter || ''}`
          : JSON.stringify(item);
        if (!entries.has(key)) entries.set(key, item);
      }
      return [...entries.values()].sort((a, b) => (b?.timestamp || 0) - (a?.timestamp || 0)).slice(0, 50);
    }
    if (target.every((item) => isObject(item) && item.id) && patch.every((item) => isObject(item) && item.id)) {
      const merged = new Map(target.map((item) => [item.id, item]));
      for (const item of patch) merged.set(item.id, merged.has(item.id) ? deepMerge(merged.get(item.id), item, '', allowClear) : item);
      return [...merged.values()];
    }
    return patch;
  }
  if (!isObject(target) || !isObject(patch)) return patch;
  // 13.0.1 · Νέο αντικείμενο (άλλο id ή άλλο at, π.χ. νέα κάρτα/δοκιμασία/ψηφοφορία) από το Tablet: αντικαθίσταται ολόκληρο,
  // ώστε να μη μείνουν πεδία της προηγούμενης (π.χ. «απάντηση: το έκανε» σε καινούργια κάρτα).
  if (allowClear && isNewIdentity(target, patch)) return withoutRedacted(patch);
  const merged = { ...target };
  for (const [key, value] of Object.entries(patch)) {
    if (key.startsWith('__redacted_')) continue;
    merged[key] = deepMerge(target[key], value, key, allowClear);
  }
  return merged;
};

const PRIVATE_PLAYER_KEYS = ['vipProfile', 'movieProfile', 'role', 'pin'];
// Προσωπικός PIN παίκτριας: χωρίς σωστό PIN δεν δίνεται τίποτα προσωπικό. Παλιές βραδιές χωρίς PIN λειτουργούν όπως πριν.
export const pinOk = (state, playerId, pin) => {
  const player = (state?.players || []).find((item) => item?.id === playerId);
  if (!player) return false;
  return !player.pin || String(pin ?? '') === String(player.pin);
};
const INBOX_KEYS = new Set(['type', 'at', 'text', 'target', 'qid', 'answers']);
const shortText = (value, max) => typeof value === 'string' && value.trim().length > 0 && value.length <= max;
// 19.0.0 · Είναι η παίκτρια η τωρινή Παρουσιάστρια της βραδιάς; (για εντολές & κάμερα από το κινητό της)
export async function presenterOk(code, playerId, pin) {
  const { rows } = await query("SELECT data FROM records WHERE entity = 'GameSession' AND data->>'sessionCode' = $1 ORDER BY updated_date DESC LIMIT 1", [String(code || '').trim().toUpperCase()]);
  const state = rows[0]?.data?.state || {};
  return !!rows[0] && state.presenter?.pid === playerId && (state.players || []).some((p) => p?.id === playerId) && pinOk(state, playerId, pin);
}

// 20.0.0 · Ψήφοι «Η αγαπημένη του κοινού» (από το δημόσιο LIVE λινκ) → state.fans και ενημέρωση οθονών.
export async function saveFans(id, fans) {
  const { rows } = await query("UPDATE records SET data = jsonb_set(data, '{state,fans}', $1::jsonb, true), updated_date = now() WHERE id = $2 AND entity = 'GameSession' RETURNING *", [JSON.stringify(fans), id]);
  if (rows[0]) broadcast('GameSession', { type: 'update', id: rows[0].id, data: toRecord(rows[0]) });
}

export function isValidInboxEntry(entry, validTarget) {
  if (!isObject(entry) || !Number.isFinite(entry.at) || Object.keys(entry).some((key) => !INBOX_KEYS.has(key))) return false;
  switch (entry.type) {
    case 'news': return shortText(entry.text, 90);
    case 'confess': return shortText(entry.text, 200);
    case 'betray': case 'bet': return validTarget(entry.target);
    case 'guess': return validTarget(entry.target) && typeof entry.qid === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(entry.qid);
    case 'dossier': return Array.isArray(entry.answers) && entry.answers.length === 3 && entry.answers.every((answer) => shortText(answer, 80));
    default: return false;
  }
}

export function validatePlayerPatch(current, patch, playerId) {
  if (!isObject(patch) || !Object.keys(patch).length) return false;
  const allowed = new Set([
    'mobileVotes', 'electricChairVotes', 'juryTrial', 'grandJury', 'privateMessages',
    'sealedVotes', 'miniGameVolunteers', 'miniGameVotes', 'miniGameRatings',
    'snitchVotes', 'history', 'timeCapsule', 'lastWish', 'midnightPact',
    'pajama', 'mg', 'players', 'absoluteInterrogation', 'bailoutAuction', 'loungeVotes', 'loungeInbox',
  ]);
  if (Object.keys(patch).some((key) => !allowed.has(key))) return false;
  const player = (current.players || []).find((item) => item.id === playerId);
  if (!player) return false;

  const ownMaps = ['mobileVotes', 'electricChairVotes', 'miniGameVolunteers', 'miniGameVotes', 'miniGameRatings', 'snitchVotes', 'timeCapsule', 'loungeVotes', 'loungeInbox'];
  if ('loungeVotes' in patch && !/^[A-Za-z0-9_-]{1,40}:[0-9]:(truth|lie)$/.test(String(patch.loungeVotes?.[playerId] || ''))) return false;
  for (const key of ownMaps) {
    if (key in patch && !onlyOwnMapEntryChanged(current[key] || {}, patch[key] || {}, playerId)) return false;
  }
  const playerIds = new Set((current.players || []).map((item) => item.id));
  const validTarget = (value) => typeof value === 'string' && playerIds.has(value) && value !== playerId;
  for (const key of ['mobileVotes', 'electricChairVotes', 'miniGameVotes', 'snitchVotes']) {
    if (key in patch && patch[key]?.[playerId] !== undefined && !validTarget(patch[key][playerId])) return false;
  }
  if ('miniGameVolunteers' in patch && patch.miniGameVolunteers?.[playerId] !== true) return false;
  // Γραμματοκιβώτιο εκπομπής: breaking news, εξομολόγηση, προδοσία, στοίχημα, φάκελος υπόπτου, μαντεψιά.
  if ('loungeInbox' in patch) {
    const list = patch.loungeInbox?.[playerId];
    if (!Array.isArray(list) || !list.length || list.length > 10 || !list.every((entry) => isValidInboxEntry(entry, validTarget))) return false;
  }
  if ('miniGameRatings' in patch && patch.miniGameRatings?.[playerId] !== undefined &&
      (!Number.isInteger(patch.miniGameRatings[playerId]) || patch.miniGameRatings[playerId] < 1 || patch.miniGameRatings[playerId] > 5)) return false;
  if ('timeCapsule' in patch) {
    const before = current.timeCapsule?.[playerId];
    const after = patch.timeCapsule?.[playerId];
    if (before?.submitted && !sameJson(before, after)) return false;
    if (after !== undefined) {
      if (!isObject(after) || typeof after.submitted !== 'boolean' || ['firstArrest', 'finalist', 'traitor'].some((key) => {
        if (!after[key]) return false;
        const target = (current.players || []).find((item) => item.name === after[key]);
        return !target || target.id === playerId;
      })) return false;
    }
  }

  if ('juryTrial' in patch) {
    if (!isObject(patch.juryTrial) || !noChangesOutsideKeys(current.juryTrial, patch.juryTrial, ['votes']) ||
        !onlyOwnMapEntryChanged(current.juryTrial?.votes || {}, patch.juryTrial.votes || {}, playerId)) return false;
    const vote = patch.juryTrial.votes?.[playerId];
    if (vote !== undefined && !['guilty', 'innocent'].includes(vote)) return false;
  }

  if ('grandJury' in patch) {
    const old = current.grandJury || {};
    const next = patch.grandJury;
    if (!isObject(next) || !noChangesOutsideKeys(old, next, ['queenVotes', 'championVotes']) ||
        !onlyOwnMapEntryChanged(old.queenVotes || {}, next.queenVotes || {}, playerId) ||
        !onlyOwnMapEntryChanged(old.championVotes || {}, next.championVotes || {}, playerId)) return false;
    for (const key of ['queenVotes', 'championVotes']) {
      if (next[key]?.[playerId] !== undefined && !validTarget(next[key][playerId])) return false;
    }
  }

  if ('privateMessages' in patch) {
    const old = current.privateMessages || {};
    const next = patch.privateMessages;
    if (!isObject(next) || !noChangesOutsideKeys(old, next, [playerId])) return false;
    const before = old[playerId] || [];
    const after = next[playerId] || [];
    if (!Array.isArray(before) || !Array.isArray(after)) return false;
    for (const item of after) {
      const previous = before.find((message) => message?.id === item?.id);
      if (!previous || !sameExceptKeys(previous, item, ['read', 'dismissed']) ||
          (item?.read !== undefined && typeof item.read !== 'boolean') ||
          (item?.dismissed !== undefined && typeof item.dismissed !== 'boolean')) return false;
    }
  }

  if ('sealedVotes' in patch) {
    const old = current.sealedVotes || {};
    const next = patch.sealedVotes;
    if (!isObject(next)) return false;
    for (const id of Object.keys(next)) {
      if (!isObject(next[id]) || !noChangesOutsideKeys(old[id], next[id], ['votes']) ||
          !onlyOwnMapEntryChanged(old[id]?.votes || {}, next[id]?.votes || {}, playerId)) return false;
      const selected = next[id]?.votes?.[playerId];
      if (selected !== undefined && !(old[id]?.options || []).some((option) => option.id === selected)) return false;
    }
  }

  if ('midnightPact' in patch) {
    const old = current.midnightPact || {};
    const next = patch.midnightPact;
    if (!isObject(next) || !noChangesOutsideKeys(old, next, ['offers']) ||
        !onlyOwnMapEntryChanged(old.offers || {}, next.offers || {}, playerId)) return false;
    if (next.offers?.[playerId] !== undefined && typeof next.offers[playerId] !== 'boolean') return false;
  }

  if ('lastWish' in patch) {
    const old = current.lastWish || {};
    const next = patch.lastWish;
    if (!isObject(next) || old.playerId !== next.playerId || old.playerId !== current.lastWish?.playerId) return false;
    if (old.phase === 'input' && old.playerId === playerId) {
      if (!noChangesOutsideKeys(old, next, ['wish', 'phase', 'votes']) ||
          typeof next.wish !== 'string' || !next.wish.trim() || next.wish.length > 160 ||
          next.phase !== 'vote' || !isObject(next.votes) || Object.keys(next.votes).length) return false;
    } else if (old.phase === 'vote') {
      if (next.phase === 'result' && playerId !== old.playerId) return false;
      if (next.votes?.[playerId] !== undefined && playerId === old.playerId) return false;
      if (!noChangesOutsideKeys(old, next, ['votes', 'phase', 'accepted']) ||
          !onlyOwnMapEntryChanged(old.votes || {}, next.votes || {}, playerId)) return false;
      if (next.phase === 'result') {
        const voters = (current.players || []).filter((p) => p.id !== old.playerId);
        const actualVotes = old.votes || {};
        if (!voters.every((p) => actualVotes[p.id] !== undefined)) return false;
        const yes = Object.values(actualVotes).filter(Boolean).length;
        const no = Object.values(actualVotes).filter((v) => v === false).length;
        if (next.accepted !== (yes > no)) return false;
      } else if (next.phase !== old.phase) return false;
      if (next.votes?.[playerId] !== undefined && typeof next.votes[playerId] !== 'boolean') return false;
    } else return false;
  }

  if ('pajama' in patch) {
    const old = current.pajama || {};
    const next = patch.pajama;
    if (!isObject(next) || !noChangesOutsideKeys(old, withoutKeys(next, ['saboteurId', 'sabotages']), ['confessions'])) return false;
    const before = old.confessions || [];
    const after = next.confessions || [];
    if (!Array.isArray(before) || !Array.isArray(after)) return false;
    const beforeOther = before.filter((item) => item.playerId !== playerId);
    const afterOther = after.filter((item) => item.playerId !== playerId);
    const own = after.find((item) => item.playerId === playerId);
    const otherEntriesUnchanged = afterOther.every((item) => {
      const previous = beforeOther.find((oldItem) => oldItem.playerId === item.playerId);
      return previous && Object.entries(item).every(([key, value]) =>
        key === 'playerId' || sameJson(previous[key], value)
      );
    });
    if (!otherEntriesUnchanged || (before.length > 0 && after.length === 0) || (own && (typeof own.text !== 'string' || own.text.length > 1000))) return false;
  }

  if ('absoluteInterrogation' in patch) {
    const old = current.absoluteInterrogation || {};
    const next = patch.absoluteInterrogation;
    const step = Number(old.step || 0);
    if (!old.active || old.targetId === playerId || !isObject(next) ||
        !noChangesOutsideKeys(old, next, ['votes']) || !isObject(next.votes) ||
        !Number.isInteger(step) || step < 0 || step > 2) return false;
    const beforeVotes = old.votes || {};
    const afterVotes = next.votes;
    for (const key of Object.keys(afterVotes)) {
      if (key !== String(step) && (!Object.prototype.hasOwnProperty.call(beforeVotes, key) || !sameJson(beforeVotes[key], afterVotes[key]))) return false;
    }
    const beforeStep = beforeVotes[step] || {};
    const afterStep = afterVotes[step] || {};
    if (!onlyOwnMapEntryChanged(beforeStep, afterStep, playerId)) return false;
    if (afterStep[playerId] !== undefined && typeof afterStep[playerId] !== 'boolean') return false;
  }

  if ('bailoutAuction' in patch) {
    const old = current.bailoutAuction || {};
    const next = patch.bailoutAuction;
    if (!old.active || old.targetId === playerId || !isObject(next) ||
        !noChangesOutsideKeys(old, next, ['bids']) || !isObject(next.bids) ||
        !onlyOwnMapEntryChanged(old.bids || {}, next.bids, playerId)) return false;
    const bid = next.bids[playerId];
    if (bid !== undefined && (!Number.isFinite(bid) || bid <= 0)) return false;
  }

  if ('mg' in patch) {
    const old = current.mg || {};
    const next = patch.mg;
    if (!isObject(next)) return false;
    const stopPatch = Object.keys(next).every((key) => ['stop', 'stopAt', 'stopBy', 'timer'].includes(key)) &&
      !old.stop && next.stop === true && next.stopBy === playerId &&
      Number.isFinite(next.stopAt) && (next.timer === null || next.timer === undefined || isObject(next.timer));
    const action = next.playerAction;
    const actionTypes = new Set([
      'board_roll', 'board_route', 'board_complete', 'board_pass',
      'midnight_pass', 'lockdown_exit_code', 'morning_clue', 'morning_code',
      'lounge_code', 'lounge_mission_done', 'lounge_roll',
      'villa_code', 'villa_vote', 'villa_quiet', 'villa_response', 'villa_profile', 'villa_heist',
      'cg_nail', 'cg_vote', 'cg_final', 'cg_risk', 'cg_token', 'cg_buyout', 'cg_tod', 'cg_dond_box', 'cg_dond', 'cg_wheel_ok', 'cg_roll',
      'cg_gg', // 16.0.0 · Girls' Games: πριν απορριπτόταν (403) και τα αληθινά κινητά δεν μπορούσαν να ψηφίσουν
    ]);
    let validAction = Object.keys(next).length === 1 && isObject(action) &&
      action.playerId === playerId && actionTypes.has(action.type) && Number.isFinite(action.at);
    if (validAction && action.type === 'board_route') validAction = ['glam', 'chaos'].includes(action.route);
    if (validAction && action.type === 'lockdown_exit_code') validAction = /^\d{4}$/.test(String(action.code || ''));
    if (validAction && action.type === 'morning_clue') validAction = Number.isInteger(action.index) && action.index >= 0 && action.index < 4;
    if (validAction && action.type === 'morning_code') validAction = /^\d{4}$/.test(String(action.code || ''));
    if (validAction && action.type === 'lounge_code') validAction = /^\d{4}$/.test(String(action.code || ''));
    if (validAction && action.type === 'villa_code') validAction = /^\d{4}$/.test(String(action.code || ''));
    if (validAction && action.type === 'villa_vote') validAction = validTarget(action.target);
    if (validAction && action.type === 'villa_quiet') validAction = typeof action.value === 'boolean';
    if (validAction && action.type === 'villa_response') validAction = ['done', 'pass'].includes(action.value);
    if (validAction && action.type === 'villa_heist') validAction = validTarget(action.target);
    if (validAction && action.type === 'cg_nail') validAction = ['Κόκκινο', 'Μαύρο', 'Ροζ', 'Σκούρο', 'Nude', 'Φούξια', 'Λευκό', 'Φυσικό'].includes(action.nail);
    if (validAction && action.type === 'cg_vote') validAction = typeof action.value === 'string' && action.value.length > 0 && action.value.length <= 40;
    if (validAction && action.type === 'cg_final') validAction = validTarget(action.target);
    if (validAction && action.type === 'cg_risk') validAction = ['lock', 'risk'].includes(action.value);
    if (validAction && action.type === 'cg_token') validAction = ['cancel', 'cash', 'shield', 'steal', 'switch', 'double'].includes(action.use) && (action.target === undefined || validTarget(action.target));
    if (validAction && action.type === 'cg_tod') validAction = ['truth', 'dare'].includes(action.value);
    if (validAction && action.type === 'cg_dond_box') validAction = Number.isInteger(action.value) && action.value >= 1 && action.value <= 16;
    if (validAction && action.type === 'cg_dond') validAction = ['deal', 'nodeal'].includes(action.value);
    // 16.0.0 · Girls' Games (ίδιες μορφές με την οθόνη του κινητού, GirlsGames.jsx):
    //   βαθμολογία { c, s, p } 0–5 · 'red' / 'green' · απάντηση έως 200 χαρακτήρες ή '' (PASS) · ψήφος σε ΑΛΛΗ παίκτρια.
    if (validAction && action.type === 'cg_gg') {
      const v = action.value;
      const score = (n) => Number.isInteger(n) && n >= 0 && n <= 5;
      validAction = (isObject(v) && Object.keys(v).length === 3 && score(v.c) && score(v.s) && score(v.p)) ||
        (typeof v === 'string' && v.length <= 200 && (v !== playerId));
    }
    if (validAction && action.type === 'villa_profile') validAction = (action.nail === undefined || ['Σκούρο', 'Κόκκινο', 'Έντονο', 'Φυσικό', 'Ξεβαμμένο'].includes(action.nail)) && (action.footwear === undefined || [0, 1, 2, 3].includes(action.footwear)) && (action.nail !== undefined || action.footwear !== undefined);
    // Consent check-in: κάθε παίκτρια γράφει ΜΟΝΟ τη δική της καταχώρηση, και μόνο πριν ξεκινήσει το παιχνίδι.
    const consentPlayers = next.consent?.players;
    const consentPatch = Object.keys(next).length === 1 && isObject(next.consent) && Object.keys(next.consent).length === 1 &&
      isObject(consentPlayers) && Object.keys(consentPlayers).length === 1 && consentPlayers[playerId] !== undefined &&
      !old.consent?.done && isValidConsentEntry(consentPlayers[playerId]);
    if (!stopPatch && !validAction && !consentPatch) return false;
  }

  if ('players' in patch) {
    const old = current.players || [];
    // Το κινητό βλέπει μόνο την ένδειξη «hasPin» — δεν είναι αλλαγή της παίκτριας.
    const next = Array.isArray(patch.players) ? patch.players.map((p) => (isObject(p) ? withoutKeys(p, ['hasPin']) : p)) : patch.players;
    if (!Array.isArray(next) || old.length !== next.length) return false;
    // Το κινητό στέλνει τη λίστα όπως τη βλέπει (χωρίς VIP προφίλ/ρόλους των άλλων): αυτά δεν μετρούν ως αλλαγή,
    // αλλά αν σταλούν, πρέπει να είναι ίδια με τα αποθηκευμένα.
    const privateKeysUnchanged = (p, n) => PRIVATE_PLAYER_KEYS.every((key) => !isObject(n) || !(key in n) || sameJson(p?.[key], n[key]));
    const changed = old.filter((p, i) => !sameJson(withoutKeys(p, PRIVATE_PLAYER_KEYS), withoutKeys(next[i], PRIVATE_PLAYER_KEYS)) || !privateKeysUnchanged(p, next[i]));
    const before = old.find((p) => p.id === playerId);
    const after = next.find((p) => p.id === playerId);
    if (!before || !after || !sameExceptKeys(withoutKeys(before, ['vipProfile', 'movieProfile', 'pin']), withoutKeys(after, ['vipProfile', 'movieProfile', 'pin']), ['penaltyStep']) || !privateKeysUnchanged(before, after)) return false;
    const delta = (after.penaltyStep || 0) - (before.penaltyStep || 0);
    const doubleDown = patch.history?.[0];
    const validPenaltyChange =
      (delta === 1 && doubleDown?.type === 'double_down' && doubleDown.result === 'ποινή') ||
      (delta === -1 && doubleDown?.type === 'double_down' && doubleDown.result === 'ελευθερία') ||
      (delta === 0 && (before.penaltyStep || 0) === 0 && doubleDown?.type === 'double_down' && doubleDown.result === 'ελευθερία');
    if (!validPenaltyChange || (changed.length > 0 && (changed.length !== 1 || changed[0]?.id !== playerId))) return false;
  }

  if ('history' in patch) {
    if (!Array.isArray(patch.history) || patch.history.length > 50) return false;
    const allowedHistory = ('snitchVotes' in patch && 'players' in current) ||
      ('players' in patch) || ('lastWish' in patch && patch.lastWish?.phase === 'result');
    if (!allowedHistory) return false;
    const entry = patch.history[0];
    if (!entry || !['snitch_vote', 'double_down', 'last_wish'].includes(entry.type)) return false;
    const existingHistory = current.history || [];
    if (!patch.history.slice(1).every((item) => existingHistory.some((oldItem) => sameJson(oldItem, item)))) return false;
    if (entry.type === 'snitch_vote') {
      const target = (current.players || []).find((item) => item.id === patch.snitchVotes?.[playerId]);
      if (entry.voter !== player.name || !target || target.id === playerId || entry.target !== target.name) return false;
    }
    if (entry.type === 'double_down' && entry.player !== player.name) return false;
  }

  return true;
}

export function sanitizePublicSession(record, playerId = null) {
  if (!record?.state || !isObject(record.state)) return record;
  const state = { ...record.state };
  if (Array.isArray(state.players)) {
    // Το VIP προφίλ (όρια, προτιμήσεις) το βλέπει μόνο το Tablet. Ο κρυφός ρόλος μόνο η ίδια η παίκτρια.
    state.players = state.players.map((player) => {
      if (!isObject(player)) return player;
      const { vipProfile: _vip, movieProfile: _movie, role, pin, ...rest } = player;
      const publicPlayer = pin ? { ...rest, hasPin: true } : rest;
      return playerId && player.id === playerId && role !== undefined ? { ...publicPlayer, role } : publicPlayer;
    });
  }
  if (Array.isArray(state.history)) state.history = state.history.filter((event) => !['truth', 'dare', 'confession'].includes(event?.type));
  const ownMap = (value) => {
    if (!playerId || !isObject(value) || value[playerId] === undefined) return {};
    return { [playerId]: value[playerId] };
  };
  const countOnlyMap = (value, preserveBooleanTally = false) => {
    if (!isObject(value)) return {};
    const result = {};
    let index = 0;
    for (const [key, item] of Object.entries(value)) {
      if (playerId && key === playerId) result[key] = item;
      else result[`__redacted_${index++}`] = preserveBooleanTally && (typeof item === 'boolean' || ['guilty', 'innocent'].includes(item)) ? item : true;
    }
    return result;
  };

  if ('privateMessages' in state) state.privateMessages = ownMap(state.privateMessages);
  if ('loungeVotes' in state) {
    // Δημόσια μόνο τα σύνολα ανά ερώτηση (για τη live μπάρα στην TV) — όχι ποια ψήφισε τι.
    const tally = {};
    for (const value of Object.values(isObject(state.loungeVotes) ? state.loungeVotes : {})) {
      const [id, idx, answer] = String(value).split(':');
      if (!id || !['truth', 'lie'].includes(answer)) continue;
      const key = `${id}:${idx}`;
      tally[key] = tally[key] || { truth: 0, lie: 0 };
      tally[key][answer] += 1;
    }
    state.loungeTally = tally;
    state.loungeVotes = countOnlyMap(state.loungeVotes);
  }
  if ('loungeInbox' in state) state.loungeInbox = ownMap(state.loungeInbox);
  if (isObject(state.mg?.lounge)) {
    const lg = { ...state.mg.lounge };
    // Μυστικά της εκπομπής: φαίνονται μόνο στο Tablet (admin) ή στην ίδια την παίκτρια.
    lg.anonBox = undefined;
    lg.dossier = playerId && isObject(lg.dossier) && lg.dossier[playerId] ? { [playerId]: lg.dossier[playerId] } : undefined;
    lg.dossierGuesses = undefined;
    if (isObject(lg.dossierQ) && !lg.dossierQ.revealed) lg.dossierQ = { ...lg.dossierQ, owner: undefined };
    lg.bets = ownMap(lg.bets);
    lg.betrayCard = playerId && lg.betrayCard === playerId ? playerId : undefined;
    if (!lg.betrayRevealed && Array.isArray(lg.betrayals)) lg.betrayals = lg.betrayals.map(() => ({}));
    state.mg = { ...state.mg, lounge: lg };
  }
  if (isObject(state.mg?.villa)) {
    // Villa Takeover: κωδικός, ρόλοι, ενδείξεις, συμμαχίες και προσωπικές ειδοποιήσεις — μόνο για την ίδια την παίκτρια.
    const v = state.mg.villa;
    const ownClues = playerId && Array.isArray(v.clues?.[playerId]) ? v.clues[playerId] : [];
    state.mg = { ...state.mg, villa: {
      ...v,
      code: undefined,
      myDigits: Object.fromEntries(ownClues.map((idx) => [idx, String(v.code || '')[idx]])),
      roles: playerId && v.roles?.[playerId] ? { [playerId]: v.roles[playerId] } : {},
      clues: playerId && v.clues?.[playerId] ? { [playerId]: v.clues[playerId] } : {},
      alliances: (Array.isArray(v.alliances) ? v.alliances : []).filter((a) => playerId && Array.isArray(a?.members) && a.members.includes(playerId)),
      alerts: (Array.isArray(v.alerts) ? v.alerts : []).filter((a) => a?.to === 'all' || (playerId && a?.to === playerId)),
      vote: isObject(v.vote) ? { ...v.vote, votes: Object.fromEntries(Object.keys(v.vote.votes || {}).map((id, i) => (playerId && id === playerId ? [id, v.vote.votes[id]] : [`__redacted_${i}`, true]))) } : v.vote,
      attempts: (Array.isArray(v.attempts) ? v.attempts : []).map((a) => ({ pid: a?.pid, ok: !!a?.ok, at: a?.at })),
      sockBomb: undefined,
      heistLog: (Array.isArray(v.heistLog) ? v.heistLog : []).map((h) => (playerId && h?.thief === playerId ? h : { victim: h?.victim, n: h?.n, at: h?.at, night: h?.night })),
    } };
  }
  if (isObject(state.mg?.cg)) {
    // Η Ταινία: οι ψήφοι, η Ψήφος της Παρέας και τα ρίσκα μένουν κρυφά· τα βαριά αρχεία (αναίρεση, checkpoints) δεν φεύγουν στα κινητά.
    const cg = state.mg.cg;
    const ownOnly = (map) => (isObject(map) ? Object.fromEntries(Object.entries(map).map(([k, v], i) => (playerId && k === playerId ? [k, v] : [`__redacted_${i}`, true]))) : map);
    state.mg = { ...state.mg, cg: {
      ...cg,
      undo: undefined,
      checkpoints: undefined,
      log: Array.isArray(cg.log) ? cg.log.slice(0, 20) : [],
      votes: isObject(cg.votes) ? { ...cg.votes, ballots: cg.votes.open ? ownOnly(cg.votes.ballots) : cg.votes.ballots } : cg.votes,
      finalVotes: ownOnly(cg.finalVotes),
      risk: ownOnly(cg.risk),
      // Deal or No Deal: τα κλειστά κουτιά δεν αποκαλύπτουν τι έχουν· «Μάντεψε τι είναι»: το αντικείμενο μένει στο Tablet.
      dond: isObject(cg.dond) ? { ...cg.dond, boxes: (Array.isArray(cg.dond.boxes) ? cg.dond.boxes : []).map((b) => (b?.open ? b : { no: b?.no, open: false })) } : cg.dond,
      guess: isObject(cg.guess) ? { ...cg.guess, item: undefined } : cg.guess,
      // 19.0.0 · Χρυσή Βαλίτσα: το περιεχόμενο (δώρο/παγίδα) φαίνεται μόνο μετά το άνοιγμα· Τελικός: πού είναι η χρυσή, μόνο στην αποκάλυψη.
      gold: isObject(cg.gold) ? { ...cg.gold, prize: cg.gold.result ? cg.gold.prize : undefined, amount: cg.gold.result ? cg.gold.amount : undefined } : cg.gold,
      duel: isObject(cg.duel) ? { ...cg.duel, gold: cg.duel.phase === 'reveal' ? cg.duel.gold : undefined } : cg.duel,
    } };
  }
  // 24.0.0 · Bachelorette: μυστικά, όρια των άλλων και «ποια το έγραψε / ποια αγγίζει» δεν φεύγουν ποτέ πριν την ώρα τους.
  if (isObject(state.mg?.cg?.bach)) {
    const b = state.mg.cg.bach;
    const d = isObject(b.live?.data) ? b.live.data : null;
    const live = isObject(b.live) ? { ...b.live, data: d ? { ...d, by: d.revealed || (playerId && d.by === playerId) ? d.by : undefined, byName: d.revealed ? d.byName : undefined, toucher: playerId && d.toucher === playerId ? d.toucher : undefined } : b.live.data } : b.live;
    state.mg = { ...state.mg, cg: { ...state.mg.cg, bach: {
      ...b,
      live,
      kick: isObject(b.kick?.q) && !b.kick.q.done ? { ...b.kick, q: { ...b.kick.q, ans: undefined, note: undefined } } : b.kick,
      secrets: undefined,
      book: undefined,
      limits: playerId && isObject(b.limits?.[playerId]) ? { [playerId]: b.limits[playerId] } : {},
    } } };
  }
  if (isObject(state.polls?.bach)) {
    const v = state.polls.bach.votes || {};
    const open = !!state.mg?.cg?.bach?.live?.vote?.open && Number(state.mg.cg.bach.live.vote.at) === Number(state.polls.bach.at);
    const tally = {}; for (const c of Object.values(v)) tally[c] = (tally[c] || 0) + 1;
    const honest = state.mg?.cg?.bach?.live?.vote?.kind === 'honest';
    state.polls = { ...state.polls, bach: { at: state.polls.bach.at, n: Object.keys(v).length, tally: open && !honest ? {} : tally, votes: open ? (playerId && v[playerId] ? { [playerId]: v[playerId] } : {}) : v } };
  }
  if (isObject(state.polls?.bachx)) state.polls = { ...state.polls, bachx: undefined };
  // 19.0.0 · Ψηφοφορίες κοινού (Banker, Τελικός): δημόσια μόνο τα σύνολα — η ψήφος της καθεμιάς μόνο στην ίδια (ως την αποκάλυψη).
  if (isObject(state.polls)) {
    const polls = { ...state.polls };
    for (const k of ['banker', 'duel']) {
      const pl = polls[k];
      if (!isObject(pl) || !isObject(pl.votes)) continue;
      const tally = {};
      for (const v of Object.values(pl.votes)) tally[v] = (tally[v] || 0) + 1;
      const open = !(k === 'duel' && state.mg?.cg?.duel?.phase === 'reveal');
      polls[k] = { ...pl, tally, votes: open ? (playerId && pl.votes[playerId] ? { [playerId]: pl.votes[playerId] } : {}) : pl.votes };
    }
    state.polls = polls;
  }
  // 20.0.0 · Δώρα: οι προτιμήσεις της καθεμιάς μόνο στην ίδια· τα 3 κουτιά δώρου κλειστά ως την επιλογή.
  if (isObject(state.giftPrefs)) state.giftPrefs = playerId && state.giftPrefs[playerId] ? { [playerId]: state.giftPrefs[playerId] } : {};
  if (isObject(state.giftPick) && state.giftPick.chosen == null) state.giftPick = { ...state.giftPick, options: (state.giftPick.options || []).map(() => ({})) };
  // 21.0.0 · Παιχνίδι 3B: η κρυφή γαργαλήτρια φαίνεται μόνο στην ίδια (και σε όλες μετά το αποτέλεσμα του γύρου)
  if (Array.isArray(state.mg?.cg?.cgame?.rounds)) state.mg = { ...state.mg, cg: { ...state.mg.cg, cgame: { ...state.mg.cg.cgame, rounds: state.mg.cg.cgame.rounds.map((r) => (r && r.ok == null && r.tickler !== playerId ? { ...r, tickler: r.tickler ? 'hidden' : undefined } : r)) } } };
  // 21.0.0 · Αντιστροφή Συμμαχιών: η μυστική επιλογή φαίνεται μόνο στην ίδια (και ο αριθμός όσων διάλεξαν)
  if (isObject(state.polls?.ally)) { const v = state.polls.ally.votes || {}; state.polls = { ...state.polls, ally: { ...state.polls.ally, n: Object.keys(v).length, votes: playerId && v[playerId] ? { [playerId]: v[playerId] } : {} } }; }
  if (Array.isArray(state.mg?.cg?.allies) || Array.isArray(state.mg?.cg?.allyTargets)) state.mg = { ...state.mg, cg: { ...state.mg.cg, allies: (state.mg.cg.allies || []).filter((x) => x?.why !== 'Αντιστροφή Συμμαχιών' || x.a === playerId || x.b === playerId), allyTargets: (state.mg.cg.allyTargets || []).filter((x) => x?.pid === playerId) } };
  // 21.0.0 · Νυχτερινό Radar: κρυφές αποστολές και κρυφές ψήφοι μόνο στην ίδια
  if (isObject(state.mg?.cg?.dgame) && state.mg.cg.dgame.kind === 'radar') state.mg = { ...state.mg, cg: { ...state.mg.cg, dgame: { ...state.mg.cg.dgame, missions: playerId && state.mg.cg.dgame.missions?.[playerId] != null ? { [playerId]: state.mg.cg.dgame.missions[playerId] } : {} } } };
  if (isObject(state.polls?.dg) && state.mg?.cg?.dgame?.kind === 'radar') { const v = state.polls.dg.votes || {}; state.polls = { ...state.polls, dg: { ...state.polls.dg, n: Object.keys(v).length, votes: playerId && v[playerId] ? { [playerId]: v[playerId] } : {} } }; }
  // 21.0.0 · Ξεκίνημα: η σωστή απάντηση φαίνεται μόνο αφού απαντήσει η παίκτρια
  if (isObject(state.mg?.cg?.kick?.q) && !state.mg.cg.kick.q.done) state.mg = { ...state.mg, cg: { ...state.mg.cg, kick: { ...state.mg.cg.kick, q: { ...state.mg.cg.kick.q, ans: undefined } } } };
  if (isObject(state.mg?.cg?.whoq) && !state.mg.cg.whoq.revealed) state.mg = { ...state.mg, cg: { ...state.mg.cg, whoq: { ...state.mg.cg.whoq, answer: undefined } } };
  if (isObject(state.polls?.whoq) && !state.mg?.cg?.whoq?.revealed) {
    const v = state.polls.whoq.votes || {};
    state.polls = { ...state.polls, whoq: { ...state.polls.whoq, n: Object.keys(v).length, votes: playerId && v[playerId] ? { [playerId]: v[playerId] } : {} } };
  }
  if (isObject(state.polls?.look) && state.lookVote?.open) {
    const v = state.polls.look.votes || {};
    const tally = {}; for (const c of Object.values(v)) tally[c] = (tally[c] || 0) + 1;
    state.polls = { ...state.polls, look: { ...state.polls.look, tally, votes: playerId && v[playerId] ? { [playerId]: v[playerId] } : {} } };
  }
  // Το μυστικό του δημόσιου LIVE λινκ δεν φεύγει στα κινητά/TV.
  if (isObject(state.live)) state.live = { on: !!state.live.on };
  if (state.mg?.lounge?.finale?.code) state.mg = { ...state.mg, lounge: { ...state.mg.lounge, finale: { ...state.mg.lounge.finale, code: undefined } } };
  if (state.pajama && isObject(state.pajama)) {
    state.pajama = {
      ...state.pajama,
      saboteurId: undefined,
      sabotages: (state.pajama.sabotages || []).map(() => ({})),
      ...(Array.isArray(state.pajama.confessions) ? {
        confessions: state.pajama.confessions.map((item) =>
          item.playerId === playerId ? item : { playerId: item.playerId }
        ),
      } : {}),
    };
  }
  if (state.mg && isObject(state.mg)) {
    const mg = { ...state.mg, missions: ownMap(state.mg.missions), chaosCards: ownMap(state.mg.chaosCards) };
    if (playerId && mg.card && mg.card.playerId !== playerId) mg.card = null;
    if (playerId && mg.branch !== playerId) mg.branch = null;
    // Τα όρια (consent) κάθε παίκτριας είναι ιδιωτικά: οι υπόλοιπες/η TV βλέπουν μόνο αν επιβεβαίωσε.
    if (isObject(mg.consent?.players)) {
      mg.consent = {
        ...mg.consent,
        players: Object.fromEntries(Object.entries(mg.consent.players).map(([id, entry]) => [
          id,
          playerId && id === playerId ? entry : { confirmed: entry?.confirmed === true, optOuts: [], at: entry?.at },
        ])),
      };
    }
    state.mg = mg;
  }
  if (state.sealedVotes && isObject(state.sealedVotes)) {
    state.sealedVotes = Object.fromEntries(Object.entries(state.sealedVotes).map(([id, vote]) => [
      id,
      vote?.revealed ? vote : { ...vote, votes: countOnlyMap(vote?.votes) },
    ]));
  }
  if (state.juryTrial) state.juryTrial = { ...state.juryTrial, votes: countOnlyMap(state.juryTrial.votes, true) };
  if (state.grandJury) state.grandJury = {
    ...state.grandJury,
    queenVotes: countOnlyMap(state.grandJury.queenVotes),
    championVotes: countOnlyMap(state.grandJury.championVotes),
  };
  if (state.midnightPact) state.midnightPact = { ...state.midnightPact, offers: countOnlyMap(state.midnightPact.offers) };
  if (state.lastWish) state.lastWish = { ...state.lastWish, votes: countOnlyMap(state.lastWish.votes, true) };
  if (state.timeCapsule) state.timeCapsule = ownMap(state.timeCapsule);
  if (state.absoluteInterrogation && isObject(state.absoluteInterrogation)) {
    state.absoluteInterrogation = {
      ...state.absoluteInterrogation,
      votes: Object.fromEntries(Object.entries(state.absoluteInterrogation.votes || {}).map(([step, votes]) => [
        step,
        ownMap(votes),
      ])),
    };
  }
  if (state.bailoutAuction && isObject(state.bailoutAuction)) {
    state.bailoutAuction = {
      ...state.bailoutAuction,
      bids: ownMap(state.bailoutAuction.bids),
    };
  }

  return { ...record, state };
}

const FIELD = /^[A-Za-z0-9_]+$/;
const BUILTIN_COLS = { id: 'id', created_date: 'created_date', updated_date: 'updated_date', created_by: 'created_by' };
const MAX_LIMIT = 1000;

// ---------- row <-> record ----------
const toRecord = (row) => ({
  ...row.data, id: row.id, created_date: row.created_date, updated_date: row.updated_date, created_by: row.created_by,
});
const stripBuiltins = (obj) => {
  const { id, created_date, updated_date, created_by, ...rest } = obj || {};
  return rest;
};

// ---------- sorting ("-created_date", "order", "-chapter") ----------
function orderBy(sort) {
  if (typeof sort !== 'string' || !sort) return 'created_date DESC, id DESC';
  const dir = sort.startsWith('-') ? 'DESC' : 'ASC';
  const field = sort.replace(/^[-+]/, '');
  if (!FIELD.test(field)) return 'created_date DESC, id DESC';
  if (BUILTIN_COLS[field]) return `${BUILTIN_COLS[field]} ${dir}, id ${dir}`;
  // numeric-looking values sort as numbers, everything else as text
  return `(CASE WHEN data->>'${field}' ~ '^-?[0-9]+(\\.[0-9]+)?$' THEN (data->>'${field}')::numeric END) ${dir} NULLS LAST, data->>'${field}' ${dir}, id ${dir}`;
}

// ---------- where (φίλτρα ισότητας στα πεδία της εγγραφής) ----------
function buildWhere(entity, q, params) {
  params.push(entity);
  let sql = `entity = $${params.length}`;
  const eq = {};
  for (const [k, v] of Object.entries(q || {})) {
    if (!FIELD.test(k)) continue;
    if (BUILTIN_COLS[k]) { params.push(v); sql += ` AND ${BUILTIN_COLS[k]} = $${params.length}`; }
    else eq[k] = v;
  }
  if (Object.keys(eq).length) { params.push(JSON.stringify(eq)); sql += ` AND data @> $${params.length}::jsonb`; }
  return sql;
}

// ---------- realtime ----------
const streams = new Map(); // entity -> Set<{ res, sessionCode, playerId, isPublic }>
// Ενέργεια κινητού παλιότερη από αυτό (π.χ. έμεινε σε ουρά όσο το κινητό κοιμόταν) δεν εφαρμόζεται ποτέ.
export const PLAYER_ACTION_STALE_MS = 25_000;
// Ίδια ενέργεια (ίδια παίκτρια + ίδιο «at») ή παλιότερη από την τελευταία που δέχτηκε ο server → αγνοείται.
// «Παλιά» κρίνεται με το ρολόι του ΙΔΙΟΥ κινητού (clientNow = ώρα αποστολής, header X-Client-Now), ώστε ένα κινητό
// με λάθος ώρα να μη χάνει όλες τις ενέργειές του. Χωρίς clientNow, ελέγχεται μόνο η επανάληψη.
export function isReplayedAction(state, action, clientNow = null) {
  if (!isObject(action) || !action.playerId) return false;
  const at = Number(action.at) || 0;
  const seen = Number(state?.mg?.actionSeen?.[action.playerId]) || 0;
  const sentAt = Number(clientNow);
  return at <= seen || (Number.isFinite(sentAt) && sentAt > 0 && at < sentAt - PLAYER_ACTION_STALE_MS);
}
// 12.2 · Ρυθμίσεις με αυτόματο ιστορικό εκδόσεων (ίδια μορφή με src/lib/adminVersionHistory.js).
export const VERSIONED_SETTING_KEYS = ['movie_page', 'media_overrides', 'site_content', 'modes_content', 'admin_form_questions', 'admin_global_design', 'admin_custom_scenarios', 'achievement_definitions', 'custom_board_modes'];
const VERSION_LIMIT = 30;
const VERSION_COALESCE_MS = 2 * 60 * 1000; // πολλές αλλαγές μέσα σε 2′ (π.χ. ανέβασμα 200 αρχείων) = μία έκδοση
export async function snapshotSettingBeforeChange(recordId, changedBy = 'Admin', now = Date.now()) {
  const { rows } = await query("SELECT data FROM records WHERE id = $1 AND entity = 'AppSetting'", [recordId]);
  const current = rows[0]?.data;
  if (!current || !VERSIONED_SETTING_KEYS.includes(current.key) || current.value === undefined) return false;
  const histKey = `admin_setting_versions_${current.key}`;
  const { rows: hist } = await query("SELECT id, data FROM records WHERE entity = 'AppSetting' AND data->>'key' = $1 LIMIT 1", [histKey]);
  const items = Array.isArray(hist[0]?.data?.value?.items) ? hist[0].data.value.items : [];
  const last = items[0];
  if (last && now - Date.parse(last.createdAt || 0) < VERSION_COALESCE_MS && last.auto) return false;
  // Ίδιο περιεχόμενο με την τελευταία έκδοση (π.χ. η «Επαναφορά» την κράτησε ήδη) → όχι διπλή έκδοση.
  if (last && JSON.stringify(last.value) === JSON.stringify(current.value)) return false;
  const number = items.reduce((max, it) => Math.max(max, Number(it.number) || 0), items.length) + 1;
  const snap = { id: `${now}-${crypto.randomBytes(3).toString('hex')}`, number, createdAt: new Date(now).toISOString(), changedBy: changedBy || 'Admin', note: 'Αυτόματα, πριν από αλλαγή', auto: true, value: current.value };
  const value = { items: [snap, ...items].slice(0, VERSION_LIMIT) };
  if (hist[0]) await query("UPDATE records SET data = jsonb_set(data, '{value}', $1::jsonb), updated_date = now() WHERE id = $2", [JSON.stringify(value), hist[0].id]);
  else await query("INSERT INTO records (id, entity, data) VALUES ($1, 'AppSetting', $2)", [crypto.randomUUID(), JSON.stringify({ key: histKey, value })]);
  return true;
}
const PLAYER_ACTION_HOLD_MS = 10_000; // πόσο «κρατά» μια αδιάβαστη ενέργεια κινητού πριν επιτραπεί να αντικατασταθεί
const playerPresence = new Map(); // sessionCode -> Map<playerId, lastSeenAt>
const tvPresence = new Map(); // 12.0.0 · sessionCode -> { seenAt, sound, w, h }
const PLAYER_PRESENCE_TTL_MS = 45_000;
// Τερματισμός server (π.χ. redeploy): λέμε σε όλες τις συσκευές να ξανασυνδεθούν και κλείνουμε τις ζωντανές συνδέσεις,
// αλλιώς θα έμεναν «κολλημένες» σε έναν server που δεν παίρνει πια αλλαγές.
export function closeAllStreams() {
  const seen = new Set();
  for (const set of streams.values()) for (const subscriber of set) {
    if (seen.has(subscriber.res)) continue;
    seen.add(subscriber.res);
    try { subscriber.res.write('event: bye\ndata: restart\n\n'); subscriber.res.end(); } catch { /* ήδη κλειστή */ }
  }
  streams.clear();
  return seen.size;
}

// 11.1.0 · Ακροατές αλλαγών συνεδρίας (φώτα σπιτιού). Μόνο ανάγνωση· ένα σφάλμα τους δεν επηρεάζει το παιχνίδι.
const sessionListeners = new Set();
export function onSessionChange(fn) { sessionListeners.add(fn); return () => sessionListeners.delete(fn); }

// 14.0.0 · Κανάλι μέσω Postgres: οι αλλαγές φτάνουν και στις συσκευές των άλλων replicas (server/realtimeBus.js).
let bus = null;
export function startRealtimeBus(pool) {
  if (bus) return bus;
  bus = createRealtimeBus({
    pool,
    deliver: (entity, event) => {
      // Παρουσία κινητών/TV: την κρατά κάθε server στη μνήμη του· έτσι το Tablet βλέπει όλες τις συσκευές όποιο replica κι αν ρωτήσει.
      const d = event?.data || {};
      if (entity === 'PlayerPresence' && d.sessionCode && d.playerId && d.lastSeenAt) {
        if (!playerPresence.has(d.sessionCode)) playerPresence.set(d.sessionCode, new Map());
        playerPresence.get(d.sessionCode).set(d.playerId, Number(d.lastSeenAt));
      }
      if (entity === '__TvPresence') { if (d.sessionCode && d.seenAt) tvPresence.set(d.sessionCode, { seenAt: Number(d.seenAt), sound: d.sound === true, w: Number(d.w) || 0, h: Number(d.h) || 0 }); return; }
      deliverLocal(entity, event);
    },
    fetchRecord: async (id) => {
      const { rows } = await query('SELECT * FROM records WHERE id = $1', [id]);
      return rows[0] ? toRecord(rows[0]) : null;
    },
  });
  bus.start();
  return bus;
}
export const stopRealtimeBus = async () => { if (bus) await bus.stop(); bus = null; };
export const realtimeStatus = () => ({ instance: bus?.instance || null, enabled: !!bus, ...(bus?.stats || {}), streams: [...streams.values()].reduce((n, set) => n + set.size, 0) });

function broadcast(entity, event) {
  // Τα φώτα σπιτιού ακούν μόνο στον server όπου έγινε η αλλαγή (όχι σε κάθε replica).
  if (entity === 'GameSession' && event?.type !== 'delete' && event?.data?.state) {
    for (const fn of sessionListeners) { try { fn(event.data); } catch { /* ποτέ δεν σταματά το παιχνίδι */ } }
  }
  deliverLocal(entity, event);
  bus?.publish(entity, event);
}

function deliverLocal(entity, event) {
  const set = streams.get(entity);
  if (!set) return;
  const sent = new Map();
  for (const subscriber of set) {
    if (subscriber.sessionCode && event.data?.sessionCode !== subscriber.sessionCode) continue;
    if (subscriber.isPublic && isAdminOnlySetting(entity, event.data)) continue;
    const dedupeKey = subscriber.isPublic && entity === 'GameSession' ? `${subscriber.playerId || ''}` : '';
    const written = sent.has(subscriber.res) ? sent.get(subscriber.res) : null;
    if (written && written.has(dedupeKey)) continue;
    const delivered = subscriber.isPublic && entity === 'GameSession'
      ? { ...event, data: sanitizePublicSession(event.data, subscriber.playerId) }
      : event;
    subscriber.res.write(`data: ${JSON.stringify({ ...delivered, entity })}\n\n`);
    if (written) written.add(dedupeKey); else sent.set(subscriber.res, new Set([dedupeKey]));
  }
}
// keep proxies (Railway) from closing idle connections
setInterval(() => {
  const seen = new Set();
  for (const set of streams.values()) for (const subscriber of set) {
    if (seen.has(subscriber.res)) continue;
    seen.add(subscriber.res);
    // Σφυγμός: οι συσκευές τον ακούν και, αν σταματήσει, ξανασυνδέονται μόνες τους.
    subscriber.res.write(`event: ping\ndata: ${Date.now()}\n\n`);
  }
}, 15000).unref();



export function entityRoutes() {
  const r = express.Router();

  // Public intake forms: submissions are stored centrally and readable only by Admin.
  const publicFormKinds = new Set(['join-heist', 'event-request', 'feedback']);
  const publicFormBuckets = new Map();
  // 13.4.1 · Οι μετρητές προσπαθειών ανά IP καθαρίζονται κάθε 10′, ώστε να μη μεγαλώνουν όσο τρέχει ο server.
  const rateMaps = [];
  const sweepRateMaps = (now = Date.now()) => {
    for (const map of rateMaps) {
      for (const [key, bucket] of map) if (now - Number(bucket?.startedAt ?? bucket?.at ?? 0) >= 3600_000) map.delete(key);
    }
  };
  setInterval(sweepRateMaps, 10 * 60_000).unref();
  // 17.0.0 · Selfie παίκτριας: το κινητό στέλνει τετράγωνη JPEG (data URL, ≤300KB). Μόνο για παίκτρια της παρτίδας,
  // με το PIN της αν έχει. Αποθηκεύεται στα media και μπαίνει στο state.selfies[playerId] — όλες οι οθόνες το βλέπουν αμέσως.
  const selfieBuckets = new Map();
  rateMaps.push(selfieBuckets);
  r.post('/selfie', async (req, res, next) => {
    try {
      const { sessionCode, playerId, pin, image } = req.body || {};
      const look = req.body?.kind === 'look'; // 20.0.0 · «Στιγμή Σταχτοπούτας»: φωτογραφία με το δώρο → state.looks
      const ip = req.ip || req.socket.remoteAddress || 'unknown';
      const now = Date.now();
      const b = selfieBuckets.get(ip) || { at: now, count: 0 };
      if (now - b.at > 600_000) { b.at = now; b.count = 0; }
      b.count += 1; selfieBuckets.set(ip, b);
      if (b.count > 30) return res.status(429).json({ error: 'Πολλές προσπάθειες — δοκίμασε σε λίγο.' });
      if (typeof sessionCode !== 'string' || typeof playerId !== 'string' || !/^[\w-]{1,80}$/.test(playerId) || typeof image !== 'string') {
        return res.status(400).json({ error: 'Λάθος στοιχεία.' });
      }
      const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(image);
      const buf = m ? Buffer.from(m[1], 'base64') : null;
      if (!buf || buf.length < 400 || buf.length > 300_000 || buf[0] !== 0xFF || buf[1] !== 0xD8 || buf[2] !== 0xFF) {
        return res.status(400).json({ error: 'Η φωτογραφία δεν είναι έγκυρη JPEG.' });
      }
      const code = sessionCode.trim().toUpperCase();
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const { rows } = await client.query(
          "SELECT * FROM records WHERE entity = 'GameSession' AND data->>'sessionCode' = $1 ORDER BY updated_date DESC LIMIT 1 FOR UPDATE",
          [code],
        );
        const state = rows[0]?.data?.state || {};
        if (!rows[0] || !(state.players || []).some((p) => p?.id === playerId) || !pinOk(state, playerId, pin)) {
          await client.query('ROLLBACK');
          return res.status(403).json({ error: 'Δεν επιτρέπεται.' });
        }
        const name = `${look ? 'look' : 'selfie'}-${code.replace(/[^A-Z0-9]/g, '')}-${playerId.replace(/[^\w-]/g, '')}-${now.toString(36)}.jpg`;
        await fsSelfie.writeFile(pathSelfie.join(UPLOAD_DIR, name), buf);
        const url = `/media/${name}`;
        const old = look ? state.looks?.[playerId] : state.selfies?.[playerId];
        const nextState = look ? { ...state, looks: { ...(state.looks || {}), [playerId]: url } } : { ...state, selfies: { ...(state.selfies || {}), [playerId]: url } };
        const upd = await client.query(
          'UPDATE records SET data = data || $1::jsonb, updated_date = now() WHERE id = $2 RETURNING *',
          [JSON.stringify({ state: nextState }), rows[0].id],
        );
        await client.query('COMMIT');
        if (typeof old === 'string' && /^\/media\/(selfie|look)-[\w.-]+\.jpg$/.test(old)) fsSelfie.unlink(pathSelfie.join(UPLOAD_DIR, old.slice(7))).catch(() => {});
        broadcast('GameSession', { type: 'update', id: upd.rows[0].id, data: toRecord(upd.rows[0]) });
        return res.json({ url });
      } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        throw error;
      } finally { client.release(); }
    } catch (e) { return next(e); }
  });

  // 17.1.0 · Live αντιδράσεις: emoji από το κινητό → «βρέχουν» στην TV. ΔΕΝ γράφονται στη βάση (ελαφρύ):
  // στέλνονται απευθείας ως SSE «react» σε όσες οθόνες ακούν την παρτίδα. Όριο: 1 ανά 0.6″ ανά παίκτρια.
  const REACTIONS = ['😂', '🔥', '😱', '👏', '😈', '❤️'];
  const reactLast = new Map();
  rateMaps.push(reactLast);
  r.post('/react', async (req, res, next) => {
    try {
      const { sessionCode, playerId, pin, e } = req.body || {};
      if (typeof sessionCode !== 'string' || typeof playerId !== 'string' || !REACTIONS.includes(e)) return res.status(400).json({ error: 'Λάθος αντίδραση.' });
      const code = sessionCode.trim().toUpperCase();
      const k = `${code}:${playerId}`;
      const now = Date.now();
      const prev = reactLast.get(k);
      if (prev && now - prev.at < 600) return res.status(429).json({ error: 'Πιο αργά 🙂' });
      reactLast.set(k, { at: now });
      const { rows } = await query("SELECT data FROM records WHERE entity = 'GameSession' AND data->>'sessionCode' = $1 ORDER BY updated_date DESC LIMIT 1", [code]);
      const state = rows[0]?.data?.state || {};
      if (!rows[0] || !(state.players || []).some((p) => p?.id === playerId) || !pinOk(state, playerId, pin)) return res.status(403).json({ error: 'Δεν επιτρέπεται.' });
      const line = `event: react\ndata: ${JSON.stringify({ sessionCode: code, pid: playerId, e, t: now })}\n\n`;
      const sent = new Set();
      for (const sub of streams.get('GameSession') || []) {
        if (sent.has(sub.res) || (sub.sessionCode && sub.sessionCode !== code)) continue;
        sent.add(sub.res);
        try { sub.res.write(line); } catch { /* κλειστή σύνδεση */ }
      }
      return res.json({ ok: true });
    } catch (err) { return next(err); }
  });

  // 17.1.0 · «Θα τα καταφέρει;» — πρόβλεψη των άλλων παικτριών για την τρέχουσα δοκιμασία (μόνο για τη δόξα:
  // ΔΕΝ αλλάζει πόντους/κανόνες). state.bets = { at: <trial.at>, votes: { [playerId]: 'win' | 'lose' } }.
  r.post('/bet', async (req, res, next) => {
    try {
      const { sessionCode, playerId, pin, at, choice } = req.body || {};
      if (typeof sessionCode !== 'string' || typeof playerId !== 'string' || !['win', 'lose'].includes(choice) || !Number.isFinite(Number(at))) return res.status(400).json({ error: 'Λάθος πρόβλεψη.' });
      const code = sessionCode.trim().toUpperCase();
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const { rows } = await client.query("SELECT * FROM records WHERE entity = 'GameSession' AND data->>'sessionCode' = $1 ORDER BY updated_date DESC LIMIT 1 FOR UPDATE", [code]);
        const state = rows[0]?.data?.state || {};
        const tr = state.mg?.cg?.trial;
        if (!rows[0] || !(state.players || []).some((p) => p?.id === playerId) || !pinOk(state, playerId, pin) ||
            !tr || tr.done || Number(tr.at) !== Number(at) || tr.pid === playerId) {
          await client.query('ROLLBACK');
          return res.status(409).json({ error: 'Η πρόβλεψη έκλεισε.' });
        }
        const prev = state.bets && Number(state.bets.at) === Number(at) ? state.bets.votes || {} : {};
        if (prev[playerId]) { await client.query('ROLLBACK'); return res.json({ ok: true, choice: prev[playerId] }); }
        const nextState = { ...state, bets: { at: Number(at), votes: { ...prev, [playerId]: choice } } };
        const upd = await client.query('UPDATE records SET data = data || $1::jsonb, updated_date = now() WHERE id = $2 RETURNING *', [JSON.stringify({ state: nextState }), rows[0].id]);
        await client.query('COMMIT');
        broadcast('GameSession', { type: 'update', id: upd.rows[0].id, data: toRecord(upd.rows[0]) });
        return res.json({ ok: true, choice });
      } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        throw error;
      } finally { client.release(); }
    } catch (err) { return next(err); }
  });

  // 19.0.0 · Ψηφοφορίες & κινήσεις κοινού από τα κινητά. Γράφονται ΜΟΝΟ από εδώ στο state.polls (το Tablet δεν τα αγγίζει),
  // ώστε καμία εγγραφή του Tablet να μην τα σβήνει. Το Tablet τα διαβάζει και εφαρμόζει το αποτέλεσμα στο παιχνίδι.
  //  banker   — «Deal / No Deal» του κοινού όσο ισχύει η προσφορά του Banker (όχι η ίδια η παίκτρια)
  //  duel     — στοίχημα «ποια θα κερδίσει» στον Τελικό (όχι οι 2 φιναλίστ)
  //  duelpick — η 1η φιναλίστ διαλέγει βαλίτσα A ή B
  //  gold     — Χρυσή Βαλίτσα: όποια πατήσει ΠΡΩΤΗ την κερδίζει
  //  stop     — η παίκτρια σταματά το ταμπλό ποινών
  // 20.0.0 · Ερωτηματολόγιο δώρου από το κινητό: νούμερο, στυλ, χρώματα, ύψος τακουνιού, «δεν θα φορούσα ποτέ».
  const SHOE_STYLE_IDS = ['fluffy', 'platform', 'thong', 'chain', 'patent', 'braided'];
  const GIFT_COLORS = ['μαύρο', 'nude', 'γκρι', 'γαλάζιο', 'χρυσό', 'ροζ', 'λευκό', 'κόκκινο'];
  r.post('/gift-prefs', async (req, res, next) => {
    try {
      const { sessionCode, playerId, pin, prefs } = req.body || {};
      if (typeof sessionCode !== 'string' || typeof playerId !== 'string' || !isObject(prefs)) return res.status(400).json({ error: 'Λάθος στοιχεία.' });
      const size = Number(prefs.size);
      const clean = {
        size: Number.isFinite(size) && size >= 34 && size <= 44 ? Math.round(size * 2) / 2 : null,
        styles: (Array.isArray(prefs.styles) ? prefs.styles : []).filter((x) => SHOE_STYLE_IDS.includes(x)).slice(0, 6),
        colors: (Array.isArray(prefs.colors) ? prefs.colors : []).filter((x) => GIFT_COLORS.includes(x)).slice(0, 8),
        heel: ['flat', 'low', 'high'].includes(prefs.heel) ? prefs.heel : null,
        never: String(prefs.never || '').replace(/[<>]/g, '').trim().slice(0, 80),
        at: Date.now(),
      };
      if (!clean.size) return res.status(400).json({ error: 'Διάλεξε νούμερο παπουτσιού.' });
      const code = sessionCode.trim().toUpperCase();
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const { rows } = await client.query("SELECT * FROM records WHERE entity = 'GameSession' AND data->>'sessionCode' = $1 ORDER BY updated_date DESC LIMIT 1 FOR UPDATE", [code]);
        const state = rows[0]?.data?.state || {};
        if (!rows[0] || !(state.players || []).some((p) => p?.id === playerId) || !pinOk(state, playerId, pin)) { await client.query('ROLLBACK'); return res.status(403).json({ error: 'Δεν επιτρέπεται.' }); }
        const nextState = { ...state, giftPrefs: { ...(isObject(state.giftPrefs) ? state.giftPrefs : {}), [playerId]: clean } };
        const upd = await client.query('UPDATE records SET data = data || $1::jsonb, updated_date = now() WHERE id = $2 RETURNING *', [JSON.stringify({ state: nextState }), rows[0].id]);
        await client.query('COMMIT');
        broadcast('GameSession', { type: 'update', id: upd.rows[0].id, data: toRecord(upd.rows[0]) });
        return res.json({ ok: true, prefs: clean });
      } catch (error) { await client.query('ROLLBACK').catch(() => {}); throw error; } finally { client.release(); }
    } catch (err) { return next(err); }
  });

  const pollLast = new Map();
  rateMaps.push(pollLast);
  r.post('/poll', async (req, res, next) => {
    try {
      const { sessionCode, playerId, pin, kind, at, choice } = req.body || {};
      if (typeof sessionCode !== 'string' || typeof playerId !== 'string' || !['banker', 'duel', 'duelpick', 'gold', 'stop', 'giftpick', 'look', 'whoq', 'kick', 'kicktgt', 'kickfree', 'tgint', 'ally', 'risk2', 'dg', 'bach', 'bachx'].includes(kind) || !Number.isFinite(Number(at))) {
        return res.status(400).json({ error: 'Λάθος στοιχεία.' });
      }
      const code = sessionCode.trim().toUpperCase();
      const k = `${code}:${playerId}:${kind}`;
      const now = Date.now();
      if (pollLast.get(k) && now - pollLast.get(k).at < 400) return res.status(429).json({ error: 'Πιο αργά 🙂' });
      pollLast.set(k, { at: now });
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const { rows } = await client.query("SELECT * FROM records WHERE entity = 'GameSession' AND data->>'sessionCode' = $1 ORDER BY updated_date DESC LIMIT 1 FOR UPDATE", [code]);
        const state = rows[0]?.data?.state || {};
        const cg = state.mg?.cg || {};
        const deny = async (msg = 'Έκλεισε.') => { await client.query('ROLLBACK'); return res.status(409).json({ error: msg }); };
        if (!rows[0] || !(state.players || []).some((p) => p?.id === playerId) || !pinOk(state, playerId, pin)) { await client.query('ROLLBACK'); return res.status(403).json({ error: 'Δεν επιτρέπεται.' }); }
        const polls = isObject(state.polls) ? state.polls : {};
        let entry = null;
        if (kind === 'banker') {
          const d = cg.dond;
          if (!d || d.status !== 'offer' || Number(d.offerAt) !== Number(at) || d.pid === playerId || !['deal', 'nodeal'].includes(choice)) return deny('Η προσφορά έκλεισε.');
          const prev = polls.banker && Number(polls.banker.at) === Number(at) ? polls.banker.votes || {} : {};
          if (prev[playerId]) { await client.query('ROLLBACK'); return res.json({ ok: true, choice: prev[playerId] }); }
          entry = { banker: { at: Number(at), votes: { ...prev, [playerId]: choice } } };
        } else if (kind === 'duel') {
          const du = cg.duel;
          if (!du || du.phase !== 'bet' || Number(du.at) !== Number(at) || (du.pids || []).includes(playerId) || !(du.pids || []).includes(choice)) return deny('Τα στοιχήματα έκλεισαν.');
          const prev = polls.duel && Number(polls.duel.at) === Number(at) ? polls.duel.votes || {} : {};
          if (prev[playerId]) { await client.query('ROLLBACK'); return res.json({ ok: true, choice: prev[playerId] }); }
          entry = { duel: { at: Number(at), votes: { ...prev, [playerId]: choice } } };
        } else if (kind === 'duelpick') {
          const du = cg.duel;
          if (!du || du.phase !== 'pick' || Number(du.at) !== Number(at) || du.pids?.[0] !== playerId || !['A', 'B'].includes(choice)) return deny('Η επιλογή έκλεισε.');
          if (polls.duelpick && Number(polls.duelpick.at) === Number(at)) { await client.query('ROLLBACK'); return res.json({ ok: true, choice: polls.duelpick.choice }); }
          entry = { duelpick: { at: Number(at), choice, t: now } };
        } else if (kind === 'gold') {
          const g = cg.gold;
          if (!g || g.result || Number(g.at) !== Number(at) || (g.until && now > Number(g.until) + 3000)) return deny('Η βαλίτσα έφυγε.');
          if (polls.gold && Number(polls.gold.at) === Number(at)) { await client.query('ROLLBACK'); return res.json({ ok: true, winner: polls.gold.winner, first: polls.gold.winner === playerId }); }
          entry = { gold: { at: Number(at), winner: playerId, t: now } };
        } else if (kind === 'stop') {
          const w = cg.wheel;
          if (!w || w.done || Number(w.at) !== Number(at) || w.pid !== playerId) return deny('Το ταμπλό σταμάτησε.');
          if (polls.stop && Number(polls.stop.at) === Number(at)) { await client.query('ROLLBACK'); return res.json({ ok: true }); }
          entry = { stop: { at: Number(at), t: now } };
        }
        else if (kind === 'giftpick') {
          // 20.0.0 · η νικήτρια διαλέγει 1 από τα 3 κλειστά κουτιά δώρου
          const gp = state.giftPick;
          if (!gp || gp.chosen != null || Number(gp.at) !== Number(at) || gp.pid !== playerId || !['0', '1', '2'].includes(String(choice))) return deny('Η επιλογή έκλεισε.');
          if (polls.giftpick && Number(polls.giftpick.at) === Number(at)) { await client.query('ROLLBACK'); return res.json({ ok: true }); }
          entry = { giftpick: { at: Number(at), choice: Number(choice), t: now } };
        } else if (kind === 'look') {
          // 20.0.0 · «Το look της βραδιάς»: ψήφος σε άλλη (όχι στον εαυτό της), μόνο σε όσες έχουν φωτογραφία
          const lv = state.lookVote;
          if (!lv || !lv.open || Number(lv.at) !== Number(at) || choice === playerId || !state.looks?.[choice]) return deny('Η ψηφοφορία έκλεισε.');
          const prev = polls.look && Number(polls.look.at) === Number(at) ? polls.look.votes || {} : {};
          entry = { look: { at: Number(at), votes: { ...prev, [playerId]: choice } } };
        } else if (kind === 'whoq') {
          // 20.0.0 · «Γυάλινο γοβάκι» / «Ποια από εμάς;»: μία απάντηση ανά παίκτρια, όχι τον εαυτό της
          const q = cg.whoq;
          if (!q || q.revealed || Number(q.at) !== Number(at) || (q.until && now > Number(q.until) + 1500) || choice === playerId || !(state.players || []).some((p) => p?.id === choice)) return deny('Η ερώτηση έκλεισε.');
          const prev = polls.whoq && Number(polls.whoq.at) === Number(at) ? polls.whoq.votes || {} : {};
          if (prev[playerId]) { await client.query('ROLLBACK'); return res.json({ ok: true, choice: prev[playerId].c }); }
          entry = { whoq: { at: Number(at), votes: { ...prev, [playerId]: { c: choice, t: now } } } };
        }
        else if (kind === 'kick') {
          // 21.0.0 · Ξεκίνημα: Σωστό/Λάθος μόνο από την παίκτρια που ρωτιέται, μία φορά
          const q = cg.kick?.q;
          if (!q || q.done || Number(q.at) !== Number(at) || q.pid !== playerId || !['T', 'F'].includes(choice) || (q.until && now > Number(q.until) + 1500)) return deny('Η ερώτηση έκλεισε.');
          if (polls.kick && Number(polls.kick.at) === Number(at)) { await client.query('ROLLBACK'); return res.json({ ok: true, choice: polls.kick.choice }); }
          entry = { kick: { at: Number(at), choice, t: now } };
        } else if (kind === 'kicktgt') {
          // 21.0.0 · Στάδιο 3, κάρτα #03: η νικήτρια του γύρου διαλέγει ποια δεμένη δέχεται το γαργάλημα
          const pk = cg.kick?.s3?.pick;
          if (!pk || pk.target || Number(pk.at) !== Number(at) || pk.pid !== playerId || !['chair', 'hog'].includes(choice)) return deny('Η επιλογή έκλεισε.');
          if (polls.kicktgt && Number(polls.kicktgt.at) === Number(at)) { await client.query('ROLLBACK'); return res.json({ ok: true }); }
          entry = { kicktgt: { at: Number(at), choice, t: now } };
        } else if (kind === 'kickfree') {
          // 21.0.0 · Στάδιο 3: η νικήτρια της τελικής μάχης διαλέγει ποια θα λύσει
          const s3 = cg.kick?.s3;
          if (!s3?.free || s3.freed || Number(s3.free.at) !== Number(at) || s3.finalWinner !== playerId || !['chair', 'hog'].includes(choice)) return deny('Η επιλογή έκλεισε.');
          if (polls.kickfree && Number(polls.kickfree.at) === Number(at)) { await client.query('ROLLBACK'); return res.json({ ok: true }); }
          entry = { kickfree: { at: Number(at), choice, t: now } };
        }
        else if (kind === 'tgint') {
          // 21.0.0 · Παιχνίδια 2.3 & Π3: κάρτα παρεμβολής από όσες δεν τρέχουν (μία ανά 10″ η καθεμία)
          const g = cg.cgame;
          if (!g || g.outcome || !['g23', 'r3'].includes(g.id) || Number(g.at) !== Number(at) || Object.values(g.roles || {}).includes(playerId) || !(g.id === 'g23' ? ['tickle', 'swap'] : ['tickle', 'dir']).includes(choice)) return deny('Η παρεμβολή έκλεισε.');
          const prev = polls.tgint && Number(polls.tgint.at) === Number(at) ? polls.tgint.list || [] : [];
          const last = [...prev].reverse().find((x) => x.pid === playerId);
          if (last && now - last.t < 10_000) return deny('Περίμενε λίγο για την επόμενη παρεμβολή.');
          entry = { tgint: { at: Number(at), list: [...prev, { pid: playerId, kind: choice, t: now }].slice(-40) } };
        }
        else if (kind === 'ally' || kind === 'risk2') {
          // 21.0.0 · Κάρτες: «Αντιστροφή Συμμαχιών» (μυστική νέα σύμμαχος) · «Διπλό Ρίσκο» (δήλωση συμμετοχής)
          const v = cg.vcard;
          const ok = v && !v.outcome && Number(v.at) === Number(at) && ((kind === 'ally' && v.id === 't3' && choice !== playerId && (state.players || []).some((p) => p?.id === choice)) || (kind === 'risk2' && v.id === 't4' && ['yes', 'no'].includes(choice)));
          if (!ok) return deny('Η κάρτα έκλεισε.');
          const prev = polls[kind] && Number(polls[kind].at) === Number(at) ? polls[kind].votes || {} : {};
          entry = { [kind]: { at: Number(at), votes: { ...prev, [playerId]: choice } } };
        }
        else if (kind === 'dg') {
          // 21.0.0 · Ψηφιακά: Ρουλέτα (ο στόχος: immune/go), Πάνελ Ληστείας (η αμυνόμενη: duel/give), Radar (w:/b: + παίκτρια)
          const d = cg.dgame;
          if (!d || d.done || Number(d.at) !== Number(at) || typeof choice !== 'string') return deny('Έκλεισε.');
          const prev = polls.dg && Number(polls.dg.at) === Number(at) ? polls.dg.votes || {} : {};
          let mine = null;
          if (d.kind === 'roulette' && d.target === playerId && ['immune', 'go'].includes(choice) && now >= Number(d.at) + 6000) mine = { c: choice };
          else if (d.kind === 'hpanel' && d.def === playerId && ['duel', 'give'].includes(choice)) mine = { c: choice };
          else if (d.kind === 'radar' && /^[wb]:/.test(choice)) {
            const pid = choice.slice(2);
            if (pid !== playerId && (state.players || []).some((p) => p?.id === pid)) mine = { ...(prev[playerId] || {}), [choice[0]]: pid };
          }
          if (!mine) return deny('Δεν επιτρέπεται.');
          if ((d.kind === 'roulette' || d.kind === 'hpanel') && prev[playerId]) { await client.query('ROLLBACK'); return res.json({ ok: true }); }
          entry = { dg: { at: Number(at), votes: { ...prev, [playerId]: mine } } };
        }
        else if (kind === 'bach') {
          // 24.0.0 · Bachelorette: ψήφος της τρέχουσας σκηνής («Ποια το είπε;» → παίκτρια · «Ο Γαμπρός ή ο Πρώην;» → yes/no), μία φορά
          const l = cg.bach?.live;
          const v = l?.vote;
          if (!l || l.outcome || !isObject(v) || !v.open || Number(v.at) !== Number(at)) return deny('Η ψηφοφορία έκλεισε.');
          if ((Array.isArray(v.exclude) ? v.exclude : []).includes(playerId)) return deny('Δεν ψηφίζεις σε αυτό.');
          const valid = v.kind === 'who' ? (choice !== playerId && (state.players || []).some((p) => p?.id === choice)) : v.kind === 'honest' ? ['yes', 'no'].includes(choice) : false;
          if (!valid) return deny('Δεν επιτρέπεται.');
          const prev = polls.bach && Number(polls.bach.at) === Number(at) ? polls.bach.votes || {} : {};
          if (prev[playerId]) { await client.query('ROLLBACK'); return res.json({ ok: true, choice: prev[playerId] }); }
          entry = { bach: { at: Number(at), votes: { ...prev, [playerId]: choice } } };
        } else if (kind === 'bachx') {
          // 24.0.0 · Bachelorette: ΠΑΣΟ · Βέτο (μόνο η νύφη, 1 φορά) · «Βρέθηκε» · Άλλοθι (μόνο η Κουμπάρα της βραδιάς) · «Ολοκληρώθηκε»
          const b = cg.bach;
          if (!isObject(b) || !['pass', 'veto', 'found', 'alibi', 'done'].includes(choice)) return deny('Δεν επιτρέπεται.');
          if (choice === 'veto' && (b.brideId !== playerId || b.vetoUsed)) return deny('Το Βέτο δεν είναι διαθέσιμο.');
          // ΠΑΣΟ και Βέτο μόνο για τη σκηνή που τρέχει ακόμα (όχι τη στιγμή που κλείνει)· το ΠΑΣΟ μόνο για τη δική της.
          const liveOpen = isObject(b.live) && !b.live.outcome && Number(b.live.at) === Number(at);
          if (choice === 'pass' && !(liveOpen && b.live.pid === playerId)) return deny('Η σκηνή έκλεισε — δεν χρεώθηκε ΠΑΣΟ.');
          if (choice === 'veto' && !liveOpen) return deny('Η σκηνή έκλεισε — το Βέτο κρατήθηκε.');
          if (choice === 'alibi' && b.kumparaNight !== playerId) return deny('Μόνο η Κουμπάρα της βραδιάς.');
          if (choice === 'found' && b.hunt?.phase !== 'search') return deny('Δεν τρέχει αναζήτηση.');
          if (choice === 'done' && !(isObject(b.live) && !b.live.outcome && b.live.pid === playerId)) return deny('Δεν είναι η σειρά σου.');
          const prevList = Array.isArray(polls.bachx?.list) ? polls.bachx.list : [];
          if (prevList.some((e) => e?.pid === playerId && e.kind === choice && Number(e.at) === Number(at))) { await client.query('ROLLBACK'); return res.json({ ok: true }); }
          const last = [...prevList].reverse().find((e) => e?.pid === playerId);
          if (last && now - last.t < 1500) return deny('Πιο αργά 🙂');
          entry = { bachx: { at: Number(at), list: [...prevList, { pid: playerId, kind: choice, at: Number(at), t: now }].slice(-60) } };
        }
        const nextState = { ...state, polls: { ...polls, ...entry } };
        const upd = await client.query('UPDATE records SET data = data || $1::jsonb, updated_date = now() WHERE id = $2 RETURNING *', [JSON.stringify({ state: nextState }), rows[0].id]);
        await client.query('COMMIT');
        broadcast('GameSession', { type: 'update', id: upd.rows[0].id, data: toRecord(upd.rows[0]) });
        return res.json({ ok: true, choice: choice || null, first: kind === 'gold' ? true : undefined });
      } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        throw error;
      } finally { client.release(); }
    } catch (err) { return next(err); }
  });

  // 19.0.0 · Παρουσιάστρια: η καλεσμένη που όρισε το Tablet (state.presenter.pid) στέλνει εντολές από το κινητό της.
  // Δεν αλλάζει τίποτα μόνη της: στέλνει SSE «presenter» και το Tablet (με τα δικαιώματα της διοργανώτριας) εκτελεί.
  const PRESENTER_ACTIONS = ['next', 'standby', 'spotlight', 'gold', 'cheer', 'camon', 'camoff'];
  const presLast = new Map();
  rateMaps.push(presLast);
  r.post('/presenter', async (req, res, next) => {
    try {
      const { sessionCode, playerId, pin, action } = req.body || {};
      const camId = /^[a-f0-9]{16}$/.test(String(req.body?.camId || '')) ? req.body.camId : null;
      if (typeof sessionCode !== 'string' || typeof playerId !== 'string' || !PRESENTER_ACTIONS.includes(action)) return res.status(400).json({ error: 'Λάθος εντολή.' });
      const code = sessionCode.trim().toUpperCase();
      const now = Date.now();
      const k = `${code}:${playerId}`;
      if (presLast.get(k) && now - presLast.get(k).at < 1200 && !['camon', 'camoff'].includes(action)) return res.status(429).json({ error: 'Μισό λεπτό 🙂' });
      presLast.set(k, { at: now });
      if (!(await presenterOk(code, playerId, pin))) return res.status(403).json({ error: 'Δεν είσαι η Παρουσιάστρια τώρα.' });
      const line = `event: presenter\ndata: ${JSON.stringify({ sessionCode: code, pid: playerId, action, camId, t: now })}\n\n`;
      const sent = new Set();
      let n = 0;
      for (const sub of streams.get('GameSession') || []) {
        if (sent.has(sub.res) || (sub.sessionCode && sub.sessionCode !== code)) continue;
        sent.add(sub.res);
        try { sub.res.write(line); n += 1; } catch { /* κλειστή σύνδεση */ }
      }
      return res.json({ ok: true, screens: n });
    } catch (err) { return next(err); }
  });

  r.post('/public-forms/:type', async (req, res, next) => {
    try {
      const type = String(req.params.type || '');
      if (!publicFormKinds.has(type)) return res.status(404).json({ error: 'Η φόρμα δεν βρέθηκε.' });
      const ip = req.ip || req.socket.remoteAddress || 'unknown';
      const now = Date.now();
      const bucket = publicFormBuckets.get(ip) || { at: now, count: 0 };
      if (now - bucket.at > 3600000) { bucket.at = now; bucket.count = 0; }
      if (bucket.count >= 12) return res.status(429).json({ error: 'Έγιναν πολλές υποβολές. Δοκίμασε αργότερα.' });
      bucket.count += 1; publicFormBuckets.set(ip, bucket);
      const body = req.body || {};
      const clean = (v, max = 1200) => typeof v === 'string' ? v.trim().slice(0, max) : '';
      const data = {
        type,
        ...(clean(body.sessionCode, 40) ? { sessionCode: clean(body.sessionCode, 40).toUpperCase() } : {}),
        name: clean(body.name, 100),
        contact: clean(body.contact, 160),
        email: clean(body.email, 160),
        eventType: clean(body.eventType, 100),
        eventDate: clean(body.eventDate, 40),
        guests: clean(body.guests, 30),
        message: clean(body.message, 3000),
        suggestion: clean(body.suggestion, 3000),
        photoUrl: typeof body.photoUrl === 'string' && /^\/media\/public-[A-Za-z0-9._-]+\.(?:jpg|jpeg|png|webp)$/i.test(body.photoUrl) ? body.photoUrl : '',
        status: 'new',
        submittedAt: new Date().toISOString(),
      };
      if (data.sessionCode) {
        const { rows: linkedSessions } = await query("SELECT id FROM records WHERE entity = 'GameSession' AND data->>'sessionCode' = $1 LIMIT 1", [data.sessionCode]);
        if (!linkedSessions[0]) return res.status(400).json({ error: 'Το Event της πρόσκλησης δεν βρέθηκε.' });
      }
      if (!data.name || (type === 'join-heist' && !data.contact) || (type === 'event-request' && !data.eventType) ||
          (type === 'feedback' && !data.message && !data.suggestion)) {
        return res.status(400).json({ error: 'Συμπλήρωσε τα υποχρεωτικά πεδία.' });
      }
      const { rows } = await query(
        "INSERT INTO records (id, entity, data, created_by) VALUES ($1, 'PublicFormSubmission', $2, NULL) RETURNING *",
        [crypto.randomUUID(), JSON.stringify(data)],
      );
      const rec = toRecord(rows[0]);
      broadcast('PublicFormSubmission', { type: 'create', id: rec.id, data: rec });
      notifyNewSubmission('PublicFormSubmission', rec);
      return res.json({ success: true, id: rec.id });
    } catch (error) { return next(error); }
  });

  // TV playback acknowledgements are restricted to the active cue and its current command.
  const playbackAckBuckets = new Map();
  rateMaps.push(publicFormBuckets, playbackAckBuckets);
  r.post('/production-cue/ack', async (req, res, next) => {
    try {
      const ip = req.ip || req.socket.remoteAddress || 'unknown';
      const now = Date.now();
      const bucket = playbackAckBuckets.get(ip) || { at: now, count: 0 };
      if (now - bucket.at > 60000) { bucket.at = now; bucket.count = 0; }
      if (bucket.count >= 120) return res.status(429).json({ error: 'Πολλές ενημερώσεις αναπαραγωγής.' });
      bucket.count += 1;
      playbackAckBuckets.set(ip, bucket);

      const sessionCode = String(req.body?.sessionCode || '').trim().toUpperCase();
      const cueId = String(req.body?.cueId || '');
      const commandId = String(req.body?.commandId || '');
      const status = String(req.body?.status || '');
      const allowed = new Set(['ready', 'playing', 'paused', 'ended', 'error', 'closed', 'stopped']);
      if (!sessionCode || !cueId || !commandId || !allowed.has(status)) {
        return res.status(400).json({ error: 'Μη έγκυρη επιβεβαίωση αναπαραγωγής.' });
      }
      const { rows: found } = await query(
        "SELECT * FROM records WHERE id = $1 AND entity = 'ProductionCue' LIMIT 1",
        [cueId],
      );
      if (!found[0]) return res.status(404).json({ error: 'Το cue δεν βρέθηκε.' });
      const current = toRecord(found[0]);
      if (String(current.sessionCode || '').toUpperCase() !== sessionCode ||
          current.commandId !== commandId || !current.active) {
        return res.status(409).json({ error: 'Η επιβεβαίωση αφορά παλαιότερη εντολή.' });
      }
      const previousStatus = current.playbackStatus || 'pending';
      if ((status === 'ready' && ['playing', 'paused', 'ended', 'error', 'closed', 'stopped'].includes(previousStatus)) ||
          (status === 'playing' && ['ended', 'error', 'closed', 'stopped'].includes(previousStatus)) ||
          (status === 'ended' && !['pending', 'ready', 'playing'].includes(previousStatus))) {
        return res.status(409).json({ error: 'Η επιβεβαίωση αναπαραγωγής είναι παλαιότερη από την τρέχουσα κατάσταση.' });
      }
      const patch = {
        playbackStatus: status,
        playbackStatusAt: new Date().toISOString(),
        playbackError: status === 'error' ? String(req.body?.error || 'Αποτυχία αναπαραγωγής').slice(0, 500) : '',
        ...(status === 'closed' ? { active: false } : {}),
      };
      if (status === 'ended') {
        const queue = Array.isArray(current.queue) ? current.queue : [];
        const nextIndex = Number(current.queueIndex ?? -1) + 1;
        const nextItem = queue[nextIndex];
        if (nextItem?.url && ['video', 'audio', 'image'].includes(nextItem.kind)) {
          Object.assign(patch, {
            active: true,
            label: nextItem.label || nextItem.name || 'Media',
            kind: nextItem.kind,
            source: nextItem.url,
            mediaItemId: nextItem.id || nextItem.url,
            queueIndex: nextIndex,
            playbackCommand: 'play',
            commandId: crypto.randomUUID(),
            commandAt: Date.now(),
            playbackStatus: 'pending',
            playbackError: '',
            activatedAt: new Date().toISOString(),
          });
        } else {
          patch.active = false;
        }
      }
      const { rows } = await query(
        "UPDATE records SET data = data || $1::jsonb, updated_date = now() WHERE id = $2 AND entity = 'ProductionCue' AND data->>'commandId' = $3 AND upper(data->>'sessionCode') = $4 AND data->>'active' = 'true' RETURNING *",
        [JSON.stringify(patch), cueId, commandId, sessionCode],
      );
      if (!rows[0]) return res.status(409).json({ error: 'Η εντολή άλλαξε πριν καταχωριστεί η επιβεβαίωση.' });
      const rec = toRecord(rows[0]);
      broadcast('ProductionCue', { type: 'update', id: rec.id, data: rec });
      return res.json({ success: true, cue: rec });
    } catch (error) { return next(error); }
  });

  r.param('entity', (req, res, next, name) => {
    if (!ENTITIES.includes(name)) return res.status(404).json({ error: `Unknown entity ${name}` });
    req.entity = name;
    next();
  });
  // Public forms are open to everyone; cap how many submissions one IP can send so bots can't flood the DB.
  // 13.4.1 · + Interest και Participation (δημόσιες δηλώσεις συμμετοχής): ίδιο όριο 60/ώρα ανά IP.
  const FORM_ENTITIES = new Set(['PlayerIntake', 'PajamaIntake', 'InvitationRSVP', 'VIPInvitationSubmission', 'Interest', 'Participation']);
  const formBuckets = new Map();
  rateMaps.push(formBuckets);
  const formLimit = (req, res, next) => {
    if (isAdmin(req) || !FORM_ENTITIES.has(req.entity)) return next();
    const now = Date.now();
    const key = `${req.entity}:${req.ip || req.socket.remoteAddress || 'unknown'}`;
    let b = formBuckets.get(key);
    if (!b || now - b.startedAt >= 3600_000) { b = { startedAt: now, count: 0 }; formBuckets.set(key, b); }
    const weight = Array.isArray(req.body) ? req.body.length : 1;
    if (Array.isArray(req.body) && weight > 10) return res.status(413).json({ error: 'Bulk submission is too large.' });
    if (b.count + weight > 60) return res.status(429).json({ error: 'Too many submissions. Try again later.' });
    b.count += weight;
    if (formBuckets.size > 5000) for (const [k, v] of formBuckets) if (now - v.startedAt >= 3600_000) formBuckets.delete(k);
    return next();
  };
  const guard = (op) => (req, res, next) => (needsAdmin(req.entity, op) ? requireAdmin(req, res, next) : next());

  // Σελίδα αναμνήσεων: μόνο με το ιδιωτικό link (token). Επιστρέφει ό,τι είναι ασφαλές να μοιραστεί.
  r.get('/memories/:token', async (req, res, next) => {
    try {
      const token = String(req.params.token || '');
      if (!/^[A-Za-z0-9_-]{16,60}$/.test(token)) return res.status(404).json({ error: 'Η σελίδα δεν βρέθηκε.' });
      const { rows } = await query("SELECT data, created_date FROM records WHERE entity = 'SessionArchive' AND data->>'shareToken' = $1 LIMIT 1", [token]);
      if (!rows[0]) return res.status(404).json({ error: 'Η σελίδα δεν βρέθηκε.' });
      const d = rows[0].data || {};
      return res.json({
        mode: d.mode || '', eventDate: d.eventDate || rows[0].created_date, winner: d.winner || '',
        playerNames: Array.isArray(d.playerNames) ? d.playerNames : [],
        highlights: Array.isArray(d.highlights) ? d.highlights.filter((h) => typeof h === 'string').slice(0, 12) : [],
        photos: d.photosConsent === true && Array.isArray(d.memoryPhotos) ? d.memoryPhotos.filter((u) => typeof u === 'string' && /^\/media\/[A-Za-z0-9._-]+$/.test(u)).slice(0, 30) : [],
        message: typeof d.memoryMessage === 'string' ? d.memoryMessage.slice(0, 600) : '',
      });
    } catch (error) { return next(error); }
  });

  r.get('/event-info/:sessionCode', async (req, res, next) => {
    try {
      const sessionCode = String(req.params.sessionCode || '').trim().toUpperCase();
      const { rows } = await query("SELECT data FROM records WHERE entity = 'GameSession' AND data->>'sessionCode' = $1 LIMIT 1", [sessionCode]);
      if (!rows[0]) return res.status(404).json({ error: 'Το Event δεν βρέθηκε.' });
      return res.json({ scheduledAt: rows[0].data?.event?.scheduledAt || '' });
    } catch (error) { return next(error); }
  });

  // Public RSVP count exposes only an aggregate, never attendee names or records.
  r.get('/pajama-rsvp/count', async (req, res, next) => {
    try {
      const sessionCode = String(req.query.sessionCode || '').trim().toUpperCase();
      const params = ['pajama'];
      let where = "entity = 'InvitationRSVP' AND data->>'event' = $1 AND data->>'confirmed' = 'true'";
      if (sessionCode) {
        params.push(sessionCode);
        where += " AND data->>'sessionCode' = $2";
      } else {
        where += " AND COALESCE(data->>'sessionCode', '') = ''";
      }
      const { rows } = await query(`SELECT count(*)::int AS count FROM records WHERE ${where}`, params);
      return res.json({ count: rows[0]?.count || 0 });
    } catch (error) { return next(error); }
  });


  // Private VIP invitations: the shared token is only returned to administrators.
  r.post('/vip-invitations', requireAdmin, async (req, res, next) => {
    try {
      const token = crypto.randomBytes(32).toString('base64url');
      const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
      const dotEventId = String(req.body?.dotEventId || '').trim();
      if (!dotEventId) return res.status(400).json({ error: 'Επίλεξε πρώτα ένα Event.' });
      const { rows: eventRows } = await query("SELECT * FROM records WHERE entity = 'DotEvent' AND id = $1 LIMIT 1", [dotEventId]);
      if (!eventRows[0]) return res.status(400).json({ error: 'Το επιλεγμένο Event δεν βρέθηκε.' });
      const linkedEvent = toRecord(eventRows[0]);
      if (['closing', 'completed'].includes(linkedEvent.status)) return res.status(409).json({ error: 'Το Event έχει κλείσει και δεν δέχεται νέες προσκλήσεις.' });
      const data = {
        gameMode: '',
        dotEventId: linkedEvent.id,
        roomCode: linkedEvent.room_code,
        eventTitle: linkedEvent.title,
        eventType: linkedEvent.type,
        title: 'VIP INVITATION',
        gameTitle: 'DEAL OF TEMPATIONS',
        intro: 'Έχεις λάβει μια προσωπική πρόσκληση σε μια ξεχωριστή εμπειρία. Επιβεβαίωσε τη συμμετοχή σου και συμπλήρωσε το προσωπικό σου προφίλ.',
        token,
        tokenHash,
        active: true,
      };
      const { rows } = await query(
        "INSERT INTO records (id, entity, data, created_by) VALUES ($1, 'VIPInvitation', $2, $3) RETURNING *",
        [crypto.randomUUID(), JSON.stringify(data), req.user?.email || null],
      );
      return res.json({ ...toRecord(rows[0]), token });
    } catch (error) { return next(error); }
  });

  r.delete('/vip-invitations/:id', requireAdmin, async (req, res, next) => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const { rows: invitationRows } = await client.query(
        "SELECT id FROM records WHERE id = $1 AND entity = 'VIPInvitation' FOR UPDATE",
        [req.params.id],
      );
      if (!invitationRows[0]) {
        await client.query('ROLLBACK');
        return res.status(404).json({ error: 'Η VIP πρόσκληση δεν βρέθηκε.' });
      }
      const { rows: submissions } = await client.query(
        "SELECT id, data FROM records WHERE entity = 'VIPInvitationSubmission' AND data->>'invitationId' = $1",
        [req.params.id],
      );
      const submissionIds = submissions.map(({ data }) => data?.submissionId).filter(Boolean);
      const { rows: players } = await client.query(
        "DELETE FROM records WHERE entity = 'PlayerIntake' AND (data->>'vipInvitationId' = $1 OR data->>'vipSubmissionId' = ANY($2::text[])) RETURNING id",
        [req.params.id, submissionIds],
      );
      await client.query("DELETE FROM records WHERE entity = 'VIPInvitationSubmission' AND data->>'invitationId' = $1", [req.params.id]);
      await client.query("DELETE FROM records WHERE id = $1 AND entity = 'VIPInvitation'", [req.params.id]);
      await client.query('COMMIT');
      players.forEach(({ id }) => broadcast('PlayerIntake', { type: 'delete', id, data: { id } }));
      submissions.forEach(({ id }) => broadcast('VIPInvitationSubmission', { type: 'delete', id, data: { id } }));
      broadcast('VIPInvitation', { type: 'delete', id: req.params.id, data: { id: req.params.id } });
      return res.json({ success: true, deletedSubmissions: submissions.length, deletedPlayers: players.length });
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      return next(error);
    } finally { client.release(); }
  });

  r.delete('/vip-submissions/:id', requireAdmin, async (req, res, next) => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const { rows: submissions } = await client.query(
        "SELECT id, data FROM records WHERE id = $1 AND entity = 'VIPInvitationSubmission' FOR UPDATE",
        [req.params.id],
      );
      if (!submissions[0]) {
        await client.query('ROLLBACK');
        return res.status(404).json({ error: 'Η απάντηση δεν βρέθηκε.' });
      }
      const { rows: players } = await client.query(
        "DELETE FROM records WHERE entity = 'PlayerIntake' AND data->>'vipSubmissionId' = $1 RETURNING id",
        [submissions[0].data?.submissionId || ''],
      );
      await client.query("DELETE FROM records WHERE id = $1 AND entity = 'VIPInvitationSubmission'", [req.params.id]);
      await client.query('COMMIT');
      players.forEach(({ id }) => broadcast('PlayerIntake', { type: 'delete', id, data: { id } }));
      broadcast('VIPInvitationSubmission', { type: 'delete', id: req.params.id, data: { id: req.params.id } });
      return res.json({ success: true, deletedPlayers: players.length });
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      return next(error);
    } finally { client.release(); }
  });

  // VIP Access: κωδικός από VIP_ACCESS_CODE (Railway) ή κρυπτογραφημένος από Admin → Ρυθμίσεις.
  const vipHash = (value) => crypto.createHash('sha256').update(String(value || '')).digest('hex');
  const vipFails = new Map();
  rateMaps.push(vipFails);
  const vipLocked = (ip) => { const b = vipFails.get(ip); return !!b && Date.now() - b.startedAt < 15 * 60_000 && b.count >= 8; };
  const vipFail = (ip) => {
    const now = Date.now(); let b = vipFails.get(ip);
    if (!b || now - b.startedAt >= 15 * 60_000) { b = { startedAt: now, count: 0 }; vipFails.set(ip, b); }
    b.count += 1;
  };
  const expectedVipHash = async () => {
    if (process.env.VIP_ACCESS_CODE) return vipHash(process.env.VIP_ACCESS_CODE);
    const { rows } = await query("SELECT value FROM server_secrets WHERE key = 'vip_access_code_hash' LIMIT 1");
    return String(rows[0]?.value || '');
  };
  r.get('/vip-access/code', requireAdmin, async (_req, res, next) => {
    try { return res.json({ configured: !!(await expectedVipHash()), fromEnvironment: !!process.env.VIP_ACCESS_CODE }); } catch (error) { return next(error); }
  });
  r.post('/vip-access/code', requireAdmin, async (req, res, next) => {
    try {
      const code = String(req.body?.code || '').trim();
      if (code.length < 4) return res.status(400).json({ error: 'Ο κωδικός πρέπει να έχει τουλάχιστον 4 χαρακτήρες.' });
      await query("INSERT INTO server_secrets (key, value) VALUES ('vip_access_code_hash', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value", [vipHash(code)]);
      await query("UPDATE records SET data = data || '{\"active\":false}'::jsonb WHERE entity = 'VIPAccessSession'");
      return res.json({ success: true });
    } catch (error) { return next(error); }
  });
  // Gift Unlock (/gift-unlock): ο κωδικός και το δώρο ορίζονται στο Admin → Σύνδεσμοι & QR.
  // Αποθηκεύονται στη ρύθμιση admin_gift_vault (μόνο για Admin) και ελέγχονται ΜΟΝΟ εδώ, στον server.
  // 13.4.1 · Χωρίς προεπιλεγμένο κωδικό: αν η διοργανώτρια δεν όρισε δικό της, κανένας κωδικός δεν ανοίγει το δώρο.
  const GIFT_DEFAULTS = {
    code: '',
    title: 'Η δοκιμασία πέρασε!',
    vow: 'Αφού αντέξατε όλη τη βραδιά, το δώρο αυτό είναι επίσημα δικό σας.',
    passTitle: 'Πιστοποιημένη Survivor της βραδιάς',
    giftName: 'Σπα σε ξενοδοχείο',
    giftText: 'Μία συνεδρία σπα σε ξενοδοχείο για όλη την παρέα — κερασμένη από τη διοργανώτρια.',
  };
  const giftSettings = async () => {
    const { rows } = await query("SELECT data FROM records WHERE entity = 'AppSetting' AND data->>'key' = 'admin_gift_vault' ORDER BY updated_date DESC LIMIT 1");
    const value = rows[0]?.data?.value;
    return { ...GIFT_DEFAULTS, ...(value && typeof value === 'object' ? value : {}) };
  };
  const giftFails = new Map();
  rateMaps.push(giftFails);
  r.post('/gift-unlock', async (req, res, next) => {
    try {
      const ip = req.ip || req.socket.remoteAddress || 'unknown';
      const b = giftFails.get(ip);
      if (b && Date.now() - b.startedAt < 15 * 60_000 && b.count >= 10) return res.status(429).json({ error: 'Πολλές λάθος προσπάθειες. Δοκίμασε ξανά σε 15 λεπτά.' });
      const gift = await giftSettings();
      const given = String(req.body?.code || '').trim().toLocaleUpperCase('el-GR');
      const expected = String(gift.code || '').trim().toLocaleUpperCase('el-GR');
      const a = crypto.createHash('sha256').update(given).digest();
      const e = crypto.createHash('sha256').update(expected).digest();
      if (!expected || !crypto.timingSafeEqual(a, e)) {
        const now = Date.now(); let f = giftFails.get(ip);
        if (!f || now - f.startedAt >= 15 * 60_000) { f = { startedAt: now, count: 0 }; giftFails.set(ip, f); }
        f.count += 1;
        return res.status(401).json({ error: 'Λάθος κωδικός. Τον κωδικό τον δίνει η διοργανώτρια όταν περάσει η δοκιμασία.' });
      }
      const { code: _code, ...publicGift } = gift;
      return res.json(publicGift);
    } catch (error) { return next(error); }
  });
  const requireVipSession = async (req, res, next) => {
    try {
      const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
      if (!token || token.length < 32) return res.status(401).json({ error: 'Απαιτείται VIP πρόσβαση.' });
      const { rows } = await query("SELECT id, data FROM records WHERE entity = 'VIPAccessSession' AND data->>'tokenHash' = $1 AND data->>'active' = 'true' LIMIT 1", [vipHash(token)]);
      const session = rows[0];
      if (!session || Date.parse(session.data.expiresAt || 0) <= Date.now()) return res.status(401).json({ error: 'Η VIP πρόσβαση έληξε. Ξεκλείδωσε ξανά.' });
      req.vipSession = { id: session.id, data: session.data };
      return next();
    } catch (error) { return next(error); }
  };
  r.post('/vip-access/unlock', async (req, res, next) => {
    try {
      const ip = req.ip || req.socket.remoteAddress || 'unknown';
      if (vipLocked(ip)) return res.status(429).json({ error: 'Πολλές αποτυχημένες προσπάθειες. Δοκίμασε ξανά σε 15 λεπτά.' });
      const expected = await expectedVipHash();
      if (!expected) return res.status(503).json({ error: 'Δεν έχει οριστεί κωδικός VIP. Όρισέ τον στο Admin → Ρυθμίσεις.' });
      const a = Buffer.from(vipHash(String(req.body?.code || '').trim()));
      const b = Buffer.from(expected);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) { vipFail(ip); return res.status(401).json({ error: 'Ο κωδικός VIP δεν είναι σωστός.' }); }
      const token = crypto.randomBytes(32).toString('base64url');
      const expiresAt = new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString();
      await query("INSERT INTO records (id, entity, data) VALUES ($1, 'VIPAccessSession', $2)", [crypto.randomUUID(), JSON.stringify({ tokenHash: vipHash(token), active: true, expiresAt, createdAt: new Date().toISOString() })]);
      return res.json({ token, expiresAt });
    } catch (error) { return next(error); }
  });
  r.get('/vip-access/vault', requireVipSession, async (_req, res, next) => {
    try {
      const { rows } = await query("SELECT data FROM records WHERE entity = 'VIPInvitationSubmission' AND data->>'approved' = 'true' ORDER BY updated_date DESC LIMIT 200");
      const profiles = rows.map(({ data }) => ({
        displayName: data.displayName || data.name || '',
        intensity: Number(data.answers?.intensity || data.intensity) || 3,
        preferences: Object.entries(data.answers?.activityPreferences || {}).filter(([, value]) => value === 'yes').map(([key]) => key),
        boundaries: Array.isArray(data.answers?.safetyBoundaries) ? data.answers.safetyBoundaries : [],
      })).filter((profile) => profile.displayName);
      return res.json({ profiles });
    } catch (error) { return next(error); }
  });

  r.get('/vip-invitations/:token', async (req, res, next) => {
    try {
      const token = String(req.params.token || '');
      if (!/^[A-Za-z0-9_-]{40,60}$/.test(token)) return res.status(404).json({ error: 'Η πρόσκληση δεν βρέθηκε ή δεν είναι πλέον ενεργή.' });
      const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
      const { rows } = await query(
        "SELECT id, data FROM records WHERE entity = 'VIPInvitation' AND data->>'tokenHash' = $1 AND data->>'active' = 'true' LIMIT 1",
        [tokenHash],
      );
      if (!rows[0]) return res.status(404).json({ error: 'Η πρόσκληση δεν βρέθηκε ή δεν είναι πλέον ενεργή.' });
      const { rows: settings } = await query(
        "SELECT data FROM records WHERE entity = 'AppSetting' AND data->>'key' = 'admin_form_questions' LIMIT 1"
      );
      const questions = settings[0]?.data?.value?.forms?.invitation || [];
      return res.json({
        id: rows[0].id,
        title: rows[0].data.title || 'VIP INVITATION',
        gameTitle: rows[0].data.gameTitle || 'DEAL OF TEMPATIONS',
        gameMode: rows[0].data.gameMode || '',
        dotEventId: rows[0].data.dotEventId || '',
        roomCode: rows[0].data.roomCode || '',
        eventTitle: rows[0].data.eventTitle || '',
        eventType: rows[0].data.eventType || '',
        intro: rows[0].data.intro || '',
        questions: Array.isArray(questions) ? questions : [],
      });
    } catch (error) { return next(error); }
  });

  r.post('/vip-invitations/:token/submit', async (req, res, next) => {
    const token = String(req.params.token || '');
    if (!/^[A-Za-z0-9_-]{40,60}$/.test(token)) return res.status(404).json({ error: 'Η πρόσκληση δεν βρέθηκε ή δεν είναι πλέον ενεργή.' });
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const { rows: invitations } = await query(
      "SELECT id, data FROM records WHERE entity = 'VIPInvitation' AND data->>'tokenHash' = $1 AND data->>'active' = 'true' LIMIT 1",
      [tokenHash],
    );
    if (!invitations[0]) return res.status(404).json({ error: 'Η πρόσκληση δεν βρέθηκε ή δεν είναι πλέον ενεργή.' });
    req.entity = 'VIPInvitationSubmission';
    return formLimit(req, res, async () => {
      const body = req.body || {};
      const submissionId = typeof body.submissionId === 'string' ? body.submissionId.trim() : '';
      if (body.adultConfirmed !== true || body.consentConfirmed !== true || !/^[A-Za-z0-9_-]{16,100}$/.test(submissionId) ||
          typeof body.name !== 'string' || !body.name.trim() || body.name.trim().length > 80 ||
          typeof body.avatar !== 'string' || body.avatar.length > 32 ||
          !isObject(body.answers || {})) {
        return res.status(400).json({ error: 'Συμπλήρωσε σωστά τα στοιχεία της πρόσκλησης.' });
      }
      const answers = body.answers || {};
      const { rows: settings } = await query(
        "SELECT data FROM records WHERE entity = 'AppSetting' AND data->>'key' = 'admin_form_questions' LIMIT 1"
      );
      const configuredQuestions = Array.isArray(settings[0]?.data?.value?.forms?.invitation)
        ? settings[0].data.value.forms.invitation
        : [];
      const customAnswers = body.customAnswers === undefined ? {} : body.customAnswers;
      const customQuestionIds = new Set(configuredQuestions.map((question) => String(question.id || '')).filter(Boolean));
      const customAnswersValid = isObject(customAnswers) &&
        Object.entries(customAnswers).every(([id, value]) => customQuestionIds.has(id) && typeof value === 'string' && value.length <= 2000) &&
        configuredQuestions.every((question) => {
          const value = customAnswers[question.id] || '';
          if (question.required && !String(value).trim()) return false;
          if (value && question.type === 'select' && !(question.options || []).includes(value)) return false;
          return true;
        });
      if (!customAnswersValid) {
        return res.status(400).json({ error: 'Έλεγξε τις πρόσθετες ερωτήσεις της VIP φόρμας και δοκίμασε ξανά.' });
      }
      const allowedKeys = new Set([
        'displayName', 'personality', 'competitiveness', 'activityPreferences',
        'unexpectedChallenge', 'activeParticipation', 'boundaries', 'safetyBoundaries',
        'safeWord', 'intensity', 'surpriseWish', 'shoeSize', 'plannedOutfit', 'shoesToWear',
        'nailColor', 'slipperType', 'pajamaType', 'stayAtVilla', 'favoriteDrink',
      ]);
      const scalarValues = Object.entries(answers).filter(([key]) => !['activityPreferences', 'safetyBoundaries'].includes(key)).map(([, value]) => value);
      const allowedPreferences = ['questions', 'missions', 'surprises', 'roleplay', 'puzzles'];
      const allowedBoundaries = ['touch', 'restraints', 'blindfolds', 'alcohol', 'personal-disclosure'];
      if (Object.keys(answers).some((key) => !allowedKeys.has(key)) ||
          scalarValues.some((value) => typeof value !== 'string' || value.length > 2000) ||
          !['bold', 'reserved', ''].includes(answers.personality || '') ||
          !['yes', 'no', ''].includes(answers.unexpectedChallenge || '') ||
          !['yes', 'no', ''].includes(answers.activeParticipation || '') ||
          !['yes', 'no', ''].includes(answers.stayAtVilla || '') ||
          !Array.isArray(answers.safetyBoundaries) || answers.safetyBoundaries.length > allowedBoundaries.length ||
          answers.safetyBoundaries.some((key) => !allowedBoundaries.includes(key)) ||
          typeof answers.safeWord !== 'string' || answers.safeWord.trim().length < 2 || answers.safeWord.trim().length > 40 ||
          !['competitiveness', 'intensity'].every((key) => /^[1-5]$/.test(String(answers[key] || ''))) ||
          !isObject(answers.activityPreferences) ||
          Object.keys(answers.activityPreferences).some((key) => !allowedPreferences.includes(key)) ||
          !allowedPreferences.every((key) => ['yes', 'no'].includes(answers.activityPreferences[key] || 'no'))) {
        return res.status(400).json({ error: 'Έλεγξε τις απαντήσεις της VIP φόρμας και δοκίμασε ξανά.' });
      }
      const allowedGameModes = ['classic', 'marathon', 'arrest_heist', 'pajama', 'pedi_glam', 'pedi_extended', 'lockdown', 'marathon_4h', 'villa_takeover', 'deal_movie'];
      const gameMode = String(body.gameMode || invitations[0].data.gameMode || '');
      if (!allowedGameModes.includes(gameMode)) return res.status(400).json({ error: 'Επίλεξε ένα έγκυρο Mode παιχνιδιού.' });
      const answerLabels = {
        'Πώς θέλεις να σε αποκαλούν στο παιχνίδι;': answers.displayName || '',
        'Προσωπικότητα': answers.personality === 'bold' ? 'Τολμηρός/ή' : answers.personality === 'reserved' ? 'Συγκρατημένος/η' : '',
        'Ανταγωνιστικότητα': answers.competitiveness || '',
        'Ένταση δοκιμασιών': answers.intensity || '',
        'Προσωπική λέξη STOP / Safe Word': answers.safeWord || '',
        'Προτιμήσεις δραστηριοτήτων': Object.entries(answers.activityPreferences || {}).filter(([, value]) => value === 'yes').map(([key]) => ({ questions: 'Ερωτήσεις', missions: 'Αποστολές', surprises: 'Εκπλήξεις', roleplay: 'Role-play', puzzles: 'Γρίφοι' }[key])).join(', '),
        'Όρια / Δεν επιθυμώ': (answers.safetyBoundaries || []).map((key) => ({ touch: 'Σωματική επαφή', restraints: 'Δεσίματα / περιορισμοί', blindfolds: 'Κάλυψη ματιών', alcohol: 'Αλκοόλ', 'personal-disclosure': 'Προσωπικές αποκαλύψεις' }[key])).join(', '),
        'Απρόβλεπτη πρόκληση': answers.unexpectedChallenge === 'yes' ? 'ΝΑΙ' : answers.unexpectedChallenge === 'no' ? 'ΟΧΙ' : '',
        'Ενεργή συμμετοχή': answers.activeParticipation === 'yes' ? 'ΝΑΙ' : answers.activeParticipation === 'no' ? 'ΟΧΙ' : '',
        'Τι δεν επιθυμείς να περιλαμβάνει το παιχνίδι': answers.boundaries || '',
        'Επιθυμητή έκπληξη': answers.surpriseWish || '',
        'Νούμερο παπουτσιού': answers.shoeSize || '',
        'Τι σκέφτεσαι να φορέσεις': answers.plannedOutfit || '',
        'Τι παπούτσια θα φορέσεις': answers.shoesToWear || '',
        'Χρώμα νυχιών': answers.nailColor || '',
        'Τύπος παντόφλας / σαγιονάρας': answers.slipperType || '',
        'Τύπος πιτζάμας': answers.pajamaType || '',
        'Διαμονή στο σπίτι / Villa': answers.stayAtVilla === 'yes' ? 'ΝΑΙ' : answers.stayAtVilla === 'no' ? 'ΟΧΙ' : '',
        'Αγαπημένο ποτό': answers.favoriteDrink || '',
      };
      configuredQuestions.forEach((question) => {
        const value = customAnswers[question.id];
        if (value !== undefined && String(value).trim()) answerLabels[question.label] = value;
      });
      const customAnswerLabels = Object.fromEntries(configuredQuestions.map((question) => [question.id, question.label]));
      const data = {
        invitationId: invitations[0].id,
        consentConfirmed: true,
        dotEventId: invitations[0].data.dotEventId || '',
        roomCode: invitations[0].data.roomCode || '',
        eventTitle: invitations[0].data.eventTitle || '',
        eventType: invitations[0].data.eventType || '',
        submissionId,
        gameMode,
        name: body.name.trim(),
        displayName: String(answers.displayName || '').trim(),
        avatar: body.avatar,
        answers,
        customAnswers,
        answerLabels,
        adultConfirmed: true,
        confirmed: true,
        approved: false,
        approvalStatus: 'pending',
        approvedDate: null,
        customAnswerLabels,
        submittedAt: new Date().toISOString(),
      };
      const client = await pool.connect();
      let inserted;
      let playerIntakeRecord = null;
      try {
        await client.query('BEGIN');
        inserted = await client.query(
          "INSERT INTO records (id, entity, data, created_by) VALUES ($1, 'VIPInvitationSubmission', $2, NULL) ON CONFLICT ((data->>'submissionId')) WHERE entity = 'VIPInvitationSubmission' AND data ? 'submissionId' DO NOTHING RETURNING *",
          [crypto.randomUUID(), JSON.stringify(data)],
        );
        if (inserted.rows.length) {
          // The VIP submission stays pending until an administrator approves it.
          // PlayerIntake is created by the shared approval endpoint.
        }
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        client.release();
        return next(error);
      }
      client.release();
      if (playerIntakeRecord) broadcast('PlayerIntake', { type: 'create', id: playerIntakeRecord.id, data: playerIntakeRecord });
      let record = inserted.rows[0] ? toRecord(inserted.rows[0]) : null;
      if (!record) {
        const existing = await query(
          "SELECT * FROM records WHERE entity = 'VIPInvitationSubmission' AND data->>'submissionId' = $1 LIMIT 1",
          [submissionId],
        );
        record = existing.rows[0] ? toRecord(existing.rows[0]) : null;
      }
      if (!record) return res.status(500).json({ error: 'Δεν ήταν δυνατή η αποθήκευση της συμμετοχής.' });
      if (inserted.rows[0]) {
        broadcast('VIPInvitationSubmission', { type: 'create', id: record.id, data: record });
        notifyNewSubmission('VIPInvitationSubmission', record);
      }
      return res.json({ success: true, alreadySubmitted: !inserted.rows.length });
    });
  });

  // Store the invitation intake and RSVP together. A stable submissionId makes retries safe.
  r.post('/invitation-intake', async (req, res, next) => {
    req.entity = 'PlayerIntake';
    return formLimit(req, res, async () => {
      const body = req.body || {};
      const submissionId = typeof body.submissionId === 'string' ? body.submissionId.trim() : '';
      if (!/^[A-Za-z0-9-]{16,100}$/.test(submissionId) || typeof body.name !== 'string' || !body.name.trim() ||
          body.adultConfirmed !== true || body.safeWordConfirmed !== true) {
        return res.status(400).json({ error: 'Επιβεβαίωσε ότι είσαι 18+ και ότι γνωρίζεις τη λέξη STOP.' });
      }
      const sessionCode = String(body.sessionCode || '').trim().toUpperCase();
      if (sessionCode) {
        const { rows: sessions } = await query("SELECT id FROM records WHERE entity = 'GameSession' AND data->>'sessionCode' = $1 LIMIT 1", [sessionCode]);
        if (!sessions[0]) return res.status(400).json({ error: 'Το Event της πρόσκλησης δεν βρέθηκε.' });
      }
      const { rows: settings } = await query("SELECT data FROM records WHERE entity = 'AppSetting' AND data->>'key' = 'admin_form_questions' LIMIT 1");
      const questions = Array.isArray(settings[0]?.data?.value?.forms?.invitation) ? settings[0].data.value.forms.invitation : [];
      const customAnswers = body.customAnswers || {};
      const ids = new Set(questions.map((question) => String(question.id || '')).filter(Boolean));
      const customValid = isObject(customAnswers) &&
        Object.entries(customAnswers).every(([id, value]) => ids.has(id) && typeof value === 'string' && value.length <= 2000) &&
        questions.every((question) => {
          const value = customAnswers[question.id] || '';
          return (!question.required || String(value).trim().length > 0) &&
            (!value || question.type !== 'select' || (question.options || []).includes(value));
        });
      if (!customValid) return res.status(400).json({ error: 'Έλεγξε τις υποχρεωτικές πρόσθετες ερωτήσεις.' });
      const client = await pool.connect();
      let playerRecord;
      let rsvpRecord;
      let playerCreated = false;
      let rsvpCreated = false;
      try {
        await client.query('BEGIN');
        let inserted = await client.query(
          "INSERT INTO records (id, entity, data, created_by) VALUES ($1, 'PlayerIntake', $2, NULL) ON CONFLICT ((data->>'submissionId')) WHERE entity = 'PlayerIntake' AND data ? 'submissionId' DO NOTHING RETURNING *",
          [crypto.randomUUID(), JSON.stringify(stripBuiltins({
            ...body,
            submissionId,
            formType: 'invitation',
            approved: false,
            approvalStatus: 'pending',
            approvedDate: null,
          }))],
        );
        playerCreated = inserted.rows.length > 0;
        if (playerCreated) playerRecord = toRecord(inserted.rows[0]);
        else {
          const existing = await client.query(
            "SELECT * FROM records WHERE entity = 'PlayerIntake' AND data->>'submissionId' = $1 LIMIT 1",
            [submissionId],
          );
          playerRecord = existing.rows[0] ? toRecord(existing.rows[0]) : null;
        }
        inserted = await client.query(
          "INSERT INTO records (id, entity, data, created_by) VALUES ($1, 'InvitationRSVP', $2, NULL) ON CONFLICT ((data->>'submissionId')) WHERE entity = 'InvitationRSVP' AND data ? 'submissionId' DO NOTHING RETURNING *",
          [crypto.randomUUID(), JSON.stringify({ name: body.name.trim(), confirmed: false, submissionId, ...(sessionCode ? { sessionCode } : {}) })],
        );
        rsvpCreated = inserted.rows.length > 0;
        if (rsvpCreated) rsvpRecord = toRecord(inserted.rows[0]);
        else {
          const existing = await client.query(
            "SELECT * FROM records WHERE entity = 'InvitationRSVP' AND data->>'submissionId' = $1 LIMIT 1",
            [submissionId],
          );
          rsvpRecord = existing.rows[0] ? toRecord(existing.rows[0]) : null;
        }
        if (!playerRecord || !rsvpRecord) throw new Error('Invitation submission could not be completed.');
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        client.release();
        return next(error);
      }
      client.release();
      if (playerCreated) {
        broadcast('PlayerIntake', { type: 'create', id: playerRecord.id, data: playerRecord });
        notifyNewSubmission('PlayerIntake', playerRecord);
      }
      if (rsvpCreated) broadcast('InvitationRSVP', { type: 'create', id: rsvpRecord.id, data: rsvpRecord });
      return res.json({ playerIntake: playerRecord, invitationRSVP: rsvpRecord, alreadySubmitted: !playerCreated && !rsvpCreated });
    });
  });

  // Delete a game-created Event as one transaction, including its linked invitations and guest submissions.
  r.delete('/game-events/:sessionCode', requireAdmin, async (req, res, next) => {
    const client = await pool.connect();
    const sessionCode = String(req.params.sessionCode || '').trim().toUpperCase();
    try {
      await client.query('BEGIN');
      const { rows: sessions } = await client.query(
        "SELECT * FROM records WHERE entity = 'GameSession' AND data->>'sessionCode' = $1 FOR UPDATE",
        [sessionCode],
      );
      if (!sessions[0]) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'Το Event δεν βρέθηκε.' }); }
      const session = toRecord(sessions[0]);
      const { rows: invitations } = await client.query(
        "SELECT id FROM records WHERE entity = 'VIPInvitation' AND data->>'sessionCode' = $1",
        [sessionCode],
      );
      const invitationIds = invitations.map((row) => row.id);
      const { rows: vipSubmissions } = await client.query(
        "SELECT id, data FROM records WHERE entity = 'VIPInvitationSubmission' AND (data->>'sessionCode' = $1 OR data->>'invitationId' = ANY($2::text[]))",
        [sessionCode, invitationIds],
      );
      const submissionIds = vipSubmissions.map((row) => row.data?.submissionId).filter(Boolean);
      const { rows: playerRows } = await client.query(
        "DELETE FROM records WHERE entity = 'PlayerIntake' AND (data->>'sessionCode' = $1 OR data->>'vipInvitationId' = ANY($2::text[]) OR data->>'vipSubmissionId' = ANY($3::text[])) RETURNING id",
        [sessionCode, invitationIds, submissionIds],
      );
      const { rows: rsvpRows } = await client.query(
        "DELETE FROM records WHERE entity = 'InvitationRSVP' AND data->>'sessionCode' = $1 RETURNING id",
        [sessionCode],
      );
      const { rows: publicRows } = await client.query(
        "DELETE FROM records WHERE entity = 'PublicFormSubmission' AND data->>'sessionCode' = $1 RETURNING id",
        [sessionCode],
      );
      const { rows: pajamaRows } = await client.query(
        "DELETE FROM records WHERE entity = 'PajamaIntake' AND data->>'sessionCode' = $1 RETURNING id",
        [sessionCode],
      );
      const { rows: deletedVipRows } = await client.query(
        "DELETE FROM records WHERE entity = 'VIPInvitationSubmission' AND (data->>'sessionCode' = $1 OR data->>'invitationId' = ANY($2::text[])) RETURNING id",
        [sessionCode, invitationIds],
      );
      const { rows: deletedInvitationRows } = await client.query(
        "DELETE FROM records WHERE entity = 'VIPInvitation' AND data->>'sessionCode' = $1 RETURNING id",
        [sessionCode],
      );
      const snapshot = {
        sessionId: session.id, sessionCode, mode: session.state?.mode || session.mode || '',
        stage: Number(session.state?.stage ?? 0),
        playerCount: Array.isArray(session.state?.players) ? session.state.players.length : 0,
        label: 'Αυτόματο αντίγραφο πριν από διαγραφή Event',
        state: JSON.parse(JSON.stringify(session.state || {})),
        sourceUpdatedAt: session.updated_date || session.created_date || null,
      };
      const { rows: snapshotRows } = await client.query(
        "INSERT INTO records (id, entity, data, created_by) VALUES ($1, 'GameSessionSnapshot', $2, $3) RETURNING *",
        [crypto.randomUUID(), JSON.stringify(snapshot), req.user?.email || null],
      );
      await client.query("DELETE FROM records WHERE id = $1 AND entity = 'GameSession'", [session.id]);
      await client.query('COMMIT');
      playerRows.forEach(({ id }) => broadcast('PlayerIntake', { type: 'delete', id, data: { id } }));
      rsvpRows.forEach(({ id }) => broadcast('InvitationRSVP', { type: 'delete', id, data: { id } }));
      publicRows.forEach(({ id }) => broadcast('PublicFormSubmission', { type: 'delete', id, data: { id } }));
      pajamaRows.forEach(({ id }) => broadcast('PajamaIntake', { type: 'delete', id, data: { id } }));
      deletedVipRows.forEach(({ id }) => broadcast('VIPInvitationSubmission', { type: 'delete', id, data: { id } }));
      deletedInvitationRows.forEach(({ id }) => broadcast('VIPInvitation', { type: 'delete', id, data: { id } }));
      broadcast('GameSessionSnapshot', { type: 'create', id: snapshotRows[0].id, data: toRecord(snapshotRows[0]) });
      broadcast('GameSession', { type: 'delete', id: session.id, data: { id: session.id, sessionCode } });
      return res.json({
        success: true,
        deleted: {
          playerIntakes: playerRows.length, rsvps: rsvpRows.length, publicForms: publicRows.length,
          pajamaIntakes: pajamaRows.length,
          vipSubmissions: deletedVipRows.length, vipInvitations: deletedInvitationRows.length,
        },
        snapshotId: snapshotRows[0].id,
      });
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      return next(error);
    } finally { client.release(); }
  });

  // Keep invitation RSVP and its matching intake together when either is deleted.
  r.delete('/invitation-rsvps/:id', requireAdmin, async (req, res, next) => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const { rows } = await client.query("SELECT data FROM records WHERE id = $1 AND entity = 'InvitationRSVP' FOR UPDATE", [req.params.id]);
      if (!rows[0]) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'Η επιβεβαίωση δεν βρέθηκε.' }); }
      const submissionId = rows[0].data?.submissionId || '';
      const { rows: players } = submissionId
        ? await client.query("DELETE FROM records WHERE entity = 'PlayerIntake' AND data->>'submissionId' = $1 RETURNING id", [submissionId])
        : { rows: [] };
      await client.query("DELETE FROM records WHERE id = $1 AND entity = 'InvitationRSVP'", [req.params.id]);
      await client.query('COMMIT');
      players.forEach(({ id }) => broadcast('PlayerIntake', { type: 'delete', id, data: { id } }));
      broadcast('InvitationRSVP', { type: 'delete', id: req.params.id, data: { id: req.params.id } });
      return res.json({ success: true, deletedPlayerIntakes: players.length });
    } catch (error) { await client.query('ROLLBACK').catch(() => {}); return next(error); }
    finally { client.release(); }
  });

  r.delete('/pajama-intakes/:id', requireAdmin, async (req, res, next) => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const { rows: source } = await client.query(
        "SELECT id FROM records WHERE id = $1 AND entity = 'PajamaIntake' FOR UPDATE",
        [req.params.id],
      );
      if (!source[0]) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'Η αίτηση δεν βρέθηκε.' }); }
      const { rows: profiles } = await client.query(
        "DELETE FROM records WHERE entity = 'PlayerIntake' AND data->>'sourceEntity' = 'PajamaIntake' AND data->>'sourceIntakeId' = $1 RETURNING id",
        [req.params.id],
      );
      await client.query("DELETE FROM records WHERE id = $1 AND entity = 'PajamaIntake'", [req.params.id]);
      await client.query('COMMIT');
      profiles.forEach(({ id }) => broadcast('PlayerIntake', { type: 'delete', id, data: { id } }));
      broadcast('PajamaIntake', { type: 'delete', id: req.params.id, data: { id: req.params.id } });
      return res.json({ success: true, deletedProfiles: profiles.length });
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      return next(error);
    } finally { client.release(); }
  });

  r.delete('/player-intakes/:id', requireAdmin, async (req, res, next) => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const { rows } = await client.query("SELECT data FROM records WHERE id = $1 AND entity = 'PlayerIntake' FOR UPDATE", [req.params.id]);
      if (!rows[0]) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'Η αίτηση δεν βρέθηκε.' }); }
      const data = rows[0].data || {};
      const submissionId = data.submissionId || '';
      const { rows: rsvps } = submissionId
        ? await client.query("DELETE FROM records WHERE entity = 'InvitationRSVP' AND data->>'submissionId' = $1 RETURNING id", [submissionId])
        : { rows: [] };
      // 13.0.1 · Προφίλ από «Αίτηση συμμετοχής»: σβήνεται και η αρχική αίτηση, αλλιώς το όνομα ξαναεμφανιζόταν.
      const { rows: pajamas } = data.sourceEntity === 'PajamaIntake' && data.sourceIntakeId
        ? await client.query("DELETE FROM records WHERE entity = 'PajamaIntake' AND id = $1 RETURNING id", [data.sourceIntakeId])
        : { rows: [] };
      const { rows: vipSubmissions } = data.vipSubmissionId
        ? await client.query("DELETE FROM records WHERE entity = 'VIPInvitationSubmission' AND data->>'submissionId' = $1 RETURNING id", [data.vipSubmissionId])
        : { rows: [] };
      await client.query("DELETE FROM records WHERE id = $1 AND entity = 'PlayerIntake'", [req.params.id]);
      await client.query('COMMIT');
      rsvps.forEach(({ id }) => broadcast('InvitationRSVP', { type: 'delete', id, data: { id } }));
      vipSubmissions.forEach(({ id }) => broadcast('VIPInvitationSubmission', { type: 'delete', id, data: { id } }));
      pajamas.forEach(({ id }) => broadcast('PajamaIntake', { type: 'delete', id, data: { id } }));
      broadcast('PlayerIntake', { type: 'delete', id: req.params.id, data: { id: req.params.id } });
      return res.json({ success: true, deletedRsvps: rsvps.length, deletedVipSubmissions: vipSubmissions.length });
    } catch (error) { await client.query('ROLLBACK').catch(() => {}); return next(error); }
    finally { client.release(); }
  });

  // Ephemeral player presence: only a validated player in an existing session can heartbeat.
  r.post('/player-presence', async (req, res) => {
    const sessionCode = String(req.body?.sessionCode || '').trim().toUpperCase();
    const playerId = String(req.body?.playerId || '').trim();
    if (!/^[A-Z0-9_-]{3,40}$/.test(sessionCode) || !/^[A-Za-z0-9_-]{1,100}$/.test(playerId)) {
      return res.status(400).json({ error: 'Μη έγκυρη συνεδρία ή παίκτρια.' });
    }
    try {
      const { rows } = await query(
        "SELECT data FROM records WHERE entity = 'GameSession' AND data->>'sessionCode' = $1 LIMIT 1",
        [sessionCode],
      );
      const state = rows[0]?.data?.state || {};
      if (!rows[0] || !pinOk(state, playerId, req.body?.pin)) {
        return res.status(404).json({ error: 'Η παίκτρια δεν ανήκει σε αυτή τη συνεδρία.' });
      }
      const now = Date.now();
      if (!playerPresence.has(sessionCode)) playerPresence.set(sessionCode, new Map());
      playerPresence.get(sessionCode).set(playerId, now);
      broadcast('PlayerPresence', {
        type: 'update',
        id: `${sessionCode}:${playerId}`,
        data: { sessionCode, playerId, lastSeenAt: now, connected: true },
      });
      return res.json({ success: true, lastSeenAt: now });
    } catch {
      return res.status(500).json({ error: 'Δεν καταχωρήθηκε η σύνδεση της παίκτριας.' });
    }
  });

  // 12.0.0 · Σήμα από την TV (δημόσια σελίδα): «είμαι ανοιχτή» + αν ξεκλειδώθηκε ο ήχος. Μόνο για υπαρκτή συνεδρία.
  r.post('/tv-presence', async (req, res) => {
    const sessionCode = String(req.body?.sessionCode || '').trim().toUpperCase();
    if (!/^[A-Z0-9_-]{3,40}$/.test(sessionCode)) return res.status(400).json({ error: 'Μη έγκυρη συνεδρία.' });
    const last = tvPresence.get(sessionCode);
    if (last && Date.now() - last.seenAt < 4000) return res.json({ success: true }); // όχι συχνότερα από 4″
    try {
      const { rows } = await query("SELECT 1 FROM records WHERE entity = 'GameSession' AND data->>'sessionCode' = $1 LIMIT 1", [sessionCode]);
      if (!rows[0]) return res.status(404).json({ error: 'Δεν υπάρχει η συνεδρία.' });
      tvPresence.set(sessionCode, { seenAt: Date.now(), sound: req.body?.sound === true, w: Math.min(10000, Number(req.body?.w) || 0), h: Math.min(10000, Number(req.body?.h) || 0) });
      bus?.publish('__TvPresence', { type: 'update', id: sessionCode, data: { sessionCode, ...tvPresence.get(sessionCode) } }); // 14.0.0
      return res.json({ success: true });
    } catch {
      return res.status(500).json({ error: 'Σφάλμα.' });
    }
  });
  r.get('/tv-presence/:sessionCode', requireAdmin, (req, res) => {
    const t = tvPresence.get(String(req.params.sessionCode || '').trim().toUpperCase());
    res.set('Cache-Control', 'no-store').json(t && Date.now() - t.seenAt < 60000 ? { online: true, ...t } : { online: false });
  });

  r.get('/player-presence/:sessionCode', requireAdmin, (req, res) => {
    const sessionCode = String(req.params.sessionCode || '').trim().toUpperCase();
    const now = Date.now();
    const current = playerPresence.get(sessionCode) || new Map();
    const connected = [];
    for (const [playerId, lastSeenAt] of current) {
      if (now - lastSeenAt <= PLAYER_PRESENCE_TTL_MS) connected.push({ playerId, lastSeenAt });
      else current.delete(playerId);
    }
    if (!current.size) playerPresence.delete(sessionCode);
    res.json({ players: connected });
  });

  // Μία κοινή σύνδεση για πολλές οντότητες: ο browser επιτρέπει λίγες ταυτόχρονες συνδέσεις ανά server.
  r.get('/multi/stream', async (req, res) => {
    let subs;
    try { subs = JSON.parse(String(req.query.subs || '[]')); } catch { return res.status(400).json({ error: 'Invalid subscriptions' }); }
    if (!Array.isArray(subs) || !subs.length || subs.length > 60) return res.status(400).json({ error: 'Invalid subscriptions' });
    const admin = isAdmin(req);
    // Εισιτήριο admin που έχει ήδη χρησιμοποιηθεί/λήξει (π.χ. αυτόματη επανασύνδεση του browser):
    // ΔΕΝ γίνεται σιωπηλά ανώνυμη σύνδεση — απορρίπτεται, ώστε η συσκευή να ζητήσει νέο εισιτήριο.
    if (hasStreamTicket(req) && !admin) return res.status(401).json({ error: 'Stream ticket expired' });
    const accepted = [];
    for (const item of subs) {
      const entity = String(item?.entity || '');
      if (!ENTITIES.includes(entity)) continue;
      if (needsAdmin(entity, 'read') && !admin) continue;
      let sessionCode = String(item?.sessionCode || '').trim().toUpperCase() || null;
      let playerId = String(item?.playerId || '') || null;
      if (entity === 'GameSession') {
        if (!admin && !sessionCode) continue;
        if (sessionCode) {
          const { rows } = await query("SELECT data FROM records WHERE entity = 'GameSession' AND data->>'sessionCode' = $1 LIMIT 1", [sessionCode]);
          if (!rows[0]) continue;
          if (!admin && playerId && !pinOk(rows[0].data?.state || {}, playerId, item?.pin)) continue;
        }
      } else {
        sessionCode = null;
        playerId = null;
      }
      accepted.push({ entity, sessionCode, playerId });
    }
    res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
    res.flushHeaders();
    res.write('retry: 2000\n\n');
    const registered = accepted.map(({ entity, sessionCode, playerId }) => {
      if (!streams.has(entity)) streams.set(entity, new Set());
      const subscriber = { res, sessionCode, playerId, isPublic: !admin };
      streams.get(entity).add(subscriber);
      return [entity, subscriber];
    });
    res.write(`event: ready\ndata: ${JSON.stringify({ accepted: accepted.map((item) => item.entity) })}\n\n`);
    req.on('close', () => registered.forEach(([entity, subscriber]) => streams.get(entity)?.delete(subscriber)));
  });

  // --- realtime stream (EventSource can't send headers; admins authenticate with a one-time ?ticket= from POST /api/entities/stream-ticket) ---
  r.get('/:entity/stream', guard('read'), async (req, res) => {
    if (hasStreamTicket(req) && !isAdmin(req)) return res.status(401).json({ error: 'Stream ticket expired' });
    let sessionCode = null;
    let playerId = null;
    if (req.entity === 'GameSession') {
      sessionCode = String(req.query.sessionCode || '').trim().toUpperCase() || null;
      playerId = String(req.query.playerId || '') || null;
      if (!isAdmin(req) && !sessionCode) return res.status(400).json({ error: 'sessionCode required' });
      if (sessionCode) {
        const { rows } = await query("SELECT data FROM records WHERE entity = 'GameSession' AND data->>'sessionCode' = $1 LIMIT 1", [sessionCode]);
        if (!rows[0]) return res.status(404).json({ error: 'Session not found' });
        if (!isAdmin(req) && playerId && !pinOk(rows[0].data?.state || {}, playerId, req.query.pin)) {
          return res.status(403).json({ error: 'Unknown player' });
        }
      }
    }
    res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
    res.flushHeaders();
    res.write('retry: 2000\n\n');
    if (!streams.has(req.entity)) streams.set(req.entity, new Set());
    const subscriber = { res, sessionCode, playerId, isPublic: !isAdmin(req) };
    streams.get(req.entity).add(subscriber);
    req.on('close', () => streams.get(req.entity)?.delete(subscriber));
  });

  r.post('/:entity/filter', guard('read'), async (req, res) => {
    const { query: q, sort, limit, skip } = req.body || {};
    let effectiveQuery = q || {};
    let effectiveSort = sort;
    let effectiveLimit = limit;
    let effectiveSkip = skip;
    if (req.entity === 'GameSession' && isAdmin(req) && isObject(effectiveQuery) && ('playerId' in effectiveQuery || 'pin' in effectiveQuery)) {
      const { playerId: _viewer, pin: _pin, ...rest } = effectiveQuery;
      effectiveQuery = rest;
    }
    if (req.entity === 'GameSession' && !isAdmin(req)) {
      const keys = Object.keys(effectiveQuery);
      const viewerPin = effectiveQuery.pin;
      delete effectiveQuery.pin;
      if (keys.filter((key) => key !== 'pin').some((key) => !['sessionCode', 'playerId'].includes(key)) ||
          (keys.includes('playerId') && (!keys.includes('sessionCode') || typeof effectiveQuery.playerId !== 'string')) ||
          (keys.includes('sessionCode') && typeof effectiveQuery.sessionCode !== 'string')) {
        return res.status(403).json({ error: 'Only session-code lookup is available' });
      }
      const playerId = effectiveQuery.playerId || null;
      effectiveQuery = keys.includes('sessionCode') ? { sessionCode: effectiveQuery.sessionCode.trim().toUpperCase() } : {};
      req.sessionViewerPlayerId = playerId;
      req.sessionViewerPin = viewerPin;
      effectiveSort = '-created_date';
      effectiveLimit = 1;
      effectiveSkip = 0;
    }
    const params = [];
    const where = buildWhere(req.entity, effectiveQuery, params);
    const lim = Math.min(Math.max(parseInt(effectiveLimit, 10) || 50, 1), req.entity === 'GameSession' && !isAdmin(req) ? 1 : MAX_LIMIT);
    const off = Math.max(parseInt(effectiveSkip, 10) || 0, 0);
    const { rows } = await query(`SELECT * FROM records WHERE ${where} ORDER BY ${orderBy(effectiveSort)} LIMIT ${lim} OFFSET ${off}`, params);
    const items = rows.map(toRecord).filter((rec) => isAdmin(req) || !isAdminOnlySetting(req.entity, rec));
    if (req.entity === 'GameSession' && !isAdmin(req) && req.sessionViewerPlayerId &&
        items.length && !(items[0].state?.players || []).some((player) => player.id === req.sessionViewerPlayerId)) {
      return res.status(403).json({ error: 'Unknown player' });
    }
    if (req.entity === 'GameSession' && !isAdmin(req) && req.sessionViewerPlayerId && items.length &&
        !pinOk(items[0].state || {}, req.sessionViewerPlayerId, req.sessionViewerPin)) {
      return res.status(403).json({ error: 'Λάθος PIN', code: 'bad_pin' });
    }
    res.json({ items: req.entity === 'GameSession' && !isAdmin(req) ? items.map((item) => sanitizePublicSession(item, req.sessionViewerPlayerId)) : items });
  });

  // 13.4.1 · Η καταμέτρηση ακολουθεί τον κανόνα ανάγνωσης: αλλιώς ένα φίλτρο (π.χ. email, κωδικός δώρου)
  // θα αποκάλυπτε ιδιωτικά δεδομένα μέσα από το «πόσα ταιριάζουν».
  r.post('/:entity/count', guard('read'), async (req, res) => {
    if (req.entity === 'GameSession' && !isAdmin(req)) return res.status(403).json({ error: 'Forbidden' });
    const params = [];
    let where = buildWhere(req.entity, req.body?.query, params);
    if (req.entity === 'AppSetting' && !isAdmin(req)) {
      params.push([...ADMIN_ONLY_SETTINGS]);
      where += ` AND NOT (COALESCE(data->>'key', '') = ANY($${params.length}::text[]) OR starts_with(COALESCE(data->>'key', ''), 'admin_setting_versions_'))`;
    }
    const { rows } = await query(`SELECT count(*)::int AS count FROM records WHERE ${where}`, params);
    res.json({ count: rows[0].count });
  });

  r.get('/:entity/:id', guard('read'), async (req, res) => {
    if (req.entity === 'GameSession' && !isAdmin(req)) return res.status(403).json({ error: 'Use session-code lookup' });
    const { rows } = await query('SELECT * FROM records WHERE id = $1 AND entity = $2', [req.params.id, req.entity]);
    if (!rows[0] || (!isAdmin(req) && isAdminOnlySetting(req.entity, toRecord(rows[0])))) return res.status(404).json({ error: 'Not found' });
    res.json(toRecord(rows[0]));
  });

  r.post('/:entity', guard('create'), formLimit, async (req, res, next) => {
    if (!isAdmin(req)) req.body = stripAdminOnlyFields(req.body || {});
    if (req.entity === 'Interest' && !isAdmin(req)) {
      const body = req.body || {};
      const name = typeof body.name === 'string' ? body.name.trim().slice(0, 60) : '';
      const eventType = String(body.eventType || '');
      const declaration = String(body.declaration || '');
      if (!name || !['one_night', 'villa_48h'].includes(eventType) || !['yes', 'no'].includes(declaration)) {
        return res.status(400).json({ error: 'Συμπλήρωσε όνομα, τύπο εμπειρίας και δήλωση συμμετοχής.' });
      }
      req.body = { name, eventType, declaration, submittedAt: new Date().toISOString() };
    }
    if (req.entity === 'DotEvent') {
      if (!isAdmin(req)) return res.status(403).json({ error: 'Forbidden' });
      const body = req.body || {};
      const title = typeof body.title === 'string' ? body.title.trim().slice(0, 100) : '';
      const type = String(body.type || '');
      const phases = DOT_EVENT_PHASES[type];
      const status = String(body.status || 'prep');
      const roomCode = String(body.room_code || '').trim().toUpperCase();
      const phase = String(body.phase || phases?.[0] || '');
      if (!title || !phases || !DOT_EVENT_STATUSES.includes(status) || !phases.includes(phase) || !/^[A-Z0-9]{4}$/.test(roomCode)) {
        return res.status(400).json({ error: 'Τα στοιχεία του Event δεν είναι έγκυρα.' });
      }
      const { rows: duplicateCodes } = await query("SELECT id FROM records WHERE entity = 'DotEvent' AND data->>'room_code' = $1 LIMIT 1", [roomCode]);
      if (duplicateCodes[0]) return res.status(409).json({ error: 'Ο κωδικός χώρου χρησιμοποιείται ήδη.' });
      const interestIds = Array.isArray(body.interestIds) ? [...new Set(body.interestIds.filter((id) => typeof id === 'string').slice(0, 300))] : [];
      req.body = {
        title, type, status, phase, room_code: roomCode,
        notes: typeof body.notes === 'string' ? body.notes.trim().slice(0, 3000) : '',
        interestIds,
        expectedCount: Number.isInteger(body.expectedCount) ? Math.max(0, Math.min(body.expectedCount, 300)) : interestIds.length,
        gameSessionId: '',
        gameSessionCode: '',
        createdAt: new Date().toISOString(),
      };
    }
    if (req.entity === 'Participation' && !isAdmin(req)) {
      const body = req.body || {};
      const roomCode = String(body.roomCode || '').trim().toUpperCase();
      const name = typeof body.name === 'string' ? body.name.trim().slice(0, 60) : '';
      const choice = String(body.choice || '');
      if (!/^[A-Z0-9]{4}$/.test(roomCode) || !name || !['yes', 'no'].includes(choice)) {
        return res.status(400).json({ error: 'Συμπλήρωσε όνομα και δήλωση συμμετοχής.' });
      }
      const client = await pool.connect();
      let record;
      let action = 'create';
      try {
        await client.query('BEGIN');
        const { rows: events } = await client.query(
          "SELECT * FROM records WHERE entity = 'DotEvent' AND data->>'room_code' = $1 FOR UPDATE",
          [roomCode],
        );
        if (!events[0]) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'Το Event δεν βρέθηκε.' }); }
        const event = toRecord(events[0]);
        if (['closing', 'completed'].includes(event.status)) {
          await client.query('ROLLBACK');
          return res.status(409).json({ error: 'Η δήλωση συμμετοχής για αυτό το Event έχει κλείσει.' });
        }
        const { rows: existing } = await client.query(
          "SELECT * FROM records WHERE entity = 'Participation' AND data->>'roomCode' = $1 AND lower(data->>'name') = lower($2) FOR UPDATE",
          [roomCode, name],
        );
        const data = { roomCode, eventId: event.id, name, choice, submittedAt: new Date().toISOString() };
        if (existing[0]) {
          const { rows } = await client.query(
            "UPDATE records SET data = data || $1::jsonb, updated_date = now() WHERE id = $2 AND entity = 'Participation' RETURNING *",
            [JSON.stringify(data), existing[0].id],
          );
          record = toRecord(rows[0]);
          action = 'update';
        } else {
          const { rows } = await client.query(
            "INSERT INTO records (id, entity, data, created_by) VALUES ($1, 'Participation', $2, NULL) RETURNING *",
            [crypto.randomUUID(), JSON.stringify(data)],
          );
          record = toRecord(rows[0]);
        }
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        return next(error);
      } finally { client.release(); }
      broadcast('Participation', { type: action, id: record.id, data: record });
      return res.json(record);
    }
    if (req.entity === 'ProductionCue' && !isAdmin(req)) return res.status(403).json({ error: 'Forbidden' });
    if (!isAdmin(req) && req.entity === 'PajamaIntake') {
      const body = req.body || {};
      if (body.adultConfirmed !== true || body.safeWordConfirmed !== true) {
        return res.status(400).json({ error: 'Απαιτείται επιβεβαίωση 18+ και αποδοχή του STOP.' });
      }
      if (typeof body.name !== 'string' || !body.name.trim()) {
        return res.status(400).json({ error: 'Το όνομα είναι υποχρεωτικό.' });
      }
      if (req.entity === 'PajamaIntake' && body.formType === 'modes') {
        // Επικοινωνία: email υποχρεωτικό (επιβεβαιώσεις), κινητό προαιρετικό.
        if (typeof body.email !== 'string' || body.email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())) {
          return res.status(400).json({ error: 'Γράψε ένα σωστό email.' });
        }
        if (body.phone !== undefined && (typeof body.phone !== 'string' || !/^[+\d\s().-]{6,25}$/.test(body.phone.trim()))) {
          return res.status(400).json({ error: 'Έλεγξε το κινητό.' });
        }
        const modes = body.preferredModes;
        if (!Array.isArray(modes) || !modes.length || modes.some((mode) => !['pedi_glam', 'pedi_extended', 'lockdown', 'marathon_4h', 'villa_takeover', 'deal_movie'].includes(mode))) {
          return res.status(400).json({ error: 'Επίλεξε τουλάχιστον ένα διαθέσιμο Mode.' });
        }
      }
      if (req.entity === 'PajamaIntake' && body.formType === 'bachelorette') {
        // 24.0.0 · Bachelorette: 3 δρόμοι (νύφη / κουμπάρα / καλεσμένη) στην ίδια ομάδα (bachGroup), email υποχρεωτικό.
        if (typeof body.email !== 'string' || body.email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())) {
          return res.status(400).json({ error: 'Γράψε ένα σωστό email.' });
        }
        if (body.phone !== undefined && body.phone !== '' && (typeof body.phone !== 'string' || !/^[+\d\s().-]{6,25}$/.test(body.phone.trim()))) {
          return res.status(400).json({ error: 'Έλεγξε το κινητό.' });
        }
        if (!['bride', 'kumpara', 'guest'].includes(body.bachRole) || !/^BCH-[A-Z0-9]{4,8}$/.test(String(body.bachGroup || ''))) {
          return res.status(400).json({ error: 'Λείπει ο σύνδεσμος της βραδιάς.' });
        }
        if (body.secrets !== undefined && (!Array.isArray(body.secrets) || body.secrets.length > 5 || body.secrets.some((x) => typeof x !== 'string' || x.length > 400))) {
          return res.status(400).json({ error: 'Έως 5 μυστικά, έως 400 χαρακτήρες το καθένα.' });
        }
        if (body.limitsNo !== undefined && (!Array.isArray(body.limitsNo) || body.limitsNo.length > 30 || body.limitsNo.some((x) => typeof x !== 'string' || x.length > 30))) {
          return res.status(400).json({ error: 'Έλεγξε τα όρια.' });
        }
        if (body.weddingDate !== undefined && body.weddingDate !== '' && !/^\d{4}-\d{2}-\d{2}$/.test(String(body.weddingDate))) {
          return res.status(400).json({ error: 'Έλεγξε την ημερομηνία γάμου.' });
        }
      }
      const formType = body.formType === 'modes' ? 'modes' : body.formType === 'bachelorette' ? 'bachelorette' : 'pajama'; // 24.0.0 · + bachelorette
      const { rows: settings } = await query("SELECT data FROM records WHERE entity = 'AppSetting' AND data->>'key' = 'admin_form_questions' LIMIT 1");
      const questions = settings[0]?.data?.value?.forms?.[formType] || [];
      const answers = body.customAnswers || {};
      const ids = new Set((Array.isArray(questions) ? questions : []).map((question) => String(question.id || '')).filter(Boolean));
      const valid = isObject(answers) &&
        Object.entries(answers).every(([id, value]) => ids.has(id) && typeof value === 'string' && value.length <= 2000) &&
        (Array.isArray(questions) ? questions : []).every((question) => {
          const value = answers[question.id] || '';
          return (!question.required || String(value).trim().length > 0) &&
            (!value || question.type !== 'select' || (question.options || []).includes(value));
        });
      if (!valid) return res.status(400).json({ error: 'Έλεγξε τις υποχρεωτικές πρόσθετες ερωτήσεις.' });
    }
    const { rows } = await query(
      'INSERT INTO records (id, entity, data, created_by) VALUES ($1,$2,$3,$4) RETURNING *',
      [crypto.randomUUID(), req.entity, stripBuiltins(req.body), req.user?.email || null],
    );
    const rec = toRecord(rows[0]);
    broadcast(req.entity, { type: 'create', id: rec.id, data: rec });
    notifyNewSubmission(req.entity, rec);
    if (!isAdmin(req) && req.entity === 'PajamaIntake' && rec.formType === 'modes') mailIntakeReceived(rec); // επιβεβαίωση «ελήφθη»
    if (!isAdmin(req) && req.entity === 'PajamaIntake' && rec.formType === 'bachelorette') mailIntakeReceived(rec); // 24.0.0 · Bachelorette (ίδια ροή, δικό του κείμενο)
    res.json(rec);
  });

  r.post('/:entity/bulk', requireAdmin, formLimit, async (req, res) => {
    if (!Array.isArray(req.body)) return res.status(400).json({ error: 'Expected an array' });
    const client = await pool.connect();
    const created = [];
    try {
      await client.query('BEGIN');
      for (const item of req.body) {
        const { rows } = await client.query(
          'INSERT INTO records (id, entity, data, created_by) VALUES ($1,$2,$3,$4) RETURNING *',
          [crypto.randomUUID(), req.entity, stripBuiltins(item), req.user?.email || null],
        );
        created.push(toRecord(rows[0]));
      }
      await client.query('COMMIT');
    } catch (e) { await client.query('ROLLBACK'); throw e; } finally { client.release(); }
    created.forEach((rec) => broadcast(req.entity, { type: 'create', id: rec.id, data: rec }));
    res.json(created);
  });

  // Approve a submitted form and create/update its unified PlayerIntake profile.
  r.post('/intake-approvals/:entity/:id', requireAdmin, async (req, res, next) => {
    const entity = String(req.params.entity || '');
    if (!['PlayerIntake', 'PajamaIntake', 'VIPInvitationSubmission'].includes(entity)) {
      return res.status(400).json({ error: 'Μη υποστηριζόμενη φόρμα.' });
    }
    const client = await pool.connect();
    let sourceRecord;
    let profileRecord;
    let profileAction = 'create';
    let rsvpRecord = null;
    const approvedDate = new Date().toISOString();
    try {
      await client.query('BEGIN');
      const { rows } = await client.query('SELECT * FROM records WHERE id = $1 AND entity = $2 FOR UPDATE', [req.params.id, entity]);
      if (!rows[0]) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'Η αίτηση δεν βρέθηκε.' }); }
      sourceRecord = toRecord(rows[0]);
      if (req.body?.approved === false) {
        await client.query("UPDATE records SET data = data || $1::jsonb, updated_date = now() WHERE id = $2 AND entity = $3",
          [JSON.stringify({ approved: false, approvalStatus: 'pending', approvedDate: null }), sourceRecord.id, entity]);
        if (entity === 'PlayerIntake') {
          profileRecord = { ...sourceRecord, approved: false, approvalStatus: 'pending', approvedDate: null };
          if (sourceRecord.submissionId) {
            const { rows: rsvps } = await client.query("UPDATE records SET data = data || $1::jsonb, updated_date = now() WHERE entity = 'InvitationRSVP' AND data->>'submissionId' = $2 RETURNING *", [JSON.stringify({ confirmed: false }), sourceRecord.submissionId]);
            if (rsvps[0]) rsvpRecord = toRecord(rsvps[0]);
          }
        } else {
          const sourceKey = entity === 'VIPInvitationSubmission' ? sourceRecord.submissionId : sourceRecord.id;
          const { rows: profiles } = await client.query(
            "UPDATE records SET data = data || $1::jsonb, updated_date = now() WHERE entity = 'PlayerIntake' AND data->>'sourceIntakeId' = $2 RETURNING *",
            [JSON.stringify({ approved: false, approvalStatus: 'pending', approvedDate: null }), String(sourceKey)]
          );
          profileRecord = profiles[0] ? toRecord(profiles[0]) : null;
        }
        await client.query('COMMIT');
        if (entity !== 'PlayerIntake') broadcast(entity, { type: 'update', id: sourceRecord.id, data: { ...sourceRecord, approved: false, approvalStatus: 'pending' } });
        if (profileRecord) broadcast('PlayerIntake', { type: 'update', id: profileRecord.id, data: profileRecord });
        if (rsvpRecord) broadcast('InvitationRSVP', { type: 'update', id: rsvpRecord.id, data: rsvpRecord });
        return res.json({ source: { ...sourceRecord, approved: false }, profile: profileRecord });
      }
      let profile = sourceRecord;
      if (entity === 'PajamaIntake') {
        profile = {
          ...sourceRecord,
          sourceEntity: entity,
          sourceIntakeId: sourceRecord.id,
          formType: sourceRecord.formType === 'modes' ? 'modes' : 'pajama',
          preferredModes: sourceRecord.preferredModes || [],
          approved: true,
          approvalStatus: 'approved',
          approvedDate,
        };
        await client.query("UPDATE records SET data = data || $1::jsonb, updated_date = now() WHERE id = $2 AND entity = $3",
          [JSON.stringify({ approved: true, approvalStatus: 'approved', approvedDate }), sourceRecord.id, entity]);
      } else if (entity === 'VIPInvitationSubmission') {
        const { rows: invitations } = await client.query("SELECT data FROM records WHERE id = $1 AND entity = 'VIPInvitation' LIMIT 1", [sourceRecord.invitationId]);
        if (!invitations[0]) { await client.query('ROLLBACK'); return res.status(400).json({ error: 'Η VIP πρόσκληση δεν βρέθηκε.' }); }
        const answers = sourceRecord.answers || {};
        profile = {
          name: String(answers.displayName || sourceRecord.name || '').trim(),
          legalName: sourceRecord.name,
          dotEventId: sourceRecord.dotEventId || invitations[0].data.dotEventId || '',
          roomCode: sourceRecord.roomCode || invitations[0].data.roomCode || '',
          eventTitle: sourceRecord.eventTitle || invitations[0].data.eventTitle || '',
          eventType: sourceRecord.eventType || invitations[0].data.eventType || '',
          vipGameMode: sourceRecord.gameMode || invitations[0].data.gameMode || 'classic',
          vipInvitationId: sourceRecord.invitationId,
          vipSubmissionId: sourceRecord.submissionId,
          vipProfile: { displayName: answers.displayName || '', avatar: sourceRecord.avatar || '', consentConfirmed: sourceRecord.consentConfirmed === true, answers: { ...answers, customAnswers: sourceRecord.customAnswers || {}, customAnswerLabels: sourceRecord.customAnswerLabels || {} }, answerLabels: sourceRecord.answerLabels || {} },
          shoeSize: answers.shoeSize || '',
          nailColor: answers.nailColor || '',
          slipperType: answers.slipperType || '',
          pajamaStyle: answers.pajamaType || '',
          preferredModes: [sourceRecord.gameMode || invitations[0].data.gameMode || 'classic'],
          approved: true,
          approvalStatus: 'approved',
          approvedDate,
          formType: 'vip',
          sourceEntity: entity,
          sourceIntakeId: sourceRecord.id,
        };
        await client.query("UPDATE records SET data = data || $1::jsonb, updated_date = now() WHERE id = $2 AND entity = $3",
          [JSON.stringify({ approved: true, approvalStatus: 'approved', approvedDate }), sourceRecord.id, entity]);
      } else {
        profile = { ...sourceRecord, approved: true, approvalStatus: 'approved', approvedDate };
        await client.query("UPDATE records SET data = data || $1::jsonb, updated_date = now() WHERE id = $2 AND entity = $3",
          [JSON.stringify({ approved: true, approvalStatus: 'approved', approvedDate }), sourceRecord.id, entity]);
      }
      const profileKey = entity === 'PlayerIntake'
        ? sourceRecord.id
        : entity === 'VIPInvitationSubmission'
          ? sourceRecord.submissionId
          : sourceRecord.id;
      const { rows: existing } = await client.query(
        "SELECT * FROM records WHERE entity = 'PlayerIntake' AND data->>'sourceIntakeId' = $1 LIMIT 1",
        [String(profileKey)]
      );
      if (entity === 'PlayerIntake') {
        const { rows: updated } = await client.query(
          "UPDATE records SET data = data || $1::jsonb, updated_date = now() WHERE id = $2 AND entity = 'PlayerIntake' RETURNING *",
          [JSON.stringify({ approved: true, approvalStatus: 'approved', approvedDate: profile.approvedDate || new Date().toISOString() }), sourceRecord.id]
        );
        profileRecord = toRecord(updated[0]);
        if (sourceRecord.submissionId) {
          const { rows: rsvps } = await client.query("UPDATE records SET data = data || $1::jsonb, updated_date = now() WHERE entity = 'InvitationRSVP' AND data->>'submissionId' = $2 RETURNING *", [JSON.stringify({ confirmed: true }), sourceRecord.submissionId]);
          if (rsvps[0]) rsvpRecord = toRecord(rsvps[0]);
        }
      } else if (existing[0]) {
        const { rows: updated } = await client.query(
          "UPDATE records SET data = data || $1::jsonb, updated_date = now() WHERE id = $2 AND entity = 'PlayerIntake' RETURNING *",
          [JSON.stringify({ ...profile, sourceIntakeId: String(profileKey) }), existing[0].id]
        );
        profileRecord = toRecord(updated[0]);
        profileAction = 'update';
      } else {
        const { rows: created } = await client.query(
          "INSERT INTO records (id, entity, data, created_by) VALUES ($1, 'PlayerIntake', $2, NULL) RETURNING *",
          [crypto.randomUUID(), JSON.stringify({ ...profile, sourceIntakeId: String(profileKey) })]
        );
        profileRecord = toRecord(created[0]);
      }
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      return next(error);
    } finally { client.release(); }
    if (entity !== 'PlayerIntake') broadcast(entity, { type: 'update', id: sourceRecord.id, data: { ...sourceRecord, approved: true, approvalStatus: 'approved' } });
    broadcast('PlayerIntake', { type: entity === 'PlayerIntake' ? 'update' : profileAction, id: profileRecord.id, data: profileRecord });
    if (rsvpRecord) broadcast('InvitationRSVP', { type: 'update', id: rsvpRecord.id, data: rsvpRecord });
    // email «εγκρίθηκε» μόνο στην πρώτη έγκριση (όχι σε ξανα-έγκριση)
    if (entity === 'PajamaIntake' && sourceRecord.approved !== true && !sourceRecord.rehearsal) mailIntakeApproved(sourceRecord);
    return res.json({ source: sourceRecord, profile: profileRecord });
  });

  r.patch('/:entity/:id', guard('update'), async (req, res) => {
    if (req.entity === 'GameSession') {
      const { sessionCode, playerId, statePatch } = req.body || {};
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const { rows: found } = await client.query(
          'SELECT * FROM records WHERE id = $1 AND entity = $2 FOR UPDATE',
          [req.params.id, req.entity],
        );
        if (!found[0]) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'Not found' }); }
        const current = toRecord(found[0]);
        if (isAdmin(req)) {
          if (isObject(statePatch)) {
            const mergedState = deepMerge(current.state || {}, statePatch, '', true);
            // 13.0.1 · Ενέργεια εικονικής/ψεύτικου κινητού (από Tablet/Admin) δεν σβήνει αδιάβαστη ενέργεια αληθινού κινητού.
            // (Το Tablet καθαρίζει με null· αυτό επιτρέπεται πάντα.)
            const heldAction = current.state?.mg?.playerAction;
            const adminAction = statePatch?.mg?.playerAction;
            if (isObject(heldAction) && isObject(adminAction) && isObject(mergedState.mg) && Number(heldAction.at) > Date.now() - PLAYER_ACTION_HOLD_MS &&
                !(heldAction.playerId === adminAction.playerId && Number(heldAction.at) === Number(adminAction.at))) {
              mergedState.mg = { ...mergedState.mg, playerAction: heldAction };
            }
            // Το Tablet μπορεί να στείλει παλιό αντίγραφο του mg: η μνήμη «ποιες ενέργειες εφαρμόστηκαν» δεν γυρίζει ποτέ πίσω.
            const seenBefore = current.state?.mg?.actionSeen;
            if (isObject(seenBefore) && isObject(mergedState.mg)) {
              const seen = { ...(isObject(mergedState.mg.actionSeen) ? mergedState.mg.actionSeen : {}) };
              for (const [id, at] of Object.entries(seenBefore)) seen[id] = Math.max(Number(seen[id]) || 0, Number(at) || 0);
              mergedState.mg = { ...mergedState.mg, actionSeen: seen };
            }
            const { rows } = await client.query(
              "UPDATE records SET data = data || $1::jsonb, updated_date = now() WHERE id = $2 AND entity = $3 RETURNING *",
              [JSON.stringify({ state: mergedState }), req.params.id, req.entity],
            );
            await client.query('COMMIT');
            const rec = toRecord(rows[0]);
            broadcast(req.entity, { type: 'update', id: rec.id, data: rec });
            const beforeMissions = current.state?.mg?.missions || {};
            const afterMissions = rec.state?.mg?.missions || {};
            // Σειρά παίκτριας (Classic) και νέα κάρτα για συγκεκριμένη παίκτρια (όλα τα modes) → push στο κινητό της.
            const sendTo = (pid, title, text) => pid && notifyPlayerAlert(current.sessionCode, pid, { title, text }).catch((error) => console.error('[player-push] failed:', error.message));
            const stBefore = current.state || {};
            const stAfter = rec.state || {};
            if (stAfter.mode === 'classic' && Number(stAfter.stage) >= 1 && stAfter.currentPlayerIndex !== stBefore.currentPlayerIndex) {
              sendTo(stAfter.players?.[stAfter.currentPlayerIndex]?.id, 'ΣΕΙΡΑ ΣΟΥ', 'Ρίξε το ζάρι — έχεις σειρά στο ταμπλό.');
            }
            const cardOwner = (mgState) => mgState?.card?.playerId || mgState?.card?.pid || mgState?.villa?.card?.pid || mgState?.lounge?.card?.pid || '';
            const cardStamp = (mgState) => mgState?.card?.at || mgState?.villa?.card?.at || mgState?.lounge?.card?.at || 0;
            if (cardStamp(stAfter.mg) && cardStamp(stAfter.mg) !== cardStamp(stBefore.mg)) {
              const card = stAfter.mg?.villa?.card || stAfter.mg?.lounge?.card || stAfter.mg?.card || {};
              if (!stAfter.mg?.villa?.quiet?.[cardOwner(stAfter.mg)]) sendTo(cardOwner(stAfter.mg), 'ΚΑΡΤΑ ΓΙΑ ΣΕΝΑ', String(card.title || 'Δες το κινητό σου').slice(0, 120));
            }
            // Villa: νέες ειδοποιήσεις → push στα κινητά (όχι σε όσες έχουν ώρες ησυχίας).
            const beforeAlerts = new Set((current.state?.mg?.villa?.alerts || []).map((a) => a?.id));
            const villa = rec.state?.mg?.villa;
            for (const alert of (villa?.alerts || []).filter((a) => a?.id && !beforeAlerts.has(a.id))) {
              const targets = alert.to === 'all' ? (rec.state?.players || []).map((p) => p.id) : [alert.to];
              for (const target of targets.filter((id) => id && !villa?.quiet?.[id])) {
                notifyPlayerAlert(current.sessionCode, target, alert).catch((error) => console.error('[player-push] villa alert failed:', error.message));
              }
            }
            for (const [playerId, mission] of Object.entries(afterMissions)) {
              if (mission?.status === 'active' && mission.sentAt && mission.sentAt !== beforeMissions[playerId]?.sentAt) {
                notifyPlayerMission(current.sessionCode, playerId, mission).catch((error) =>
                  console.error('[player-push] mission notification failed:', error.message)
                );
              }
            }
            return res.json(rec);
          }
          const { rows } = await client.query(
            'UPDATE records SET data = data || $1::jsonb, updated_date = now() WHERE id = $2 AND entity = $3 RETURNING *',
            [JSON.stringify(stripBuiltins(req.body)), req.params.id, req.entity],
          );
          await client.query('COMMIT');
          const rec = toRecord(rows[0]);
          broadcast(req.entity, { type: 'update', id: rec.id, data: rec });
          return res.json(rec);
        }
        if (typeof sessionCode !== 'string' || !playerId || !isObject(statePatch) ||
            current.sessionCode !== sessionCode.trim().toUpperCase() ||
            !pinOk(current.state || {}, playerId, req.body?.pin) ||
            !validatePlayerPatch(current.state || {}, statePatch, playerId)) {
          await client.query('ROLLBACK');
          return res.status(403).json({ error: 'Player update is not permitted' });
        }
        // Μία ενέργεια κινητού τη φορά: αν η προηγούμενη δεν την έχει διαβάσει ακόμα το Tablet (< 10″),
        // η νέα δεν τη σβήνει — παίρνει 503 και το κινητό την ξαναστέλνει μόνο του (ουρά επανάληψης).
        const pendingAction = current.state?.mg?.playerAction;
        const incomingAction = statePatch?.mg?.playerAction;
        // Επανάληψη της ίδιας ενέργειας (ουρά επανασύνδεσης, διπλό αίτημα) ή πολύ παλιά: δεν ξαναεφαρμόζεται.
        // Απαντάμε 200 με την τρέχουσα κατάσταση, ώστε το κινητό να τη βγάλει από την ουρά του.
        if (isObject(incomingAction) && isReplayedAction(current.state || {}, incomingAction, Number(req.headers['x-client-now']) || null)) {
          await client.query('ROLLBACK');
          return res.json(sanitizePublicSession(current, playerId));
        }
        if (isObject(incomingAction) && isObject(pendingAction) && Number(pendingAction.at) > Date.now() - PLAYER_ACTION_HOLD_MS &&
            !(pendingAction.playerId === incomingAction.playerId && pendingAction.at === incomingAction.at)) {
          await client.query('ROLLBACK');
          res.set('Retry-After', '2');
          return res.status(503).json({ error: 'Η προηγούμενη ενέργεια δεν έχει διαβαστεί ακόμα — ξαναστέλνεται αυτόματα.', code: 'action_busy' });
        }
        const safePlayerPatch = { ...statePatch };
        if (Array.isArray(safePlayerPatch.players)) safePlayerPatch.players = safePlayerPatch.players.map((p) => (isObject(p) ? withoutKeys(p, ['hasPin']) : p));
        if (isObject(safePlayerPatch.pajama)) {
          safePlayerPatch.pajama = { ...safePlayerPatch.pajama };
          delete safePlayerPatch.pajama.saboteurId;
          delete safePlayerPatch.pajama.sabotages;
        }
        const mergedState = deepMerge(current.state || {}, safePlayerPatch);
        // Ο server (όχι το κινητό) σημειώνει ποια ενέργεια δέχτηκε, ώστε να μην εφαρμοστεί δεύτερη φορά.
        if (isObject(incomingAction)) {
          mergedState.mg = { ...(mergedState.mg || {}), actionSeen: { ...(mergedState.mg?.actionSeen || {}), [playerId]: Number(incomingAction.at) || Date.now() } };
        }
        const { rows } = await client.query(
          "UPDATE records SET data = data || $1::jsonb, updated_date = now() WHERE id = $2 AND entity = $3 RETURNING *",
          [JSON.stringify({ state: mergedState }), req.params.id, req.entity],
        );
        await client.query('COMMIT');
        const rec = toRecord(rows[0]);
        broadcast(req.entity, { type: 'update', id: rec.id, data: rec });
        return res.json(sanitizePublicSession(rec, playerId));
      } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        throw error;
      } finally {
        client.release();
      }
    }
    if (req.entity === 'Participation') {
      const patch = stripBuiltins(req.body);
      if (Object.keys(patch).some((key) => !['choice', 'submittedAt'].includes(key)) ||
          (patch.choice !== undefined && !['yes', 'no'].includes(patch.choice))) {
        return res.status(400).json({ error: 'Η δήλωση συμμετοχής περιέχει μη επιτρεπόμενη αλλαγή.' });
      }
    }
    if (req.entity === 'Interest') {
      const patch = stripBuiltins(req.body);
      if (Object.keys(patch).some((key) => key !== 'dotEventId') ||
          (patch.dotEventId !== undefined && typeof patch.dotEventId !== 'string')) {
        return res.status(400).json({ error: 'Η δήλωση ενδιαφέροντος περιέχει μη επιτρεπόμενη αλλαγή.' });
      }
    }
    if (req.entity === 'DotEvent') {
      const { rows: found } = await query("SELECT * FROM records WHERE id = $1 AND entity = 'DotEvent'", [req.params.id]);
      if (!found[0]) return res.status(404).json({ error: 'Not found' });
      const current = toRecord(found[0]);
      const patch = stripBuiltins(req.body);
      const allowed = new Set(['title', 'type', 'status', 'phase', 'room_code', 'notes', 'interestIds', 'expectedCount', 'gameSessionId', 'gameSessionCode']);
      if (Object.keys(patch).some((key) => !allowed.has(key))) return res.status(400).json({ error: 'Το Event περιέχει πεδίο που δεν επιτρέπεται να αλλάξει.' });
      const next = { ...current, ...patch };
      const phases = DOT_EVENT_PHASES[next.type];
      if (!String(next.title || '').trim() || !phases || !DOT_EVENT_STATUSES.includes(next.status) || !phases.includes(next.phase) || !/^[A-Z0-9]{4}$/.test(String(next.room_code || '')) || typeof (next.gameSessionId || '') !== 'string' || typeof (next.gameSessionCode || '') !== 'string') {
        return res.status(400).json({ error: 'Τα στοιχεία του Event δεν είναι έγκυρα.' });
      }
      if (next.room_code !== current.room_code) {
        const { rows: duplicate } = await query("SELECT id FROM records WHERE entity = 'DotEvent' AND data->>'room_code' = $1 AND id <> $2 LIMIT 1", [next.room_code, req.params.id]);
        if (duplicate[0]) return res.status(409).json({ error: 'Ο κωδικός χώρου χρησιμοποιείται ήδη.' });
      }
    }
    // 12.2 · Ιστορικό αλλαγών: πριν αλλάξει μια σημαντική ρύθμιση, κρατιέται η προηγούμενη τιμή (αναίρεση από το Admin).
    if (req.entity === 'AppSetting' && isAdmin(req) && req.body && 'value' in req.body) {
      await snapshotSettingBeforeChange(req.params.id, req.user?.email).catch((error) => console.warn('[versions]', error.message));
    }
    const { rows } = await query(
      'UPDATE records SET data = data || $1::jsonb, updated_date = now() WHERE id = $2 AND entity = $3 RETURNING *',
      [JSON.stringify(stripBuiltins(req.body)), req.params.id, req.entity],
    );
    if (!rows[0]) return res.status(404).json({ error: 'Not found' });
    const rec = toRecord(rows[0]);
    broadcast(req.entity, { type: 'update', id: rec.id, data: rec });
    res.json(rec);
  });

  r.delete('/:entity/:id', guard('delete'), async (req, res) => {
    const { rows } = await query('DELETE FROM records WHERE id = $1 AND entity = $2 RETURNING data', [req.params.id, req.entity]);
    if (!rows[0]) return res.status(404).json({ error: 'Not found' });
    const data = { id: req.params.id, ...(req.entity === 'GameSession' ? { sessionCode: rows[0].data?.sessionCode } : {}) };
    broadcast(req.entity, { type: 'delete', id: req.params.id, data });
    res.json({ success: true });
  });

  r.post('/:entity/delete-many', guard('delete'), async (req, res) => {
    const params = [];
    const where = buildWhere(req.entity, req.body?.query, params);
    const { rows } = await query(`DELETE FROM records WHERE ${where} RETURNING id, data`, params);
    rows.forEach(({ id, data }) => broadcast(req.entity, {
      type: 'delete', id,
      data: { id, ...(req.entity === 'GameSession' ? { sessionCode: data?.sessionCode } : {}) },
    }));
    res.json({ deleted: rows.length, has_more: false });
  });

  return r;
}

// Used by server-side functions
export const entityApi = {
  async filter(entity, q = {}, { sort, limit = 50 } = {}) {
    const params = [];
    const where = buildWhere(entity, q, params);
    const { rows } = await query(`SELECT * FROM records WHERE ${where} ORDER BY ${orderBy(sort)} LIMIT ${Math.min(limit, MAX_LIMIT)}`, params);
    return rows.map(toRecord);
  },
  async create(entity, data) {
    const { rows } = await query('INSERT INTO records (id, entity, data) VALUES ($1,$2,$3) RETURNING *', [crypto.randomUUID(), entity, stripBuiltins(data)]);
    const rec = toRecord(rows[0]);
    broadcast(entity, { type: 'create', id: rec.id, data: rec });
    return rec;
  },
  async update(entity, id, data) {
    const { rows } = await query('UPDATE records SET data = data || $1::jsonb, updated_date = now() WHERE id = $2 AND entity = $3 RETURNING *', [JSON.stringify(stripBuiltins(data)), id, entity]);
    const rec = toRecord(rows[0]);
    broadcast(entity, { type: 'update', id: rec.id, data: rec });
    return rec;
  },
};
