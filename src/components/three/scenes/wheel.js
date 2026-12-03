import { canvasTexture, studioEnv, gold, neon, glowSprite, easeOutQuint } from '@/components/three/kit';
import { dressDungeon } from '@/components/three/dungeon'; // 15.9.0 · σκηνικό όπως τα δείγματα
import { makeProp } from '@/components/three/props';
import { propForWheelItem } from '@/data/modes/penaltyProps';

// 13.1.0 · 🎡 3D Τροχός τηλεοπτικού show: χρυσό στεφάνι με λαμπάκια, καρφιά, δείκτης που «χτυπάει» στα καρφιά.
// data = { items:[{id,title}], colors, target (μοίρες, όπως στο 2D), id, color } — η γωνία = target × easeOutQuint(p), ίδια με το 2D.
// (εναλλακτικά data.angle / data.spinning για σταθερή γωνία)

const R = 2;
const SHOW_PROPS = false;
const wrap = (s, max) => (s.length > max ? `${s.slice(0, max - 1)}…` : s);

function faceTexture(THREE, items, colors, centerId, centerColor) {
  return canvasTexture(THREE, 1024, 1024, (g, W) => {
    const c = W / 2; const r = W / 2 - 4;
    const n = Math.max(1, items.length);
    const segA = (Math.PI * 2) / n;
    items.forEach((it, i) => {
      // ίδια φορά με το SVG: τομέας i από τη γωνία i*seg (0 = πάνω), δεξιόστροφα
      const a0 = -Math.PI / 2 + i * segA; const a1 = a0 + segA;
      g.beginPath(); g.moveTo(c, c); g.arc(c, c, r, a0, a1); g.closePath();
      const col = colors[i % colors.length];
      const gr = g.createRadialGradient(c, c, r * 0.15, c, c, r);
      gr.addColorStop(0, col); gr.addColorStop(1, shade(col, -0.35));
      g.fillStyle = gr; g.fill();
      g.strokeStyle = 'rgba(0,0,0,.85)'; g.lineWidth = 5; g.stroke();
      // κείμενο κατά μήκος της ακτίνας
      g.save();
      g.translate(c, c); g.rotate(a0 + segA / 2);
      g.textAlign = 'right'; g.textBaseline = 'middle';
      const label = wrap(String(it.title || ''), n > 10 ? 26 : 32);
      // 15.2.0 · το κείμενο κοντά στο στεφάνι· πιο μέσα κάθεται το 3D σύμβολο της ποινής
      const room = r - 38 - r * 0.27;
      let size = n > 10 ? 40 : n > 7 ? 46 : 54;
      const fnt = (s) => `900 ${s}px -apple-system, 'SF Pro Display', 'Inter', 'Segoe UI', Roboto, Arial, sans-serif`;
      g.font = fnt(size);
      while (size > 18 && g.measureText(label).width > room) { size -= 2; g.font = fnt(size); }
      g.fillStyle = '#fff';
      g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = 8;
      g.fillText(label, r - 38, 0);
      g.restore();
    });
    // κέντρο
    g.beginPath(); g.arc(c, c, 118, 0, Math.PI * 2); g.fillStyle = '#0B0B0F'; g.fill();
    g.lineWidth = 14; g.strokeStyle = centerColor || '#E8C26B'; g.stroke();
    g.fillStyle = centerColor || '#E8C26B';
    g.font = "900 96px -apple-system, 'SF Pro Display', 'Inter', 'Segoe UI', Roboto, Arial, sans-serif";
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(centerId ?? ''), c, c + 4);
  });
}

function shade(hex, k) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return hex;
  const v = parseInt(m[1], 16);
  const f = (x) => Math.max(0, Math.min(255, Math.round(x + (k < 0 ? x * k : (255 - x) * k))));
  return `rgb(${f(v >> 16)},${f((v >> 8) & 255)},${f(v & 255)})`;
}

export function buildWheel(THREE, { renderer, low }) {
  const scene = new THREE.Scene();
  const env = studioEnv(THREE, renderer, scene);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, -0.3, 10.2);
  camera.lookAt(0, 0, 0);
  scene.add(new THREE.AmbientLight(0xffffff, 0.4));
  const key = new THREE.DirectionalLight(0xffffff, 1.2); key.position.set(2, 3, 6); scene.add(key);
  const pink = new THREE.PointLight(0xff2fb3, 6, 12); pink.position.set(-3.5, -2, 3); scene.add(pink);

  const rig = new THREE.Group();
  rig.rotation.x = -0.12; // ελαφριά κλίση προς τα πίσω, σαν πραγματικός τροχός σε βάση
  scene.add(rig);

  // σώμα (κύλινδρος) + όψη (κύκλος με υφή) που γυρίζουν μαζί
  const spin = new THREE.Group();
  rig.add(spin);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.32, 96, 1), new THREE.MeshStandardMaterial({ color: 0x14060a, metalness: 0.4, roughness: 0.5 }));
  body.rotation.x = Math.PI / 2;
  spin.add(body);
  const faceMat = new THREE.MeshBasicMaterial({ toneMapped: false }); // ζωντανά χρώματα, όπως στο 2D
  const face = new THREE.Mesh(new THREE.CircleGeometry(R * 0.985, 128), faceMat);
  face.position.z = 0.165;
  spin.add(face);
  const pegs = new THREE.Group();
  spin.add(pegs);
  const pegGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.22, 12);
  // 15.2.0 · 3D σύμβολα ποινών πάνω στα κομμάτια + φωτισμός του κομματιού που κληρώθηκε
  const icons = new THREE.Group();
  spin.add(icons);
  const wedgeMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  let wedge = null;
  const pegMat = gold(THREE);

  // σταθερό χρυσό στεφάνι με λαμπάκια
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R + 0.06, 0.13, 20, 128), gold(THREE, { roughness: 0.18 }));
  ring.position.z = 0.12;
  rig.add(ring);
  const bulbs = [];
  const bulbGeo = new THREE.SphereGeometry(0.07, 14, 10);
  for (let k = 0; k < 28; k += 1) {
    const a = (k / 28) * Math.PI * 2;
    const m = neon(THREE, k % 2 ? 0xfff1c7 : 0xff6b85, 1.6);
    const b = new THREE.Mesh(bulbGeo, m);
    b.position.set(Math.sin(a) * (R + 0.06), Math.cos(a) * (R + 0.06), 0.25);
    rig.add(b);
    bulbs.push(b);
  }
  // κεντρικός χρυσός θόλος
  // χρυσό δαχτυλίδι γύρω από το κέντρο (το γράμμα του τροχού φαίνεται μέσα)
  const hub = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.06, 16, 64), gold(THREE, { roughness: 0.15 }));
  hub.position.z = 0.2;
  rig.add(hub);

  // δείκτης (χρυσό «δάκρυ») πάνω, που λυγίζει όταν περνούν τα καρφιά
  const pointer = new THREE.Group();
  pointer.position.set(0, R + 0.2, 0.32);
  rig.add(pointer);
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.42); shape.lineTo(0.2, 0.05); shape.quadraticCurveTo(0.2, 0.26, 0, 0.26); shape.quadraticCurveTo(-0.2, 0.26, -0.2, 0.05); shape.lineTo(0, -0.42);
  const ptr = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3 }), gold(THREE, { color: 0xF7E3A8, roughness: 0.12 }));
  ptr.position.z = -0.04;
  pointer.add(ptr);
  const gem = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), neon(THREE, 0xff2fb3, 2.4));
  gem.position.set(0, 0.1, 0.1);
  pointer.add(gem);

  const halo = glowSprite(THREE, '#FF2FB3', 6.4);
  halo.position.z = -0.6;
  halo.material.opacity = 0.35;
  rig.add(halo);

  let sig = '';
  let n = 1;
  const update = (p, t, data = {}) => {
    const items = data.items || [];
    const s = `${items.map((i) => i.title).join('|')}#${data.id}#${data.color}`;
    if (s !== sig) {
      sig = s;
      n = Math.max(1, items.length);
      faceMat.map?.dispose();
      faceMat.map = faceTexture(THREE, items, data.colors || ['#FF2FB3', '#15121a'], data.id, data.color);
      faceMat.needsUpdate = true;
      pegs.clear();
      icons.children.slice().forEach((c) => { icons.remove(c); c.traverse((o) => o.geometry?.dispose?.()); });
      const segA = (Math.PI * 2) / n;
      items.forEach((it, i) => {
        const prop = SHOW_PROPS ? propForWheelItem(it.id, data.id) : null; // 16.1.0 · χωρίς 3D μινιατούρες: καθαρό κείμενο
        if (!prop) return;
        const ac = -Math.PI / 2 + (i + 0.5) * segA; // κέντρο κομματιού (όπως στην υφή, y προς τα κάτω)
        const x = Math.cos(ac) * R * 0.4; const y = -Math.sin(ac) * R * 0.4;
        const holder = new THREE.Group();
        holder.position.set(x, y, 0.3);
        holder.rotation.z = Math.atan2(y, x) - Math.PI / 2; // «πάνω» του συμβόλου = προς το στεφάνι
        const made = makeProp(THREE, prop.kind, { side: prop.side, night: prop.night, tone: prop.tone, low: true });
        made.animate(1, prop.mode === 'off' ? 'off' : 'on', 0);
        made.group.scale.setScalar(n > 10 ? 0.24 : 0.3);
        made.group.rotation.x = 0.55; // ελαφριά κλίση: φαίνεται ο όγκος
        made.group.position.y = -0.12;
        holder.add(made.group);
        holder.userData.index = i;
        icons.add(holder);
      });
      if (wedge) { spin.remove(wedge); wedge.geometry.dispose(); }
      // ίδια φορά με την υφή: τομέας i = γωνίες [a0, a1] (δεξιόστροφα) → στο 3D [−a1, −a0]
      wedge = new THREE.Mesh(new THREE.CircleGeometry(R * 0.97, 24, 0, segA), wedgeMat);
      wedge.position.z = 0.18;
      spin.add(wedge);
      for (let i = 0; i < n; i += 1) {
        const a = (i / n) * Math.PI * 2;
        const pg = new THREE.Mesh(pegGeo, pegMat);
        pg.rotation.x = Math.PI / 2;
        pg.position.set(Math.sin(a) * (R - 0.08), Math.cos(a) * (R - 0.08), 0.26);
        pegs.add(pg);
      }
    }
    const deg = data.angle != null ? Number(data.angle) || 0 : (Number(data.target) || 0) * easeOutQuint(p);
    const spinning = data.spinning != null ? !!data.spinning : p < 1;
    spin.rotation.z = (-deg * Math.PI) / 180;
    // 15.2.0 · όταν σταματήσει: ανάβει το κομμάτι που κληρώθηκε και το σύμβολό του μεγαλώνει/λάμπει
    const sel = !spinning && data.index != null && data.index >= 0 ? Number(data.index) : -1;
    if (wedge) {
      const segA = (Math.PI * 2) / n;
      wedge.rotation.z = sel >= 0 ? -(-Math.PI / 2 + (sel + 1) * segA) : 0;
      wedgeMat.opacity = sel >= 0 ? 0.22 + Math.sin(t * 5) * 0.12 : 0;
    }
    icons.children.forEach((h) => {
      const on = h.userData.index === sel;
      const k = on ? 1.7 + Math.sin(t * 4) * 0.08 : sel >= 0 ? 0.85 : 1;
      h.scale.setScalar(k);
      h.position.z = on ? 0.55 : 0.3;
    });
    // δείκτης: λυγίζει πριν από κάθε καρφί, ανάλογα με την ταχύτητα
    const segDeg = 360 / n;
    const frac = (((deg % segDeg) + segDeg) % segDeg) / segDeg;
    const speed = spinning ? 1 : 0;
    pointer.rotation.z = speed * (frac > 0.82 ? -((frac - 0.82) / 0.18) * 0.45 : -(1 - Math.min(1, frac / 0.12)) * 0.45 * (frac < 0.12 ? 1 : 0));
    bulbs.forEach((b, k) => {
      const on = spinning ? ((Math.floor(t * 10) + k) % 2 === 0) : ((Math.floor(t * 2) + k) % 3 !== 0);
      b.material.emissiveIntensity = on ? 2.4 : 0.35;
    });
    halo.material.opacity = 0.28 + Math.sin(t * 2) * 0.06;
  };
  // 16.1.0 · ο τροχός «αιωρείται» πάνω στο φόντο της TV (χωρίς γκρι κουτί/σκηνικό γύρω του)
  void dressDungeon; void low;
  return { scene, camera, update, dispose: () => env.dispose() };
}
