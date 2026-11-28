const assert = require('assert').strict;
const source = require('../source/mosh-sql-video-index.json');
const book = require('../interactive/data/book.json');

const topics = book.chapters.filter((item) => item.sqlTopicNumber);
const pages = topics.flatMap((chapter) => chapter.supplements);
assert.equal(source.pages.length, 155);
assert.equal(pages.length, 155);
assert.equal(topics.length, 15);
assert.deepEqual(topics.map((topic) => topic.number), Array.from({length:15}, (_, index) => 32 + index));

for (let index = 0; index < 155; index++) {
  const part = source.pages[index];
  const page = pages[index];
  assert.equal(part.page, index + 1);
  assert.equal(page.id, `supplement-sql-video-${String(index + 1).padStart(3, '0')}`);
  assert.equal(page.sqlVideoPart.url, `https://www.bilibili.com/video/${source.bvid}/?p=${index + 1}`);
  assert.equal(page.sqlVideoPart.contentStatus, '本书原创正文已写；原视频未逐句核对');
  assert.ok(page.sqlPageLesson, `missing authored lesson P${index + 1}`);
  assert.ok(page.sqlPageLesson.sql, `missing SQL P${index + 1}`);
  assert.ok(page.sqlPageLesson.question, `missing fill-in P${index + 1}`);
  assert.equal(page.sqlTopicID, topics[part.topic - 1].id);
  assert.equal(page.workshop, undefined);
}

const examples = topics.reduce((count, topic) => count + topic.sqlLesson.sections.length, 0);
const fills = topics.reduce((count, topic) => count + topic.sqlLesson.fills.length, 0);
assert.equal(examples, 32);
assert.equal(fills, 23);
const project = book.chapters.find((item) => item.id === 'supplement-anonymous-agent-project');
const ledger = project.agentWeeklyItems;
assert.equal(ledger.length, 47);
assert.ok(ledger.every((item) => item.feature && item.state && item.what && item.discuss));
assert.equal(project.agentProjectStages.length, 7);
assert.ok(project.agentProjectStages.every((stage) => stage.scene && stage.build && stage.example && stage.check));
const modules = book.chapters.filter((item) => item.agentModule);
assert.equal(modules.length, 8);
assert.ok(modules.every((unit) => unit.kind === 'chapter' && unit.volume.title === project.volume.title));
assert.ok(modules.every((unit) => unit.agentModule.steps.length >= 4 && unit.agentModule.record && unit.agentModule.failure && unit.agentModule.verify));
assert.deepEqual(modules.flatMap((unit) => unit.agentModule.covers).sort((a,b) => a-b), Array.from({length:47}, (_, index) => index));
console.log(`PASS ${pages.length} authored SQL pages, ${topics.length} topics, ${examples} topic examples, ${fills} topic blanks, ${ledger.length} project points`);
