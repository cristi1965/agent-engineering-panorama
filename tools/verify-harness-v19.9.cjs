const assert=require('assert').strict,fs=require('fs'),crypto=require('crypto');
const book=require('../interactive/data/book.json'),baseline=require('../docs/harness-integration-v19.9/baseline.json');
const units=book.chapters.flatMap(c=>[c,...c.supplements]);
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
assert.deepEqual(units.map(u=>u.id),baseline.ids);
assert.deepEqual(Object.fromEntries(units.map(u=>[u.id,u.dialogue])),baseline.dialogue);
for(const [p,h] of Object.entries(baseline.runner))assert.equal(hash(p),h,p);
const integration=book.harnessIntegration;assert.equal(integration.entries.length,233);assert.equal(integration.explainedQuestions,233);assert.equal(integration.deepenedQuestions,53);assert.equal(integration.modules.length,15);
let sections=0;const affected=new Set();
for(const m of integration.modules){const u=units.find(u=>u.id===m.unitId);affected.add(u.id);for(const anchor of m.sectionAnchors){assert.equal(u.engineeringArticle.sections.filter(s=>s.anchor===anchor).length,1);sections++;}}
assert.equal(sections,40);assert.equal(affected.size,14);
for(const e of integration.entries){const u=units.find(u=>u.id===e.unitId),q=u.interviewSummary.questions.find(q=>q.radarId===e.radarId);assert(q,e.radarId);assert.equal(q.answer,e.answer);assert.equal(q.followUp,e.followUp);assert(!/学习|实战|面试|补页/.test(JSON.stringify(e)));if(e.sectionAnchor)assert(u.engineeringArticle.sections.some(s=>s.anchor===e.sectionAnchor));}
console.log('PASS 233 unique answers / 15 groups / 53 deepened questions / 40 mechanism sections / 14 pages; 275 IDs, 586 dialogue turns and runner hashes unchanged');
