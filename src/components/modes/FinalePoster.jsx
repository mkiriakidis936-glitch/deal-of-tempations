import React from 'react';
import { selfieById } from '@/lib/selfies';
import { colorOf } from '@/components/modes/MovieGameUI';

// 17.0.0 · ΦΙΝΑΛΕ: «Αφίσα ταινίας» της βραδιάς + τελετή βραβείων.
// Η νικήτρια στη μέση (με τη selfie της), οι υπόλοιπες σε σειρά κατάταξης, τα βραβεία ανοίγουν ένα-ένα σαν φάκελοι,
// και στο κάτω μέρος το «billing block» όπως στις αφίσες σινεμά. Κανένα μυστικό στοιχείο — μόνο ό,τι ήταν ήδη δημόσιο.
const POSTER_CSS = `
.fp-env { animation: fp-env .9s cubic-bezier(.2,1.3,.4,1) both; }
@keyframes fp-env { 0% { opacity: 0; transform: translateY(30px) rotateX(70deg); } 100% { opacity: 1; transform: none; } }
.fp-face { border-radius: 999px; background: #1b1620 center/cover no-repeat; display: grid; place-items: center; font-weight: 900; color: #F7E3A8; }
.fp-shine { background: linear-gradient(100deg,#B8892B 0%,#FFF1C4 30%,#E8C26B 50%,#FFF1C4 70%,#B8892B 100%); background-size: 200% 100%;
  -webkit-background-clip: text; background-clip: text; color: transparent; animation: fp-shine 4s linear infinite; }
@keyframes fp-shine { to { background-position: -200% 0; } }
@media (prefers-reduced-motion: reduce) { .fp-env, .fp-shine { animation: none !important; } }
`;

function Face({ p, players, size, ring = 4 }) {
  const photo = selfieById(p.id);
  const c = colorOf(players, p.id);
  return (
    <span className="fp-face" style={{ width: size, height: size, fontSize: `calc(${size} * 0.42)`, boxShadow: `0 0 0 ${ring}px ${c}, 0 18px 50px rgba(0,0,0,.6)`, ...(photo ? { backgroundImage: `url(${photo})` } : {}) }}>
      {photo ? '' : String(p.name || '?').trim().charAt(0).toLocaleUpperCase('el')}
    </span>
  );
}

// 36.0.0 · Όπως η φωτογραφία του φινάλε: νικήτρια με στέμμα & τρόπαιο, βάθρο 2ης/3ης, βραβεία αριστερά,
// «ΑΠΟΚΑΛΥΨΗ ΜΥΣΤΙΚΩΝ ΣΤΟΧΩΝ» δεξιά (goals), και χώρος κάτω για το REPLAY των Paparazzi (replay).
export default function FinalePoster({ rank = [], players = [], badges = {}, format = '', continents = [], u, extra = [], goals = [], replay = false }) {
  const top = rank[0];
  const podium = rank.slice(1, 3);
  const rest = rank.slice(3, 10);
  // ένα βραβείο ανά κατηγορία (σε ισοπαλία: όποια είναι πιο ψηλά στην κατάταξη)
  const order = (pid) => { const i = rank.findIndex((p) => p.id === pid); return i < 0 ? 99 : i; };
  const seen = new Set();
  const awards = Object.entries(badges).flatMap(([pid, list]) => (list || []).filter((b) => b.id !== 'queen').map((b) => ({ ...b, pid })))
    .sort((a, b) => order(a.pid) - order(b.pid))
    .filter((b) => (seen.has(b.id) ? false : (seen.add(b.id), true))).slice(0, 8 - Math.min(2, extra.length)).concat(extra.slice(0, 2)); // 20.0.0 · + «Το look της βραδιάς», «Η αγαπημένη του κοινού»
  const nameOf = (id) => players.find((p) => p.id === id)?.name || '—';
  const d = new Date();
  return (
    <div className="absolute inset-0 overflow-hidden text-white">
      <style>{POSTER_CSS}</style>
      <div aria-hidden="true" className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at 50% 40%, rgba(20,14,8,.15), rgba(5,4,8,.6) 75%)' }} />
      <div className="relative grid h-full" style={{ gridTemplateColumns: '1fr 1.25fr 1fr', gap: u(2), padding: `${u(2.2)} ${u(2.6)} ${replay ? '230px' : u(2.2)}` }}>
        {/* Βραβεία αριστερά (και δεξιά, όταν δεν υπάρχουν μυστικοί στόχοι) */}
        {(goals.length ? [0] : [0, 1]).map((side) => (
          <div key={side} className="flex min-h-0 flex-col justify-center" style={{ gap: u(1), order: side ? 3 : 1 }}>
            {!!goals.length && <div className="text-center font-black uppercase tracking-[0.2em] text-[#E8C26B]" style={{ fontSize: u(1.3) }}>🏅 ΒΡΑΒΕΙΑ</div>}
            {awards.filter((_, i) => goals.length ? i < 5 : i % 2 === side).map((b, i) => (
              <div key={`${b.id}${b.pid}`} className="fp-env flex items-center rounded-2xl" style={{ gap: u(1), padding: `${u(0.8)} ${u(1)}`, background: 'linear-gradient(135deg,rgba(42,33,18,.92),rgba(18,15,22,.9))', boxShadow: 'inset 0 0 0 1px rgba(232,194,107,.45)', '--d': `${1.5 + (i * 2 + side) * 1.6}s` }}>
                <Face p={{ id: b.pid, name: nameOf(b.pid) }} players={players} size={u(4.4)} ring={3} />
                <div className="min-w-0">
                  <div className="truncate font-black uppercase tracking-[0.12em] text-[#E8C26B]" style={{ fontSize: u(1) }}>{b.icon} {b.title}</div>
                  <div className="truncate font-black" style={{ fontSize: u(1.7) }}>{nameOf(b.pid)}</div>
                  <div className="truncate text-white/60" style={{ fontSize: u(0.9) }}>{b.text}</div>
                </div>
              </div>
            ))}
          </div>
        ))}
        {!!goals.length && (
          <div className="flex min-h-0 flex-col justify-center" style={{ gap: u(0.8), order: 3 }}>
            <div className="text-center font-black uppercase tracking-[0.2em] text-[#E8C26B]" style={{ fontSize: u(1.3) }}>🕵️ ΑΠΟΚΑΛΥΨΗ ΜΥΣΤΙΚΩΝ ΣΤΟΧΩΝ</div>
            {goals.slice(0, 6).map((g, i) => (
              <div key={g.pid} className="fp-env flex items-center rounded-2xl" style={{ gap: u(0.9), padding: `${u(0.6)} ${u(0.9)}`, background: g.ok ? 'linear-gradient(135deg,rgba(20,60,32,.92),rgba(14,22,18,.9))' : 'linear-gradient(135deg,rgba(60,18,24,.9),rgba(18,14,20,.9))', boxShadow: `inset 0 0 0 1px ${g.ok ? 'rgba(48,209,88,.55)' : 'rgba(255,59,92,.45)'}`, '--d': `${1 + i * 0.35}s` }}>
                <Face p={{ id: g.pid, name: nameOf(g.pid) }} players={players} size={u(3.6)} ring={3} />
                <div className="min-w-0">
                  <div className="truncate font-black" style={{ fontSize: u(1.4) }}>{nameOf(g.pid)} {g.ok ? '✅' : '❌'}</div>
                  <div className="text-white/75" style={{ fontSize: u(0.95), lineHeight: 1.25 }}>{g.text}</div>
                </div>
              </div>
            ))}
          </div>
        )}
        {/* Η αφίσα */}
        <div className="flex flex-col items-center justify-between text-center" style={{ order: 2 }}>
          <div className="font-semibold uppercase tracking-[0.5em] text-white/70" style={{ fontSize: u(0.95) }}>DEAL OF TEMPATIONS παρουσιάζει</div>
          {top && (
            <div className="flex flex-col items-center" style={{ gap: u(0.8) }}>
              <div style={{ fontSize: u(3.4), marginBottom: u(-1.6), zIndex: 2 }} aria-hidden="true">👑</div>
              <div className="relative">
                <Face p={top} players={players} size={u(replay ? 13 : 17)} ring={6} />
                <span className="absolute" style={{ right: u(-3), bottom: u(-0.5), fontSize: u(5), filter: 'drop-shadow(0 6px 14px rgba(0,0,0,.7))' }} aria-hidden="true">🏆</span>
              </div>
              <div className="font-semibold uppercase tracking-[0.35em] text-[#E8C26B]" style={{ fontSize: u(1.1), marginTop: u(0.6) }}>Η Βασίλισσα της νύχτας</div>
              <div className="fp-shine font-black uppercase leading-none" style={{ fontSize: u(6.4), fontFamily: 'var(--show-font, serif)' }}>{top.name}</div>
              <div className="text-white/75" style={{ fontSize: u(1.3) }}>{top.score} πόντοι{top.conquests ? ` · ${top.conquests} ${top.conquests === 1 ? 'ήπειρος' : 'ήπειροι'}` : ''}</div>
            </div>
          )}
          {/* βάθρο: 2η & 3η θέση */}
          {!!podium.length && (
            <div className="flex items-end justify-center" style={{ gap: u(3) }}>
              {podium.map((p, i) => (
                <div key={p.id} className="fp-env flex flex-col items-center" style={{ gap: u(0.3), '--d': `${0.4 + i * 0.3}s` }}>
                  <Face p={p} players={players} size={u(i ? 6 : 7)} ring={4} />
                  <div className="font-black" style={{ fontSize: u(1.3) }}>{p.name}</div>
                  <div className="rounded-t-xl px-4 font-black text-black" style={{ fontSize: u(1.1), padding: `${u(0.3)} ${u(1.4)}`, background: i ? 'linear-gradient(180deg,#F2C08A,#B8743B)' : 'linear-gradient(180deg,#F2F2F7,#A7A9B0)' }}>{i + 2}η ΘΕΣΗ · {p.score}</div>
                </div>
              ))}
            </div>
          )}
          <div className="flex flex-wrap justify-center" style={{ gap: u(1.2) }}>
            {rest.map((p, i) => (
              <div key={p.id} className="fp-env flex flex-col items-center" style={{ gap: u(0.35), '--d': `${0.6 + i * 0.25}s` }}>
                <Face p={p} players={players} size={u(rest.length > 4 ? 3.6 : 4.4)} ring={3} />
                <div className="font-bold" style={{ fontSize: u(1) }}>{i + 4}. {p.name}</div>
                <div className="tabular-nums text-[#E8C26B]" style={{ fontSize: u(0.9) }}>{p.score}</div>
              </div>
            ))}
          </div>
          {/* billing block */}
          <div className="w-full border-t border-white/15 uppercase text-white/55" style={{ fontSize: u(0.78), letterSpacing: '0.18em', lineHeight: 1.7, paddingTop: u(0.8) }}>
            <div>Πρωταγωνιστούν <b className="text-white/85">{rank.map((p) => p.name).join(' · ')}</b></div>
            <div>{format && <>{format} · </>}{continents.length ? `${continents.join(' · ')} · ` : ''}{d.toLocaleDateString('el-GR', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
            <div className="font-black text-[#E8C26B]" style={{ letterSpacing: '0.4em' }}>Απόψε · μόνο εδώ</div>
          </div>
        </div>
      </div>
    </div>
  );
}
