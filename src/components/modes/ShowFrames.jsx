import React from 'react';
import { StudioCanvas, StudioSet, LogoPlate, Face } from '@/components/modes/StudioKit';
import { selfieById } from '@/lib/selfies';
import { ranking, currentAct, ESCAPE_MIN, ESCAPE_TV_MS } from '@/lib/campaignEngine';
import { DiceCube, DICE_MS } from '@/components/modes/MovieBoardTV';

// 34.0.0 · Εικόνες 7–10 του PDF «DEAL OF TEMPATIONS»: η ΚΑΤΑΤΑΞΗ (πλαϊνό κουτί ή σειρά κάτω), η μπάρα
// «ΣΤΟΠ & ΠΑΣΟ ΛΥΝΟΥΝ ΑΜΕΣΩΣ · ΛΕΙΑ · TOKEN» και η οθόνη «ΑΠΟΔΡΑΣΗ ΑΠΟ ΤΗ ΦΥΛΑΚΗ». Στον καμβά 1920×1080.

export const SF_CSS = `
.sf-rank{position:absolute;right:46px;top:150px;width:330px;z-index:6;padding:16px 18px;border-radius:18px;background:rgba(8,6,12,.82);border:2px solid var(--pg-e8c26b,#E8C26B);box-shadow:0 18px 50px rgba(0,0,0,.6);color:#fff}
.sf-rank__h{font:900 26px Arial;letter-spacing:4px;color:var(--pg-f7e3a8,#F7E3A8);text-align:center;margin-bottom:8px}
.sf-rank__r{display:flex;align-items:center;gap:10px;padding:6px 0;border-top:1px solid rgba(255,255,255,.08);font:800 22px Arial}
.sf-rank__r:first-of-type{border-top:0}
.sf-rank__n{width:26px;color:var(--pg-e8c26b,#E8C26B);font-weight:900}
.sf-rank__nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sf-rank__s{color:var(--pg-f7e3a8,#F7E3A8);font-variant-numeric:tabular-nums}
.sf-rank__st{font-size:16px;color:var(--pg-e8c26b,#E8C26B);letter-spacing:1px}.sf-rank__w{color:#FF6B6B;font-size:16px}
.sf-strip{position:absolute;left:60px;right:60px;bottom:86px;z-index:6;display:flex;justify-content:center;gap:14px}
.sf-strip>div{display:flex;align-items:center;gap:10px;padding:8px 16px;border-radius:999px;background:rgba(8,6,12,.85);border:2px solid rgba(232,194,107,.6);color:#fff;font:800 22px Arial}
.sf-strip b{color:var(--pg-f7e3a8,#F7E3A8)}
.sf-foot{position:absolute;left:0;right:0;bottom:0;height:64px;z-index:7;display:flex;align-items:center;justify-content:center;gap:28px;background:linear-gradient(90deg,#3a0d1f,#12070d 50%,#3a0d1f);border-top:3px solid var(--pg-e8c26b,#E8C26B);color:var(--pg-f7e3a8,#F7E3A8);font:900 26px Arial;letter-spacing:3px}
.sf-chair{position:absolute;left:300px;right:300px;top:150px;bottom:170px;z-index:5;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;color:#fff;text-align:center}
.sf-chair__k{font:900 30px Arial;letter-spacing:6px;color:#FF6B85}
.sf-chair__q{max-width:1150px;padding:26px 40px;border-radius:24px;background:rgba(8,6,12,.82);border:2px solid var(--pg-e8c26b,#E8C26B);font:900 46px Arial;line-height:1.18}
.sf-chair__t{font:900 96px Arial;font-variant-numeric:tabular-nums;color:var(--pg-f7e3a8,#F7E3A8);text-shadow:0 0 30px rgba(232,194,107,.6)}
.sf-chair__t.is-hot{color:#FF453A;text-shadow:0 0 30px rgba(255,69,58,.7)}
.sf-chair__rule{display:flex;gap:18px;font:900 26px Arial}
.sf-chair__rule span{padding:10px 20px;border-radius:14px}
.sf-chair__ok{background:rgba(48,209,88,.2);border:2px solid #30D158;color:#9CF0B4}
.sf-chair__no{background:rgba(255,69,58,.2);border:2px solid #FF453A;color:#FF9C94}
.sf-esc{position:absolute;inset:26px;z-index:2;border:22px solid transparent;border-image:repeating-linear-gradient(45deg,#F5C400 0 34px,#111 34px 68px) 22;box-shadow:inset 0 0 120px rgba(0,0,0,.8)}
.sf-esc__bg{position:absolute;inset:26px;z-index:1;background:repeating-linear-gradient(90deg,transparent 0 64px,#4a4e57 64px 76px,#1a1b20 76px 80px) left top/24% 100% no-repeat,repeating-linear-gradient(90deg,transparent 0 64px,#4a4e57 64px 76px,#1a1b20 76px 80px) right top/24% 100% no-repeat,linear-gradient(180deg,transparent 64%,rgba(0,0,0,.5) 64%),radial-gradient(36% 28% at 50% 6%,rgba(255,240,200,.38),transparent 72%),linear-gradient(180deg,#2c2f36,#15161b 62%,#0c0d10)}
.sf-esc__bar{position:absolute;left:50%;top:52px;transform:translateX(-50%);z-index:6;white-space:nowrap;padding:10px 44px;border-radius:12px;background:rgba(8,6,12,.9);border:3px solid #F5C400;font:900 38px Arial;letter-spacing:2px;color:#F5C400}
.sf-esc__in{position:absolute;left:300px;right:440px;top:150px;bottom:120px;z-index:5;display:flex;flex-direction:column;align-items:center;gap:22px;color:#fff;text-align:center}
.sf-esc__t{font:900 64px Arial;letter-spacing:4px;color:#F5C400;text-shadow:0 4px 0 #000}
.sf-esc__r{font:900 28px Arial;color:var(--pg-f7e3a8,#F7E3A8);letter-spacing:2px}
.sf-esc__dice{display:flex;flex-wrap:wrap;justify-content:center;gap:26px}
.sf-esc__p{display:flex;flex-direction:column;align-items:center;gap:8px;font:800 24px Arial}
.sf-esc__v{font:900 44px Arial}.sf-esc__v small{display:block;font:900 22px Arial;letter-spacing:1px}.sf-esc__v.is-ok{color:#30D158}.sf-esc__v.is-no{color:#FF453A}
.sf-esc__cols{display:grid;grid-template-columns:1fr 1fr;gap:26px;width:100%}
.sf-esc__col{padding:16px 20px;border-radius:18px;background:rgba(8,6,12,.82);text-align:left;font:800 26px Arial}
.sf-esc__col h4{margin:0 0 8px;font:900 26px Arial;letter-spacing:3px}
`;

const stars = (n, max) => '★'.repeat(Math.min(max, Math.max(0, n)));

// Πλαϊνό κουτί ΚΑΤΑΤΑΞΗ (εικόνες 8 & 10)
export function RankBox({ cg, players, max = 6 }) {
  const rows = ranking(cg, players).slice(0, max);
  return (
    <div className="sf-rank">
      <div className="sf-rank__h">ΚΑΤΑΤΑΞΗ</div>
      {rows.map((p, i) => (
        <div key={p.id} className="sf-rank__r">
          <span className="sf-rank__n">{i + 1}.</span>
          <Face photo={selfieById(p.id)} name={p.name} size={34} />
          <span className="sf-rank__nm">{p.name}{p.stats.wanted > 0 && <span className="sf-rank__w"> ⭐{p.stats.wanted}</span>}</span>
          <span className="sf-rank__st">{stars(p.stats.loot, 5)}</span>
          <span className="sf-rank__s">{p.score > 0 ? `+${p.score}` : p.score}</span>
        </div>
      ))}
    </div>
  );
}

// Σειρά ΚΑΤΑΤΑΞΗΣ κάτω (εικόνα 7)
export function RankStrip({ cg, players, max = 5 }) {
  const rows = ranking(cg, players).slice(0, max);
  return (
    <div className="sf-strip">
      {rows.map((p, i) => <div key={p.id}><span>{i + 1}.</span><Face photo={selfieById(p.id)} name={p.name} size={30} /><span>{p.name}</span><b>{p.score > 0 ? `+${p.score}` : p.score}</b></div>)}
    </div>
  );
}

// Μπάρα κάτω (εικόνες 8 & 10)
export function ShowFoot({ cg, players, text = 'ΣΤΟΠ & ΠΑΣΟ ΛΥΝΟΥΝ ΑΜΕΣΩΣ' }) {
  const rows = ranking(cg, players);
  const loot = rows.reduce((a, p) => a + (p.stats.loot || 0), 0);
  const tokens = rows.reduce((a, p) => a + (p.stats.tokens || 0), 0);
  return <div className="sf-foot"><span>{text}</span><span>·</span><span>ΛΕΙΑ: {loot}</span><span>·</span><span>TOKEN: {tokens}</span></div>;
}

// Καρέκλα Ανάκρισης (εικόνα 7)
export function ChairTV({ name, pid, question, left, kicker, cg, players, result }) {
  return (
    <StudioCanvas>
      <style>{SF_CSS}</style>
      <StudioSet />
      <LogoPlate />
      <div className="sf-chair">
        <div className="sf-chair__k">🪑 ΚΑΡΕΚΛΑ ΑΝΑΚΡΙΣΗΣ · {kicker}</div>
        <Face photo={selfieById(pid)} name={name} size={150} />
        {question && <div className="sf-chair__q mv-rise">«{question}»</div>}
        {result ? (
          <div className="sf-chair__t" style={{ fontSize: 64, color: result === 'ok' ? '#30D158' : '#FF453A' }}>{result === 'ok' ? '✅ ΕΠΙΤΥΧΙΑ: +3 ΠΟΝΤΟΙ & +1 ΛΕΙΑ' : '❌ ΤΡΟΧΟΣ ΠΟΙΝΗΣ 2'}</div>
        ) : left != null && <div className={`sf-chair__t${left <= 10 ? ' is-hot' : ''}`}>⏱ {String(Math.floor(left / 60)).padStart(2, '0')}:{String(left % 60).padStart(2, '0')}</div>}
        <div className="sf-chair__rule"><span className="sf-chair__ok">ΕΠΙΤΥΧΙΑ: +3 ΠΟΝΤΟΙ & +1 ΛΕΙΑ</span><span className="sf-chair__no">ΑΡΝΗΣΗ/ΛΑΘΟΣ: ΤΡΟΧΟΣ ΠΟΙΝΗΣ 2</span></div>
      </div>
      <RankStrip cg={cg} players={players} />
      <ShowFoot cg={cg} players={players} />
    </StudioCanvas>
  );
}

// Απόδραση από τη φυλακή (εικόνα 10)
export function EscapeTV({ cg, players, nameOf, now = Date.now() }) {
  const es = cg.escape;
  const landed = now - es.at >= DICE_MS;
  const out = es.rolls.filter((r) => r.ok);
  const cell = es.rolls.filter((r) => !r.ok);
  return (
    <StudioCanvas>
      <style>{SF_CSS}</style>
      <StudioSet />
      <div className="sf-esc__bg" />
      <div className="sf-esc" />
      <div className="sf-esc__bar">DEAL OF TEMPATIONS · ΠΡΑΞΗ {(cg.act || 0) + 1}: {String(currentAct(cg).info?.name || '').toLocaleUpperCase('el')}</div>
      <div className="sf-esc__in">
        <div className="sf-esc__t">⛓️ ΑΠΟΔΡΑΣΗ ΑΠΟ ΤΗ ΦΥΛΑΚΗ</div>
        <div className="sf-esc__r">ΖΑΡΙ {ESCAPE_MIN} Ή 6 · ΑΠΟΔΡΑΣΗ: +4 ΠΟΝΤΟΙ · TOKEN +1 · WANTED −1</div>
        <div className="sf-esc__dice">
          {es.rolls.map((r) => (
            <div key={r.pid} className="sf-esc__p">
              <Face photo={selfieById(r.pid)} name={nameOf(r.pid)} size={84} />
              <span>{nameOf(r.pid)}</span>
              <DiceCube value={r.value} at={es.at} size="90px" />
              {landed && <span className={`sf-esc__v ${r.ok ? 'is-ok' : 'is-no'}`}>{r.value} {r.ok ? '🎉' : '🔒'}{r.ok && <small>ΕΠΙΤΥΧΙΑ!</small>}</span>}
            </div>
          ))}
        </div>
        {landed && (
          <div className="sf-esc__cols mv-rise">
            <div className="sf-esc__col" style={{ border: '2px solid #30D158' }}><h4 style={{ color: '#30D158' }}>🔓 ΟΣΕΣ ΔΡΑΠΕΤΕΥΣΑΝ</h4>{out.length ? out.map((r) => <div key={r.pid}>{nameOf(r.pid)} · +4</div>) : <div>—</div>}</div>
            <div className="sf-esc__col" style={{ border: '2px solid #FF453A' }}><h4 style={{ color: '#FF453A' }}>🔒 ΣΤΟ ΚΕΛΙ</h4>{cell.length ? cell.map((r) => <div key={r.pid}>{nameOf(r.pid)}</div>) : <div>—</div>}</div>
          </div>
        )}
      </div>
      <RankBox cg={cg} players={players} />
      <ShowFoot cg={cg} players={players} />
    </StudioCanvas>
  );
}
export { ESCAPE_TV_MS };
