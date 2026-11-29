// 13.2.0 · 📳 Ανίχνευση κουνήματος κινητού (καθαρή λογική, χωρίς browser — για tests).
// Καθαρή λογική για tests: δύο απότομες κινήσεις μέσα σε 600ms (μεγάλη αλλαγή επιτάχυνσης) = κούνημα.
export function createShakeDetector({ threshold = 16, gapMs = 600, cooldown = 2500 } = {}) {
  let last = null; let firstPeak = 0; let lastFire = -Infinity;
  return (ax, ay, az, now) => {
    if (ax == null || ay == null || az == null) return false;
    if (!last) { last = { ax, ay, az }; return false; }
    const d = Math.abs(ax - last.ax) + Math.abs(ay - last.ay) + Math.abs(az - last.az);
    last = { ax, ay, az };
    if (d < threshold || now - lastFire < cooldown) return false;
    if (firstPeak && now - firstPeak <= gapMs) { firstPeak = 0; lastFire = now; return true; }
    firstPeak = now;
    return false;
  };
}
