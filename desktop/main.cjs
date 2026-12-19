const {app,BrowserWindow,dialog,screen,Menu,clipboard}=require('electron');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{spawn}=require('node:child_process');
app.setName('Deal of Tempations');
const home=path.join(app.getPath('appData'),'Deal of Tempations');
fs.mkdirSync(home,{recursive:true});
app.setPath('userData',home);
const config=path.join(home,'screens.json'),windows=new Map(),log=path.join(home,'local.log');
let child,base,quitting=false,links=[],assigned={};
if(!app.requestSingleInstanceLock()){app.quit();}else{
 app.on('second-instance',()=>windows.get('admin')?.focus());
 app.whenReady().then(start).catch(e=>{dialog.showErrorBox('Deal of Tempations',e.message+'\n'+log);app.quit();});
}
function show(role,id){
 const display=screen.getAllDisplays().find(d=>d.id===id);
 if(id!=null&&!display){dialog.showErrorBox('Οθόνη','Η οθόνη δεν είναι συνδεδεμένη.');return;}
 const old=windows.get(role);
 if(old&&!old.isDestroyed()){if(id==null||old.target===id){old.show();old.focus();return;}old.destroy();}
 const bounds=display?.bounds||screen.getPrimaryDisplay().workArea;
 const w=new BrowserWindow({...bounds,backgroundColor:'#151117',title:role,webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true}});
 w.target=id;windows.set(role,w);
 w.on('closed',()=>{if(windows.get(role)===w)windows.delete(role);});
 w.webContents.setWindowOpenHandler(({url})=>new URL(url).origin===base?{action:'allow'}:{action:'deny'});
 w.loadURL(base+(role==='tablet'?'/?new=1':'/'+role));
 if(display){w.setSimpleFullScreen(true);assigned[role]=id;fs.writeFileSync(config,JSON.stringify(assigned));}
}
function menu(){
 const displays=screen.getAllDisplays();
 const roles=['tv','tv2','tv3'];
 Menu.setApplicationMenu(Menu.buildFromTemplate([
 {label:'Deal of Tempations',submenu:[{label:'Στοιχεία τοπικής σύνδεσης',click:credentials},{role:'quit'}]},
 {role:'editMenu'},
 {label:'Παράθυρα',submenu:[...['admin','tablet','control','host'].map((role,i)=>({label:['Διαχείριση','Νέο παιχνίδι','Χειρισμός','Παρουσιάστρια'][i],click:()=>show(role)})),
 ...roles.map((role,i)=>({label:'TV '+(i+1),submenu:[{label:'Σε παράθυρο',click:()=>{windows.get(role)?.destroy();show(role);}},...displays.map((d,k)=>({label:(assigned[role]===d.id?'✓ ':'')+(k+1)+' · '+d.label+' '+d.size.width+'×'+d.size.height,click:()=>{show(role,d.id);menu();}}))]})),
 {label:'Άνοιγμα αποθηκευμένων TV',click:()=>roles.forEach(r=>{if(assigned[r]!=null)show(r,assigned[r]);})},{role:'close'},{role:'reload'}]},
 {label:'Wi-Fi',submenu:links.map(link=>({label:'Αντιγραφή '+link+'/play',click:()=>clipboard.writeText(link+'/play')}))}]));
}
async function credentials(){
 const password=JSON.parse(fs.readFileSync(path.join(home,'local.json'))).password;
 const {response}=await dialog.showMessageBox({message:'Τοπικός διαχειριστής',detail:'admin@deal.local\n'+password+'\n\nΚινητά στο ίδιο Wi-Fi\n'+links.map(l=>l+'/play').join('\n'),buttons:['Αντιγραφή κωδικού','Κλείσιμο']});
 if(response===0)clipboard.writeText(password);
}
async function start(){
 fs.mkdirSync(home,{recursive:true});
 try{assigned=JSON.parse(fs.readFileSync(config));}catch{}
 links=Object.values(os.networkInterfaces()).flat().filter(a=>a.family==='IPv4'&&!a.internal&&/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a.address)).map(a=>'http://'+a.address+':3210');
 if(!links.length){links=['http://127.0.0.1:3210'];dialog.showMessageBoxSync({message:'Δεν βρέθηκε τοπική διεύθυνση Wi-Fi. Για κινητά συνδέσου σε δίκτυο και άνοιξε ξανά την εφαρμογή.'});}
 let choice=0;
 if(links.length>1)choice=dialog.showMessageBoxSync({message:'Διάλεξε τη διεύθυνση Wi-Fi του Mac',buttons:links});
 base=links[choice]||links[0];
 const fd=fs.openSync(log,'a'),appdir=app.getAppPath();
 const first=!fs.existsSync(path.join(home,'local.json'));
 child=spawn(process.execPath,[path.join(appdir,'desktop/local.cjs')],{cwd:home,env:{...process.env,ELECTRON_RUN_AS_NODE:'1',DOT_HOME:home,DOT_PG_BIN:path.join(appdir,'postgres/bin'),FFMPEG_PATH:path.join(appdir,'ffmpeg')},stdio:['ignore',fd,fd]});
 child.once('exit',()=>{child=null;if(!quitting)dialog.showErrorBox('Ο τοπικός server έκλεισε',log);app.quit();});
 for(let i=0;i<180;i++){
  if(!child)return;
  try{const r=await fetch('http://127.0.0.1:3210/api/health',{signal:AbortSignal.timeout(800)});
   if((await r.json()).local===true){menu();show('admin');screen.on('display-added',menu);screen.on('display-removed',menu);if(first)await credentials();return;}
  }catch{}
  await new Promise(r=>setTimeout(r,500));
 }
 throw Error('Ο τοπικός server δεν ξεκίνησε.');
}
app.on('window-all-closed',()=>app.quit());
app.on('before-quit',e=>{if(child){e.preventDefault();quitting=true;child.kill('SIGTERM');}});
