import { studioEnv, glowSprite, softShadow, seg } from '@/components/three/kit';
import { dressDungeon } from '@/components/three/dungeon'; // 15.9.0 · σκηνικό όπως τα δείγματα
import { makeProp } from '@/components/three/props';

// 15.2.0 · Σκηνή ποινής: ένα 3D αντικείμενο σε περιστρεφόμενη βάση (360°), με animation χρήσης/αφαίρεσης.
// data = { kind, mode: 'on'|'off', side, night, tone: 'red'|'gold' } · p: πρόοδος από το at/ms (το animation σε 0.1–0.8).

export function buildPenaltyProp(THREE, { renderer, low }) {
  const scene = new THREE.Scene();
  const env = studioEnv(THREE, renderer, scene);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 30);
  camera.position.set(0, 1.25, 3.3);
  camera.lookAt(0, 0.45, 0);
  scene.add(new THREE.AmbientLight(0xffffff, 0.45));
  const key = new THREE.DirectionalLight(0xfff1c7, 1.6); key.position.set(2, 4, 3); scene.add(key);
  const rim = new THREE.PointLight(0xff2fb3, 5, 8); rim.position.set(-2, 1.5, -1.5); scene.add(rim);

  const stage = new THREE.Group(); scene.add(stage);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.95, 0.08, low ? 32 : 64), new THREE.MeshStandardMaterial({ color: 0x111016, metalness: 0.7, roughness: 0.3 }));
  base.position.y = -0.04; stage.add(base);
  const edge = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.02, 8, low ? 48 : 96), new THREE.MeshBasicMaterial({ color: 0xE8C26B }));
  edge.rotation.x = Math.PI / 2; stage.add(edge);
  const shadow = softShadow(THREE, 1.4, 0.6); shadow.position.y = 0.005; stage.add(shadow);
  const halo = glowSprite(THREE, '#E8C26B', 2.6); halo.position.set(0, 0.5, -0.4); halo.material.opacity = 0.35; scene.add(halo);

  let current = null; let sig = '';
  const update = (p, t, data = {}) => {
    const s = `${data.kind}|${data.side}|${data.night}|${data.tone}`;
    if (s !== sig) {
      sig = s;
      if (current) { stage.remove(current.group); current.group.traverse((o) => { o.geometry?.dispose?.(); }); }
      current = data.kind ? makeProp(THREE, data.kind, { side: data.side, night: data.night, tone: data.tone, low }) : null;
      if (current) stage.add(current.group);
      const c = data.tone === 'red' ? '#FF3B5C' : '#E8C26B';
      edge.material.color.set(c); halo.material.color.set(c);
    }
    // περιστροφή 360° (συνεχής) — ελαφρώς πιο αργά όσο τρέχει το animation για να φαίνεται καθαρά
    stage.rotation.y = t * 0.55;
    if (current) current.animate(seg(p, 0.1, 0.8), data.mode === 'off' ? 'off' : 'on', t);
    halo.material.opacity = 0.3 + Math.sin(t * 2.2) * 0.08 + (p > 0.75 && p < 1 ? 0.25 : 0);
  };
  return dressDungeon(THREE, { scene, camera, update, dispose: () => env.dispose() }, { y: -0.06, z: -1.1, w: 3.6, d: 2.4, h: 1.8 }, low);
}
