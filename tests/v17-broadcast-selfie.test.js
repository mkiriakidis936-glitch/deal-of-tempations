import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { syncSelfies, selfieById, selfieByName } from '../src/lib/selfies.js';

const read = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8');

test('17.0.0 · selfies: μόνο ασφαλή /media/selfie-*.jpg, αναζήτηση με id και όνομα', () => {
  syncSelfies({ players: [{ id: 'a', name: 'Μαρία' }, { id: 'b', name: 'Ελένη' }], selfies: { a: '/media/selfie-ABC-a-1.jpg', b: 'https://evil.example/x.jpg' } });
  assert.equal(selfieById('a'), '/media/selfie-ABC-a-1.jpg');
  assert.equal(selfieByName(' μαρία '), '/media/selfie-ABC-a-1.jpg');
  assert.equal(selfieById('b'), '');
  syncSelfies({ players: [], selfies: {} });
  assert.equal(selfieById('a'), '');
});

test('17.0.0 · server: selfie μόνο JPEG ≤300KB, μόνο παίκτρια της παρτίδας με PIN, εκτός βιβλιοθήκης', () => {
  const s = read('../server/entities.js');
  assert.match(s, /r\.post\('\/selfie'/);
  assert.match(s, /buf\.length > 300_000/);
  assert.match(s, /buf\[0\] !== 0xFF \|\| buf\[1\] !== 0xD8/);
  assert.match(s, /pinOk\(state, playerId, pin\)/);
  assert.match(read('../server/media.js'), /!n\.startsWith\('selfie-'\)/);
});

test('17.0.0 · TV broadcast: ζωντανό φόντο, ΕΚΤΑΚΤΟ, μετάβαση, πλήρης οθόνη· selfie σε βάθρο/ταμπλό/avatar', () => {
  const tv = read('../src/components/modes/CampaignTV.jsx');
  assert.match(tv, /<BroadcastLayer /);
  assert.match(tv, /<StudioCanvas>/); // 18.0.0 · στούντιο αντί για φωτογραφίες-φόντο
  const bk = read('../src/components/modes/BroadcastKit.jsx');
  for (const k of ['export function LivingBackdrop', 'export function NewsFlash', 'export function Stinger', 'prefers-reduced-motion']) assert.ok(bk.includes(k), k);
  assert.match(read('../src/app.css'), /\.dot-tv-shell \.dot-tv-stage\.p-0 \{ max-width: none !important; \}/);
  assert.match(read('../src/components/modes/ShowKit.jsx'), /selfieById\(p\.id\)/);
  assert.match(read('../src/components/modes/MovieGameUI.jsx'), /selfieByName\(name\)/);
  assert.match(read('../src/components/three/scenes/dungeonBoard.js'), /data\.photos\?\.\[id\]/);
  assert.match(read('../src/components/modes/ModeMobile.jsx'), /<SelfieCard /);
});

test('17.0.0 · φινάλε: αφίσα ταινίας στην TV (12″–42″) και αφίσα για Instagram στο κινητό', () => {
  const tv = read('../src/components/modes/CampaignTV.jsx');
  assert.match(tv, /now - cg\.finaleAt > 12000 && now - cg\.finaleAt <= 42000/);
  assert.match(tv, /<FinalePoster /);
  const fp = read('../src/components/modes/FinalePoster.jsx');
  assert.match(fp, /seen\.has\(b\.id\)/); // ένα βραβείο ανά κατηγορία
  assert.match(read('../src/components/modes/CampaignMobile.jsx'), /<PosterButton /);
  assert.match(read('../src/lib/posterImage.js'), /const W = 1080; const H = 1350;/);
});

test('17.1.0 · αντιδράσεις (SSE, χωρίς βάση) & προβλέψεις (χωρίς πόντους) · κινήσεις ενεργές παρά το «iOS flat layer»', () => {
  const s = read('../server/entities.js');
  assert.match(s, /r\.post\('\/react'/);
  assert.match(s, /now - prev\.at < 600/);
  assert.match(s, /event: react/);
  assert.match(s, /r\.post\('\/bet'/);
  assert.match(s, /tr\.pid === playerId/); // η ίδια δεν μαντεύει για τον εαυτό της
  assert.doesNotMatch(s.slice(s.indexOf("r.post('/bet'"), s.indexOf("r.post('/bet'") + 3000), /applyDelta|points/);
  assert.match(read('../src/api/apiClient.js'), /addEventListener\('react'/);
  const m = read('../src/design/game-motion.css');
  for (const k of ['.bc-kb.a', '.bc-flash', '.bc-stinger .bar', '.bc-drop', '.fp-env', '.dnd-case.is-opening']) assert.ok(m.includes(k), k);
  const mm = read('../src/components/modes/ModeMobile.jsx');
  assert.match(mm, /<ReactionBar /); assert.match(mm, /<BetCard /);
});

test('17.2.0 · Admin: 3 βήματα + ζωντανή TV, 5 ενότητες, κάδρο/zoom ανά φωτογραφία · Tablet: πιλότος σε πρώτο πλάνο', () => {
  // 22.0.0 · το «Βραδιά σε 3 βήματα» έγινε η σελίδα «Απόψε» του νέου Admin (TV, Tablet, κινητά με QR)
  const tp = read('../src/components/admin2/TonightPage.jsx');
  assert.match(tp, /withCode\('\/tv'\)/); assert.match(tp, /QRCodeSVG/);
  const ad = read('../src/pages/Admin.jsx');
  for (const g of ["label: 'Απόψε'", "label: 'Παίκτριες'", "label: 'Παιχνίδι'", "label: 'Φωτογραφίες'", "label: 'Site & Φόρμες'", "label: 'Σύστημα'"]) assert.ok(ad.includes(g), g); // 22.0.0 · νέο Admin, 6 ενότητες
  assert.match(read('../src/components/admin/FocalEditor.jsx'), /libraryFocalPoints/);
  assert.match(read('../src/components/shared/SmartImg.jsx'), /f\.custom \? false/);
  assert.match(read('../src/components/modes/ActCampaign.jsx'), /role="switch" aria-checked=\{autoOn\}/);
});
