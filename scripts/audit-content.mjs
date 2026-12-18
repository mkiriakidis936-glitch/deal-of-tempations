import { createServer } from 'vite';
const server = await createServer({server:{middlewareMode:true,hmr:false,watch:null},appType:'custom',logLevel:'error'});
try {
  const {auditLibrary} = await server.ssrLoadModule('/src/lib/auditLibrary.js');
  const results = auditLibrary();
  const problems = results.filter(r=>r.issues.length);
  console.log(results.length,'εγγραφές σε',new Set(results.map(r=>r.label)).size,'ομάδες ·',problems.length,'ευρήματα');
  for(const r of problems) console.log(r.label,r.index,r.key,r.issues.join(', '));
  if(problems.length)process.exitCode=1;
} finally { await server.close(); }
