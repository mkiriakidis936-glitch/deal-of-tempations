import { glowSprite, sparkles } from '@/components/three/kit';

// 13.2.0 · Ζωντανά 3D φόντα (διάφανα, πίσω από το περιεχόμενο της TV). Μόνο εμφάνιση.
//  - buildLasers: Pajama Lockdown — βιολετί/ματζέντα λέιζερ που σαρώνουν τον χώρο, σκόνη στον αέρα
//  - buildPool:   Villa Takeover — τιρκουάζ πισίνα infinity με κυματισμούς, φανάρια που τρεμοπαίζουν, αστέρια

export function buildLasers(THREE, { low }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 100);
  camera.position.set(0, 0, 10);
  const beams = [];
  const N = low ? 6 : 10;
  for (let i = 0; i < N; i += 1) {
    const color = i % 3 === 0 ? 0xff2fb3 : 0x8b5cff;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 30, 6, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false }));
    const halo = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 30, 8, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false }));
    const g = new THREE.Group(); g.add(m, halo);
    const fromLeft = i % 2 === 0;
    g.position.set(fromLeft ? -8.5 : 8.5, 4.2 - (i % 4) * 0.5, -2 - (i % 3));
    g.userData = { fromLeft, phase: i * 0.9, speed: 0.25 + (i % 4) * 0.08, mats: [m.material, halo.material] };
    scene.add(g); beams.push(g);
  }
  const emitters = beams.map((b) => { const s = glowSprite(THREE, b.userData.fromLeft ? '#FF2FB3' : '#8B5CFF', 1.2); s.position.copy(b.position); scene.add(s); return s; });
  const dust = sparkles(THREE, low ? 60 : 160, 14, ['#C9B4FF', '#FF8FD1', '#FFFFFF']);
  dust.material.size = 0.05; dust.material.opacity = 0.5; dust.position.set(0, -6, -1); scene.add(dust);
  const update = (p, t) => {
    beams.forEach((b, i) => {
      const u = b.userData;
      const a = Math.sin(t * u.speed + u.phase) * 0.45 + (u.fromLeft ? 1.0 : -1.0); // σαρώνουν προς τα κάτω, μέσα στην οθόνη
      b.rotation.z = a;
      const on = 0.55 + 0.45 * Math.sin(t * 1.3 + i);
      u.mats[0].opacity = 0.35 + on * 0.45; u.mats[1].opacity = 0.05 + on * 0.1;
      emitters[i].material.opacity = 0.4 + on * 0.5;
    });
    dust.userData.update(t * 0.3);
  };
  return { scene, camera, update };
}

const waterVert = 'varying vec2 vUv; uniform float t; void main(){ vUv = uv; vec3 p = position; p.z += sin(p.x*1.6+t*1.2)*0.06 + cos(p.y*2.1+t*0.9)*0.05; gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.0); }';
const waterFrag = 'varying vec2 vUv; uniform float t; void main(){ vec2 q = vUv*vec2(10.0,6.0); float c = sin(q.x+t*0.8)*sin(q.y*1.3-t*0.6) + sin((q.x+q.y)*0.7+t*1.1); c = smoothstep(0.6,1.9,c); vec3 deep = vec3(0.0,0.32,0.42); vec3 lite = vec3(0.25,0.95,0.95); vec3 col = mix(deep, lite, c*0.55 + vUv.y*0.25); float fade = smoothstep(0.0,0.25,vUv.y)*smoothstep(1.0,0.75,vUv.y); gl_FragColor = vec4(col, 0.85*fade + 0.1); }';

export function buildPool(THREE, { low }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 100);
  camera.position.set(0, 2.2, 8);
  camera.lookAt(0, 0, -2);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(26, 10, low ? 40 : 90, low ? 16 : 36), new THREE.ShaderMaterial({ vertexShader: waterVert, fragmentShader: waterFrag, uniforms: { t: { value: 0 } }, transparent: true, depthWrite: false }));
  water.rotation.x = -Math.PI / 2; water.position.set(0, -1.6, -2); scene.add(water);
  // χείλος πισίνας (χρυσή γραμμή) και φως κάτω από το νερό
  const edge = new THREE.Mesh(new THREE.BoxGeometry(26, 0.06, 0.06), new THREE.MeshBasicMaterial({ color: 0xe8c26b }));
  edge.position.set(0, -1.55, 3); scene.add(edge);
  const glow = glowSprite(THREE, '#2DE2FF', 18); glow.position.set(0, -1.8, -3); glow.material.opacity = 0.25; scene.add(glow);
  // φανάρια
  const lanterns = [];
  for (let i = 0; i < (low ? 5 : 8); i += 1) {
    const s = glowSprite(THREE, '#FFC56B', 1.1);
    s.position.set(-9 + i * (18 / ((low ? 5 : 8) - 1)), -0.6 + (i % 2) * 0.35, -1 - (i % 3) * 1.4);
    s.userData.ph = i * 1.7;
    scene.add(s); lanterns.push(s);
  }
  // αστέρια ψηλά
  const stars = sparkles(THREE, low ? 40 : 100, 16, ['#FFFFFF', '#F7E3A8']);
  stars.material.size = 0.04; stars.material.opacity = 0.6; stars.position.set(0, 2.5, -8); scene.add(stars);
  const update = (p, t) => {
    water.material.uniforms.t.value = t;
    lanterns.forEach((s) => { const f = 0.75 + 0.25 * Math.sin(t * 6 + s.userData.ph) * Math.sin(t * 2.3 + s.userData.ph); s.material.opacity = f; s.scale.setScalar(1 + f * 0.25); });
    stars.rotation.z = t * 0.01;
  };
  return { scene, camera, update };
}

// 14.0.0 · buildBrand: το «σήμα» της εφαρμογής σε 3D — χρυσό δαχτυλίδι θησαυροφυλακίου που γυρίζει αργά, δεύτερο
// ματζέντα δαχτυλίδι, απαλή λάμψη και χρυσή σκόνη. Διάφανο φόντο πίσω από Site, φόρμες, Ταινία, Tablet, Admin, κινητό.
export function buildBrand(THREE, { low }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 100);
  camera.position.set(0, 0, 10);
  const add = (c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.05, 12, low ? 90 : 180), add(0xe8c26b));
  const ringGlow = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.22, 12, low ? 60 : 120), add(0xe8c26b));
  ringGlow.material.opacity = 0.08;
  const inner = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.03, 10, low ? 70 : 140), add(0xff2fb3));
  const group = new THREE.Group();
  group.add(ring, ringGlow, inner);
  // «πείροι» του θησαυροφυλακίου πάνω στο δαχτυλίδι
  const pins = [];
  for (let i = 0; i < (low ? 8 : 16); i += 1) {
    const a = (i / (low ? 8 : 16)) * Math.PI * 2;
    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), add(0xf7e3a8));
    pin.position.set(Math.cos(a) * 3.4, Math.sin(a) * 3.4, 0);
    group.add(pin); pins.push(pin);
  }
  group.position.set(2.2, 0.2, -2);
  scene.add(group);
  const halo = glowSprite(THREE, '#FF2FB3', 16); halo.position.set(2.2, 0, -5); halo.material.opacity = 0.16; scene.add(halo);
  const gold = glowSprite(THREE, '#E8C26B', 9); gold.position.set(-4, 2.5, -4); gold.material.opacity = 0.12; scene.add(gold);
  const dust = sparkles(THREE, low ? 70 : 200, 16, ['#F7E3A8', '#E8C26B', '#FF8FD1', '#FFFFFF']);
  dust.material.size = 0.05; dust.material.opacity = 0.5; dust.position.set(0, -8, -1); scene.add(dust);
  const update = (p, t) => {
    group.rotation.x = 0.95 + Math.sin(t * 0.18) * 0.12;
    group.rotation.y = -0.35 + Math.cos(t * 0.13) * 0.1;
    ring.rotation.z = t * 0.1; ringGlow.rotation.z = t * 0.1;
    inner.rotation.z = -t * 0.16;
    pins.forEach((pin, i) => { pin.material.opacity = 0.45 + 0.45 * Math.max(0, Math.sin(t * 1.4 - i * 0.6)); });
    halo.material.opacity = 0.12 + 0.06 * Math.sin(t * 0.7);
    dust.userData.update(t * 0.22);
  };
  return { scene, camera, update };
}
