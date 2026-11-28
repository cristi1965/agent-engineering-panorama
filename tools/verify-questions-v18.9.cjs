const assert = require('assert');
const book = require('../interactive/data/book.json');

const units = book.chapters.flatMap((chapter) => [chapter, ...chapter.supplements]);
let questions = 0;
for (const unit of units) {
  assert(unit.interviewSummary, `missing interview summary: ${unit.id}`);
  if (!unit.sqlVideoPart) {
    assert(unit.interviewSummary.questions?.length >= (unit.kind === 'chapter' ? 3 : 2), `missing discussion questions: ${unit.id}`);
    for (const item of unit.interviewSummary.questions) assert(item.question?.trim() && item.answer?.trim() && item.followUp?.trim(), `incomplete discussion: ${unit.id}`);
  }
  for (const [index, quiz] of (unit.selfCheck || []).entries()) {
    assert.strictEqual(quiz.choices.length, 3, `${unit.id}.${index}: choices`);
    assert.strictEqual(quiz.feedback.length, 3, `${unit.id}.${index}: feedback`);
    assert.strictEqual(quiz.choices[quiz.correctIndex], quiz.answer, `${unit.id}.${index}: answer`);
    assert.strictEqual(new Set(quiz.choices).size, 3, `${unit.id}.${index}: duplicate choice`);
    assert(!/陈平安：|宁姚：|周米粒：|阿良：|李宝瓶：|左右：/.test(quiz.choices.join(' ')), `${unit.id}.${index}: dialogue choices`);
    assert(!/学习|实战|补页/.test(quiz.question + quiz.choices.join(' ')), `${unit.id}.${index}: old wording`);
    questions++;
  }
}
assert.strictEqual(units.length, 275);
assert.strictEqual(questions, 180);
const codeUnits = units.filter((unit) => unit.projectExercise || unit.workshop?.codeExercise);
assert.strictEqual(codeUnits.length, 41);
assert(codeUnits.every((unit) => (unit.projectExercise || unit.workshop.codeExercise).referenceCode?.trim()), 'missing code answer');
console.log(JSON.stringify({units: units.length, questions, codeAnswers: codeUnits.length, interviewSummaries: units.length}, null, 2));
