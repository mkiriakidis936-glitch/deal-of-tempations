import { studioEnv, gold, neon, glowSprite, sparkles, seg, easeOutCubic, easeOutBack } from '@/components/three/kit';
import { dressDungeon } from '@/components/three/dungeon'; // 15.9.0 · σκηνικό όπως τα δείγματα

// 13.1.0 · 🎁 Το Μεγάλο Δώρο → 👑 Στέμμα.
// p 0–0.22 το κουτί τρέμει · 0.22–0.5 το καπάκι πετάγεται · 0.3–0.6 ακτίνες φωτός · 0.45–0.85 το στέμμα ανεβαίνει
// · μετά: το στέμμα γυρίζει αργά πάνω από το ανοιχτό κουτί, με σπίθες. data = { tone } (χρώμα κορδέλας)

export function makeCrown(THREE) {
  const crown = new THREE.Group();
  const g = gold(THREE, { roughness: 0.14 });
  // στεφάνη (lathe) με χείλος
  const pts = [[0.62, 0], [0.66, 0.04], [0.66, 0.3], [0.62, 0.34], [0.6, 0.34], [0.6, 0.02]].map(([x, y]) => new THREE.Vector2(x, y));
  crown.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 64), g));
  const gems = [0xc2305e, 0xf7e3a8, 0x1fa66b, 0xc2305e, 0xe8c26b]; // 15.13+ · ροζ, σαμπανί, σμαράγδι, χρυσό
  for (let k = 0; k < 5; k += 1) {
    const a = (k / 5) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.52, 4), g);
    spike.position.set(Math.sin(a) * 0.6, 0.58, Math.cos(a) * 0.6);
    spike.rotation.y = a;
    crown.add(spike);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), g);
    ball.position.set(Math.sin(a) * 0.6, 0.86, Math.cos(a) * 0.6);
    crown.add(ball);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.085), new THREE.MeshPhysicalMaterial({ color: gems[k], metalness: 0, roughness: 0.05, transmission: 0, emissive: gems[k], emissiveIntensity: 0.45, clearcoat: 1 }));
    gem.position.set(Math.sin(a + Math.PI / 5) * 0.665, 0.17, Math.cos(a + Math.PI / 5) * 0.665);
    crown.add(gem);
  }
  return crown;
}

export function buildGift(THREE, { renderer, low }) {
  const scene = new THREE.Scene();
  const env = studioEnv(THREE, renderer, scene);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
  camera.position.set(0, 2.5, 10);
  camera.lookAt(0, 1.55, 0);
  scene.add(new THREE.AmbientLight(0xffffff, 0.3));
  const key = new THREE.SpotLight(0xfff1c7, 60, 20, 0.5, 0.6); key.position.set(0, 7, 3); key.target.position.set(0, 0.5, 0); scene.add(key, key.target);
  const pink = new THREE.PointLight(0xc2305e, 10, 12); pink.position.set(-3, 1.5, 2); scene.add(pink);
  const cyan = new THREE.PointLight(0xffc27a, 6, 12); cyan.position.set(3, 1, 2); scene.add(cyan);

  // βάθρο
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.75, 0.35, 64), new THREE.MeshStandardMaterial({ color: 0x16101e, metalness: 0.5, roughness: 0.5, envMapIntensity: 0.4 }));
  ped.position.y = -0.18;
  scene.add(ped);
  const pedRing = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.035, 10, 96), neon(THREE, 0xe8c26b, 1.8));
  pedRing.rotation.x = Math.PI / 2;
  scene.add(pedRing);

  // κουτί: μαύρο ματ + χρυσή κορδέλα
  const box = new THREE.Group();
  scene.add(box);
  const black = new THREE.MeshStandardMaterial({ color: 0x111014, metalness: 0.3, roughness: 0.45 });
  const ribbonMat = gold(THREE, { roughness: 0.25 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.2, 1.5), black);
  body.position.y = 0.6;
  box.add(body);
  [[0.24, 1.22, 1.52], [1.52, 1.22, 0.24]].forEach(([x, y, z]) => { const r = new THREE.Mesh(new THREE.BoxGeometry(x, y, z), ribbonMat); r.position.y = 0.6; box.add(r); });
  const lid = new THREE.Group();
  lid.position.y = 1.2;
  box.add(lid);
  const lidBody = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.28, 1.64), black);
  lidBody.position.y = 0.14;
  lid.add(lidBody);
  [[0.25, 0.3, 1.66], [1.66, 0.3, 0.25]].forEach(([x, y, z]) => { const r = new THREE.Mesh(new THREE.BoxGeometry(x, y, z), ribbonMat); r.position.y = 0.14; lid.add(r); });
  // φιόγκος
  const bowGeo = new THREE.TorusGeometry(0.26, 0.07, 12, 32);
  [-1, 1].forEach((s) => { const b = new THREE.Mesh(bowGeo, ribbonMat); b.position.set(s * 0.24, 0.42, 0); b.rotation.set(0.35, 0, s * 0.55); b.scale.set(1, 0.75, 1); lid.add(b); });
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), ribbonMat); knot.position.y = 0.38; lid.add(knot);

  // φως από μέσα + ακτίνες
  const inner = glowSprite(THREE, '#F7E3A8', 3.2);
  inner.position.y = 1.4;
  inner.material.opacity = 0;
  scene.add(inner);
  const beams = new THREE.Group();
  beams.position.y = 1.2;
  scene.add(beams);
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xf7e3a8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  for (let k = 0; k < 5; k += 1) {
    const b = new THREE.Mesh(new THREE.ConeGeometry(0.32, 4.2, 24, 1, true), beamMat);
    b.position.y = 2.1;
    b.rotation.z = ((k - 2) / 2) * 0.5;
    b.rotation.y = k * 1.2;
    beams.add(b);
  }

  const crown = makeCrown(THREE);
  crown.scale.setScalar(1.15);
  crown.visible = false;
  scene.add(crown);
  const crownGlow = glowSprite(THREE, '#E8C26B', 3.6);
  crownGlow.material.opacity = 0;
  scene.add(crownGlow);

  const sp = sparkles(THREE, low ? 80 : 220, 6);
  sp.position.y = -0.5;
  sp.visible = false;
  scene.add(sp);

  const update = (p, t, data = {}) => {
    if (data.tone) ribbonMat.color.set(data.tone);
    const shake = p < 0.22 ? Math.sin(t * 50) * 0.06 * (p / 0.22) : 0;
    box.rotation.z = shake;
    box.position.y = p < 0.22 ? Math.abs(Math.sin(t * 25)) * 0.05 * (p / 0.22) : 0;
    const pop = seg(p, 0.22, 0.5);
    lid.position.set(-pop * 1.6, 1.2 + easeOutCubic(pop) * 2.2 - pop * pop * 1.8, pop * 0.6);
    lid.rotation.set(pop * 0.9, 0, pop * 1.6);
    lid.visible = pop < 0.98;
    const light = seg(p, 0.3, 0.6);
    inner.material.opacity = light * 0.75;
    beamMat.opacity = light * (0.09 - seg(p, 0.85, 1) * 0.04) * (1 + Math.sin(t * 3) * 0.15);
    beams.rotation.y = t * 0.25;
    const rise = seg(p, 0.45, 0.85);
    crown.visible = rise > 0;
    crown.position.y = 0.9 + easeOutBack(rise) * 1.75 + (p >= 1 ? Math.sin(t * 1.6) * 0.06 : 0);
    crown.rotation.y = t * 0.8 + (1 - rise) * 3;
    crown.rotation.x = 0.18;
    crownGlow.position.set(0, crown.position.y + 0.4, -0.3);
    crownGlow.material.opacity = rise * 0.8;
    sp.visible = rise > 0.3;
    if (sp.visible) sp.userData.update(t);
    pedRing.material.emissiveIntensity = 1.4 + Math.sin(t * 3) * 0.5;
  };
  return dressDungeon(THREE, { scene, camera, update, dispose: () => env.dispose() }, { y: -0.35, z: -2.6, w: 9, d: 5, h: 4.6 }, low);
}
