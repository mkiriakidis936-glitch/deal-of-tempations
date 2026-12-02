import { studioEnv, gold, glowSprite, canvasTexture, textSprite, seg, easeOutCubic, easeOutBack, sparkles, roundRectPath } from '@/components/three/kit';
import { dressDungeon } from '@/components/three/dungeon'; // 15.9.0 · σκηνικό όπως τα δείγματα

// 15.1.0 · 💼 Deal or No Deal — 3D αμφιθέατρο κουτιών (PDF Version 15).
// 16 μαύρα/μεταλλικά κουτιά σε 3 κερκίδες με χρυσούς αριθμούς, που περιστρέφονται ελαφρά.
// Το κουτί που ανοίγει έρχεται μπροστά (ζουμ), ανοίγει με λάμψη/καπνό και δείχνει την αξία του· μετά βυθίζεται σβηστό.
// Το κουτί της παίκτριας λάμπει χρυσό. Όλα βγαίνουν από την κατάσταση (data) — καμία λογική παιχνιδιού εδώ.
//
// data = { boxes: [{ no, open, kind, label }], myBox, recent: { no, at } | null, status }
// p = πρόοδος του ανοίγματος του recent (at/ms του Scene3D).

const TIERS = [
  { n: 4, r: 3.6, y: 0, spread: 0.95 },
  { n: 6, r: 4.9, y: 0.95, spread: 1.15 },
  { n: 6, r: 6.2, y: 1.9, spread: 1.05 },
];
const KIND_TONE = { big: '#E8C26B', mid: '#F5F1E8', trap: '#FF3B5C', normal: '#F5F1E8' };

// Θέσεις κουτιών (μπροστά προς πίσω) σε τόξο που «κοιτάει» την κάμερα.
export function amphitheaterSlots(count = 16) {
  const out = [];
  for (const tier of TIERS) {
    for (let i = 0; i < tier.n && out.length < count; i += 1) {
      const a = (i / Math.max(1, tier.n - 1) - 0.5) * tier.spread; // ακτίνια
      out.push({ x: Math.sin(a) * tier.r, y: tier.y, z: -Math.cos(a) * tier.r + tier.r * 0.55, ry: -a });
    }
  }
  return out;
}

export function buildDondStage(THREE, { renderer, low }) {
  const scene = new THREE.Scene();
  const env = studioEnv(THREE, renderer, scene);
  const camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 60);
  camera.position.set(0, 2.7, 7.6);
  camera.lookAt(0, 1.05, -1.2);
  scene.add(new THREE.AmbientLight(0xffffff, 0.28));
  const key = new THREE.DirectionalLight(0xfff1c7, 1.4); key.position.set(3, 6, 5); scene.add(key);
  const pink = new THREE.PointLight(0xff2fb3, 9, 14); pink.position.set(-4, 3, 2); scene.add(pink);
  const cyan = new THREE.PointLight(0xffc27a, 7, 14); cyan.position.set(4, 3, 2); scene.add(cyan);

  // Κερκίδες: λεπτά σκαλοπάτια σε τόξο (δαχτυλίδια, όχι γεμάτοι δίσκοι) με χρυσό φωτεινό χείλος.
  // RingGeometry στο XY, γυρισμένο οριζόντια: σημείο (cosθ·r, sinθ·r) → (x, 0, −y). Τα κουτιά είναι στη γωνία θ = π/2 − a.
  const stepMat = new THREE.MeshStandardMaterial({ color: 0x17141f, metalness: 0.35, roughness: 0.65, side: THREE.DoubleSide });
  const edgeMat = new THREE.MeshBasicMaterial({ color: 0xE8C26B, side: THREE.DoubleSide, transparent: true, opacity: 0.85 });
  TIERS.forEach((tier) => {
    const t0 = Math.PI / 2 - tier.spread * 0.62; const tl = tier.spread * 1.24;
    const ring = new THREE.Mesh(new THREE.RingGeometry(tier.r - 0.48, tier.r + 0.48, 48, 1, t0, tl), stepMat);
    ring.rotation.x = -Math.PI / 2; ring.position.set(0, tier.y - 0.02, tier.r * 0.55); scene.add(ring);
    const edge = new THREE.Mesh(new THREE.RingGeometry(tier.r + 0.46, tier.r + 0.5, 48, 1, t0, tl), edgeMat);
    edge.rotation.x = -Math.PI / 2; edge.position.set(0, tier.y - 0.01, tier.r * 0.55); scene.add(edge);
  });

  const shell = new THREE.MeshStandardMaterial({ color: 0x0d0d11, metalness: 0.85, roughness: 0.28 });
  const shellOpen = new THREE.MeshStandardMaterial({ color: 0x1b1b22, metalness: 0.4, roughness: 0.7, transparent: true, opacity: 0.35 });
  const shellMine = gold(THREE, { roughness: 0.18 });
  const trim = gold(THREE, { roughness: 0.25 });
  const W = 0.86; const H = 0.6; const D = 0.42;
  const bodyGeo = new THREE.RoundedBoxGeometry(W, H, D, 3, 0.05);
  const lidGeo = new THREE.RoundedBoxGeometry(W, 0.1, D, 2, 0.04);
  const stripGeo = new THREE.BoxGeometry(W + 0.01, 0.035, 0.02);
  const plateGeo = new THREE.PlaneGeometry(W * 0.78, H * 0.62);

  const numTex = (no) => canvasTexture(THREE, 256, 160, (g) => {
    g.fillStyle = '#070609'; roundRectPath(g, 6, 6, 244, 148, 22); g.fill();
    g.strokeStyle = '#C99B2E'; g.lineWidth = 6; g.stroke();
    const gr = g.createLinearGradient(0, 30, 0, 140); gr.addColorStop(0, '#FFF4D6'); gr.addColorStop(0.5, '#E8C26B'); gr.addColorStop(1, '#B8862B');
    g.fillStyle = gr; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = "900 104px -apple-system, 'SF Pro Display', 'Inter', Arial, sans-serif";
    g.fillText(String(no), 128, 86);
  });

  const slots = amphitheaterSlots(16);
  const boxes = slots.map((s, i) => {
    const group = new THREE.Group();
    group.position.set(s.x, s.y, s.z); group.rotation.y = s.ry;
    const body = new THREE.Mesh(bodyGeo, shell); body.position.y = H / 2; group.add(body);
    const s1 = new THREE.Mesh(stripGeo, trim); s1.position.set(0, H * 0.18, D / 2 + 0.005); group.add(s1);
    const hinge = new THREE.Group(); hinge.position.set(0, H, -D / 2); group.add(hinge);
    const lid = new THREE.Mesh(lidGeo, trim); lid.position.set(0, 0.05, D / 2); hinge.add(lid);
    const plate = new THREE.Mesh(plateGeo, new THREE.MeshBasicMaterial({ map: numTex(i + 1), transparent: true }));
    plate.position.set(0, H * 0.55, D / 2 + 0.012); group.add(plate);
    scene.add(group);
    return { group, body, hinge, plate, home: { ...s }, no: i + 1 };
  });

  const mineGlow = glowSprite(THREE, '#F7E3A8', 1.9); mineGlow.material.opacity = 0; scene.add(mineGlow);
  const flash = glowSprite(THREE, '#FFFFFF', 4); flash.material.opacity = 0; scene.add(flash);
  // καπνός: λίγα γκρι sprites που ανοίγουν
  const smokeTex = canvasTexture(THREE, 128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(220,220,230,.75)'); gr.addColorStop(1, 'rgba(220,220,230,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  });
  const smoke = Array.from({ length: low ? 5 : 10 }, (_, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false, opacity: 0 }));
    s.userData.a = (i / (low ? 5 : 10)) * Math.PI * 2; scene.add(s); return s;
  });
  const sp = sparkles(THREE, low ? 60 : 140, 3.2); sp.visible = false; scene.add(sp);
  let valueLabel = null; let valueSig = '';

  const update = (p, t, data = {}) => {
    const list = Array.isArray(data.boxes) ? data.boxes : [];
    const byNo = new Map(list.map((b) => [b.no, b]));
    const recentNo = data.recent?.no ?? null;
    const zoomIn = easeOutCubic(seg(p, 0, 0.3));
    const open = easeOutCubic(seg(p, 0.3, 0.6));
    const sinkBack = easeOutCubic(seg(p, 0.88, 1));
    boxes.forEach((b, i) => {
      const st = byNo.get(b.no) || {};
      const mine = data.myBox === b.no;
      const isRecent = recentNo === b.no && p < 1;
      const h = b.home;
      // ήπια «ζωντανή» κίνηση
      const sway = Math.sin(t * 0.7 + i * 0.9) * 0.08;
      let x = h.x; let y = h.y + Math.sin(t * 1.1 + i) * 0.03; let z = h.z; let ry = h.ry + sway; let sc = 1;
      if (isRecent) {
        // έρχεται μπροστά στην κάμερα, ανοίγει, μετά γυρίζει πίσω σβηστό
        const k = zoomIn * (1 - sinkBack);
        x = h.x * (1 - k); y = h.y + (1.15 - h.y) * k; z = h.z + (3.2 - h.z) * k; ry = h.ry * (1 - k) + Math.sin(t * 2) * 0.06 * k; sc = 1 + 0.9 * k;
      }
      if (st.open && !isRecent) { y = h.y - 0.28; sc = 0.86; }
      b.group.position.set(x, y, z);
      b.group.rotation.y = ry;
      b.group.scale.setScalar(sc);
      b.body.material = st.open && !isRecent ? shellOpen : mine ? shellMine : shell;
      b.plate.material.opacity = st.open && !isRecent ? 0.25 : 1;
      b.hinge.rotation.x = isRecent ? -open * 1.9 : st.open ? -1.2 : 0;
      if (mine) { mineGlow.position.set(x, y + 0.35, z + 0.2); mineGlow.material.opacity = 0.55 + Math.sin(t * 3) * 0.2; }
    });
    if (!data.myBox) mineGlow.material.opacity = 0;

    // λάμψη + καπνός + αξία στο άνοιγμα
    const rb = recentNo != null ? byNo.get(recentNo) : null;
    if (rb && p < 1) {
      const tone = KIND_TONE[rb.kind] || '#F5F1E8';
      flash.position.set(0, 1.45, 3.3);
      flash.material.color.set(tone);
      flash.material.opacity = Math.max(0, 1 - Math.abs(seg(p, 0.3, 0.55) - 0.4) * 3) * 0.95;
      smoke.forEach((s, i) => {
        const k = seg(p, 0.32, 0.85);
        const r = 0.2 + k * 1.3;
        s.position.set(Math.cos(s.userData.a + t * 0.3) * r, 1.3 + k * 0.9 + (i % 3) * 0.1, 3.2 + Math.sin(s.userData.a) * 0.3);
        s.scale.setScalar(0.6 + k * 1.6);
        s.material.opacity = k > 0 ? (1 - k) * 0.55 : 0;
      });
      const sig = `${rb.no}|${rb.label}|${rb.kind}`;
      if (sig !== valueSig) {
        valueSig = sig;
        if (valueLabel) { scene.remove(valueLabel); valueLabel.material.map.dispose(); valueLabel.material.dispose(); }
        valueLabel = textSprite(THREE, [{ text: String(rb.label || ''), px: 70, color: tone }], { border: tone, bg: 'rgba(8,8,12,.92)', scale: 1.05 });
        scene.add(valueLabel);
      }
      const rise = seg(p, 0.5, 0.75);
      valueLabel.position.set(0, 1.9 + easeOutBack(rise) * 0.7, 3.4);
      valueLabel.material.opacity = rise * (1 - sinkBack);
      sp.visible = rise > 0.2 && rb.kind === 'big';
      if (sp.visible) { sp.position.set(0, 0.6, 3); sp.userData.update(t); }
    } else {
      flash.material.opacity = 0;
      smoke.forEach((s) => { s.material.opacity = 0; });
      if (valueLabel) valueLabel.material.opacity = 0;
      sp.visible = false;
    }
  };

  return dressDungeon(THREE, {
    scene, camera, update,
    dispose: () => { env.dispose(); smokeTex.dispose(); bodyGeo.dispose(); lidGeo.dispose(); stripGeo.dispose(); plateGeo.dispose(); },
  }, { y: 0, z: -4.8, w: 14, d: 9, h: 4.6 }, low);
}
