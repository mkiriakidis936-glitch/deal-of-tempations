import { NEW_W4 } from '@/data/modes/movieMedia';
import React, { useState } from 'react';
import '@/v281/v281.css'; // 28.1.0
import { OfferHistory, DealVerdict } from '@/cinema/Cinema'; // 20.0.0
import { on as cinemaOn } from '@/cinema/config';
import { boardOn, boardShift } from '@/lib/showExtras'; // 19.0.0
import { BOARD_SQUARES, BOARD_TEXT, SQUARE_KINDS, squareOf } from '@/data/modes/movieBoard';
import { turnPid } from '@/lib/movieBoardEngine';
import { dondOfferLeft } from '@/lib/movieGamesEngine'; // 15.1.0
import * as DP from '@/lib/dealPlus'; // 20.1.0
import { CardPickMobile } from '@/components/modes/CardPick'; // 20.1.0
import EscapeMobile from '@/escape/Phone'; // 22.0.0
import { nextLoser } from '@/escape/boundEnd'; // 27.2.0
import { sceneArt } from '@/escape/boundArt'; // 27.2.0
import { AuctionPhone, HoldPhone } from '@/auction/Phone'; // 27.4.0
import { moveVisible, objectOf } from '@/movie28/tableObjects'; // 28.0.0 · 4
import { V281Phone, v281PhoneOn } from '@/v281/UI'; // 28.1.0
import { OdosPhone } from '@/odos/OdosUI'; // 28.2.0
import { JudgePhone, VolPhone } from '@/v24/Phone'; // 24.0.0
import { isPaused as isPaused24 } from '@/v24/engine'; // 23.2.0
import { teamOf as escTeamOf } from '@/escape/engine';
import SmartImg from '@/components/shared/SmartImg';
import { wheelPhoto, deckPhoto, phoneArt } from '@/lib/movieArt'; // 23.2.0 · phoneArt
import { GirlsGamesMobile } from '@/components/modes/GirlsGames'; // 15.5.0
import {
  wheelItem, WHEEL_LABEL, WHEEL_MOBILE, fillAll, CHAIR_TEXT, TOD_TEXT, DOND_TEXT, GUESS_TEXT, MANDATORY_STAGES,
  WARRANT_TEXT, WANTED_TEXT, MOST_WANTED_TEXT, ARREST_WHEEL_TEXT,
} from '@/data/modes/movieGames';
import { continentOf } from '@/data/modes/campaignContent';
import { MobileDice, useBuzz } from '@/components/modes/MovieMotion';
import { useShake, ShakeToggle } from '@/components/play/ShakeControl'; // 13.2.0
import { FlipCard } from '@/components/modes/MovieGameUI';

// Η ΤΑΙΝΙΑ · κινητό: προσωπικές διαταγές του show (Τροχός, παιχνίδια, κλήρωση, εντάλματα). Χωρίς animations.
// 23.2.0 · art = θέση φωτογραφίας της οθόνης (ολόκληρη, πάνω από το περιεχόμενο)· όσο λείπει, τίποτα δεν αλλάζει.
const Box = ({ kicker, children, tone = '#3A0A12', art = '' }) => (
  <section key={kicker} className="mvg-glass mvg-3d m281-env p-4" style={{ '--tone': tone }}>{/* 28.1.0 · σφραγισμένος φάκελος που ανοίγει */}
    <i className="m281-seal" aria-hidden="true">DT</i>
    {kicker && <div className="mb-1 text-[12px] font-bold uppercase tracking-[0.18em] text-[#E8C26B]">{kicker}</div>}
    {art && phoneArt(art) && <img src={phoneArt(art)} alt="" className="mb-2 max-h-48 w-full rounded-2xl object-cover" />}
    {children}
  </section>
);
const big = 'mvg-btn h-14 rounded-2xl text-base font-black';

export default function MovieShowMobile({ cg, me, nameOf, sendAction, stopped = false, players = [], polls = {}, prefs = {} }) {
  const now = Date.now();
  const out = [];
  if (cg.auc && me?.id && cg.players?.[me.id] && (cg.auc.phase === 'bid' || cg.auc.phase === 'pick' || now - (cg.auc.pickedAt || cg.auc.closedAt || 0) < 10000)) out.push(<Box key="auc" kicker="🔨 ΔΗΜΟΠΡΑΣΙΑ" tone="#1a1206"><AuctionPhone cg={cg} me={me} players={players} nameOf={nameOf} sendAction={sendAction} /></Box>); // 27.4.0
  if (me?.id && cg.odos?.pid === me.id) out.push(<Box key="odos" kicker="🗺️ Η ΟΔΟΣ"><OdosPhone cg={cg} me={me} /></Box>); // 28.2.0
  if (v281PhoneOn(cg, me)) out.push(<Box key="v281" kicker="🎲 DEAL OF TEMPATIONS"><V281Phone cg={cg} me={me} players={players} nameOf={nameOf} sendAction={sendAction} /></Box>); // 28.1.0
  if (moveVisible(cg, now) && cg.tmove.pid === me?.id) { const o = objectOf(cg.tmove.kind); out.push(<Box key="tmove" kicker="🃏 DIGITAL TABLE"><b>{o?.[1]} {o?.[2]}</b> {cg.tmove.dir === 'back' ? '— επέστρεψε στο τραπέζι' : `— ${o?.[3]}`}</Box>); } // 28.0.0 · 4
  if (cg.hold && !cg.hold.done && me?.id === cg.hold.pid) out.push(<Box key="hold" kicker="⏱ ΑΝΤΟΧΗ" tone="#1a1206"><HoldPhone cg={cg} sendAction={sendAction} /></Box>); // 27.4.0
  if (!cg.escRoom && me?.id && (nextLoser(cg) === me.id || (cg.escBound?.spun || []).slice(-1)[0] === me.id && cg.wheel?.pid === me.id && !cg.wheel?.done)) out.push(<Box key="escbound" kicker="🔐 ESCAPE" tone="#1a1206">{sceneArt(8, true) && <img src={sceneArt(8, true)} alt="" className="mb-2 w-full rounded-2xl object-cover" />}<b>🎡 Σε περιμένει ο Τροχός ποινής!</b></Box>); // 27.2.0
  if (cg.escRoom && escTeamOf(cg.escRoom, me?.id)) out.push(<Box key="escape" kicker="🔐 ESCAPE" tone="#1a1206"><EscapeMobile cg={cg} me={me} sendAction={sendAction} nameOf={nameOf} /></Box>); // 22.0.0
  if (cg.judge24?.ask) out.push(<Box key="judge24" kicker="⚖️ Ο ΔΙΚΑΣΤΗΣ" art="s232_m_judge"><JudgePhone cg={cg} me={me} nameOf={nameOf} sendAction={sendAction} /></Box>); // 24.0.0
  if (cg.vol24) out.push(<Box key="vol24" kicker="🙋 ΘΕΛΩ ΕΓΩ!" art="s232_m_vol"><VolPhone cg={cg} me={me} nameOf={nameOf} sendAction={sendAction} /></Box>); // 24.0.0
  if (isPaused24(cg, me?.id)) out.push(<Box key="pause24" kicker="⏸ ΣΕ ΠΑΥΣΗ" tone="#14141C" art="s232_m_pause"><p className="font-semibold">Η διοργανώτρια ειδοποιήθηκε. Πάτα «▶ Συνέχεια» όταν είσαι έτοιμη.</p></Box>); // 23.2.0
  if (cg.cardPick) out.push(<Box key="cpick" kicker="🎴 ΕΠΙΛΟΓΗ ΚΑΡΤΑΣ"><CardPickMobile cg={cg} me={me} nameOf={nameOf} sendAction={sendAction} /></Box>); // 20.1.0
  const name = nameOf(me.id);
  const idx = Object.keys(cg.conquered || {}).map(Number).sort((a, b) => b - a)[0];
  const continent = continentOf((cg.conquered || {})[idx]?.continent || 'classic').name;
  const f = (t, extra = {}) => fillAll(t, { name, continent, ...extra });
  const [rolledAt, setRolledAt] = useState(0);
  // 15.1.0 · Deal or No Deal: η απόφαση σφραγίζει (κλείδωμα) μόλις πατηθεί — όχι δεύτερη/αντίθετη αποστολή στην ίδια προσφορά.
  const [dondSent, setDondSent] = useState(null); // { offerAt, value }
  // 10.5.2 · Δονήσεις (πάντα στην ίδια σειρά, όχι μέσα σε if): σειρά μου, Τροχός για μένα.
  const myTurnAt = cg.board?.on && turnPid(cg) === me.id && !cg.board.pending ? (cg.board.roll?.at || cg.board.at || 1) : 0;
  useBuzz(myTurnAt, [40, 60, 40], { off: stopped, fresh: 60000 });
  const myWheelAt = cg.wheel && !cg.wheel.done && cg.wheel.pid === me.id ? cg.wheel.at : 0;
  useBuzz(myWheelAt, [30, 50, 30, 50, 30], { off: stopped });
  useBuzz(myWheelAt, [120, 60, 120], { off: stopped, delay: 4500, fresh: 12000 });
  // 13.2.0 · Δονήσεις στις μεγάλες στιγμές: δοκιμασία για μένα, φινάλε (το δώρο ανοίγει).
  useBuzz(cg.trial && !cg.trial.done && cg.trial.pid === me.id ? cg.trial.at : 0, [60, 40, 60, 40, 160], { off: stopped });
  useBuzz(cg.status === 'finale' ? cg.finaleAt : 0, [80, 60, 80, 60, 80, 60, 400], { off: stopped, fresh: 15000 });
  // 13.2.0 · 📳 Κούνα το κινητό = «ΡΙΞΕ» (ίδιοι κανόνες με το κουμπί: σειρά μου, όχι διπλή ζαριά σε 5″, όχι σε ΣΤΟΠ).
  const shakeOk = !!(cg.board?.on && (cg.status || 'active') === 'active' && turnPid(cg) === me.id && !cg.board.pending && !cg.board.allDone && now - rolledAt > 5000 && !stopped);
  const doRoll = () => { setRolledAt(Date.now()); sendAction('cg_roll', {}); };
  useShake(shakeOk, doRoll);

  // 🎲 Ταμπλό & Ζάρι: η σειρά μου, η θέση μου, το τετράγωνο όπου έπεσα.
  const bd = cg.board;
  if (bd?.on && (cg.status || 'active') === 'active') {
    const turn = turnPid(cg);
    const mine = turn === me.id;
    const pos = bd.pos?.[me.id] || 0;
    const myRoll = bd.roll && bd.roll.pid === me.id && now - bd.roll.at < 30000 ? bd.roll : null;
    const sq = myRoll ? squareOf(myRoll.to) : null;
    // 22.7.0 · όσο τρέχει παιχνίδι ή Ξεκίνημα το ζάρι δεν ρίχνεται (ίδιος κανόνας με movieActions) → όχι κουμπί «ΡΙΞΕ»
    const rollBusy = !!(cg.cgame && !cg.cgame.outcome) || !!(cg.kick && cg.kick.stage !== 'done');
    const canRoll = mine && !bd.pending && !bd.allDone && !rollBusy && now - rolledAt > 5000; // 5″ κλείδωμα: όχι διπλό πάτημα
    out.push(
      <Box key="board" art="s232_m_board" kicker={`🎲 ΤΑΜΠΛΟ · ΤΕΤΡΑΓΩΝΟ ${pos} / ${BOARD_SQUARES.length - 1}`} tone={mine && !bd.pending && !rollBusy ? '#2A2112' : '#14141C'}>
        {bd.allDone ? <p className="font-semibold">{BOARD_TEXT.allDone}</p> : mine && !bd.pending && rollBusy ? <p className="font-semibold">Η σειρά σου στο ζάρι έρχεται μόλις τελειώσει το παιχνίδι.</p> : mine && !bd.pending ? (
          <>
            <div className="show-title mb-1 text-center text-[26px]">{BOARD_TEXT.yourTurn}</div>
            {/* 11.0.0 · Buzzer game show */}
            <div className="flex justify-center py-4">
              <button type="button" disabled={!canRoll} onClick={doRoll}
                className="show-buzzer flex w-[58%] max-w-[220px] flex-col items-center justify-center text-[30px]">
                <span className="text-[52px] leading-none" aria-hidden="true">🎲</span>ΡΙΞΕ
              </button>
            </div>
            <ShakeToggle />
          </>
        ) : (
          <p className="font-semibold text-white/80">{turn === me.id ? '⭐ Εκτελείς το τετράγωνό σου — κοίτα την TV.' : turn ? BOARD_TEXT.waitTurn(nameOf(turn)) : '—'}</p>
        )}
        {myRoll && sq && (
          <MobileDice key={myRoll.at} roll={myRoll} off={stopped}>
            <div className="text-xs font-bold uppercase tracking-widest text-[color:var(--pg-e8c26b,#E8C26B)]">Έφερες {myRoll.value} · {SQUARE_KINDS[sq.kind]?.icon} {sq.title}</div>
            <div className="font-semibold">{f(sq.mobile)}</div>
          </MobileDice>
        )}
      </Box>,
    );
  }

  const wl = cg.wheel;
  if (wl && !wl.done && wl.pid === me.id) {
    const item = wheelItem(wl.id, wl.itemId);
    // 19.0.0 · Ταμπλό ποινών: η κάρτα φαίνεται όταν σταματήσει το ταμπλό (ΣΤΟΠ ή 8″) και «φρενάρει».
    const board = boardOn(prefs);
    const shift = board ? boardShift(wl, polls) : 0;
    const spinning = now - wl.at < 4500 + shift;
    out.push(
      <Box key="wheel" art="s232_m_wheel" kicker={`🎡 ${WHEEL_LABEL[wl.id]}`}>
        {spinning ? <div className="text-lg font-bold">{wl.reason === 'mandatory' ? f(MANDATORY_STAGES.spin.mobile) : wl.reason === 'arrest' ? ARREST_WHEEL_TEXT.mobile : (board ? 'Το ταμπλό των ποινών τρέχει για σένα — πάτα ΣΤΟΠ πάνω και κοίτα την TV!' : 'Ο Τροχός γυρίζει για σένα — κοίτα την TV.')}</div> : item ? (
          <>
            {/* 10.5.2 · Η κάρτα της ποινής γυρίζει (μόνη της σε 1,2″ ή με πάτημα) */}
            <FlipCard id={`${wl.at}`} auto={now - wl.at > 9000 ? 1 : 1200}
              front={<div className="show-sign show-bulbs flex min-h-[130px] flex-col items-center justify-center text-center" style={{ '--bulb': '10px', background: 'linear-gradient(160deg,var(--pg-c2305e,#C2305E),#8a6a2e 60%,#1a1620)' }}><div className="text-5xl" aria-hidden="true">❓</div><div className="show-title mt-1 text-[22px]">Η κάρτα σου · πάτα</div></div>}
              back={<div className="show-panel--gold flex min-h-[130px] flex-col items-center justify-center rounded-[22px] p-4 text-center"><div className="show-title text-[26px]">{item.title}</div><p className="mt-1 text-white/85">{f(item.mobile)}</p></div>} />
            {/* 16.1.0 · η πραγματική φωτογραφία της ποινής της */}
            {wheelPhoto(item.id) && <SmartImg src={wheelPhoto(item.id)} hint={`wheel_${item.id}`} whole className="mt-3 w-full rounded-2xl" style={{ aspectRatio: NEW_W4.has(item.id) ? '3/4' : '4/3' }} />}
            <p className="mt-2 text-sm text-white/60">{wl.reason === 'mandatory' ? MANDATORY_STAGES.spin.mobileResult(item.title) : WHEEL_MOBILE.result(item)}</p>
            {wl.until && <div className="mt-2 text-5xl font-black tabular-nums text-[color:var(--pg-e8c26b,#E8C26B)]">{Math.max(0, Math.ceil((wl.until + shift - now) / 1000))}″</div>}
            {wl.confirmed ? <p className="mt-2 text-sm text-[#7BE495]">✓ {WHEEL_MOBILE.active}</p> : <button type="button" className={`${big} mt-3 w-full bg-[#30D158] text-black`} onClick={() => sendAction('cg_wheel_ok', {})}>✓ ΕΠΙΒΕΒΑΙΩΝΩ ΤΗΝ ΠΟΙΝΗ</button>}
          </>
        ) : <div className="font-semibold">ΠΑΣΟ — καμία ποινή εντός των ορίων σου.</div>}
      </Box>,
    );
  }

  const m = cg.mandatory;
  if (m?.pending) {
    const mine = m.pid === me.id;
    out.push(<Box key="mand" kicker="⚠️ ΥΠΟΧΡΕΩΤΙΚΗ ΚΛΗΡΩΣΗ" art="s232_m_mustdraw"><p className="font-semibold">{!m.pid ? f(MANDATORY_STAGES.closing.mobile) : mine ? f(MANDATORY_STAGES.drawn.mobileMine) : fillAll(MANDATORY_STAGES.drawn.mobileOthers, { name: nameOf(m.pid), continent })}</p></Box>);
  } else if (wl?.reason === 'mandatory' && wl.done && now - (wl.doneAt || 0) < 15000) {
    out.push(<Box key="mdone" kicker="✓ ΠΟΙΝΗ ΚΑΤΑΧΩΡΗΘΗΚΕ" tone="#0F2A1A" art="s232_m_penalty"><p>{MANDATORY_STAGES.done.mobile}</p></Box>);
  }

  const an = cg.announce;
  if (an && now - an.at < 60000 && an.kind !== 'arrestwheel') {
    const mine = an.pid === me.id;
    const T = an.kind === 'warrant' ? WARRANT_TEXT : an.kind === 'wanted' ? WANTED_TEXT : MOST_WANTED_TEXT;
    out.push(<Box key="ann" art="s232_m_wanted" kicker={an.kind === 'mostwanted' ? '🎯 ΚΑΤΑΖΗΤΟΥΜΕΝΗ' : an.kind === 'wanted' ? '⭐ ΕΠΙΠΕΔΟ ΚΑΤΑΔΙΩΞΗΣ' : '🚨 ΕΝΤΑΛΜΑ'}><p className="font-semibold">{fillAll(mine ? T.mobileMine : T.mobileOthers, { name: nameOf(an.pid), continent, level: an.level ?? '' })}</p></Box>);
  }

  if (cg.chair?.pid === me.id && (cg.chair.active || now - (cg.chair.outAt || 0) < 20000)) {
    out.push(<Box key="chair" kicker="🪑 ΚΑΡΕΚΛΑ ΑΝΑΚΡΙΣΗΣ" art="s232_m_interrog"><p className="font-semibold">{!cg.chair.active ? CHAIR_TEXT.mobileExit : now - cg.chair.at < 15000 ? CHAIR_TEXT.mobileEnter : CHAIR_TEXT.mobileLocked}</p></Box>);
  }

  if (cg.game === 'tod' && cg.tod?.pid === me.id) {
    const t = cg.tod;
    out.push(
      <Box key="tod" kicker="🎭 1ο ΠΑΙΧΝΙΔΙ · ΘΑΡΡΟΣ Ή ΑΛΗΘΕΙΑ" tone="#241A14">
        {!t.choice ? (
          <>
            <p className="mb-3 font-semibold">{TOD_TEXT.mobileChoose}</p>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className={`${big} bg-[color:var(--pg-f7e3a8,#F7E3A8)] text-black`} onClick={() => sendAction('cg_tod', { value: 'truth' })}>ΑΛΗΘΕΙΑ</button>
              <button type="button" className={`${big} bg-[var(--dot-red,#FF3B5C)]`} onClick={() => sendAction('cg_tod', { value: 'dare' })}>ΘΑΡΡΟΣ</button>
            </div>
          </>
        ) : (
          <>
            <p className="font-semibold">{t.result === 'wrong' ? TOD_TEXT.mobileWrong : t.result === 'refuse' ? TOD_TEXT.mobileRefuse : t.choice === 'truth' ? TOD_TEXT.mobileTruth : TOD_TEXT.mobileDare}</p>
            {t.cardTitle && deckPhoto('VILLA_NAIL_CARDS', t.cardId) && <img src={deckPhoto('VILLA_NAIL_CARDS', t.cardId)} alt="" className="mt-2 w-full rounded-2xl object-cover" style={{ aspectRatio: '16 / 9' }} />}
            {t.cardTitle && <div className="mt-2 rounded-2xl bg-black/40 p-3"><div className="text-xs font-bold uppercase tracking-widest text-[color:var(--pg-e8c26b,#E8C26B)]">ΔΙΑΤΑΓΗ · {t.cardTitle}</div><div className="font-semibold">{t.cardText}</div></div>}
          </>
        )}
      </Box>,
    );
  }

  if (cg.game === 'guess' && cg.guess?.pid === me.id && !cg.guess.result) {
    out.push(<Box key="guess" kicker="🙈 3ο ΠΑΙΧΝΙΔΙ · ΜΑΝΤΕΨΕ ΤΙ ΕΙΝΑΙ" art="s232_m_guess"><p className="font-semibold">{GUESS_TEXT.mobile}</p></Box>);
  }

  // 15.5.0 · Girls' Games: ψήφος/απάντηση από το κινητό
  if (cg.game === 'gg' && cg.gg) out.push(<Box key="gg" kicker="💃 ΠΑΙΧΝΙΔΙΑ ΓΙΑ ΚΟΡΙΤΣΙΑ" art="s232_m_girls"><GirlsGamesMobile gg={cg.gg} me={me} players={players} sendAction={sendAction} /></Box>);

  const d = cg.game === 'dond' ? cg.dond : null;
  if (d) {
    const mine = d.pid === me.id;
    const won = d.status === 'won';
    let text = mine ? (d.status === 'pick' ? DOND_TEXT.mobilePick : d.status === 'open' ? DOND_TEXT.mobileTurn : d.status === 'offer' ? DOND_TEXT.mobileOffer : d.status === 'deal' ? DOND_TEXT.mobileDeal : '') : '';
    if (mine && d.decision === 'nodeal' && d.status === 'open' && now - (d.decidedAt || 0) < 15000) text = DOND_TEXT.mobileNoDeal;
    if (mine && wl && !wl.done && wl.reason === 'dond' && wl.pid === me.id) text = now - wl.at < 4500 ? DOND_TEXT.mobileTrap : DOND_TEXT.mobileTrapActive;
    if (won) text = fillAll(DOND_TEXT.mobileWin, { name: nameOf(d.prizePid) });
    if (d.status === 'lost') text = DOND_TEXT.mobileEnd;
    if (text || mine || (d.dp?.type === 'team' && d.status === 'offer')) {
      out.push(
        <Box key="dond" kicker="💼 4ο ΠΑΙΧΝΙΔΙ · DEAL OR NO DEAL" tone="#2A2112" art="s232_m_dond">
          {text && <p className="mb-2 font-semibold">{text}</p>}
          {/* 20.3.4 · Προσωπική οθόνη: η δική μου βαλίτσα, ιστορικό προσφορών και τελική σύγκριση */}
          {mine && cinemaOn('deal3d') && d.myBox && <p className="mb-2 text-sm">💼 Η βαλίτσα σου: <b>{d.myBox}</b> · Γύρος {Math.min((d.round || 0) + 1, 5)}</p>}
          {cinemaOn('deal3d') && (mine || d.dp?.type !== 'secret') && <OfferHistory d={d} compact />}
          {cinemaOn('deal3d') && ['revealed', 'won', 'lost', 'deal'].includes(d.status) && <DealVerdict d={d} compact />}
          {mine && ['pick', 'open'].includes(d.status) && (
            <div className="grid grid-cols-4 gap-2">
              {d.boxes.map((b) => (
                // 16.2.1 · ίδια εμφάνιση με την TV: σκούρο κουτί με χρυσό νούμερο · δικό σου = χρυσό «ΔΙΚΟ ΣΟΥ» · ανοιχτό = τι είχε μέσα
                <button key={b.no} type="button" disabled={b.open || (d.status === 'open' && b.no === d.myBox)} onClick={() => sendAction('cg_dond_box', { value: b.no })}
                  className="flex h-16 flex-col items-center justify-center rounded-xl px-1 text-center font-black leading-tight disabled:opacity-100"
                  style={{ opacity: 1, ...(b.no === d.myBox
                    ? { background: 'linear-gradient(180deg,var(--pg-fff1c4,#FFF1C4),var(--pg-e8c26b,#E8C26B) 50%,#A87A22)', color: '#1a1206', boxShadow: '0 0 18px rgba(232,194,107,.6)' }
                    : b.open
                      ? { background: 'rgba(10,9,13,.8)', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.18)', color: b.kind === 'trap' ? '#FF6B7F' : b.kind === 'big' ? '#5CF08F' : '#F7E3A8' }
                      : { background: 'linear-gradient(180deg,#2b2733,#0d0c10)', boxShadow: 'inset 0 0 0 1.5px #C99B2E', color: '#F7E3A8' }) }}>
                  {b.open
                    ? <span className="line-clamp-3 text-[10px]">{(d.dp ? DP.caseLabel(b, d) : b.label) || '✕'}</span>
                    : <><span className="text-xl">{b.no}</span>{b.no === d.myBox && <span className="text-[9px] tracking-[0.12em]">ΔΙΚΟ ΣΟΥ</span>}</>}
                </button>
              ))}
            </div>
          )}
          {d.dp && <DealPlusMobile d={d} mine={mine} sendAction={sendAction} />}
          {mine && d.status === 'offer' && !d.dp?.pending && d.dp?.type !== 'team' && (() => {
            const sent = dondSent && dondSent.offerAt === d.offerAt ? dondSent.value : null;
            const left = dondOfferLeft(d, now);
            const decide = (value) => { if (sent) return; setDondSent({ offerAt: d.offerAt, value }); sendAction('cg_dond', { value }); };
            return (
              <>
                <div className="mb-2 flex items-center justify-between gap-2 rounded-2xl bg-black/40 p-3">
                  <span className="text-lg font-black text-[color:var(--pg-f7e3a8,#F7E3A8)]">☎️ {d.offer}</span>
                  {left != null && <span className="show-led shrink-0 text-2xl">{left}″</span>}
                </div>
                <div className="relative grid grid-cols-2 gap-2">
                  <button type="button" disabled={!!sent} className={`${big} bg-[#30D158] text-black disabled:opacity-40`} onClick={() => decide('deal')}>ΣΥΜΦΩΝΙΑ</button>
                  <button type="button" disabled={!!sent} className={`${big} bg-[var(--dot-red,#FF3B5C)] disabled:opacity-40`} onClick={() => decide('nodeal')}>ΟΧΙ ΣΥΜΦΩΝΙΑ</button>
                  {d.dp && ['double', 'mystery', 'exchange'].includes(d.dp.type) && <button type="button" disabled={!!sent} className={`${big} col-span-2 bg-[#8E6B1F] disabled:opacity-40`} onClick={() => decide(d.dp.type === 'double' ? 'deal2' : d.dp.type === 'mystery' ? 'mystery' : 'swap')}>{d.dp.type === 'double' ? `ΣΥΜΦΩΝΙΑ 2: ${d.offer2 || ''}` : d.dp.type === 'mystery' ? '❓ ΚΛΕΙΣΤΗ ΒΑΛΙΤΣΑ' : '🔄 ΑΛΛΑΓΗ ΒΑΛΙΤΣΑΣ'}</button>}
                  {sent && (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                      <span className="rotate-[-8deg] rounded-xl border-4 px-3 py-1 text-xl font-black" style={{ color: sent === 'deal' ? '#5CF08F' : '#FF6B7F', borderColor: 'currentColor', background: 'rgba(0,0,0,.55)' }}>🔒 {sent === 'deal' ? 'ΣΥΜΦΩΝΙΑ' : 'ΟΧΙ ΣΥΜΦΩΝΙΑ'}</span>
                    </div>
                  )}
                </div>
                <p className="mt-2 text-xs text-white/60">{sent ? 'Η απόφασή σου κλείδωσε και στάλθηκε στην TV.' : DOND_TEXT.mobileDecide}</p>
              </>
            );
          })()}
        </Box>,
      );
    }
  }
  return out.length ? <div className="space-y-3">{out}</div> : null;
}

// 20.1.0 · DEAL Signature Edition στο κινητό: γρίφος, ανταλλαγή, ψήφος ομάδας, τελική επιλογή.
function DealPlusMobile({ d, mine, sendAction }) {
  const [answer, setAnswer] = useState('');
  const [voted, setVoted] = useState(null);
  const p = d.dp.pending;
  const big = 'rounded-2xl px-3 py-4 text-base font-black';
  return (
    <div className="mb-2 space-y-2">
      <p className="text-xs tracking-[0.12em] text-[color:var(--pg-f7e3a8,#F7E3A8)]">✦ {DP.DEAL_TYPES[d.dp.type][0].toUpperCase()}{d.dp.keys > 0 && ` · 🗝 ${d.dp.keys}`}</p>
      {mine && p && ['unlock', 'escape'].includes(p.kind) && (
        <form className="space-y-2 rounded-2xl bg-black/40 p-3" onSubmit={(e) => { e.preventDefault(); if (answer.trim()) { sendAction('cg_dp_answer', { value: answer.trim() }); setAnswer(''); } }}>
          <p className="font-bold">{p.kind === 'unlock' ? `🔐 Κλειδωμένη βαλίτσα ${p.no}` : '🔐 Λύσε τον γρίφο για να δεχτείς'}</p>
          <p className="text-lg font-black">{p.q}</p>
          <input className="ui-input w-full" value={answer} onChange={(e) => setAnswer(e.target.value)} aria-label="Απάντηση" placeholder="Απάντηση…" />
          <button type="submit" className={`${big} w-full bg-[#30D158] text-black`}>ΑΠΑΝΤΗΣΗ</button>
        </form>
      )}
      {mine && p && ['swap', 'exchange'].includes(p.kind) && (
        <div className="space-y-2 rounded-2xl bg-black/40 p-3">
          <p className="font-bold">🔄 Θέλεις να αλλάξεις τη βαλίτσα σου ({d.myBox});</p>
          <div className="grid grid-cols-4 gap-2">
            {d.boxes.filter((b) => !b.open && b.no !== d.myBox).map((b) => <button key={b.no} type="button" className="h-12 rounded-xl bg-[#2b2733] font-black text-[#F7E3A8]" onClick={() => sendAction('cg_dp_swap', { value: b.no })}>{b.no}</button>)}
          </div>
          <button type="button" className={`${big} w-full bg-white/10`} onClick={() => sendAction('cg_dp_swap', { value: 0 })}>Κρατάω τη δική μου</button>
        </div>
      )}
      {d.dp.type === 'team' && d.status === 'offer' && (
        <div className="space-y-2 rounded-2xl bg-black/40 p-3">
          <p className="font-bold">👥 Η ομάδα αποφασίζει: ☎️ {d.offer}</p>
          {voted === d.offerAt ? <p className="text-sm">🔒 Η ψήφος σου στάλθηκε.</p> : (
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className={`${big} bg-[#30D158] text-black`} onClick={() => { setVoted(d.offerAt); sendAction('cg_dp_vote', { value: 'deal' }); }}>ΣΥΜΦΩΝΙΑ</button>
              <button type="button" className={`${big} bg-[var(--dot-red,#FF3B5C)]`} onClick={() => { setVoted(d.offerAt); sendAction('cg_dp_vote', { value: 'nodeal' }); }}>ΟΧΙ</button>
            </div>
          )}
        </div>
      )}
      {mine && d.dp.type === 'final' && d.status === 'final' && d.dp.finalOptions?.length > 0 && (
        <div className="space-y-2 rounded-2xl bg-black/40 p-3">
          <p className="font-bold">🏁 THE FINAL DEAL</p>
          {d.dp.finalOptions.map((o, i) => <button key={i} type="button" className={`${big} w-full bg-[#8E6B1F]`} onClick={() => sendAction('cg_dp_final', { value: i })}>{o}</button>)}
        </div>
      )}
    </div>
  );
}
