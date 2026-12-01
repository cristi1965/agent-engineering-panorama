const assert = require('assert');
const overrides = require('./dialogue-v19.5.cjs').dialogue;
const book = require('../interactive/data/book.json');

const chapters = {
  ...require('./plain-chapter-dialogue-volume1.cjs'),
  ...require('./plain-chapter-dialogue-volume2.cjs'),
  ...require('./plain-chapter-dialogue-volume3.cjs'),
};
const supplements = {
  ...require('./plain-copy-volume1.cjs'),
  ...require('./plain-copy-volume2.cjs'),
  ...require('./plain-copy-volume3.cjs'),
};

assert.strictEqual(book.chapters.length, 55);
assert.strictEqual(Object.keys(chapters).length, 24);
assert.strictEqual(Object.keys(supplements).length, 65);

let turns = 0;
let longest = 0;
const seen = new Set();
for (const chapter of book.chapters) {
  for (const unit of [chapter, ...chapter.supplements]) {
    if (unit.sqlVideoPart) { assert(!seen.has(unit.id), `duplicate unit: ${unit.id}`); assert.strictEqual(unit.dialogue.length, 0); seen.add(unit.id); continue; }
    if (unit.agentProjectStages || unit.agentModule) assert.strictEqual(unit.dialogue.length, 4, `project dialogue: ${unit.id}`);
    const expected = overrides[unit.id] || (unit === chapter ? (chapters[unit.id] || ((unit.agentModule || unit.agentProjectStages || chapter.number >= 25) ? chapter.dialogue.map((line) => line.text) : null)) : (supplements[unit.id]?.dialogue || (unit.id.startsWith('supplement-sql-') ? unit.dialogue.map((line) => line.text) : null)));
    assert(expected, `missing dialogue: ${unit.id}`);
    assert.strictEqual(unit.dialogue.length, expected.length, `turn count: ${unit.id}`);
    assert(!seen.has(unit.id), `duplicate unit: ${unit.id}`);
    seen.add(unit.id);
    expected.forEach((line, index) => {
      assert.strictEqual(unit.dialogue[index].text, require('./prose-v19.12.cjs').rewriteDialogue(unit.id,index,require('./mixue-scenario.cjs').businessText(line)), `stale dialogue: ${unit.id}.${index}`);
      assert(unit.dialogue[index].speaker, `missing speaker: ${unit.id}.${index}`);
      assert(line.trim(), `empty dialogue: ${unit.id}.${index}`);
      assert(!/学习|补页|闯祸现场|练拳铸胚/.test(line), `old wording: ${unit.id}.${index}`);
      assert(line.length <= 65, `long dialogue: ${unit.id}.${index}`);
      longest = Math.max(longest, line.length);
      turns++;
    });
  }
}
assert.strictEqual(seen.size, book.chapters.length + book.chapters.reduce((count, chapter) => count + chapter.supplements.length, 0));
assert.strictEqual(turns, 586);
console.log(JSON.stringify({chapters: book.chapters.length, supplements: seen.size - book.chapters.length, turns, longest}, null, 2));
