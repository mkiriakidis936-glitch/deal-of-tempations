// 13.1.0 · Κοινά υλικά & βοηθητικά για τις 3D σκηνές (χρυσό, χρώμιο, νέον, κείμενο σε υφή).
export const clamp01 = (k) => Math.max(0, Math.min(1, k));
export const seg = (p, a, b) => clamp01((p - a) / (b - a)); // 0→1 μέσα στο [a, b]
export const easeOutCubic = (k) => 1 - Math.pow(1 - k, 3);
export const easeInOutCubic = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
export const easeOutBack = (k) => { const c1 = 1.70158; const c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); };
export const easeOutQuint = (k) => 1 - Math.pow(1 - k, 5);

// Ψευδοτυχαίο σταθερό από αριθμό (ίδια κίνηση σε TV, Tablet και κινητό για την ίδια ζαριά).
export function seeded(n) {
  let x = Math.floor(Math.abs(n || 1)) % 2147483647 || 1;
  return () => { x = (x * 16807) % 2147483647; return (x - 1) / 2147483646; };
}

// Αντανακλάσεις «στούντιο» για μέταλλα (χωρίς εξωτερικά αρχεία).
export function studioEnv(THREE, renderer, scene) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new THREE.RoomEnvironment();
  const tex = pmrem.fromScene(room, 0.04).texture;
  scene.environment = tex;
  room.traverse?.((o) => { o.geometry?.dispose?.(); o.material?.dispose?.(); });
  pmrem.dispose();
  return tex;
}

export const gold = (THREE, extra = {}) => new THREE.MeshStandardMaterial({ color: 0xE8C26B, metalness: 1, roughness: 0.22, ...extra });
export const chrome = (THREE, extra = {}) => new THREE.MeshStandardMaterial({ color: 0xD9DCE3, metalness: 1, roughness: 0.16, ...extra });
export const neon = (THREE, color, intensity = 2.2) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, roughness: 0.4, metalness: 0 });

// roundRect χωρίς το νέο API του canvas (παλιότερες Smart TV δεν το έχουν).
export function roundRectPath(g, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + rr, y);
  g.arcTo(x + w, y, x + w, y + h, rr);
  g.arcTo(x + w, y + h, x, y + h, rr);
  g.arcTo(x, y + h, x, y, rr);
  g.arcTo(x, y, x + w, y, rr);
  g.closePath();
}

export function canvasTexture(THREE, w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export const FONT = "800 {px}px -apple-system, 'SF Pro Display', 'Inter', 'Segoe UI', Roboto, Arial, sans-serif";
export const font = (px, weight = 800) => FONT.replace('800', String(weight)).replace('{px}', String(Math.round(px)));

// Κείμενο που κοιτάει πάντα την κάμερα (ετικέτες χάρτη κ.λπ.).
export function textSprite(THREE, lines, { color = '#fff', bg = 'rgba(11,11,15,.78)', border = '#E8C26B', px = 54, padX = 26, padY = 14, scale = 1 } = {}) {
  const list = (Array.isArray(lines) ? lines : [lines]).filter(Boolean);
  const meas = document.createElement('canvas').getContext('2d');
  // κάθε γραμμή μετριέται με το δικό της μέγεθος γραμμάτων (αλλιώς το κείμενο κόβεται στις άκρες)
  const widthOf = (l) => { meas.font = font((typeof l === 'object' && l.px) || px); return meas.measureText(String(l.text ?? l)).width; };
  const w = Math.ceil(Math.max(...list.map(widthOf)) + padX * 2);
  const lh = Math.max(px, ...list.map((l) => (typeof l === 'object' && l.px) || px)) * 1.15;
  const h = Math.ceil(lh * list.length + padY * 2);
  const tex = canvasTexture(THREE, w, h, (g) => {
    if (bg) {
      g.fillStyle = bg; g.strokeStyle = border; g.lineWidth = 5;
      const r = Math.min(h / 2, 34);
      roundRectPath(g, 3, 3, w - 6, h - 6, r); g.fill(); if (border) g.stroke();
    }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    list.forEach((l, i) => {
      const item = typeof l === 'object' ? l : { text: l };
      g.font = font(item.px || px);
      g.fillStyle = item.color || color;
      g.fillText(String(item.text), w / 2, padY + lh * (i + 0.5));
    });
  });
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false });
  const s = new THREE.Sprite(mat);
  const k = (scale * 0.0032);
  s.scale.set(w * k, h * k, 1);
  s.renderOrder = 10;
  return s;
}

// Μαλακή σκιά στο «πάτωμα» (χωρίς shadow maps → φτηνό για Smart TV).
export function softShadow(THREE, size = 1.6, opacity = 0.55) {
  const tex = canvasTexture(THREE, 128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  return m;
}

// Λάμψη (sprite με ακτινωτό gradient), προσθετική.
export function glowSprite(THREE, color = '#F7E3A8', size = 2) {
  const tex = canvasTexture(THREE, 128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, color); gr.addColorStop(0.35, `${color}88`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.set(size, size, 1);
  return s;
}

// Χρυσά κομφετί/σπίθες (Points) που πέφτουν· update(t) τα κινεί.
export function sparkles(THREE, count = 160, spread = 4, colors = ['#F7E3A8', '#E8C26B', '#C2305E', '#FFFFFF']) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const speed = new Float32Array(count);
  const rnd = seeded(7);
  const c = new THREE.Color();
  for (let i = 0; i < count; i += 1) {
    pos[i * 3] = (rnd() - 0.5) * spread;
    pos[i * 3 + 1] = rnd() * spread;
    pos[i * 3 + 2] = (rnd() - 0.5) * spread * 0.6;
    c.set(colors[i % colors.length]);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    speed[i] = 0.25 + rnd() * 0.6;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.06, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending }));
  const base = pos.slice();
  pts.userData.update = (t) => {
    const a = geo.attributes.position.array;
    for (let i = 0; i < count; i += 1) {
      const y = base[i * 3 + 1] - ((t * speed[i]) % spread);
      a[i * 3 + 1] = y < 0 ? y + spread : y;
      a[i * 3] = base[i * 3] + Math.sin(t * 1.3 + i) * 0.06;
    }
    geo.attributes.position.needsUpdate = true;
  };
  return pts;
}

// 15.13.0 · «Grand Lounge»: μαύρο μάρμαρο με χρυσές/λευκές φλέβες (υφή από κώδικα, χωρίς αρχεία).
export function marbleTexture(THREE, { base = '#0d0b10', vein = 'rgba(232,194,107,.55)', vein2 = 'rgba(255,255,255,.16)', size = 512, seed = 3, repeat = 1 } = {}) {
  const rnd = seeded(seed);
  const t = canvasTexture(THREE, size, size, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    // ήπια «σύννεφα» βάθους
    for (let i = 0; i < 26; i += 1) {
      const x = rnd() * w; const y = rnd() * h; const r = 40 + rnd() * 140;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(255,255,255,${0.025 + rnd() * 0.03})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // φλέβες: τεθλασμένες καμπύλες που διασχίζουν όλη την πλάκα (και τυλίγονται στις άκρες)
    const veinLine = (color, width, n) => {
      for (let k = 0; k < n; k += 1) {
        g.strokeStyle = color; g.lineWidth = width * (0.5 + rnd()); g.beginPath();
        let x = rnd() * w; let y = 0; g.moveTo(x, y);
        while (y < h) { x += (rnd() - 0.5) * 70; y += 18 + rnd() * 30; g.lineTo(x, y); }
        g.stroke();
      }
    };
    veinLine(vein2, 1.2, 9);
    veinLine(vein, 1.6, 4);
  });
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat);
  return t;
}
