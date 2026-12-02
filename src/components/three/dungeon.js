import { seeded, glowSprite } from '@/components/three/kit';

// 15.9.0 · Κοινό «σκηνικό δωματίου» για ΟΛΕΣ τις 3D σκηνές του παιχνιδιού, όπως τα δείγματα του χρήστη:
// low-poly πέτρινος τοίχος με ζεστά τούβλα, κολόνες, πάτωμα με πέτρινες πλάκες, πυρσοί με φλόγα που τρεμοπαίζει
// και ζεστό φως, μπλε-νυχτερινή ατμόσφαιρα. Τα υλικά των αντικειμένων γίνονται «flat» (low-poly) και τα
// ροζ/κυανά φώτα του στούντιο ζεσταίνουν. Χωρίς εξωτερικά αρχεία· φτηνό για Smart TV (λίγα φώτα, λίγα πολύγωνα).
//
// dressDungeon(THREE, built, opts, low) → το ίδιο built, με σκηνικό και update που κάνει και το τρεμόπαιγμα.
// opts: { y: πάτωμα, z: τοίχος πίσω, w: πλάτος, d: βάθος πατώματος, h: ύψος τοίχου, x: κέντρο, floor: true, torchY }

const STONE = 0x262c40;
const STONE_TOP = 0x1b2033;
const BRICK = 0x6e553c;
const FLOOR = 0x5a4936;
const SLAB = 0x8f826f;
const WOOD = 0x8a4a22;

export function dungeonSet(THREE, scene, { x = 0, y = 0, z = -1.5, w = 6, d = 4, h = 2.4, floor = true, torchY = null, low = false } = {}) {
  const rnd = seeded(11);
  const set = new THREE.Group();
  set.name = 'dungeon-set';
  // envMapIntensity 0: το σκηνικό φωτίζεται ΜΟΝΟ από πυρσούς/ατμόσφαιρα (ζεστό κοντά στη φλόγα, σκοτεινό μακριά)
  const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.92, metalness: 0, flatShading: true, envMapIntensity: 0, ...extra });
  const stone = mat(STONE); const stoneTop = mat(STONE_TOP); const wood = mat(WOOD);
  const flameMat = new THREE.MeshStandardMaterial({ color: 0xffb347, emissive: 0xff8a1a, emissiveIntensity: 3, roughness: 0.4 });

  // πάτωμα + πέτρινες πλάκες
  if (floor) {
    const fl = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), mat(FLOOR)); fl.position.set(x, y - 0.07, z + d / 2 - 0.05); set.add(fl);
    const n = low ? 4 : Math.min(14, Math.round(w * d * 0.5));
    for (let i = 0; i < n; i += 1) {
      const r = (0.08 + rnd() * 0.12) * Math.max(1, w / 6);
      const s = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.1, 0.025, 5 + Math.floor(rnd() * 3)), mat(SLAB));
      s.position.set(x + (rnd() - 0.5) * w * 0.85, y + 0.012, z + 0.3 + rnd() * (d - 0.6)); s.rotation.y = rnd() * 3; set.add(s);
    }
  }
  // πίσω τοίχος: τούβλα σε σειρές (ζεστά από τους πυρσούς) πάνω σε πέτρινη βάση
  const back = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.25), stone); back.position.set(x, y + h / 2, z - 0.14); set.add(back);
  const rows = low ? 3 : Math.max(4, Math.round(h / 0.32));
  const bh = (h * 0.86) / rows;
  const brickMats = [mat(BRICK), mat(0x5f4834), mat(0x7a6045)];
  for (let r = 0; r < rows; r += 1) {
    const cols = low ? 3 : Math.max(4, Math.round(w / 0.55));
    const bw = (w * 0.86) / cols;
    for (let c = 0; c < cols; c += 1) {
      const off = r % 2 ? bw / 2 : 0;
      const bx = x - (w * 0.86) / 2 + bw / 2 + c * bw + off;
      if (bx > x + (w * 0.86) / 2) continue;
      const b = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.94, bh * 0.88, 0.06), brickMats[Math.floor(rnd() * 3)]);
      b.position.set(bx, y + h * 0.05 + bh / 2 + r * bh, z + 0.01 + rnd() * 0.02); set.add(b);
    }
  }
  const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 0.14, 0.4), stoneTop); cap.position.set(x, y + h + 0.07, z - 0.12); set.add(cap);
  // κολόνες στις άκρες + πυρσοί
  const flames = [];
  const lights = [];
  const pw = Math.max(0.28, w * 0.05);
  [-1, 1].forEach((sgn) => {
    const px = x + sgn * (w / 2 - pw / 2);
    const pil = new THREE.Mesh(new THREE.BoxGeometry(pw, h + 0.1, 0.45), stone); pil.position.set(px, y + (h + 0.1) / 2, z + 0.05); set.add(pil);
    const pcap = new THREE.Mesh(new THREE.BoxGeometry(pw + 0.12, 0.12, 0.55), stoneTop); pcap.position.set(px, y + h + 0.16, z + 0.05); set.add(pcap);
    const tx = px - sgn * (pw / 2 + 0.06);
    const ty = y + (torchY ?? h * 0.6);
    const tz = z + 0.2;
    const k = Math.max(0.8, Math.min(1.8, h / 2.4));
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * k, 0.04 * k, 0.3 * k, 6), wood); stick.position.set(tx, ty, tz); stick.rotation.z = sgn * 0.25; set.add(stick);
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.08 * k, 0.24 * k, 6), flameMat); fl.position.set(tx - sgn * 0.04 * k, ty + 0.25 * k, tz); set.add(fl);
    const gl = glowSprite(THREE, '#FFB347', 1.1 * k); gl.position.copy(fl.position); set.add(gl);
    flames.push({ fl, gl, seed: rnd() * 10 });
    const L = new THREE.PointLight(0xff9a3c, 9 * k, 6.5 * k, 1.6); L.position.set(tx - sgn * 0.4, ty + 0.3 * k, tz + 0.5); set.add(L); lights.push({ L, base: 9 * k, seed: rnd() * 10 });
  });
  // ζεστή «λίμνη» φωτός στο κέντρο του τοίχου (όπως οι φωτισμένοι τοίχοι του δείγματος)
  const mid = new THREE.PointLight(0xffa64d, 4 * Math.max(1, w / 6), Math.max(4, w * 0.7), 1.8); mid.position.set(x, y + h * 0.55, z + 0.9); set.add(mid);
  scene.add(set);
  if (!scene.fog) scene.fog = new THREE.Fog(0x0a0f2a, Math.max(12, w * 2.2), Math.max(30, w * 5));
  const hemi = new THREE.HemisphereLight(0x8193d6, 0x2a1a10, 0.32); scene.add(hemi);

  return {
    group: set,
    update(t) {
      flames.forEach(({ fl, gl, seed }) => {
        const f = 0.85 + Math.sin(t * 9 + seed) * 0.08 + Math.sin(t * 23 + seed * 2) * 0.05;
        fl.scale.set(1, f, 1); gl.material.opacity = 0.55 + (f - 0.85) * 2;
      });
      lights.forEach(({ L, base, seed }) => { L.intensity = base * (0.94 + Math.sin(t * 11 + seed) * 0.06 + Math.sin(t * 27 + seed) * 0.04); });
    },
  };
}

// Low-poly «flat» υλικά (όχι στα μέταλλα/χρυσά ούτε σε υλικά με υφή-κείμενο) και ζεστά φώτα αντί για ροζ/κυανά.
export function lowPolyWarm(THREE, scene) {
  scene.traverse((o) => {
    if (o.isLight) {
      if (o.isPointLight || o.isSpotLight) {
        const c = o.color.getHex();
        if (c === 0xff2fb3) o.color.setHex(0xff8a3c);
        else if (c === 0x2de2ff) o.color.setHex(0xffc27a);
      }
      if (o.isAmbientLight) o.intensity *= 0.5;
      if (o.isDirectionalLight) o.intensity *= 0.7;
      return;
    }
    const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    mats.forEach((m) => {
      if (!m || !m.isMeshStandardMaterial || m.userData?.smooth || m.map || (m.metalness ?? 0) > 0.5 || m.transparent) return;
      if (!m.flatShading) { m.flatShading = true; m.needsUpdate = true; }
    });
  });
}

export function dressDungeon(THREE, built, opts = {}, low = false) {
  if (!built?.scene) return built;
  lowPolyWarm(THREE, built.scene);
  const set = dungeonSet(THREE, built.scene, { ...opts, low });
  const update = built.update;
  return { ...built, update: (p, t, data, size) => { set.update(t); return update?.(p, t, data, size); } };
}
