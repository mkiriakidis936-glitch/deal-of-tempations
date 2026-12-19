export const normalized = value => String(value ?? '').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/ς/g,'σ').replace(/\s+/g,' ').trim();
export function inspectList(label, rows) {
  const ids = new Set(), titles = new Set();
  return rows.map((row,i) => {
    const issues = [];
    const key = row?.id ?? row?.itemId;
    const title = String(row?.title || row?.name || row?.q || row?.label || row?.text || (typeof row === 'string' ? row : key ?? i+1));
    const text = JSON.stringify(row) || '';
    if (row == null || typeof row === 'string' && !normalized(row) || text === '{}') issues.push('Κενή εγγραφή');
    if (key != null && (!normalized(key) || ids.has(String(key)))) issues.push('Κενός ή διπλός κωδικός');
    if (key != null) ids.add(String(key));
    for (const field of ['title','name','q','text']) {
      if (typeof row?.[field] === 'string' && !normalized(row[field])) issues.push('Κενό πεδίο ' + field);
    }
    if (/Safe Digital Challenge|Προαιρετικ[όή] ψηφιακ[όή] (challenge|δοκιμασία)|\bTODO\b|\uFFFD/i.test(text)) issues.push('Έλεγχος κειμένου');
    if (row?.secs != null && (!Number.isFinite(Number(row.secs)) || Number(row.secs)<0)) issues.push('Μη έγκυρος χρόνος');
    if (row?.q && Array.isArray(row.o)) {
      if (row.o.length!==4 || new Set(row.o.map(normalized)).size!==4 || row.o.some(o=>!normalized(o)) || !Number.isInteger(row.a) || row.a<0 || row.a>=4) issues.push('Έλεγχος απαντήσεων');
      if (titles.has(normalized(title))) issues.push('Ίδια ερώτηση');
      titles.add(normalized(title));
    }
    return { data:row, label, index:i+1, key, title:title.slice(0,110), issues, search:normalized(label+' '+text) };
  });
}

// IDs are namespaced by collection. Shared object references point to one playable record.
export function libraryIndex(rows) {
  const seen=new WeakMap(), keys=new Map(), signatures=new Map(), unique=[];
  for(const row of rows) {
    const item=row.data;
    const card=item && typeof item==='object' && row.key!=null && (item.text || item.title || item.q || item.how);
    if(card && seen.has(item)) {
      const first=seen.get(item);
      first.search+=' '+row.search;
      first.sources.push(row.label);
      continue;
    }
    const key=row.label+'/'+(row.key??'#'+row.index);
    const count=(keys.get(key)||0)+1;
    keys.set(key,count);
    const entry={...row,uid:key+(count>1?'~'+count:''),sources:[row.label]};
    unique.push(entry);
    if(!card) continue;
    seen.set(item,entry);
    const body=normalized(item.text||item.q||item.how);
    if(body.length<12) continue;
    const list=signatures.get(body)||[];
    list.push(entry);
    signatures.set(body,list);
  }
  for(const group of signatures.values()) if(group.length>1) {
    for(const entry of group) entry.similar=group.filter(r=>r!==entry).map(r=>r.uid);
  }
  return unique;
}
