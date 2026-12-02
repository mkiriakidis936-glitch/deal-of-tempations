import { canvasTexture, studioEnv, softShadow, seeded, easeOutCubic, seg, roundRectPath } from '@/components/three/kit';
import { dressDungeon } from '@/components/three/dungeon'; // 15.9.0 · σκηνικό όπως τα δείγματα

// 13.1.0 · 🎲 Χρυσό 3D ζάρι: πετιέται, αναπηδά, κυλά και σταματά ΑΚΡΙΒΩΣ στην όψη «value», με την όψη προς την κάμερα.
// Ίδια διάρκεια με το 2D (ms) και ίδια κίνηση σε όλες τις οθόνες για την ίδια ζαριά (seed = at).

const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
// Σειρά όψεων του BoxGeometry: +x, -x, +y, -y, +z, -z (οι απέναντι όψεις αθροίζουν 7)
const FACE_VALUES = [2, 5, 3, 4, 1, 6];
const NORMALS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const UPS = [[0, 1, 0], [0, 1, 0], [0, 0, -1], [0, 0, 1], [0, 1, 0], [0, 1, 0]];

function faceTexture(THREE, n) {
  return canvasTexture(THREE, 256, 256, (g) => {
    const gr = g.createLinearGradient(0, 0, 256, 256);
    gr.addColorStop(0, '#F6DE9A'); gr.addColorStop(0.5, '#E3B85A'); gr.addColorStop(1, '#B8862E');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(138,100,32,.55)'; g.lineWidth = 6;
    roundRectPath(g, 14, 14, 228, 228, 40); g.stroke();
    PIPS[n].forEach(([x, y]) => {
      const cx = 128 + x * 62; const cy = 128 + y * 62;
      const pg = g.createRadialGradient(cx - 6, cy - 6, 2, cx, cy, 24);
      pg.addColorStop(0, n === 1 ? '#FF4D7A' : '#3a2a10'); pg.addColorStop(1, n === 1 ? '#8E0F2E' : '#0d0904');
      g.fillStyle = pg;
      g.beginPath(); g.arc(cx, cy, n === 1 ? 30 : 22, 0, Math.PI * 2); g.fill();
    });
  });
}

export function buildDice(THREE, { renderer }) {
  const scene = new THREE.Scene();
  const env = studioEnv(THREE, renderer, scene);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(0, 2.1, 3.7);
  camera.lookAt(0, 0.45, 0);
  scene.add(new THREE.AmbientLight(0xffffff, 0.18));
  const key = new THREE.DirectionalLight(0xfff1c7, 1.1); key.position.set(4, 4.5, 0.8); scene.add(key);
  const rim = new THREE.DirectionalLight(0xff2fb3, 1.4); rim.position.set(-3, 2, -2); scene.add(rim);

  const geo = new THREE.RoundedBoxGeometry(1, 1, 1, 4, 0.14);
  const mats = FACE_VALUES.map((v) => new THREE.MeshStandardMaterial({ map: faceTexture(THREE, v), metalness: 0.35, roughness: 0.42, envMapIntensity: 0.35 }));
  const die = new THREE.Mesh(geo, mats);
  scene.add(die);
  const shadow = softShadow(THREE, 1.9, 0.6);
  scene.add(shadow);

  const camDir = new THREE.Vector3().copy(camera.position).sub(new THREE.Vector3(0, 0.5, 0)).normalize();
  const qFinal = new THREE.Quaternion();
  const qSpin = new THREE.Quaternion();
  const axis = new THREE.Vector3();
  let key0 = '';
  let turns = 3; let fromX = -2.2;

  const update = (p, t, data) => {
    const value = Math.min(6, Math.max(1, Number(data?.value) || 1));
    const k = `${value}:${data?.at || 0}`;
    if (k !== key0) {
      key0 = k;
      const rnd = seeded(data?.at || value);
      const i = FACE_VALUES.indexOf(value);
      // Η όψη κοιτάει την κάμερα και είναι «όρθια» (οι κουκκίδες ευθυγραμμισμένες), με μικρή τυχαία κλίση.
      const n = new THREE.Vector3(...NORMALS[i]); const up = new THREE.Vector3(...UPS[i]);
      const mFace = new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(up, n), up, n);
      const camUp = new THREE.Vector3(0, 1, 0).sub(camDir.clone().multiplyScalar(camDir.y)).normalize();
      const mTarget = new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(camUp, camDir), camUp, camDir);
      qFinal.setFromRotationMatrix(mTarget.multiply(mFace.transpose()));
      qFinal.premultiply(new THREE.Quaternion().setFromAxisAngle(camDir, (rnd() - 0.5) * 0.3));
      axis.set(rnd() - 0.5, rnd() * 0.4 + 0.3, rnd() - 0.5).normalize();
      turns = 3 + Math.floor(rnd() * 2);
      fromX = (rnd() > 0.5 ? 1 : -1) * (1.8 + rnd() * 0.6);
    }
    const k1 = easeOutCubic(p);
    qSpin.setFromAxisAngle(axis, (1 - k1) * turns * Math.PI * 2);
    die.quaternion.copy(qSpin).multiply(qFinal);
    // πορεία: από το πλάι προς το κέντρο, 3 αναπηδήματα που σβήνουν
    const travel = easeOutCubic(seg(p, 0, 0.75));
    const hop = Math.abs(Math.sin(p * Math.PI * 3.2)) * Math.pow(1 - p, 1.6) * 1.15;
    die.position.set(fromX * (1 - travel), 0.5 + hop, -0.6 * (1 - travel));
    // όταν προσγειωθεί: μικρό «ανάσασμα» λάμψης
    const settle = seg(p, 0.92, 1);
    die.scale.setScalar(1 + Math.sin(settle * Math.PI) * 0.06);
    shadow.position.set(die.position.x, 0.001, die.position.z);
    shadow.scale.setScalar(1 - Math.min(0.5, hop * 0.25));
    shadow.material.opacity = 0.6 - Math.min(0.35, hop * 0.18);
    // αργή «αναπνοή» μετά το τέλος
    if (p >= 1) die.rotation.y += Math.sin(t * 1.5) * 0.0008;
  };
  return dressDungeon(THREE, { scene, camera, update, dispose: () => env.dispose() }, { y: 0, z: -1.4, w: 4.4, d: 3.2, h: 1.9 }, false);
}

