const assert = require('assert').strict;
const book = require('../interactive/data/book.json');
const expected = {...require('./engineering-core-v19.1.cjs').articles,...require('./engineering-project-v19.1.cjs').articles};
assert.equal(book.version, '19.2.0');
for(const id of Object.keys(expected)) {
 const unit=book.chapters.find(x=>x.id===id), a=unit.engineeringArticle;
 assert(a && a.sections.length>=6,id+': sections');
 assert(a.sections.every(s=>s.paragraphs.length>=2),id+': explanations');
 assert(a.verification.length>=2,id+': verification');
 assert(a.questions.length>=3 && a.questions.every(q=>q.answer&&q.followUp),id+': discussion');
 assert(a.sourceRefs.length>=1,id+': sources');
 assert(!/学习|实战|面试|补页/.test(JSON.stringify(a)),id+': wording');
 assert.deepEqual(unit.interviewSummary.questions,a.questions,id+': discussion displayed');
}
const c=book.chapters.find(x=>x.id==='chapter-20');
assert(c.code.includes('ON CONFLICT')&&c.code.includes('projection_revision')&&c.code.includes('ROLLBACK'));
console.log('PASS 17 engineering articles: explanations, verification, discussion wiring, sources and compaction transaction');
