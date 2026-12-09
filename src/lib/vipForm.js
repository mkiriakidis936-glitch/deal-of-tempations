// 29.0.0 · 💎 VIP φόρμα: έλεγχος & μετατροπή σε αίτηση (PajamaIntake, ίδια ροή με τις άλλες φόρμες: Αιτήσεις → έγκριση → Tablet).
// Καθαρή συνάρτηση: τη χρησιμοποιούν ο server και τα tests.
import { VIP_WANT_IDS, VIP_SECRETS_MAX, VIP_SHOES, VIP_SOCKS } from '../data/vipContent.js';
import { NAIL_COLORS } from '../data/modes/campaignContent.js';

const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^[+\d\s().-]{6,25}$/;

export function vipSubmission(body = {}, invitation = {}) {
  const b = body || {};
  if (b.adultConfirmed !== true) return { error: 'Απαιτείται επιβεβαίωση 18+.' };
  if (b.stopConfirmed !== true) return { error: 'Απαιτείται αποδοχή του ΣΤΟΠ.' };
  const name = str(b.name, 80);
  if (!name) return { error: 'Το όνομα είναι υποχρεωτικό.' };
  const email = str(b.email, 200).toLowerCase();
  if (!EMAIL.test(email)) return { error: 'Γράψε ένα σωστό email.' };
  const phone = str(b.phone, 25);
  if (phone && !PHONE.test(phone)) return { error: 'Έλεγξε το κινητό.' };
  const safeWord = str(b.safeWord, 40);
  if (safeWord.length < 2) return { error: 'Γράψε τη δική σου λέξη ΣΤΟΠ.' };
  const wants = Array.isArray(b.wants) ? [...new Set(b.wants)].filter((x) => VIP_WANT_IDS.includes(x)) : [];
  if (Array.isArray(b.wants) && wants.length !== new Set(b.wants).size) return { error: 'Έλεγξε τις επιλογές «θέλω οπωσδήποτε».' };
  const secrets = Array.isArray(b.secrets) ? b.secrets.map((x) => str(x, 400)).filter(Boolean) : [];
  if (secrets.length > VIP_SECRETS_MAX) return { error: `Έως ${VIP_SECRETS_MAX} μυστικά.` };
  const shoeType = VIP_SHOES.some((x) => x.id === b.shoeType) ? b.shoeType : 'sneakers';
  const sockType = VIP_SOCKS.some((x) => x.id === b.sockType) ? b.sockType : 'short';
  const nailColor = NAIL_COLORS.includes(b.nailColor) ? b.nailColor : '';
  const scale = (v) => (Number.isInteger(Number(v)) && Number(v) >= 0 && Number(v) <= 5 ? Number(v) : 3);
  return {
    intake: {
      formType: 'modes',
      preferredModes: ['deal_movie'],
      name, email, ...(phone ? { phone } : {}),
      adultConfirmed: true, safeWordConfirmed: true,
      nailColor,
      pajamaStyle: str(b.pajamaStyle, 120),
      bringsOwnSlippers: b.bringsOwnSlippers !== false,
      slipperType: str(b.slipperType, 120),
      footSensitivity: scale(b.footSensitivity),
      ticklish: scale(b.ticklish),
      movieProfile: { format: 'h48', shoeType, shoeSize: str(b.shoeSize, 10), sockType, health: str(b.health, 400), favGames: [] },
      vipProfile: { vip29: true, displayName: name, wants, wantsText: str(b.wantsText, 600), secrets, safeWord },
      vip: true,
      vipInvitationId: invitation.id || '',
      ...(invitation.dotEventId ? { dotEventId: invitation.dotEventId } : {}),
      ...(invitation.roomCode ? { roomCode: invitation.roomCode } : {}),
      approved: false,
      submittedAt: new Date().toISOString(),
    },
  };
}

// Στοιχεία της πρόσκλησης (Admin): όνομα κοπέλας υποχρεωτικό, ημερομηνία/μήνυμα προαιρετικά.
export function vipInvitationData(body = {}) {
  const guestName = str(body.guestName, 60);
  if (!guestName) return { error: 'Γράψε το όνομα της κοπέλας.' };
  return { data: { v29: true, guestName, eventDate: str(body.eventDate, 60), note: str(body.note, 300), title: 'VIP INVITATION', gameTitle: 'DEAL OF TEMPATIONS', gameMode: 'deal_movie', active: true } };
}
