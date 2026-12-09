import { studioEnv, chrome, gold, neon, glowSprite, seg, easeOutCubic, easeInOutCubic, sparkles } from '@/components/three/kit';
import { lowPolyWarm } from '@/components/three/dungeon'; // 15.9.0

// 13.1.0 · 🔐 Η πόρτα του θησαυροφυλακίου (Skyline Safehouse): χρωμιωμένη, με το ματζέντα νέον δαχτυλίδι.
// Χρονοδιάγραμμα (p 0→1): 0–0.22 οι πείροι μαζεύονται · 0.12–0.45 το τιμόνι γυρίζει · 0.42–0.9 η πόρτα ανοίγει
// · 0.5–1 χρυσό φως βγαίνει από μέσα. data = { tone } (χρώμα νέον, προαιρετικό)
// 13.2.0 · data.open (0→1) αντί για τον χρόνο (π.χ. από την κύλιση στο Site), data.noWall (χωρίς τοίχο), data.mx/my (κλίση με το ποντίκι)

export function buildVault(THREE, { renderer, low }) {
  const scene = new THREE.Scene();
  const env = studioEnv(THREE, renderer, scene);
  const camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 60);
  camera.position.set(0.6, 0.2, 12);
  camera.lookAt(0, 0, 0);
  scene.add(new THREE.AmbientLight(0xffffff, 0.25));
  const key = new THREE.DirectionalLight(0xffffff, 1.4); key.position.set(4, 5, 7); scene.add(key);
  const magenta = new THREE.PointLight(0x7a1840, 14, 16); magenta.position.set(-3, 2, 3); scene.add(magenta);

  // τοίχος με τρύπα (δακτύλιος) γύρω από την πόρτα
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x1a120c, metalness: 0.2, roughness: 0.8, transparent: true, opacity: 0.72 }); // αφήνει να φαίνεται η φωτογραφία της πράξης
  const wall = new THREE.Mesh(new THREE.RingGeometry(2.62, 14, 96), wallMat);
  wall.position.z = -0.35;
  scene.add(wall);
  // χρωμιωμένη κάσα + νέον δαχτυλίδι
  const frame = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.22, 24, 128), chrome(THREE, { roughness: 0.12 }));
  frame.position.z = -0.2;
  scene.add(frame);
  const ringMat = neon(THREE, 0xe8c26b, 2.2); // 26.0.0 · χρυσό στεφάνι (ήταν ροζ νέον)
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.95, 0.06, 12, 160), ringMat);
  ring.position.z = -0.1;
  scene.add(ring);
  const ringGlow = glowSprite(THREE, '#E8C26B', 8.5);
  ringGlow.position.z = -0.3;
  ringGlow.material.opacity = 0.45;
  scene.add(ringGlow);

  // φως πίσω από την πόρτα (μέσα στο θησαυροφυλάκιο)
  const inside = new THREE.Mesh(new THREE.CircleGeometry(2.45, 64), new THREE.MeshBasicMaterial({ color: 0x1a0b05 }));
  inside.position.z = -0.45;
  scene.add(inside);
  const light = glowSprite(THREE, '#F7E3A8', 7);
  light.position.z = -0.4;
  light.material.opacity = 0;
  scene.add(light);
  // χρυσά τούβλα μέσα
  const bars = new THREE.Group();
  const barGeo = new THREE.BoxGeometry(0.7, 0.26, 0.34);
  const barMat = gold(THREE, { roughness: 0.25 });
  [[-0.8, -1.95], [0, -1.95], [0.8, -1.95], [-0.4, -1.69], [0.4, -1.69], [0, -1.43]].forEach(([x, y]) => {
    const b = new THREE.Mesh(barGeo, barMat); b.position.set(x, y, -0.3); bars.add(b);
  });
  scene.add(bars);

  // η πόρτα: μεντεσές αριστερά
  const hinge = new THREE.Group();
  hinge.position.set(-2.45, 0, 0);
  scene.add(hinge);
  const door = new THREE.Group();
  door.position.set(2.45, 0, 0);
  hinge.add(door);
  const doorBody = new THREE.Mesh(new THREE.CylinderGeometry(2.42, 2.42, 0.55, low ? 64 : 128), chrome(THREE, { roughness: 0.2 }));
  doorBody.rotation.x = Math.PI / 2;
  door.add(doorBody);
  // ομόκεντροι δακτύλιοι στην όψη
  [2.1, 1.65, 1.15].forEach((r, i) => {
    const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.045, 12, 128), chrome(THREE, { roughness: 0.08 + i * 0.05, color: i === 1 ? 0xbfc4cf : 0xe6e8ee }));
    t.position.z = 0.29;
    door.add(t);
  });
  // πείροι γύρω-γύρω
  const bolts = [];
  const boltGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.7, 16);
  const boltMat = chrome(THREE, { roughness: 0.1 });
  for (let k = 0; k < 12; k += 1) {
    const a = (k / 12) * Math.PI * 2;
    const b = new THREE.Mesh(boltGeo, boltMat);
    b.userData.a = a;
    b.rotation.z = -a;
    door.add(b);
    bolts.push(b);
  }
  // τιμόνι με 3 ακτίνες + χρυσό κέντρο
  const wheel = new THREE.Group();
  wheel.position.z = 0.42;
  door.add(wheel);
  const hubMat = gold(THREE, { roughness: 0.15 });
  wheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.08, 16, 64), chrome(THREE, { roughness: 0.08 })));
  for (let k = 0; k < 3; k += 1) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.9, 12), chrome(THREE));
    s.rotation.z = (k / 3) * Math.PI;
    wheel.add(s);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), hubMat);
    const a = (k / 3) * Math.PI * 2;
    knob.position.set(Math.cos(a) * 1.02, Math.sin(a) * 1.02, 0);
    wheel.add(knob);
    const knob2 = knob.clone();
    knob2.position.set(-Math.cos(a) * 1.02, -Math.sin(a) * 1.02, 0);
    wheel.add(knob2);
  }
  const hubM = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.18, 32), hubMat);
  hubM.rotation.x = Math.PI / 2;
  wheel.add(hubM);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), ringMat);
  lamp.position.set(0, 1.85, 0.3);
  door.add(lamp);

  const dust = sparkles(THREE, low ? 60 : 140, 6, ['#F7E3A8', '#E8C26B', '#FFFFFF']);
  dust.position.set(0, -2.5, 0.5);
  dust.visible = false;
  scene.add(dust);

  const update = (p0, t, data = {}) => {
    const p = data.open != null ? Math.max(0, Math.min(1, data.open)) : p0;
    wall.visible = !data.noWall;
    if (data.tone) ringMat.color.set(data.tone), ringMat.emissive.set(data.tone);
    const retract = easeInOutCubic(seg(p, 0, 0.22));
    bolts.forEach((b) => {
      const r = 2.45 - retract * 0.4;
      b.position.set(Math.sin(b.userData.a) * r, Math.cos(b.userData.a) * r, 0);
    });
    wheel.rotation.z = -easeInOutCubic(seg(p, 0.12, 0.45)) * Math.PI * 1.5;
    const open = easeOutCubic(seg(p, 0.42, 0.9));
    hinge.rotation.y = -open * 1.3;
    hinge.position.x = -2.45 - open * 0.9;
    const glow = seg(p, 0.5, 1);
    light.material.opacity = glow * 0.95 + (glow > 0.99 ? Math.sin(t * 2.2) * 0.05 : 0);
    light.scale.setScalar(5 + glow * 3);
    bars.visible = open > 0.2;
    dust.visible = glow > 0.1;
    if (dust.visible) dust.userData.update(t);
    // νέον που «αναπνέει» και τρεμοπαίζει στην αρχή
    const flicker = p < 0.1 ? (Math.sin(t * 60) > 0 ? 1 : 0.3) : 1;
    ringMat.emissiveIntensity = (2.4 + Math.sin(t * 2.4) * 0.5) * flicker;
    ringGlow.material.opacity = 0.35 + Math.sin(t * 2.4) * 0.08;
    // αργό dolly της κάμερας
    camera.position.set(0.6 - p * 0.6 + (data.mx || 0) * 1.2, 0.2 + (data.my || 0) * 0.8, 12 - easeOutCubic(p) * 1.8);
    camera.lookAt(0, 0, 0);
  };
  lowPolyWarm(THREE, scene);
  return { scene, camera, update, dispose: () => env.dispose() };
}
