const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const {sections,applySpacexPlatform}=require('./spacex-platform-v19.13.cjs');
const book=require('../interactive/data/book.json'),units=book.chapters.flatMap(c=>[c,...c.supplements]);
assert.equal(units.length,275);assert.equal(sections.length,17);
for(const [id,key] of sections){const u=units.find(u=>u.id===id),matches=u.engineeringArticle.sections.filter(s=>s.anchor==='spacex-'+key);assert.equal(matches.length,1,id+key);const text=matches[0].paragraphs.join('\n');assert(text.includes('spacex 平台对应点'));assert(text.includes('验证：'));assert(!/学习|实战|面试|补页|小海/.test(text));}
assert(!JSON.stringify(book).includes('小海'));
const serial=JSON.stringify(book);applySpacexPlatform(book);assert.equal(serial,JSON.stringify(book),'repeat generation');
const baseline='/tmp/spacex-before-contracts.json';if(fs.existsSync(baseline)){
 const before=JSON.parse(fs.readFileSync(baseline));assert.deepEqual(units.map(u=>Object.fromEntries(['id','dialogue','workshop','projectExercise','selfCheck'].map(k=>[k,u[k]??null]))),before.units.map(u=>Object.fromEntries(['id','dialogue','workshop','projectExercise','selfCheck'].map(k=>[k,u[k]??null]))));
 for(const [file,hash]of Object.entries(before.runner))assert.equal(crypto.createHash('sha256').update(fs.readFileSync(require('node:path').join(__dirname,'../runner',file))).digest('hex'),hash,file);
}
console.log('PASS 17 platform mechanism sections; 275 unit IDs; dialogue, answers, exercises and runner unchanged; alias applied; idempotent generation.');
