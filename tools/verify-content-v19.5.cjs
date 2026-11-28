const fs=require('fs'),path=require('path'),crypto=require('crypto'),assert=require('assert').strict;
const root=path.resolve(__dirname,'..');
const read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const book=read('interactive/data/book.json'),baseline=read('docs/ui-v19.4/contracts-before-v19.5.json');
const units=book.chapters.flatMap(c=>[c,...c.supplements]);
assert.deepEqual(units.map(u=>u.id),baseline.ids);
assert.deepEqual(Object.fromEntries(units.map(u=>[u.id,u.dialogue.length])),baseline.turns);
for(const [p,hash] of Object.entries(baseline.runner))assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,p))).digest('hex'),hash,p);
const topics=book.chapters.flatMap(c=>c.supplements).filter(u=>!u.sqlVideoPart);
assert.equal(topics.length,65);assert.equal(units.filter(u=>u.engineeringArticle).length,120);
for(const u of topics){const a=u.engineeringArticle;assert(a.lead&&a.title,u.id);assert(a.sections.length>=2&&a.sections.length<=3,u.id);assert(a.sections.every(s=>s.paragraphs.length>=2),u.id);assert(a.sections.some(s=>s.table||s.code),u.id);assert(a.verification.length>=2,u.id);}
const sql=units.filter(u=>u.sqlVideoPart);
assert.equal(sql.length,155);
// Compact UTF-8 serialization of the 155 complete pre-change SQL unit objects.
assert.equal(crypto.createHash('sha256').update(JSON.stringify(sql)).digest('hex'),fs.readFileSync(path.join(root,'docs/ui-v19.4/sql-before-v19.5.sha256'),'utf8').trim());
assert.equal(book.progressionNavigation.groups.length,6);
assert.deepEqual([...book.progressionNavigation.groups.flatMap(g=>g.unitIds)].sort(),[...baseline.ids].sort());
assert.equal(book.navigation.groups.length,13);
assert.equal(book.labRoute.length,3);
let files=0;
const walk=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]);
let route;
for(const lab of ['minimal-agent','ledger-agent','harness-lab','dev-agent']){
 const text=fs.readFileSync(path.join(root,'labs',lab,'README.md'),'utf8');
 const block=text.match(/<!-- LAB-ROUTE:START -->[\s\S]*?<!-- LAB-ROUTE:END -->/)[0];
 if(route)assert.equal(block,route);route=block;
 for(const file of walk(path.join(root,'labs',lab))){const relative=path.relative(path.join(root,'labs'),file);assert(fs.readFileSync(file).equals(fs.readFileSync(path.join(root,'interactive/labs',relative))),relative);files++;}
}
console.log(`PASS v19.5: 275 stable IDs; 120 articles (55 main + 65 topics); 155 unchanged SQL pages; 586 preserved dialogue turns; runner contract hashes unchanged; 6 volumes / 12 capabilities + project; 4 mirrored labs / ${files} files with one route table`);
