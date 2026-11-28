const assert = require('assert').strict;
const book = require('../interactive/data/book.json');
const chapters = book.chapters.filter((chapter) => chapter.number >= 17 && chapter.number <= 24);
assert.equal(chapters.length, 8);
for (const chapter of chapters) {
  assert(chapter.principles.length >= 4, `${chapter.id}: too few principles`);
  assert(chapter.deepDive?.items?.length >= 5, `${chapter.id}: missing implementation steps`);
  assert(chapter.code?.length >= 220, `${chapter.id}: code example too short`);
  assert(chapter.sourceRefs.length >= 1, `${chapter.id}: missing source`);
  assert(chapter.selfCheck.length >= 3, `${chapter.id}: missing checks`);
}
const chapter20 = book.chapters.find((chapter) => chapter.id === 'chapter-20');
for (const table of ['sessions', 'session_events', 'context_views', 'compaction_jobs']) assert(chapter20.code.includes(`CREATE TABLE ${table}`), `chapter-20: missing ${table}`);
for (const marker of ['BEGIN;', 'COMMIT;', 'pending', '原事件']) assert(chapter20.principles.join('\n').includes(marker) || chapter20.code.includes(marker), `chapter-20: missing ${marker}`);
console.log('PASS AI depth: 8 main chapters, implementation steps, local session storage and compaction boundaries');
