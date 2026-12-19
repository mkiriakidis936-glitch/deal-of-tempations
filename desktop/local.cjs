const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const root=process.env.DOT_HOME,bin=process.env.DOT_PG_BIN;
if(!root||!bin)throw Error('Missing local runtime');
process.umask(0o077);
fs.mkdirSync(root,{recursive:true});
const db=path.join(root,'data17'),conf=path.join(root,'local.json');
const rand=()=>crypto.randomBytes(24).toString('hex');
if(!fs.existsSync(conf))fs.writeFileSync(conf,JSON.stringify({db:rand(),jwt:rand(),password:rand().slice(0,20)}),{flag:'wx',mode:0o600});
const secret=JSON.parse(fs.readFileSync(conf,'utf8'));
const port=Number(process.env.DOT_DB_PORT||55432);
const pg=(name,args)=>execFileSync(path.join(bin,name),args,{cwd:root,env:{...process.env,LC_ALL:'C'},stdio:'inherit'});
if(!fs.existsSync(path.join(db,'PG_VERSION'))){
 const pw=path.join(root,'init.pw');
 fs.writeFileSync(pw,secret.db+'\n',{mode:0o600});
 try{pg('initdb',['-D',db,'-U','postgres','-A','scram-sha-256','--pwfile='+pw,'--locale=C','-E','UTF8']);}finally{fs.unlinkSync(pw);}
}
const ctl=(...args)=>pg('pg_ctl',['-D',db,'-w',...args]);
ctl('-o',"-h 127.0.0.1 -p "+port+" -k ''",'-l',path.join(root,'postgres.log'),'start');
process.on('exit',()=>{try{ctl('-m','fast','stop');}catch{}});
Object.assign(process.env,{UPLOAD_DIR:path.join(root,'uploads'),DATABASE_URL:'postgres://postgres:'+secret.db+'@127.0.0.1:'+port+'/postgres',JWT_SECRET:secret.jwt,ADMIN_EMAILS:'admin@deal.local',PORT:process.env.DOT_PORT||'3210',DOT_LOCAL:'1'});
(async()=>{
 const {migrate,query}=await import('../server/db.js');
 await migrate();
 const bcrypt=require('bcryptjs');
 await query("INSERT INTO users (id,email,password_hash,role) VALUES ($1,$2,$3,'admin') ON CONFLICT (email) DO NOTHING",[crypto.randomUUID(),process.env.ADMIN_EMAILS,await bcrypt.hash(secret.password,12)]);
 await import('../server/index.js');
})().catch(err=>{console.error(err);process.exit(1);});
