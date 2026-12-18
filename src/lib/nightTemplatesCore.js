// 32.5.0 · Πρότυπα βραδιάς: καθαρές συναρτήσεις (χωρίς server).
import * as T from './teamGames.js';

// Από τη βραδιά που παίζει τώρα (Tablet) → πρότυπο. Οι ομάδες κρατιούνται με τα ονόματα (τα id αλλάζουν κάθε βραδιά).
export function templateFromNight(cg = {}, players = [], name = '') {
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '';
  return {
    id: `tpl_${Date.now().toString(36)}`,
    name: String(name || '').trim().slice(0, 60) || 'Βραδιά',
    savedAt: Date.now(),
    plan: { ...(cg.plan?.studio ? { studio:true } : {}), format: cg.format || 'quick', miniFinale: !!cg.miniFinale, acts: (cg.plan?.acts || []).map((a) => ({ ...a })) },
    teamsByName: T.teamsOf(cg).map((t) => t.pids.map(nameOf).filter(Boolean)),
  };
}
// Από το «📅 Πρόγραμμα βραδιάς» (πριν την έναρξη) → πρότυπο.
export const templateFromPlan = (plan = {}, name = '') => ({ id: `tpl_${Date.now().toString(36)}`, name: String(name || '').trim().slice(0, 60) || 'Βραδιά', savedAt: Date.now(), plan: JSON.parse(JSON.stringify(plan)), teamsByName: plan.teamsByName || [] });
// Ομάδες του προτύπου πάνω στις παίκτριες της βραδιάς (με το όνομα· όσες δεν υπάρχουν, μένουν εκτός).
export function teamsFromNames(teamsByName = [], players = []) {
  const idOf = (n) => players.find((p) => String(p.name).trim().toLowerCase() === String(n).trim().toLowerCase())?.id;
  return teamsByName.map((g) => g.map(idOf).filter(Boolean)).filter((g) => g.length);
}

