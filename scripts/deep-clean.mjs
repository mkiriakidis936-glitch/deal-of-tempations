import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
const root='src';
const files=fs.readdirSync(root,{recursive:true}).map(f=>path.join(root,f)).filter(f=>/\.jsx?$/.test(f)&&!f.includes('clean-report'));
const app=fs.readFileSync('src/App.jsx','utf8');
const routes=[...app.matchAll(/<Route\s+path="([^"]+)"/g)].map(m=>m[1]).filter(x=>x!=='*');
const seen=new Set(),pending=[],issues=[];
let count=0;
function issue(kind,file,at,detail){issues.push({kind,file,at,detail});}
for(const file of files){
 const source=fs.readFileSync(file,'utf8');
 const ast=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JSX);
 const line=n=>ast.getLineAndCharacterOfPosition(n.getStart()).line+1;
 const links=[];
 function walk(n){
  if(ts.isImportDeclaration(n)||ts.isExportDeclaration(n)||ts.isCallExpression(n)&&n.expression.kind===ts.SyntaxKind.ImportKeyword){
   const spec=n.moduleSpecifier?.text||n.arguments?.[0]?.text;
   if(spec?.startsWith('.')||spec?.startsWith('@/')){
    const target=spec.startsWith('@/')?'src/'+spec.slice(2):path.join(path.dirname(file),spec);
    for(const suffix of ['','.jsx','.js','/index.jsx','/index.js'])if(files.includes(target+suffix))links.push(target+suffix);
   }
  }
  if(ts.isJsxSelfClosingElement(n)||ts.isJsxOpeningElement(n)){
   const tag=n.tagName.getText(),attrs=n.attributes.properties;
   const attr=k=>attrs.find(a=>a.name?.text===k);
   if(tag==='button'){
    count++;
    if(attr('type')?.initializer?.text==='button'&&!attrs.some(a=>ts.isJsxSpreadAttribute(a)||a.name?.text?.startsWith('on'))&&!attr('disabled'))issue('Κουμπί χωρίς άμεσο χειριστή',file,line(n),n.parent.getText().replace(/\s+/g,' ').slice(-95));
   }
   const url=attr(tag==='Link'?'to':'href')?.initializer?.text?.split(/[?#]/)[0];
   if(['a','Link'].includes(tag)&&url?.startsWith('/')&&!url.startsWith('//')&&!url.includes('.')&&!url.startsWith('/api/')&&!routes.some(r=>r.split('/').length===url.split('/').length&&r.split('/').every((p,i)=>p.startsWith(':')||p===url.split('/')[i])))issue('Σύνδεσμος χωρίς γνωστή διαδρομή',file,line(n),url);
  }
  if(ts.isCaseClause(n)&&ts.isStringLiteral(n.expression)){
   const id=file+'#'+n.parent.pos+':'+n.expression.text;
   if(seen.has(id))issue('Διπλή επιλογή',file,line(n),n.expression.text);
   seen.add(id);
  }
  ts.forEachChild(n,walk);
 }
 walk(ast);pending.push([file,links]);
}
const graph=new Map(pending),used=new Set();
function visit(f){if(used.has(f))return;used.add(f);for(const child of graph.get(f)||[])visit(child);}
visit('src/App.jsx');
for(const f of files.filter(x=>x.startsWith('src/components/')&&x.endsWith('.jsx')&&!used.has(x)&&!x.startsWith('src/components/ui/')))issue('Πιθανό παλιό στοιχείο',f,1,'Δεν βρέθηκε στη διαδρομή εισαγωγών από το App. Έλεγξε και τις δυναμικές εισαγωγές.');
for(const f of files.filter(x=>x.startsWith('src/pages/')&&!used.has(x)))issue('Σελίδα χωρίς άμεση εισαγωγή',f,1,'Έλεγχος πριν από αφαίρεση');
fs.writeFileSync('src/lib/clean-report.json',JSON.stringify({files:files.length,buttons:count,routes:routes.length,issues},null,2)+'\n');
console.log({files:files.length,buttons:count,routes:routes.length,issues:issues.length});
