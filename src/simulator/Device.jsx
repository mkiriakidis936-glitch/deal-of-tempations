import React,{lazy,Suspense,useSyncExternalStore} from 'react';
import {MemoryRouter,Routes,Route,useNavigate} from 'react-router-dom';
import {AuthProvider} from '@/lib/AuthContext';
import {QueryClientProvider,QueryClient} from '@tanstack/react-query';
import {QRCodeSVG} from 'qrcode.react';
import {pass} from '@/experience/practice';
import {HotelDesk,HotelPass} from '@/villa/Hotel';
import {Living,Agenda} from '@/v16/LivingViews';
import {Board,Director} from '@/factory/Show';
import {publicFactory} from '@/factory/engine';
import '@/villa/villa.css';
import '@/factory/factory.css';
const pages={
 tablet:lazy(()=>import('@/pages/Tablet')),tv:lazy(()=>import('@/pages/TV')),tv2:lazy(()=>import('@/pages/TV2')),
 tv3:lazy(()=>import('@/pages/TV3')),phone:lazy(()=>import('@/pages/Play')),site:lazy(()=>import('@/pages/Site')),
 forms:lazy(()=>import('@/pages/PublicForms')),vip:lazy(()=>import('@/pages/VIPInvitationPage')),live:lazy(()=>import('@/pages/LivePage'))
};
const client=new QueryClient({defaultOptions:{queries:{retry:false}}});
const dev=window.__sim17;
dev.mirror=()=> <Suspense fallback={null}><pages.tv/></Suspense>;
function Interface(){
 const nav=useNavigate();
 const {scene,session,arrivals}=useSyncExternalStore(dev.subscribe,dev.read);
 React.useEffect(()=>dev.painted(),[scene]);
 const {players}=scene;
 const role=dev.role;
 const id=dev.id;
 React.useEffect(()=>{dev.navigate=nav;dev.ready();return ()=>{dev.navigate=null}},[nav]);
 const send=(a)=>dev.update({action:a});
 if(role==='site'||role==='forms'||role==='vip'){
  return <Routes><Route path="/vip/:token" element={<pages.vip/>}/><Route path="/forms" element={<pages.forms/>}/><Route path="*" element={<pages.site/>}/></Routes>
 }
 if(role==='live')return <Routes><Route path="/live/:token" element={<pages.live/>}/></Routes>;
 if(role==='phone'&&!players.some(p=>p.id===id))return <div style={{padding:20}}>Χωρίς παίκτρια</div>;
 if(['Άφιξη','Check-in'].includes(scene.prep)){
  const roster=session.state.players;
  if(role==='tablet')return <main className="villa"><section><header>THE SIMULATOR　 /　 {scene.prep}</header>
    {roster.map((p,i)=><button key={p.id} style={{display:'block',margin:'10px',padding:12}} onClick={()=>dev.arrive(p.id)}>{i+1} · {p.name}　{arrivals[p.id]?'✓ Είσοδος':'Καταχώριση εισόδου'}</button>)}
   </section></main>;
  if(id)return <main className="villa vl-mobile"><section className="vl-pass"><header>THE SIMULATOR　 /　 {scene.prep}</header>
    <h2>{roster.find(p=>p.id===id).name}</h2><QRCodeSVG marginSize={4} size={174} value={'SIM17:'+id}/>
    <b role="status">{arrivals[id]?'Η είσοδος καταχωρίστηκε':'Δείξε την κάρτα στην είσοδο'}</b>
   </section></main>;
 }
 if(scene.type==='hotel'){
  if(role==='tablet')return <div className="villa"><Living v={{doc:scene}} send={send}/><HotelDesk practice v={{doc:scene,game:{}}} send={send}/></div>;
  if(id){
   const v=pass(scene,scene.guests.find(p=>p.id===id));
   const act=(type,args)=>send({type,...args});
   return <div className="villa vl-mobile"><Agenda v={v} send={act}/>{v.hotel&&<HotelPass v={v} send={act}/>}</div>
  }
 }
 if(scene.f)return <div className="gx">{role==='tablet'?<Director players={players} f={scene.f} send={send}/>:<Board players={players} f={publicFactory(scene.f,id)} me={id} screen={role} silent send={send}/>}</div>;
 const Page=pages[role];
 return <Page key={session.state.tower?'tower':'campaign'}/>;
}
export default function Device(){
 const path=({site:'/site',forms:dev.read().scene.kind==='bach'?'/forms?mode=bachelorette':'/forms',live:'/live/SIM17',vip:'/vip/SIM17'})[dev.role]||'/';
 return <AuthProvider><QueryClientProvider client={client}><MemoryRouter initialEntries={[path]}><Suspense fallback={<p>Φόρτωση…</p>}><Interface/></Suspense></MemoryRouter></QueryClientProvider></AuthProvider>
}
