import React,{useEffect,useRef,useState} from 'react';
import {GAME_SOUND_SLOTS} from '@/data/gameSoundSlots';
import {tvSfx,sfx,studioSfx,djSfx,setModeVolume,setMusicVolume,startMontageMusic,unlockModeAudio} from '@/lib/modeKit';
import {setFileVolume,stopSoundFile} from '@/lib/gameSounds';
import {SOUNDSCAPES} from '@/lib/soundscape';
import {unlockAudio} from '@/lib/audioUnlock';
import TVSoundscape,{setSoundscapeVolume} from '@/components/tv/TVSoundscape';
import {speakGreek} from '@/components/tv/TVAnnouncer';
import {appApi} from '@/api/apiClient';
import {useAssets} from './StudioChecks';
import Pronounce from './Pronounce'; // 25.1.0

export const banks={sfx,studio:studioSfx,tv:tvSfx,dj:djSfx};
const defaults={music:1,effects:1,voice:1};
function saved(){
 try{return {...defaults,...JSON.parse(localStorage.getItem('dot.mix'))};}catch{return defaults;}
}
export default function AudioStudio({session}){
 const [mix,set]=useState(()=>session?.state?.mg?.audioMix||saved());
 const [key,play]=useState(''),[msg,note]=useState(''),[line,say]=useState('Καλώς ήρθατε στο παιχνίδι!');
 const stopMusic=useRef(null),clip=useRef(null);
 const {files}=useAssets();
 const stop=()=>{play('');stopMusic.current?.();stopMusic.current=null;clip.current?.pause();stopSoundFile();window.speechSynthesis?.cancel();};
 useEffect(()=>{setModeVolume(mix.effects);setFileVolume(mix.effects);setSoundscapeVolume(mix.music);setMusicVolume(mix.music);if(clip.current)clip.current.volume=mix.effects;},[mix]);
 useEffect(()=>()=>{stopMusic.current?.();clip.current?.pause();stopSoundFile();window.speechSynthesis?.cancel();setModeVolume(1);setFileVolume(1);setMusicVolume(1);setSoundscapeVolume(1);},[]);
 const test=id=>{
  stop();unlockAudio();unlockModeAudio();
  const [bank,k]=id.split('.');
  if(bank==='music')stopMusic.current=startMontageMusic();
  else if(bank==='bed')play(k);
  else if(bank==='voice'){
   const res=speakGreek(line,{volume:mix.voice});
   if(res!=='ok'){note('Δεν βρέθηκε διαθέσιμη ελληνική φωνή.');return;}
  }else if(banks[bank]?.[k])banks[bank][k]();
  else {note('Δεν βρέθηκε το εφέ.');return;}
  note('Τοπική δοκιμή · '+id);
 };
 const save=async()=>{
  try{
   localStorage.setItem('dot.mix',JSON.stringify(mix));
   if(session)await appApi.entities.GameSession.update(session.id,{statePatch:{mg:{audioMix:mix}}});
   note(session?'Η μίξη εφαρμόστηκε στην TV της παρτίδας '+session.sessionCode+'.':'Η μίξη αποθηκεύτηκε σε αυτή τη συσκευή. Εφάρμοσέ την όταν ξεκινήσει η παρτίδα.');
  }catch(e){note(e.message);}
 };
 return <div className="ns ns-stack"><h2>Audio Studio</h2>
 <p>Δοκιμή σε αυτή τη συσκευή. Η γενική ένταση της TV παραμένει στο Tablet.</p>
 <div className="grid gap-3 md:grid-cols-3">{Object.entries({music:'Μουσική',effects:'Εφέ',voice:'Εκφωνήσεις'}).map(([id,title])=><article key={id}><label>{title} · {Math.round(100*mix[id])}%
 <input type="range" min="0" max="100" value={Math.round(100*mix[id])} onChange={e=>set({...mix,[id]:Number(e.target.value)/100})}/></label>
 <button onClick={()=>test(({music:'bed.classic',effects:'sfx.ok',voice:'voice.test'})[id])}>▶ Δοκιμή</button></article>)}</div>
 <input aria-label="Δοκιμαστική εκφώνηση" value={line} onChange={e=>say(e.target.value)} maxLength={240}/>
 <div className="ns-tags"><button className="ns-main" onClick={save}>{session?'Εφαρμογή στην TV · '+session.sessionCode:'Αποθήκευση μίξης'}</button><button onClick={stop}>Διακοπή δοκιμής</button><button onClick={()=>set(defaults)}>Επαναφορά 100%</button></div><p role="status">{msg}</p>
 {key&&<TVSoundscape key={key} continent={key} cg={{status:key==='finale'?'finale':'active'}} muted={false}/>}
 <Pronounce session={session} volume={mix.voice}/>
 <h3>Μουσική ανά ήπειρο</h3><div className="ns-tags">{Object.entries(SOUNDSCAPES).map(([k,v])=><button key={k} onClick={()=>test('bed.'+k)}>▶ {v.label}</button>)}</div>
 <h3>Ήχοι παιχνιδιού · {GAME_SOUND_SLOTS.length}</h3><div className="ns-tags">{GAME_SOUND_SLOTS.map(s=><button key={s.id} title={s.where} onClick={()=>test(s.id)}>▶ {s.label}</button>)}</div>
 <h3>Αρχεία ήχου</h3><div className="ns-tags">{files?.filter(f=>f.kind==='audio').map(f=><button key={f.url} onClick={()=>{stop();clip.current=new Audio(f.url);clip.current.volume=mix.effects;clip.current.play().catch(e=>note(e.message));}}>▶ {f.name}</button>)}</div>
 </div>;
}
