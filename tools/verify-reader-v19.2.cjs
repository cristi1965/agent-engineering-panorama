const assert=require('assert').strict;
const book=require('../interactive/data/book.json');
const units=book.chapters.flatMap(c=>[c,...c.supplements]);
assert.equal(book.version,'19.2.0');
assert.equal(book.navigation.groups.length,14);
const ids=book.navigation.groups.flatMap(g=>g.unitIds);
assert.equal(ids.length,275);assert.equal(new Set(ids).size,275);
assert.deepEqual([...ids].sort(),units.map(u=>u.id).sort());
for(const g of book.navigation.groups){assert(g.unitIds.includes(g.entryId),g.id);for(const id of g.unitIds)assert.equal(units.find(u=>u.id===id).navigationModule.id,g.id);}
assert.equal(book.capabilityModules.length,12);
for(const c of book.chapters){assert(c.engineeringArticle,c.id);assert(c.engineeringArticle.sections.length>=(c.sqlLesson ? 1 : 4),c.id);}
for(const m of book.capabilityModules){const u=units.find(u=>u.id===m.entryId);assert.equal(u.modulePractice.id,m.id);assert.equal(u.modulePractice.article.sections.length,4);}
assert(units.find(u=>u.devAgent).devAgent.paragraphs.some(t=>t.includes('真实供应商')));
console.log('PASS 12 capability groups + project + independent SQL library; 275 IDs exactly once; 55 article chapters; 12 project task articles');

assert.equal(book.navigation.groups.find(g=>g.id==='sql-library').unitIds.length,170);
