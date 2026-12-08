// 24.0.0 · Bachelorette Edition: οι φόρμες (PajamaIntake με formType 'bachelorette') ομαδοποιούνται ανά βραδιά (bachGroup)
// και «περνούν» στο Tablet χωρίς ξαναπληκτρολόγηση: νύφη, όρια, μυστικά. Καθαρές συναρτήσεις (και για tests).

export const BACH_FORM_TYPE = 'bachelorette';
export const newGroupCode = (rng = Math.random) => {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return `BCH-${Array.from({ length: 5 }, () => abc[Math.floor(rng() * abc.length)]).join('')}`;
};
export const validGroupCode = (v) => /^BCH-[A-Z0-9]{4,8}$/.test(String(v || ''));

const norm = (s) => String(s || '').trim().toLocaleLowerCase('el-GR').normalize('NFD').replace(/[̀-ͯ]/g, '');
const first = (s) => norm(s).split(/\s+/)[0] || '';

// records → [{ id, records, bride, kumpara, guests, weddingDate, groomName, color, format, guestsWanted, pool, surprise, noAlcohol, approved, pending }]
export function groupIntakes(records = []) {
  const map = new Map();
  for (const r of records) {
    if (!r || r.formType !== BACH_FORM_TYPE || r.rehearsal) continue;
    const id = r.bachGroup || `solo-${r.id}`;
    if (!map.has(id)) map.set(id, { id, records: [] });
    map.get(id).records.push(r);
  }
  return [...map.values()].map((g) => {
    const bride = g.records.find((r) => r.bachRole === 'bride') || null;
    const kumpara = g.records.find((r) => r.bachRole === 'kumpara') || null;
    const guests = g.records.filter((r) => r !== bride && r !== kumpara);
    const pickFirst = (k) => [bride, kumpara, ...guests].map((r) => r?.[k]).find((v) => v !== undefined && v !== null && v !== '');
    return {
      ...g,
      bride, kumpara, guests,
      brideName: bride?.name || kumpara?.brideName || '',
      weddingDate: pickFirst('weddingDate') || '',
      groomName: pickFirst('groomName') || '',
      color: kumpara?.bachColor || bride?.bachColor || pickFirst('bachColor') || '',
      format: kumpara?.bachFormat || bride?.bachFormat || 'quick',
      guestsWanted: Number(kumpara?.guestsWanted) || null,
      eventDate: kumpara?.eventDate || '',
      pool: kumpara?.venuePool ?? bride?.venuePool ?? null,
      surprise: !!kumpara?.surprise,
      noAlcohol: g.records.some((r) => r.noAlcohol),
      approved: g.records.filter((r) => r.approved).length,
      pending: g.records.filter((r) => !r.approved).length,
      latest: g.records.map((r) => Date.parse(r.created_date || r.submittedAt || '') || 0).reduce((a, b) => Math.max(a, b), 0),
    };
  }).sort((a, b) => b.latest - a.latest);
}

// Ποια παίκτρια της βραδιάς είναι ποια φόρμα (ίδιο όνομα, αλλιώς ίδιο μικρό όνομα).
export function matchRecord(players = [], rec) {
  if (!rec?.name) return null;
  return players.find((p) => norm(p.name) === norm(rec.name)) || players.find((p) => first(p.name) && first(p.name) === first(rec.name)) || null;
}

// Από την ομάδα στις ρυθμίσεις της μηχανής (initBach).
export function groupToConfig(group, players = []) {
  if (!group) return { limits: {}, secrets: [] };
  const limits = {};
  const secrets = [];
  for (const r of group.records) {
    const p = matchRecord(players, r);
    if (p) {
      limits[p.id] = {
        no: Array.isArray(r.limitsNo) ? r.limitsNo : [],
        text: r.limitsText || '',
        tickle: Number.isFinite(Number(r.ticklish)) ? Math.max(0, Math.min(4, Number(r.ticklish) - 1)) : 2,
        foot: Number(r.footSensitivity) || 3,
        noAlcohol: !!r.noAlcohol,
        relation: r.bachRole === 'bride' ? 'Νύφη' : r.relation || (r.bachRole === 'kumpara' ? 'Κουμπάρα' : ''),
        nail: r.nailColor || '',
        look: [r.outfit, r.shoes && `${r.shoes}${r.shoeSize ? ` (${r.shoeSize})` : ''}`, r.swimsuit && 'μαγιό', r.pajamas && `πιτζάμες: ${r.pajamas}`].filter(Boolean).join(' · '),
      };
    }
    if (r.bachRole !== 'bride') {
      for (const [i, text] of (Array.isArray(r.secrets) ? r.secrets : []).entries()) {
        if (typeof text === 'string' && text.trim()) secrets.push({ id: `${String(r.id).slice(-6)}_${i}`, text: text.trim(), by: p?.id || null, byName: r.name || '' });
      }
    }
  }
  const bridePlayer = matchRecord(players, group.bride) || players.find((p) => group.brideName && first(p.name) === first(group.brideName)) || null;
  const kumparaPlayer = matchRecord(players, group.kumpara);
  return {
    groupId: group.id, brideId: bridePlayer?.id || '', kumparaId: kumparaPlayer?.id || null,
    brideName: group.brideName || bridePlayer?.name || '', groomName: group.groomName || '', weddingDate: group.weddingDate || '',
    color: group.color || '', format: group.format || 'quick', limits, secrets,
  };
}
