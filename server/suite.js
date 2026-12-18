// Συντονισμός βραδιάς. Μία έξοδος στον χώρο, ανεξάρτητες δοκιμές και προετοιμασία.
import crypto from 'node:crypto';
import { vipProfileOf } from './vipProfile.js'; // 11.2.0
import { pool } from './db.js';
import { requireAdmin } from './auth.js';

const norm = v => String(v ?? '').trim().toUpperCase();
const lock = client => client.query('SELECT pg_advisory_xact_lock(81090417)');
const bad = (error, status = 409) => { throw Object.assign(new Error(error), { suiteStatus: status }); };
const open = event => ['prep','arrival'].includes(event?.status);
const record = row => ({ ...row.data, id: row.id, created_date: row.created_date, updated_date: row.updated_date, created_by: row.created_by });
const liveKey = "entity='AppSetting' AND data->>'key'='active_session'";
const byCode = "entity='GameSession' AND data->>'sessionCode'=$1";
const codeOf = async (client) => norm((await client.query(`SELECT data->>'value' AS code FROM records WHERE ${liveKey} ORDER BY updated_date DESC, id LIMIT 1`)).rows[0]?.code);
const change = (out, row, type='update') => {
  const data = record(row);
  out.push([row.entity,{ type, id:row.id, data }]);
  return data;
};
async function patch(db, out, id, fields) {
  const { rows } = await db.query('UPDATE records SET data=data||$2::jsonb, updated_date=now() WHERE id=$1 RETURNING *',[id, JSON.stringify(fields)]);
  return change(out, rows[0]);
}
async function add(db, out, entity, fields, author) {
  const {rows} = await db.query('INSERT INTO records (id,entity,data,created_by) VALUES($1,$2,$3,$4) RETURNING *',[crypto.randomUUID(),entity,JSON.stringify(fields),author||null]);
  return change(out,rows[0],'create');
}
async function markLive(db, out, value) {
  const {rows} = await db.query(`SELECT id FROM records WHERE ${liveKey} ORDER BY updated_date DESC,id FOR UPDATE`);
  if (!rows.length) return add(db,out,'AppSetting',{key:'active_session',value});
  // Συμβατότητα με παλιές βάσεις που έχουν παραπάνω από μία εγγραφές.
  for(const row of rows.slice(1)) await db.query("UPDATE records SET data=data||$2::jsonb WHERE id=$1",[row.id,JSON.stringify({value})]);
  return patch(db,out,rows[0].id,{value});
}
export async function activeCode() {
  const {rows} = await pool.query(`SELECT data->>'sessionCode' AS code FROM records WHERE entity='GameSession'
    AND data->>'sessionCode'=(SELECT data->>'value' FROM records WHERE ${liveKey} ORDER BY updated_date DESC,id LIMIT 1)
    AND (data#>>'{state,rehearsal}') IS DISTINCT FROM 'true' LIMIT 1`);
  return rows[0]?.code||'';
}
// 10.0.1 · Τι δείχνουν οι οθόνες χωρίς κωδικό: η αληθινή βραδιά, αλλιώς η πρόβα που στάλθηκε στην τηλεόραση.
export async function screenCode() {
  const code=await activeCode();
  if(code) return {code,rehearsal:false};
  const {rows}=await pool.query(`SELECT g.data->>'sessionCode' AS code FROM records s JOIN records g ON g.entity='GameSession'
    AND g.data->>'sessionCode'=s.data->>'value' AND (g.data#>>'{state,rehearsal}')='true'
    WHERE s.entity='AppSetting' AND s.data->>'key'='rehearsal_screen' ORDER BY s.updated_date DESC LIMIT 1`);
  return rows[0]?.code ? {code:rows[0].code,rehearsal:true} : {code:'',rehearsal:false};
}
export async function resolveEvent(db, input) {
  const id=String(input.dotEventId||'').trim(), room=norm(input.roomCode);
  if(!id && !room) return null;
  const {rows} = await db.query(`SELECT * FROM records WHERE entity='DotEvent' AND ($1='' OR id=$1) AND ($2='' OR data->>'room_code'=$2) LIMIT 2 FOR SHARE`,[id,room]);
  if(rows.length!==1 || !open(rows[0].data)) bad('Η διοργάνωση δεν βρέθηκε ή δεν δέχεται πλέον συμμετοχές.');
  const ev=record(rows[0]);
  return {dotEventId:ev.id,roomCode:ev.room_code,eventTitle:ev.title,eventType:ev.type,calendarDate:ev.date||'',sessionCode:''};
}
export function eventSettings(body) {
  const date=String(body.date||'');
  if (date && (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(date) || !Number.isFinite(Date.parse(date)))) bad('Έλεγξε την ημερομηνία.',400);
  const seats=Number(body.seats||0);
  if (!Number.isInteger(seats)||seats<0||seats>10 || (seats>0 && seats<3)) bad('Επίλεξε 3 έως 10 θέσεις.',400);
  if(body.published===true&&(!date||!seats)) bad('Για δημοσίευση συμπλήρωσε ημερομηνία και θέσεις.',400);
  return {date,seats,published:body.published===true};
}
export const seatCount = async (db,id) => (await db.query(`SELECT count(*)::int AS n FROM records
    WHERE entity='PlayerIntake' AND data->>'dotEventId'=$1 AND data->>'approved'='true'`,[id])).rows[0].n;

export async function checkApproval(db, source, approving) {
  if(!source.dotEventId) return;
  const ev=(await db.query("SELECT data FROM records WHERE entity='DotEvent' AND id=$1 FOR UPDATE",[source.dotEventId])).rows[0]?.data;
  if(!open(ev)) bad('Η λίστα της διοργάνωσης έχει κλειδώσει.');
  if(approving && !source.approved && ev.seats && (await seatCount(db,source.dotEventId))>=ev.seats) bad('Δεν υπάρχουν άλλες διαθέσιμες θέσεις.');
}

export function suiteRoutes(r, broadcast) {
  const tx = fn => async(req,res,next)=>{
    const db=await pool.connect(), out=[];
    try {
      await db.query('BEGIN');
      await lock(db);
      const result=await fn(db,out,req);
      await db.query('COMMIT');
      for(const args of out) broadcast(...args);
      res.json(result);
    } catch(err) {
      await db.query('ROLLBACK').catch(()=>{});
      if(err.suiteStatus) return res.status(err.suiteStatus).json({error:err.message});
      next(err);
    } finally {db.release();}
  };
  // 10.0.1 · 📺 Πρόβα στην τηλεόραση: όταν ΔΕΝ παίζει αληθινή βραδιά, οι οθόνες χωρίς κωδικό (TV, TV 2, TV 3, κινητά)
  // δείχνουν την πρόβα που διάλεξε το Admin. Η αληθινή βραδιά έχει πάντα προτεραιότητα.
  r.get('/suite/live', async (_req,res)=>{
    res.set('Cache-Control','no-store').json(await screenCode());
  });
  // 11.2.0 · Είσοδος κινητού: αν παίζεται αληθινή βραδιά και πόσες παίκτριες είναι μέσα (μόνο αριθμός, χωρίς ονόματα).
  r.get('/suite/entry', async (_req,res,next)=>{
    try{
      const code=await activeCode();
      if(!code) return res.set('Cache-Control','no-store').json({live:false,players:0});
      const {rows}=await pool.query(`SELECT CASE WHEN jsonb_typeof(data#>'{state,players}')='array' THEN jsonb_array_length(data#>'{state,players}') ELSE 0 END AS n FROM records WHERE ${byCode} LIMIT 1`,[code]);
      res.set('Cache-Control','no-store').json({live:true,players:Number(rows[0]?.n)||0});
    }catch(err){next(err);}
  });
  r.post('/suite/rehearsal-screen',requireAdmin,tx(async(db,out,req)=>{
    const code=norm(req.body.code);
    if(code){
      const g=(await db.query(`SELECT data FROM records WHERE ${byCode}`,[code])).rows[0]?.data;
      if(!g?.state?.rehearsal) bad('Μόνο πρόβα.');
    }
    const {rows}=await db.query("SELECT id FROM records WHERE entity='AppSetting' AND data->>'key'='rehearsal_screen' ORDER BY updated_date DESC FOR UPDATE");
    if(!rows.length) await add(db,out,'AppSetting',{key:'rehearsal_screen',value:code});
    else await patch(db,out,rows[0].id,{value:code});
    return {code};
  }));
  r.get('/suite/calendar',async (_req,res)=>{
    const {rows}=await pool.query(`SELECT e.data->>'room_code' AS "roomCode",e.data->>'date' AS date, e.data->>'title' AS title,
      (e.data->>'seats')::int AS seats, count(p.id)::int AS booked FROM records e LEFT JOIN records p ON
      p.entity='PlayerIntake' AND p.data->>'dotEventId'=e.id AND p.data->>'approved'='true'
      WHERE e.entity='DotEvent' AND e.data->>'published'='true' AND e.data->>'status' IN ('arrival','prep')
      GROUP BY e.id ORDER BY e.data->>'date'`);
    res.set('Cache-Control','no-store').json({items:rows});
  });
  const switchSession=tx(async(db,out,req)=>{
    const old=await codeOf(db), code=norm(req.body.code??req.body.value);
    if('expected' in req.body && old!==norm(req.body.expected)) bad('Η ενεργή παρτίδα άλλαξε. Έλεγξε ξανά την κονσόλα.');
    if(code){
      const session=(await db.query(`SELECT data FROM records WHERE ${byCode} FOR UPDATE`,[code])).rows[0]?.data;
      if(!session||session.state?.rehearsal) bad('Μη διαθέσιμη παρτίδα ή ιδιωτική πρόβα.');
    }
    return markLive(db,out,code);
  });
  r.post('/suite/live',requireAdmin,switchSession);

  r.post('/suite/assign',requireAdmin,tx(async(db,out,req)=>{
    const {intakeId,dotEventId}=req.body;
    if(!dotEventId) bad('Επίλεξε διοργάνωση.',400);
    const link=await resolveEvent(db,{dotEventId});
    const {rows}=await db.query("SELECT * FROM records WHERE id=$1 AND entity IN ('PajamaIntake','PlayerIntake') FOR UPDATE",[intakeId]);
    const src=rows[0]?.data;
    if(!src||src.approved||src.rehearsal||src.dotEventId||src.sessionCode||src.roomCode||src.sourceIntakeId) bad('Μόνο εκκρεμείς αιτήσεις χωρίς διοργάνωση μπορούν να συνδεθούν.');
    return patch(db,out,intakeId,link);
  }));

  r.post('/suite/stop',requireAdmin,tx(async(db,out,req)=>{
    const code=norm(req.body.code);
    if(!code||code!==await codeOf(db)) bad('Άλλαξε η ζωντανή μετάδοση.');
    const {rows}=await db.query(`SELECT * FROM records WHERE ${byCode} FOR UPDATE`,[code]);
    const row=rows[0], state=row?.data.state;
    if(!state||state.rehearsal) bad('Δεν υπάρχει ενεργή παρτίδα.');
    if(req.body.resume===true){
      if(!state.suiteStop || state.suiteStop.at!==req.body.at) bad('Έλεγξε την πιο πρόσφατη παύση.');
      state.muteAll=state.suiteStop.mute;
      state.stopActive=state.suiteStop.stopped;
      if(state.suiteStop.ownsClock && !state.mg?.stop && !state.stopActive){
        state.gamePausedMs=Number(state.gamePausedMs||0)+Math.max(0,Date.now()-state.suiteStop.at);
        state.gamePausedAt=null;
      }
      delete state.suiteStop;
    }else if(!state.suiteStop){
      state.suiteStop={at:Date.now(),mute:!!state.muteAll,stopped:!!state.stopActive,ownsClock:!state.gamePausedAt&&!state.stopActive&&!state.mg?.stop};
      if(state.suiteStop.ownsClock) state.gamePausedAt=state.suiteStop.at;
      state.stopActive=true;state.muteAll=true;
    }
    await patch(db,out,row.id,{state});
    return {ok:true};
  }));

  // 10.0.0 · 🚪 Check-in στην πόρτα: σημειώνει ότι ήρθε· αν παίζει ήδη η παρτίδα της, η TV λέει «ΚΑΛΩΣ ΗΡΘΕΣ» (🤖 Είσοδος).
  async function doCheckin(db,out,id,on){
    const {rows}=await db.query("SELECT * FROM records WHERE id=$1 AND entity='PlayerIntake' FOR UPDATE",[id]);
    const src=rows[0]?.data;
    if(!src?.approved) bad('Check-in μόνο για εγκεκριμένες συμμετοχές.');
    const data=await patch(db,out,id,{checkedInAt:on?Date.now():null});
    if(on && src.sessionCode){
      const g=(await db.query(`SELECT * FROM records WHERE ${byCode} FOR UPDATE`,[norm(src.sessionCode)])).rows[0];
      const state=g?.data.state, refs=g?.data.participantRefs||{};
      const pid=Object.keys(refs).find(k=>refs[k]===id);
      if(state && !state.rehearsal && pid && state.autoDir?.entry!==false){
        await patch(db,out,g.id,{state:{...state,entry:{pid,at:Date.now()}}});
      }
    }
    return data;
  }
  r.post('/suite/checkin',requireAdmin,tx(async(db,out,req)=>doCheckin(db,out,String(req.body.id||''),req.body.on!==false)));
  // 11.0.0 · 📷 Check-in με QR: το QR της παίκτριας (σελίδα επιβεβαίωσης) σκανάρεται στην πόρτα.
  r.post('/suite/checkin-token',requireAdmin,tx(async(db,out,req)=>{
    const token=String(req.body.token||'').trim();
    if(!/^[A-Za-z0-9_-]{16,64}$/.test(token)) bad('Άγνωστο QR.',400);
    const {rows}=await db.query("SELECT id,data FROM records WHERE entity='PlayerIntake' AND data->>'rsvpToken'=$1 LIMIT 1",[token]);
    if(!rows[0]) bad('Άγνωστο QR.',404);
    if(rows[0].data.checkedInAt) return {...record({...rows[0],created_date:null,updated_date:null,created_by:null}),already:true};
    return doCheckin(db,out,rows[0].id,true);
  }));
  // 11.0.0 · ✉️ Επιβεβαίωση συμμετοχής: σύνδεσμος «Έρχομαι / Δεν έρχομαι» για κάθε εγκεκριμένη.
  r.post('/suite/rsvp-link',requireAdmin,tx(async(db,out,req)=>{
    const id=String(req.body.id||'');
    const {rows}=await db.query("SELECT * FROM records WHERE id=$1 AND entity='PlayerIntake' FOR UPDATE",[id]);
    const src=rows[0]?.data;
    if(!src?.approved) bad('Μόνο για εγκεκριμένες.');
    if(src.rsvpToken) return {token:src.rsvpToken};
    const token=crypto.randomBytes(18).toString('base64url');
    await patch(db,out,id,{rsvpToken:token});
    return {token};
  }));
  const rsvpOf=async(db,token,lockRow=false)=>{
    if(!/^[A-Za-z0-9_-]{16,64}$/.test(String(token||''))) bad('Ο σύνδεσμος δεν ισχύει.',404);
    const {rows}=await db.query(`SELECT * FROM records WHERE entity='PlayerIntake' AND data->>'rsvpToken'=$1 LIMIT 1 ${lockRow?'FOR UPDATE':''}`,[token]);
    if(!rows[0]) bad('Ο σύνδεσμος δεν ισχύει.',404);
    const p=rows[0].data;
    const ev=p.dotEventId?(await db.query("SELECT data FROM records WHERE entity='DotEvent' AND id=$1",[p.dotEventId])).rows[0]?.data:null;
    return {row:rows[0],p,ev};
  };
  const rsvpView=({p,ev})=>({name:p.name||'',event:ev?.title||p.eventTitle||'DEAL OF TEMPATIONS',date:ev?.date||'',room:ev?.room_code||'',
    status:p.rsvpStatus||(p.approved?'pending':'declined'),checkedIn:!!p.checkedInAt,open:open(ev||{status:'prep'})});
  r.get('/suite/rsvp/:token',async(req,res,next)=>{
    try{res.set('Cache-Control','no-store').json(rsvpView(await rsvpOf(pool,req.params.token)));}
    catch(err){if(err.suiteStatus)return res.status(err.suiteStatus).json({error:err.message});next(err);}
  });
  r.post('/suite/rsvp/:token',tx(async(db,out,req)=>{
    const answer=req.body.answer==='no'?'no':req.body.answer==='yes'?'yes':'';
    if(!answer) bad('Διάλεξε απάντηση.',400);
    const cur=await rsvpOf(db,req.params.token,true);
    if(!open(cur.ev||{status:'prep'})) bad('Η βραδιά έχει ήδη ξεκινήσει ή κλείσει.');
    if(cur.p.rsvpStatus==='declined') bad('Έχεις ήδη δηλώσει ότι δεν έρχεσαι.');
    if(answer==='yes'){ const d=await patch(db,out,cur.row.id,{rsvpStatus:'confirmed',rsvpAt:Date.now()}); return rsvpView({p:d,ev:cur.ev}); }
    // Δεν έρχεται: η θέση ελευθερώνεται και ανεβαίνει η πρώτη της λίστας αναμονής.
    const d=await patch(db,out,cur.row.id,{rsvpStatus:'declined',rsvpAt:Date.now(),approved:false,approvalStatus:'declined',checkedInAt:null});
    if(cur.p.sourceIntakeId) {
      const {rows:srcRows}=await db.query("SELECT id FROM records WHERE id=$1 AND entity IN ('PajamaIntake','VIPInvitationSubmission') FOR UPDATE",[cur.p.sourceIntakeId]);
      if(srcRows[0]) await patch(db,out,srcRows[0].id,{approved:false,approvalStatus:'declined'});
    }
    if(cur.p.dotEventId) await promote(db,out,cur.p.dotEventId);
    return rsvpView({p:d,ev:cur.ev});
  }));
  // Η πρώτη της λίστας αναμονής (η παλαιότερη) εγκρίνεται αυτόματα, αν υπάρχει θέση.
  async function promote(db,out,eventId){
    const ev=(await db.query("SELECT data FROM records WHERE entity='DotEvent' AND id=$1 FOR UPDATE",[eventId])).rows[0]?.data;
    if(!open(ev)) return null;
    if(ev.seats && (await seatCount(db,eventId))>=ev.seats) return null;
    const {rows}=await db.query(`SELECT * FROM records WHERE entity IN ('PajamaIntake','PlayerIntake','VIPInvitationSubmission') AND data->>'dotEventId'=$1
      AND (data->>'waitlistAt') IS NOT NULL AND data->>'waitlistAt'<>'null' AND (data->>'approved') IS DISTINCT FROM 'true'
      AND (data->>'rehearsal') IS DISTINCT FROM 'true' ORDER BY (data->>'waitlistAt')::bigint LIMIT 1 FOR UPDATE`,[eventId]);
    const w=rows[0]; if(!w) return null;
    const approvedDate=new Date().toISOString();
    const stamp={approved:true,approvalStatus:'approved',approvedDate,waitlistAt:null,promotedAt:Date.now()};
    if(w.entity==='PlayerIntake') return patch(db,out,w.id,stamp);
    // 11.2.0 · VIP αίτηση: ίδιο προφίλ με την έγκριση από το Admin
    if(w.entity==='VIPInvitationSubmission'){
      const inv=(await db.query("SELECT data FROM records WHERE id=$1 AND entity='VIPInvitation' LIMIT 1",[w.data.invitationId])).rows[0]?.data;
      if(!inv) return null;
      await patch(db,out,w.id,stamp);
      const vp={...vipProfileOf({...w.data,id:w.id},inv,approvedDate),promotedAt:stamp.promotedAt,waitlistAt:null};
      const vx=(await db.query("SELECT id FROM records WHERE entity='PlayerIntake' AND data->>'sourceIntakeId' IN ($1,$2) LIMIT 1 FOR UPDATE",[w.id,String(w.data.submissionId||w.id)])).rows[0];
      return vx ? patch(db,out,vx.id,vp) : add(db,out,'PlayerIntake',vp,null);
    }
    await patch(db,out,w.id,stamp);
    const profile={...w.data,sourceEntity:'PajamaIntake',sourceIntakeId:w.id,formType:w.data.formType==='modes'?'modes':'pajama',preferredModes:w.data.preferredModes||[],...stamp};
    const ex=(await db.query("SELECT id FROM records WHERE entity='PlayerIntake' AND data->>'sourceIntakeId'=$1 LIMIT 1 FOR UPDATE",[w.id])).rows[0];
    return ex ? patch(db,out,ex.id,profile) : add(db,out,'PlayerIntake',profile,null);
  }
  // 10.0.0 · ⏳ Λίστα αναμονής: όταν γεμίσουν οι θέσεις, η αίτηση μπαίνει σε αναμονή (και βγαίνει, ή εγκρίνεται όταν ελευθερωθεί θέση).
  r.post('/suite/waitlist',requireAdmin,tx(async(db,out,req)=>{
    const id=String(req.body.id||''), on=req.body.on!==false;
    const {rows}=await db.query("SELECT * FROM records WHERE id=$1 AND entity IN ('PajamaIntake','PlayerIntake','VIPInvitationSubmission') FOR UPDATE",[id]);
    const src=rows[0]?.data;
    if(!src||src.approved) bad('Μόνο εκκρεμείς αιτήσεις μπαίνουν σε αναμονή.');
    return patch(db,out,id,{waitlistAt:on?Date.now():null});
  }));

  const start=tx(async(db,out,req)=>{
    const {id:_id,created_date:_c,updated_date:_u,created_by:_b,publishLive,participantRefs={},...body}=req.body;
    const code=norm(body.sessionCode);
    if(!/^[A-Z0-9_-]{3,40}$/.test(code)||!body.state||typeof body.state!=='object'||Array.isArray(body.state)) bad('Άκυρη παρτίδα.',400);
    const duplicate=await db.query("SELECT id FROM records WHERE entity IN ('GameSession','SessionArchive') AND data->>'sessionCode'=$1 LIMIT 1",[code]);
    if(duplicate.rowCount) bad('Ο κωδικός χρησιμοποιείται. Ξαναδοκίμασε.');
    body.sessionCode=code;
    if(publishLive){
      const ps=body.state.players;
      if(!Array.isArray(ps)||ps.length<(body.mode==='deal_movie'?3:2)||ps.length>10 ||
        ps.some(p=>!p?.id || typeof p.name!=='string' || !p.name.trim()) ||
        new Set(ps.map(p=>String(p.id))).size!==ps.length ||
        new Set(ps.map(p=>p.name.trim().toLocaleLowerCase('el-GR'))).size!==ps.length ||
        !body.state.safetyProfile?.confirmedAt||typeof body.state.safetyProfile.safeWord!=='string'||
        body.state.safetyProfile.safeWord.trim().length<2) bad('Έλεγξε παίκτριες και ασφάλεια.',400);
    }
    if(body.state.rehearsal && publishLive) bad('Η πρόβα παραμένει ιδιωτική.');
    if(publishLive){
      const current=await codeOf(db);
      if(current && (await db.query(`SELECT id FROM records WHERE ${byCode} AND (data#>>'{state,rehearsal}') IS DISTINCT FROM 'true'`,[current])).rowCount)
        bad('Υπάρχει ενεργή βραδιά '+current+'. Κλείσε την πρώτα από το Tablet.');
    }
    let event=null;
    if(body.dotEventId) {
      if(!publishLive) bad('Η συνδεδεμένη διοργάνωση ξεκινά από το Tablet.');
      const {rows}=await db.query("SELECT * FROM records WHERE entity='DotEvent' AND id=$1 FOR UPDATE",[body.dotEventId]);
      if(!rows[0]||!open(rows[0].data)) bad('Η διοργάνωση έχει ήδη ξεκινήσει ή έχει κλείσει.');
      event=record(rows[0]);
      body.event={title:event.title,dotEventId:event.id,sessionCode:code,createdFrom:'game-setup',guests:[]};
      body.state.eventFormat=event.type==='villa_72h'?'h72':event.type==='villa_48h'?'h48':'quick';
      if(event.date) body.state.startAt=event.date; // 11.0.0 · αντίστροφη μέτρηση στο trailer της TV
      if(event.seats && body.state.players.length>event.seats) bad('Περισσότερες παίκτριες από τις διαθέσιμες θέσεις.');
    }
    if(publishLive) {
      const players=body.state.players||[];
      const used=new Set();
      body.participantRefs={};
      for(const p of players){
        const ref=Object.hasOwn(participantRefs||{},p.id) ? participantRefs[p.id] : null;
        delete p.intakeId;
        if(!ref){body.participantRefs[p.id]=crypto.randomUUID();continue;}
        const {rows}=await db.query("SELECT * FROM records WHERE entity='PlayerIntake' AND id=$1 FOR UPDATE",[ref]);
        const data=rows[0]?.data;
        if(!data?.approved || used.has(ref) || data.rehearsal || (data.dotEventId||'')!==(event?.id||'') || (event && data.roomCode && data.roomCode!==event.room_code)) bad('Άλλαξε η λίστα συμμετοχών. Ανανέωσε το Tablet.');
        used.add(ref);
        body.participantRefs[p.id]=ref;
        if(event) await patch(db,out,ref,{sessionCode:code});
      }
    }
    // 10.0.0 · 📜 Ιστορικό συμμετοχών: πόσες βραδιές και νίκες έχει ήδη κάθε παίκτρια (από το Αρχείο).
    // 11.2.0 · Ταιριάζει πρώτα με κινητό / email της φόρμας της (ίδια παίκτρια κι αν γράψει αλλιώς το όνομα), αλλιώς με το όνομα.
    try {
      const key=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim().toLocaleLowerCase('el-GR');
      const tel=v=>{const d=String(v||'').replace(/\D/g,'');return d.length>=8?d.slice(-10):'';};
      const mail=v=>String(v||'').trim().toLowerCase();
      const {rows:arch}=await db.query("SELECT data->'playerNames' AS names, data->>'winner' AS winner, data->'participants' AS people FROM records WHERE entity='SessionArchive' ORDER BY created_date DESC LIMIT 3000");
      const refIds=new Set(Object.values(body.participantRefs||{}).filter(Boolean));
      for(const a of arch) for(const x of (Array.isArray(a.people)?a.people:[])) if(x?.participantId) refIds.add(String(x.participantId));
      const contact=new Map();
      if(refIds.size){
        const {rows:cs}=await db.query("SELECT id, data->>'phone' AS phone, data->>'email' AS email FROM records WHERE entity='PlayerIntake' AND id = ANY($1::text[])",[[...refIds]]);
        for(const c of cs) contact.set(String(c.id),{tel:tel(c.phone),mail:mail(c.email)});
      }
      for(const p of body.state.players||[]){
        const k=key(p.name); const me=contact.get(String((body.participantRefs||{})[p.id]||''))||{};
        if(!k && !me.tel && !me.mail) continue;
        let nights=0, wins=0;
        for(const a of arch){
          const people=Array.isArray(a.people)?a.people:[];
          const hit=people.find(x=>{const c=contact.get(String(x?.participantId||''))||{};return (me.tel&&c.tel===me.tel)||(me.mail&&c.mail===me.mail);});
          const byName=Array.isArray(a.names)&&a.names.some(n=>key(n)===k);
          if(!hit && !byName) continue;
          nights++;
          const winnerName=key(a.winner);
          if(winnerName && (winnerName===k || (hit && key(hit.name)===winnerName))) wins++;
        }
        p.past={nights,wins};
      }
    } catch { /* χωρίς ιστορικό */ }
    const session=await add(db,out,'GameSession',body,req.user.email);
    if(event) await patch(db,out,event.id,{gameSessionId:session.id,gameSessionCode:code,status:'active',phase:event.type==='one_night'?'start':'day_1'});
    if(publishLive) await markLive(db,out,code);
    return session;
  });

  const remove=tx(async(db,out,req)=>{
    const {rows}=await db.query("DELETE FROM records WHERE entity='GameSession' AND id=$1 RETURNING *",[req.params.id]);
    if(!rows[0]) bad('Δεν βρέθηκε η παρτίδα.',404);
    await disconnectSession(db,out,record(rows[0]));
    return {success:true};
  });
  const addEvent=tx(async(db,out,req)=>{
    const body=req.body;
    if((await db.query("SELECT id FROM records WHERE entity='DotEvent' AND data->>'room_code'=$1",[body.room_code])).rowCount) bad('Ο κωδικός χώρου χρησιμοποιείται ήδη.');
    return add(db,out,'DotEvent',body,req.user.email);
  });
  const editEvent=tx(async(db,out,req)=>{
    const {rows}=await db.query("SELECT * FROM records WHERE entity='DotEvent' AND id=$1 FOR UPDATE",[req.params.id]);
    if(!rows.length) bad('Δεν βρέθηκε η διοργάνωση.',404);
    const ev=record(rows[0]), changes={...req.body};
    if(ev.gameSessionId && ['seats','date','published'].some(key=>key in changes && changes[key]!==ev[key])) bad('Η διοργάνωση έχει ήδη ξεκινήσει.');
    if(ev.gameSessionId && (changes.status && changes.status!==ev.status || changes.type && changes.type!==ev.type)) bad('Η κατάσταση συνδεδεμένης παρτίδας αλλάζει από το Tablet.');
    Object.assign(changes,eventSettings({...ev,...changes}));
    if(changes.seats && await seatCount(db,ev.id)>changes.seats) bad('Οι θέσεις είναι λιγότερες από τις εγκεκριμένες συμμετοχές.');
    return patch(db,out,ev.id,changes);
  });
  const removeEvent=tx(async(db,out,req)=>{
    const id=req.params.id;
    const {rows}=await db.query("SELECT * FROM records WHERE entity='DotEvent' AND id=$1 FOR UPDATE",[id]);
    if(!rows[0]) bad('Δεν βρέθηκε η διοργάνωση.',404);
    if((rows[0].data.gameSessionId && rows[0].data.status!=='completed') || (await db.query("SELECT id FROM records WHERE data->>'dotEventId'=$1 LIMIT 1",[id])).rowCount)
      bad('Η διοργάνωση έχει συνδεδεμένες εγγραφές. Διατήρησέ την στο αρχείο.');
    await db.query("DELETE FROM records WHERE entity='DotEvent' AND id=$1",[id]);
    out.push(['DotEvent',{type:'delete',id,data:{id}}]);
    return {success:true};
  });
  return { start,remove,addEvent,editEvent,switchSession,removeEvent };
}

export async function disconnectSession(db,out,session){
  const code=session.sessionCode;
  out.push(['GameSession',{type:'delete',id:session.id,data:{id:session.id,sessionCode:code}}]);
  if(session.dotEventId) {
    const {rows}=await db.query("SELECT * FROM records WHERE entity='DotEvent' AND id=$1 AND data->>'gameSessionId'=$2 FOR UPDATE",[session.dotEventId,session.id]);
    if(rows.length){
      const archive=(await db.query("SELECT id FROM records WHERE entity='SessionArchive' AND data->>'sessionCode'=$1 LIMIT 1",[code])).rows[0];
      await patch(db,out,session.dotEventId,{status:'completed',phase:'close',archiveId:archive?.id||'',published:false});
    }
  }
  if(await codeOf(db)===code) await markLive(db,out,'');
}
export {lock as lockSuite};
