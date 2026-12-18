let offset = 0;
let active = false;
let last = 0;
export const sessionNow = () => Date.now() + offset;
export const olderSnapshot = (current, next) => !!current?.id && current.id === next?.id && Date.parse(current.updated_date) > Date.parse(next.updated_date);
export function clockSample(start, finish, server) {
  const lag = finish-start;
  if (![start,finish,server].every(Number.isFinite) || lag < 0 || lag > 2500 || server <= 0) return null;
  return {lag, offset: Math.round(server - start - lag/2)};
}
export async function syncClock(base, force=false) {
  if (active || (!force && Math.abs(Date.now()-last)<60000)) return;
  active=true;
  try {
    let best;
    for(let i=0;i<3;i++) {
      const start=Date.now();
      const res=await fetch(base+'/api/clock',{cache:'no-store',signal:AbortSignal.timeout(3500)});
      if (!res.ok) break;
      const body=await res.json();
      const sample=clockSample(start,Date.now(),body.now);
      if (sample && (!best || sample.lag < best.lag)) {
        best=sample;
        offset=best.offset;
        last=Date.now();
      }
    }
  } catch { /* διατήρηση τελευταίας μέτρησης εκτός σύνδεσης */ }
  finally { active=false; }
}
