// 21.0.0 · THE WORLD OF TEMPATIONS · ρυθμίσεις κόσμου (World Designer) και κατόψεις βίλας (Villa Map 3D).
// Αποθήκευση: overrides.world. Η σειρά των πράξεων και οι μεταβάσεις του παιχνιδιού δεν αλλάζουν — ο κόσμος τις απεικονίζει.
import { CONTINENTS } from '@/data/modes/campaignContent';
import { REGION_CENTER } from '@/data/modes/worldShapes';
import { onSetting } from '@/lib/settingsBus'; // 25.0.0

export const VIEWS = [['world', 'World View'], ['continent', 'Continent View'], ['location', 'Location View']];
export const ROUTE_STYLES = [['fly', 'Πτήση κάμερας'], ['line', 'Χρυσή διαδρομή'], ['jump', 'Άμεση μετάβαση']];
export const SHAPES = [['rect', 'Ορθογώνιο'], ['l', 'Σχήμα Γ'], ['round', 'Οβάλ']];
export const POINT_KINDS = [['entry', '🚪 Είσοδος'], ['activity', '🎯 Δραστηριότητα'], ['tv', '📺 Τηλεόραση'], ['code', '🔳 QR / NFC']];

// Θέσεις ηπείρων: από τις ίδιες συντεταγμένες του υπάρχοντος χάρτη (1000×480).
export const defaultRegions = () => Object.fromEntries(CONTINENTS.map((c) => {
  const [x, y] = REGION_CENTER[c.region] || [500, 240];
  return [c.id, { x, y, photo: '', buildings: [], points: [], games: [] }];
}));
export const WORLD_DEFAULTS = {
  enabled: false, travel: true, style: 'fly', travelMs: 9000, camera: { tilt: 55, height: 1, spin: 0 },
  regions: {}, plans: [], plan: '',
};
let current = { ...WORLD_DEFAULTS };
export function setWorld(o) { current = { ...WORLD_DEFAULTS, ...(o || {}), camera: { ...WORLD_DEFAULTS.camera, ...(o?.camera || {}) } }; }
export const world = () => current;
export const regionOf = (cfg, id) => ({ ...(defaultRegions()[id] || { x: 500, y: 240, photo: '', buildings: [], points: [], games: [] }), ...(cfg.regions?.[id] || {}) });

// ---- Κατόψεις βίλας: μόνο ό,τι ορίζει η διοργανώτρια. Καμία αυτόματη πισίνα/κήπος/ταράτσα. ----
export const newPlan = (name = 'Νέα βίλα') => ({ id: 'pl' + Date.now().toString(36), name, floors: [{ id: 'f0', name: 'Ισόγειο' }], rooms: [], links: [] });
export const newRoom = (floor, n) => ({ id: 'r' + Date.now().toString(36) + n, floor, name: `Χώρος ${n}`, shape: 'rect', x: 40 + (n % 4) * 230, y: 40 + Math.floor(n / 4) * 170, w: 210, h: 150, zone: '', photo: '', points: [] });
export const activePlan = (cfg = current) => (cfg.plans || []).find((p) => p.id === cfg.plan) || null;
export const roomsOn = (plan, floor) => (plan?.rooms || []).filter((r) => r.floor === floor);
export const shapePath = (r) => {
  if (r.shape === 'l') { const a = r.w * 0.55, b = r.h * 0.5; return `M${r.x},${r.y}h${r.w}v${b}h${-(r.w - a)}v${r.h - b}h${-a}z`; }
  if (r.shape === 'round') return `M${r.x + r.w / 2},${r.y}a${r.w / 2},${r.h / 2} 0 1,0 0.01,0z`;
  return `M${r.x},${r.y}h${r.w}v${r.h}h${-r.w}z`;
};
export const center = (r) => [r.x + r.w / 2, r.y + r.h / 2];

onSetting('world', setWorld); // 25.0.0
