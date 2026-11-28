import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// 13.0.1 · Ο server συγχωνεύει αντικείμενα: ένα κενό {} ΔΕΝ σβήνει τις παλιές ψήφους, μόνο το null.
// Κάθε νέα ψηφοφορία/δημοπρασία πρέπει να ξεκινά με null, αλλιώς κρατά τις ψήφους της προηγούμενης.
const FILES = [
  'src/components/tablet/JuryTrial.jsx',
  'src/components/tablet/LastWish.jsx',
  'src/components/tablet/FinalDeal.jsx',
  'src/components/shared/HighStakesPanel.jsx',
  'src/components/modes/ActVilla.jsx',
  'src/components/shared/MobileVotePanel.jsx',
  'src/components/tablet/GrandJuryControl.jsx',
  'src/lib/boardEngine.js',
];

test('νέες ψηφοφορίες ξεκινούν με null (όχι {}) ώστε να σβήνουν οι παλιές ψήφοι', () => {
  for (const f of FILES) {
    const src = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
    assert.doesNotMatch(src, /\b(\w*[vV]otes|bids|completed|answers|miniGame\w+): \{\}/, `${f}: χρησιμοποίησε null αντί για {}`);
  }
});
