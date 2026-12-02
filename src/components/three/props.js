import { canvasTexture, chrome, gold, easeOutBack, easeOutCubic, easeInOutCubic, seg } from '@/components/three/kit';
import { makeLegFoot, skinMaterials } from '@/components/three/anatomy'; // 15.13.0 · ρεαλιστικά μέλη

// 15.2.0 · 3D αντικείμενα ποινών (PDF «Version 15»), φτιαγμένα από κώδικα — χωρίς αρχεία, ελαφριά για Smart TV.
// makeProp(THREE, kind, { side, night, tone, low }) → { group, animate(k, mode, t) }
//   k: 0→1 πρόοδος του animation χρήσης/αφαίρεσης · mode: 'on' (μπαίνει/κλειδώνει) | 'off' (βγαίνει/σπάει) · t: δευτερόλεπτα
// Όλα έχουν μέγεθος ~1 μονάδα και «πατούν» στο y = 0.

const toneColor = (tone) => (tone === 'red' ? 0xFF3B5C : 0xE8C26B);

// ---------------- Μεταλλικές χειροπέδες ----------------
// Δύο χρωμιωμένα βραχιόλια με βραχίονα που κλείνει με «κλικ», ανάγλυφη αλυσίδα 3 κρίκων, κλειδαρότρυπα, ένδειξη LED.
function cuffs(THREE, { tone, low }) {
  const group = new THREE.Group();
  const steel = chrome(THREE, { roughness: 0.14 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2a2d33, metalness: 0.9, roughness: 0.35 });
  const ledMat = new THREE.MeshStandardMaterial({ color: toneColor(tone), emissive: toneColor(tone), emissiveIntensity: 0, roughness: 0.4 });
  const segs = low ? 24 : 48;
  const makeCuff = (x, flip) => {
    const cuff = new THREE.Group(); cuff.position.set(x, 0.45, 0);
    const fixed = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.055, 14, segs, Math.PI * 1.15), steel);
    fixed.rotation.z = flip ? Math.PI * 0.42 : Math.PI * 0.42; cuff.add(fixed);
    // βραχίονας που κλείνει (μεντεσές στο πάνω άκρο)
    const hinge = new THREE.Group(); hinge.position.set(0, 0.3, 0); cuff.add(hinge);
    const arm = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.045, 12, segs, Math.PI * 0.85), dark);
    arm.position.set(0, -0.3, 0); arm.rotation.z = -Math.PI * 0.43; hinge.add(arm);
    // δόντια του βραχίονα
    for (let i = 0; i < 6; i += 1) {
      const a = -Math.PI * 0.43 + (i / 6) * Math.PI * 0.8;
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.05, 0.06), dark);
      tooth.position.set(Math.cos(a) * 0.255, -0.3 + Math.sin(a) * 0.255, 0); tooth.rotation.z = a;
      hinge.add(tooth);
    }
    // κουτί κλειδαριάς + κλειδαρότρυπα + LED
    const lock = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.13), steel); lock.position.set(0, 0.33, 0); cuff.add(lock);
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.02, 10), dark); hole.rotation.x = Math.PI / 2; hole.position.set(0, 0.33, 0.07); cuff.add(hole);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), ledMat); led.position.set(0.06, 0.36, 0.07); cuff.add(led);
    group.add(cuff);
    return { cuff, hinge };
  };
  const L = makeCuff(-0.42, false);
  const R = makeCuff(0.42, true);
  // αλυσίδα: 3 κρίκοι που εναλλάσσουν επίπεδο
  const links = [];
  for (let i = 0; i < 3; i += 1) {
    const link = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.022, 10, 20), steel);
    link.scale.set(1.35, 1, 1);
    link.position.set(-0.16 + i * 0.16, 0.8, 0);
    link.rotation.x = i % 2 ? Math.PI / 2 : 0;
    group.add(link); links.push(link);
  }
  const animate = (k, mode) => {
    // on: οι βραχίονες κλείνουν (ανοιχτοί 1.5 rad → 0) με αναπήδηση «κλικ», ανάβει η ένδειξη
    // off: ανοίγουν και τα βραχιόλια απομακρύνονται (σπάει η αλυσίδα — ελευθερία)
    const close = mode === 'off' ? 1 - easeOutCubic(k) : easeOutBack(Math.min(1, k * 1.15));
    const open = 1.5 * (1 - close);
    L.hinge.rotation.z = open; R.hinge.rotation.z = -open;
    ledMat.emissiveIntensity = mode === 'on' && k > 0.85 ? 2.4 : mode === 'off' ? 0 : 0.2;
    const apart = mode === 'off' ? easeOutCubic(seg(k, 0.4, 1)) : 0;
    L.cuff.position.x = -0.42 - apart * 0.6; L.cuff.rotation.z = apart * 0.6;
    R.cuff.position.x = 0.42 + apart * 0.6; R.cuff.rotation.z = -apart * 0.6;
    links[0].position.x = -0.16 - apart * 0.5; links[2].position.x = 0.16 + apart * 0.5;
    links[1].position.y = 0.8 - apart * 0.5; links[1].rotation.z = apart * 2;
  };
  return { group, animate };
}

// ---------------- Σχοινί ----------------
// Σωλήνας σε σπείρα γύρω από νοητό αστράγαλο, με ανάγλυφη πλέξη (υφή) και κόμπο. Σφίγγει / λύνεται.
function rope(THREE, { tone, low }) {
  const group = new THREE.Group();
  const braid = canvasTexture(THREE, 256, 64, (g, w, h) => {
    g.fillStyle = '#C9A46B'; g.fillRect(0, 0, w, h);
    for (let x = -h; x < w + h; x += 16) {
      g.strokeStyle = 'rgba(80,52,18,.55)'; g.lineWidth = 6; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + h, h); g.stroke();
      g.strokeStyle = 'rgba(255,236,196,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 5, 0); g.lineTo(x + 5 + h, h); g.stroke();
    }
  });
  braid.wrapS = THREE.RepeatWrapping; braid.wrapT = THREE.RepeatWrapping; braid.repeat.set(18, 1);
  const mat = new THREE.MeshStandardMaterial({ map: braid, roughness: 0.85, metalness: 0 });
  const turns = 3.2;
  const coil = new THREE.Group(); coil.position.y = 0.45; group.add(coil);
  // 15.13.0 · δύο ρεαλιστικοί αστράγαλοι/πέλματα δεμένα μαζί (δάχτυλα προς τα εμπρός)
  const skinM = skinMaterials(THREE);
  [-1, 1].forEach((sd) => {
    const l = makeLegFoot(THREE, { low, legLen: 0.6, mats: skinM });
    l.group.scale.set(1.35, 1.35, sd * 1.35); l.group.rotation.y = -Math.PI / 2 + sd * 0.05;
    l.group.position.set(sd * 0.15, 0.19, -0.05); group.add(l.group);
  });
  class Helix extends THREE.Curve {
    getPoint(u) { const a = u * Math.PI * 2 * turns; return new THREE.Vector3(Math.cos(a) * 0.34, (u - 0.5) * 0.55, Math.sin(a) * 0.34); }
  }
  const geo = new THREE.TubeGeometry(new Helix(), low ? 90 : 180, 0.055, low ? 6 : 10, false);
  const tube = new THREE.Mesh(geo, mat); coil.add(tube);
  const total = geo.index ? geo.index.count : geo.attributes.position.count;
  // κόμπος + δύο ελεύθερες άκρες
  const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(0.09, 0.035, low ? 40 : 80, 8, 2, 3), mat);
  knot.position.set(0.36, 0.72, 0.05); group.add(knot);
  const endGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.32, 8);
  const e1 = new THREE.Mesh(endGeo, mat); e1.position.set(0.42, 0.52, 0.12); e1.rotation.z = 0.5; group.add(e1);
  const e2 = new THREE.Mesh(endGeo, mat); e2.position.set(0.3, 0.5, 0.18); e2.rotation.z = -0.3; group.add(e2);
  // λεπτή ένδειξη (κόκκινο/χρυσό δαχτυλίδι) όταν κλειδώσει
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.012, 6, 48), new THREE.MeshBasicMaterial({ color: toneColor(tone), transparent: true, opacity: 0 }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.45; group.add(ring);
  const animate = (k, mode) => {
    const tight = mode === 'off' ? 1 - easeInOutCubic(k) : easeOutCubic(k);
    const shown = mode === 'off' ? 1 - easeInOutCubic(seg(k, 0.3, 1)) : easeOutCubic(seg(k, 0, 0.7));
    geo.setDrawRange(0, Math.max(6, Math.floor(total * shown / 6) * 6));
    const loose = 1 + (1 - tight) * 0.45;
    coil.scale.set(loose, 1, loose);
    knot.visible = shown > 0.85; e1.visible = knot.visible; e2.visible = knot.visible;
    ring.material.opacity = mode === 'on' && k > 0.8 ? 0.9 : 0;
  };
  return { group, animate };
}

// ---------------- Σαγιονάρες ----------------
// Ελαφρύ πέλμα με περίγραμμα ποδιού και λουράκι σε σχήμα Y.
function flipflops(THREE, { low }) {
  const group = new THREE.Group();
  const solePalette = [0xFF6FAE, 0x15121a];
  const make = (x, mirror, color) => {
    const one = new THREE.Group(); one.position.x = x;
    const s = new THREE.Shape();
    // περίγραμμα πέλματος (μύτη +z)
    s.moveTo(0, -0.42); s.bezierCurveTo(0.17, -0.42, 0.18, -0.2, 0.15, 0);
    s.bezierCurveTo(0.12, 0.18, 0.2, 0.32, 0.12, 0.42); s.bezierCurveTo(0.04, 0.5, -0.1, 0.5, -0.14, 0.38);
    s.bezierCurveTo(-0.17, 0.2, -0.12, 0.05, -0.14, -0.1); s.bezierCurveTo(-0.16, -0.3, -0.12, -0.42, 0, -0.42);
    const soleGeo = new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: low ? 1 : 3, curveSegments: low ? 8 : 18 });
    const sole = new THREE.Mesh(soleGeo, new THREE.MeshStandardMaterial({ color, roughness: 0.6 }));
    sole.rotation.x = -Math.PI / 2; sole.scale.x = mirror ? -1 : 1; one.add(sole);
    const strapMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, metalness: 0.1 });
    const post = new THREE.Vector3(mirror ? 0.02 : -0.02, 0.06, -0.3);
    [[0.15, 0.06, 0.02], [-0.15, 0.06, 0.04]].forEach(([sx, sy, sz]) => {
      const curve = new THREE.QuadraticBezierCurve3(post, new THREE.Vector3(sx * 0.6, 0.2, -0.15), new THREE.Vector3(sx * (mirror ? -1 : 1), sy, sz));
      one.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.025, 8, false), strapMat));
    });
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), strapMat); knob.position.copy(post); one.add(knob);
    group.add(one);
    return one;
  };
  const a = make(-0.22, false, solePalette[0]);
  const b = make(0.22, true, solePalette[1]);
  const animate = (k, mode) => {
    const drop = mode === 'off' ? easeInOutCubic(k) : 1 - easeOutBack(Math.min(1, k * 1.1));
    [a, b].forEach((o, i) => { o.position.y = drop * (0.8 + i * 0.2); o.rotation.z = drop * (i ? -0.5 : 0.5); });
  };
  return { group, animate };
}

// ---------------- Παπούτσι (γόβα) ----------------
const SHOE_FIT = { x: -0.19, y: 0.48, s: 1.25, rot: -0.62, legRot: -0.08 };
// Σόλα + πλαϊνό περίγραμμα γόβας + λεπτό τακούνι· νοητό πόδι από το οποίο βγαίνει (αριστερό/δεξί).
function shoe(THREE, { side, low }) {
  const group = new THREE.Group();
  const lacquer = new THREE.MeshStandardMaterial({ color: 0x0b0b10, metalness: 0.3, roughness: 0.18 });
  const sole = new THREE.MeshStandardMaterial({ color: 0x8a0f24, roughness: 0.5 });
  const shoeG = new THREE.Group(); group.add(shoeG);
  // 15.14.0 · αληθινή γόβα που ακολουθεί το πόδι: φτιάχνεται στις συντεταγμένες του πέλματος (ίδιο fit),
  // λουστρίνι μύτη, κούπα φτέρνας, χαμηλά πλαϊνά (φαίνεται το πάνω μέρος του ποδιού), κόκκινη σόλα, στιλέτο.
  lacquer.roughness = 0.12; lacquer.metalness = 0.2; lacquer.userData.smooth = true; sole.userData.smooth = true;
  const fit = new THREE.Group(); fit.position.set(SHOE_FIT.x, SHOE_FIT.y, 0); fit.scale.setScalar(SHOE_FIT.s); shoeG.add(fit);
  const pivot = new THREE.Group(); pivot.rotation.z = SHOE_FIT.rot; fit.add(pivot);
  const segs = low ? 16 : 32;
  const part = (geo, mat, [x, y, z], [sx, sy, sz] = [1, 1, 1], rot = null) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); if (rot) m.rotation.set(...rot); pivot.add(m); return m; };
  part(new THREE.SphereGeometry(0.1, segs, segs / 2), lacquer, [0.35, -0.115, 0.005], [1.32, 0.62, 1.32]); // μύτη (κλειστή)
  part(new THREE.SphereGeometry(0.1, segs, segs / 2, Math.PI / 2, Math.PI, Math.PI * 0.42, Math.PI * 0.58), new THREE.MeshStandardMaterial({ color: 0x0b0b10, metalness: 0.2, roughness: 0.12, side: THREE.DoubleSide }), [-0.1, -0.072, 0], [1.08, 1.05, 1.12], [0, Math.PI, 0]); // κούπα φτέρνας: μόνο το κάτω-πίσω τέταρτο (ανοιχτή από πάνω)
  part(new THREE.CapsuleGeometry(0.1, 0.34, 4, segs), lacquer, [0.1, -0.13, 0], [0.42, 1, 1.32], [0, 0, Math.PI / 2]); // χαμηλά πλαϊνά
  part(new THREE.CapsuleGeometry(0.095, 0.5, 4, segs), sole, [0.12, -0.166, 0], [0.09, 1, 1.05], [0, 0, Math.PI / 2]); // κόκκινη σόλα
  // στιλέτο: από κάτω από τη φτέρνα μέχρι το πάτωμα (υπολογίζεται από τη θέση της φτέρνας)
  fit.updateMatrixWorld(true);
  const heelPt = new THREE.Vector3(-0.13, -0.17, 0).applyMatrix4(pivot.matrixWorld).applyMatrix4(new THREE.Matrix4().copy(group.matrixWorld).invert());
  const hh = Math.max(0.05, heelPt.y);
  const heel = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.016, hh, 14), lacquer); heel.position.set(heelPt.x + 0.01, hh / 2, 0); shoeG.add(heel);
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.012, 10), sole); tip.position.set(heelPt.x + 0.01, 0.006, 0); shoeG.add(tip);
  // 15.13.0 · ρεαλιστικό πόδι (γάμπα + πέλμα με δάχτυλα) σε θέση γόβας: φτέρνα ψηλά, δάχτυλα στη μύτη
  const lf = makeLegFoot(THREE, { low, legLen: 0.5 });
  const foot = lf.group; group.add(foot);
  foot.position.set(SHOE_FIT.x, SHOE_FIT.y, 0); foot.scale.setScalar(SHOE_FIT.s);
  lf.foot.rotation.z = SHOE_FIT.rot; lf.leg.rotation.z = SHOE_FIT.legRot;
  if (side === 'L') group.scale.x = -1;
  const animate = (k, mode) => {
    // off: το παπούτσι γλιστράει από τη φτέρνα και πέφτει στο πλάι· on: αντίστροφα
    const out = mode === 'off' ? easeInOutCubic(k) : 1 - easeOutCubic(k);
    shoeG.position.set(-out * 0.35, out * 0.25 - easeOutCubic(seg(out, 0.6, 1)) * 0.2, out * 0.55);
    shoeG.rotation.set(0, out * 0.9, -out * 0.55);
    // 15.14.0 · χωρίς τη γόβα το πόδι κατεβαίνει και πατάει ίσια (δεν μένει «στις μύτες» στον αέρα)
    const flat = easeInOutCubic(seg(out, 0.35, 1));
    lf.foot.rotation.z = SHOE_FIT.rot * (1 - flat);
    foot.position.y = SHOE_FIT.y - flat * 0.3;
    foot.visible = true;
  };
  return { group, animate };
}

// ---------------- Κάλτσα ----------------
// Πλεκτή κάλτσα (λωρίδες) γύρω από πόδι· τραβιέται από τα δάχτυλα. Νυχτερινή εκδοχή: φεγγαράκι.
function sock(THREE, { side, night, low }) {
  const group = new THREE.Group();
  const knit = canvasTexture(THREE, 128, 256, (g, w, h) => {
    g.fillStyle = night ? '#3B3A6B' : '#F5F1E8'; g.fillRect(0, 0, w, h);
    g.fillStyle = night ? '#8C86FF' : '#FF6FAE';
    for (let y = 0; y < h; y += 48) g.fillRect(0, y, w, 14);
    g.strokeStyle = 'rgba(0,0,0,.08)'; g.lineWidth = 2;
    for (let x = 0; x < w; x += 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  });
  const mat = new THREE.MeshStandardMaterial({ map: knit, roughness: 0.95 });
  // 15.13.0 · ρεαλιστικό πόδι μέσα στην κάλτσα (αστράγαλος στο x -0.3)
  const lf = makeLegFoot(THREE, { low, legLen: 0.55 });
  lf.group.scale.setScalar(1.3); lf.group.position.set(-0.3, 0.18, 0); group.add(lf.group);
  const sockG = new THREE.Group(); group.add(sockG);
  const sFoot = new THREE.Mesh(new THREE.CapsuleGeometry(0.118, 0.6, 6, low ? 10 : 18), mat); sFoot.rotation.z = Math.PI / 2; sFoot.position.set(-0.14, 0.1, 0); sFoot.scale.set(0.9, 1, 1.12); sockG.add(sFoot);
  const sLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.118, 0.42, low ? 10 : 18, 1, true), mat); sLeg.position.set(-0.3, 0.38, 0); sockG.add(sLeg);
  const cuffRing = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.02, 8, 24), mat); cuffRing.rotation.x = Math.PI / 2; cuffRing.position.set(-0.3, 0.59, 0); sockG.add(cuffRing);
  let moon = null;
  if (night) {
    const s = new THREE.Shape(); s.absarc(0, 0, 0.14, 0, Math.PI * 2, false);
    const h = new THREE.Path(); h.absarc(0.06, 0.04, 0.12, 0, Math.PI * 2, true); s.holes.push(h);
    moon = new THREE.Mesh(new THREE.ShapeGeometry(s, 24), new THREE.MeshBasicMaterial({ color: 0xF7E3A8 }));
    moon.position.set(0.35, 0.85, 0); group.add(moon);
  }
  if (side === 'L') group.scale.x = -1;
  const animate = (k, mode, t) => {
    // off: η κάλτσα τραβιέται από τα δάχτυλα (μακραίνει, γλιστράει έξω, πέφτει)· on: φοριέται
    const out = mode === 'off' ? easeInOutCubic(k) : 1 - easeOutCubic(k);
    sockG.position.set(out * 0.75, out * 0.15, out * 0.2);
    sockG.scale.set(1 + out * 0.25, 1 - out * 0.1, 1 - out * 0.1);
    sockG.rotation.z = -out * 0.35;
    if (moon) moon.position.y = 0.85 + Math.sin(t * 1.5) * 0.04;
  };
  return { group, animate };
}

// ---------------- Σύμβολα τροχών (απλά, ελαφριά) ----------------
function simple(THREE, kind) {
  const group = new THREE.Group();
  const g = gold(THREE, { roughness: 0.25 });
  // απλό διάφανο «γυαλί» (χωρίς transmission: δεν χρειάζεται επιπλέον πέρασμα απόδοσης στην TV)
  const glass = new THREE.MeshStandardMaterial({ color: 0xDDEFFF, metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.45 });
  const fabric = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 });
  const add = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); group.add(m); return m; };
  if (kind === 'shot') {
    add(new THREE.CylinderGeometry(0.22, 0.17, 0.5, 20, 1, true), glass, 0, 0.25);
    add(new THREE.CylinderGeometry(0.2, 0.16, 0.3, 20), new THREE.MeshStandardMaterial({ color: 0xE8C26B, transparent: true, opacity: 0.85 }), 0, 0.17);
  } else if (kind === 'ice') {
    const m = add(new THREE.RoundedBoxGeometry(0.5, 0.5, 0.5, 3, 0.07), glass, 0, 0.3);
    m.rotation.set(0.4, 0.6, 0.2);
  } else if (kind === 'mask') {
    const s = new THREE.Shape();
    s.moveTo(-0.5, 0); s.bezierCurveTo(-0.5, 0.22, -0.18, 0.26, 0, 0.14); s.bezierCurveTo(0.18, 0.26, 0.5, 0.22, 0.5, 0);
    s.bezierCurveTo(0.5, -0.2, 0.2, -0.22, 0, -0.1); s.bezierCurveTo(-0.2, -0.22, -0.5, -0.2, -0.5, 0);
    const m = add(new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 }), fabric(0x2A1546), 0, 0.4);
    m.position.z = -0.03;
    add(new THREE.TorusGeometry(0.52, 0.015, 6, 40, Math.PI), fabric(0x2A1546), 0, 0.4).rotation.x = Math.PI / 2;
  } else if (kind === 'feather') {
    const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(0.22, 0.3, 0.18, 0.75, 0, 1); s.bezierCurveTo(-0.18, 0.75, -0.22, 0.3, 0, 0);
    const m = add(new THREE.ShapeGeometry(s, 20), new THREE.MeshStandardMaterial({ color: 0xFF9FD0, side: THREE.DoubleSide, roughness: 0.9 }), 0, 0.05);
    m.rotation.z = -0.35;
    add(new THREE.CylinderGeometry(0.012, 0.012, 1.05, 6), g, 0.17, 0.5).rotation.z = -0.35;
  } else if (kind === 'tray') {
    add(new THREE.CylinderGeometry(0.5, 0.5, 0.04, 32), g, 0, 0.3);
    add(new THREE.CylinderGeometry(0.12, 0.09, 0.32, 16, 1, true), glass, -0.15, 0.48);
    add(new THREE.CylinderGeometry(0.12, 0.09, 0.32, 16, 1, true), glass, 0.18, 0.48);
  } else if (kind === 'dance') {
    // νότα μουσικής
    add(new THREE.SphereGeometry(0.16, 16, 12), g, -0.12, 0.2).scale.set(1.25, 0.9, 0.9);
    add(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 8), g, 0.06, 0.55);
    add(new THREE.BoxGeometry(0.28, 0.07, 0.05), g, 0.18, 0.86).rotation.z = -0.4;
  } else if (kind === 'chair') {
    const wood = fabric(0x6B3A1E);
    add(new THREE.BoxGeometry(0.6, 0.06, 0.55), wood, 0, 0.42);
    add(new THREE.BoxGeometry(0.6, 0.55, 0.06), wood, 0, 0.72, -0.25);
    [[-0.26, -0.24], [0.26, -0.24], [-0.26, 0.24], [0.26, 0.24]].forEach(([x, z]) => add(new THREE.BoxGeometry(0.05, 0.42, 0.05), wood, x, 0.21, z));
  } else if (kind === 'sofa') {
    const c = fabric(0x7A1F3D);
    add(new THREE.RoundedBoxGeometry(1, 0.22, 0.5, 2, 0.06), c, 0, 0.22);
    add(new THREE.RoundedBoxGeometry(1, 0.42, 0.14, 2, 0.06), c, 0, 0.45, -0.2);
    add(new THREE.RoundedBoxGeometry(0.14, 0.3, 0.5, 2, 0.05), c, -0.5, 0.33);
    add(new THREE.RoundedBoxGeometry(0.14, 0.3, 0.5, 2, 0.05), c, 0.5, 0.33);
  } else if (kind === 'bed') {
    add(new THREE.BoxGeometry(1, 0.16, 0.7), fabric(0x3A2A1A), 0, 0.12);
    add(new THREE.RoundedBoxGeometry(0.98, 0.12, 0.68, 2, 0.04), fabric(0xF5F1E8), 0, 0.26);
    add(new THREE.RoundedBoxGeometry(0.34, 0.1, 0.2, 2, 0.04), fabric(0xFFFFFF), -0.25, 0.37, -0.2);
    add(new THREE.BoxGeometry(1, 0.5, 0.06), fabric(0x3A2A1A), 0, 0.35, -0.35);
  }
  const animate = (k) => { group.position.y = (1 - easeOutBack(Math.min(1, k))) * 0.6; };
  return { group, animate };
}

export function makeProp(THREE, kind, opts = {}) {
  const o = { side: null, night: false, tone: 'gold', low: false, ...opts };
  switch (kind) {
    case 'cuffs': return cuffs(THREE, o);
    case 'rope': return rope(THREE, o);
    case 'flipflops': return flipflops(THREE, o);
    case 'shoe': return shoe(THREE, o);
    case 'sock': return sock(THREE, o);
    default: return simple(THREE, kind);
  }
}
