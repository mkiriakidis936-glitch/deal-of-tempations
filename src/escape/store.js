// 22.0.0 · Αποθηκευμένα Escape Rooms (overrides.escapeRooms) — φορτώνονται μαζί με τις υπόλοιπες ρυθμίσεις.
let rooms = [];
export function setEscapeRooms(list) { rooms = Array.isArray(list) ? list : []; }
export const escapeRooms = () => rooms;
export const escapeRoom = (id) => rooms.find((r) => r.id === id) || null;
// 22.1.0 · Σύνδεση Escape με το υπάρχον DEAL (overrides.escapeLinks)
let links = {};
export function setEscapeLinks(o) { links = o && typeof o === 'object' ? o : {}; }
export const escapeLinks = () => links;
