// 15.13.0 · Ρεαλιστικά ανθρώπινα μέλη για τα 3D αντικείμενα ποινών (παπούτσι, κάλτσα, σχοινί):
// γάμπα με ανατομικό προφίλ (γαστροκνήμιος, αχίλλειος, σφυρά), πέλμα με φτέρνα/καμάρα/μετατάρσιο,
// 5 δάχτυλα με νύχια, μεταξωτό μπατζάκι πιτζάμας με χρυσό ρέλι.
// Ίδιο δέρμα με τη φιγούρα (MeshPhysical με sheen) και userData.smooth → δεν γίνονται «low-poly» από το dressDungeon.

export const SKIN = 0xe6b494;

export function skinMaterials(THREE) {
  const skin = new THREE.MeshPhysicalMaterial({ color: 0xc98f6c, roughness: 0.58, sheen: 0.3, sheenColor: new THREE.Color(0xff9a80), sheenRoughness: 0.6, envMapIntensity: 0.3 });
  const nail = new THREE.MeshPhysicalMaterial({ color: 0xf2c9bd, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.15 });
  // μαύρο μεταξωτό σατέν πιτζάμας με χρυσό ρέλι (όπως οι νέες φωτογραφίες)
  const silk = new THREE.MeshPhysicalMaterial({ color: 0x121019, roughness: 0.32, metalness: 0.05, sheen: 1, sheenColor: new THREE.Color(0x9a8cb8), sheenRoughness: 0.3, clearcoat: 0.3, clearcoatRoughness: 0.4, side: THREE.DoubleSide, envMapIntensity: 0.8 });
  const piping = new THREE.MeshStandardMaterial({ color: 0xe8c26b, metalness: 0.9, roughness: 0.3 });
  [skin, nail, silk, piping].forEach((m) => { m.userData.smooth = true; });
  return { skin, nail, silk, piping };
}

const smooth = (root) => root.traverse((o) => { if (o.material) o.material.userData.smooth = true; });

function kit(THREE, low) {
  const SEG = low ? 14 : 28;
  const sphere = (r, mat, parent, [x, y, z] = [0, 0, 0], [sx, sy, sz] = [1, 1, 1], rot = null) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, Math.max(10, SEG - 6), Math.max(8, SEG - 12)), mat);
    m.position.set(x, y, z); m.scale.set(sx, sy, sz); if (rot) m.rotation.set(...rot); parent.add(m); return m;
  };
  const capsule = (r, len, mat, parent, [x, y, z] = [0, 0, 0], rot = [0, 0, 0], [sx, sy, sz] = [1, 1, 1]) => {
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, low ? 4 : 6, low ? 10 : 16), mat);
    m.position.set(x, y, z); m.rotation.set(...rot); m.scale.set(sx, sy, sz); parent.add(m); return m;
  };
  const lathe = (pts, mat) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), SEG), mat);
  return { sphere, capsule, lathe };
}

// Μεταξωτό μπατζάκι: ανοιχτός σωλήνας που ανεβαίνει ΕΞΩ από το κάδρο (καμία ορατή άκρη), με πτυχές
// και χρυσό ρέλι στο τελείωμα. Ξεκινά στο y0· r: ακτίνα στο τελείωμα.
function sleeve(THREE, { silk, piping }, low, y0, len, r) {
  const g = new THREE.Group();
  const SEG = low ? 16 : 32;
  const pts = [[r * 0.97, y0], [r, y0 + len * 0.05], [r * 1.04, y0 + len * 0.3], [r * 1.1, y0 + len]].map(([a, b2]) => new THREE.Vector2(a, b2));
  const geo = new THREE.LatheGeometry(pts, SEG);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) { // πτυχές
    const x = pos.getX(i); const z = pos.getZ(i); const yy = pos.getY(i);
    const f = 1 + Math.sin(Math.atan2(z, x) * 6 + yy * 7) * 0.04 * Math.min(1, (yy - y0) / 0.15);
    pos.setX(i, x * f); pos.setZ(i, z * f);
  }
  geo.computeVertexNormals();
  g.add(new THREE.Mesh(geo, silk));
  const hem = new THREE.Mesh(new THREE.TorusGeometry(r * 0.98, r * 0.06, 6, SEG), piping); hem.rotation.x = Math.PI / 2; hem.position.y = y0 + r * 0.04; g.add(hem);
  return g;
}

// Γάμπα + πέλμα. Αρχή = άρθρωση αστραγάλου· πέλμα στο y ≈ -0.14, δάχτυλα προς +x, μεγάλο δάχτυλο προς +z.
// legLen: ύψος γάμπας πάνω από τον αστράγαλο. Επιστρέφει { group, foot (στρέφεται στον αστράγαλο), leg }.
export function makeLegFoot(THREE, { low = false, legLen = 0.7, mats = null, pajama = true } = {}) {
  const M = mats || skinMaterials(THREE);
  const { skin, nail } = M;
  const { sphere, capsule, lathe } = kit(THREE, low);
  const group = new THREE.Group();
  // γάμπα (κάθετη): στενός αστράγαλος → αχίλλειος → γαστροκνήμιος → κάτω από το γόνατο, στρογγυλό κλείσιμο
  const k = legLen / 0.7;
  const leg = new THREE.Group(); group.add(leg);
  const prof = [[0, -0.02], [0.07, 0.0], [0.072, 0.08], [0.08, 0.18], [0.098, 0.3], [0.112, 0.42], [0.112, 0.52], [0.103, 0.62], [0.1, 0.68], [0.06, 0.7 + 0.03], [0, 0.7 + 0.04]]
    .map(([r, y]) => [r, y * k]);
  const shin = lathe(prof, skin); shin.scale.z = 0.92; leg.add(shin);
  sphere(0.085, skin, leg, [-0.035, 0.43 * k, 0], [0.85, 1.9 * k, 0.95]); // γαστροκνήμιος (πίσω)
  sphere(0.03, skin, leg, [0.055, 0.32 * k, 0], [0.6, 3.2 * k, 0.8]); // κνήμη (μπροστά, οστό)
  if (pajama) leg.add(sleeve(THREE, M, low, 0.36 * k, 2.4, 0.128)); // μεταξωτό μπατζάκι από τη μέση της γάμπας
  // πέλμα
  const foot = new THREE.Group(); group.add(foot);
  sphere(0.078, skin, foot, [0, 0, 0], [1, 1.05, 0.9]); // αστράγαλος
  [-1, 1].forEach((s) => sphere(0.026, skin, foot, [-0.005, 0.005, 0.068 * s], [1, 1.2, 0.7])); // σφυρά
  capsule(0.03, 0.08, skin, foot, [-0.07, 0.03, 0], [0, 0, 0.35]); // αχίλλειος
  sphere(0.075, skin, foot, [-0.1, -0.075, 0], [1.15, 0.92, 0.95]); // φτέρνα
  // ράχη του ποδιού: από τον αστράγαλο κατεβαίνει προς τα δάχτυλα
  capsule(0.082, 0.26, skin, foot, [0.13, -0.075, 0], [0, 0, Math.PI / 2 + 0.2], [0.72, 1, 1.18]);
  capsule(0.072, 0.3, skin, foot, [0.1, -0.11, -0.01], [0, 0, Math.PI / 2], [0.45, 1, 1.25]); // πέλμα/καμάρα
  sphere(0.088, skin, foot, [0.3, -0.105, 0.005], [0.85, 0.45, 1.3]); // μετατάρσιο (μαξιλαράκι)
  // δάχτυλα: [x, z, r, μήκος]
  const TOES = [[0.395, 0.07, 0.031, 0.045], [0.39, 0.022, 0.022, 0.04], [0.375, -0.017, 0.02, 0.034], [0.355, -0.052, 0.018, 0.028], [0.33, -0.084, 0.017, 0.02]];
  TOES.forEach(([x, z, r, len], i) => {
    const t = capsule(r, len, skin, foot, [x, -0.122 + (i ? 0.002 : 0), z], [0, i ? 0.06 * i : 0, Math.PI / 2 + 0.12], [0.82, 1, 1]);
    t.rotation.order = 'YZX';
    const tip = x + len / 2 + r * 0.5;
    sphere(r * 0.7, nail, foot, [tip - r * 0.25, -0.122 + r * 0.55, z], [0.9, 0.3, 0.9]); // νύχι
  });
  smooth(group);
  return { group, foot, leg };
}
