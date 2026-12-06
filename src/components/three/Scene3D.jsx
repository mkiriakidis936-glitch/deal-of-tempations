import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { can3D, subscribe3D, isLowPower, markSlow, createFpsWatch, progressAt, setRemote3D } from '@/lib/three3d';

// 13.1.0 · Κοινή «σκηνή» 3D.
// - Το three.js φορτώνει μόνο όταν χρειαστεί (ξεχωριστό κομμάτι κώδικα), άρα δεν βαραίνει το πρώτο άνοιγμα.
// - Μέχρι να ζωγραφιστεί το πρώτο καρέ, και σε κάθε πρόβλημα, φαίνεται η 2D εικόνα (fallback).
// - Η κίνηση βγαίνει από το «at» της κατάστασης (όπως και στα 2D): αν η TV ανοίξει στη μέση, συνεχίζει από το σωστό σημείο.
//
// build(THREE, { width, height, low }) → { scene, camera, update(p, t, data, size), resize?(w, h), dispose? }
//   p: πρόοδος 0→1 της κίνησης (1 αν δεν υπάρχει at/ms) · t: δευτερόλεπτα από το άνοιγμα · data: οι τελευταίες τιμές του prop «data»

let threePromise = null;
export const loadThree = () => (threePromise ||= Promise.all([
  import('three'),
  import('three/addons/environments/RoomEnvironment.js'),
  import('three/addons/geometries/RoundedBoxGeometry.js'),
]).then(([T, env, rb]) => ({ ...T, RoomEnvironment: env.RoomEnvironment, RoundedBoxGeometry: rb.RoundedBoxGeometry })));

// Ρύθμιση από το Tablet («3D εφέ»): <Remote3D value={state.fx3d} /> σε κάθε οθόνη που δείχνει 3D.
// Επίσης «ζεσταίνει» το three.js λίγο μετά το άνοιγμα της οθόνης, ώστε το πρώτο ζάρι/τροχός να είναι 3D από την αρχή.
export function Remote3D({ value }) {
  useEffect(() => { setRemote3D(value); }, [value]);
  useEffect(() => {
    if (!can3D()) return undefined;
    const t = setTimeout(() => { loadThree().catch(() => {}); }, 2500);
    return () => clearTimeout(t);
  }, []);
  return null;
}

export function use3D() {
  return useSyncExternalStore(subscribe3D, can3D, () => false);
}

function disposeScene(scene) {
  scene?.traverse?.((o) => {
    o.geometry?.dispose?.();
    const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    mats.forEach((m) => {
      Object.values(m).forEach((v) => { if (v && v.isTexture) v.dispose(); });
      m.dispose?.();
    });
  });
}

// sized: το style/className δίνει ήδη μέγεθος → όταν φανεί το 3D, η 2D εκδοχή δεν αποδίδεται καθόλου (λιγότερη δουλειά στην TV).
export default function Scene3D({ build, at = 0, ms = 0, data, fallback = null, idle = false, className = '', style, label = '', rebuildKey = '', sized = false, fps = 0 }) {
  const enabled = use3D();
  const hostRef = useRef(null);
  const dataRef = useRef(data);
  const timeRef = useRef({ at, ms });
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  dataRef.current = data;
  timeRef.current = { at, ms };

  useEffect(() => {
    if (!enabled || failed) return undefined;
    const host = hostRef.current;
    if (!host) return undefined;
    let alive = true;
    let raf = 0;
    let renderer = null;
    let built = null;
    let ro = null;
    let lostHandler = null;
    const low = isLowPower();
    const frameGap = Math.max(low ? 1000 / 30 : 0, fps ? 1000 / fps : 0); // ζωντανά φόντα: λιγότερα καρέ
    const watch = createFpsWatch();
    const t0 = performance.now();

    loadThree().then((THREE) => {
      if (!alive) return;
      const w = Math.max(1, host.clientWidth);
      const h = Math.max(1, host.clientHeight);
      renderer = new THREE.WebGLRenderer({ antialias: !low, alpha: true, powerPreference: low ? 'low-power' : 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, low ? 1 : 1.75));
      renderer.setSize(w, h, false);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.1;
      const canvas = renderer.domElement;
      canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none';
      canvas.setAttribute('aria-hidden', 'true');
      host.appendChild(canvas);
      lostHandler = (e) => { e.preventDefault(); try { console.warn('[3D] χάθηκε το WebGL: γύρισε σε 2D'); } catch { /* τίποτα */ } if (alive) setFailed(true); };
      canvas.addEventListener('webglcontextlost', lostHandler, false);

      built = build(THREE, { width: w, height: h, low, renderer });
      const size = { w, h };
      const resize = () => {
        const nw = Math.max(1, host.clientWidth);
        const nh = Math.max(1, host.clientHeight);
        if (nw === size.w && nh === size.h) return;
        size.w = nw; size.h = nh;
        renderer.setSize(nw, nh, false);
        if (built.camera?.isPerspectiveCamera) { built.camera.aspect = nw / nh; built.camera.updateProjectionMatrix(); }
        built.resize?.(nw, nh);
      };
      if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(resize); ro.observe(host); }

      let last = 0;
      let first = true;
      const loop = (now) => {
        if (!alive) return;
        raf = requestAnimationFrame(loop);
        if (document.hidden) return;
        if (frameGap && now - last < frameGap - 2) return;
        last = now;
        const { at: a, ms: m } = timeRef.current;
        const p = progressAt(a, m);
        // 22.7.1 · ένα στραβό καρέ (π.χ. αλλαγή πράξης στη μέση της κίνησης της υδρογείου) δεν πετάει σφάλμα στη σελίδα:
        // παραλείπεται μόνο αυτό το καρέ και η σκηνή συνεχίζει με τα νέα δεδομένα.
        try {
          built.update?.(p, (now - t0) / 1000, dataRef.current, size);
          renderer.render(built.scene, built.camera);
        } catch (e) {
          if (!loop.warned) { loop.warned = true; try { console.warn('[3D] παράλειψη καρέ:', e?.message || e); } catch { /* τίποτα */ } }
          return;
        }
        if (first) { first = false; setReady(true); }
        if (watch(now)) { markSlow(); return; }
        // Τέλος κίνησης και όχι «ζωντανή» σκηνή: σταματάμε να ζωγραφίζουμε (λιγότερη μπαταρία/ζέστη στην TV),
        // αλλά ξαναξεκινάμε αν αλλάξει το at (βλ. το effect παρακάτω).
        if (!idle && p >= 1 && !(m && Date.now() - a < m + 400)) { cancelAnimationFrame(raf); raf = 0; }
      };
      raf = requestAnimationFrame(loop);
      host.__dt3dKick = () => { if (!raf && alive) raf = requestAnimationFrame(loop); };
    }).catch((e) => { try { console.warn('[3D] γύρισε σε 2D:', e?.message || e); } catch { /* τίποτα */ } if (alive) setFailed(true); });

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro?.disconnect();
      if (host) delete host.__dt3dKick;
      try { built?.dispose?.(); } catch { /* τίποτα */ }
      try { disposeScene(built?.scene); } catch { /* τίποτα */ }
      if (renderer) {
        renderer.domElement.removeEventListener('webglcontextlost', lostHandler);
        renderer.dispose();
        try { renderer.forceContextLoss(); } catch { /* τίποτα */ }
        renderer.domElement.remove();
      }
      setReady(false);
    };
  }, [enabled, failed, rebuildKey, fps]);

  // Νέα κίνηση (νέο at) ή νέα δεδομένα: ξαναζωντάνεψε τον βρόχο αν είχε σταματήσει.
  useEffect(() => { hostRef.current?.__dt3dKick?.(); }, [at, ms, data]);

  const show3D = enabled && !failed;
  return (
    <div className={`${/\b(absolute|fixed|sticky)\b/.test(className) ? '' : 'relative '}${className}`} style={style} role={label ? 'img' : undefined} aria-label={label || undefined}>
      {/* Η 2D εικόνα μένει στη ροή (κρυμμένη) ώστε το 3D να έχει ακριβώς το ίδιο μέγεθος και θέση. */}
      {(!show3D || !ready) ? fallback : (!sized && <div aria-hidden="true" style={{ visibility: 'hidden' }}>{fallback}</div>)}
      {show3D && <div ref={hostRef} className="absolute inset-0" style={{ opacity: ready ? 1 : 0, transition: 'opacity .35s' }} />}
    </div>
  );
}
