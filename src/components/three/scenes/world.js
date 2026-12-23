import { textSprite, glowSprite, easeInOutCubic, seg, gold, seeded } from '@/components/three/kit';

// 21.0.0 · 🌍 THE WORLD OF TEMPATIONS: κάθε ήπειρος σε δικό της τρισδιάστατο νησί με είσοδο, κτίρια, παιχνίδια και κατάσταση.
// data = { regions:[{ id, no, name, state, x, y, buildings, games }], view:'world'|'continent'|'location', focus, location,
//          travel:{ from, to } (με at/ms του Scene3D), pawns:[{id,name}], camera:{ tilt, height, spin } }
const COL = { active: 0xff3b5c, done: 0x45d98a, available: 0xe8c26b, locked: 0x3a3742 };
const pos = (r) => [(r.x - 500) / 100, (r.y - 240) / 100];

export function buildWorld(THREE, { low }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 200);
  scene.add(new THREE.AmbientLight(0xffffff, 0.5));
  const sun = new THREE.DirectionalLight(0xfff1e0, 1.5); sun.position.set(-4, 8, 6); scene.add(sun);
  const rim = new THREE.DirectionalLight(0xc2305e, 0.7); rim.position.set(5, 3, -6); scene.add(rim);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(16, 9, 1, 1), new THREE.MeshStandardMaterial({ color: 0x0c0a10, roughness: 0.85, metalness: 0.2 }));
  sea.rotation.x = -Math.PI / 2; scene.add(sea);
  const grid = new THREE.GridHelper(16, 32, 0x8e6b1f, 0x2a2430); grid.position.y = 0.002; grid.material.opacity = 0.35; grid.material.transparent = true; scene.add(grid);
  const islands = new Map();
  let builtKey = '';
  const group = new THREE.Group(); scene.add(group);
  const route = new THREE.Group(); scene.add(route);
  const pawnGroup = new THREE.Group(); scene.add(pawnGroup);

  function rebuild(data) {
    const key = JSON.stringify((data.regions || []).map((r) => [r.id, r.state, r.x, r.y, r.buildings?.length || 0, r.games?.length || 0]));
    if (key === builtKey) return;
    builtKey = key;
    group.clear(); route.clear(); islands.clear();
    (data.regions || []).forEach((r) => {
      const [x, z] = pos(r);
      const g = new THREE.Group(); g.position.set(x, 0, z);
      const col = COL[r.state] || COL.locked;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.1, 0.28, low ? 18 : 40), new THREE.MeshStandardMaterial({ color: 0x1a1620, roughness: 0.6, metalness: 0.3 }));
      base.position.y = 0.14; g.add(base);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.035, 8, low ? 24 : 64), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: r.state === 'active' ? 1.6 : r.state === 'locked' ? 0.1 : 0.6 }));
      rim.rotation.x = Math.PI / 2; rim.position.y = 0.29; g.add(rim);
      // Κεντρικό σημείο εισόδου: χρυσή πύλη.
      const gate = new THREE.Group();
      [-0.16, 0.16].forEach((dx) => { const c = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.06), gold(THREE)); c.position.set(dx, 0.45, 0.78); gate.add(c); });
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.08), gold(THREE)); top.position.set(0, 0.64, 0.78); gate.add(top);
      g.add(gate);
      // Κτίρια: όσα ορίζει ο World Designer, αλλιώς ένα ανά παιχνίδι της ηπείρου (έως 6).
      const rnd = seeded(r.no || 1);
      const blds = r.buildings?.length ? r.buildings : (r.games || []).slice(0, 6).map((gm) => ({ name: gm.title }));
      blds.forEach((b, i) => {
        const a = (i / Math.max(1, blds.length)) * Math.PI * 2 + 0.6;
        const h = 0.25 + rnd() * 0.45;
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.22, h, 0.22), new THREE.MeshStandardMaterial({ color: r.state === 'locked' ? 0x2a2733 : 0x2b2733, emissive: col, emissiveIntensity: r.state === 'locked' ? 0 : 0.12, roughness: 0.5 }));
        m.position.set(Math.cos(a) * 0.55, 0.28 + h / 2, Math.sin(a) * 0.55); g.add(m);
      });
      const label = textSprite(THREE, [{ text: `${r.no}. ${r.name}`, px: 46 }, r.state === 'active' ? { text: '● ΤΩΡΑ', px: 30 } : r.state === 'done' ? { text: '✓ ΟΛΟΚΛΗΡΩΘΗΚΕ', px: 30 } : r.state === 'available' ? { text: 'ΔΙΑΘΕΣΙΜΗ', px: 30 } : null], { scale: 0.9 });
      label.position.set(0, 1.25, 0); g.add(label);
      if (r.state === 'active') { const gl = glowSprite(THREE, '#FF3B5C', 2.6); gl.position.y = 0.4; g.add(gl); g.userData.glow = gl; }
      group.add(g); islands.set(r.id, g);
    });
    // Διαδρομή των πράξεων: χρυσή γραμμή ανάμεσα στις ηπείρους με τη σειρά τους.
    const ordered = (data.regions || []).filter((r) => r.act >= 0).sort((a, b) => a.act - b.act);
    if (ordered.length > 1) {
      const pts = ordered.map((r) => { const [x, z] = pos(r); return new THREE.Vector3(x, 0.32, z); });
      const curve = new THREE.CatmullRomCurve3(pts);
      route.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 120, 0.018, 6, false), new THREE.MeshStandardMaterial({ color: 0xe8c26b, emissive: 0xe8c26b, emissiveIntensity: 0.5 })));
    }
  }

  const look = new THREE.Vector3();
  function target(data, id, view) {
    const r = (data.regions || []).find((x) => x.id === id);
    const [x, z] = r ? pos(r) : [0, 0];
    const tilt = ((data.camera?.tilt ?? 55) * Math.PI) / 180;
    const k = data.camera?.height ?? 1;
    const dist = view === 'world' || !r ? 11 * k : view === 'continent' ? 4.2 * k : 2.1 * k;
    const spin = ((data.camera?.spin || 0) * Math.PI) / 180;
    const cx = view === 'world' || !r ? 0 : x, cz = view === 'world' || !r ? 0 : z;
    return { eye: new THREE.Vector3(cx + Math.sin(spin) * dist * Math.cos(tilt), dist * Math.sin(tilt), cz + Math.cos(spin) * dist * Math.cos(tilt)), at: new THREE.Vector3(cx, 0.3, cz) };
  }
  function update(p, t, data) {
    rebuild(data || {});
    islands.forEach((g, id) => { const gl = g.userData.glow; if (gl) gl.material.opacity = 0.55 + Math.sin(t * 3) * 0.25; g.rotation.y = id === data.focus && data.view === 'location' ? t * 0.15 : 0; });
    let cam;
    const tr = data.travel;
    if (tr && tr.from && tr.to && p < 1) {
      // 21.2.3 · απομάκρυνση → κόσμος → επισήμανση → προσέγγιση → αποκάλυψη
      const A = target(data, tr.from, 'continent'), W = target(data, null, 'world'), B = target(data, tr.to, 'continent');
      const k1 = easeInOutCubic(seg(p, 0, 0.25)), k2 = easeInOutCubic(seg(p, 0.5, 0.85));
      cam = p < 0.5 ? { eye: A.eye.clone().lerp(W.eye, k1), at: A.at.clone().lerp(W.at, k1) } : { eye: W.eye.clone().lerp(B.eye, k2), at: W.at.clone().lerp(B.at, k2) };
      const hi = islands.get(tr.to); if (hi) { const s = 1 + (p > 0.3 && p < 0.6 ? Math.sin(seg(p, 0.3, 0.6) * Math.PI) * 0.18 : 0); hi.scale.setScalar(s); }
    } else {
      islands.forEach((g) => g.scale.setScalar(1));
      cam = target(data, data.focus, data.view || 'world');
    }
    camera.position.lerp(cam.eye, tr && p < 1 ? 1 : 0.08);
    look.lerp(cam.at, tr && p < 1 ? 1 : 0.08);
    camera.lookAt(look);
    // Πιόνια παικτριών γύρω από την ενεργή ήπειρο.
    const act = islands.get(data.active);
    if (pawnGroup.children.length !== (data.pawns || []).length) {
      pawnGroup.clear();
      (data.pawns || []).forEach(() => pawnGroup.add(new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), new THREE.MeshStandardMaterial({ color: 0xf7e3a8, emissive: 0xe8c26b, emissiveIntensity: 0.5 }))));
    }
    pawnGroup.children.forEach((m, i) => { if (!act) return; const a = (i / pawnGroup.children.length) * Math.PI * 2 + t * 0.4; m.position.set(act.position.x + Math.cos(a) * 0.8, 0.42 + Math.abs(Math.sin(t * 2 + i)) * 0.05, act.position.z + Math.sin(a) * 0.8); });
  }
  camera.position.set(0, 9, 7); camera.lookAt(0, 0, 0);
  return { scene, camera, update };
}
