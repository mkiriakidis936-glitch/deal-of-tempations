import { seeded, glowSprite, marbleTexture, sparkles } from '@/components/three/kit';

// 15.13.0 · «Grand Lounge» — το νέο, επίσημο-μοντέρνο σκηνικό ΟΛΩΝ των 3D σκηνών, όπως οι νέες φωτογραφίες
// (DEAL OF TEMPATIONS NEW ERA): γυαλιστερό μαύρο μάρμαρο με χρυσές φλέβες, σκούροι τοίχοι με χρυσά πάνελ,
// κρυστάλλινος πολυέλαιος με ζεστό φως, ροζ γραμμές νέον σε κάδρο, απλίκες και χρυσή σκόνη στον αέρα.
// Αντικαθιστά το «μπουντρούμι» της 15.9.0 (τα ονόματα dressDungeon/lowPolyWarm μένουν για συμβατότητα).
// Χωρίς εξωτερικά αρχεία· φτηνό για Smart TV (λίγα φώτα· στο low λιγότερα κρύσταλλα/σωματίδια).
//
// dressDungeon(THREE, built, opts, low) → το ίδιο built, με σκηνικό και update που κάνει τη ζωντάνια.
// opts: { y: πάτωμα, z: τοίχος πίσω, w: πλάτος, d: βάθος πατώματος, h: ύψος τοίχου, x: κέντρο, floor: true, torchY }

export const LOUNGE = { wall: 0x0f0c13, panel: 0x16121b, gold: 0xe8c26b, neon: 0xc2305e, warm: 0xffc27a };

export function dungeonSet(THREE, scene, { x = 0, y = 0, z = -1.5, w = 6, d = 4, h = 2.4, floor = true, torchY = null, low = false } = {}) {
  const rnd = seeded(11);
  const set = new THREE.Group();
  set.name = 'lounge-set';
  const goldMat = new THREE.MeshStandardMaterial({ color: LOUNGE.gold, metalness: 1, roughness: 0.28, envMapIntensity: 1.1 });
  const wallMat = new THREE.MeshStandardMaterial({ color: LOUNGE.wall, roughness: 0.55, metalness: 0.15, envMapIntensity: 0.35 });
  const panelMat = new THREE.MeshStandardMaterial({ color: LOUNGE.panel, roughness: 0.4, metalness: 0.2, envMapIntensity: 0.45 });
  const neonMat = new THREE.MeshStandardMaterial({ color: LOUNGE.neon, emissive: LOUNGE.neon, emissiveIntensity: 2.6, roughness: 0.4 });
  const crystal = new THREE.MeshStandardMaterial({ color: 0xfff4dc, emissive: 0xffd89a, emissiveIntensity: 1.4, metalness: 0.2, roughness: 0.08 });
  const mats = [goldMat, wallMat, panelMat, neonMat, crystal];
  const k = Math.max(0.7, Math.min(1.8, h / 2.4));
  // 15.14.0 · τοίχος/πάτωμα πολύ πιο φαρδιά από το «κάδρο» w (και πάτωμα προς την κάμερα): καμία ορατή άκρη σε καμία σκηνή
  const WW = w * 3.2; const DD = d * 2.4;

  // πάτωμα: γυαλιστερό μαύρο μάρμαρο (καθρεφτίζει τα φώτα μέσω του environment)
  let marble = null;
  if (floor) {
    marble = marbleTexture(THREE, { seed: 5, repeat: Math.max(2, Math.round(WW / 4)), size: low ? 256 : 512 });
    const floorMat = new THREE.MeshStandardMaterial({ map: marble, roughness: 0.1, metalness: 0.25, envMapIntensity: 1.2 });
    mats.push(floorMat);
    const fl = new THREE.Mesh(new THREE.BoxGeometry(WW, 0.14, DD), floorMat); fl.position.set(x, y - 0.07, z + DD / 2 - 0.05); set.add(fl);
    // λεπτές χρυσές γραμμές αρμών ανά ~1,2 μονάδες
    const step = Math.max(1, w / 6) * 1.2;
    for (let gx = -WW / 2 + step; gx < WW / 2 - 0.1; gx += step) {
      const ln = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.004, DD), goldMat); ln.position.set(x + gx, y + 0.002, z + DD / 2 - 0.05); set.add(ln);
    }
  }
  // πίσω τοίχος: σκούρος, με ψηλά πάνελ σε χρυσό πλαίσιο (boiserie)
  const HH = h * 2.2; // ψηλότερος τοίχος (χωρίς ορατό τέλος από πάνω)
  const back = new THREE.Mesh(new THREE.BoxGeometry(WW, HH, 0.2), wallMat); back.position.set(x, y + HH / 2, z - 0.12); set.add(back);
  const pw = (w * 0.9) / (low ? 3 : Math.max(3, Math.round(w / 1.3)));
  const nPanels = Math.round((WW * 0.96) / pw);
  for (let i = 0; i < nPanels; i += 1) {
    const px = x - (nPanels * pw) / 2 + pw / 2 + i * pw;
    const ph = h * 0.72; const py = y + h * 0.1 + ph / 2;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(pw * 0.8, ph, 0.04), panelMat); panel.position.set(px, py, z); set.add(panel);
    const t = 0.018 * k;
    [[pw * 0.8 + t, t, 0, ph / 2], [pw * 0.8 + t, t, 0, -ph / 2], [t, ph, -pw * 0.4, 0], [t, ph, pw * 0.4, 0]].forEach(([bw, bh, ox, oy]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.03), goldMat); m.position.set(px + ox, py + oy, z + 0.03); set.add(m);
    });
  }
  // κορνίζα οροφής + σοβατεπί σε χρυσό
  const crown = new THREE.Mesh(new THREE.BoxGeometry(WW, 0.06 * k, 0.12), goldMat); crown.position.set(x, y + h - 0.03, z); set.add(crown);
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(WW, 0.05 * k, 0.06), goldMat); skirt.position.set(x, y + 0.03, z); set.add(skirt);
  // ροζ νέον κάδρο στο κέντρο του τοίχου (όπως γύρω από το χρηματοκιβώτιο στις φωτογραφίες)
  const nw = Math.min(w * 0.5, h * 1.1); const nh = h * 0.78; const ny = y + h * 0.08 + nh / 2; const nt = 0.022 * k;
  [[nw, nt, 0, nh / 2], [nt, nh, -nw / 2, 0], [nt, nh, nw / 2, 0]].forEach(([bw, bh, ox, oy]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, nt), neonMat); m.position.set(x + ox, ny + oy, z + 0.06); set.add(m);
  });
  const neonGlow = glowSprite(THREE, '#C2305E', nw * 1.6); neonGlow.position.set(x, ny, z + 0.02); neonGlow.material.opacity = 0.22; set.add(neonGlow);
  // απλίκες: χρυσή βάση + ζεστή λάμψη (στη θέση των παλιών πυρσών)
  const sconces = [];
  [-1, 1].forEach((sgn) => {
    const sx = x + sgn * (w / 2 - Math.max(0.35, w * 0.08));
    const sy = y + (torchY ?? h * 0.62);
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * k, 0.05 * k, 0.02, 16), goldMat); plate.rotation.x = Math.PI / 2; plate.position.set(sx, sy, z + 0.02); set.add(plate);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.012 * k, 0.012 * k, 0.16 * k, 8), goldMat); arm.rotation.x = Math.PI / 2; arm.position.set(sx, sy, z + 0.1 * k); set.add(arm);
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * k, 0.08 * k, 0.12 * k, 16, 1, true), crystal); shade.position.set(sx, sy + 0.07 * k, z + 0.18 * k); set.add(shade);
    const gl = glowSprite(THREE, '#FFD08A', 0.9 * k); gl.position.copy(shade.position); gl.material.opacity = 0.6; set.add(gl);
    sconces.push({ gl, seed: rnd() * 10 });
  });
  // κρυστάλλινος πολυέλαιος (ψηλά, στο κέντρο): χρυσά δαχτυλίδια + σταγόνες κρυστάλλου
  const chand = new THREE.Group(); chand.position.set(x, y + h * 0.98, z + Math.min(d * 0.45, 1.4)); set.add(chand);
  const cr = 0.32 * k;
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.008 * k, 0.008 * k, 0.4 * k, 6), goldMat); chain.position.y = 0.2 * k; chand.add(chain);
  [1, 0.62].forEach((s, ri) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(cr * s, 0.012 * k, 8, low ? 24 : 48), goldMat); ring.rotation.x = Math.PI / 2; ring.position.y = -ri * 0.12 * k; chand.add(ring);
    const n = low ? 8 : 16;
    for (let j = 0; j < n * s; j += 1) {
      const a = (j / Math.floor(n * s)) * Math.PI * 2;
      const drop = new THREE.Mesh(new THREE.OctahedronGeometry(0.022 * k, 0), crystal);
      drop.scale.y = 1.8; drop.position.set(Math.cos(a) * cr * s, -ri * 0.12 * k - 0.06 * k, Math.sin(a) * cr * s); chand.add(drop);
    }
  });
  const chGlow = glowSprite(THREE, '#FFE2A8', 1.6 * k); chGlow.position.y = -0.05 * k; chGlow.material.opacity = 0.55; chand.add(chGlow);
  // φώτα: ζεστό από τον πολυέλαιο, ζεστή «λίμνη» στον τοίχο, ροζ από το νέον
  const lights = [];
  const chL = new THREE.PointLight(0xffd59a, 6 * Math.max(1, w / 6), Math.max(6, w * 1.1), 1.6); chL.position.set(chand.position.x, chand.position.y - 0.3, chand.position.z); set.add(chL); lights.push({ L: chL, base: chL.intensity, seed: 1 });
  const mid = new THREE.PointLight(0xffb469, 2.5 * Math.max(1, w / 6), Math.max(4, w * 0.7), 1.8); mid.position.set(x, y + h * 0.55, z + 0.9); set.add(mid);
  const pink = new THREE.PointLight(LOUNGE.neon, 3.5 * Math.max(1, w / 6), Math.max(3, w * 0.6), 1.8); pink.position.set(x, ny, z + 0.5); set.add(pink); lights.push({ L: pink, base: pink.intensity, seed: 4 });
  // χρυσή σκόνη που αιωρείται (όπως οι «σπίθες» στις φωτογραφίες)
  const dust = sparkles(THREE, low ? 40 : 110, Math.max(2, w * 0.45), ['#F7E3A8', '#E8C26B', '#FFD08A']);
  dust.position.set(x, y + h * 0.15, z + d * 0.35); set.add(dust);
  scene.add(set);
  if (!scene.fog) scene.fog = new THREE.Fog(0x07050b, Math.max(12, w * 2.2), Math.max(30, w * 5));
  const hemi = new THREE.HemisphereLight(0xffe7c4, 0x140a14, 0.28); scene.add(hemi);

  return {
    group: set,
    update(t) {
      sconces.forEach(({ gl, seed }) => { gl.material.opacity = 0.55 + Math.sin(t * 1.7 + seed) * 0.05; });
      lights.forEach(({ L, base, seed }) => { L.intensity = base * (0.96 + Math.sin(t * 1.3 + seed) * 0.04); });
      const pulse = 2.4 + Math.sin(t * 2.1) * 0.25; neonMat.emissiveIntensity = pulse; neonGlow.material.opacity = 0.18 + (pulse - 2.4) * 0.2;
      chGlow.material.opacity = 0.5 + Math.sin(t * 3.1) * 0.06;
      chand.rotation.y = Math.sin(t * 0.25) * 0.05;
      dust.userData.update?.(t * 0.22); // αργή αιώρηση
    },
    dispose() { marble?.dispose(); mats.forEach((m) => m.dispose()); },
  };
}

// 15.13.0 · Φώτα στο ύφος του Lounge: τα κυανά γίνονται ζεστά χρυσά, τα ροζ μένουν (νέον).
// Τα υλικά ΔΕΝ γίνονται πια «flat»: λεία, γυαλιστερά (όπως οι φωτογραφίες). Ό,τι είχε flatShading από παλιά επανέρχεται.
export function lowPolyWarm(THREE, scene) {
  scene.traverse((o) => {
    if (o.isLight) {
      if (o.isPointLight || o.isSpotLight) {
        const c = o.color.getHex();
        if (c === 0x2de2ff) o.color.setHex(0xffc27a);
      }
      if (o.isAmbientLight) o.intensity *= 0.5;
      if (o.isDirectionalLight) o.intensity *= 0.7;
      return;
    }
    const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    mats.forEach((m) => {
      if (!m || !m.isMeshStandardMaterial || m.userData?.smooth) return;
      if (m.flatShading) { m.flatShading = false; m.needsUpdate = true; }
    });
  });
}

export function dressDungeon(THREE, built, opts = {}, low = false) {
  if (!built?.scene) return built;
  lowPolyWarm(THREE, built.scene);
  const set = dungeonSet(THREE, built.scene, { ...opts, low });
  const update = built.update;
  const dispose = built.dispose;
  return { ...built, update: (p, t, data, size) => { set.update(t); return update?.(p, t, data, size); }, dispose: () => { set.dispose(); dispose?.(); } };
}

// 15.13.0 · νέα ονόματα (ίδια λειτουργία)
export const dressLounge = dressDungeon;
export const loungeSet = dungeonSet;
