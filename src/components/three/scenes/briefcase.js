import { studioEnv, gold, glowSprite, canvasTexture, textSprite, seg, easeOutCubic, easeOutBack, sparkles } from '@/components/three/kit';
import { dressDungeon } from '@/components/three/dungeon'; // 15.9.0 · σκηνικό όπως τα δείγματα

// 13.2.0 · 💼 Deal or No Deal: χρυσό βαλιτσάκι που τρέμει, ανοίγει και βγάζει την τιμή του (ίδιοι χρόνοι με το 2D).
// p 0–0.35 τρέμει · 0.35–0.7 το καπάκι ανοίγει · 0.6–1 η τιμή ανεβαίνει. data = { no, label, kind: 'normal'|'big'|'trap' }

const TONE = { normal: '#F5F1E8', big: '#E8C26B', trap: '#FF3B5C' };

export function buildBriefcase(THREE, { renderer, low }) {
  const scene = new THREE.Scene();
  const env = studioEnv(THREE, renderer, scene);
  const camera = new THREE.PerspectiveCamera(30, 1.28, 0.1, 50);
  camera.position.set(0, 1.3, 4.4);
  camera.lookAt(0, 0.75, 0);
  scene.add(new THREE.AmbientLight(0xffffff, 0.35));
  const key = new THREE.DirectionalLight(0xfff1c7, 1.5); key.position.set(2, 4, 4); scene.add(key);
  const pink = new THREE.PointLight(0xff2fb3, 6, 10); pink.position.set(-2.5, 1.5, 2); scene.add(pink);

  const rig = new THREE.Group(); scene.add(rig);
  const shell = new THREE.MeshStandardMaterial({ color: 0x2e2a22, metalness: 0.5, roughness: 0.4 });
  const trim = gold(THREE, { roughness: 0.2 });
  const body = new THREE.Mesh(new THREE.RoundedBoxGeometry(2, 0.8, 0.5, 4, 0.06), shell);
  body.position.y = 0.4; rig.add(body);
  [[0, 0.8, 0.26], [0, 0, 0.26]].forEach(([x, y, z]) => { const s = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.05, 0.03), trim); s.position.set(x, y, z); rig.add(s); });
  // λαβή
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 10, 24, Math.PI), trim); handle.position.set(0, 0.86, 0); rig.add(handle);

  // καπάκι: μεντεσές στο πίσω πάνω άκρο
  const hinge = new THREE.Group(); hinge.position.set(0, 0.8, -0.25); rig.add(hinge);
  const lid = new THREE.Group(); lid.position.set(0, 0, 0.25); hinge.add(lid);
  const lidBody = new THREE.Mesh(new THREE.RoundedBoxGeometry(2, 0.14, 0.5, 3, 0.05), trim); lidBody.position.y = 0.07; lid.add(lidBody);
  const numTex = canvasTexture(THREE, 512, 128, () => {});
  const numMat = new THREE.MeshBasicMaterial({ map: numTex, transparent: true });
  // ο αριθμός σε χρυσή πλακέτα στην μπροστινή πλευρά
  const plateBack = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.42, 0.02), trim); plateBack.position.set(0, 0.42, 0.26); rig.add(plateBack);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.22), numMat); plate.position.set(0, 0.42, 0.272); rig.add(plate);
  const lining = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.45), new THREE.MeshStandardMaterial({ color: 0x3a0f18, roughness: 0.9, side: THREE.DoubleSide })); lining.rotation.x = Math.PI / 2; lining.position.y = -0.002; lid.add(lining);

  const glow = glowSprite(THREE, '#F7E3A8', 3);
  glow.position.set(0, 1.0, 0); glow.material.opacity = 0; scene.add(glow);
  let label = null;
  const sp = sparkles(THREE, low ? 50 : 120, 3);
  sp.position.y = -0.3; sp.visible = false; scene.add(sp);

  let sig = '';
  const update = (p, t, data = {}) => {
    const kind = TONE[data.kind] ? data.kind : 'normal';
    const s = `${data.no}|${data.label}|${kind}`;
    if (s !== sig) {
      sig = s;
      const g = numTex.image.getContext('2d');
      g.clearRect(0, 0, 512, 128);
      g.fillStyle = '#1c1405'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = "900 118px -apple-system, 'SF Pro Display', 'Inter', Arial, sans-serif";
      g.fillText(String(data.no ?? ''), 256, 68);
      numTex.needsUpdate = true;
      if (label) { scene.remove(label); label.material.map.dispose(); label.material.dispose(); }
      label = textSprite(THREE, [{ text: String(data.label || ''), px: 64, color: TONE[kind] }], { border: TONE[kind], bg: 'rgba(11,11,15,.9)', scale: 0.85 });
      scene.add(label);
      glow.material.color.set(TONE[kind]);
    }
    const shake = p < 0.35 ? Math.sin(t * 60) * 0.05 * (1 - p / 0.35) : 0;
    rig.rotation.z = shake;
    rig.rotation.y = Math.sin(t * 0.6) * 0.12;
    const open = easeOutCubic(seg(p, 0.35, 0.7));
    hinge.rotation.x = -open * 1.9;
    glow.material.opacity = open * 0.9;
    const rise = seg(p, 0.6, 1);
    label.position.set(0, 0.7 + easeOutBack(rise) * 0.95, 0.1);
    label.material.opacity = rise;
    sp.visible = rise > 0.2 && kind !== 'trap';
    if (sp.visible) sp.userData.update(t);
  };
  return dressDungeon(THREE, { scene, camera, update, dispose: () => env.dispose() }, { y: 0, z: -1.3, w: 5.2, d: 3, h: 2.4 }, low);
}
