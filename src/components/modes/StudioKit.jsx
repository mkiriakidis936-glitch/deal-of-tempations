import React, { createContext, useContext, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { ownWall } from '@/lib/wall'; // 26.1.1
import { movieArt } from '@/lib/movieArt';
import { ART } from '@/data/brandArt'; // 8.0.0 · έμβλημα στην πάνω μπάρα

// 18.0.0 · STUDIO — η TV σαν τηλεοπτικό game show (όπως Deal or No Deal / Knockout):
// φωτισμένοι πλαϊνοί τοίχοι, ουρανοξύστες στο βάθος, χρυσό λογότυπο, πίνακες αριστερά/δεξιά, σκαλιά με φώτα,
// κοπέλες (hostesses) που κρατούν αριθμημένα κουτιά. Όλα σχεδιάζονται σε σταθερό καμβά 1920×1080 και
// κλιμακώνονται στην TV — έτσι η οθόνη είναι ΠΑΝΤΑ ίδια με το εγκεκριμένο σχέδιο, σε κάθε TV.

export const STUDIO_CSS = `
.st-root{position:fixed;inset:0;background:#000;overflow:hidden}
.st-canvas{position:absolute;left:50%;top:50%;width:1920px;height:1080px;transform-origin:center center;overflow:hidden;color:#fff;
  font-family:"Inter","Helvetica Neue",Arial,sans-serif;background:radial-gradient(ellipse 70% 60% at 50% 30%,#3b1d5e 0%,#1a0b2e 45%,#07030d 100%)}
.st-gold .st-canvas{background:radial-gradient(ellipse 70% 60% at 50% 30%,#5a3a0c 0%,#2a1806 45%,#070402 100%)}
.st-sky{position:absolute;z-index:0;left:330px;right:330px;top:0;height:600px;overflow:hidden;background:linear-gradient(180deg,#120a2a 0%,#3a1f66 45%,#a24d9a 78%,#f0a2b8 100%);
  box-shadow:inset 0 0 0 6px #0b0614}
.st-gold .st-sky{background:linear-gradient(180deg,#1a0f08 0%,#5a3010 45%,#d0782a 78%,#ffd08a 100%)}
.st-sky svg{position:absolute;inset:0;width:100%;height:100%}.st8{position:absolute;inset:0;z-index:0;overflow:hidden;background:radial-gradient(ellipse 70% 60% at 50% 45%,color-mix(in srgb,var(--pg-7a1840,#7A1840) 55%,transparent) 0%,transparent 70%),linear-gradient(180deg,var(--pg-120d0a,#120D0A) 0%,var(--pg-1e1424,#1E1424) 45%,var(--pg-07060a,#07060a) 100%)}.st8-photo{position:absolute;inset:0;background-size:cover;background-position:center;opacity:.35}.st8-lines{position:absolute;inset:0;width:100%;height:100%}.st-top{position:absolute;z-index:6;left:0;right:0;top:0;height:120px;display:flex;align-items:center;padding:0 60px;background:linear-gradient(180deg,rgba(8,6,12,.96),rgba(12,9,16,.88));border-bottom:2px solid color-mix(in srgb,var(--pg-e8c26b,#E8C26B) 70%,transparent)}.st-top__brand{display:flex;flex-direction:column;gap:4px}.st-top__brand b{font:900 54px/1 Georgia,'Times New Roman',serif;letter-spacing:1px;background:linear-gradient(180deg,var(--pg-fff1c4,#FFF1C4),var(--pg-e8c26b,#E8C26B) 60%,var(--pg-b8892b,#B8892B));-webkit-background-clip:text;background-clip:text;color:transparent;white-space:nowrap}.st-top__brand b small{font-size:.62em}.st-top__brand span{font:800 20px Arial;letter-spacing:.22em;color:var(--pg-f7e3a8,#F7E3A8);opacity:.85}.st-top__crest{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:96px;height:96px;display:grid;place-items:center}.st-top__crest img{max-width:100%;max-height:100%;object-fit:contain;filter:drop-shadow(0 0 14px color-mix(in srgb,var(--pg-e8c26b,#E8C26B) 60%,transparent))}.st-top__crest i{font-style:normal;font-size:64px;color:var(--pg-e8c26b,#E8C26B)}.st8-glass{background:linear-gradient(165deg,rgba(40,26,40,.82),rgba(16,11,20,.9));border:2px solid color-mix(in srgb,var(--pg-e8c26b,#E8C26B) 45%,transparent);border-radius:28px;box-shadow:0 30px 80px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.06)}.st8-pill{display:inline-flex;align-items:center;gap:16px;padding:8px 36px 8px 10px;border-radius:999px;background:linear-gradient(180deg,var(--pg-fff1c4,#FFF1C4),var(--pg-e8c26b,#E8C26B) 55%,var(--pg-b8892b,#B8892B));color:#1b1206;font:900 40px Arial;letter-spacing:1px;box-shadow:0 8px 30px rgba(0,0,0,.4)}.st8-chip{display:flex;align-items:center;gap:16px;padding:14px 26px 14px 14px;border-radius:18px;background:linear-gradient(165deg,rgba(40,26,40,.85),rgba(16,11,20,.92));border:2px solid rgba(255,255,255,.12);min-width:360px}.st8-chip.is-on{border-color:var(--pg-e8c26b,#E8C26B);box-shadow:0 0 0 1px var(--pg-e8c26b,#E8C26B),0 0 36px color-mix(in srgb,var(--pg-e8c26b,#E8C26B) 35%,transparent)}.st8-chip b{display:block;font:900 32px Arial;color:var(--pg-f7e3a8,#F7E3A8);letter-spacing:.5px}.st8-chip small{display:block;font:700 24px Arial;color:rgba(255,255,255,.75);letter-spacing:.5px}.st8-res{display:inline-flex;align-items:center;gap:14px;padding:16px 34px;border-radius:16px;font:900 38px Arial}.st8-res.bad{background:rgba(120,14,30,.45);border:3px solid #ff3b3b;color:#fff}.st8-res.ok{background:rgba(14,90,50,.45);border:3px solid #30d158;color:#fff}.st8-label{position:absolute;left:22px;top:22px;padding:8px 18px;border-radius:12px;background:rgba(8,6,12,.72);border:1px solid rgba(255,255,255,.25);font:600 24px Arial;letter-spacing:.06em;color:#fff}.st-full{position:absolute;z-index:0;inset:0;background-size:cover;background-position:center}.st-sky--onfull{background:none!important}
.st-sky::after{content:"";position:absolute;inset:0;box-shadow:inset 0 -120px 140px rgba(8,3,16,.95)}
.st-sky .st-photo{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.st-wall{position:absolute;top:0;width:330px;height:1080px;background:radial-gradient(circle,#f7c6ff 0 2.2px,transparent 3px) 0 0/26px 26px,linear-gradient(180deg,#5b2a8a,#2a1145 60%,#12071f)}
.st-gold .st-wall{background:radial-gradient(circle,#ffe3a0 0 2.2px,transparent 3px) 0 0/26px 26px,linear-gradient(180deg,#8a5a16,#4a2a08 60%,#1a0e04)}
.st-wall.l{left:0;border-right:4px solid #0b0614}.st-wall.r{right:0;border-left:4px solid #0b0614}
.st-wall::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,0,0,.6),transparent 40%,transparent 60%,rgba(0,0,0,.6))}
.st-floor{position:absolute;left:330px;right:330px;bottom:0;height:260px;background:linear-gradient(180deg,#0a0610,#000);border-top:2px solid #241532}
.st-floor::before{content:"";position:absolute;left:50%;top:0;width:1000px;height:100%;transform:translateX(-50%);background:radial-gradient(ellipse 50% 40% at 50% 0%,rgba(233,133,255,.22),transparent)}
.st-gold .st-floor::before{background:radial-gradient(ellipse 50% 40% at 50% 0%,rgba(255,200,90,.25),transparent)}
.st-logo{position:absolute;top:30px;left:50%;transform:translateX(-50%);display:flex;padding:8px;border-radius:10px;z-index:5;
  background:linear-gradient(180deg,var(--pg-fff1c4,#fff1c4),var(--pg-e8c26b,#e8c26b) 40%,#9a6d1c);box-shadow:0 0 0 3px #3a2507,0 0 60px rgba(232,194,107,.55),0 20px 40px rgba(0,0,0,.6)}
.st-logo .a{padding:6px 22px;background:linear-gradient(180deg,#fbe7a6,#d9a840);color:#1b1206;font:900 50px/1 Georgia,serif;letter-spacing:2px;border-radius:4px 0 0 4px;white-space:nowrap}
.st-logo .b{padding:6px 22px;background:#0d0a12;color:var(--pg-f3cf6b,#f3cf6b);font:900 50px/1 Georgia,serif;letter-spacing:2px;border-radius:0 4px 4px 0;text-shadow:0 0 18px rgba(243,207,107,.6);white-space:nowrap}
.st-sub{position:absolute;top:118px;left:50%;transform:translateX(-50%);padding:6px 18px;background:rgba(5,3,8,.82);border:1px solid rgba(232,194,107,.45);border-radius:999px;
  color:var(--pg-f3cf6b,#f3cf6b);font:800 18px/1.2 Arial;letter-spacing:2px;white-space:nowrap;z-index:5}
.st-board{position:absolute;top:120px;width:260px;padding:12px;background:#0c0812;border:3px solid #2b2033;border-radius:6px;box-shadow:0 0 0 2px #000,0 30px 60px rgba(0,0,0,.7);z-index:4}
.st-board.l{left:35px}.st-board.r{right:35px}
.st-board h3{margin:-4px -4px 10px;padding:8px 6px;text-align:center;background:#000;color:#fff;font:800 17px/1.1 Arial;letter-spacing:2px;border:1px solid #333}
.st-bar{height:48px;margin:6px 0;display:flex;align-items:center;padding:0 10px;border-radius:3px;font:800 15px/1.05 Arial;color:#1a1206;
  background:linear-gradient(180deg,#fff3c4 0%,#f1c95a 45%,#b98618 100%);box-shadow:inset 0 1px 0 #fff,inset 0 -2px 0 rgba(0,0,0,.25);transition:all .4s}
.st-bar.trap{background:linear-gradient(180deg,#ffd0d8 0%,#ff6b85 45%,#a3143a 100%);color:#fff;text-shadow:0 1px 0 rgba(0,0,0,.4)}
.st-bar.gone{background:linear-gradient(180deg,#3b3326,#241e15);color:#6b5a3a;box-shadow:none;text-decoration:line-through}
.st-bar.gone.trap{background:linear-gradient(180deg,#3b2329,#22151a);color:#6b3a48}
.st-bar.pop{transform:scale(1.06);box-shadow:0 0 30px rgba(255,255,255,.8)}
.st-step{position:absolute;left:50%;transform:translateX(-50%);background:linear-gradient(180deg,#1a0f22,#0b0610);box-shadow:0 -4px 0 #e985ff,0 -10px 30px rgba(233,133,255,.6)}
.st-step.g{box-shadow:0 -4px 0 #ffd36a,0 -10px 30px rgba(255,211,106,.55)}
.st-host{position:absolute;width:150px;height:360px;transform-origin:bottom center}
.st-host img{position:absolute;left:50%;bottom:0;height:360px;transform:translateX(-50%);filter:drop-shadow(0 0 14px rgba(233,133,255,.35))}
.st-case{position:absolute;left:50%;bottom:118px;transform:translateX(-50%);width:92px;height:68px;border-radius:6px;z-index:2;
  background:linear-gradient(180deg,#ffffff,#e4e6ea 55%,#b9bdc4);border:2px solid #7d838c;box-shadow:0 8px 18px rgba(0,0,0,.6),inset 0 1px 0 #fff;
  display:grid;place-items:center;font:900 42px/1 Arial;color:#0b0b0d;transition:all .5s}
.st-case::before{content:"";position:absolute;top:-13px;left:50%;width:32px;height:13px;transform:translateX(-50%);border:3px solid #7d838c;border-bottom:0;border-radius:8px 8px 0 0}
.st-case.mine{background:linear-gradient(180deg,#fff7d6,var(--pg-f3cf6b,#f3cf6b) 55%,#b98618);border-color:var(--pg-fff1c4,#fff1c4);box-shadow:0 0 34px rgba(243,207,107,.95),0 8px 18px rgba(0,0,0,.6)}
.st-case.open{background:#120c18;border-color:#3a2c44;color:#ff6b85;font:900 13px/1.12 Arial;text-align:center;padding:4px}
.st-case.open.big{color:#5cf08f}.st-case.open.mid{color:var(--pg-f7e3a8,#f7e3a8)}
.st-case.hot{transform:translateX(-50%) scale(1.35);z-index:9;box-shadow:0 0 60px #fff}
.st-pole{position:absolute;left:50%;bottom:8px;width:5px;height:142px;transform:translateX(-50%);background:linear-gradient(90deg,#666,#ddd,#666)}
.st-base{position:absolute;left:50%;bottom:0;width:50px;height:10px;transform:translateX(-50%);border-radius:50%;background:radial-gradient(#ddd,#555)}
.st-ped{position:absolute;left:50%;bottom:0;width:70px;height:150px;transform:translateX(-50%);border-radius:6px 6px 0 0;
  background:linear-gradient(90deg,#1b1020,#3a2346 50%,#1b1020);box-shadow:inset 0 3px 0 #e985ff, 0 0 30px rgba(233,133,255,.25)}
.st-prompt{position:absolute;bottom:40px;left:50%;transform:translateX(-50%);padding:14px 40px;background:#050307;border:2px solid #4a3a55;color:#fff;font:800 28px/1.1 Arial;letter-spacing:3px;
  box-shadow:0 0 40px rgba(0,0,0,.8);white-space:nowrap;max-width:1100px;overflow:hidden;text-overflow:ellipsis;z-index:6}
.st-prompt small{display:block;margin-top:6px;color:#cfc7d6;font:600 17px/1.25 Arial;letter-spacing:.5px;white-space:normal;text-align:center}
.st-count{position:absolute;bottom:34px;right:360px;text-align:center;color:#cfc7d6;font:700 15px/1.2 Arial;letter-spacing:2px;z-index:6}
.st-count b{display:block;color:#fff;font:900 58px/1 Arial}
.st-player{position:absolute;bottom:30px;left:360px;display:flex;align-items:center;gap:14px;z-index:6}
.st-player small{display:block;color:var(--pg-e8c26b,#e8c26b);font:800 13px/1 Arial;letter-spacing:3px}
.st-player b{font:900 30px/1.1 Georgia}
.st-face{border-radius:50%;background:linear-gradient(135deg,var(--pg-f3cf6b,#f3cf6b),#9a6d1c) center/cover;display:grid;place-items:center;color:#1b1206;font:900 34px/1 Georgia;box-shadow:0 0 0 4px var(--pg-f3cf6b,#f3cf6b),0 0 30px rgba(243,207,107,.6)}
.st-panel{position:absolute;background:rgba(8,5,12,.88);border:2px solid rgba(232,194,107,.55);border-radius:18px;box-shadow:0 30px 80px rgba(0,0,0,.7);z-index:6}
/* 19.0.0 · ΣΟΥΙΤΑ: το στούντιο μοιάζει με τη σουίτα των φωτογραφιών — βελούδινοι καπιτονέ τοίχοι με χρυσή κορνίζα,
   παράθυρα από το πάτωμα ως το ταβάνι με την πόλη, θησαυροφυλάκιο με ροζ νέον, λευκό γούνινο χαλί. Τόνος φωτισμού ανά ήπειρο. */
.st-root{--w1:#3a2a5e;--w2:#1b1233;--btn:rgba(0,0,0,.38);--glow:rgba(233,133,255,.24);--neon:#ff5fd2;--trim:var(--pg-e8c26b,#e8c26b);--s1:#0d0b26;--s2:#2a1f5a;--s3:#7a3f8f;--s4:#e98fb0;--bg1:#2c1f4e;--bg2:#120b22}
.st-root .st-canvas{background:radial-gradient(ellipse 70% 60% at 50% 30%,var(--bg1) 0%,var(--bg2) 50%,#05030a 100%)}
.st-root .st-sky{background:linear-gradient(180deg,var(--s1) 0%,var(--s2) 45%,var(--s3) 80%,var(--s4) 100%)}
.st-root .st-sky::before{content:"";position:absolute;inset:0;z-index:1;pointer-events:none;
  background:repeating-linear-gradient(90deg,transparent 0 206px,rgba(12,9,20,.92) 206px 214px),linear-gradient(180deg,rgba(12,9,20,.95) 0 10px,transparent 10px)}
.st-root .st-wall{background:radial-gradient(circle at 50% 50%,var(--btn) 0 3px,rgba(255,255,255,.06) 4px,transparent 6px) 0 0/48px 48px,
  radial-gradient(circle at 50% 50%,var(--btn) 0 3px,rgba(255,255,255,.06) 4px,transparent 6px) 24px 24px/48px 48px,linear-gradient(180deg,var(--w1),var(--w2) 70%,#07050c)}
.st-root .st-wall.l{border-right:6px solid var(--trim);box-shadow:inset -10px 0 30px rgba(0,0,0,.55),6px 0 24px rgba(232,194,107,.25)}
.st-root .st-wall.r{border-left:6px solid var(--trim);box-shadow:inset 10px 0 30px rgba(0,0,0,.55),-6px 0 24px rgba(232,194,107,.25)}
.st-root .st-floor{background:radial-gradient(ellipse 46% 70% at 50% 100%,rgba(245,240,250,.16),transparent 70%),linear-gradient(180deg,#0b0812,#000)}
.st-root .st-floor::before{background:radial-gradient(ellipse 50% 40% at 50% 0%,var(--glow),transparent)}
.st-vault{position:absolute;top:620px;width:230px;height:230px;border-radius:50%;z-index:1;pointer-events:none;
  background:radial-gradient(circle at 50% 50%,#3a3d44 0 18%,#9aa0aa 19% 22%,#2c2f35 23% 40%,#c9ced6 41% 44%,#4a4e56 45% 70%,#d9dde3 71% 74%,#30333a 75%);
  box-shadow:0 0 0 7px var(--neon),0 0 40px 10px var(--neon),inset 0 0 30px rgba(0,0,0,.7);opacity:.9}
.st-vault.l{left:50px}.st-vault.r{right:50px}
.st-lamp{position:absolute;top:0;width:520px;height:260px;left:50%;transform:translateX(-50%);pointer-events:none;z-index:1;
  background:radial-gradient(ellipse 50% 60% at 50% 0%,rgba(255,236,190,.28),transparent 70%)}
.st-t-gold{--w1:#6a4612;--w2:#2a1806;--glow:rgba(255,200,90,.26);--neon:#ffcf5a;--s1:#1a0f08;--s2:#5a3010;--s3:#d0782a;--s4:#ffd08a;--bg1:#5a3a0c;--bg2:#2a1806}
.st-t-siren{--w1:#4a0f1c;--w2:#14060c;--glow:rgba(255,70,90,.25);--neon:var(--pg-ff3b5c,#ff3b5c);--s1:#050816;--s2:#141a46;--s3:#4a1838;--s4:#a3304a;--bg1:#2a0f22;--bg2:#0a0612}
.st-t-siren .st-wall.r{--w1:#0f2252;--w2:#060a18}
.st-t-night{--w1:#2a2260;--w2:#0e0b26;--glow:rgba(150,130,255,.24);--neon:#9b7bff;--s1:#03040e;--s2:#0d1238;--s3:#2b2a6e;--s4:#5a4a9e;--bg1:#1d1846;--bg2:#09071a}
.st-t-pink{--w1:#6a1f58;--w2:#260a22;--glow:rgba(255,95,210,.28);--neon:#ff5fd2;--s1:#14061a;--s2:#3a1048;--s3:#a3307a;--s4:#ff9fc8;--bg1:#4a1442;--bg2:#1a0618}
.st-t-pool{--w1:#0f2a4e;--w2:#06101e;--glow:rgba(60,230,230,.24);--neon:#3ee6e0;--s1:#020814;--s2:#0a2244;--s3:#0f5a74;--s4:#3ec8c8;--bg1:#0c2a44;--bg2:#040c18;--trim:#d9b45a}
.st-siren{position:absolute;inset:0;pointer-events:none;z-index:3;mix-blend-mode:screen;opacity:0}
.st-t-siren .st-siren{opacity:.3;background:radial-gradient(ellipse 30% 70% at 0% 40%,rgba(255,40,70,.5),transparent 70%),radial-gradient(ellipse 30% 70% at 100% 40%,rgba(40,90,255,.5),transparent 70%)}
@media (prefers-reduced-motion: no-preference){
  :root:not(#dt-m1):not(#dt-m2) .st-t-siren .st-siren{animation:st-siren 1.6s linear infinite!important}
  :root:not(#dt-m1):not(#dt-m2) .st-root .st-vault{animation:st-neon 3s ease-in-out infinite!important}
}
@keyframes st-siren{0%,100%{opacity:.35;background:radial-gradient(ellipse 30% 70% at 0% 40%,rgba(255,40,70,.55),transparent 70%)}50%{opacity:.35;background:radial-gradient(ellipse 30% 70% at 100% 40%,rgba(40,90,255,.55),transparent 70%)}}
@keyframes st-neon{0%,100%{box-shadow:0 0 0 7px var(--neon),0 0 40px 10px var(--neon),inset 0 0 30px rgba(0,0,0,.7)}50%{box-shadow:0 0 0 7px var(--neon),0 0 18px 3px var(--neon),inset 0 0 30px rgba(0,0,0,.7)}}
`;

/** Σταθερός καμβάς 1920×1080 που χωράει ακριβώς στην οθόνη (χωρίς παραμόρφωση). */
// 19.0.0 · Ο τόνος του στούντιο ορίζεται μία φορά (από την ήπειρο) και τον παίρνουν όλες οι οθόνες.
export const StudioToneContext = createContext('purple');
export function StudioCanvas({ children, tone: toneProp }) {
  const ctxTone = useContext(StudioToneContext);
  const tone = toneProp || ctxTone || 'purple';
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const fit = () => setScale(Math.min(window.innerWidth / 1920, window.innerHeight / 1080));
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);
  return (
    <div className={`st-root st-t-${tone} ${tone === 'gold' ? 'st-gold' : ''}`}>
      <style>{STUDIO_CSS}</style>
      <div className="st-canvas" style={{ transform: `translate(-50%,-50%) scale(${scale})` }}>{children}</div>
    </div>
  );
}

// σταθεροί (ντετερμινιστικοί) ουρανοξύστες — ίδιοι σε κάθε TV
function skylineSvg() {
  let t = 7; const rnd = () => { t = (t * 16807) % 2147483647; return t / 2147483647; };
  const r = (a, b) => a + rnd() * (b - a);
  let s = ''; let x = 0;
  while (x < 1260) {
    const w = r(40, 95); const h = r(160, 460); const y = 600 - h;
    s += `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" fill="#120c09"/>`;
    for (let yy = y + 12; yy < 585; yy += 16) for (let xx = x + 7; xx < x + w - 8; xx += 13) if (rnd() < 0.42) s += `<rect x="${xx.toFixed(0)}" y="${yy.toFixed(0)}" width="5" height="7" fill="${rnd() < 0.7 ? '#ffd98a' : '#d9667f'}" opacity="${r(0.35, 0.95).toFixed(2)}"/>`;
    x += w + r(2, 10);
  }
  return s;
}

/** Το σκηνικό: τοίχοι με φώτα, «παράθυρο» με πόλη (ή φωτογραφία ηπείρου όταν δοθεί), πάτωμα. */
// 8.0.0 · γραμμές του σκηνικού (ίδιες σε κάθε TV)· τα χρώματα από την παλέτα (var), γι' αυτό σε style.
const G = 'style="stroke:var(--pg-e8c26b,#E8C26B);fill:none"';
const pillars = (x0) => [0, 1, 2, 3].map((i) => `<rect x="${x0 + i * 30}" y="190" width="9" height="150" rx="4" style="fill:url(#st8p)"/>`).join('');
const SET8_SVG = `<defs><linearGradient id="st8p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--pg-fff1c4,#FFF1C4);stop-opacity:.95"/><stop offset="1" style="stop-color:var(--pg-e8c26b,#E8C26B);stop-opacity:0"/></linearGradient>
<radialGradient id="st8f" cx=".5" cy="1" r=".6"><stop offset="0" style="stop-color:var(--pg-e8c26b,#E8C26B);stop-opacity:.22"/><stop offset="1" style="stop-color:var(--pg-e8c26b,#E8C26B);stop-opacity:0"/></radialGradient></defs>
<path d="M140 168 Q960 290 1780 168" ${G} stroke-width="5" opacity=".85"/><path d="M220 196 Q960 300 1700 196" ${G} stroke-width="2" opacity=".45"/>
<path d="M0 230 L560 760" ${G} stroke-width="2" opacity=".45"/><path d="M1920 230 L1360 760" ${G} stroke-width="2" opacity=".45"/>
<path d="M0 1010 L520 700" ${G} stroke-width="2" opacity=".4"/><path d="M1920 1010 L1400 700" ${G} stroke-width="2" opacity=".4"/>
<path d="M80 150 L80 1000" ${G} stroke-width="1.5" opacity=".25"/><path d="M1840 150 L1840 1000" ${G} stroke-width="1.5" opacity=".25"/>
${pillars(250)}${pillars(1580)}${pillars(600)}${pillars(1230)}
<path d="M240 880 Q960 760 1680 880" ${G} stroke-width="3" opacity=".55"/><rect x="0" y="700" width="1920" height="380" style="fill:url(#st8f)"/>`;

export function StudioSet({ photo = '' }) {
  const sky = useMemo(skylineSvg, []);
  // 7.1.0 · Admin → Φωτογραφίες → «TV — στούντιο»: η φωτογραφία σου γεμίζει όλη την TV, χωρίς τους χρυσούς τοίχους,
  // τα γκρι στρογγυλά «θησαυροφυλάκια», το φωτιστικό και το πάτωμα. Από κάτω σκούρα διαβάθμιση για να διαβάζονται τα γράμματα.
  const bg = ownWall('tv') || movieArt('bg_tv_studio'); // 26.1.1 · η ταπετσαρία TV πίσω από όλες τις σκηνές (όπως στο Admin)
  if (bg) {
    return (
      <>
        <div className="st-full" style={{ backgroundImage: `linear-gradient(180deg, rgba(5,4,10,.35) 0%, rgba(5,4,10,.55) 55%, rgba(5,4,10,.85) 100%), url("${bg}")` }} />
        {photo && <div className="st-sky st-sky--onfull"><img className="st-photo" src={photo} alt="" onError={(e) => { e.currentTarget.style.display = 'none'; }} /></div>}
      </>
    );
  }
  void sky; // 8.0.0 · οι παλιοί ουρανοξύστες δεν φαίνονται πια (μένουν μόνο ως συνάρτηση)
  // 8.0.0 · νέο σκηνικό στούντιο: σκούρο μπορντό, χρυσές γραμμές, καμάρα και φωτεινές κολόνες (χωρίς τελείες/«θησαυροφυλάκια»).
  return (
    <>
      <div className="st8" aria-hidden="true">
        {photo && <div className="st8-photo" style={{ backgroundImage: `url("${photo}")` }} />}
        <svg className="st8-lines" viewBox="0 0 1920 1080" preserveAspectRatio="none" dangerouslySetInnerHTML={{ __html: SET8_SVG }} />
      </div>
    </>
  );
}

// 8.0.0 · πάνω μπάρα: λογότυπο αριστερά (και από κάτω ο τίτλος της οθόνης), έμβλημα στη μέση. Δεξιά μένει το LIVE · ΠΡΑΞΗ της TV.
export const LogoPlate = ({ a = 'DEAL OF', b = 'TEMPATIONS' }) => {
  const sub = [a, b].filter((x) => x && !['DEAL OF', 'TEMPATIONS'].includes(x)).join(' ');
  return (
    <div className="st-top">
      <div className="st-top__brand"><b>DEAL <small>OF</small> TEMPATIONS</b>{sub && <span>{sub}</span>}</div>
      <div className="st-top__crest">{ART.emblem ? <img src={ART.emblem} alt="" /> : <i>♛</i>}</div>
    </div>
  );
};

export function PrizeBoard({ side = 'l', title, items = [] }) {
  return (
    <div className={`st-board ${side}`}>
      <h3>{title}</h3>
      {items.map((it, i) => <div key={i} className={`st-bar ${it.trap ? 'trap' : ''} ${it.gone ? 'gone' : ''} ${it.pop ? 'pop' : ''}`}>{it.label}</div>)}
    </div>
  );
}

export function Face({ photo, name = '?', size = 74 }) {
  return <span className="st-face" style={{ width: size, height: size, fontSize: size * 0.46, ...(photo ? { backgroundImage: `url(${photo})` } : {}) }}>{photo ? '' : String(name).trim().charAt(0).toLocaleUpperCase('el')}</span>;
}

// ---------- Hostesses ----------
// 6 φωτογραφίες (host_1…host_6) που ανεβάζει ο Admin: κοπέλα όρθια που κρατά ασημένιο χαρτοφύλακα,
// σε καθαρό πράσινο φόντο (#00FF00) ή διάφανο PNG. Το πράσινο αφαιρείται εδώ, στη συσκευή (μία φορά ανά εικόνα).
export const HOST_SLOTS = ['host_1', 'host_2', 'host_3', 'host_4', 'host_5', 'host_6'];
const keyed = new Map();
function chromaKey(url) {
  if (keyed.has(url)) return keyed.get(url);
  const p = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const c = document.createElement('canvas');
        const k = Math.min(1, 720 / img.naturalHeight);
        c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
        const g = c.getContext('2d', { willReadFrequently: true });
        g.drawImage(img, 0, 0, c.width, c.height);
        const d = g.getImageData(0, 0, c.width, c.height); const a = d.data;
        for (let i = 0; i < a.length; i += 4) {
          const r = a[i]; const gg = a[i + 1]; const b = a[i + 2];
          const green = gg - Math.max(r, b);
          if (green > 70) a[i + 3] = 0;
          else if (green > 25) { a[i + 3] = Math.round(255 * (1 - (green - 25) / 45)); a[i + 1] = Math.max(r, b); } // ομαλή άκρη, χωρίς πράσινη «άλω»
        }
        g.putImageData(d, 0, 0);
        resolve(c.toDataURL('image/png'));
      } catch { resolve(url); }
    };
    img.onerror = () => resolve('');
    img.src = url;
  });
  keyed.set(url, p);
  return p;
}
export function useHosts() {
  const urls = HOST_SLOTS.map((id) => movieArt(id)).filter(Boolean);
  const sig = urls.join('|');
  const [out, setOut] = useState([]);
  useEffect(() => {
    let alive = true;
    Promise.all(urls.map(chromaKey)).then((list) => { if (alive) setOut(list.filter(Boolean)); });
    return () => { alive = false; };
  }, [sig]);
  return out;
}

/** Μία θέση στη σκηνή: hostess (αν υπάρχει) ή φωτισμένη βάση, με το κουτί μπροστά της. */
export function HostCase({ host, no, state = 'closed', kind = 'mid', label = '', hot = false }) {
  return (
    <>
      {host ? <img src={host} alt="" /> : <div className="st-ped" />}
      <div className={`st-case ${state === 'mine' ? 'mine' : ''} ${state === 'open' ? `open ${kind}` : ''} ${hot ? 'hot' : ''}`}>{state === 'open' ? label : no}</div>
    </>
  );
}

/** Σκαλιά με 3 σειρές θέσεων (μπροστά 6, μέση 5, πίσω 5) — όπως στα game shows. */
export function CaseStairs({ boxes = [], myBox, hosts = [], hotNo = null }) {
  const rows = [
    { nos: [12, 13, 14, 15, 16], bottom: 470, scale: 0.72, span: 760 },
    { nos: [7, 8, 9, 10, 11], bottom: 320, scale: 0.85, span: 930 },
    { nos: [1, 2, 3, 4, 5, 6], bottom: 160, scale: 1, span: 1140 },
  ];
  const steps = [[150, 1240, 22, 'g'], [172, 1060, 136, ''], [308, 880, 136, 'g'], [444, 720, 40, '']];
  const byNo = new Map(boxes.map((b) => [b.no, b]));
  return (
    <div style={{ position: 'absolute', left: 330, right: 330, bottom: 110, height: 820 }}>
      {steps.map(([b, w, h, c], i) => <div key={i} className={`st-step ${c}`} style={{ bottom: b, width: w, height: h }} />)}
      {rows.map((row) => row.nos.map((no, i) => {
        const b = byNo.get(no);
        if (!b) return null;
        const n = row.nos.length;
        const host = hosts.length ? hosts[(no - 1) % hosts.length] : '';
        const st = b.open ? 'open' : no === myBox ? 'mine' : 'closed';
        return (
          <div key={no} className="st-host" style={{ left: `calc(50% + ${((i - (n - 1) / 2) * row.span) / n}px)`, bottom: row.bottom, transform: `translateX(-50%) scale(${row.scale})` }}>
            <HostCase host={host} no={no} state={st} kind={b.kind} label={b.label} hot={hotNo === no} />
          </div>
        );
      }))}
    </div>
  );
}
