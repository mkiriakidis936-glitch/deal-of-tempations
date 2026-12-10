import { textSprite, glowSprite, softShadow, seeded, marbleTexture } from '@/components/three/kit';

// 15.8.0 · 🏰 Ταμπλό ηπείρου σε 3D με 3D φιγούρες που ΠΕΡΠΑΤΟΥΝ τετράγωνο-τετράγωνο.
// 15.13.0 · «Grand Lounge» (νέες φωτογραφίες): σαλόνια με μαύρο μάρμαρο, σκούρους τοίχους με χρυσές κορνίζες,
// απλίκες με κρύσταλλο, ροζ νέον στους πίσω τοίχους, βελούδινα πουφ — αντί για πέτρα/πυρσούς/βαρέλια.
// Η κάμερα ακολουθεί την παίκτρια που παίζει· ένα φωτεινό δαχτυλίδι και ταμπέλα δείχνουν ποια είναι.
// data = { squares:[{kind,title,icon,color}], pos:{id:index}, order:[id], turn:id, colors:{id:'#hex'}, names:{id:'Όνομα'}, hot:index, night:bool }

const COLS = 6;
const S = 2.2; // μέγεθος δωματίου
const WALL_H = 0.75;
const WALL_T = 0.2;

// Διαδρομή «φιδάκι»: 3 σειρές × 6 δωμάτια (18 τετράγωνα).
export function cellOf(i) {
  const row = Math.floor(i / COLS);
  const c = i % COLS;
  const col = row % 2 === 0 ? c : COLS - 1 - c;
  return { row, col };
}
const centerOf = (i) => { const { row, col } = cellOf(i); return { x: (col - (COLS - 1) / 2) * S, z: (row - 1) * S }; };

// 15.11.0 · ΡΕΑΛΙΣΤΙΚΟ πιόνι-άνθρωπος (όπως η φιγούρα δοκιμασίας): ανθρώπινες αναλογίες, λεία σχήματα,
// πρόσωπο (μύτη, μάτια, χείλη, αυτιά), μακριά μαλλιά, μπλούζα στο χρώμα της παίκτριας, τζιν, παπούτσια,
// χέρια με δάχτυλα, γόνατα/αγκώνες που λυγίζουν στο περπάτημα. Ύψος σε μονάδες ταμπλό ≈ 1,22 × 1,55.
function makePawn(THREE, color, low) {
  const SEG = low ? 9 : 16;
  const g = new THREE.Group();
  const man = new THREE.Group(); man.scale.setScalar(0.72); g.add(man); // χτισμένο σε «μέτρα» (1,70 ύψος)
  const P = (c, r, extra = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, ...extra });
  // 15.13.0 · μεταξωτό σετ πιτζάμας στο χρώμα της παίκτριας (όπως οι νέες φωτογραφίες) + μαύρες λουστρίνι γόβες
  const top = P(color, 0.3, { sheen: 1, sheenColor: new THREE.Color(0xffffff), sheenRoughness: 0.32, clearcoat: 0.35, clearcoatRoughness: 0.35 });
  const jeans = top;
  const skin = P(0xe6b494, 0.52, { sheen: 0.45, sheenColor: new THREE.Color(0xff9a80), sheenRoughness: 0.55 });
  const hair = P(0x4a2c1c, 0.42, { sheen: 1, sheenColor: new THREE.Color(0x8a5a3a), sheenRoughness: 0.3 });
  const shoeMat = P(0x0b0b10, 0.15, { clearcoat: 1, clearcoatRoughness: 0.1 });
  const soleMat = P(0x3a3a40, 0.8);
  const dark = new THREE.MeshBasicMaterial({ color: 0x1a0e0a });
  const lip = P(0xb0605a, 0.4);
  const lathe = (pts, mat) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), SEG), mat);
  const ball = (r, mat, parent, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, SEG, Math.max(6, SEG - 4)), mat);
    m.position.set(x, y, z); m.scale.set(sx, sy, sz); parent.add(m); return m;
  };
  const taper = (len, radii, mat) => {
    const n = radii.length - 1;
    const pts = [[0, -len - radii[n] * 0.5]];
    for (let i = n; i >= 0; i -= 1) pts.push([radii[i], -len * (i / n)]);
    pts.push([0, radii[0] * 0.5]);
    return lathe(pts, mat);
  };
  // λεκάνη + κορμός
  const pelvis = lathe([[0, -0.1], [0.1, -0.085], [0.136, -0.04], [0.14, 0], [0.13, 0.04], [0.122, 0.08], [0, 0.09]], jeans); pelvis.scale.z = 0.74; pelvis.position.y = 0.86; man.add(pelvis);
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.123, 0.012, 6, SEG * 2), soleMat); belt.rotation.x = Math.PI / 2; belt.scale.y = 0.74; belt.position.y = 0.93; man.add(belt);
  const body = lathe([[0, -0.03], [0.128, -0.02], [0.113, 0.07], [0.12, 0.15], [0.14, 0.24], [0.155, 0.31], [0.172, 0.37], [0.19, 0.41], [0.196, 0.445], [0.152, 0.475], [0.07, 0.495], [0.042, 0.515], [0, 0.52]], top);
  body.scale.z = 0.6; body.position.y = 0.91; man.add(body);
  [-1, 1].forEach((s) => ball(0.056, top, man, 0.05 * s, 1.21, 0.04, 1, 0.8, 0.62));
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.009, 6, SEG * 2), top); collar.rotation.x = Math.PI / 2 - 0.25; collar.scale.y = 0.85; collar.position.set(0, 1.405, 0.005); man.add(collar);
  // λαιμός + κεφάλι
  const neck = lathe([[0, -0.01], [0.046, 0], [0.04, 0.05], [0.037, 0.1], [0.04, 0.125], [0, 0.13]], skin); neck.position.y = 1.41; man.add(neck);
  const head = new THREE.Group(); head.position.y = 1.58; man.add(head);
  ball(0.1, skin, head, 0, 0.012, -0.01, 0.86, 1.08, 1.0);
  ball(0.074, skin, head, 0, -0.038, 0.018, 0.92, 1.08, 0.95);
  ball(0.024, skin, head, 0, -0.1, 0.06, 1, 0.9, 0.9);
  ball(0.014, skin, head, 0, -0.026, 0.104, 0.9, 1.3, 1);
  [-1, 1].forEach((s) => {
    ball(0.022, skin, head, 0.085 * s, -0.004, -0.004, 0.38, 1, 0.68);
    ball(0.011, dark, head, 0.033 * s, 0.012, 0.083, 1, 0.75, 0.6);
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.0045, 0.028, 3, 6), hair); brow.rotation.z = Math.PI / 2 - 0.18 * s; brow.position.set(0.035 * s, 0.036, 0.09); head.add(brow);
  });
  const lips = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.026, 3, 6), lip); lips.rotation.z = Math.PI / 2; lips.position.set(0, -0.063, 0.092); lips.scale.z = 0.7; head.add(lips);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.107, SEG, Math.ceil(SEG / 2), 0, Math.PI * 2, 0, Math.PI * 0.56), hair);
  cap.scale.set(0.92, 1.08, 1.05); cap.rotation.set(-0.42, 0, 0.1); cap.position.set(0, 0.014, -0.016); head.add(cap);
  ball(0.09, hair, head, 0, -0.08, -0.055, 1.08, 1.6, 0.6);
  [-1, 1].forEach((s) => { const t = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.15, 3, 8), hair); t.position.set(0.082 * s, -0.07, -0.022); t.rotation.set(0.12, 0, 0.12 * s); t.scale.set(0.42, 1, 1.45); head.add(t); });
  // χέρια: ώμος → αγκώνας → παλάμη με δάχτυλα
  const mkArm = (side) => {
    const arm = new THREE.Group(); arm.position.set(0.2 * side, 1.35, 0); man.add(arm);
    ball(0.05, top, arm, -0.008 * side, -0.024, 0, 1, 1.05, 0.9);
    const up = taper(0.29, [0.05, 0.049, 0.045, 0.039, 0.035], top); arm.add(up);
    const elbow = new THREE.Group(); elbow.position.y = -0.29; arm.add(elbow);
    ball(0.034, skin, elbow);
    elbow.add(taper(0.25, [0.034, 0.036, 0.031, 0.026, 0.023], skin));
    const hand = new THREE.Group(); hand.position.y = -0.26; elbow.add(hand);
    ball(0.04, skin, hand, 0, -0.04, 0, 0.42, 1.05, 0.85);
    [-0.02, -0.006, 0.008, 0.021].forEach((z, i) => { const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.0072, 0.04, 3, 6), skin); f.position.set(0, -0.1, z); hand.add(f); if (i === 0) f.scale.y = 0.8; });
    const th = new THREE.Mesh(new THREE.CapsuleGeometry(0.0085, 0.034, 3, 6), skin); th.position.set(-0.008 * side, -0.045, 0.036); th.rotation.x = -0.55; hand.add(th);
    return { arm, elbow };
  };
  // πόδια: ισχίο → γόνατο → αστράγαλος → αθλητικό παπούτσι
  const mkLeg = (side) => {
    const leg = new THREE.Group(); leg.position.set(0.09 * side, 0.83, 0); man.add(leg);
    leg.add(taper(0.43, [0.086, 0.084, 0.076, 0.066, 0.056, 0.05], jeans));
    const knee = new THREE.Group(); knee.position.y = -0.43; leg.add(knee);
    ball(0.05, jeans, knee, 0, 0, 0.004);
    knee.add(taper(0.4, [0.05, 0.055, 0.051, 0.044, 0.04, 0.042], jeans));
    const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.15, 4, SEG), shoeMat); shoe.rotation.x = Math.PI / 2; shoe.position.set(0, -0.43, 0.05); shoe.scale.set(1.1, 1, 0.8); knee.add(shoe);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.022, 0.25), soleMat); sole.position.set(0, -0.465, 0.05); knee.add(sole);
    return { leg, knee };
  };
  const aL = mkArm(-1); const aR = mkArm(1);
  const lL = mkLeg(-1); const lR = mkLeg(1);
  // τα «pivot» του περπατήματος σε μονάδες ταμπλό (όπως πριν)
  const legL = lL.leg; const legR = lR.leg; const armL = aL.arm; const armR = aR.arm;
  const shadow = softShadow(THREE, 0.7, 0.5); shadow.position.y = 0.01; g.add(shadow);
  // δαχτυλίδι «παίζει τώρα»
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.035, 8, 40), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 2.4 }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.03; ring.visible = false; g.add(ring);
  g.scale.setScalar(1.55);
  return { g, legL, legR, armL, armR, kneeL: lL.knee, kneeR: lR.knee, elbowL: aL.elbow, elbowR: aR.elbow, ring, body, head };
}

export function buildDungeonBoard(THREE, { low, width = 16, height = 9 }) {
  const scene = new THREE.Scene();
  scene.background = null;
  scene.fog = new THREE.Fog(0x1d1760, 18, 40); // 30.1.0 · video game: φωτεινό, χρωματιστό
  const camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 80);
  const rnd = seeded(7);

  const hemi = new THREE.HemisphereLight(0xffffff, 0x3a2b8f, 1.5); scene.add(hemi);
  const moon = new THREE.DirectionalLight(0xffffff, 1.1); moon.position.set(-6, 10, 4); scene.add(moon);

  // ---------- δωμάτια ----------
  const stone = new THREE.MeshPhysicalMaterial({ color: 0x7a5cff, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.2 }); // 30.1.0 · γυαλιστερός μωβ τοίχος παιχνιδιού
  const stoneTop = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.1 }); // 30.1.0 · λευκό γυαλιστερό περίγραμμα
  const innerBrick = new THREE.MeshPhysicalMaterial({ color: 0x5b3bff, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.2 });
  const marble = marbleTexture(THREE, { seed: 9, size: low ? 256 : 512, base: '#2a2430', vein2: 'rgba(255,255,255,.22)' });
  const floorMat = new THREE.MeshStandardMaterial({ map: marble, roughness: 0.25, metalness: 0 }); // γυαλιστερό μαύρο μάρμαρο
  const slabMat = stoneTop;
  const wood = stoneTop;
  const flameMat = new THREE.MeshStandardMaterial({ color: 0xfff4dc, emissive: 0xffd89a, emissiveIntensity: 1.6, roughness: 0.08 }); // κρύσταλλο απλίκας
  const neonMat = new THREE.MeshStandardMaterial({ color: 0xc2305e, emissive: 0xc2305e, emissiveIntensity: 2.4, roughness: 0.4 });
  const velvet = new THREE.MeshPhysicalMaterial({ color: 0x5a0f34, roughness: 0.8, sheen: 1, sheenColor: new THREE.Color(0xff6fae), sheenRoughness: 0.5 });
  const board = new THREE.Group(); scene.add(board);
  const flames = [];
  const lights = [];
  const tiles = [];
  const N = 18;
  const connected = (i, j) => j >= 0 && j < N && Math.abs(i - j) === 1;

  for (let i = 0; i < N; i += 1) {
    const { x, z } = centerOf(i);
    const room = new THREE.Group(); room.position.set(x, 0, z); board.add(room);
    // 30.1.0 · κάθε δωμάτιο = γυαλιστερό πλακίδιο παιχνιδιού στο χρώμα του τετραγώνου
    const floorM = new THREE.MeshPhysicalMaterial({ color: 0x5b3bff, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.12, emissive: 0x000000, emissiveIntensity: 0.3 });
    const floor = new THREE.Mesh(new THREE.BoxGeometry(S, 0.16, S), floorM); floor.position.y = -0.08; room.add(floor);
    // λεπτό χρυσό περίγραμμα (αρμός) στο μάρμαρο του δωματίου
    [[S * 0.94, 0.02, 0, S * 0.47], [S * 0.94, 0.02, 0, -S * 0.47], [0.02, S * 0.94, S * 0.47, 0], [0.02, S * 0.94, -S * 0.47, 0]].forEach(([bw, bd, ox, oz]) => {
      const ln = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.006, bd), slabMat); ln.position.set(ox, 0.003, oz); room.add(ln);
    });
    // χρωματιστό «μωσαϊκό» του τετραγώνου (εκπέμπει φως στο χρώμα του είδους)
    const inlayMat = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0x000000, emissiveIntensity: 0.9, roughness: 0.5, side: THREE.DoubleSide });
    const inlay = new THREE.Mesh(new THREE.RingGeometry(S * 0.2, S * 0.26, low ? 6 : 8), inlayMat); inlay.rotation.x = -Math.PI / 2; inlay.position.y = 0.012; room.add(inlay);
    tiles.push({ inlayMat, floorM, room, sprite: null });

    // τοίχοι: σε κάθε πλευρά που ΔΕΝ ενώνεται με το προηγούμενο/επόμενο δωμάτιο
    const me = cellOf(i);
    const sides = [[0, -1], [0, 1], [-1, 0], [1, 0]]; // (dcol, drow): βορράς/νότος/δύση/ανατολή
    sides.forEach(([dc, dr], si) => {
      const nb = [i - 1, i + 1].find((j) => connected(i, j) && cellOf(j).col === me.col + dc && cellOf(j).row === me.row + dr);
      const horiz = dr !== 0;
      const len = S + WALL_T;
      const px = dc * (S / 2); const pz = dr * (S / 2);
      const isOuter = dr === -1; // ο «πίσω» τοίχος (προς την κάμερα φαίνεται το εσωτερικό του)
      const h = isOuter ? WALL_H * 1.25 : WALL_H;
      if (nb !== undefined) {
        // πόρτα με καμάρα: δύο κολόνες
        [-1, 1].forEach((sgn) => {
          const col = new THREE.Mesh(new THREE.BoxGeometry(horiz ? 0.36 : WALL_T * 1.3, h * 1.05, horiz ? WALL_T * 1.3 : 0.36), stone);
          col.position.set(px + (horiz ? sgn * (S / 2 - 0.18) : 0), h / 2, pz + (horiz ? 0 : sgn * (S / 2 - 0.18)));
          room.add(col);
        });
        return;
      }
      const wall = new THREE.Mesh(new THREE.BoxGeometry(horiz ? len : WALL_T, h, horiz ? WALL_T : len), stone);
      wall.position.set(px, h / 2, pz); room.add(wall);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(horiz ? len + 0.06 : WALL_T + 0.1, 0.08, horiz ? WALL_T + 0.1 : len + 0.06), stoneTop);
      cap.position.set(px, h + 0.04, pz); room.add(cap);
      if (isOuter) { // ροζ νέον γραμμή κάτω από την κορνίζα των πίσω τοίχων
        const nl = new THREE.Mesh(new THREE.BoxGeometry(S * 0.9, 0.03, 0.03), neonMat); nl.position.set(px, h * 0.93, pz + WALL_T / 2 + 0.03); room.add(nl);
      }
      // ζεστό εσωτερικό τούβλο + πυρσός στον πίσω/πλάι τοίχο
      const inner = new THREE.Mesh(new THREE.BoxGeometry(horiz ? S * 0.92 : 0.02, h * 0.86, horiz ? 0.02 : S * 0.92), innerBrick);
      inner.position.set(px - dc * (WALL_T / 2 + 0.011), h * 0.45, pz - dr * (WALL_T / 2 + 0.011)); room.add(inner);
      if (si === 0 || (si >= 2 && i % 3 === 0)) {
        const tx = px - dc * 0.16; const tz = pz - dr * 0.16;
        // απλίκα: χρυσός βραχίονας + κρυστάλλινο καπέλο + ζεστή λάμψη
        const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.22, 8), wood); stick.position.set(tx, h * 0.62, tz); room.add(stick);
        const flame = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.12, 16, 1, true), flameMat); flame.position.set(tx, h * 0.62 + 0.16, tz); room.add(flame);
        const glow = glowSprite(THREE, '#FFD08A', 0.8); glow.position.set(tx, h * 0.62 + 0.18, tz); room.add(glow);
        flames.push({ flame, glow, seed: rnd() * 10 });
        if ((!low && i % 2 === 0) || (low && i % 6 === 0)) {
          const L = new THREE.PointLight(0xffc98a, 5.5, 4.2, 1.4); L.position.set(tx - dc * 0.25 + (horiz ? 0 : 0), h * 0.7, tz - dr * 0.3); room.add(L); lights.push({ L, seed: rnd() * 10 });
        }
      }
    });
    // βελούδινο πουφ / μαρμάρινο τραπεζάκι με χρυσά σε μερικά σαλόνια
    if (i % 4 === 2 && !low) {
      const pouf = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.24, 24), velvet); pouf.position.set(S * 0.32, 0.14, S * 0.3); room.add(pouf);
      const base = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.012, 6, 24), slabMat); base.rotation.x = Math.PI / 2; base.position.set(S * 0.32, 0.03, S * 0.3); room.add(base);
    }
    if (i % 5 === 1 && !low) {
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 24), floorMat); top.position.set(-S * 0.32, 0.3, S * 0.3); room.add(top);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.05, 0.3, 10), wood); leg.position.set(-S * 0.32, 0.15, S * 0.3); room.add(leg);
    }
  }

  // ---------- φιγούρες ----------
  const pawns = new Map();
  let sprites = { key: '' };
  const focus = new THREE.Vector3(0, 0, 0);
  const focusTo = new THREE.Vector3(0, 0, 0);
  let last = 0;
  let zoom = 0.85;

  const slotOffset = (k, n) => {
    if (n <= 1) return [0, 0];
    const a = (k / n) * Math.PI * 2 + Math.PI / 4;
    const r = Math.min(0.55, 0.25 + n * 0.05);
    return [Math.cos(a) * r, Math.sin(a) * r];
  };

  function syncTiles(data) {
    const key = JSON.stringify((data.squares || []).map((s) => s.kind)) + (data.hot ?? '');
    if (sprites.key === key) return;
    sprites.key = key;
    (data.squares || []).forEach((sq, i) => {
      const t = tiles[i]; if (!t) return;
      const c = new THREE.Color(sq.color || '#555');
      t.inlayMat.color.copy(c).multiplyScalar(0.5);
      t.inlayMat.emissive.copy(c);
      t.inlayMat.emissiveIntensity = i === data.hot ? 2.2 : 0.7;
      t.floorM.color.copy(c); t.floorM.emissive.copy(c); t.floorM.emissiveIntensity = i === data.hot ? 0.9 : 0.25; // 30.1.0
      if (t.sprite) { t.room.remove(t.sprite); t.sprite.material.map?.dispose(); t.sprite.material.dispose(); }
      const sp = textSprite(THREE, [{ text: `${sq.icon || ''} ${sq.title || ''}`, px: 40 }], { bg: 'rgba(27,20,64,.88)', border: '#ffffff', px: 44, scale: 1.25 });
      sp.position.set(0, 0.32, S * 0.36); // 16.1.0 · ταμπέλα μπροστά στο πάτωμα του δωματίου: μεγάλη, δεν κρύβεται πίσω από τοίχο
      t.room.add(sp); t.sprite = sp;
    });
  }

  function syncPawns(data) {
    const ids = data.order || [];
    ids.forEach((id) => {
      if (pawns.has(id)) return;
      const p = makePawn(THREE, data.colors?.[id] || '#E8C26B', low);
      const at = Number(data.pos?.[id]) || 0;
      const c = centerOf(at);
      p.g.position.set(c.x, 0, c.z);
      p.path = []; p.idx = at; p.walk = 0; p.name = null;
      board.add(p.g);
      pawns.set(id, p);
    });
    for (const [id, p] of pawns) {
      if (ids.includes(id)) continue;
      board.remove(p.g); pawns.delete(id);
    }
    // ονόματα πάνω από τα κεφάλια
    for (const [id, p] of pawns) {
      const nm = data.names?.[id] || '';
      if (p.name?.userData?.text === nm) continue;
      if (p.name) { p.g.remove(p.name); p.name.material.map?.dispose(); p.name.material.dispose(); p.name = null; }
      if (!nm) continue;
      // 15.12.0 · ευανάγνωστη ταμπέλα ονόματος ακριβώς πάνω από το κεφάλι (ήταν μικροσκοπική και ψηλά)
      const sp = textSprite(THREE, nm, { px: 64, bg: 'rgba(8,8,20,.82)', border: data.colors?.[id] || '#E8C26B', scale: 0.8 });
      sp.position.y = 1.4; sp.userData.text = nm; p.g.add(sp); p.name = sp;
    }
    // 17.0.0 · selfie της παίκτριας σε στρογγυλό «μετάλλιο» πάνω από το όνομα (φορτώνει μία φορά ανά φωτογραφία)
    for (const [id, p] of pawns) {
      const url = data.photos?.[id] || '';
      if ((p.faceUrl || '') === url) continue;
      p.faceUrl = url;
      if (p.face) { p.g.remove(p.face); p.face.material.map?.dispose(); p.face.material.dispose(); p.face = null; }
      if (!url) continue;
      const img = new Image();
      img.onload = () => {
        if (p.faceUrl !== url || !pawns.has(id)) return;
        const S = 256; const cv = document.createElement('canvas'); cv.width = S; cv.height = S;
        const g = cv.getContext('2d');
        g.save(); g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 14, 0, Math.PI * 2); g.clip();
        const m = Math.min(img.naturalWidth, img.naturalHeight);
        g.drawImage(img, (img.naturalWidth - m) / 2, (img.naturalHeight - m) / 2, m, m, 14, 14, S - 28, S - 28); g.restore();
        g.lineWidth = 14; g.strokeStyle = data.colors?.[id] || '#E8C26B'; g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 8, 0, Math.PI * 2); g.stroke();
        const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
        sp.scale.set(0.56, 0.56, 1); sp.position.y = 2.2; sp.renderOrder = 10;
        p.g.add(sp); p.face = sp;
      };
      img.src = url;
    }
    // νέος στόχος → διαδρομή τετράγωνο-τετράγωνο
    for (const [id, p] of pawns) {
      const to = Number(data.pos?.[id]) || 0;
      const tail = p.path.length ? p.path[p.path.length - 1] : p.idx;
      if (to === tail) continue;
      const step = to > tail ? 1 : -1;
      for (let k = tail + step; step > 0 ? k <= to : k >= to; k += step) p.path.push(k);
    }
  }

  function update(_p, t, data = {}) {
    const dt = Math.min(0.1, Math.max(0, t - last)); last = t;
    syncTiles(data); syncPawns(data);
    // φως: νύχτα πιο μπλε, μέρα πιο ζεστό
    hemi.intensity = data.night ? 1.1 : 1.6;
    moon.intensity = data.night ? 0.9 : 0.8;
    flames.forEach(({ glow, seed }) => { glow.material.opacity = 0.55 + Math.sin(t * 1.7 + seed) * 0.05; }); // ήρεμη λάμψη απλίκας
    lights.forEach(({ L, seed }) => { L.intensity = 5.2 + Math.sin(t * 1.3 + seed) * 0.2; });
    neonMat.emissiveIntensity = 2.3 + Math.sin(t * 2.1) * 0.25;

    // ποιες στέκονται πού (για να μη συγκρούονται)
    const occ = {};
    for (const [id, p] of pawns) { const k = p.path.length ? -1 : p.idx; (occ[k] ||= []).push(id); }
    for (const [id, p] of pawns) {
      const active = id === data.turn;
      p.ring.visible = active;
      if (active) p.ring.scale.setScalar(1 + Math.sin(t * 4) * 0.08);
      if (p.path.length) {
        const next = p.path[0];
        const a = centerOf(p.idx); const b = centerOf(next);
        p.walk += dt / 0.42;
        const k = Math.min(1, p.walk);
        p.g.position.x = a.x + (b.x - a.x) * k;
        p.g.position.z = a.z + (b.z - a.z) * k;
        p.g.position.y = Math.abs(Math.sin(k * Math.PI)) * 0.08;
        p.g.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
        const sw = Math.sin(t * 14) * 0.7;
        p.legL.rotation.x = sw * 0.75; p.legR.rotation.x = -sw * 0.75; p.armL.rotation.x = -sw * 0.6; p.armR.rotation.x = sw * 0.6;
        p.kneeL.rotation.x = Math.max(0, -Math.sin(t * 14 - 1.2)) * 0.9; p.kneeR.rotation.x = Math.max(0, Math.sin(t * 14 - 1.2)) * 0.9;
        p.elbowL.rotation.x = -0.35; p.elbowR.rotation.x = -0.35;
        if (k >= 1) { p.idx = next; p.path.shift(); p.walk = 0; }
      } else {
        const list = occ[p.idx] || [id];
        const [ox, oz] = slotOffset(list.indexOf(id), list.length);
        if (p.name) p.name.position.y += ((1.4 + list.indexOf(id) * 0.2) - p.name.position.y) * Math.min(1, dt * 6); // ταμπέλες στο ίδιο τετράγωνο: κλιμακωτά, να μην πέφτουν η μία πάνω στην άλλη
        const c = centerOf(p.idx);
        p.g.position.x += (c.x + ox - p.g.position.x) * Math.min(1, dt * 6);
        p.g.position.z += (c.z + oz - p.g.position.z) * Math.min(1, dt * 6);
        p.g.position.y = active ? Math.abs(Math.sin(t * 3)) * 0.05 : 0;
        p.g.rotation.y += ((active ? Math.sin(t * 1.5) * 0.4 : 0) - p.g.rotation.y) * Math.min(1, dt * 4);
        const idle = Math.sin(t * 2 + p.idx) * 0.05;
        p.legL.rotation.x *= 0.8; p.legR.rotation.x *= 0.8; p.kneeL.rotation.x *= 0.8; p.kneeR.rotation.x *= 0.8;
        p.elbowL.rotation.x = active ? -0.5 : -0.12; p.elbowR.rotation.x = -0.12;
        p.armL.rotation.x = active ? -2.6 + Math.sin(t * 6) * 0.25 : idle; // η ενεργή χαιρετά
        p.armR.rotation.x = -idle;
      }
    }
    // 16.1.0 · Κάμερα. Σε φαρδύ πλαίσιο (TV): ΟΛΟ το ταμπλό μέσα στο κάδρο, κεντραρισμένο, από μπροστά και ψηλά
    // (πριν: έκοβε δεξιά, άφηνε άδειο σκοτάδι πάνω, μικρές φιγούρες). Πολύ ελαφρύ «πλησίασμα» προς όποια παίζει.
    const walker = [...pawns.values()].find((p) => p.path.length);
    const target = walker || pawns.get(data.turn);
    const t2 = Math.tan((camera.fov * Math.PI) / 360);
    if (camera.aspect >= 1.05) { // 18.0.0 · και στο πλαίσιο του στούντιο: ΟΛΟ το ταμπλό
      const el = 1.15; // ~66° από το οριζόντιο
      const halfW = (COLS * S) / 2 + 0.25;
      const halfD = (3 * S) / 2 + 0.2;
      const needW = halfW / (t2 * camera.aspect);
      const needH = (halfD * Math.sin(el) + 1.2) / t2; // 17.0.0 · χώρος για φιγούρα + selfie στην πίσω σειρά
      const dist = Math.max(needW, needH) * 1.02;
      for (const p of pawns.values()) p.g.scale.setScalar(1.75); // μεγαλύτερες κοπέλες στην TV
      focusTo.set(target ? target.g.position.x * 0.08 : 0, 0, target ? target.g.position.z * 0.05 : 0);
      focus.lerp(focusTo, Math.min(1, dt * 2));
      camera.position.set(focus.x, Math.sin(el) * dist, focus.z + Math.cos(el) * dist);
      camera.lookAt(focus.x, 0.9, focus.z - 0.45);
    } else {
      for (const p of pawns.values()) p.g.scale.setScalar(1);
      if (target) focusTo.set(target.g.position.x * 0.85, 0, target.g.position.z * 0.75);
      else focusTo.set(0, 0, 0);
      const dist = Math.hypot(6.2, 6.4) * zoom;
      const halfW = t2 * dist * camera.aspect;
      const maxX = Math.max(0, (COLS * S) / 2 + 0.4 - halfW);
      focusTo.x = Math.max(-maxX, Math.min(maxX, focusTo.x));
      focus.lerp(focusTo, Math.min(1, dt * 2.2));
      camera.position.set(focus.x + 1.2 * zoom, 6.2 * zoom, focus.z + 6.4 * zoom);
      camera.lookAt(focus.x, 0.3, focus.z);
    }
  }

  function resize(w, h) { camera.aspect = w / h; camera.updateProjectionMatrix(); zoom = w / h > 2.6 ? 0.95 : w / h > 1.9 ? 0.85 : 1; }
  resize(width, height);
  return { scene, camera, update, resize };
}
