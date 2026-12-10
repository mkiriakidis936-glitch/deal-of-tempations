// 32.4.0 · Release 3.0 Beta 4 · 🃏 Κάρτες-συλλογή: κάθε δοκιμασία που ολοκληρώνεται (νίκη) ξεκλειδώνει την κάρτα της
// στο κινητό. Όποια μαζέψει ολόκληρη σειρά παίρνει μπόνους.
export const SERIES_BONUS = { points: 5 };
export const SERIES = [
  { id: 'bare', icon: '👟', title: 'Ξυπόλητες', cards: ['shoe', 'sock', 'flipflops', 'nightsock'] },
  { id: 'ties', icon: '🪢', title: 'Δεσίματα', cards: ['cuffs', 'feettie', 'toetie', 'hogtie', 'x_double', 'x_eagle'] },
  { id: 'balance', icon: '🩰', title: 'Ισορροπία', cards: ['onefoot', 'tiptoe', 'bounddance', 'x_tiptoe', 'x_frog', 'x_suspense', 'x_tpose'] },
  { id: 'tickle', icon: '🪶', title: 'Γαργάλημα', cards: ['tickle', 'x_gauntlet', 'x_chairzap', 'x_chair'] },
  { id: 'special', icon: '🎭', title: 'Ειδικές', cards: ['mask', 'x_silence', 'x_oath', 'x_wire', 'x_prison'] },
  { id: 'team', icon: '👥', title: 'Ομαδικές', cards: ['k1', 'k2', 'k3', 'k4', 'k5', 'k6', 'k7', 'k8'] },
];
export const seriesOfCard = (id) => SERIES.find((s) => s.cards.includes(id)) || null;
