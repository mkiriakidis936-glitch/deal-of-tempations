import React, { useState } from 'react';
import { auditLibrary } from '@/lib/auditLibrary';
import { normalized } from '@/lib/auditContent';

export default function ContentAudit() {
  const [data,set] = useState([]);
  const [query,search] = useState('');
  const [issuesOnly,filter] = useState(false);
  const [limit,more] = useState(25);
  const visible = data.filter(x => (!issuesOnly || x.issues.length) && x.search.includes(normalized(query)));
  const download = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(visible.map(({data:_data,search:_,...r})=>r),null,2)], {type:'application/json'}));
    a.download='content-audit.json';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  };
  return <section className="space-y-3 rounded-2xl border border-primary/30 bg-primary/5 p-4">
    <button className="a2-btn a2-btn--gold" onClick={()=>{set(auditLibrary());more(25);}}>Έλεγχος περιεχομένου</button>
    {!!data.length && <>
      <p role="status">{data.length} εγγραφές · {new Set(data.map(r=>r.label)).size} ομάδες · {data.filter(x=>x.issues.length).length} ευρήματα</p>
      <input className="ui-input" aria-label="Αναζήτηση περιεχομένου" placeholder="Τίτλος, κείμενο ή κωδικός" value={query} onChange={e=>{search(e.target.value);more(25);}}/>
      <div className="flex flex-wrap items-center justify-between gap-2"><label><input type="checkbox" checked={issuesOnly} onChange={e=>filter(e.target.checked)}/> Μόνο ευρήματα</label>
      <button className="adm-pill" onClick={download}>Εξαγωγή JSON ({visible.length})</button></div>
      <div className="max-h-80 overflow-auto">{visible.slice(0,limit).map((r,i)=><div key={i} className="break-words border-t border-border/50 py-2 text-sm"><small>{r.label} · #{r.index}</small><div>{r.title}</div><b className="text-amber-400">{r.issues.join(' · ')}</b></div>)}
      {!visible.length && <p>Δεν βρέθηκαν εγγραφές.</p>}
      {visible.length>limit && <button className="adm-pill" onClick={()=>more(limit+25)}>Άλλες 25</button>}</div>
    </>}
  </section>;
}
