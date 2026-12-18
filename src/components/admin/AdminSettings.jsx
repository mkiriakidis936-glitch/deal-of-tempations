import React, { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import AdminAppBranding from '@/components/admin/AdminAppBranding'; // 28.0.0
import AdminVipCode from '@/components/admin/AdminVipCode';
import { APP_BUILD, APP_BUILT_AT, APP_VERSION, fetchServerVersion, isSameBuild, installUpdate, autoCheckEnabled, setAutoCheck, lastCheckAt, markChecked } from '@/lib/appVersion';
import changelog from '../../../CHANGELOG.md?raw';

// 27.0.0 · «Τι νέο υπάρχει»: κουμπί που ανοίγει, και κάθε έκδοση είναι ενότητα που ανοίγει/κλείνει (όπως στον Οδηγό).
export function splitChangelog(md) {
  return String(md || '').split(/\n(?=## )/).filter((b) => b.startsWith('## ')).map((b) => {
    const nl = b.indexOf('\n');
    const head = (nl < 0 ? b : b.slice(0, nl)).replace(/^##\s*/, '').trim();
    const [version, ...rest] = head.split(/\s+—\s+/);
    return { version: version.trim(), title: rest.join(' — ').trim(), body: nl < 0 ? '' : b.slice(nl + 1).trim() };
  });
}
const NEWS = splitChangelog(changelog);
const normQ = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function WhatsNew() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const list = q.trim() ? NEWS.filter((n) => normQ(`${n.version} ${n.title} ${n.body}`).includes(normQ(q.trim()))) : NEWS;
  return (
    <div className="a2-card space-y-3">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 text-left">
        <span className="a2-card__t !mb-0">📰 Τι νέο υπάρχει <span className="text-white/50">· {NEWS.length} εκδόσεις</span></span>
        <span className="rounded-full border border-[color:color-mix(in_srgb,var(--pg-e8c26b,#E8C26B)_40%,transparent)] px-3 py-1 text-[13px] font-bold text-[color:var(--pg-f7e3a8,#F7E3A8)]">{open ? 'Κλείσιμο ▲' : 'Άνοιγμα ▼'}</span>
      </button>
      {open && (
        <div className="space-y-2">
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="🔎 Αναζήτηση (π.χ. Ισοβαθμία, Bachelorette, 26.0.0)" className="a2-search w-full" aria-label="Αναζήτηση στις αλλαγές" />
          {!list.length && <p className="text-white/60">Τίποτα δεν ταιριάζει.</p>}
          {list.map((n, i) => (
            <details key={n.version} className="rounded-2xl bg-black/25 p-3" open={!!q.trim()}>
              <summary className="cursor-pointer font-bold text-[color:var(--pg-f7e3a8,#F7E3A8)]">{n.version}{i === 0 && !q.trim() ? ' · τελευταία' : ''}{n.title ? <span className="font-normal text-white/70"> — {n.title}</span> : null}</summary>
              <div className="prose prose-invert prose-sm mt-2 max-w-none text-[14px] leading-relaxed text-white/80 [&_li]:ml-4 [&_li]:list-disc">
                <ReactMarkdown>{n.body}</ReactMarkdown>
              </div>
            </details>
          ))}
        </div>
      )}
    </div>
  );
}

const formatDate = (value) => (value ? new Date(value).toLocaleString('el-GR') : '—');

const STEP_LABEL = { download: 'Λήψη ενημέρωσης…', install: 'Εγκατάσταση…', restart: 'Επανεκκίνηση…' };
const STEP_PROGRESS = { download: 30, install: 70, restart: 100 };

// «Ενημέρωση λογισμικού» όπως στο iPhone: έλεγχος, τι νέο, εγκατάσταση με πρόοδο.
function SoftwareUpdate() {
  const [server, setServer] = useState(null);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);
  const [step, setStep] = useState('');
  const [auto, setAuto] = useState(autoCheckEnabled());
  const [checkedAt, setCheckedAt] = useState(lastCheckAt());
  // 31.6.0 · «Έλεγχος τώρα» δουλεύει ΠΑΝΤΑ, και με κλειστό τον αυτόματο έλεγχο: νέα ερώτηση στον server κάθε φορά,
  // ορατό αποτέλεσμα (ώρα + τι βρήκε). Ο αυτόματος διακόπτης αφορά μόνο τον έλεγχο στο παρασκήνιο και στο άνοιγμα.
  const [result, setResult] = useState('');
  const check = async ({ manual = false } = {}) => {
    setChecking(true); setError(''); if (manual) setResult('');
    const t0 = Date.now();
    try {
      const info = await fetchServerVersion();
      setServer(info); markChecked(); setCheckedAt(Date.now());
      setResult(!isSameBuild(info) ? `Βρέθηκε νέα έκδοση ${info.version}` : `✓ Καμία νέα έκδοση · έχεις την ${APP_VERSION}`);
    } catch (e) { setError(e.message || 'Δεν ήταν δυνατός ο έλεγχος. Έλεγξε τη σύνδεση.'); }
    finally {
      const left = 700 - (Date.now() - t0);
      if (manual && left > 0) await new Promise((r) => setTimeout(r, left));
      setChecking(false);
    }
  };
  useEffect(() => { if (autoCheckEnabled()) check(); }, []);
  const available = server && !isSameBuild(server);
  const install = () => installUpdate(setStep);

  return (
    <section className="overflow-hidden rounded-3xl bg-[color:var(--pg-141117,#141117)] text-[color:var(--pg-f5f1e8,#F5F1E8)]">
      <div className="flex items-center gap-4 p-5">
        <img src="/icons/icon-192.png" onError={(e) => { e.currentTarget.src = '/icons/icon-512.png'; }} alt="" className="h-16 w-16 shrink-0 rounded-[18px] bg-black" />
        <div className="min-w-0 flex-1">
          <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[color:var(--pg-e8c26b,#E8C26B)]">Ενημέρωση λογισμικού</div>
          <div className="text-lg font-bold">DEAL OF TEMPATIONS {available ? server.version : APP_VERSION}</div>
          <div className="text-xs text-white/55">
            {checking ? 'Έλεγχος για ενημερώσεις…' : available ? 'Διαθέσιμη ενημέρωση' : server ? '✓ Η εφαρμογή είναι ενημερωμένη' : error ? 'Ο έλεγχος απέτυχε' : 'Πάτα «Έλεγχος τώρα»'}
          </div>
        </div>
        {checking && <span className="h-6 w-6 shrink-0 animate-spin rounded-full border-2 border-white/20 border-t-[color:var(--pg-e8c26b,#E8C26B)]" aria-hidden="true" />}
      </div>

      {available && (
        <div className="space-y-3 border-t border-white/10 p-5">
          <div className="text-sm font-bold">Τι νέο στην {server.version}</div>
          {server.notes
            ? <div className="prose prose-invert prose-sm max-h-72 max-w-none overflow-y-auto text-sm text-white/80 [&_li]:my-1 [&_ul]:pl-4"><ReactMarkdown>{server.notes}</ReactMarkdown></div>
            : <p className="text-sm text-white/60">Βελτιώσεις και διορθώσεις.</p>}
          {step ? (
            <div className="space-y-2" role="status">
              <div className="h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-[color:var(--pg-e8c26b,#E8C26B)] transition-all duration-500" style={{ width: `${STEP_PROGRESS[step]}%` }} /></div>
              <div className="text-xs text-white/60">{STEP_LABEL[step]}</div>
            </div>
          ) : (
            <button type="button" onClick={install} className="h-12 w-full rounded-full bg-[color:var(--pg-e8c26b,#E8C26B)] text-base font-bold text-black">Εγκατάσταση τώρα</button>
          )}
          <p className="text-[11px] text-white/45">Η ενημέρωση παίρνει λίγα δευτερόλεπτα. Οι παρτίδες σε εξέλιξη συνεχίζουν κανονικά μετά την επανεκκίνηση.</p>
        </div>
      )}

      {error && <div className="border-t border-white/10 px-5 py-3 text-xs text-[#FF8A80]">{error}</div>}

      <div className="divide-y divide-white/10 border-t border-white/10">
        <div className="flex min-h-[52px] items-center justify-between gap-3 px-5">
          <span className="text-sm" id="auto-update-label">Αυτόματος έλεγχος ενημερώσεων</span>
          <button type="button" role="switch" aria-checked={auto} aria-labelledby="auto-update-label" onClick={() => { const on = !auto; setAuto(on); setAutoCheck(on); if (on) check(); }}
            className={`relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors ${auto ? 'bg-[#30D158]' : 'bg-white/20'}`}>
            <span className={`absolute top-[2px] h-[27px] w-[27px] rounded-full bg-white shadow transition-all ${auto ? 'left-[22px]' : 'left-[2px]'}`} />
          </button>
        </div>
        <button type="button" onClick={() => check({ manual: true })} disabled={checking || !!step} className="flex min-h-[52px] w-full items-center justify-between px-5 text-left text-sm disabled:opacity-50">
          <span className="shrink-0 text-[color:var(--pg-e8c26b,#E8C26B)]">Έλεγχος τώρα</span>
          <span className="text-right text-xs text-white/45">{checking ? 'Έλεγχος…' : <>{result && <span className="block text-white/80">{result}</span>}{checkedAt ? formatDate(checkedAt) : ''}</>}</span>
        </button>
        <details className="px-5 py-3 text-sm">
          <summary className="cursor-pointer text-white/70">Στοιχεία έκδοσης</summary>
          <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
            <dt className="text-white/50">Εφαρμογή</dt><dd>{APP_VERSION} · {APP_BUILD}</dd>
            <dt className="text-white/50">Build</dt><dd>{formatDate(APP_BUILT_AT)}</dd>
            <dt className="text-white/50">Server</dt><dd>{server ? `${server.version} · ${server.build}` : '—'}</dd>
            <dt className="text-white/50">Εκκίνηση server</dt><dd>{formatDate(server?.serverStartedAt)}</dd>
          </dl>
        </details>
      </div>
    </section>
  );
}

export default function AdminSettings() {
  return (
    <div className="space-y-3">
      <SoftwareUpdate />
      <AdminVipCode />
      {/* 28.0.0 · εικονίδιο εφαρμογής & εικόνα κοινοποίησης (ήταν στις «Φωτογραφίες»). Έφυγαν: «Σχεδίαση εφαρμογής» (το στυλ είναι ενιαίο από την 26)
          και «Ιστορικό ρυθμίσεων» (το ίδιο, με επαναφορά, υπάρχει στο Σύστημα → Προχωρημένα → Εκδόσεις & αναίρεση). */}
      <AdminAppBranding />
      <WhatsNew />
    </div>
  );
}
