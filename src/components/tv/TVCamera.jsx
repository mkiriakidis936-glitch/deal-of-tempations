import React, { useEffect, useRef, useState } from 'react';
import { watchCamera } from '@/lib/liveCamera';
import { StudioCanvas } from '@/components/modes/StudioKit';
import { RankBox, SF_CSS } from '@/components/modes/ShowFrames';
import { currentAct, statsOf } from '@/lib/campaignEngine';
import { useTick } from '@/lib/modeKit';
// 5.0 · Tablet → FADE: η αλλαγή κάμερας γίνεται με σβήσιμο/άναμμα αντί για απότομο κόψιμο
const FADE_CSS = '.tvcam-fade{animation:tvcamf .9s ease}@keyframes tvcamf{from{opacity:0}to{opacity:1}}';

// TV: δείχνει τη ζωντανή κάμερα του Tablet (γωνία ή πλήρης οθόνη). Κρύβεται αμέσως σε ΣΤΟΠ.
// 34.0.0 · Εικόνα 12 του PDF: «Πολυκάμερα» — μία μεγάλη κάμερα, έως 3 μικρές LIVE, ΚΑΤΑΤΑΞΗ και μπάρα πράξης.
// Οι κάμερες είναι όσες στέλνουν ήδη εικόνα (Tablet, Παρουσιάστρια)· η κεντρική αλλάζει από το Tablet ή αυτόματα κάθε 12″.
export const CAM_AUTO_MS = 12000;

export function CamFeed({ sessionCode, camId, className = '', style, onStatus }) {
  const video = useRef(null);
  useEffect(() => {
    if (!camId || !sessionCode) return undefined;
    return watchCamera({
      sessionCode,
      camId,
      onStatus: (s) => onStatus?.(s),
      onStream: (stream) => {
        if (!video.current) return;
        video.current.srcObject = stream;
        video.current.play().catch(() => {});
      },
    });
  }, [sessionCode, camId]);
  return <video ref={video} muted playsInline autoPlay className={className} style={style} />;
}

const camLabel = (c, i) => `ΚΑΜΕΡΑ ${i + 1}: ${String(c?.label || 'ΣΑΛΟΝΙ').toLocaleUpperCase('el')}`;

export default function TVCamera({ sessionCode, camera, cameras = [], cg = null, players = [], hidden }) {
  const [status, setStatus] = useState('connecting');
  const active = !!(camera?.live && camera.camId && sessionCode && !hidden);
  const multi = active && camera.layout === 'multi';
  useTick(!!(multi && camera.auto), 1000);
  const now = Date.now();

  if (!active) return null;

  if (multi) {
    const list = cameras.length ? cameras : [{ camId: camera.camId, label: camera.label }];
    const bigIdx = camera.auto ? Math.floor(now / CAM_AUTO_MS) % list.length : Math.max(0, list.findIndex((c) => c.camId === camera.camId));
    const big = list[bigIdx] || list[0];
    const small = list.map((c, i) => ({ c, i })).filter(({ c }) => c.camId !== big.camId).slice(0, 3);
    const act = cg ? currentAct(cg) : null;
    return (
      <div className="fixed inset-0 z-[70] bg-black">
        <StudioCanvas>
          <style>{SF_CSS}</style>
          {/* 34.4.0 · Εικόνα 12: τίτλος πάνω, μεγάλη κάμερα αριστερά, οι μικρές σε στήλη δεξιά, μπάρα Πράξης με Λεία/Token κάτω */}
          <div style={{ position: 'absolute', left: 40, top: 24, width: 1440, height: 64, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 18, borderRadius: 12, background: 'linear-gradient(90deg,#1b2a52,#0d1630)', border: '2px solid #5fa8ff', color: '#fff', font: '900 34px Arial', letterSpacing: 2, whiteSpace: 'nowrap' }}>
            ΣΚΗΝΟΘΕΣΙΑ ΠΟΛΛΑΠΛΩΝ ΚΑΜΕΡΩΝ · MULTI-CAMERA DIRECTOR <span style={{ padding: '2px 14px', borderRadius: 8, background: '#E0262F', font: '900 28px Arial' }}>LIVE</span>
          </div>
          <div style={{ position: 'absolute', left: 40, top: 108, width: 1080, height: 680, borderRadius: 18, overflow: 'hidden', border: '4px solid #E0357F', boxShadow: '0 0 40px rgba(224,53,127,.5)', background: '#000' }}>
            {camera.fade && <style>{FADE_CSS}</style>}<CamFeed key={big.camId} sessionCode={sessionCode} camId={big.camId} onStatus={setStatus} className={`h-full w-full object-cover${camera.fade ? ' tvcam-fade' : ''}`} />
            <span style={{ position: 'absolute', left: 0, top: 0, padding: '6px 18px', background: '#E0357F', color: '#fff', font: '900 26px Arial', borderBottomRightRadius: 14 }}>MULTI-CAMERA {camera.auto ? '· AUTO' : ''}</span>
            <span style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '10px 20px', background: 'linear-gradient(90deg, rgba(40,10,40,.92), rgba(40,10,40,.4))', color: '#fff', font: '900 28px Arial' }}>● {camLabel(big, list.indexOf(big))} - LIVE</span>
            {status !== 'live' && <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', color: '#fff', font: '700 30px Arial', background: 'rgba(0,0,0,.6)' }}>{status === 'retry' ? 'Επανασύνδεση με την κάμερα…' : 'Σύνδεση με την κάμερα…'}</div>}
          </div>
          <div style={{ position: 'absolute', left: 1140, top: 108, width: 340, height: 680, display: 'flex', flexDirection: 'column', gap: 19 }}>
            {small.map(({ c, i }) => (
              <div key={c.camId} style={{ position: 'relative', flex: '0 0 214px', borderRadius: 12, overflow: 'hidden', border: '3px solid rgba(255,255,255,.35)', background: '#000' }}>
                <CamFeed sessionCode={sessionCode} camId={c.camId} className="h-full w-full object-cover" />
                <span style={{ position: 'absolute', left: 6, top: 6, padding: '2px 10px', borderRadius: 6, background: '#FF453A', color: '#fff', font: '900 18px Arial' }}>● LIVE</span>
                <span style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '4px 10px', background: 'rgba(0,0,0,.7)', color: '#fff', font: '800 18px Arial' }}>{camLabel(c, i)}</span>
              </div>
            ))}
          </div>
          <div style={{ position: 'absolute', left: 40, top: 812, width: 1440, height: 110, display: 'flex' }}>
            {act && (
              <div style={{ flex: 1, alignSelf: 'stretch', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 26px', borderRadius: 12, background: 'linear-gradient(90deg,#3a0d1f,#12070d)', borderLeft: '6px solid #E8C26B', color: '#fff' }}>
                <div style={{ font: '900 34px Arial', color: '#F7E3A8' }}>ΠΡΑΞΗ {act.index + 1}: {String(act.info?.name || act.title || '').toLocaleUpperCase('el')} · ΛΕΙΑ: {players.reduce((n, p) => n + (statsOf(cg, p.id).loot || 0), 0)} · TOKEN: {players.reduce((n, p) => n + (statsOf(cg, p.id).tokens || 0), 0)}</div>
                <div style={{ font: '800 20px Arial', letterSpacing: 2, opacity: 0.85 }}>LIVE · 18+ REALITY GAME SHOW</div>
              </div>
            )}
          </div>
          {cg && <RankBox cg={cg} players={players} />}
        </StudioCanvas>
      </div>
    );
  }

  const full = camera.layout === 'full';
  return (
    <div
      className={full ? 'fixed inset-0 z-[70] bg-black' : 'fixed left-[2.2vw] top-[10.5vh] z-[70] overflow-hidden rounded-xl border-[3px] bg-black'}
      style={full ? undefined : { width: '21vw', aspectRatio: '16 / 10', borderColor: '#E0357F', boxShadow: '0 0 24px rgba(224,53,127,.55)' }}
    >
      {camera.fade && <style>{FADE_CSS}</style>}<CamFeed key={camera.camId} sessionCode={sessionCode} camId={camera.camId} onStatus={setStatus} className={`h-full w-full object-cover${camera.fade ? ' tvcam-fade' : ''}`} />
      {/* 34.0.0 · Εικόνα 1 του PDF: ετικέτα MULTI-CAMERA πάνω αριστερά και «ΚΑΜΕΡΑ 1: ΣΑΛΟΝΙ - LIVE» κάτω */}
      {full ? (
        <div className="absolute left-3 top-3 flex items-center gap-2"><span className="ui-tv-live">● ΚΑΜΕΡΑ ΖΩΝΤΑΝΑ</span></div>
      ) : (
        <>
          <span className="absolute left-0 top-0 rounded-br-lg px-[0.8vw] py-[0.3vh] font-black text-white" style={{ background: '#E0357F', fontSize: '1.1vw' }}>MULTI-CAMERA</span>
          <span className="absolute inset-x-0 bottom-0 px-[0.7vw] py-[0.4vh] font-bold text-white" style={{ background: 'linear-gradient(90deg, rgba(40,10,40,.9), rgba(40,10,40,.5))', fontSize: '1.1vw' }}>{camLabel(camera, Math.max(0, cameras.findIndex((c) => c.camId === camera.camId)))} - LIVE</span>
        </>
      )}
      {status !== 'live' && (
        <div className="absolute inset-0 flex items-center justify-center ui-tv-muted">
          {status === 'retry' ? 'Επανασύνδεση με την κάμερα…' : 'Σύνδεση με την κάμερα…'}
        </div>
      )}
    </div>
  );
}
