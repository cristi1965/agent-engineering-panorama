const assert = require('assert').strict;
const book = require('../interactive/data/book.json');

const expected = [
  ['两个模型可能使用不同词表和切分规则。', '不能，还要从输出中提取金额并做业务校验。'],
  ['不能，要查询并确认具体账单编号。', '只保留相关片段及来源，并允许回查原文。'],
  ['显示待核对，不能声称真实账单已改变。', '不能，采样稳定不等于事实和权限正确。'],
  ['不能，要看每个位置实际激活哪些专家。', '不能，内部计算与外部工具权限无关。'],
  ['向用户确认目标账单。', '不能，先按原编号查真实结果。'],
  ['先按权限查询最新账单，再汇总并标明来源。', '不能，还取决于完整匹配、缓存是否已持久化等条件。'],
  ['小模型或专用抽取模型，并用规则校验字段。', '检索或调用库存工具，再让模型组织答案。', '看回答、工具调用、失败恢复、延迟成本和权限隔离。'],
];

const chapters = book.chapters.filter((chapter) => chapter.number >= 25 && chapter.number <= 31);
assert.equal(chapters.length, expected.length);
for (const [index, chapter] of chapters.entries()) {
  assert.equal(chapter.id, `chapter-${25 + index}`);
  assert.equal(chapter.selfCheck.length, expected[index].length);
  assert(chapter.visual.nodes.length >= 4);
  assert(chapter.sourceRefs.length > 0);
  for (const [quizIndex, quiz] of chapter.selfCheck.entries()) {
    assert.equal(quiz.answer, expected[index][quizIndex], `${chapter.id} quiz ${quizIndex + 1}`);
    assert.equal(quiz.choices[quiz.correctIndex], quiz.answer);
  }
  const correctPositions = chapter.workshop.fields.map((field, fieldIndex) => field.options.indexOf([chapter.goal, chapter.task, chapter.accept][fieldIndex]));
  assert.deepEqual([...correctPositions].sort(), [0, 1, 2], `${chapter.id} workshop positions`);
}

console.log(`PASS ${chapters.length} model chapters, ${expected.flat().length} semantic answers and workshop positions`);
