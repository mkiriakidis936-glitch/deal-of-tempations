import { studioEnv, gold, chrome, canvasTexture, textSprite, sparkles, seg, easeOutBack, glowSprite } from '@/components/three/kit';
import { dressDungeon } from '@/components/three/dungeon'; // 15.9.0 · σκηνικό όπως τα δείγματα
import { makeCrown } from '@/components/three/scenes/gift';

// 13.2.0 · 🏆 3D βάθρο τελετής: 2η · 1η · 3η, τα σκαλιά ανεβαίνουν, τα ονόματα «σκάνε» από πάνω, στέμμα στην 1η.
// data = { names: [1η, 2η, 3η], lines: [κείμενο κάτω από κάθε όνομα], noCrown }

const SPOTS = [
  { x: 0, h: 1.25, mat: 'gold', no: '1' },
  { x: -1.35, h: 0.85, mat: 'silver', no: '2' },
  { x: 1.35, h: 0.6, mat: 'bronze', no: '3' },
];

export function buildPodium(THREE, { renderer, low }) {
  const scene = new THREE.Scene();
  const env = studioEnv(THREE, renderer, scene);
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 60);
  camera.position.set(0, 2.1, 7.2);
  camera.lookAt(0, 1.05, 0);
  scene.add(new THREE.AmbientLight(0xffffff, 0.35));
  const key = new THREE.SpotLight(0xfff1c7, 70, 25, 0.6, 0.5); key.position.set(0, 7, 4); key.target.position.set(0, 0.6, 0); scene.add(key, key.target);
  const pink = new THREE.PointLight(0xc2305e, 8, 14); pink.position.set(-3.5, 2, 2); scene.add(pink);
  const cyan = new THREE.PointLight(0xffc27a, 6, 14); cyan.position.set(3.5, 2, 2); scene.add(cyan);

  const mats = {
    gold: gold(THREE, { roughness: 0.25 }),
    silver: chrome(THREE, { roughness: 0.25 }),
    bronze: new THREE.MeshStandardMaterial({ color: 0xc87f45, metalness: 1, roughness: 0.3 }),
  };
  const steps = SPOTS.map((s) => {
    const g = new THREE.Group(); g.position.x = s.x; scene.add(g);
    const block = new THREE.Mesh(new THREE.RoundedBoxGeometry(1.2, s.h, 1, 3, 0.05), mats[s.mat]);
    block.position.y = s.h / 2; g.add(block);
    const tex = canvasTexture(THREE, 256, 256, (c) => {
      c.fillStyle = 'rgba(11,11,15,.85)'; c.beginPath(); c.arc(128, 128, 110, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#F7E3A8'; c.font = "900 170px -apple-system, 'SF Pro Display', Arial, sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s.no, 128, 140);
    });
    const badge = new THREE.Mesh(new THREE.CircleGeometry(0.28, 40), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
    badge.position.set(0, s.h / 2, 0.505); g.add(badge);
    return { g, s, label: null };
  });
  const crown = makeCrown(THREE); crown.scale.setScalar(0.42); scene.add(crown);
  const crownGlow = glowSprite(THREE, '#E8C26B', 1.6); scene.add(crownGlow);
  const conf = sparkles(THREE, low ? 90 : 220, 7);
  conf.position.y = -0.5; scene.add(conf);

  let sig = '';
  const update = (p, t, data = {}) => {
    const names = data.names || [];
    const lines = data.lines || [];
    const s = JSON.stringify([names, lines]);
    if (s !== sig) {
      sig = s;
      steps.forEach((st, i) => {
        if (st.label) { scene.remove(st.label); st.label.material.map.dispose(); st.label.material.dispose(); }
        st.label = names[i] ? textSprite(THREE, [{ text: names[i], px: 62, color: i === 0 ? '#F7E3A8' : '#fff' }, ...(lines[i] ? [{ text: lines[i], px: 36, color: '#E8C26B' }] : [])], { scale: 0.8, border: i === 0 ? '#E8C26B' : 'rgba(255,255,255,.35)' }) : null;
        if (st.label) { st.label.position.x = st.s.x; scene.add(st.label); }
        st.g.visible = !!names[i];
      });
    }
    steps.forEach((st, i) => {
      const k = easeOutBack(seg(p, 0.1 + i * 0.12, 0.55 + i * 0.12));
      st.g.scale.set(1, Math.max(0.001, k), 1);
      if (st.label) {
        const pop = seg(p, 0.5 + i * 0.1, 0.8 + i * 0.1);
        st.label.position.y = st.s.h + 0.42 + Math.sin(t * 1.6 + i) * 0.02;
        st.label.material.opacity = pop;
      }
    });
    const cr = seg(p, 0.7, 1);
    crown.visible = cr > 0 && !data.noCrown;
    crown.position.set(0, SPOTS[0].h + 1.05 + Math.sin(t * 1.5) * 0.05, 0);
    crown.rotation.set(0.15, t * 0.9, 0);
    crown.scale.setScalar(0.42 * easeOutBack(cr));
    crownGlow.position.set(0, crown.position.y + 0.15, -0.2);
    crownGlow.material.opacity = data.noCrown ? 0 : cr * 0.7;
    conf.userData.update(t);
  };
  return dressDungeon(THREE, { scene, camera, update, dispose: () => env.dispose() }, { y: 0, z: -2.4, w: 10, d: 5, h: 4.4 }, low);
}
