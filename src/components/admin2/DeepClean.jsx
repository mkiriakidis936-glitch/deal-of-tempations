import React,{useEffect,useState} from 'react';
import {appApi} from '@/api/apiClient';
import report from '@/lib/clean-report.json';
export default function DeepClean(){
 const [duplicates,show]=useState([]),[status,note]=useState(''),[q,search]=useState('');
 async function check(){
  note('Έλεγχος…');
  try{
   const counts=new Map();
   let skip=0;
   for(;;){
    const {items}=await appApi.entities.AppSetting.filter({},{limit:100,skip});
    for(const r of items)if(r.key)counts.set(r.key,(counts.get(r.key)||0)+1);
    skip+=items.length;
    if(items.length<100)break;
    if(skip>=10000)throw Error('Δεν ολοκληρώθηκε η ανάγνωση των ρυθμίσεων.');
   }
   show([...counts].filter(([,n])=>n>1));note(skip+' εγγραφές ρυθμίσεων ελέγχθηκαν.');
  }catch(e){note(e.message);}
 }
 useEffect(()=>{check();},[]);
 return <div className="ns ns-stack"><h2>Deep Clean</h2>
 <article><h3>Ρυθμίσεις · {duplicates.length} επαναλαμβανόμενα κλειδιά</h3><button onClick={check}>Επανέλεγχος</button> {status}
 {duplicates.map(([key,n])=><p key={key}>{key} × {n}</p>)}</article>
 <article><h3>Έλεγχος κώδικα έκδοσης</h3>
 <p>{report.files} αρχεία · {report.buttons} κουμπιά · {report.routes} διαδρομές</p>
 <p>{report.issues.length} σημεία για επιβεβαίωση. Ένα κουμπί μπορεί να ελέγχεται από τη γύρω φόρμα. Δεν διαγράφεται τίποτα.</p>
 <input type="search" value={q} placeholder="Αναζήτηση ανά σελίδα ή εύρημα" onChange={e=>search(e.target.value)}/>
 {report.issues.filter(i=>JSON.stringify(i).toLowerCase().includes(q.toLowerCase())).map((i,n)=><details key={n}><summary>{i.kind} · {i.file} · γραμμή {i.at}</summary><p>{i.detail}</p></details>)}</article></div>;
}
