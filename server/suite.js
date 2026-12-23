// Συντονισμός βραδιάς. Μία έξοδος στον χώρο, ανεξάρτητες δοκιμές και προετοιμασία.
import crypto from 'node:crypto';
import { pool } from './db.js';
import { requireAdmin } from './auth.js';
import { holdClocks } from './holdClocks.js';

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


  r.post('/suite/stop',requireAdmin,tx(async(db,out,req)=>{
    const code=norm(req.body.code);
    if(!code||code!==await codeOf(db)) bad('Άλλαξε η ζωντανή μετάδοση.');
    const {rows}=await db.query(`SELECT * FROM records WHERE ${byCode} FOR UPDATE`,[code]);
    const row=rows[0], state=row?.data.state;
    if(!state||state.rehearsal) bad('Δεν υπάρχει ενεργή παρτίδα.');
    const before=structuredClone(state);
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
    await patch(db,out,row.id,{state:holdClocks(before,state)});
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
    // Η βραδιά που διάλεξε το Admin στην αίτηση.
    let date=p.calendarDate||'';
    if(!date&&p.sourceIntakeId) date=(await db.query("SELECT data->>'calendarDate' AS d FROM records WHERE id=$1 AND entity IN ('PajamaIntake','VIPInvitationSubmission')",[p.sourceIntakeId])).rows[0]?.d||'';
    const ev={status:'prep',date};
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
    // Δεν έρχεται: η θέση ελευθερώνεται. Από την αναμονή εγκρίνει το Admin.
    const d=await patch(db,out,cur.row.id,{rsvpStatus:'declined',rsvpAt:Date.now(),approved:false,approvalStatus:'declined',checkedInAt:null});
    if(cur.p.sourceIntakeId) {
      const {rows:srcRows}=await db.query("SELECT id FROM records WHERE id=$1 AND entity IN ('PajamaIntake','VIPInvitationSubmission') FOR UPDATE",[cur.p.sourceIntakeId]);
      if(srcRows[0]) await patch(db,out,srcRows[0].id,{approved:false,approvalStatus:'declined'});
    }
    return rsvpView({p:d,ev:cur.ev});
  }));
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
    delete body.dotEventId;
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
        if(!data?.approved || used.has(ref) || data.rehearsal || data.rejected || data.approvalStatus==='rejected') bad('Άλλαξε η λίστα συμμετοχών. Ανανέωσε το Tablet.');
        used.add(ref);
        body.participantRefs[p.id]=ref;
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
    if(publishLive) await markLive(db,out,code);
    return session;
  });

  const remove=tx(async(db,out,req)=>{
    const {rows}=await db.query("DELETE FROM records WHERE entity='GameSession' AND id=$1 RETURNING *",[req.params.id]);
    if(!rows[0]) bad('Δεν βρέθηκε η παρτίδα.',404);
    await disconnectSession(db,out,record(rows[0]));
    return {success:true};
  });
  return {start,remove,switchSession};
}

export async function disconnectSession(db,out,session){
  const code=session.sessionCode;
  out.push(['GameSession',{type:'delete',id:session.id,data:{id:session.id,sessionCode:code}}]);
  if(await codeOf(db)===code) await markLive(db,out,'');
}
export {lock as lockSuite};
