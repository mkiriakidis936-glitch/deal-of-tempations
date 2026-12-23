import { textSprite, glowSprite } from '@/components/three/kit';

// 21.0.0 · 🏰 VILLA MAP 3D: τρισδιάστατη κάτοψη από τους χώρους που όρισε η διοργανώτρια (κανένας αυτόματος χώρος).
// data = { plan:{ floors, rooms }, floor: id|'all', focus: roomId, live: { [roomId]: 'active'|'owned'|'' } }
const H = 0.7;
export function buildVilla(THREE, { low }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 200);
  scene.add(new THREE.AmbientLight(0xffffff, 0.6));
  const sun = new THREE.DirectionalLight(0xfff1e0, 1.4); sun.position.set(-5, 10, 7); scene.add(sun);
  const group = new THREE.Group(); scene.add(group);
  const meshes = new Map();
  let key = '';
  function shape(r) {
    const s = new THREE.Shape();
    const x = r.x / 100, y = r.y / 100, w = r.w / 100, h = r.h / 100;
    if (r.shape === 'round') { s.absellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, Math.PI * 2, false, 0); return s; }
    if (r.shape === 'l') { const a = w * 0.55, b = h * 0.5; s.moveTo(x, y); s.lineTo(x + w, y); s.lineTo(x + w, y + b); s.lineTo(x + a, y + b); s.lineTo(x + a, y + h); s.lineTo(x, y + h); s.lineTo(x, y); return s; }
    s.moveTo(x, y); s.lineTo(x + w, y); s.lineTo(x + w, y + h); s.lineTo(x, y + h); s.lineTo(x, y); return s;
  }
  function rebuild(data) {
    const plan = data.plan || { floors: [], rooms: [] };
    const k = JSON.stringify([plan.rooms, plan.floors, data.floor]);
    if (k === key) return;
    key = k; group.clear(); meshes.clear();
    const floors = plan.floors || [];
    (plan.rooms || []).forEach((r) => {
      const fi = Math.max(0, floors.findIndex((f) => f.id === r.floor));
      if (data.floor !== 'all' && r.floor !== data.floor) return;
      const lift = data.floor === 'all' ? fi * (H + 0.5) : 0;
      const geo = new THREE.ExtrudeGeometry(shape(r), { depth: H, bevelEnabled: false, curveSegments: low ? 12 : 32 });
      geo.rotateX(Math.PI / 2);
      const mat = new THREE.MeshStandardMaterial({ color: 0x241f2b, roughness: 0.55, metalness: 0.2, transparent: true, opacity: 0.92, emissive: 0xe8c26b, emissiveIntensity: 0.04 });
      const m = new THREE.Mesh(geo, mat); m.position.y = lift + H; group.add(m);
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0xe8c26b })); edges.position.copy(m.position); group.add(edges);
      const lb = textSprite(THREE, [{ text: r.name, px: 40 }], { scale: 0.7 });
      lb.position.set((r.x + r.w / 2) / 100, lift + H + 0.35, (r.y + r.h / 2) / 100); group.add(lb);
      const gl = glowSprite(THREE, '#FF3B5C', 1.6); gl.position.set(lb.position.x, lift + H + 0.05, lb.position.z); gl.visible = false; group.add(gl);
      meshes.set(r.id, { m, gl, cx: lb.position.x, cz: lb.position.z, y: lift });
    });
  }
  const look = new THREE.Vector3(5, 0, 3.5);
  function update(p, t, data) {
    rebuild(data || {});
    let cx = 5, cz = 3.5, dist = 11, y = 0;
    const box = new THREE.Box3().setFromObject(group);
    if (!box.isEmpty()) { const c = box.getCenter(new THREE.Vector3()); cx = c.x; cz = c.z; dist = Math.max(4, box.getSize(new THREE.Vector3()).length() * 0.9); }
    meshes.forEach((o, id) => {
      const s = data.live?.[id];
      o.gl.visible = !!s; if (s) o.gl.material.opacity = 0.5 + Math.sin(t * 3) * 0.3;
      o.m.material.emissiveIntensity = id === data.focus ? 0.35 : s === 'owned' ? 0.18 : 0.04;
      if (id === data.focus) { cx = o.cx; cz = o.cz; dist = 3.2; y = o.y; }
    });
    camera.position.lerp(new THREE.Vector3(cx, y + dist * 0.75, cz + dist * 0.7), 0.08);
    look.lerp(new THREE.Vector3(cx, y, cz), 0.08);
    camera.lookAt(look);
  }
  camera.position.set(5, 9, 11);
  return { scene, camera, update };
}
