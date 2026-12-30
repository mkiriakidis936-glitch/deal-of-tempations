// 28.0.0 · 🌍 Η ΤΑΙΝΙΑ · 11 · Διαδραστικός παγκόσμιος χάρτης των πέντε ηπείρων — όλα από τη βραδιά (cg).
import { CONTINENTS } from '../data/modes/campaignContent.js';
import { gamesOfContinent } from '../data/modes/continentGames.js';
import { currentAct, isJailed } from '../lib/campaignEngine.js';

export function mapInfo(cg = {}, players = []) {
  const act = cg?.status ? currentAct(cg) : null;
  const here = act && ['active', 'transition', 'standby'].includes(cg.status) ? act.continent : null;
  const done = Object.values(cg?.conquered || {}).filter(Boolean);
  const jailed = players.filter((p) => isJailed(cg, p.id)).map((p) => p.id);
  const warrants = players.filter((p) => cg?.players?.[p.id]?.flags?.warrant).map((p) => p.id);
  return CONTINENTS.filter((c) => c.id !== 'max_prison').map((c) => ({ // οι πέντε ήπειροι
    id: c.id, no: c.no, name: c.short,
    current: here === c.id,
    visits: done.filter((x) => x.continent === c.id).length,
    acts: done.filter((x) => x.continent === c.id),
    owner: cg?.mono?.owner?.[c.id] || null,
    // όσα καταγράφονται για τις παίκτριες (θέση, φυλακή, εντάλματα) αφορούν την ήπειρο όπου βρίσκεται η βραδιά
    pawns: here === c.id ? players.map((p) => p.id) : [],
    jailed: here === c.id ? jailed : [],
    warrants: here === c.id ? warrants : [],
    activities: gamesOfContinent(c.id).map((g) => g.title || g.name || g.id),
  }));
}
// Προσωπική πορεία μιας παίκτριας: πράξεις που ολοκληρώθηκαν, πού είναι τώρα, φυλακή, ένταλμα, ιδιοκτησίες.
export function personalPath(cg = {}, pid) {
  const done = Object.entries(cg?.conquered || {}).filter(([, x]) => x).map(([i, x]) => ({ act: Number(i) + 1, continent: x.continent, name: CONTINENTS.find((c) => c.id === x.continent)?.short || '', title: x.title || '', won: x.winner === pid }));
  const act = cg?.status ? currentAct(cg) : null;
  return {
    done,
    now: act ? CONTINENTS.find((c) => c.id === act.continent)?.short || '' : '',
    jailed: isJailed(cg, pid),
    warrant: !!cg?.players?.[pid]?.flags?.warrant,
    owned: Object.entries(cg?.mono?.owner || {}).filter(([, o]) => o === pid).map(([c]) => CONTINENTS.find((x) => x.id === c)?.short || c),
  };
}
export const mapOnTv = (cg) => !!cg?.wmap28;
export const toggleMapTv = (cg, on) => ({ ...cg, wmap28: on ? { at: Date.now() } : null });
