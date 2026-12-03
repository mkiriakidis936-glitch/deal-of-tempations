#!/usr/bin/env node
// 16.0.0 · Νέα έκδοση με ασφάλεια: ΠΡΩΤΑ έλεγχοι, ΜΕΤΑ έκδοση.
//
//   npm run release -- patch "Τι άλλαξε, με λίγα λόγια"    (15.15.0 → 15.15.1: μικρές διορθώσεις)
//   npm run release -- minor "Τι άλλαξε, με λίγα λόγια"    (15.15.0 → 15.16.0: νέες δυνατότητες)
//   npm run release -- major "Τι άλλαξε, με λίγα λόγια"    (15.15.0 → 16.0.0: μεγάλη αλλαγή)
//
// Τι κάνει:
//   1. Τρέχει όλα τα tests και το lint. Αν κάτι αποτύχει, ΣΤΑΜΑΤΑ και δεν αλλάζει τίποτα.
//   2. Ανεβάζει τον αριθμό έκδοσης (package.json, package-lock.json).
//   3. Γράφει στην κορυφή του CHANGELOG την έκδοση, τον τίτλο και ποια μέρη άλλαξαν.
//      Αν έχεις γράψει ήδη εσύ «## X.Y.Z» στην κορυφή, το κρατά όπως είναι.
//   4. Κάνει commit με μήνυμα «vX.Y.Z — τίτλος» (όχι «OK») και ετικέτα (tag) vX.Y.Z.
// Μετά: git push && git push --tags
import { execSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [kind, ...titleParts] = process.argv.slice(2);
const title = titleParts.join(' ').trim();
const fail = (msg) => { console.error(`\n✖ ${msg}\n`); process.exit(1); };

if (!['patch', 'minor', 'major'].includes(kind) || !title) {
  fail('Χρήση: npm run release -- patch|minor|major "Τι άλλαξε"\n  π.χ. npm run release -- minor "Νέες φωτογραφίες ηπείρων"');
}
const run = (cmd, args) => spawnSync(cmd, args, { cwd: ROOT, stdio: 'inherit', shell: process.platform === 'win32' }).status === 0;
const git = (cmd) => execSync(`git ${cmd}`, { cwd: ROOT, encoding: 'utf8' }).trim();

let changed = '';
try { changed = git('status --porcelain'); } catch { fail('Δεν βρέθηκε git αποθετήριο.'); }

console.log('▶ 1/4 Tests…');
if (!run('npm', ['test', '--silent'])) fail('Κάποιο test απέτυχε. Η έκδοση ΔΕΝ έγινε — διόρθωσε και ξαναδοκίμασε.');
console.log('▶ 2/4 Lint…');
if (!run('npm', ['run', 'lint', '--silent'])) fail('Το lint βρήκε πρόβλημα. Η έκδοση ΔΕΝ έγινε (δοκίμασε: npm run lint:fix).');

console.log('▶ 3/4 Έκδοση & CHANGELOG…');
const pkgPath = path.join(ROOT, 'package.json');
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
const [maj, min, pat] = pkg.version.split('.').map(Number);
const next = kind === 'major' ? `${maj + 1}.0.0` : kind === 'minor' ? `${maj}.${min + 1}.0` : `${maj}.${min}.${pat + 1}`;
pkg.version = next;
fs.writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`);
const lockPath = path.join(ROOT, 'package-lock.json');
if (fs.existsSync(lockPath)) {
  const lock = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
  lock.version = next;
  if (lock.packages?.['']) lock.packages[''].version = next;
  fs.writeFileSync(lockPath, `${JSON.stringify(lock, null, 2)}\n`);
}

// Ποια μέρη της εφαρμογής άλλαξαν (από τα αρχεία), σε απλά λόγια.
const AREAS = [
  [/^server\//, 'Server'], [/^src\/pages\/Tablet|^src\/components\/tablet\//, 'Tablet'], [/^src\/pages\/TV|^src\/components\/tv\//, 'TV'],
  [/^src\/pages\/Play|ModeMobile|GirlsGames/, 'Κινητά (/play)'], [/^src\/pages\/Admin|^src\/components\/admin\//, 'Admin'],
  [/campaign|movie|Movie|ActCampaign|dond|wheel/i, 'Η Ταινία'], [/^src\/components\/three\/|three3d/, '3D'],
  [/^src\/pages\/(Site|Promo|PublicForms|ModeForm|MoviePage)|^src\/components\/site\//, 'Site & φόρμες'],
  [/^tests\/|^scripts\/e2e/, 'Tests'], [/\.css$|^src\/design\//, 'Design'],
];
const files = changed.split('\n').map((l) => l.slice(3).trim()).filter(Boolean);
const areas = [...new Set(files.flatMap((f) => AREAS.filter(([re]) => re.test(f)).map(([, a]) => a)))];
const clPath = path.join(ROOT, 'CHANGELOG.md');
let cl = fs.readFileSync(clPath, 'utf8');
const firstHeading = (cl.match(/^## (\d+\.\d+\.\d+)/m) || [])[1];
if (firstHeading !== next) {
  const entry = `## ${next} — ${title}\n\n- ${title}.\n${areas.length ? `- Μέρη που άλλαξαν: ${areas.join(', ')}.\n` : ''}\n`;
  cl = cl.replace(/^(# [^\n]*\n\n)/, `$1${entry}`);
  if (!cl.includes(`## ${next}`)) cl = `${entry}${cl}`;
  fs.writeFileSync(clPath, cl);
}

console.log('▶ 4/4 Commit & tag…');
git('add -A');
const msgFile = path.join(ROOT, '.git', 'RELEASE_MSG');
fs.writeFileSync(msgFile, `v${next} — ${title}\n\n${areas.length ? `Μέρη: ${areas.join(', ')}\n` : ''}`);
git(`commit -q -F "${msgFile}"`);
fs.rmSync(msgFile, { force: true });
git(`tag -a v${next} -m "v${next} — ${title.replace(/"/g, "'")}"`);
console.log(`\n✔ Έκδοση ${next} έτοιμη (tests ✓, lint ✓).\n  Ανέβασέ την: git push && git push --tags\n`);
