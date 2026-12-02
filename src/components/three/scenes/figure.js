import { studioEnv, chrome, softShadow, neon, textSprite, seg, easeOutCubic } from '@/components/three/kit';
import { dressDungeon } from '@/components/three/dungeon'; // 15.9.0 · σκηνικό όπως τα δείγματα

// 13.2.0 · 🧍 Φιγούρα δοκιμασίας (15.10.0: ρεαλιστικός άνθρωπος, όπως το δείγμα),
// με πιτζάμα στο χρώμα της παίκτριας, που δείχνει με κίνηση τι ζητά η δοκιμασία.
// Πάντα ντυμένη, χαρούμενη, χωρίς τίποτα σεξουαλικό. Αξεσουάρ: ασημένιες μεταλλικές χειροπέδες με αλυσίδα,
// λευκό βαμβακερό σχοινί με κόμπο, λαστιχένιες σαγιονάρες με δίχαλο, φτερό, μάσκα ύπνου, παπούτσι/κάλτσα.
// data = { trial: 'cuffs'|'bounddance'|'feettie'|'flipflops'|'toetie'|'tickle'|'tiptoe'|'onefoot'|'shoe'|'sock'|'mask'|'hogtie'|'nightsock', color: '#hex' }

const SKIN = 0xe6b494;
const HAIR = 0x4a2c1c;

export const FIGURE_TRIALS = ['cuffs', 'bounddance', 'feettie', 'flipflops', 'toetie', 'tickle', 'tiptoe', 'onefoot', 'shoe', 'sock', 'mask', 'hogtie', 'nightsock'];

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

  // 15.10.0 · ΡΕΑΛΙΣΤΙΚΗ φιγούρα (όπως το δείγμα του σαρωμένου ανθρώπου): ανατομικές αναλογίες (~7,5 κεφάλια),
  // λεία περιστροφικά σχήματα (Lathe) για κορμό/λεκάνη/άκρα με μυς, πρόσωπο με σαγόνι-πηγούνι-μύτη-χείλη-αυτιά,
  // μάτια με λευκό/ίριδα/κόρη, φρύδια, μακριά μαλλιά, χέρια με δάχτυλα, πέλματα με δάχτυλα. Υλικά «φυσικά»
  // (δέρμα με sheen, σατέν πιτζάμα), ΛΕΙΑ σκίαση — εξαιρούνται από το low-poly του σκηνικού (userData.smooth).
  // Οι αρθρώσεις (ώμος/αγκώνας/καρπός, ισχίο/γόνατο/αστράγαλος) μένουν ΣΤΙΣ ΙΔΙΕΣ θέσεις → όλες οι πόζες/IK ίδιες.
  const SEG = low ? 14 : 28;
  const skin = new THREE.MeshPhysicalMaterial({ color: SKIN, roughness: 0.52, sheen: 0.45, sheenColor: new THREE.Color(0xff9a80), sheenRoughness: 0.55, envMapIntensity: 0.6 });
  const lipMat = new THREE.MeshPhysicalMaterial({ color: 0xb0605a, roughness: 0.38, sheen: 0.3, sheenColor: new THREE.Color(0xffb0a0) });
  const pj = new THREE.MeshPhysicalMaterial({ color: 0xe8c26b, roughness: 0.62, metalness: 0, sheen: 0.35, sheenColor: new THREE.Color(0xffffff), side: THREE.DoubleSide, sheenRoughness: 0.6, envMapIntensity: 0.3 }); // βαμβακερή/σατέν πιτζάμα
  const pjDark = new THREE.MeshPhysicalMaterial({ color: 0xb08c3e, roughness: 0.4, metalness: 0.05, sheen: 0.5, sheenColor: new THREE.Color(0xffffff) });
  const hairMat = new THREE.MeshPhysicalMaterial({ color: HAIR, roughness: 0.42, sheen: 1, sheenColor: new THREE.Color(0x8a5a3a), sheenRoughness: 0.3 });
  const steel = chrome(THREE, { roughness: 0.12 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xf6f2e8, roughness: 0.95 });
  const V2 = (r, y) => new THREE.Vector2(r, y);
  const lathe = (pts, mat, seg = SEG) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => V2(r, y)), seg), mat);
  const ball = (r, mat, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, parent = null) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, Math.max(10, SEG - 6), Math.max(8, SEG - 12)), mat);
    m.position.set(x, y, z); m.scale.set(sx, sy, sz); if (parent) parent.add(m); return m;
  };
  // άκρο με ανατομικό προφίλ: radii από πάνω (άρθρωση) προς τα κάτω, μήκος len
  const taper = (len, radii, mat) => {
    const g = new THREE.Group();
    const n = radii.length - 1;
    const pts = [[0, -len - radii[n] * 0.5]];
    for (let i = n; i >= 0; i -= 1) pts.push([radii[i], -len * (i / n)]);
    pts.push([0, radii[0] * 0.5]);
    g.add(lathe(pts, mat));
    return g;
  };

  // ---------- σώμα ----------
  const root = new THREE.Group(); scene.add(root); // ολόκληρη η φιγούρα (θέση/στροφή)
  const hips = new THREE.Group(); root.add(hips);
  // λεκάνη (παντελόνι πιτζάμας) + λάστιχο μέσης
  const pelvis = lathe([[0, -0.1], [0.1, -0.085], [0.136, -0.04], [0.14, 0.0], [0.13, 0.04], [0.122, 0.08], [0, 0.09]], pj); pelvis.scale.z = 0.74; hips.add(pelvis);
  const spine = new THREE.Group(); spine.position.y = 0.05; hips.add(spine);
  // κορμός: μέση → θώρακας → ώμοι → βάση λαιμού (προφίλ πλάτους, βάθος 0,6)
  const TORSO = [[0, -0.03], [0.124, -0.02], [0.113, 0.07], [0.12, 0.15], [0.14, 0.24], [0.155, 0.31], [0.172, 0.37], [0.19, 0.41], [0.196, 0.445], [0.152, 0.475], [0.07, 0.495], [0.042, 0.515], [0, 0.52]];
  const torso = lathe(TORSO, pj); torso.scale.z = 0.6; spine.add(torso);
  const torsoR = (y) => { for (let i = 1; i < TORSO.length; i += 1) { const [r1, y1] = TORSO[i]; const [r0, y0] = TORSO[i - 1]; if (y <= y1) return r0 + ((y - y0) / (y1 - y0)) * (r1 - r0); } return 0; };
  // στήθος (σεμνό, κάτω από τη μπλούζα)
  [-1, 1].forEach((s) => ball(0.058, pj, 0.05 * s, 0.3, 0.04, 1, 0.8, 0.62, spine));
  // κουμπιά πιτζάμας + γιακάς
  [0.06, 0.14, 0.22, 0.4].forEach((y) => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 6), pjDark); b.position.set(0, y, torsoR(y) * 0.6 + 0.004); b.scale.z = 0.5; spine.add(b); });
  // στρίφωμα μπλούζας πάνω από το παντελόνι (φαίνεται ότι είναι δύο κομμάτια)
  const shirtHem = new THREE.Mesh(new THREE.CylinderGeometry(0.127, 0.15, 0.11, SEG, 1, true), pj); shirtHem.position.y = -0.03; shirtHem.scale.z = 0.66; spine.add(shirtHem);
  const piping = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.006, 6, SEG * 2), pjDark); piping.rotation.x = Math.PI / 2; piping.scale.y = 0.66; piping.position.y = -0.085; spine.add(piping);
  const placket = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.4, 0.004), pjDark); placket.position.set(0, 0.24, torsoR(0.24) * 0.6 + 0.002); spine.add(placket);
  [-1, 1].forEach((s) => { const c = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.03, 0.006), pjDark); c.position.set(0.035 * s, 0.475, 0.058); c.rotation.set(-0.5, 0, 0.55 * s); spine.add(c); });

  const neck = new THREE.Group(); neck.position.y = 0.5; spine.add(neck);
  const neckM = lathe([[0, -0.01], [0.046, 0], [0.04, 0.05], [0.037, 0.1], [0.04, 0.125], [0, 0.13]], skin); neckM.scale.z = 0.92; neck.add(neckM);
  const head = new THREE.Group(); head.position.y = 0.17; neck.add(head);
  // κρανίο + πρόσωπο (σαγόνι, πηγούνι, ζυγωματικά)
  ball(0.1, skin, 0, 0.012, -0.01, 0.86, 1.08, 1.0, head);
  ball(0.074, skin, 0, -0.038, 0.018, 0.92, 1.08, 0.95, head);
  ball(0.024, skin, 0, -0.1, 0.06, 1, 0.9, 0.9, head);
  // μύτη
  const bridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.03, 4, 10), skin); bridge.position.set(0, -0.006, 0.096); bridge.rotation.x = -0.32; head.add(bridge);
  ball(0.013, skin, 0, -0.03, 0.106, 1, 0.9, 1, head);
  [-1, 1].forEach((s) => ball(0.0085, skin, 0.011 * s, -0.034, 0.099, 1, 0.8, 1, head));
  // αυτιά
  [-1, 1].forEach((s) => ball(0.022, skin, 0.085 * s, -0.004, -0.004, 0.38, 1, 0.68, head));
  // χείλη + στόμα (το στόμα ανοίγει στο γέλιο)
  const upLip = new THREE.Mesh(new THREE.CapsuleGeometry(0.0075, 0.024, 4, 10), lipMat); upLip.rotation.z = Math.PI / 2; upLip.position.set(0, -0.057, 0.093); upLip.scale.set(1, 1, 0.75); head.add(upLip);
  const loLip = new THREE.Mesh(new THREE.CapsuleGeometry(0.0088, 0.02, 4, 10), lipMat); loLip.rotation.z = Math.PI / 2; loLip.position.set(0, -0.071, 0.09); loLip.scale.set(1, 1, 0.75); head.add(loLip);
  const mouthGeo = new THREE.SphereGeometry(0.017, 12, 8); mouthGeo.scale(1, 0.5, 0.35);
  const mouth = new THREE.Mesh(mouthGeo, new THREE.MeshBasicMaterial({ color: 0x5a1420 }));
  mouth.position.set(0, -0.064, 0.091); head.add(mouth);
  // μάτια: λευκό + ίριδα + κόρη + βλέφαρο (η ομάδα «κλείνει» με scale.y)
  const sclera = new THREE.MeshStandardMaterial({ color: 0xe6ddd2, roughness: 0.25 });
  const irisMat = new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.15 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0a0606 });
  const eyes = [-1, 1].map((s) => {
    const g = new THREE.Group(); g.position.set(0.033 * s, 0.012, 0.072); head.add(g);
    ball(0.0145, sclera, 0, 0, 0, 1, 0.9, 1, g);
    ball(0.0074, irisMat, 0, -0.0005, 0.0112, 1, 1, 0.45, g);
    ball(0.0036, pupilMat, 0, -0.0005, 0.0138, 1, 1, 0.4, g);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.0158, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.46), skin); lid.rotation.x = 0.12; g.add(lid);
    const lower = new THREE.Mesh(new THREE.SphereGeometry(0.0154, 14, 6, 0, Math.PI * 2, Math.PI * 0.72, Math.PI * 0.28), skin); g.add(lower);
    return g;
  });
  // φρύδια
  [-1, 1].forEach((s) => { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.0042, 0.03, 3, 8), hairMat); b.rotation.z = Math.PI / 2 - 0.18 * s; b.position.set(0.035 * s, 0.036, 0.09); b.scale.z = 0.6; head.add(b); });
  // μαλλιά: σκούφος + μακριά πίσω μέχρι τους ώμους + τούφες που πλαισιώνουν το πρόσωπο
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.107, SEG, SEG / 2, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
  hairCap.scale.set(0.92, 1.08, 1.05); hairCap.rotation.set(-0.42, 0, 0.1); hairCap.position.set(0, 0.014, -0.016); head.add(hairCap);
  ball(0.09, hairMat, 0, -0.07, -0.052, 1.08, 1.45, 0.6, head);
  [-1, 1].forEach((s) => { const t = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.15, 4, 12), hairMat); t.position.set(0.082 * s, -0.07, -0.022); t.rotation.set(0.12, 0, 0.12 * s); t.scale.set(0.42, 1, 1.45); head.add(t); });
  // μάσκα ύπνου (μόνο στη «μάσκα»)
  const sleepMask = new THREE.Mesh(new THREE.CylinderGeometry(0.104, 0.104, 0.042, 24, 1, true, -1.2, 2.4), new THREE.MeshStandardMaterial({ color: 0x15101c, roughness: 0.4, side: THREE.DoubleSide }));
  sleepMask.rotation.y = Math.PI; sleepMask.scale.set(0.9, 1, 1.02); sleepMask.position.set(0, 0.014, 0.004); sleepMask.visible = false; head.add(sleepMask);

  const arm = (side) => {
    const sh = new THREE.Group(); sh.position.set(0.2 * side, 0.44, 0); spine.add(sh);
    ball(0.05, pj, -0.008 * side, -0.024, 0, 1, 1.05, 0.9, sh); // δελτοειδής
    const upper = taper(0.29, [0.05, 0.049, 0.045, 0.039, 0.035], pj); sh.add(upper);
    const elbow = new THREE.Group(); elbow.position.y = -0.29; upper.add(elbow);
    ball(0.035, pj, 0, 0, 0, 1, 1, 1, elbow);
    const fore = taper(0.25, [0.036, 0.038, 0.033, 0.027, 0.024], pj); elbow.add(fore);
    const cuffBand = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.031, 0.022, 16), pjDark); cuffBand.position.y = -0.235; fore.add(cuffBand);
    const wrist = new THREE.Group(); wrist.position.y = -0.26; fore.add(wrist);
    // χέρι: καρπός + παλάμη + 4 δάχτυλα + αντίχειρας (παλάμη προς το σώμα, αντίχειρας μπροστά)
    const hand = new THREE.Group(); wrist.add(hand);
    ball(0.02, skin, 0, 0.006, 0, 1, 1, 0.85, hand);
    ball(0.04, skin, 0, -0.04, 0, 0.42, 1.05, 0.85, hand);
    [-0.022, -0.007, 0.008, 0.022].forEach((z, i) => {
      const len = [0.036, 0.046, 0.05, 0.044][i];
      const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.0072, len, 3, 8), skin);
      f.position.set(-0.004 * side, -0.083 - len / 2 + 0.01, z * 0.95); f.rotation.x = 0.04 * (i - 1.5); f.rotation.z = 0.12 * side; hand.add(f);
    });
    const th = new THREE.Mesh(new THREE.CapsuleGeometry(0.0085, 0.036, 3, 8), skin); th.position.set(-0.008 * side, -0.045, 0.036); th.rotation.x = -0.55; hand.add(th);
    return { sh, upper, elbow, fore, wrist, hand };
  };
  const leg = (side) => {
    const hip = new THREE.Group(); hip.position.set(0.09 * side, -0.03, 0); hips.add(hip);
    const thigh = taper(0.43, [0.086, 0.084, 0.076, 0.066, 0.056, 0.05], pj); hip.add(thigh);
    const knee = new THREE.Group(); knee.position.y = -0.43; thigh.add(knee);
    ball(0.05, pj, 0, 0, 0.004, 1, 1, 1, knee); // επιγονατίδα
    const shin = taper(0.4, [0.05, 0.055, 0.051, 0.042, 0.035, 0.032], pj); knee.add(shin); // γάμπα
    const hem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.046, 0.04, 16), pjDark); hem.position.y = -0.37; shin.add(hem);
    const ankle = new THREE.Group(); ankle.position.y = -0.41; knee.add(ankle);
    const footG = new THREE.Group(); ankle.add(footG);
    // πόδι: αστράγαλος + φτέρνα + καμάρα + 5 δάχτυλα (μεγάλο δάχτυλο προς τα μέσα)
    ball(0.034, skin, 0, 0.004, -0.004, 1, 1.2, 1, footG);
    ball(0.033, skin, 0, -0.04, -0.018, 0.95, 0.85, 1.05, footG);
    const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.11, 6, 14), skin); foot.rotation.x = Math.PI / 2 - 0.12; foot.position.set(0, -0.042, 0.05); foot.scale.set(1.12, 1, 0.62); footG.add(foot);
    [0.024, 0.009, -0.004, -0.016, -0.027].forEach((x, i) => {
      const r = [0.0125, 0.009, 0.0085, 0.008, 0.0075][i];
      ball(r, skin, x * -side, -0.058, 0.128 - i * 0.006 - (i ? 0.006 : 0), 1, 0.85, 1.25, footG);
    });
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
  // λεία σκίαση στη φιγούρα (το σκηνικό μένει low-poly)
  root.traverse((o) => { if (o.material) o.material.userData.smooth = true; });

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
