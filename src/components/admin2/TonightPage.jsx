import React, { useEffect, useState } from 'react';
import AdminReady from '@/components/admin2/AdminReady'; // 33.3.0 · Έτοιμο για βραδιά;
import { QRCodeSVG } from 'qrcode.react';
import { request } from '@/api/apiClient';
import ReadinessCheck from '@/components/tablet/ReadinessCheck'; // 31.0.0 · έλεγχος πριν τη βραδιά
import { FORMATS } from '@/data/modes/campaignContent';
import { STAGES } from '@/data/modes/kickoffContent';
import { contGameOf } from '@/data/modes/continentGames';
import { v21CardOf } from '@/data/modes/v21Cards';

// 22.0.0 · Νέο Admin → ΑΠΟΨΕ: κωδικός, ποιες μπήκαν, σύνδεσμοι/QR για TV, Tablet & κινητά, έναρξη πρόβας ή παιχνιδιού.

const ORIGIN = typeof window !== 'undefined' ? window.location.origin : '';
const ONLINE_MS = 45_000;
const DIGITAL = { roulette: 'Ρουλέτα Εντολών', hpanel: 'Πάνελ Ληστείας', radar: 'Νυχτερινό Radar' };

function nowPlaying(cg) {
  if (!cg) return 'Δεν έχει ξεκινήσει παιχνίδι σε αυτή την παρτίδα.';
  const f = FORMATS[cg.format];
  const actTitle = f?.acts?.[cg.act || 0]?.title || '';
  const head = `${f?.label || ''} · Πράξη ${(cg.act || 0) + 1}/${f?.acts?.length || '—'}${actTitle ? ` · ${actTitle}` : ''}`;
  if (cg.status === 'finale') return `${head} · 👑 Φινάλε`;
  const live = [];
  if (cg.kick && cg.kick.stage !== 'done') live.push(`🚪 Ξεκίνημα · ${STAGES[cg.kick.stage]?.short || ''}`);
  if (cg.cgame && !cg.cgame.outcome) live.push(`🎮 ${contGameOf(cg.cgame.id)?.no || ''} ${contGameOf(cg.cgame.id)?.title || ''}`);
  if (cg.vcard && !cg.vcard.outcome) live.push(`🃏 ${v21CardOf(cg.vcard.id)?.name || ''}`);
  if (cg.dgame && !cg.dgame.done) live.push(`📱 ${DIGITAL[cg.dgame.kind] || ''}`);
  return [head, cg.status === 'active' ? 'σε εξέλιξη' : 'ανάμεσα σε πράξεις', ...live].join(' · ');
}

function LinkCard({ icon, title, text, url }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="a2-link">
      <div className="a2-link__qr"><QRCodeSVG value={url} size={132} level="M" /></div>
      <div className="a2-link__body">
        <div className="a2-link__t">{icon} {title}</div>
        <div className="a2-link__d">{text}</div>
        <div className="a2-link__url">{url.replace(/^https?:\/\//, '')}</div>
        <div className="a2-link__btns">
          <a className="a2-btn a2-btn--gold" href={url} target="_blank" rel="noreferrer">Άνοιγμα</a>
          <button type="button" className="a2-btn" onClick={() => { navigator.clipboard?.writeText(url).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); }).catch(() => {}); }}>{copied ? 'Αντιγράφηκε ✓' : 'Αντιγραφή'}</button>
        </div>
      </div>
    </div>
  );
}

export default function TonightPage({ sessions = [], activeSession, onSelect, onNavigate }) {
  const code = activeSession?.sessionCode || '';
  const state = activeSession?.state || {};
  const players = Array.isArray(state.players) ? state.players : [];
  const cg = state.mg?.cg || null;
  const [presence, setPresence] = useState({});
  const [tv, setTv] = useState(false);
  const [, tick] = useState(0);

  useEffect(() => {
    if (!code) return undefined;
    let alive = true;
    const load = () => {
      request('GET', `/api/entities/player-presence/${encodeURIComponent(code)}`)
        .then((d) => { if (alive) setPresence(Object.fromEntries((d.players || []).map((p) => [p.playerId, Number(p.lastSeenAt)]))); }).catch(() => {});
      request('GET', `/api/entities/tv-presence/${encodeURIComponent(code)}`)
        .then((d) => { if (alive) setTv(!!d?.online); }).catch(() => {});
      tick((x) => x + 1);
    };
    load();
    const i = setInterval(load, 10_000);
    return () => { alive = false; clearInterval(i); };
  }, [code]);

  const online = (id) => presence[id] && Date.now() - presence[id] <= ONLINE_MS;
  const onlineCount = players.filter((p) => online(p.id)).length;
  const withCode = (path) => `${ORIGIN}${path}?code=${encodeURIComponent(code)}`;

  if (!code) {
    return (
      <div className="a2-page">
        <AdminReady sessions={sessions} onNavigate={onNavigate} />
        <section className="a2-hero">
          <div className="a2-hero__k">Απόψε</div>
          <h2 className="a2-hero__t">Δεν υπάρχει ακόμα παρτίδα</h2>
          <p className="a2-hero__d">Άνοιξε το Tablet και ξεκίνα νέα βραδιά. Ο κωδικός εμφανίζεται εδώ αμέσως.</p>
          <div className="a2-hero__btns">
            <a className="a2-btn a2-btn--gold a2-btn--lg" href="/" target="_blank" rel="noreferrer">📟 Άνοιξε το Tablet</a>
            <button type="button" className="a2-btn a2-btn--lg" onClick={() => onNavigate('rehearsal')}>🧪 Πρόβα</button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="a2-page">
      <section className="a2-hero">
        <div className="a2-hero__row">
          <div>
            <div className="a2-hero__k">Κωδικός βραδιάς</div>
            <div className="a2-code">{code}</div>
            <p className="a2-hero__d">{nowPlaying(cg)}</p>
          </div>
          {sessions.length > 1 && (
            <label className="a2-field">
              <span>Άλλη παρτίδα</span>
              <select value={activeSession?.id || ''} onChange={(e) => onSelect(sessions.find((s) => s.id === e.target.value) || null)}>
                {sessions.map((s) => <option key={s.id} value={s.id}>{s.sessionCode} · {(s.state?.players || []).length} παίκτριες</option>)}
              </select>
            </label>
          )}
        </div>
        <div className="a2-stats">
          <div className="a2-stat"><b>{players.length}</b><span>παίκτριες στην παρτίδα</span></div>
          <div className="a2-stat"><b className={onlineCount ? 'a2-ok' : ''}>{onlineCount}</b><span>με ανοιχτό κινητό τώρα</span></div>
          <div className="a2-stat"><b className={tv ? 'a2-ok' : 'a2-miss'}>{tv ? 'ON' : 'OFF'}</b><span>TV συνδεδεμένη</span></div>
        </div>
        <div className="a2-hero__btns">
          <a className="a2-btn a2-btn--gold a2-btn--lg" href={withCode('/')} target="_blank" rel="noreferrer">▶ Άνοιξε το Tablet & ξεκίνα</a>
          <a className="a2-btn a2-btn--lg" href={withCode('/tv')} target="_blank" rel="noreferrer">📺 Άνοιξε την TV</a>
          <a className="a2-btn a2-btn--lg" href="/host" target="_blank" rel="noreferrer">📱 Κονσόλα στο κινητό</a>
          <button type="button" className="a2-btn a2-btn--lg" onClick={() => onNavigate('rehearsal')}>🧪 Πρόβα</button>
        </div>
      </section>

      <section className="a2-card">
        <h3 className="a2-card__t">Ποιες μπήκαν</h3>
        {players.length === 0 ? <p className="a2-muted">Καμία ακόμα. Δώσε το QR των κινητών.</p> : (
          <div className="a2-people">
            {players.map((p) => (
              <div key={p.id} className="a2-person">
                <span className={`a2-dot ${online(p.id) ? 'is-on' : ''}`} aria-label={online(p.id) ? 'συνδεδεμένη' : 'όχι συνδεδεμένη'} />
                <span className="a2-person__n">{p.name || '—'}</span>
                <span className="a2-person__m">{online(p.id) ? 'στο κινητό' : 'εκτός'}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="a2-links">
        <LinkCard icon="📟" title="Tablet" text="Εδώ διευθύνεις το παιχνίδι." url={withCode('/')} />
        <LinkCard icon="📺" title="TV" text="Η οθόνη για όλες." url={withCode('/tv')} />
        <LinkCard icon="📱" title="Κινητά" text="Κάθε παίκτρια σκανάρει αυτό το QR." url={withCode('/play')} />
      </section>

      {/* 5.0 · Γρήγορα: ό,τι χρειάζεσαι πριν/μετά τη βραδιά, ένα πάτημα */}
      <section className="a2-card">
        <h3 className="a2-card__t">Γρήγορα</h3>
        <div className="a2-hero__btns">
          <button type="button" className="a2-btn" onClick={() => onNavigate('inbox')}>📝 Αιτήσεις</button>
          <button type="button" className="a2-btn" onClick={() => onNavigate('roster')}>👥 Παίκτριες</button>
          <button type="button" className="a2-btn" onClick={() => onNavigate('media')}>🖼️ Φωτογραφίες</button>
          <button type="button" className="a2-btn" onClick={() => onNavigate('modes')}>🃏 Κείμενα &amp; κάρτες</button>
          <button type="button" className="a2-btn" onClick={() => onNavigate('website')}>🌐 Site</button>
          <button type="button" className="a2-btn" onClick={() => onNavigate('djlights')}>💡 Φώτα</button>
          <button type="button" className="a2-btn" onClick={() => onNavigate('guide')}>🧭 Οδηγός</button>
        </div>
      </section>

      <AdminReady sessions={sessions} onNavigate={onNavigate} />
      <section className="a2-hero">
        <div className="a2-hero__k">✅ Έλεγχος πριν τη βραδιά</div>
        <ReadinessCheck state={state} sessionCode={code} />
        <div className="a2-hero__btns"><BackupNow /></div>
      </section>
    </div>
  );
}

// 31.0.0 · 💾 Αντίγραφο ασφαλείας με ένα κουμπί (πριν από κάθε βραδιά)
function BackupNow() {
  const [st, setSt] = useState('');
  const run = async () => {
    setSt('busy');
    try { await request('POST', '/api/backup/now'); setSt('ok'); } catch { setSt('err'); }
  };
  return (
    <button type="button" className="a2-btn a2-btn--gold a2-btn--lg" disabled={st === 'busy'} onClick={run}>
      {st === 'busy' ? '⏳ Αποθήκευση…' : st === 'ok' ? '✅ Το αντίγραφο αποθηκεύτηκε' : st === 'err' ? '⚠️ Απέτυχε — ξαναπάτα' : '💾 Αντίγραφο ασφαλείας τώρα'}
    </button>
  );
}
