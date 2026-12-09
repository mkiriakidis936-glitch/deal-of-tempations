// 13.4.0 · Αναφορά πρόβας: κείμενο που μπορείς να αντιγράψεις ή να κατεβάσεις όταν τελειώσει η πρόβα.
const fmt = (ms) => `${Math.floor(ms / 60000)}′${String(Math.floor((ms % 60000) / 1000)).padStart(2, '0')}″`;

export function buildRehearsalReport({ modeName = '', startedAt = 0, endedAt = 0, players = [], result = '', logCount = 0, missing = [], extras = [], date = new Date() } = {}) {
  const lines = [
    `ΑΝΑΦΟΡΑ ΠΡΟΒΑΣ — ${modeName}`,
    `Ημερομηνία: ${date.toLocaleString('el-GR')}`,
    `Διάρκεια: ${startedAt && endedAt ? fmt(Math.max(0, endedAt - startedAt)) : '—'}`,
    `Παίκτριες: ${players.length ? players.join(', ') : '—'}`,
    `Αποτέλεσμα: ${result || '—'}`,
    `Βήματα στο ημερολόγιο: ${logCount}`,
    '',
    // 29.1.0 · τι δοκιμάστηκε από τα νέα της 28/29
    ...(extras.length ? [`ΝΕΑ 28.0.0 / 29.0.0 (${extras.filter((r) => r.ok).length}/${extras.length} ΟΚ):`, ...extras.map((r) => `${r.ok ? '✅' : '⚠️'} ${r.label}${r.note ? ` — ${r.note}` : ''}`), ''] : []),
    missing.length ? `ΜΕΣΑ ΠΟΥ ΛΕΙΠΟΥΝ ΓΙΑ ΑΥΤΟ ΤΟ MODE (${missing.length}):` : 'ΜΕΣΑ: δεν λείπει τίποτα υποχρεωτικό ή προτεινόμενο.',
    ...missing.map((m) => `- ${m.label} → ${m.filename || '—'} [${m.need === 'required' ? 'υποχρεωτικό' : m.need === 'recommended' ? 'προτεινόμενο' : m.status === 'broken' ? 'χαλασμένο' : m.need}]`),
    '',
    'Σημείωση: η αναφορά δείχνει αν η βραδιά έφτασε στο τέλος και ποια αρχεία media λείπουν· δεν καταγράφει ποια βίντεο παίχτηκαν.',
  ];
  return lines.join('\n');
}

// Μόνο ό,τι αφορά το mode της πρόβας (ή είναι κοινό σε όλα) και θέλει προσοχή.
export function missingForMode(entries = [], modeId = '', needsAttention = () => false) {
  return entries.filter((e) => needsAttention(e) && (!e.modeId || e.modeId === modeId));
}
