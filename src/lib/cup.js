// 34.8.0 · Πρωτάθλημα νοκ άουτ (ατομικό ή σε ζευγάρια).
export const roundName = (matches) => (matches === 1 ? 'Τελικός' : matches === 2 ? 'Ημιτελικοί' : 'Προκριματικοί');

function shuffle(list, rnd) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
// Όποια μένει χωρίς αντίπαλο (bye) προκρίνεται αμέσως.
const match = (a, b) => ({ a, b, winner: b === null ? a : null });

export function createCup(players, { pairs = false, size: teamSize = pairs ? 2 : 1, rnd = Math.random } = {}) {
  const names = shuffle(players.map((p) => p.name), rnd);
  // Όσες περισσεύουν μοιράζονται στις ομάδες, ώστε καμία να μη μένει μόνη.
  const count = Math.max(1, Math.floor(names.length / teamSize));
  const teams = teamSize === 1 ? names : Array.from({ length: count }, (_, t) => names.filter((_, i) => i % count === t).join(' & '));
  if (teams.length < 2) return null;
  const size = 2 ** Math.ceil(Math.log2(teams.length));
  const byes = size - teams.length;
  const first = [];
  let i = 0;
  for (let m = 0; m < size / 2; m++) first.push(match(teams[i++], m < byes ? null : teams[i++]));
  return advance({ rounds: [first], champion: null });
}

function advance(cup) {
  let { rounds, champion } = cup;
  const last = rounds.at(-1);
  if (last.every((m) => m.winner)) {
    if (last.length === 1) champion = last[0].winner;
    else {
      const next = [];
      for (let i = 0; i < last.length; i += 2) next.push(match(last[i].winner, last[i + 1].winner));
      rounds = [...rounds, next];
    }
  }
  return { rounds, champion };
}

export function setWinner(cup, index, name) {
  const last = cup.rounds.at(-1);
  const m = last[index];
  if (!m || cup.champion || m.winner || ![m.a, m.b].includes(name)) return cup;
  return advance({ ...cup, rounds: [...cup.rounds.slice(0, -1), last.map((x, i) => (i === index ? { ...x, winner: name } : x))] });
}
