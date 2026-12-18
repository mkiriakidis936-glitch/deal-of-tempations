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
