// 34.1.0 · Tablet: ποια πλησιάζει ή πέτυχε τον Μυστικό Στόχο της.
import { missionProgress } from '@/lib/partyExtras';

export default function GoalAlerts({ cg, players }) {
  const hot = players.map((p) => ({ p, g: missionProgress(cg, p.id, players) })).filter((x) => x.g && ['near', 'done'].includes(x.g.state));
  if (!hot.length) return null;
  return (
    <p role="status" className="rounded-2xl bg-amber-500/20 p-3 text-sm text-white">
      🕵️ {hot.map(({ p, g }) => `${p.name}: ${g.state === 'done' ? 'πέτυχε τον στόχο' : 'πλησιάζει'} (${g.label})`).join(' · ')}
    </p>
  );
}
