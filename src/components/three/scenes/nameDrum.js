import { studioEnv, gold, glowSprite, canvasTexture, roundRectPath, seg, easeOutQuint, easeOutBack, easeOutCubic } from '@/components/three/kit';
import { dressDungeon } from '@/components/three/dungeon'; // 15.9.0 · σκηνικό όπως τα δείγματα

// 15.2.0 · 3D κύλινδρος ονομάτων για την υποχρεωτική κλήρωση μετά από κάθε ήπειρο (PDF «Version 15», σελ. 10).
// Ο κύλινδρος γυρίζει, επιβραδύνει και κλειδώνει στην κοπέλα που κληρώθηκε (ίδιος χρόνος/αποτέλεσμα με το 2D):
// p 0–0.78 γύρισμα (easeOutQuint) · 0.78–0.9 φωτεινή δέσμη · 0.86–1 πέφτει η 3D σφραγίδα «ΣΤΟΧΟΣ».
// data = { names: [{ id, name, color }], winner: id }

const FACES_MIN = 8;

// Πόσες θέσεις περνούν μέχρι τη νικήτρια (ίδια λογική με το 2D DrawRoulette).
export function drumSpin(n, winnerIndex) {
  const laps = Math.max(3, Math.ceil(24 / Math.max(1, n)));
  return laps * n + Math.max(0, winnerIndex);
}

export function buildNameDrum(THREE, { renderer, low }) {
  const scene = new THREE.Scene();
  const env = studioEnv(THREE, renderer, scene);
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 40);
  camera.position.set(0, 0.25, 6.2);
  camera.lookAt(0, 0, 0);
  scene.add(new THREE.AmbientLight(0xffffff, 0.35));
  const key = new THREE.DirectionalLight(0xfff1c7, 1.3); key.position.set(2, 3, 4); scene.add(key);
  const pink = new THREE.PointLight(0xc2305e, 7, 12); pink.position.set(-3, 1, 2); scene.add(pink);

  const drum = new THREE.Group(); scene.add(drum);
  const capMat = gold(THREE, { roughness: 0.2 });
  let faces = []; let faceCount = 0; let radius = 1.5; let sig = '';
  const faceGeo = (w, h) => new THREE.PlaneGeometry(w, h);

  const plateTex = (name, color) => canvasTexture(THREE, 512, 192, (g) => {
    g.fillStyle = '#0b0a10'; roundRectPath(g, 4, 4, 504, 184, 26); g.fill();
    g.lineWidth = 8; g.strokeStyle = color || '#E8C26B'; g.stroke();
    g.fillStyle = color || '#E8C26B'; g.beginPath(); g.arc(96, 96, 58, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#0b0a10'; g.font = "900 64px -apple-system, 'Inter', Arial, sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(name || '?').slice(0, 1).toUpperCase(), 96, 100);
    g.fillStyle = '#F5F1E8'; g.textAlign = 'left';
    let size = 70; g.font = `900 ${size}px -apple-system, 'Inter', Arial, sans-serif`;
    while (size > 34 && g.measureText(name).width > 330) { size -= 4; g.font = `900 ${size}px -apple-system, 'Inter', Arial, sans-serif`; }
    g.fillText(String(name || ''), 176, 100);
  });

  const rebuild = (names) => {
    faces.forEach((f) => { drum.remove(f); f.material.map?.dispose(); f.material.dispose(); f.geometry.dispose(); });
    drum.children.slice().forEach((c) => { drum.remove(c); c.geometry?.dispose?.(); });
    // τουλάχιστον 8 έδρες (οι λίγες παίκτριες επαναλαμβάνονται), για να μοιάζει με πραγματικό κύλινδρο
    const reps = Math.max(1, Math.ceil(FACES_MIN / Math.max(1, names.length)));
    const list = Array.from({ length: names.length * reps }, (_, i) => names[i % names.length]);
    faceCount = list.length;
    const step = (Math.PI * 2) / faceCount;
    const h = 0.62;
    radius = Math.max(1.2, (h / 2) / Math.tan(step / 2) + 0.02);
    faces = list.map((pl, i) => {
      const m = new THREE.Mesh(faceGeo(2.6, h * 0.96), new THREE.MeshBasicMaterial({ map: plateTex(pl.name, pl.color), toneMapped: false }));
      const a = i * step;
      m.position.set(0, Math.sin(a) * radius, Math.cos(a) * radius);
      m.rotation.x = -a;
      m.userData.id = pl.id; m.userData.slot = i;
      drum.add(m);
      return m;
    });
    const core = new THREE.Mesh(new THREE.CylinderGeometry(radius - 0.02, radius - 0.02, 2.58, faceCount, 1, true), new THREE.MeshStandardMaterial({ color: 0x08070c, side: THREE.DoubleSide }));
    core.rotation.z = Math.PI / 2; drum.add(core);
    [-1.33, 1.33].forEach((x) => {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(radius + 0.08, radius + 0.08, 0.08, low ? 24 : 48), capMat);
      cap.rotation.z = Math.PI / 2; cap.position.x = x; drum.add(cap);
    });
  };

  // φωτεινή δέσμη + 3D σφραγίδα
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xF7E3A8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const beam = new THREE.Mesh(new THREE.ConeGeometry(1.6, 4, 32, 1, true), beamMat);
  beam.position.set(0, 2.6, 1.6); scene.add(beam);
  const glow = glowSprite(THREE, '#F7E3A8', 4); glow.material.opacity = 0; scene.add(glow);
  const stamp = new THREE.Group(); scene.add(stamp);
  const stampBody = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.22, low ? 24 : 48), new THREE.MeshStandardMaterial({ color: 0x8a0f24, metalness: 0.3, roughness: 0.4 }));
  stampBody.rotation.x = Math.PI / 2; stamp.add(stampBody);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.5, 20), capMat); handle.rotation.x = Math.PI / 2; handle.position.z = 0.35; stamp.add(handle);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), capMat); knob.position.z = 0.65; stamp.add(knob);
  const markTex = canvasTexture(THREE, 512, 256, (g) => {
    g.strokeStyle = '#FF3B5C'; g.lineWidth = 16; roundRectPath(g, 14, 14, 484, 228, 36); g.stroke();
    g.fillStyle = '#FF3B5C'; g.font = "900 118px -apple-system, 'Inter', Arial, sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('ΣΤΟΧΟΣ', 256, 134);
  });
  const mark = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.75), new THREE.MeshBasicMaterial({ map: markTex, transparent: true, opacity: 0, depthWrite: false }));
  mark.rotation.z = -0.14; scene.add(mark);

  const update = (p, t, data = {}) => {
    const names = Array.isArray(data.names) && data.names.length ? data.names : [{ id: data.winner, name: '?' }];
    const s = `${names.map((x) => `${x.id}:${x.name}`).join('|')}`;
    if (s !== sig) { sig = s; rebuild(names); }
    const n = names.length;
    const wi = Math.max(0, names.findIndex((x) => x.id === data.winner));
    const total = drumSpin(n, wi);
    const k = easeOutQuint(seg(p, 0, 0.78));
    const pos = total * k; // σε «θέσεις»
    const step = (Math.PI * 2) / faceCount;
    drum.rotation.x = pos * step;
    // δέσμη & λάμψη στο κλείδωμα
    const lock = seg(p, 0.76, 0.9);
    beamMat.opacity = lock * (0.32 + Math.sin(t * 6) * 0.05);
    glow.position.set(0, 0, radius + 0.2); glow.material.opacity = lock * 0.55;
    // σφραγίδα: πέφτει από ψηλά πάνω στο όνομα, πιέζει, σηκώνεται· μένει το κόκκινο σήμα
    const drop = seg(p, 0.86, 0.94); const lift = seg(p, 0.94, 1);
    const z = radius + 0.35;
    stamp.position.set(0.55, 3 - easeOutCubic(drop) * 3 + easeOutCubic(lift) * 1.6, z + 0.25);
    stamp.rotation.x = -Math.PI / 2;
    stamp.visible = p > 0.84 && p < 1;
    mark.position.set(0.55, 0, z + 0.02);
    mark.material.opacity = p >= 0.94 ? 0.92 : 0;
    mark.scale.setScalar(p >= 0.94 ? easeOutBack(Math.min(1, (p - 0.94) / 0.06)) : 0.01);
  };
  return dressDungeon(THREE, { scene, camera, update, dispose: () => { env.dispose(); markTex.dispose(); } }, { y: -2.1, z: -2.4, w: 10, d: 4, h: 4.6, torchY: 2.6 }, low);
}
