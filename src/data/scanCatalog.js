// 5.0 · 👣 Barefoot & Pedicure Match Scanner — ο κατάλογος (όπως τον έδωσε ο Μάριος).
// Τα δώρα, τα ποσά και ποια είναι ενεργά απόψε αλλάζουν από το Admin → Παιχνίδι → 👣 Scanner.
export const SCAN_TONES = [
  { id: 'red', label: 'Κόκκινο / Μπορντό' },
  { id: 'dark', label: 'Σκούρο / Μαύρο' },
  { id: 'glitter', label: 'Γκλίτερ / Χρυσό' },
  { id: 'nude', label: 'Nude / Γαλλικό' },
  { id: 'pastel', label: 'Παστέλ / Απαλό ροζ' },
  { id: 'neon', label: 'Έντονο / Νέον' },
  { id: 'white', label: 'Λευκό' },
  { id: 'natural', label: 'Φυσικό / Άβαφο' },
];
export const SCAN_STYLES = [
  { id: 'slim', label: 'Λεπτό / Κομψό' },
  { id: 'arch', label: 'Καμάρα' },
  { id: 'sport', label: 'Αθλητικό' },
  { id: 'party', label: 'Party vibe' },
];
// gift: points · tokens · loot · wanted (αρνητικό = μείωση) · flag: immune | freePass | mbox | double
export const SCAN_CATALOG = [
  { id: 'vip_heels', name: 'VIP Heels', shoe: 'Ψηλοτάκουνα πέδιλα με λεπτά λουράκια (Μαύρα / Μεταλλιζέ)', tones: ['red', 'dark', 'glitter'], styles: ['slim', 'party'], dress: 'Βραδινό φόρεμα ή κομψό σετ για Κατάληψη της Βίλας', gift: { points: 200, tokens: 1 }, giftText: '+200 Πόντοι & 1 Χρυσό Token' },
  { id: 'lounge_mules', name: 'Lounge Mules', shoe: 'Σατέν mules με χαμηλό τακούνι ή διακοσμητικό φιόγκο', tones: ['nude', 'pastel'], styles: ['slim', 'arch'], dress: 'Σατέν κιμονό ή chic loungewear για Κλασική Ήπειρο', gift: { flag: 'mbox' }, giftText: 'Μυστικό Κουτί Έκπληξης στην 1η πράξη' },
  { id: 'lux_slippers', name: 'Luxury Slippers', shoe: 'Βελούδινες ή σατέν παντόφλες βίλας (Champagne / Rose)', tones: ['natural', 'pastel', 'nude'], styles: ['slim', 'arch'], dress: 'Μεταξωτές πιτζάμες για Κλείδωμα με Πιτζάμες', gift: { flag: 'freePass' }, giftText: 'Κάρτα «ΠΑΣΟ Χωρίς Κόστος» (1 χρήση)' },
  { id: 'fluffy_slides', name: 'Fluffy Slides', shoe: 'Γούνινες παντόφλες (Faux Fur Slides)', tones: ['neon'], styles: ['party', 'sport'], dress: 'Cozy σετ ή oversized πουκάμισο για 48h / 72h Μαραθώνιο', gift: { loot: 2, flag: 'immune' }, giftText: '+2 Λεία & Ασυλία από τον 1ο Τροχό' },
  { id: 'glam_flats', name: 'Glam Flats', shoe: 'Μπαλαρίνες ή σανδάλια με στρας / δεσίματα στον αστράγαλο', tones: ['glitter', 'white'], styles: ['party', 'slim'], dress: 'Καλοκαιρινό / Bachelorette σύνολο', gift: { flag: 'double' }, giftText: 'Διπλοί Πόντοι στην επόμενη δοκιμασία' },
  { id: 'barefoot', name: 'No-Slip Socks / Barefoot', shoe: 'Αντιολισθητικά καλτσάκια βίλας ή ξυπόλητη συμμετοχή', tones: ['natural'], styles: ['sport', 'arch'], dress: 'Αθλητικό / άνετο look για Σύλληψη & Ληστεία', gift: { points: 150, wanted: -1 }, giftText: '+150 Πόντοι & Μείωση Wanted (−1)' },
];
export const scanById = (id) => SCAN_CATALOG.find((x) => x.id === id) || null;
