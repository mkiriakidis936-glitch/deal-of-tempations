import React, { useEffect, useMemo, useRef, useState } from 'react';
import { uploadMedia, getMediaStorage, deleteMedia } from '@/lib/media';
import { playSoundFile } from '@/lib/gameSounds';
import { sfx, tvSfx } from '@/lib/modeKit';
import { IMAGE_ACCEPT, VIDEO_ACCEPT, MEDIA_ACCEPT, mediaKindOf } from '@/lib/mediaKind';
import { stripPrefix } from '@/lib/autoLink';
import { photoKey, photoMatcher } from '@/lib/photoMatch';
import { expectedShape, readDims, shapeFits, shapeOf, SHAPE_LABEL, sharedUrls, promptOf, PROMPT_FILES } from '@/lib/mediaShape'; // 24.1.0
import { nameKey, setGallerySlot, galleryTargetOf, galleryTargetOfLibrary, placeInGallery, pickLightest, unusedSummary, staleDuplicates } from '@/lib/mediaManifestCore';
import { filesFromZip, skipPath, baseName } from '@/lib/bundleImport';
import { PHOTO_SPOT_IDS } from '@/data/mediaSlots';
import {
  buildMediaManifest, manifestSummary, manifestText, needsAttention,
  SURFACE_LABELS, SURFACE_ORDER, isSoundEntry, STATUS_LABELS,
} from '@/lib/mediaManifest';
import MediaSlotPreview from '@/components/admin/MediaSlotPreview';
import { withHistory, HISTORY_KEY } from '@/lib/photoThemes'; // 25.0.0 · ιστορικό θέσης και στον Χάρτη
import { summerName } from '@/lib/season'; // 23.3.0
import { asSummer, bundleLayers } from '@/lib/bundleLayers'; // 26.1.1 · «…_summer» → ☀️ Καλοκαιρινές από όποια σελίδα
import { partnerOf, shownName, copyableName, NO_PROMPT, noPrompt } from '@/lib/mediaShape'; // 25.0.0 · 25.0.1

// Admin → Φωτογραφίες & βίντεο → 🧭 Χάρτης & έλεγχος
// ΟΛΕΣ οι θέσεις media: τι όνομα θέλει το αρχείο, πού εμφανίζεται, αν υπάρχει ή λείπει.
// Ανέβασμα απευθείας σε κάθε θέση, αυτόματη σύνδεση από τη βιβλιοθήκη και TXT με όλα τα ονόματα.

const STATUS_TONE = {
  ok: 'bg-[#30D158]/15 text-[#7BE495]',
  default: 'bg-[color:color-mix(in_srgb,var(--pg-e8c26b,#E8C26B)_15%,transparent)] text-[color:var(--pg-f7e3a8,#F7E3A8)]',
  missing: 'bg-[#FF453A]/15 text-[#FF8A80]',
  broken: 'bg-[#FF9F0A]/20 text-[#FFC266]',
  inactive: 'bg-white/5 text-white/40',
};
const NEED_TONE = { required: 'text-[#FF8A80]', recommended: 'text-[color:var(--pg-f7e3a8,#F7E3A8)]', optional: 'text-white/55', inactive: 'text-white/35' };

// Γράφει ένα url (ή '' για αφαίρεση) στη σωστή θέση των ρυθμίσεων media.
// 15.0.0 · Μετρητές ανά καρτέλα (ομάδα) με το φίλτρο οθόνης. «Λείπει» = κενή ή σβησμένη θέση.
// 15.4.0 · Φωτογραφία που χρειάζεται: εικόνα (όχι βίντεο/ήχος), σε χρήση, υποχρεωτική ή προτεινόμενη.
export const isNeededPhoto = (e) => e.need !== 'inactive' && ['required', 'recommended'].includes(e.need)
  && !['video', 'audio'].includes(e.kind) && !/\.(mp4|mov|m4v|webm|mp3|wav|m4a)$/i.test(e.filename || '');

export function groupCounts(entries, groupId = 'all', surface = 'all') {
  const sound = (e) => e.group === 'sounds' || e.kind === 'audio' || !!e.builtinSound; // 27.0.1 · οι ήχοι δεν μετράνε πουθενά
  const live = entries.filter((e) => e.need !== 'inactive' && !sound(e) && (groupId === 'all' || e.group === groupId) && (surface === 'all' || e.surfaces.includes(surface)));
  const missingList = live.filter((e) => (e.status === 'missing' || e.status === 'broken'));
  return {
    total: live.length,
    uploaded: live.filter((e) => e.status === 'ok').length,
    builtIn: live.filter((e) => e.status === 'default').length,
    missing: missingList.length,
    needed: missingList.filter((e) => e.status === 'broken' || e.need === 'required' || e.need === 'recommended').length,
  };
}

export function setEntryValue(ov, entry, url) {
  const next = { ...ov };
  if (entry.galleryId) {
    next[entry.galleryId] = setGallerySlot(ov[entry.galleryId], entry.galleryIndex, url);
  } else if (entry.group === 'scenes') {
    const map = { ...(ov.sceneLibrary || {}) };
    const id = entry.id.slice(6);
    if (url) map[id] = url; else delete map[id];
    next.sceneLibrary = map;
  } else if (entry.group === 'sounds') {
    const map = { ...(ov.gameSounds || {}) };
    const id = entry.id.slice(6);
    if (url) map[id] = url; else delete map[id];
    next.gameSounds = map;
  } else if (entry.modeId) {
    const modeMedia = { ...(ov.modeMedia || {}) };
    const saved = { ...(modeMedia[entry.modeId] || {}) };
    const field = entry.field;
    if (field.startsWith('section:')) {
      const id = field.slice(8);
      const sections = [...(Array.isArray(saved.sections) ? saved.sections : [])];
      const at = sections.findIndex((item) => item?.id === id);
      if (at === -1) sections.push({ id, image: url }); else sections[at] = { ...sections[at], image: url };
      saved.sections = sections;
    } else if (field.startsWith('gallery:')) {
      const gallery = Array.from({ length: 6 }, (_, i) => saved.gallery?.[i] || '');
      gallery[Number(field.slice(8))] = url;
      saved.gallery = gallery;
    } else {
      saved[field] = url;
      if (field === 'cover') saved.coverCleared = !url;
    }
    modeMedia[entry.modeId] = saved;
    next.modeMedia = modeMedia;
  } else {
    // Σταθερές θέσεις (Site, φόρμες, Promo, TV)
    next[entry.id] = url || undefined;
    const empty = new Set(ov.emptySlots || []);
    if (url) empty.delete(entry.id);
    else if (PHOTO_SPOT_IDS.includes(entry.id)) empty.add(entry.id);
    next.emptySlots = [...empty];
  }
  return next;
}

const acceptFor = (entry) => entry.kind === 'video' ? VIDEO_ACCEPT : entry.kind === 'audio' ? 'audio/*,.mp3,.wav,.ogg,.m4a,.aac' : entry.kind === 'image/video' ? `${IMAGE_ACCEPT},${VIDEO_ACCEPT}` : IMAGE_ACCEPT;
const kindMatches = (entry, fileKind) => entry.kind === 'video' ? fileKind === 'video'
  : entry.kind === 'audio' ? fileKind === 'audio'
    : entry.kind === 'image/video' ? ['image', 'graphic', 'video'].includes(fileKind)
      : ['image', 'graphic'].includes(fileKind);
// 13.4.0 · ίδιο κλειδί παντού (αγνοεί αρίθμηση «01_», «E3.», «1.» μπροστά στο όνομα).
const keyOf = (filename) => nameKey(filename)==='file' ? 'unicode:'+photoKey(filename) : nameKey(filename);

// 24.1.0 · μικρογραφία αρχείου που δεν έχει ανέβει ακόμα
function PendingThumb({ file }) {
  const [u, setU] = useState('');
  useEffect(() => { const x = URL.createObjectURL(file); setU(x); return () => URL.revokeObjectURL(x); }, [file]);
  return u ? <img src={u} alt="νέα" data-fit="cover" className="h-16 w-16 rounded-lg bg-black object-contain" /> : null;
}

function download(name, text) {
  const blob = new Blob([`﻿${text}`], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

// 25.0.0 · Κάθε αλλαγή θέσης από τον Χάρτη κρατά την προηγούμενη στο ιστορικό (ίδιο με το «📸 Ανά θέμα»).
const setVal = (ov, entry, url) => setEntryValue(withHistory(ov, entry, url), entry, url);

export default function AdminMediaMap({ ov = {}, library = [], onSave, onRefresh, busy: parentBusy = false, initialQ = '', layer = 'winter', other = null, initialPfile = '', fullOv = ov, onSaveFull = onSave }) {
  const [surface, setSurface] = useState('all');
  // 13.3.0 · από προεπιλογή ΟΛΕΣ οι θέσεις σε χρήση (και όσες έχουν ήδη αρχείο), για να βλέπεις τι μπήκε πού.
  // 15.8.0 · από προεπιλογή ΜΟΝΟ ό,τι πραγματικά λείπει και χρειάζεται (φωτογραφίες & σχετικά media).
  const [status, setStatus] = useState('live'); // 25.0.1 · από «📋 Τι λείπει» ανοίγει στα «λείπουν» (παρακάτω): // 21.0.4 · από την αρχή ΟΛΕΣ οι θέσεις (και οι προαιρετικές)
  const [preview, setPreview] = useState(null);
  const [group, setGroup] = useState('all');
  const [q, setQ] = useState(initialQ || ''); // 33.3.0 · από την αναζήτηση του Admin
  const [view, setView] = useState('grid'); // 5.1.4 · Πλέγμα / Λίστα
  const [drag, setDrag] = useState(false); // 5.1.4 · σύρσιμο αρχείων
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState(null);
  const [pending, setPending] = useState(null); // 33.3.0 · έλεγχος πριν το μαζικό ανέβασμα
  const input = useRef(null);
  const target = useRef(null);
  const bundleInput = useRef(null);
  const folderInput = useRef(null);
  const [report, setReport] = useState('');
  const [pfile, setPfile] = useState(initialPfile || 'all');
  useEffect(() => { if (initialPfile) setStatus('missing'); }, [initialPfile]); // 25.0.1 // 24.1.0 · φίλτρο αρχείου prompts (έκδοση)
  const [compare, setCompare] = useState(null); // 24.1.0 · Πριν / Μετά: { entry, oldUrl, newUrl, name }
  const [keepOld, setKeepOld] = useState([]); // 24.1.0 · ονόματα αρχείων που ΔΕΝ αντικαθιστούν (μαζικό)
  const [allowWrong, setAllowWrong] = useState(false); // 24.1.0 · ανέβασμα και όσων έχουν λάθος σχήμα
  const [libPick, setLibPick] = useState(null); const [libQ, setLibQ] = useState(''); const [suggest, setSuggest] = useState(null); // 25.0.0
  const [unusedOpen, setUnusedOpen] = useState(false); const [unusedSel, setUnusedSel] = useState([]); // 24.1.0

  // 23.3.0 · Καλοκαίρι: ίδιες θέσεις, ονόματα αρχείων «…_summer.jpg» / «…_summer_16x9.jpg» για την Αυτόματη σύνδεση.
  const entries = useMemo(() => { const list = buildMediaManifest(ov, library); return layer === 'summer' ? list.map((e) => (e.filename ? { ...e, filename: summerName(e.filename), ...(e.status === 'default' ? { url: '', status: 'missing' } : {}) } : e)) : list; /* 25.0.0 · στις καλοκαιρινές η ενσωματωμένη χειμερινή δεν μετράει: «Λείπει» */ }, [ov, library, layer]);
  const sum = useMemo(() => manifestSummary(entries), [entries]);
  const shared = useMemo(() => sharedUrls(entries), [entries]); // 24.1.0 · ίδια φωτογραφία σε πολλές θέσεις
  const pfiles = useMemo(() => PROMPT_FILES.filter((f) => entries.some((e) => promptOf(e.filename)?.file === f)), [entries]);
  const groups = useMemo(() => {
    const out = [];
    for (const e of entries) if (!out.some((g) => g.id === e.group)) out.push({ id: e.group, label: e.groupLabel });
    return out;
  }, [entries]);

  // Εικόνες καρτών (προαιρετικές): πόσες κάρτες έχουν εικόνα, ανά λίστα.
  // 6.0.0 · έφυγε ο έλεγχος «Εικόνες καρτών» παλιών modes: έκανε 1 κλήση στον server ανά κατηγορία χωρίς να φαίνεται πουθενά

  const shown = entries.filter((e) => {
    if (surface !== 'all' && !e.surfaces.includes(surface)) return false;
    if (group !== 'all' && e.group !== group) return false;
    if (status === 'attention' && !needsAttention(e)) return false;
    // 15.0.0 · «Λείπουν» = και οι θέσεις που δείχνουν σε σβησμένο αρχείο (πριν κρύβονταν και η λίστα έβγαινε άδεια).
    // 25.0.1 · από «📋 Τι λείπει»: μετρά ως «λείπει» και η παλιά ενσωματωμένη, άρα φαίνεται και εδώ (ίδιος αριθμός).
    const oldCounted = initialPfile && pfile === initialPfile && e.status === 'default' && e.need !== 'inactive';
    if (status === 'missing' && isSoundEntry(e)) return false; // 27.0.1 · ήχοι όχι στα «λείπουν»
    if (!oldCounted && status === 'missing' && !(['missing', 'broken'].includes(e.status) && e.need !== 'inactive')) return false;
    if (status === 'ok' && !['ok', 'default'].includes(e.status)) return false;
    if (status === 'old' && (e.status !== 'default' || isSoundEntry(e))) return false; // 25.0.0 · μόνο οι παλιές ενσωματωμένες
    // 21.0.4 · «Όλες οι θέσεις» = ΟΛΕΣ (και όσες δεν χρησιμοποιούνται πια, σε αχνό χρώμα)
    // 15.4.0 · μόνο οι φωτογραφίες που χρειάζεται το παιχνίδι (χωρίς βίντεο/ήχους/αχρησιμοποίητα)
    if (status === 'photos' && !isNeededPhoto(e)) return false;
    if (status === 'shared' && !shared.has(e.url)) return false; // 24.1.0
    if (pfile === NO_PROMPT ? !noPrompt(e, layer) : pfile !== 'all' && promptOf(e.filename)?.file !== pfile) return false; // 24.1.0
    const needle = q.trim().toLowerCase();
    if (needle && !`${e.label} ${e.filename} ${e.groupLabel} ${e.where}`.toLowerCase().includes(needle)) return false;
    return true;
  });

  const run = async (id, fn, ok) => {
    setBusy(id); setMsg(null);
    try { await fn(); if (ok) setMsg({ ok: true, text: ok }); }
    catch (e) { setMsg({ ok: false, text: e.message || 'Απέτυχε.' }); }
    finally { setBusy(''); }
  };

  const pick = (entry) => { target.current = entry; if (input.current) { input.current.accept = acceptFor(entry); input.current.click(); } };
  const onFile = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    const entry = target.current;
    if (!file || !entry) return;
    run(entry.id, async () => {
      // 24.1.0 · Έλεγχος σχήματος πριν ανέβει
      const want = expectedShape(entry, entries);
      if (want) { const d = await readDims(file); if (!shapeFits(d, want) && !window.confirm(`Η φωτογραφία είναι ${d.w}×${d.h} (${shapeOf(d) === 'wide' ? 'οριζόντια' : shapeOf(d) === 'tall' ? 'κάθετη' : 'τετράγωνη'}), αλλά η θέση «${entry.label}» θέλει ${SHAPE_LABEL[want]}. Να ανέβει παρ' όλα αυτά;`)) throw new Error('Ακυρώθηκε: λάθος σχήμα φωτογραφίας.'); }
      const uploaded = await uploadMedia(file);
      if (!uploaded?.url) throw new Error('Ο server δεν επέστρεψε σύνδεσμο.');
      if (!kindMatches(entry, mediaKindOf(uploaded.url))) throw new Error(`Λάθος τύπος αρχείου για «${entry.label}».`);
      // 24.1.0 · Πριν / Μετά: γεμάτη θέση → διαλέγεις ποια μένει
      if (entry.url && entry.status === 'ok') { setCompare({ entry, oldUrl: entry.url, newUrl: uploaded.url, name: uploaded.name || '' }); return; }
      await onSave(setVal(ov, entry, uploaded.url));
      const mate = partnerOf(entry, entries); if (mate && !mate.url) setSuggest(mate); // 25.0.0 · πρόταση για το ζευγάρι
      await onRefresh?.();
    }, `Ανέβηκε στη θέση «${entry.label}» ✓`);
  };
  const clear = (entry) => {
    if (!window.confirm(`Αφαίρεση του αρχείου από τη θέση «${entry.label}»; (Το αρχείο μένει στη βιβλιοθήκη.)`)) return;
    run(entry.id, () => onSave(setVal(ov, entry, '')), 'Η θέση άδειασε ✓');
  };

  // Αυτόματη σύνδεση: κάθε αρχείο της βιβλιοθήκης με όνομα ίδιο με μιας θέσης μπαίνει εκεί (μόνο σε κενές θέσεις).
  const autoLink = (overwrite = false) => run('autolink', async () => {
    const byKey = new Map();
    for (const f of library) {
      const k = nameKey(stripPrefix(f.name));
      if (!byKey.has(k)) byKey.set(k, []);
      byKey.get(k).push(f);
    }
    let next = ov; let linked = 0; let skipped = 0;
    for (const e of entries) {
      const hits = [e.filename, ...(e.aliases || [])].flatMap((name) => byKey.get(keyOf(name)) || []).filter((f) => kindMatches(e, f.kind));
      if (!hits.length) continue;
      const newest = [...hits].sort((a, b) => (b.modified || 0) - (a.modified || 0))[0];
      // 20.0.0 · γεμάτη θέση: αλλάζει μόνο αν το αρχείο της είναι ΠΑΛΙΟΤΕΡΗ εκδοχή του ίδιου ονόματος
      const cur = library.find((f) => f.url === e.url);
      const olderSame = cur && cur.url !== newest.url && hits.some((h) => h.url === cur.url) && (Number(cur.modified) || 0) < (Number(newest.modified) || 0);
      if (!overwrite && e.status === 'ok' && !olderSame) { skipped += 1; continue; }
      if (newest.url === e.url) continue;
      next = setVal(next, e, newest.url);
      linked += 1;
    }
    // 14.0.0 · Γκαλερί Site: heist_01–12 / pajama_01–12 στη θέση με τον ίδιο αριθμό (το νεότερο αρχείο κερδίζει).
    const newestFirst = [...library].filter((f) => ['image', 'graphic'].includes(f.kind)).sort((a, b) => (b.modified || 0) - (a.modified || 0));
    const taken = new Set();
    for (const f of newestFirst) {
      const t = galleryTargetOfLibrary(f.name);
      if (!t || taken.has(`${t.gallery}:${t.index}`)) continue;
      taken.add(`${t.gallery}:${t.index}`);
      const current = Array.isArray(next[t.gallery]) ? next[t.gallery][t.index] : '';
      if (current === f.url) continue; // ήδη εκεί
      const placed = placeInGallery(next[t.gallery], t.index, f.url, overwrite);
      if (placed.changed) { next = { ...next, [t.gallery]: placed.list }; linked += 1; } else skipped += 1;
    }
    if (!linked) throw new Error(skipped ? `Βρέθηκαν ${skipped} αρχεία, αλλά οι θέσεις τους είναι ήδη γεμάτες.` : 'Δεν βρέθηκε αρχείο με όνομα θέσης. Ονόμασε τα αρχεία όπως στο TXT και ανέβασέ τα στη Βιβλιοθήκη.');
    await onSave(next);
    setMsg({ ok: true, text: `Αυτόματη σύνδεση: ${linked} αρχεία μπήκαν στη θέση τους ✓${skipped ? ` (${skipped} θέσεις ήταν ήδη γεμάτες και δεν άλλαξαν)` : ''}` });
  });

  // 📦 Εισαγωγή πακέτου: ZIP ή φάκελος → ανεβαίνουν μόνο τα αρχεία με όνομα θέσης και μπαίνουν κατευθείαν στη θέση τους.
  const importBundle = (fileList, overwrite = false, ready = null) => run('bundle', async () => {
    // 26.1.1 · Και οι δύο εποχές μαζί: το όνομα λέει σε ποια πάει το αρχείο. subOf/putIn = οι ρυθμίσεις της εποχής μέσα στις συνολικές.
    const lists = layer === 'summer' ? { summer: entries, winter: buildMediaManifest(fullOv, library) } : { winter: entries, summer: asSummer(buildMediaManifest(fullOv.summer || {}, library)) };
    const { layerOf, wantOf } = bundleLayers(lists, layer, keyOf);
    const subOf = (o, l) => (l === 'summer' ? o.summer || {} : o);
    const putIn = (o, l, v) => (l === 'summer' ? { ...o, summer: v } : v);
    const matchers={winter:photoMatcher(lists.winter),summer:photoMatcher(lists.summer)};
    const mapped=[];
    const matchPhoto=name=>['image','graphic'].includes(mediaKindOf(name)) && matchers[layerOf(name)](name);
    const isWanted = (path) => !!matchPhoto(baseName(path)) || wantOf(baseName(path)).length > 0 || !!galleryTargetOf(baseName(path));
    const files = []; const unmatched = [];
    for (const f of Array.from(ready ? [] : fileList || [])) {
      const path = f.webkitRelativePath || f.name;
      if (skipPath(path)) continue;
      if (/\.zip$/i.test(f.name)) {
        setMsg({ ok: true, text: `Άνοιγμα ZIP «${f.name}»…` });
        files.push(...await filesFromZip(f, isWanted));
      } else if (isWanted(path)) files.push(f);
      else if (mediaKindOf(f.name)) unmatched.push(f.name);
    }
    // 14.0.0 · Ίδιο αρχείο σε πολλούς φακέλους/ZIP (π.χ. NEW_ERA και 1_ΦΩΤΟΓΡΑΦΙΕΣ): ανεβαίνει ΜΙΑ φορά, το ελαφρύτερο.
    const normalized=files.map(f=>{
      const target=matchPhoto(f.name);
      if(galleryTargetOf(f.name))return f;
      const direct=wantOf(f.name);
      if(direct.length && direct.every(e=>kindMatches(e,mediaKindOf(f.name))) && (direct.length===1||direct.every(e=>[e.filename,...(e.aliases||[])].some(n=>photoKey(n)===photoKey(f.name)))))return f;
      if(!target?.filename){unmatched.push(f.name);return null;}
      const filename=target.filename.replace(/\.[^.]+$/,'')+'.'+f.name.split('.').pop();
      if(wantOf(filename).some(e=>e.id!==target.id)){unmatched.push(f.name);return null;}
      mapped.push(f.name+' → '+filename+' · '+target.label);
      return new File([f],filename,{type:f.type,lastModified:f.lastModified});
    }).filter(Boolean);
    const unique = ready || pickLightest(normalized, (f) => `${layerOf(f.name)}:${keyOf(f.name)}`);
    const dupes = ready ? 0 : normalized.length - unique.length;
    if (!unique.length) throw new Error('Δεν βρέθηκε κανένα αρχείο με όνομα θέσης. Έλεγξε ότι τα αρχεία έχουν τα ονόματα του TXT.');
    // Αρχεία που ταιριάζουν σε θέσεις με ήδη αρχείο: ρώτα αν θες αντικατάσταση (αλλιώς μένουν τα παλιά και δεν ανεβαίνουν καν τα νέα).
    // 33.3.0 · Πριν ανέβουν: λίστα «✅ μπαίνει / 🔁 αντικαθιστά / ❌ δεν ταιριάζει» και μετά «Ανέβασμα»
    if (!ready) {
      const repl = unique.filter((f) => wantOf(f.name).some((e) => kindMatches(e, mediaKindOf(f.name)) && e.status === 'ok'));
      // 24.1.0 · Σχήμα κάθε φωτογραφίας σε σχέση με τη θέση της · Πριν / Μετά για όσες αντικαθιστούν
      const wrong = [];
      for (const f of unique) {
        const t = wantOf(f.name)[0]; const shape = t && expectedShape(t, lists[t.layer]);
        if (!shape) continue;
        const d = await readDims(f);
        if (!shapeFits(d, shape)) wrong.push({ name: f.name, dims: d, want: shape });
      }
      const replPairs = repl.map((f) => ({ name: f.name, file: f, oldUrl: wantOf(f.name).find((e) => e.status === 'ok')?.url || '' }));
      setKeepOld([]); setAllowWrong(false);
      setPending({ unique, mapped, moved: unique.filter((f) => !galleryTargetOf(f.name) && layerOf(f.name) !== layer).map((f) => f.name), fresh: unique.filter((f) => !repl.includes(f)).map((f) => f.name), repl: repl.map((f) => f.name), replPairs, wrong, unmatched, dupes });
      setMsg({ ok: true, text: `Έλεγχος: ${unique.length} αρχεία ταιριάζουν σε θέσεις · ${unmatched.length} δεν ταιριάζουν. Δες τη λίστα και πάτα «Ανέβασμα».` });
      return;
    }
    const replace = overwrite;
    let next = fullOv; const linked = []; const full = []; const failed = [];
    for (let i = 0; i < unique.length; i += 1) {
      const f = unique[i];
      setMsg({ ok: true, text: `Ανέβασμα ${i + 1}/${unique.length}: ${f.name}` });
      const gal = galleryTargetOf(f.name);
      if (gal && ['image', 'graphic'].includes(mediaKindOf(f.name))) {
        const own = subOf(next, layer);
        const cur = Array.isArray(own[gal.gallery]) ? own[gal.gallery][gal.index] : '';
        if (cur && !replace) { full.push(f.name); continue; }
        try {
          const up = await uploadMedia(f);
          if (!up?.url) throw new Error('χωρίς σύνδεσμο');
          next = putIn(next, layer, { ...own, [gal.gallery]: placeInGallery(own[gal.gallery], gal.index, up.url, true).list });
          linked.push(`${f.name} → Γκαλερί ${gal.gallery === 'heistPhotos' ? 'Heist' : 'Pajama'} · θέση ${gal.index + 1}`);
        } catch (err) { failed.push(`${f.name}: ${err.message || err}`); }
        continue;
      }
      const targets = wantOf(f.name).filter((e) => kindMatches(e, mediaKindOf(f.name)) && (replace || e.status !== 'ok'));
      if (!targets.length) { full.push(f.name); continue; }
      try {
        const up = await uploadMedia(f);
        if (!up?.url) throw new Error('χωρίς σύνδεσμο');
        for (const e of targets) { next = putIn(next, e.layer, setVal(subOf(next, e.layer), e, up.url)); linked.push(`${f.name} → ${e.layer === layer ? '' : e.layer === 'summer' ? '☀️ ' : '❄️ '}${e.groupLabel} · ${e.label}`); }
      } catch (err) { failed.push(`${f.name}: ${err.message || err}`); }
      if ((i + 1) % 25 === 0) await onSaveFull(next);
    }
    await onSaveFull(next);
    await onRefresh?.();
    const still = buildMediaManifest(subOf(next, layer), library).filter((e) => e.need !== 'inactive' && !isSoundEntry(e) && e.status === 'missing' && e.need !== 'optional');
    const text = [
      `ΕΙΣΑΓΩΓΗ ΠΑΚΕΤΟΥ — ${new Date().toLocaleString('el-GR')}`,
      `\n✓ ΜΠΗΚΑΝ (${linked.length})`, ...linked,
      `\n◐ ΗΔΗ ΓΕΜΑΤΕΣ — δεν άλλαξαν (${full.length})`, ...full,
      `\n⧉ ΔΙΠΛΑ — ανέβηκε μόνο το ελαφρύτερο (${dupes})`,
      `\n✕ ΑΠΕΤΥΧΑΝ (${failed.length})`, ...failed,
      `\n? ΑΡΧΕΙΑ ΧΩΡΙΣ ΘΕΣΗ (${unmatched.length})`, ...unmatched,
      `\n⚠ ΛΕΙΠΟΥΝ ΑΚΟΜΑ — υποχρεωτικά & προτεινόμενα (${still.length})`, ...still.map((e) => `${e.filename} — ${e.groupLabel} · ${e.label}`),
    ].join('\n');
    setReport(text);
    setMsg({ ok: !failed.length, text: `📦 Εισαγωγή: ${linked.length} θέσεις γέμισαν · ${full.length} ήταν ήδη γεμάτες · ${dupes} διπλά παραλείφθηκαν · ${failed.length} απέτυχαν · λείπουν ακόμα ${still.length}.` });
  });

  const stamp = new Date().toISOString().slice(0, 10);
  const exportAll = () => download(`deal-of-temptation-media-${stamp}.txt`, manifestText(entries, {})); // 34.0.0 · χωρίς τις κάρτες των παλιών modes (δεν φαίνονται και στην οθόνη)
  // 14.0.0 · Αρχεία της βιβλιοθήκης που δεν μπαίνουν πουθενά: λίστα για σβήσιμο (χώρος στον server).
  const unused = useMemo(() => unusedSummary(entries, library, ov, other), [entries, library, ov, other]);
  const stale = useMemo(() => staleDuplicates(entries, library, ov, other), [entries, library, ov, other]);
  const cleanStale = () => {
    if (!stale.length || !window.confirm(`Να σβηστούν ${stale.length} ΠΑΛΙΑ διπλά αρχεία; (Η θέση τους έχει ήδη νεότερο αρχείο με το ίδιο όνομα — δεν φεύγει τίποτα από την εφαρμογή.)`)) return;
    run('stale', async () => { let n = 0; for (const f of stale) { try { await deleteMedia(f.name); n += 1; } catch { /* συνέχεια */ } } await onRefresh?.(); return n; }, `Σβήστηκαν παλιά διπλά ✓`);
  };
  const exportUnused = () => download(`deal-of-temptation-media-xoris-thesi-${stamp}.txt`, [`ΑΡΧΕΙΑ ΧΩΡΙΣ ΘΕΣΗ — ${unused.count} αρχεία · ${(unused.bytes / 1048576).toFixed(1)} MB`, 'Δεν εμφανίζονται πουθενά. Μπορείς να τα σβήσεις από τα «Αρχεία» ή να τα βάλεις σε θέση.', '', ...unused.files.map((f) => `${f.name} · ${((Number(f.size) || 0) / 1048576).toFixed(1)} MB`)].join('\n'));
  // 15.4.0 · Λίστα φωτογραφιών: όσες χρειάζεται το παιχνίδι και ΔΕΝ έχουν ανέβει (για να ετοιμάσεις σωστές εικόνες).
  const exportPhotos = () => download(`deal-of-temptation-fotografies-${stamp}.txt`, manifestText(entries.filter((e) => isNeededPhoto(e) && e.status !== 'ok'), {}));
  const exportMissing = () => download(`deal-of-temptation-media-leipoun-${stamp}.txt`, manifestText(entries.filter((e) => e.need !== 'inactive' && !isSoundEntry(e) && ['missing', 'broken'].includes(e.status)), {}));
  const copyName = async (name) => { try { await navigator.clipboard.writeText(name); setMsg({ ok: true, text: `Αντιγράφηκε: ${name}` }); } catch { window.prompt('Όνομα αρχείου:', name); } };

  const disabled = !!busy || parentBusy;
  const Tile = ({ label, value, tone = '' }) => (
    <div className="rounded-2xl bg-black/30 px-3 py-2.5"><div className="text-[11px] text-white/55">{label}</div><div className={`text-2xl font-bold ${tone}`}>{value}</div></div>
  );

  return (
    <div className="space-y-3 text-[color:var(--pg-f5f1e8,#F5F1E8)]">
      <input ref={input} type="file" accept={MEDIA_ACCEPT} hidden onChange={onFile} />
      {preview && <MediaSlotPreview url={preview.url} name={preview.filename} entries={[entries.find((x) => x.id === preview.id) || preview]} all={entries} onClose={() => setPreview(null)} />}
      {libPick && (() => { const e = libPick; const okKind = (f) => (e.kind === 'video' ? f.kind === 'video' : ['image', 'graphic'].includes(f.kind)); const needle = libQ.trim().toLowerCase(); const files = [...library].filter((f) => okKind(f) && (!needle || f.name.toLowerCase().includes(needle))).sort((a, b) => (b.modified || 0) - (a.modified || 0)).slice(0, 240); return <div role="dialog" aria-modal="true" aria-label="Από τη βιβλιοθήκη" className="fixed inset-0 z-[210] flex items-center justify-center bg-black/75 p-4" onClick={() => setLibPick(null)}>{/* 25.0.0 · 📚 Από τη βιβλιοθήκη */}
        <div className="max-h-[90vh] w-full max-w-4xl space-y-3 overflow-auto rounded-3xl bg-[color:var(--pg-141117,#141117)] p-4" onClick={(ev) => ev.stopPropagation()}>
          <div className="flex flex-wrap items-center gap-2"><b>📚 Από τη βιβλιοθήκη → {e.label}</b><input autoFocus value={libQ} onChange={(ev) => setLibQ(ev.target.value)} placeholder="Αναζήτηση ονόματος…" className="h-9 flex-1 rounded-xl border border-white/10 bg-black/30 px-3 text-sm" /><button type="button" onClick={() => setLibPick(null)} className="h-9 rounded-full bg-white/10 px-3 text-sm">Κλείσιμο</button></div>
          {!files.length && <p className="text-sm text-white/60">Δεν βρέθηκε αρχείο.</p>}
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">{files.map((f) => <button key={f.url} type="button" disabled={disabled} title={f.name} onClick={() => { setLibPick(null); run(e.id, async () => { await onSave(setVal(ov, e, f.url)); const mate = partnerOf(e, entries); if (mate && !mate.url) setSuggest(mate); }, `Μπήκε από τη βιβλιοθήκη στη θέση «${e.label}» ✓`); }} className={`overflow-hidden rounded-xl bg-black text-left ${f.url === e.url ? 'ring-2 ring-[#30D158]' : ''}`}>
            {f.kind === 'video' ? <video src={`${f.url}#t=0.1`} muted playsInline preload="metadata" className="aspect-square w-full object-cover" /> : <img src={f.url} alt="" loading="lazy" data-fit="cover" className="aspect-square w-full object-cover" />}
            <span className="block truncate px-1 text-[10px]">{f.name.replace(/^[a-z0-9]+-[a-f0-9]{6}-/, '')}</span></button>)}</div>
        </div></div>; })()}
      {compare && <div role="dialog" aria-modal="true" aria-label="Πριν και μετά" className="fixed inset-0 z-[210] flex items-center justify-center bg-black/75 p-4">{/* 24.1.0 · Πριν / Μετά */}
        <div className="w-full max-w-3xl space-y-3 rounded-3xl bg-[color:var(--pg-141117,#141117)] p-4">
          <b>🔁 {compare.entry.label} · Πριν / Μετά</b>
          <div className="grid grid-cols-2 gap-3">{[['Παλιά', compare.oldUrl], ['Νέα', compare.newUrl]].map(([l, u]) => <figure key={l} className="space-y-1"><div className="overflow-hidden rounded-2xl bg-black"><img src={u} alt="" data-fit="cover" className="mx-auto block max-h-[50vh] w-full object-contain" /></div><figcaption className="text-center text-sm">{l}</figcaption></figure>)}</div>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={disabled} onClick={() => { const c = compare; setCompare(null); run(c.entry.id, async () => { await onSave(setVal(ov, c.entry, c.newUrl)); await onRefresh?.(); const mate = partnerOf(c.entry, entries); if (mate && !mate.url) setSuggest(mate); }, `Μπήκε η νέα στη θέση «${c.entry.label}» ✓`); }} className="h-10 rounded-full bg-[color:var(--pg-e8c26b,#E8C26B)] px-4 text-sm font-bold text-black">✓ Κράτα τη νέα</button>
            <button type="button" disabled={disabled} onClick={() => { const c = compare; setCompare(null); run(c.entry.id, async () => { if (c.name) { try { await deleteMedia(c.name); } catch { /* μένει στη βιβλιοθήκη */ } } await onRefresh?.(); }, 'Έμεινε η παλιά ✓'); }} className="h-10 rounded-full bg-[color:var(--pg-1c1820,#1c1820)] px-4 text-sm font-semibold">↩ Κράτα την παλιά</button>
          </div>
        </div>
      </div>}
      <section className={`space-y-3 rounded-3xl border border-[color:color-mix(in_srgb,var(--pg-e8c26b,#E8C26B)_30%,transparent)] bg-[color:var(--pg-17140c,#17140C)] p-4 sm:p-5${drag ? ' a2-drop' : ''}`}
        onDragOver={(e) => { e.preventDefault(); if (!drag) setDrag(true); }} onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); const list = Array.from(e.dataTransfer?.files || []); if (list.length && !disabled) importBundle(list); }}>
        {/* 5.1.4 · σύρε εδώ φωτογραφίες ή .zip: ίδιος δρόμος με το μαζικό ανέβασμα (έλεγχος πριν το ανέβασμα) */}
        <details className="rounded-xl border border-amber-300/30 p-3">
          <summary>Media Manager · {entries.filter(e=>isNeededPhoto(e)&&['missing','broken'].includes(e.status)).length} ελλείψεις φωτογραφιών</summary>
          <p>Σύρε μαζί αρχεία με όνομα θέσης ή μοναδικό τίτλο. Έλεγξε τις αντιστοιχίσεις πριν από το ανέβασμα.</p>
          <div className="grid gap-2 sm:grid-cols-2">{groups.map(g=>{
            const gaps=entries.filter(e=>e.group===g.id&&isNeededPhoto(e)&&['missing','broken'].includes(e.status));
            return gaps.length?<button type="button" className="text-left p-2 rounded-lg bg-white/5" key={g.id} onClick={()=>{setStatus('missing');setSurface('all');setGroup(g.id);setQ('');}}>{g.label} · {gaps.length} φωτογραφίες</button>:null;
          })}</div>
        </details>
        <div className="a2-dropzone">⬇ Σύρε εδώ φωτογραφίες ή .zip για μαζικό ανέβασμα</div>
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.25em] text-[color:var(--pg-e8c26b,#E8C26B)]">Χάρτης media</div>
          <h2 className="mt-1 text-xl font-bold sm:text-2xl">Τι ανεβάζω, με ποιο όνομα και πού εμφανίζεται</h2>
          <p className="mt-1 text-xs text-white/60">Κάθε θέση φωτογραφίας, βίντεο και ήχου της εφαρμογής. Πάτα «Ανέβασμα» για να μπει ένα αρχείο κατευθείαν στη θέση του, ή κατέβασε το TXT, ονόμασε τα αρχεία, ανέβασέ τα όλα στη Βιβλιοθήκη και πάτα «Αυτόματη σύνδεση».</p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          <Tile label="Θέσεις σε χρήση" value={sum.total} />
          <Tile label="✓ Ανέβηκαν" value={sum.ok} tone="text-[#7BE495]" />
          <Tile label="⚠️ Παλιές ενσωματωμένες" value={sum.defaults} tone="text-[color:var(--pg-9be2ff,#9BE2FF)]" />
          <Tile label="✕ Λείπουν" value={sum.missingRequired + sum.missingRecommended} tone={sum.missingRequired + sum.missingRecommended ? 'text-[#FF8A80]' : 'text-[#7BE495]'} />
          <Tile label="⚠ Σβήστηκαν" value={sum.broken} tone={sum.broken ? 'text-[#FFC266]' : 'text-[#7BE495]'} />
          {(() => {
            const st = getMediaStorage();
            if (!st?.total) return null;
            const mb = (b) => `${Math.round(b / 1048576)}MB`;
            const low = st.free < 300 * 1048576;
            return <Tile label={`💾 Ελεύθερος χώρος από ${+(st.total / 1073741824).toFixed(1)}GB (αρχεία ${mb(st.used)})`} value={mb(st.free)} tone={low ? 'text-[#FF8A80]' : 'text-[#7BE495]'} />;
          })()}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={disabled} onClick={() => autoLink(false)} className="h-10 rounded-full bg-[color:var(--pg-e8c26b,#E8C26B)] px-4 text-sm font-bold text-black disabled:opacity-50">{busy === 'autolink' ? 'Σύνδεση…' : '🔗 Αυτόματη σύνδεση (κενές θέσεις)'}</button>
          <button type="button" disabled={disabled} onClick={() => { if (window.confirm('Να αντικατασταθούν και οι ήδη γεμάτες θέσεις με τα αρχεία της βιβλιοθήκης που έχουν το σωστό όνομα;')) autoLink(true); }} className="h-10 rounded-full bg-[color:var(--pg-1c1820,#1c1820)] px-4 text-sm font-semibold disabled:opacity-50">🔁 Σύνδεση με αντικατάσταση</button>
          <button type="button" disabled={disabled} onClick={() => bundleInput.current?.click()} className="h-10 rounded-full bg-[color:var(--pg-e8c26b,#E8C26B)] px-4 text-sm font-bold text-black disabled:opacity-50">{busy === 'bundle' ? 'Εισαγωγή…' : '📦 Εισαγωγή ZIP / αρχείων'}</button>
          <button type="button" disabled={disabled} onClick={() => folderInput.current?.click()} className="h-10 rounded-full bg-[color:var(--pg-1c1820,#1c1820)] px-4 text-sm font-semibold disabled:opacity-50">📁 Εισαγωγή φακέλου</button>
          <input ref={bundleInput} type="file" multiple accept={`.zip,application/zip,${MEDIA_ACCEPT}`} className="hidden" onChange={(e) => { const list = Array.from(e.target.files || []); e.target.value = ''; if (list.length) importBundle(list); }} />
          <input ref={folderInput} type="file" multiple webkitdirectory="" className="hidden" onChange={(e) => { const list = Array.from(e.target.files || []); e.target.value = ''; if (list.length) importBundle(list); }} />
          {report && <button type="button" onClick={() => download(`deal-of-temptation-eisagogi-${new Date().toISOString().slice(0, 10)}.txt`, report)} className="h-10 rounded-full bg-[color:var(--pg-1c1820,#1c1820)] px-4 text-sm font-semibold">⬇ Αναφορά εισαγωγής</button>}
          <button type="button" onClick={exportAll} className="h-10 rounded-full bg-[color:var(--pg-1c1820,#1c1820)] px-4 text-sm font-semibold">⬇ TXT — όλα τα ονόματα</button>
          <button type="button" onClick={exportMissing} className="h-10 rounded-full bg-[color:var(--pg-1c1820,#1c1820)] px-4 text-sm font-semibold">⬇ TXT — μόνο όσα λείπουν</button>
          <button type="button" onClick={exportPhotos} className="h-10 rounded-full bg-[color:var(--pg-e8c26b,#E8C26B)] px-4 text-sm font-bold text-black">📷 TXT — φωτογραφίες που χρειάζονται</button>
          {stale.length > 0 && <button type="button" disabled={disabled} onClick={cleanStale} className="h-10 rounded-full bg-[#FF453A]/20 px-4 text-sm font-semibold text-[#FF8A80] disabled:opacity-50" title="Αρχεία χωρίς θέση που είναι παλιότερες εκδοχές αρχείων που ήδη φαίνονται">🗑 Σβήσε {stale.length} παλιά διπλά</button>}
          {unused.count > 0 && <button type="button" onClick={() => setUnusedOpen((v) => !v)} className="h-10 rounded-full bg-[color:var(--pg-1c1820,#1c1820)] px-4 text-sm font-semibold">🖼️ Δες τα χωρίς θέση ({unused.count})</button>}{/* 24.1.0 */}
          {unused.count > 0 && <button type="button" onClick={exportUnused} className="h-10 rounded-full bg-[color:var(--pg-1c1820,#1c1820)] px-4 text-sm font-semibold" title="Αρχεία της βιβλιοθήκης που δεν εμφανίζονται πουθενά">🧹 Χωρίς θέση: {unused.count} · {(unused.bytes / 1048576).toFixed(0)} MB</button>}
        </div>
        {pending && (
          <div className="space-y-2 rounded-2xl border border-[color:color-mix(in_srgb,var(--pg-e8c26b,#E8C26B)_40%,transparent)] bg-[color:var(--pg-17140c,#17140C)] p-3 text-sm">
            <b>📋 Έλεγχος πριν το ανέβασμα</b>
            {[['✅ Μπαίνουν σε κενή θέση', pending.fresh, '#7BE495'], ['🔁 Αντικαθιστούν υπάρχουσα', pending.repl, 'var(--pg-e8c26b,#E8C26B)'], ['❌ Δεν ταιριάζουν σε καμία θέση', pending.unmatched, '#FF8A80']].map(([t, list, c]) => (
              <details key={t} open={list.length > 0 && list.length <= 30}>
                <summary style={{ color: c }} className="cursor-pointer font-bold">{t}: {list.length}</summary>
                <div className="mt-1 max-h-48 overflow-auto text-xs opacity-80">{list.join(' · ') || '—'}</div>
              </details>
            ))}
            {pending.moved?.length > 0 && <div className="text-xs"><b>{layer === 'summer' ? '❄️ Πάνε στις κανονικές (χειμώνας)' : '☀️ Πάνε στις Καλοκαιρινές'}: {pending.moved.length}</b> · {pending.moved.join(' · ')}</div>}{/* 26.1.1 */}
            {pending.wrong?.length > 0 && <details open><summary className="cursor-pointer font-bold text-[#FFC266]">⚠ Λάθος σχήμα για τη θέση τους: {pending.wrong.length}</summary>{/* 24.1.0 */}
              <div className="mt-1 max-h-48 overflow-auto text-xs">{pending.wrong.map((w) => <div key={w.name}>{w.name} · {w.dims ? `${w.dims.w}×${w.dims.h}` : '?'} · η θέση θέλει {SHAPE_LABEL[w.want]}</div>)}</div>
              <label className="mt-1 flex items-center gap-2 text-xs"><input type="checkbox" checked={allowWrong} onChange={(e) => setAllowWrong(e.target.checked)} /> Να ανέβουν κι αυτά</label>
            </details>}
            {pending.replPairs?.length > 0 && <details open={pending.replPairs.length <= 24}><summary className="cursor-pointer font-bold">🔁 Πριν / Μετά · {pending.replPairs.length} (ξετσέκαρε όσες θέλεις να μείνουν παλιές)</summary>{/* 24.1.0 */}
              <div className="mt-2 grid max-h-[50vh] gap-2 overflow-auto sm:grid-cols-2">{pending.replPairs.map((r) => { const keep = keepOld.includes(r.name); return <label key={r.name} className={`flex items-center gap-2 rounded-xl p-2 ${keep ? 'bg-white/5 opacity-60' : 'bg-black/30'}`}>
                <input type="checkbox" checked={!keep} onChange={() => setKeepOld((k) => (keep ? k.filter((x) => x !== r.name) : [...k, r.name]))} />
                <img src={r.oldUrl} alt="παλιά" data-fit="cover" className="h-16 w-16 rounded-lg bg-black object-contain" /><span>→</span><PendingThumb file={r.file} />
                <span className="min-w-0 truncate text-[11px]">{r.name}</span></label>; })}</div>
            </details>}
            {pending.mapped.length>0 && <details open><summary>Αυτόματη αντιστοίχιση ονομάτων · {pending.mapped.length}</summary><div className="max-h-44 overflow-auto">{pending.mapped.map((line,i)=><div key={i}>{line}</div>)}</div></details>}
            {pending.dupes > 0 && <div className="text-xs opacity-70">Διπλά αρχεία (ανεβαίνει μία φορά): {pending.dupes}</div>}
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={disabled || !pending.fresh.length} onClick={() => { const bad = allowWrong ? [] : (pending.wrong || []).map((w) => w.name); const u = pending.unique.filter((f) => !bad.includes(f.name)); setPending(null); importBundle(null, false, u); }} className="h-10 rounded-full bg-[color:var(--pg-e8c26b,#E8C26B)] px-4 text-sm font-bold text-black disabled:opacity-50">⬆ Ανέβασμα ({pending.fresh.length} νέες)</button>
              <button type="button" disabled={disabled || !pending.unique.length} onClick={() => { const bad = allowWrong ? [] : (pending.wrong || []).map((w) => w.name); const u = pending.unique.filter((f) => !bad.includes(f.name) && !keepOld.includes(f.name)); setPending(null); importBundle(null, true, u); }} className="h-10 rounded-full bg-[color:var(--pg-1c1820,#1c1820)] px-4 text-sm font-semibold disabled:opacity-50">⬆ Ανέβασμα με αντικατάσταση ({pending.unique.length})</button>
              <button type="button" onClick={() => { setPending(null); setMsg(null); }} className="h-10 rounded-full px-4 text-sm">Ακύρωση</button>
            </div>
          </div>
        )}
        {unusedOpen && unused.count > 0 && <div className="space-y-2 rounded-2xl bg-black/30 p-3 text-sm">{/* 24.1.0 · αρχεία χωρίς θέση */}
          <div className="flex flex-wrap items-center gap-2"><b>🖼️ Χωρίς θέση · {unused.count} · {(unused.bytes / 1048576).toFixed(1)} MB</b>
            <button type="button" onClick={() => setUnusedSel(unusedSel.length === unused.files.length ? [] : unused.files.map((f) => f.name))} className="h-8 rounded-full bg-white/10 px-3 text-xs">{unusedSel.length === unused.files.length ? 'Κανένα' : 'Όλα'}</button>
            <button type="button" disabled={disabled || !unusedSel.length} onClick={() => { if (!window.confirm(`Να σβηστούν οριστικά ${unusedSel.length} αρχεία χωρίς θέση; Δεν εμφανίζονται πουθενά στην εφαρμογή.`)) return; const list = [...unusedSel]; run('unused', async () => { for (const n of list) { try { await deleteMedia(n); } catch { /* συνέχεια */ } } setUnusedSel([]); await onRefresh?.(); }, `Σβήστηκαν ${list.length} αρχεία ✓`); }} className="h-8 rounded-full bg-[#FF453A]/80 px-3 text-xs font-bold disabled:opacity-50">🗑 Σβήσε τα επιλεγμένα ({unusedSel.length})</button></div>
          <div className="grid max-h-[50vh] grid-cols-3 gap-2 overflow-auto sm:grid-cols-6">{unused.files.map((f) => { const on = unusedSel.includes(f.name); return <label key={f.name} className={`relative block overflow-hidden rounded-xl bg-black ${on ? 'ring-2 ring-[#FF453A]' : ''}`} title={f.name}>
            <input type="checkbox" className="absolute left-1 top-1 z-[1]" checked={on} onChange={() => setUnusedSel((x) => (on ? x.filter((y) => y !== f.name) : [...x, f.name]))} />
            {f.kind === 'video' ? <video src={`${f.url}#t=0.1`} muted playsInline preload="metadata" className="aspect-square w-full object-cover" /> : <img src={f.url} alt="" loading="lazy" data-fit="cover" className="aspect-square w-full object-cover" />}
            <span className="block truncate px-1 text-[10px]">{f.name.replace(/^[a-z0-9]+-[a-f0-9]{6}-/, '')}</span></label>; })}</div>
        </div>}
        {suggest && <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-[#E8C26B]/10 px-3 py-2 text-sm">{/* 25.0.0 · ζευγάρι Κινητό/TV */}
          <span>📱📺 Λείπει ακόμα η άλλη έκδοση: <b className="font-mono">{suggest.filename}</b></span>
          <button type="button" disabled={disabled} onClick={() => { const m = suggest; setSuggest(null); pick(m); }} className="h-8 rounded-full bg-[color:var(--pg-e8c26b,#E8C26B)] px-3 text-xs font-bold text-black">⬆ Ανέβασέ την τώρα</button>
          <button type="button" onClick={() => { const m = suggest; setSuggest(null); setLibQ(''); setLibPick(m); }} className="h-8 rounded-full bg-white/10 px-3 text-xs">📚 Από τη βιβλιοθήκη</button>
          <button type="button" onClick={() => setSuggest(null)} className="h-8 rounded-full px-2 text-xs">✕</button>
        </div>}
        {msg && <div role="status" className={`rounded-2xl px-3 py-2 text-sm ${msg.ok ? 'bg-[#30D158]/10 text-[#7BE495]' : 'bg-[#FF453A]/10 text-[#FF8A80]'}`}>{msg.text}</div>}
      </section>

      <section className="space-y-2 rounded-3xl bg-[color:var(--pg-141117,#141117)] p-3 sm:p-4">
        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1" role="tablist" aria-label="Οθόνη">
          {[['all', 'Όλες οι οθόνες'], ...SURFACE_ORDER.map((id) => [id, SURFACE_LABELS[id]])].map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={surface === id} onClick={() => setSurface(id)} className={`shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-semibold ${surface === id ? 'bg-white text-black' : 'bg-black/40 text-white/75'}`}>{label}</button>
          ))}
        </div>
        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1" role="tablist" aria-label="Ομάδα">
          {[{ id: 'all', label: 'Όλα' }, ...groups].map((g) => {
            // 15.0.0 · Ανά καρτέλα: πόσα ανέβηκαν, πόσα είναι ακόμα η ενσωματωμένη εικόνα, πόσα ΛΕΙΠΟΥΝ (με το φίλτρο οθόνης).
            // Πριν η ενσωματωμένη εικόνα μετρούσε «έτοιμη» και δεν φαινόταν πόσα λείπουν.
            const c = groupCounts(entries, g.id, surface);
            const sel = group === g.id;
            return (
              <button key={g.id} type="button" role="tab" aria-selected={sel}
                onClick={() => { setGroup(g.id); setStatus('live'); }}
                title={c.needed ? `Λείπουν ${c.needed} που χρειάζονται — πάτα για να τα δεις` : c.missing ? `Λείπουν μόνο ${c.missing} προαιρετικά` : c.builtIn ? `${c.builtIn} δείχνουν ακόμα την ενσωματωμένη εικόνα` : c.total ? 'Όλα ανέβηκαν' : undefined}
                className={`shrink-0 rounded-2xl px-3.5 py-2 text-left ${sel ? 'bg-[color:var(--pg-e8c26b,#E8C26B)] text-black' : 'bg-black/40 text-white/80'} ${!sel && c.needed ? 'ring-1 ring-[#FF453A]/60' : ''}`}>
                <div className="text-[13px] font-semibold">{g.label}</div>
                <div className={`flex flex-wrap gap-x-2 text-[11px] ${sel ? 'text-black/75' : 'text-white/55'}`}>
                  {/* 34.0.0 · τα νούμερα αθροίζουν στο σύνολο: ανέβηκαν + ενσωματωμένες + λείπουν = θέσεις */}
                  {c.total === 0 ? <span>—</span> : c.uploaded === c.total
                    ? <span className={sel ? '' : 'text-[#7BE495]'}>✓ Όλα ανέβηκαν · {c.total}</span>
                    : <>
                      <span>{c.total} θέσεις</span>
                      <span>✓ {c.uploaded}</span>
                      {c.builtIn > 0 && <span>◐ {c.builtIn}</span>}
                      {c.missing > 0 && <span className={sel ? 'font-bold' : c.needed ? 'font-bold text-[#FF8A80]' : ''}>{c.needed ? <>✕ λείπουν {c.needed}{c.missing > c.needed ? ` (+${c.missing - c.needed} προαιρετικά)` : ''}</> : `✕ ${c.missing} προαιρετικά`}</span>}
                    </>}
                </div>
                {c.total > 0 && <div className="mt-1" title={`Ανέβηκαν ${c.uploaded} από ${c.total}`}>{/* 24.1.0 · πρόοδος ομάδας */}
                  <div className={`h-1.5 w-full overflow-hidden rounded-full ${sel ? 'bg-black/20' : 'bg-white/10'}`}><div className="h-full rounded-full bg-[#30D158]" style={{ width: `${Math.round((c.uploaded / c.total) * 100)}%` }} /></div>
                  <div className={`text-[10px] ${sel ? 'text-black/70' : 'text-white/50'}`}>ανέβηκαν {c.uploaded} από {c.total}</div>
                </div>}
              </button>
            );
          })}
        </div>
        <div className="flex gap-1.5">{[['grid', '▦ Πλέγμα'], ['list', '☰ Λίστα']].map(([id, l]) => <button key={id} type="button" onClick={() => setView(id)} className={`h-8 rounded-full px-3 text-xs font-semibold ${view === id ? 'bg-[color:var(--pg-e8c26b,#E8C26B)] text-black' : 'bg-black/40'}`}>{l}</button>)}</div>
        <div className="grid gap-2 sm:grid-cols-2">
          <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Κατάσταση" className="h-10 rounded-xl border border-white/10 bg-[color:var(--pg-1c1820,#1c1820)] px-3 text-sm">
            <option value="attention">✕ Μόνο όσα ΛΕΙΠΟΥΝ και χρειάζονται</option>
            <option value="photos">📷 Φωτογραφίες που χρειάζονται</option>
            <option value="missing">Όσα λείπουν</option>
            <option value="ok">Όσα υπάρχουν</option>
            <option value="old">⚠️ Μόνο παλιές ενσωματωμένες ({entries.filter((e) => e.status === 'default' && !isSoundEntry(e)).length})</option>
            <option value="live">Όλες οι θέσεις</option>
            <option value="shared">🔁 Ίδια φωτογραφία σε πολλές θέσεις ({shared.size})</option>
          </select>
          <select value={pfile} onChange={(e) => setPfile(e.target.value)} aria-label="Έκδοση (αρχείο prompts)" className="h-10 rounded-xl border border-white/10 bg-[color:var(--pg-1c1820,#1c1820)] px-3 text-sm sm:col-span-2">{/* 24.1.0 */}
            <option value="all">📝 Όλες οι εκδόσεις (αρχεία prompts)</option>
            <option value={NO_PROMPT}>Χωρίς αριθμό prompt</option>
            {[...pfiles].reverse().map((f) => <option key={f} value={f}>📝 {f}</option>)}
          </select>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Αναζήτηση (όνομα, θέση…)" className="h-10 rounded-xl border border-white/10 bg-[color:var(--pg-1c1820,#1c1820)] px-3 text-sm" />
        </div>
        {(() => {
          const c = groupCounts(entries, group, surface);
          const all = c.total > 0 && c.uploaded === c.total;
          if (group === 'sounds') return null; // 27.0.1 · οι ήχοι δεν μετράνε
          return (
            <div className="text-xs text-white/55">
              {shown.filter((e) => !isSoundEntry(e)).length} θέσεις εδώ ·{' '}
              {all ? <span className="text-[#7BE495]">✓ Όλα έτοιμα — ανέβηκαν και οι {c.total}.</span>
                : <span>λείπουν <b className="text-[#FF8A80]">{c.missing}</b>{c.builtIn ? ` · ${c.builtIn} έχουν ακόμα την ενσωματωμένη εικόνα` : ''}.</span>}
              
            </div>
          );
        })()}
      </section>

      {groups.filter((g) => shown.some((e) => e.group === g.id)).map((g) => (
        <section key={g.id} className="overflow-hidden rounded-3xl bg-[color:var(--pg-141117,#141117)]">
          <div className="border-b border-white/10 px-4 py-3 text-base font-bold">{g.label} <span className="text-sm font-normal text-white/50">{g.id === 'sounds' ? '' : `· ${shown.filter((e) => e.group === g.id).length}`}</span></div>
          <ul className={view === 'grid' ? 'a2-mgrid' : 'divide-y divide-white/10'}>
            {shown.filter((e) => e.group === g.id).map((e) => {
              const kind = mediaKindOf(e.url);
              return (
                <li key={e.id} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center">
                  <button type="button" onClick={() => setPreview(e)} title="Προβολή: πού και πώς φαίνεται" aria-label={`Προβολή: ${e.label}`} className="relative h-16 w-24 shrink-0 overflow-hidden rounded-xl bg-black">
                    <span className="absolute bottom-0.5 right-0.5 z-[1] rounded-md bg-black/70 px-1 text-[10px]">🔍</span>
                    {e.url && kind === 'video' && <video src={`${e.url}#t=0.1`} muted playsInline preload="metadata" className="h-full w-full object-cover" />}
                    {e.url && kind === 'audio' && <div className="flex h-full items-center justify-center text-2xl">🎵</div>}
                    {e.url && kind !== 'video' && kind !== 'audio' && <img src={e.url} alt="" loading="lazy" onError={(ev) => { ev.currentTarget.style.display = 'none'; }} className="h-full w-full object-cover" />}
                    {!e.url && <div className="flex h-full items-center justify-center text-xs text-white/30">{e.kind === 'video' ? '🎬' : e.kind === 'audio' ? '🎵' : '🖼️'}</div>}
                  </button>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{e.label}</span>
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${STATUS_TONE[e.status]}`}>{STATUS_LABELS[e.status]}</span>
                      
                    </div>
                    <button type="button" onClick={() => copyName(copyableName(e.filename))} title="Αντιγραφή ονόματος" className="max-w-full truncate rounded-md bg-black/40 px-2 py-0.5 text-left font-mono text-[12px] text-[color:var(--pg-e8c26b,#E8C26B)]">{shownName(e.filename)}</button>
                    <div className="flex flex-wrap gap-1">{e.surfaces.map((s) => <span key={s} className="rounded-full bg-white/5 px-2 py-0.5 text-[11px] text-white/75">{SURFACE_LABELS[s]}</span>)}
                      {(() => { const p = promptOf(e.filename); return p ? <span className="rounded-full bg-[#E8C26B]/15 px-2 py-0.5 text-[11px] text-[#F7E3A8]" title={p.file}>📝 #{p.n} · {p.file.replace(/_PROMPTS?_?/, ' ').slice(0, 28)}</span> : null; })()}{/* 24.1.0 */}
                      {shared.has(e.url) && <button type="button" onClick={() => { setStatus('shared'); setQ(''); setGroup('all'); }} className="rounded-full bg-[#FF9F0A]/15 px-2 py-0.5 text-[11px] text-[#FFC266]">🔁 ίδια φωτογραφία σε {shared.get(e.url).length} θέσεις</button>}</div>
                    <div className="text-[12px] text-white/55">{e.where}</div>
                    {(() => { const hist = (ov[HISTORY_KEY]?.[e.id] || []).filter((u) => u && u !== e.url && library.some((f) => f.url === u)).slice(0, 5); return hist.length > 0 && e.need !== 'inactive' ? <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-white/55">🕘 Προηγούμενες:{hist.map((u) => <button key={u} type="button" disabled={disabled} title="↩ Επαναφορά αυτής" onClick={() => { if (window.confirm(`Επαναφορά της προηγούμενης φωτογραφίας στη θέση «${e.label}»;`)) run(e.id, () => onSave(setVal(ov, e, u)), 'Επαναφέρθηκε ✓'); }} className="relative h-10 w-10 overflow-hidden rounded-lg bg-black ring-1 ring-white/10"><img src={u} alt="" loading="lazy" data-fit="cover" className="h-full w-full object-cover" /><span className="absolute bottom-0 right-0 bg-black/70 px-0.5 text-[9px]">↩</span></button>)}</div> : null; })()}{/* 25.0.0 · ιστορικό θέσης */}
                  </div>
                  {e.need !== 'inactive' && (
                    <div className="flex shrink-0 gap-1.5">
                      {e.group === 'sounds' && <button type="button" aria-label={`Ακρόαση: ${e.label}`} onClick={() => { const id = e.id.slice(6); if (e.url) { try { playSoundFile(e.url); } catch { /* χωρίς ήχο */ } } else { const [g, n] = id.split('.'); (g === 'tv' ? tvSfx : sfx)[n]?.(); } }} className="h-9 w-9 rounded-full bg-[color:var(--pg-1c1820,#1c1820)] text-sm">▶</button>}
                      <button type="button" onClick={() => setPreview(e)} className="h-9 rounded-full bg-[color:var(--pg-1c1820,#1c1820)] px-3 text-xs font-semibold">🔍 Προβολή</button>
                      {e.kind !== 'audio' && e.group !== 'sounds' && <button type="button" disabled={disabled} onClick={() => { setLibQ(''); setLibPick(e); }} title="Βάλε αρχείο που έχει ήδη ανέβει" className="h-9 rounded-full bg-[color:var(--pg-1c1820,#1c1820)] px-3 text-xs font-semibold disabled:opacity-50">📚</button>}{/* 25.0.0 */}
                      <button type="button" disabled={disabled} onClick={() => pick(e)} className="h-9 rounded-full bg-[color:var(--pg-e8c26b,#E8C26B)] px-3.5 text-xs font-bold text-black disabled:opacity-50">{busy === e.id ? 'Ανέβασμα…' : e.url && e.status !== 'default' ? 'Αλλαγή' : 'Ανέβασμα'}</button>
                      {e.url && e.status !== 'default' && <button type="button" disabled={disabled} onClick={() => clear(e)} className="h-9 rounded-full bg-[color:var(--pg-1c1820,#1c1820)] px-3 text-xs text-white/70 disabled:opacity-50">Αφαίρεση</button>}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
