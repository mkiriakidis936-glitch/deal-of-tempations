import { textSprite, glowSprite, softShadow, seeded } from '@/components/three/kit';

// 15.8.0 · 🏰 Ταμπλό ηπείρου σε 3D — low-poly δωμάτια με πέτρινους τοίχους και ζεστούς πυρσούς
// (όπως το «dungeon» δείγμα του χρήστη) και 3D φιγούρες που ΠΕΡΠΑΤΟΥΝ τετράγωνο-τετράγωνο.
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

function makePawn(THREE, color, low) {
  const g = new THREE.Group();
  const cloth = new THREE.MeshStandardMaterial({ color, roughness: 0.55, flatShading: true });
  const dark = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.55), roughness: 0.6, flatShading: true });
  const skin = new THREE.MeshStandardMaterial({ color: 0xf0c7a6, roughness: 0.7, flatShading: true });
  const hair = new THREE.MeshStandardMaterial({ color: 0x2a1a14, roughness: 0.6, flatShading: true });
  const seg = low ? 6 : 8;
  const legL = new THREE.Group(); const legR = new THREE.Group();
  [legL, legR].forEach((leg, k) => {
    leg.position.set(k ? 0.09 : -0.09, 0.42, 0);
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.3, 3, seg), dark); m.position.y = -0.2; leg.add(m);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.18), dark); foot.position.set(0, -0.4, 0.04); leg.add(foot);
    g.add(leg);
  });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.32, 3, seg), cloth); body.position.y = 0.68; body.scale.set(1, 1, 0.75); g.add(body);
  const armL = new THREE.Group(); const armR = new THREE.Group();
  [armL, armR].forEach((arm, k) => {
    arm.position.set(k ? 0.22 : -0.22, 0.86, 0);
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.28, 3, seg), cloth); m.position.y = -0.17; arm.add(m);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.05, seg, 6), skin); hand.position.y = -0.36; arm.add(hand);
    g.add(arm);
  });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, seg + 2, seg), skin); head.position.y = 1.08; g.add(head);
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.152, seg + 2, seg, 0, Math.PI * 2, 0, Math.PI * 0.55), hair); hairCap.position.y = 1.1; hairCap.rotation.x = -0.25; g.add(hairCap);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.32, seg), hair); tail.position.set(0, 0.98, -0.13); tail.rotation.x = 0.35; g.add(tail);
  const shadow = softShadow(THREE, 0.7, 0.5); shadow.position.y = 0.01; g.add(shadow);
  // δαχτυλίδι «παίζει τώρα»
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.035, 8, 40), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 2.4 }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.03; ring.visible = false; g.add(ring);
  g.scale.setScalar(1.55);
  return { g, legL, legR, armL, armR, ring, body };
}

export function buildDungeonBoard(THREE, { low, width = 16, height = 9 }) {
  const scene = new THREE.Scene();
  scene.background = null;
  scene.fog = new THREE.Fog(0x070b22, 14, 30);
  const camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 80);
  const rnd = seeded(7);

  const hemi = new THREE.HemisphereLight(0xb7c3ff, 0x3a2414, 0.9); scene.add(hemi);
  const moon = new THREE.DirectionalLight(0x9fb4ff, 0.55); moon.position.set(-6, 10, 4); scene.add(moon);

  // ---------- δωμάτια ----------
  const stone = new THREE.MeshStandardMaterial({ color: 0x3d4660, roughness: 0.95, flatShading: true });
  const stoneTop = new THREE.MeshStandardMaterial({ color: 0x2b3248, roughness: 0.9, flatShading: true });
  const innerBrick = new THREE.MeshStandardMaterial({ color: 0xb89a74, roughness: 0.9, flatShading: true });
  const floorMat = new THREE.MeshStandardMaterial({ color: 0xa48a68, roughness: 0.95, flatShading: true });
  const slabMat = new THREE.MeshStandardMaterial({ color: 0xd9ccb6, roughness: 0.9, flatShading: true });
  const wood = new THREE.MeshStandardMaterial({ color: 0x8a4a22, roughness: 0.8, flatShading: true });
  const flameMat = new THREE.MeshStandardMaterial({ color: 0xffb347, emissive: 0xff8a1a, emissiveIntensity: 3, roughness: 0.4 });
  const board = new THREE.Group(); scene.add(board);
  const flames = [];
  const lights = [];
  const tiles = [];
  const N = 18;
  const connected = (i, j) => j >= 0 && j < N && Math.abs(i - j) === 1;

  for (let i = 0; i < N; i += 1) {
    const { x, z } = centerOf(i);
    const room = new THREE.Group(); room.position.set(x, 0, z); board.add(room);
    const floor = new THREE.Mesh(new THREE.BoxGeometry(S, 0.16, S), floorMat); floor.position.y = -0.08; room.add(floor);
    // πέτρινες πλάκες στο πάτωμα
    for (let k = 0; k < (low ? 2 : 4); k += 1) {
      const slab = new THREE.Mesh(new THREE.CylinderGeometry(0.12 + rnd() * 0.1, 0.14 + rnd() * 0.1, 0.03, 5 + Math.floor(rnd() * 3)), slabMat);
      slab.position.set((rnd() - 0.5) * S * 0.75, 0.015, (rnd() - 0.5) * S * 0.75); slab.rotation.y = rnd() * 3;
      room.add(slab);
    }
    // χρωματιστό «μωσαϊκό» του τετραγώνου (εκπέμπει φως στο χρώμα του είδους)
    const inlayMat = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0x000000, emissiveIntensity: 0.9, roughness: 0.5, side: THREE.DoubleSide });
    const inlay = new THREE.Mesh(new THREE.RingGeometry(S * 0.2, S * 0.26, low ? 6 : 8), inlayMat); inlay.rotation.x = -Math.PI / 2; inlay.position.y = 0.012; room.add(inlay);
    tiles.push({ inlayMat, room, sprite: null });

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
      // ζεστό εσωτερικό τούβλο + πυρσός στον πίσω/πλάι τοίχο
      const inner = new THREE.Mesh(new THREE.BoxGeometry(horiz ? S * 0.92 : 0.02, h * 0.86, horiz ? 0.02 : S * 0.92), innerBrick);
      inner.position.set(px - dc * (WALL_T / 2 + 0.011), h * 0.45, pz - dr * (WALL_T / 2 + 0.011)); room.add(inner);
      if (si === 0 || (si >= 2 && i % 3 === 0)) {
        const tx = px - dc * 0.16; const tz = pz - dr * 0.16;
        const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.26, 6), wood); stick.position.set(tx, h * 0.62, tz); room.add(stick);
        const flame = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 6), flameMat); flame.position.set(tx, h * 0.62 + 0.2, tz); room.add(flame);
        const glow = glowSprite(THREE, '#FFB347', 0.9); glow.position.set(tx, h * 0.62 + 0.22, tz); room.add(glow);
        flames.push({ flame, glow, seed: rnd() * 10 });
        if ((!low && i % 2 === 0) || (low && i % 6 === 0)) {
          const L = new THREE.PointLight(0xff9a3c, 5.5, 4.2, 1.4); L.position.set(tx - dc * 0.25 + (horiz ? 0 : 0), h * 0.7, tz - dr * 0.3); room.add(L); lights.push({ L, seed: rnd() * 10 });
        }
      }
    });
    // βαρέλια/κιβώτια σε μερικά δωμάτια (όπως στο δείγμα)
    if (i % 4 === 2 && !low) {
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.36, 10), new THREE.MeshStandardMaterial({ color: 0xa0522d, roughness: 0.8, flatShading: true }));
      barrel.position.set(S * 0.32, 0.18, S * 0.3); room.add(barrel);
    }
    if (i % 5 === 1 && !low) {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.3, 0.34), wood);
      crate.position.set(-S * 0.32, 0.15, S * 0.3); crate.rotation.y = 0.4; room.add(crate);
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
      if (t.sprite) { t.room.remove(t.sprite); t.sprite.material.map?.dispose(); t.sprite.material.dispose(); }
      const sp = textSprite(THREE, [{ text: `${sq.icon || ''} ${sq.title || ''}`, px: 40 }], { bg: 'rgba(8,8,20,.78)', border: sq.color || '#E8C26B', px: 40, scale: 0.85 });
      sp.position.set(0, 1.05, -S * 0.3);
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
      if (p.name) { p.g.remove(p.name); p.name.material.map?.dispose(); p.name.material.dispose(); }
      const sp = textSprite(THREE, nm, { px: 44, bg: 'rgba(8,8,20,.7)', border: data.colors?.[id] || '#E8C26B', scale: 0.6 });
      sp.position.y = 1.62; sp.userData.text = nm; p.g.add(sp); p.name = sp;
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
    hemi.intensity = data.night ? 0.55 : 0.95;
    moon.intensity = data.night ? 0.75 : 0.4;
    flames.forEach(({ flame, glow, seed }) => {
      const f = 0.85 + Math.sin(t * 9 + seed) * 0.08 + Math.sin(t * 23 + seed * 2) * 0.05;
      flame.scale.set(1, f, 1); glow.material.opacity = 0.55 + (f - 0.85) * 2;
    });
    lights.forEach(({ L, seed }) => { L.intensity = 5.2 + Math.sin(t * 11 + seed) * 0.35 + Math.sin(t * 27 + seed) * 0.2; });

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
        p.legL.rotation.x = sw; p.legR.rotation.x = -sw; p.armL.rotation.x = -sw * 0.8; p.armR.rotation.x = sw * 0.8;
        if (k >= 1) { p.idx = next; p.path.shift(); p.walk = 0; }
      } else {
        const list = occ[p.idx] || [id];
        const [ox, oz] = slotOffset(list.indexOf(id), list.length);
        const c = centerOf(p.idx);
        p.g.position.x += (c.x + ox - p.g.position.x) * Math.min(1, dt * 6);
        p.g.position.z += (c.z + oz - p.g.position.z) * Math.min(1, dt * 6);
        p.g.position.y = active ? Math.abs(Math.sin(t * 3)) * 0.05 : 0;
        p.g.rotation.y += ((active ? Math.sin(t * 1.5) * 0.4 : 0) - p.g.rotation.y) * Math.min(1, dt * 4);
        const idle = Math.sin(t * 2 + p.idx) * 0.05;
        p.legL.rotation.x *= 0.8; p.legR.rotation.x *= 0.8;
        p.armL.rotation.x = active ? -2.6 + Math.sin(t * 6) * 0.25 : idle; // η ενεργή χαιρετά
        p.armR.rotation.x = -idle;
      }
    }
    // κάμερα: ακολουθεί την ενεργή (ή όποια περπατά)
    const walker = [...pawns.values()].find((p) => p.path.length);
    const target = walker || pawns.get(data.turn);
    if (target) focusTo.set(target.g.position.x * 0.85, 0, target.g.position.z * 0.75);
    else focusTo.set(0, 0, 0);
    focus.lerp(focusTo, Math.min(1, dt * 2.2));
    camera.position.set(focus.x + 2.2 * zoom, 6.2 * zoom, focus.z + 6.4 * zoom);
    camera.lookAt(focus.x, 0.3, focus.z);
  }

  function resize(w, h) { camera.aspect = w / h; camera.updateProjectionMatrix(); zoom = w / h > 2.6 ? 0.72 : w / h > 1.9 ? 0.85 : 1; }
  resize(width, height);
  return { scene, camera, update, resize };
}
