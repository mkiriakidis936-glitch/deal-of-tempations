import { canvasTexture, textSprite } from '@/components/three/kit';
import { lowPolyWarm } from '@/components/three/dungeon'; // 15.9.0
import { SHAPES, REGION_CENTER } from '@/data/modes/worldShapes';

// 13.1.0 · 🌍 Η υδρόγειος της Ταινίας: οι 5 ήπειροι πάνω σε γη που γυρίζει.
// Χρώματα όπως στον 2D χάρτη: ενεργή ροζ-κόκκινη που λάμπει, κατακτημένες πράσινες, οι άλλες γκρι (σκούρες τη νύχτα).
// data = { continents:[{ id, no, short, region, state:'active'|'done'|'idle', winner, icon }], night, zoom (region), route:[regionA, regionB] }

const TEX_W = 2048;
const TEX_H = 1024;
const K = TEX_W / 1000; // τα σχήματα είναι σε 1000×500 (equirectangular)
const COLORS = { active: '#FF3B5C', done: '#45D98A', idle: '#9A9A9A', idleNight: '#4A4A55' };

// Σημείο της σφαίρας για (x, y) του χάρτη 1000×500, ίδιο mapping με το SphereGeometry.
function onSphere(THREE, x, y, r = 1) {
  const phi = (x / 1000) * Math.PI * 2;
  const theta = (y / 500) * Math.PI;
  return new THREE.Vector3(-r * Math.cos(phi) * Math.sin(theta), r * Math.cos(theta), r * Math.sin(phi) * Math.sin(theta));
}

function drawEarth(g, continents, night) {
  const oc = g.createLinearGradient(0, 0, 0, TEX_H);
  oc.addColorStop(0, night ? '#07060a' : '#0f0d13'); oc.addColorStop(0.5, night ? '#0f0d13' : '#1a1620'); oc.addColorStop(1, night ? '#07060a' : '#0f0d13');
  g.fillStyle = oc; g.fillRect(0, 0, TEX_W, TEX_H);
  // πλέγμα μεσημβρινών/παραλλήλων
  g.strokeStyle = 'rgba(232,194,107,.16)'; g.lineWidth = 2;
  for (let i = 1; i < 12; i += 1) { g.beginPath(); g.moveTo((TEX_W / 12) * i, 0); g.lineTo((TEX_W / 12) * i, TEX_H); g.stroke(); }
  for (let j = 1; j < 6; j += 1) { g.beginPath(); g.moveTo(0, (TEX_H / 6) * j); g.lineTo(TEX_W, (TEX_H / 6) * j); g.stroke(); }
  g.save();
  g.scale(K, K);
  continents.forEach((c) => {
    const col = c.state === 'active' ? COLORS.active : c.state === 'done' ? COLORS.done : night ? COLORS.idleNight : COLORS.idle;
    (SHAPES[c.region] || []).forEach((d) => {
      const path = new Path2D(d);
      if (c.state === 'active') { g.shadowColor = 'rgba(255,59,92,.95)'; g.shadowBlur = 18; }
      g.fillStyle = col; g.fill(path);
      g.shadowBlur = 0;
      g.lineJoin = 'round'; g.lineWidth = 2.2; g.strokeStyle = c.state === 'idle' ? '#2A2733' : 'rgba(255,255,255,.55)'; g.stroke(path);
    });
  });
  g.restore();
}

// Φωτεινός χάρτης: μόνο ενεργή/κατακτημένες, για να «λάμπουν» και στη σκιερή πλευρά.
function drawGlow(g, continents) {
  g.fillStyle = '#000'; g.fillRect(0, 0, TEX_W, TEX_H);
  g.save(); g.scale(K, K);
  continents.forEach((c) => {
    if (c.state === 'idle') return;
    (SHAPES[c.region] || []).forEach((d) => { g.fillStyle = c.state === 'active' ? '#FF3B5C' : '#1f8a52'; g.fill(new Path2D(d)); });
  });
  g.restore();
}

function labelSprite(THREE, c, img) {
  const lines = [{ text: c.no, px: 64, color: c.state === 'active' ? '#FF6B85' : c.state === 'done' ? '#6FF0A8' : '#F7E3A8' }, { text: c.short, px: 34, color: '#fff' }];
  if (c.winner) lines.push({ text: `★ ${c.winner}`, px: 32, color: '#6FF0A8' });
  const s = textSprite(THREE, lines, { border: c.state === 'active' ? '#FF3B5C' : c.state === 'done' ? '#45D98A' : 'rgba(232,194,107,.7)', px: 40, scale: 0.42 });
  if (img) {
    // εικονίδιο ηπείρου ως στρογγυλό νόμισμα πάνω από την ετικέτα
    const coin = canvasTexture(THREE, 160, 160, (g) => {
      g.save(); g.beginPath(); g.arc(80, 80, 74, 0, Math.PI * 2); g.closePath(); g.clip();
      g.drawImage(img, 0, 0, 160, 160); g.restore();
      g.lineWidth = 8; g.strokeStyle = '#E8C26B'; g.beginPath(); g.arc(80, 80, 74, 0, Math.PI * 2); g.stroke();
    });
    const cs = new THREE.Sprite(new THREE.SpriteMaterial({ map: coin, transparent: true, depthTest: false, depthWrite: false }));
    cs.renderOrder = 11;
    s.add(cs);
    // το παιδί ενός sprite κληρονομεί την κλίμακά του: διορθώνουμε ώστε το νόμισμα να είναι στρογγυλό (0.24 μονάδες)
    cs.scale.set(0.16 / s.scale.x, 0.16 / s.scale.y, 1);
    cs.position.y = 0.5 + 0.09 / s.scale.y;
  }
  return s;
}

const atmoVert = 'varying vec3 vN; varying vec3 vP; void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0); vP = mv.xyz; gl_Position = projectionMatrix * mv; }';
const atmoFrag = 'uniform vec3 c; uniform float k; varying vec3 vN; varying vec3 vP; void main(){ float f = pow(clamp(1.0 - abs(dot(normalize(-vP), vN)), 0.0, 1.0), 2.6); gl_FragColor = vec4(c * f * k, f * k); }';

export function buildGlobe(THREE, { low }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 2, 0.1, 100);
  camera.position.set(0, 0.15, 5.6);
  scene.add(new THREE.AmbientLight(0xffffff, 0.55));
  const sun = new THREE.DirectionalLight(0xfff1e0, 1.6); sun.position.set(-3, 2, 4); scene.add(sun);
  const back = new THREE.DirectionalLight(0xc2305e, 0.9); back.position.set(4, -1, -3); scene.add(back);

  // αστέρια
  const starGeo = new THREE.BufferGeometry();
  const N = low ? 350 : 900;
  const sp = new Float32Array(N * 3);
  for (let i = 0; i < N; i += 1) {
    const v = new THREE.Vector3(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1).normalize().multiplyScalar(30 + Math.random() * 20);
    sp.set([v.x, v.y, v.z], i * 3);
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xfff1c7, size: 0.12, transparent: true, opacity: 0.8, depthWrite: false })));

  const tilt = new THREE.Group();
  scene.add(tilt);
  const spin = new THREE.Group();
  tilt.add(spin);

  const earthCanvas = document.createElement('canvas'); earthCanvas.width = TEX_W; earthCanvas.height = TEX_H;
  const glowCanvas = document.createElement('canvas'); glowCanvas.width = TEX_W; glowCanvas.height = TEX_H;
  const earthTex = new THREE.CanvasTexture(earthCanvas); earthTex.colorSpace = THREE.SRGBColorSpace; earthTex.anisotropy = 4;
  const glowTex = new THREE.CanvasTexture(glowCanvas); glowTex.colorSpace = THREE.SRGBColorSpace;
  const earthMat = new THREE.MeshStandardMaterial({ map: earthTex, emissiveMap: glowTex, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.75, metalness: 0.05 });
  const earth = new THREE.Mesh(new THREE.SphereGeometry(1, low ? 64 : 96, low ? 32 : 64), earthMat);
  spin.add(earth);

  const atmo = new THREE.Mesh(new THREE.SphereGeometry(1.12, 64, 32), new THREE.ShaderMaterial({
    vertexShader: atmoVert, fragmentShader: atmoFrag, uniforms: { c: { value: new THREE.Color('#ff4fc8') }, k: { value: 0.95 } },
    side: THREE.BackSide, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false,
  }));
  scene.add(atmo);
  // χρυσός δακτύλιος «τροχιάς»
  const orbit = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.006, 6, 200), new THREE.MeshBasicMaterial({ color: 0xe8c26b, transparent: true, opacity: 0.55 }));
  orbit.rotation.x = Math.PI / 2 - 0.35;
  scene.add(orbit);

  const labels = new THREE.Group();
  spin.add(labels);
  const routeGroup = new THREE.Group();
  spin.add(routeGroup);
  const runner = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
  let routeCurve = null;
  // 31.4.0 · πιόνια παικτριών (σφαιρίδιο με αρχικό) πάνω στην υδρόγειο
  const pawnGroup = new THREE.Group();
  spin.add(pawnGroup);
  let pawnSig = '';
  let routeT0 = 0;
  const pawnSprite = (p) => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 64;
    const x = c.getContext('2d');
    x.fillStyle = p.color || '#E8C26B'; x.beginPath(); x.arc(32, 32, 28, 0, Math.PI * 2); x.fill();
    x.lineWidth = 5; x.strokeStyle = '#fff'; x.stroke();
    x.fillStyle = '#07060a'; x.font = 'bold 30px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(String(p.name || '?').trim().charAt(0).toUpperCase(), 32, 34);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false }));
    sp.scale.set(0.085, 0.085, 1);
    return sp;
  };

  const images = {};
  const loadIcon = (src, done) => {
    if (!src) return;
    if (images[src]) { if (images[src].complete && images[src].naturalWidth) done(images[src]); return; }
    const img = new Image();
    img.onload = () => done(img);
    img.src = src;
    images[src] = img;
  };

  let sig = '';
  let rk = '';
  let lastT = 0;
  let targetY = null;
  let targetX = 0;
  const setLabels = (list) => {
    labels.children.forEach((s) => { s.material.map?.dispose(); s.material.dispose(); });
    labels.clear();
    list.forEach((c) => {
      const [x, y] = REGION_CENTER[c.region] || [500, 250];
      const make = (img) => {
        const old = labels.children.find((o) => o.userData.id === c.id);
        if (old) { old.material.map?.dispose(); old.material.dispose(); labels.remove(old); }
        const s = labelSprite(THREE, c, img);
        s.userData.id = c.id;
        s.userData.normal = onSphere(THREE, x, y).normalize();
        s.position.copy(onSphere(THREE, x, y, 1.13));
        labels.add(s);
      };
      make(null);
      loadIcon(c.icon, (img) => make(img));
    });
  };

  const tmp = new THREE.Vector3();
  const update = (p, t, data = {}) => {
    const list = data.continents || [];
    const s = JSON.stringify([list, data.night]);
    if (s !== sig) {
      sig = s;
      drawEarth(earthCanvas.getContext('2d'), list, !!data.night);
      drawGlow(glowCanvas.getContext('2d'), list);
      earthTex.needsUpdate = true; glowTex.needsUpdate = true;
      setLabels(list);
    }
    // διαδρομή ανάμεσα σε δύο ηπείρους
    const r = (data.route || []).join('>');
    if (r !== rk) {
      rk = r;
      routeGroup.children.forEach((o) => { o.geometry?.dispose?.(); if (o !== runner) o.material?.dispose?.(); });
      routeGroup.clear(); routeCurve = null;
      const [a, b] = (data.route || []).map((id) => REGION_CENTER[id]);
      if (a && b) {
        const va = onSphere(THREE, ...a).normalize(); const vb = onSphere(THREE, ...b).normalize();
        const pts = [];
        for (let i = 0; i <= 48; i += 1) {
          const k = i / 48;
          const v = new THREE.Vector3().copy(va).lerp(vb, k).normalize();
          pts.push(v.multiplyScalar(1.01 + Math.sin(Math.PI * k) * 0.28));
        }
        routeCurve = new THREE.CatmullRomCurve3(pts);
        routeGroup.add(new THREE.Mesh(new THREE.TubeGeometry(routeCurve, 64, 0.008, 6), new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.9 })));
        routeGroup.add(runner);
      }
      routeT0 = t;
    }
    // 31.4.0 · πιόνια: στη διαδρομή κινούνται μία-μία από την προηγούμενη ήπειρο στην ενεργή· χωρίς διαδρομή κάθονται γύρω από την ενεργή
    const ps = JSON.stringify(data.pawns || []);
    if (ps !== pawnSig) {
      pawnSig = ps;
      pawnGroup.children.forEach((o) => { o.material.map?.dispose(); o.material.dispose(); });
      pawnGroup.clear();
      (data.pawns || []).forEach((p) => pawnGroup.add(pawnSprite(p)));
    }
    const home = REGION_CENTER[data.home];
    pawnGroup.children.forEach((sp, i) => {
      const n = pawnGroup.children.length;
      const ang = (i / Math.max(1, n)) * Math.PI * 2;
      if (routeCurve) {
        const k = Math.max(0, Math.min(1, (t - routeT0) * 0.35 - i * 0.08));
        sp.position.copy(routeCurve.getPoint(k)).multiplyScalar(1.03);
        if (k >= 1 && home) sp.position.copy(onSphere(THREE, home[0] + Math.cos(ang) * 28, home[1] + Math.sin(ang) * 18, 1.06));
      } else if (home) sp.position.copy(onSphere(THREE, home[0] + Math.cos(ang) * 28, home[1] + Math.sin(ang) * 18, 1.06));
      sp.visible = !!(routeCurve || home);
    });
    if (routeCurve) runner.position.copy(routeCurve.getPoint((t * 0.45) % 1));

    // πού κοιτάει η υδρόγειος: η ζουμαρισμένη/ενεργή ήπειρος έρχεται μπροστά, αλλιώς γυρίζει αργά
    const dt = Math.min(0.1, Math.max(0, t - lastT)); lastT = t;
    const focusRegion = data.zoom || list.find((c) => c.state === 'active')?.region;
    const fc = focusRegion && REGION_CENTER[focusRegion];
    if (fc) {
      const phi = (fc[0] / 1000) * Math.PI * 2;
      const lat = (Math.PI / 2) - (fc[1] / 500) * Math.PI;
      targetY = Math.PI / 2 - phi;
      targetX = lat * 0.55;
    } else {
      targetY = null; targetX = 0.2;
    }
    if (targetY == null) spin.rotation.y += dt * 0.12;
    else {
      let d = targetY - spin.rotation.y;
      d = Math.atan2(Math.sin(d), Math.cos(d)); // ο συντομότερος δρόμος
      spin.rotation.y += d * Math.min(1, dt * 1.6);
    }
    tilt.rotation.x += (targetX - tilt.rotation.x) * Math.min(1, dt * 1.6);
    const camZ = data.zoom ? 4.9 : 5.6;
    camera.position.z += (camZ - camera.position.z) * Math.min(1, dt * 1.2);
    camera.lookAt(0, 0, 0);

    // ετικέτες: σβήνουν όταν περνούν στην πίσω πλευρά
    labels.children.forEach((sp2) => {
      tmp.copy(sp2.userData.normal).applyQuaternion(spin.getWorldQuaternion(new THREE.Quaternion()));
      const facing = tmp.dot(new THREE.Vector3().copy(camera.position).normalize());
      const o = Math.max(0, Math.min(1, (facing - 0.15) / 0.25));
      sp2.material.opacity = o;
      sp2.children.forEach((ch) => { ch.material.opacity = o; });
      sp2.visible = o > 0.01;
    });
    earthMat.emissiveIntensity = 0.45 + Math.sin(t * 2.2) * 0.12;
    orbit.rotation.z = t * 0.05;
  };
  lowPolyWarm(THREE, scene);
  return { scene, camera, update };
}

