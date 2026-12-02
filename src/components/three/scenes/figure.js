import { studioEnv, chrome, softShadow, neon, textSprite, seg, easeOutCubic } from '@/components/three/kit';
import { dressDungeon } from '@/components/three/dungeon'; // 15.9.0 · σκηνικό όπως τα δείγματα

// 13.2.0 · 🧍 Φιγούρα δοκιμασίας: στιλιζαρισμένη «κούκλα» τηλεοπτικού show (όχι ρεαλιστικός άνθρωπος),
// με πιτζάμα στο χρώμα της παίκτριας, που δείχνει με κίνηση τι ζητά η δοκιμασία.
// Πάντα ντυμένη, χαρούμενη, χωρίς τίποτα σεξουαλικό. Αξεσουάρ: ασημένιες μεταλλικές χειροπέδες με αλυσίδα,
// λευκό βαμβακερό σχοινί με κόμπο, λαστιχένιες σαγιονάρες με δίχαλο, φτερό, μάσκα ύπνου, παπούτσι/κάλτσα.
// data = { trial: 'cuffs'|'bounddance'|'feettie'|'flipflops'|'toetie'|'tickle'|'tiptoe'|'onefoot'|'shoe'|'sock'|'mask'|'hogtie'|'nightsock', color: '#hex' }

const SKIN = 0xf0c7a6;
const HAIR = 0x2a1a14;

export const FIGURE_TRIALS = ['cuffs', 'bounddance', 'feettie', 'flipflops', 'toetie', 'tickle', 'tiptoe', 'onefoot', 'shoe', 'sock', 'mask', 'hogtie', 'nightsock'];

function limb(THREE, len, r, mat) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 14), mat);
  m.position.y = -len / 2;
  g.add(m);
  return g;
}

export function buildFigure(THREE, { renderer, low }) {
  const scene = new THREE.Scene();
  const env = studioEnv(THREE, renderer, scene);
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
  camera.position.set(0.85, 1.15, 4.75);
  camera.lookAt(0, 0.85, 0);
  scene.add(new THREE.AmbientLight(0xffffff, 0.45));
  const key = new THREE.DirectionalLight(0xfff1e6, 1.6); key.position.set(2, 4, 3); scene.add(key);
  const rim = new THREE.DirectionalLight(0xff2fb3, 1.2); rim.position.set(-3, 2, -2); scene.add(rim);

  // πάτωμα: φωτεινός δίσκος + σκιά
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.9, 0.05, 64), new THREE.MeshStandardMaterial({ color: 0x1a0f2e, metalness: 0.4, roughness: 0.5 }));
  disc.position.y = -0.025;
  scene.add(disc);
  const discRing = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.015, 8, 96), neon(THREE, 0xe8c26b, 1.8));
  discRing.rotation.x = Math.PI / 2;
  scene.add(discRing);
  const shadow = softShadow(THREE, 1.1, 0.5);
  shadow.position.y = 0.004;
  scene.add(shadow);

  const skin = new THREE.MeshStandardMaterial({ color: SKIN, roughness: 0.6 });
  const pj = new THREE.MeshStandardMaterial({ color: 0xe8c26b, roughness: 0.42, metalness: 0.05, envMapIntensity: 0.35 }); // σατέν πιτζάμα
  const pjDark = new THREE.MeshStandardMaterial({ color: 0xb08c3e, roughness: 0.4, metalness: 0.1 });
  const hairMat = new THREE.MeshStandardMaterial({ color: HAIR, roughness: 0.55 });
  const steel = chrome(THREE, { roughness: 0.12 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xf6f2e8, roughness: 0.95 });

  // ---------- σώμα ----------
  const root = new THREE.Group(); scene.add(root); // ολόκληρη η φιγούρα (θέση/στροφή)
  const hips = new THREE.Group(); root.add(hips);
  const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 14), pj); pelvis.scale.set(1.0, 0.7, 0.8); hips.add(pelvis);
  const spine = new THREE.Group(); spine.position.y = 0.05; hips.add(spine);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.3, 6, 16), pj); torso.position.y = 0.24; torso.scale.set(1, 1, 0.75); spine.add(torso);
  // κουμπιά πιτζάμας + γιακάς
  for (let i = 0; i < 3; i += 1) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 6), pjDark); b.position.set(0, 0.14 + i * 0.1, 0.115); spine.add(b); }
  const neck = new THREE.Group(); neck.position.y = 0.5; spine.add(neck);
  const neckM = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.08, 12), skin); neckM.position.y = 0.03; neck.add(neckM);
  const head = new THREE.Group(); head.position.y = 0.17; neck.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.115, 24, 18), skin); skull.scale.set(0.92, 1.05, 0.95); head.add(skull);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.122, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat); hair.rotation.x = -0.35; hair.position.set(0, 0.012, -0.012); head.add(hair);
  const bun = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), hairMat); bun.position.set(0, 0.07, -0.1); head.add(bun);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1b1020 });
  const eyes = [-0.04, 0.04].map((x) => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), eyeMat); e.position.set(x, 0.015, 0.105); head.add(e); return e; });
  const cheekMat = new THREE.MeshBasicMaterial({ color: 0xff8fa8, transparent: true, opacity: 0.55 });
  [-0.062, 0.062].forEach((x) => { const c = new THREE.Mesh(new THREE.CircleGeometry(0.018, 12), cheekMat); c.position.set(x, -0.022, 0.104); c.rotation.y = x > 0 ? 0.5 : -0.5; head.add(c); });
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x7a1830 }));
  mouth.position.set(0, -0.045, 0.1); mouth.rotation.x = -0.2; head.add(mouth);
  // μάσκα ύπνου (μόνο στη «μάσκα»)
  const sleepMask = new THREE.Mesh(new THREE.CylinderGeometry(0.119, 0.119, 0.045, 24, 1, true, -1.2, 2.4), new THREE.MeshStandardMaterial({ color: 0x15101c, roughness: 0.4, side: THREE.DoubleSide }));
  sleepMask.rotation.y = Math.PI / 2 + Math.PI / 2; sleepMask.position.y = 0.015; sleepMask.visible = false; head.add(sleepMask);

  const arm = (side) => {
    const sh = new THREE.Group(); sh.position.set(0.2 * side, 0.44, 0); spine.add(sh);
    sh.add(new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), pj));
    const upper = limb(THREE, 0.24, 0.05, pj); sh.add(upper);
    const elbow = new THREE.Group(); elbow.position.y = -0.29; upper.add(elbow);
    const fore = limb(THREE, 0.2, 0.042, pj); elbow.add(fore);
    const cuffBand = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.047, 0.03, 14), pjDark); cuffBand.position.y = -0.22; fore.add(cuffBand);
    const wrist = new THREE.Group(); wrist.position.y = -0.26; fore.add(wrist);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), skin); hand.scale.set(0.8, 1.15, 0.6); hand.position.y = -0.03; wrist.add(hand);
    return { sh, upper, elbow, fore, wrist, hand };
  };
  const leg = (side) => {
    const hip = new THREE.Group(); hip.position.set(0.09 * side, -0.03, 0); hips.add(hip);
    const thigh = limb(THREE, 0.36, 0.068, pj); hip.add(thigh);
    const knee = new THREE.Group(); knee.position.y = -0.43; thigh.add(knee);
    const shin = limb(THREE, 0.34, 0.055, pj); knee.add(shin);
    const ankle = new THREE.Group(); ankle.position.y = -0.41; knee.add(ankle);
    const footG = new THREE.Group(); ankle.add(footG);
    const ankleSkin = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), skin); footG.add(ankleSkin);
    const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.13, 6, 12), skin); foot.rotation.x = Math.PI / 2; foot.position.set(0, -0.025, 0.06); foot.scale.set(1, 1, 0.75); footG.add(foot);
    // σαγιονάρα με δίχαλο: σόλα + δύο λουράκια που ενώνονται ανάμεσα στο μεγάλο και το 2ο δάχτυλο
    const ff = new THREE.Group(); ff.position.set(0, -0.062, 0.055); footG.add(ff);
    const sole = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.17, 4, 12), new THREE.MeshStandardMaterial({ color: 0xff2fb3, roughness: 0.6 }));
    sole.rotation.x = Math.PI / 2; sole.scale.set(1, 1, 0.22); ff.add(sole);
    const strapMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
    const post = new THREE.Vector3(0.012 * -side, 0.03, 0.085);
    [[0.05, 0.03, -0.01], [-0.05, 0.03, -0.01]].forEach(([x, y, z]) => {
      const a = new THREE.Vector3(x, y - 0.025, z); const len = a.distanceTo(post);
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, len, 6), strapMat);
      s.position.copy(a).add(post).multiplyScalar(0.5); s.lookAt(post); s.rotateX(Math.PI / 2); ff.add(s);
    });
    const toePost = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.03, 6), strapMat); toePost.position.copy(post).add(new THREE.Vector3(0, -0.015, 0)); ff.add(toePost);
    // παπούτσι (sneaker) και κάλτσα
    const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.15, 6, 12), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 }));
    shoe.rotation.x = Math.PI / 2; shoe.position.set(0, -0.03, 0.06); shoe.scale.set(1.1, 1, 0.85); footG.add(shoe);
    const sock = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.15, 6, 12), new THREE.MeshStandardMaterial({ color: 0xf3eef8, roughness: 0.9 }));
    sock.rotation.x = Math.PI / 2; sock.position.set(0, -0.026, 0.06); footG.add(sock);
    return { hip, thigh, knee, shin, ankle, footG, ff, shoe, sock };
  };
  const L = arm(-1); const R = arm(1);
  const LL = leg(-1); const RL = leg(1);

  // ---------- αξεσουάρ ----------
  // χειροπέδες: δύο βραχιόλια + αλυσίδα (τοποθετούνται κάθε καρέ στους καρπούς)
  const cuffs = new THREE.Group(); scene.add(cuffs);
  const ringGeo = new THREE.TorusGeometry(0.05, 0.012, 10, 28);
  const cuffA = new THREE.Mesh(ringGeo, steel); const cuffB = new THREE.Mesh(ringGeo, steel);
  const lockGeo = new THREE.BoxGeometry(0.035, 0.03, 0.02);
  const lockA = new THREE.Mesh(lockGeo, steel); const lockB = new THREE.Mesh(lockGeo, steel);
  cuffs.add(cuffA, cuffB, lockA, lockB);
  const links = [];
  const linkGeo = new THREE.TorusGeometry(0.012, 0.0045, 6, 12);
  for (let i = 0; i < 5; i += 1) { const l = new THREE.Mesh(linkGeo, steel); links.push(l); cuffs.add(l); }
  // σχοινί στους αστραγάλους: 3 στροφές + κόμπος (γύρω και από τα δύο πόδια)
  const rope = new THREE.Group(); scene.add(rope);
  for (let i = 0; i < 3; i += 1) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.016, 8, 32), ropeMat); t.rotation.x = Math.PI / 2; t.position.y = (i - 1) * 0.03; t.scale.set(1, 0.62, 1); rope.add(t); }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), ropeMat); knot.position.set(0, 0, 0.075); rope.add(knot);
  [-1, 1].forEach((s) => { const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.01, 0.09, 6), ropeMat); tail.position.set(0.02 * s, -0.045, 0.085); tail.rotation.z = 0.35 * s; rope.add(tail); });
  // κορδόνι στους μεγάλους αντίχειρες
  const toeCord = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.008, 6, 20), ropeMat); scene.add(toeCord);
  // φτερό για το γαργάλημα
  const feather = new THREE.Group(); scene.add(feather);
  const quill = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.006, 0.34, 6), new THREE.MeshStandardMaterial({ color: 0xf7e3a8 })); feather.add(quill);
  const vane = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), new THREE.MeshStandardMaterial({ color: 0xff8fd1, roughness: 0.9, transparent: true, opacity: 0.92 }));
  vane.scale.set(0.55, 2.4, 0.12); vane.position.y = 0.06; feather.add(vane);
  feather.scale.setScalar(1.5);
  // παπούτσι που πετάει / κάλτσα που φεύγει
  const flyingShoe = RL.shoe.clone(); scene.add(flyingShoe);
  const flyingSock = RL.sock.clone(); scene.add(flyingSock);
  // καναπές-πουφ (γαργάλημα) / κρεβάτι (νυχτερινό)
  const pouf = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.4, 28), new THREE.MeshStandardMaterial({ color: 0xb79cf2, roughness: 0.85 })); pouf.position.set(0, 0.2, -0.05); root.add(pouf);
  const footrest = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.26), new THREE.MeshStandardMaterial({ color: 0x8f74d6, roughness: 0.85 })); footrest.position.set(0, 0.18, 0.66); root.add(footrest);
  const bed = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.3, 1.9), new THREE.MeshStandardMaterial({ color: 0xb79cf2, roughness: 0.85 })); bed.position.set(0, 0.15, 0); root.add(bed);
  const pillow = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.3, 4, 12), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 })); pillow.rotation.z = Math.PI / 2; pillow.position.set(0, 0.36, -0.78); root.add(pillow);
  const zzz = textSprite(THREE, [{ text: 'z z Z', px: 60, color: '#C9B4FF' }], { bg: '', border: '', scale: 0.5 }); scene.add(zzz);
  const laugh = textSprite(THREE, [{ text: 'χα χα!', px: 56, color: '#FFD23F' }], { bg: '', border: '', scale: 0.55 }); scene.add(laugh);

  const tmpA = new THREE.Vector3(); const tmpB = new THREE.Vector3(); const tmpC = new THREE.Vector3();
  const setArm = (a, sx, sy, sz, ex) => { a.sh.rotation.set(sx, sy, sz); a.elbow.rotation.set(ex, 0, 0); };
  const setLeg = (l, hx, hz, kx, ax = 0) => { l.hip.rotation.set(hx, 0, hz); l.knee.rotation.set(kx, 0, 0); l.ankle.rotation.set(ax, 0, 0); };
  // Δύο κόκαλα IK: ο καρπός πάει στο σημείο «target» (συντεταγμένες κορμού), ο αγκώνας προς το «pole».
  const UP = 0.29; const FORE = 0.26; const DOWN = new THREE.Vector3(0, -1, 0);
  const ik = (a, target, pole) => {
    const S = a.sh.position;
    const toT = tmpA.copy(target).sub(S);
    const d = Math.min(UP + FORE - 0.002, Math.max(0.05, toT.length()));
    const dir = toT.normalize();
    const cosA = Math.max(-1, Math.min(1, (UP * UP + d * d - FORE * FORE) / (2 * UP * d)));
    const ang = Math.acos(cosA);
    const perp = tmpB.copy(pole).sub(S); perp.sub(tmpC.copy(dir).multiplyScalar(perp.dot(dir))).normalize();
    const eDir = new THREE.Vector3().copy(dir).multiplyScalar(Math.cos(ang)).add(perp.multiplyScalar(Math.sin(ang))).normalize();
    a.sh.quaternion.setFromUnitVectors(DOWN, eDir);
    const E = new THREE.Vector3().copy(S).add(eDir.clone().multiplyScalar(UP));
    const wDir = new THREE.Vector3().copy(S).add(dir.multiplyScalar(d)).sub(E).normalize();
    wDir.applyQuaternion(a.sh.quaternion.clone().invert());
    a.elbow.quaternion.setFromUnitVectors(DOWN, wDir);
    a.fore.rotation.set(0, 0, 0);
  };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  const placeCuffs = (show, behind = false) => {
    cuffs.visible = show;
    if (!show) return;
    L.wrist.getWorldPosition(tmpA); R.wrist.getWorldPosition(tmpB);
    tmpA.y -= 0.0; tmpB.y -= 0.0;
    cuffA.position.copy(tmpA); cuffB.position.copy(tmpB);
    // βραχιόλια κάθετα στον πήχη
    L.fore.getWorldQuaternion(cuffA.quaternion); cuffA.rotateX(Math.PI / 2);
    R.fore.getWorldQuaternion(cuffB.quaternion); cuffB.rotateX(Math.PI / 2);
    lockA.position.copy(tmpA).add(tmpC.set(0, 0, behind ? -0.05 : 0.05).applyQuaternion(cuffA.quaternion.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2))));
    lockB.position.copy(tmpB).add(tmpC.set(0, 0, behind ? -0.05 : 0.05).applyQuaternion(cuffB.quaternion.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2))));
    lockA.quaternion.copy(cuffA.quaternion); lockB.quaternion.copy(cuffB.quaternion);
    links.forEach((l, i) => {
      const k = (i + 1) / (links.length + 1);
      l.position.lerpVectors(tmpA, tmpB, k);
      l.position.y -= Math.sin(Math.PI * k) * 0.025; // κρέμεται λίγο
      l.rotation.set(i % 2 ? Math.PI / 2 : 0, Math.atan2(tmpB.x - tmpA.x, tmpB.z - tmpA.z), 0);
    });
  };
  const placeRope = (show) => {
    rope.visible = show;
    if (!show) return;
    LL.ankle.getWorldPosition(tmpA); RL.ankle.getWorldPosition(tmpB);
    rope.position.lerpVectors(tmpA, tmpB, 0.5);
    rope.position.y += 0.05;
    LL.shin.getWorldQuaternion(rope.quaternion);
    rope.rotation.y = root.rotation.y;
  };

  let current = '';
  const update = (p, t, data = {}) => {
    const trial = FIGURE_TRIALS.includes(data.trial) ? data.trial : 'cuffs';
    if (data.color) { pj.color.set(data.color); pjDark.color.set(data.color).multiplyScalar(0.7); }
    if (trial !== current) { current = trial; }
    const intro = easeOutCubic(seg(p, 0, 1)); // 0→1 στο πρώτο ~1,2″
    // προεπιλογές
    root.position.set(0, 0, 0); root.rotation.set(0, Math.sin(t * 0.5) * 0.18 - 0.2, 0);
    hips.position.set(0, 0.86, 0); hips.rotation.set(0, 0, 0);
    spine.rotation.set(0, 0, 0); neck.rotation.set(0, 0, 0); head.rotation.set(0, 0, 0);
    setArm(L, 0.05, 0, 0.12, -0.2); setArm(R, 0.05, 0, -0.12, -0.2);
    setLeg(LL, 0, 0.03, 0); setLeg(RL, 0, -0.03, 0);
    let showCuffs = false; let cuffsBehind = false; let showRope = false; let ffOn = false; let shoeOn = false; let sockOn = false;
    sleepMask.visible = false; feather.visible = false; flyingShoe.visible = false; flyingSock.visible = false; toeCord.visible = false;
    pouf.visible = false; footrest.visible = false; bed.visible = false; pillow.visible = false; zzz.visible = false; laugh.visible = false;
    let laughK = 0.5 + 0.5 * Math.sin(t * 2); // πόσο ανοιχτό το στόμα
    const bounce = Math.abs(Math.sin(t * 3));

    const feetTogether = () => { setLeg(LL, 0, 0.07, 0); setLeg(RL, 0, -0.07, 0); };
    // καρποί ενωμένοι μπροστά στη μέση / πίσω στη μέση / ψηλά πάνω από το κεφάλι
    const cuffsFront = () => { ik(L, V(-0.045, 0.1, 0.24), V(-0.5, 0.3, -0.2)); ik(R, V(0.045, 0.1, 0.24), V(0.5, 0.3, -0.2)); showCuffs = true; };
    const cuffsBack = () => { ik(L, V(-0.045, 0.06, -0.2), V(-0.6, 0.3, 0.2)); ik(R, V(0.045, 0.06, -0.2), V(0.6, 0.3, 0.2)); showCuffs = true; cuffsBehind = true; };
    const cuffsUp = () => { ik(L, V(-0.04, 1.05, 0.06), V(-0.6, 0.6, 0)); ik(R, V(0.04, 1.05, 0.06), V(0.6, 0.6, 0)); showCuffs = true; };
    L.fore.rotation.set(0, 0, 0); R.fore.rotation.set(0, 0, 0);

    if (trial === 'cuffs') {
      cuffsFront();
      hips.position.y += bounce * 0.015;
      spine.rotation.z = Math.sin(t * 2) * 0.05;
      head.rotation.z = Math.sin(t * 2 + 1) * 0.12;
      ffOn = true;
    } else if (trial === 'bounddance') {
      cuffsBack();
      root.rotation.y = Math.sin(t * 0.7) * 1.1; // γυρίζει ώστε να φαίνονται οι χειροπέδες πίσω
      hips.position.x = Math.sin(t * 4) * 0.05; hips.rotation.z = Math.sin(t * 4) * 0.12;
      spine.rotation.z = -Math.sin(t * 4) * 0.15; head.rotation.z = Math.sin(t * 4) * 0.15;
      setLeg(LL, 0, 0.05 + Math.max(0, Math.sin(t * 4)) * 0.1, Math.max(0, Math.sin(t * 4)) * 0.4);
      setLeg(RL, 0, -0.05 - Math.max(0, -Math.sin(t * 4)) * 0.1, Math.max(0, -Math.sin(t * 4)) * 0.4);
      ffOn = true;
    } else if (trial === 'feettie' || trial === 'flipflops') {
      feetTogether(); showRope = true; ffOn = trial === 'flipflops' || true;
      const hop = Math.max(0, Math.sin(t * 4.2));
      hips.position.y += hop * 0.09;
      setArm(L, 0, 0, 1.1 + Math.sin(t * 4.2) * 0.15, -0.25); setArm(R, 0, 0, -1.1 - Math.sin(t * 4.2) * 0.15, -0.25);
      spine.rotation.z = Math.sin(t * 2.1) * 0.08;
      ffOn = true;
    } else if (trial === 'toetie') {
      feetTogether(); toeCord.visible = true;
      setArm(L, 0, 0, 0.9, -0.3); setArm(R, 0, 0, -0.9, -0.3);
      spine.rotation.z = Math.sin(t * 1.6) * 0.1; hips.position.x = Math.sin(t * 1.6) * 0.02;
    } else if (trial === 'tiptoe') {
      feetTogether();
      LL.ankle.rotation.x = 0.75; RL.ankle.rotation.x = 0.75;
      hips.position.y += 0.07 + Math.sin(t * 2.4) * 0.008;
      cuffsUp();
      spine.rotation.z = Math.sin(t * 1.7) * 0.04;
      showRope = true;
    } else if (trial === 'onefoot') {
      setLeg(RL, -1.15, -0.05, 1.7);
      hips.position.y += Math.abs(Math.sin(t * 3)) * 0.03;
      setArm(L, 0, 0, 1.3 + Math.sin(t * 3) * 0.2, -0.3); setArm(R, 0, 0, -1.3 + Math.sin(t * 3) * 0.2, -0.3);
      root.rotation.y += Math.sin(t * 1.5) * 0.3;
      ffOn = true;
    } else if (trial === 'shoe' || trial === 'sock') {
      setLeg(RL, -0.75, -0.04, 1.0, -0.2);
      setArm(L, -0.2, 0, 0.9, -0.6); setArm(R, -0.5, 0, -0.3, -1.4);
      const cyc = (t % 2.6) / 2.6;
      const off = seg(cyc, 0.25, 0.6);
      RL.footG.getWorldPosition(tmpA);
      if (trial === 'shoe') {
        shoeOn = true; RL.shoe.visible = false; LL.shoe.visible = true;
        flyingShoe.visible = cyc < 0.9;
        flyingShoe.position.set(tmpA.x + off * 0.6, tmpA.y - 0.03 + Math.sin(off * Math.PI) * 0.45, tmpA.z + 0.06 + off * 0.5);
        flyingShoe.rotation.set(Math.PI / 2 + off * 6, off * 3, 0);
        sockOn = true;
      } else {
        sockOn = true; RL.sock.visible = false;
        flyingSock.visible = cyc < 0.9;
        flyingSock.position.set(tmpA.x + off * 0.25, tmpA.y - 0.026 + off * 0.3, tmpA.z + 0.06 + off * 0.35);
        flyingSock.rotation.set(Math.PI / 2 - off * 1.5, 0, off * 1.2);
      }
    } else if (trial === 'mask') {
      sleepMask.visible = true;
      setArm(L, -1.3 + Math.sin(t * 1.4) * 0.25, 0, 0.25, -0.2); setArm(R, -1.3 + Math.cos(t * 1.4) * 0.25, 0, -0.25, -0.2);
      root.rotation.y += Math.sin(t * 0.9) * 0.5;
      head.rotation.y = Math.sin(t * 1.3) * 0.3;
      laughK = 0.35;
      ffOn = true;
    } else if (trial === 'tickle') {
      // καθισμένη στο πουφ, πόδια στο σκαμπό με τις πατούσες προς την κάμερα, φτερό στις πατούσες
      pouf.visible = true; footrest.visible = true;
      root.rotation.y = 0.95 + Math.sin(t * 0.4) * 0.08; // από το πλάι: φαίνονται οι πατούσες και το φτερό
      hips.position.set(0, 0.48, -0.05);
      setLeg(LL, -1.45, 0.06, 0.1, -0.35); setLeg(RL, -1.45, -0.06, 0.1, -0.35);
      const shake = Math.sin(t * 22) * 0.03 * (0.6 + 0.4 * Math.sin(t * 3));
      spine.rotation.set(-0.25 + shake, 0, shake * 2);
      head.rotation.set(-0.35 + Math.sin(t * 9) * 0.06, 0, Math.sin(t * 7) * 0.1);
      setArm(L, -0.4, 0, 0.55, -1.6); setArm(R, -0.4, 0, -0.55, -1.6); // χέρια στην κοιλιά από τα γέλια
      LL.footG.getWorldPosition(tmpA); RL.footG.getWorldPosition(tmpB);
      feather.visible = true;
      const sweep = Math.sin(t * 5);
      feather.position.lerpVectors(tmpA, tmpB, 0.5 + sweep * 0.5);
      feather.position.add(tmpC.set(0.03, -0.02 + Math.sin(t * 11) * 0.03, 0.16).applyAxisAngle(new THREE.Vector3(0, 1, 0), root.rotation.y));
      feather.rotation.set(1.1, root.rotation.y, 0.6 + sweep * 0.4);
      laughK = 0.8 + 0.2 * Math.sin(t * 14);
      laugh.visible = true;
      neck.getWorldPosition(tmpC); laugh.position.set(tmpC.x + 0.32, tmpC.y + 0.32 + Math.sin(t * 3) * 0.03, tmpC.z);
    } else if (trial === 'hogtie') {
      // «σκηνή σύλληψης»: γονατιστή, χέρια με χειροπέδες πίσω, αστράγαλοι δεμένοι
      hips.position.y = 0.5;
      root.rotation.y = 1.05 + Math.sin(t * 0.5) * 0.15; // προφίλ: φαίνονται γόνατα, σχοινί και χειροπέδες
      setLeg(LL, 0.05, 0.06, 1.55, 0.6); setLeg(RL, 0.05, -0.06, 1.55, 0.6);
      cuffsBack(); showRope = true;
      spine.rotation.set(0.05, 0, Math.sin(t * 2) * 0.04);
      head.rotation.set(Math.sin(t * 1.5) * 0.05, Math.sin(t * 0.8) * 0.3, 0);
    } else if (trial === 'nightsock') {
      // ύπνος στον καναπέ, αστράγαλοι χαλαρά δεμένοι, μια κάλτσα «κλέβεται»
      bed.visible = true; pillow.visible = true; zzz.visible = true;
      root.rotation.y = 0.9;
      hips.position.set(0, 0.42, 0.1); hips.rotation.set(-Math.PI / 2 + 0.03, 0, 0);
      head.rotation.set(0.25, 0, 0.1);
      setArm(L, 0, 0, 0.12, -0.1); setArm(R, 0, 0, -0.12, -0.1);
      setLeg(LL, 0, 0.04, 0.05); setLeg(RL, 0, -0.04, 0.05);
      showRope = true; sockOn = true;
      const cyc = (t % 4) / 4; const off = seg(cyc, 0.3, 0.8);
      RL.sock.visible = off < 0.05;
      RL.footG.getWorldPosition(tmpA);
      flyingSock.visible = off >= 0.05 && cyc < 0.95;
      flyingSock.position.set(tmpA.x + off * 0.4, tmpA.y + off * 0.35, tmpA.z + off * 0.2);
      neck.getWorldPosition(tmpC); zzz.position.set(tmpC.x + 0.1, tmpC.y + 0.3 + ((t * 0.15) % 0.15), tmpC.z);
      laughK = 0.15;
      eyes.forEach((e) => e.scale.set(1.3, 0.25, 1)); // κλειστά μάτια
    }
    if (trial !== 'nightsock') eyes.forEach((e) => e.scale.set(1, trial === 'tickle' ? 0.35 : 1, 1));

    // εμφάνιση: η φιγούρα «ανεβαίνει» στον δίσκο
    root.scale.setScalar(0.85 + 0.15 * intro);
    root.position.y = (1 - intro) * -0.2;
    // αξεσουάρ ποδιών
    [LL, RL].forEach((l) => {
      l.ff.visible = ffOn && !shoeOn && !sockOn;
      if (!(trial === 'shoe' && l === RL)) l.shoe.visible = shoeOn;
      if (!((trial === 'sock' || trial === 'nightsock') && l === RL)) l.sock.visible = sockOn && !shoeOn;
    });
    if (trial === 'shoe') LL.sock.visible = false;
    mouth.scale.set(1, 0.4 + laughK * 1.1, 1);

    scene.updateMatrixWorld(true);
    placeCuffs(showCuffs, cuffsBehind);
    placeRope(showRope);
    if (toeCord.visible) {
      LL.footG.getWorldPosition(tmpA); RL.footG.getWorldPosition(tmpB);
      toeCord.position.lerpVectors(tmpA, tmpB, 0.5);
      toeCord.position.add(tmpC.set(0, -0.03, 0.15).applyAxisAngle(new THREE.Vector3(0, 1, 0), root.rotation.y));
      toeCord.rotation.set(Math.PI / 2, 0, root.rotation.y);
    }
    shadow.scale.setScalar(trial === 'nightsock' ? 1.6 : 1);
  };
  return dressDungeon(THREE, { scene, camera, update, dispose: () => env.dispose(), _low: low }, { y: -0.05, z: -1.3, w: 4.2, d: 3, h: 2.3 }, low);
}
