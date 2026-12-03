const {applyHarnessIntegration} = require('./harness-integration-v19.9.cjs');
const {applyEditorialCoherence} = require('./editorial-coherence-v19.8.cjs');
const fs = require('fs');
const path = require('path');
const {applyHorizontalDiagrams} = require('./horizontal-diagrams-v19.8.cjs');
const {applyDiagrams} = require('./diagrams-v19.7.cjs');
const {applyAgentPatterns} = require('./agent-patterns-v19.7.cjs');
const {applyPiComparison} = require('./pi-comparison-v19.6.cjs');
const {applyDialogue} = require('./dialogue-v19.5.cjs');
const {applyLabRoute} = require('./lab-route-v19.5.cjs');
const {applyReader} = require('./reader-v19.2.cjs');
const {applyNavigation} = require('./navigation-v19.2.cjs');
const {applyEngineering} = require('./engineering-v19.1.cjs');
const {applyPlainLanguage} = require('./plain-language-v18.9.cjs');
const {modelChapters} = require('./model-foundations-v18.11.cjs');
const {mysqlChapters, mysqlRubrics} = require('./mysql-chapter-v18.13.cjs');
const {applyAnonymousAgentCase} = require('./anonymous-agent-case-v18.16.cjs');
const {applyAnonymousAgentLedger} = require('./anonymous-agent-ledger-v18.16.cjs');
const {applyAgentProjectModules} = require('./agent-project-modules-v18.17.cjs');
const {applySupplementEditorial} = require('./editorial-supplements-v19.cjs');
const {applyAgentEditorial} = require('./editorial-agent-v19.cjs');
const {applyGoEditorial} = require('./editorial-go-v19.cjs');
const {applyModelSqlEditorial} = require('./editorial-model-sql-v19.cjs');

const root = path.resolve(__dirname, '..');
const bookPath = path.join(root, 'interactive/data/book.json');
const exercisesPath = path.join(root, 'runner/exercises.json');
const lessons = JSON.parse(fs.readFileSync(path.join(root, 'source/v18.9-lessons.json'), 'utf8'));
const exerciseSource = JSON.parse(fs.readFileSync(path.join(root, 'source/v18.9-exercises.json'), 'utf8'));
const book = JSON.parse(fs.readFileSync(bookPath, 'utf8'));
book.chapters = book.chapters.filter((chapter) => chapter.number <= 24);
for (const chapter of book.chapters) {
  chapter.supplements = chapter.supplements.filter((item) => item.id !== 'supplement-anonymous-agent-project' && !item.id.startsWith('supplement-agent-module-'));
}
const exercises = JSON.parse(fs.readFileSync(exercisesPath, 'utf8'));
const references = {};
const editorialReferences = {
  ...require('./reference-answers-early.cjs'),
  ...require('./reference-answers-late.cjs'),
};

for (const lesson of lessons) {
  const chapter = book.chapters.find((item) => item.id === 'chapter-' + lesson.chapter);
  if (!chapter) throw new Error('missing chapter ' + lesson.chapter);
  const exercise = exerciseSource[lesson.exerciseKey];
  if (!exercise) throw new Error('missing exercise ' + lesson.exerciseKey);
  lesson.projectExercise.code = exercise.code;
  lesson.volume = JSON.parse(JSON.stringify(chapter.volume));
  delete lesson.exerciseKey;
  chapter.supplements = chapter.supplements.filter((item) => item.id !== lesson.id);
  chapter.supplements.push(lesson);
  chapter.supplements.sort((a, b) => String(a.number).localeCompare(String(b.number), 'en', {numeric:true}));
  exercises[lesson.id] = {code:exercise.code, test:exercise.test};
  references[lesson.id] = {code:exercise.reference, test:exercise.test};
}

function cleanVisibleTerms(value, key) {
  if (Array.isArray(value)) return value.map((item) => cleanVisibleTerms(item, ''));
  if (!value || typeof value !== 'object') return value;
  for (const [childKey, child] of Object.entries(value)) {
    if (typeof child === 'string') {
      let next = child;
      if (childKey === 'title' && next.startsWith('补页 ')) next = next.slice(3);
      next = next.split('这张补页').join('这节课');
      next = next.split('本补页').join('本节课');
      next = next.split('补页再接').join('下一节再接');
      value[childKey] = next;
    } else {
      cleanVisibleTerms(child, childKey);
    }
  }
  return value;
}
cleanVisibleTerms(book, '');
applyPlainLanguage(book);
applyAnonymousAgentCase(book);
applyAnonymousAgentLedger(book);
applyAgentProjectModules(book);
book.chapters.push(...modelChapters);
book.chapters.push(...mysqlChapters);
applyGoEditorial(book);
applyModelSqlEditorial(book);
applyAgentEditorial(book);
applySupplementEditorial(book);
applyEngineering(book);
applyReader(book);
applyPiComparison(book);
applyDiagrams(book);
applyAgentPatterns(book);
require('./framework-guide-v19.10.cjs').applyFrameworkGuide(book);
applyHorizontalDiagrams(book);
applyNavigation(book);
applyDialogue(book);
applyEditorialCoherence(book);
applyLabRoute(book,root);
applyHarnessIntegration(book);
book.structureRevision="19.5.0";
for (const unit of book.chapters.flatMap(c => [c, ...c.supplements])) {
  for (const key of ['principles', 'opening']) {
    if (Array.isArray(unit[key])) unit[key] = [...new Set(unit[key])];
  }
  if (unit.deepDive?.items) unit.deepDive.items = [...new Set(unit.deepDive.items)];
  for (const ref of unit.sourceRefs || []) {
    if (ref.url === 'https://gin-gonic.com/en/docs/examples/using-middleware/') ref.url = 'https://gin-gonic.com/en/docs/middleware/using-middleware/';
  }
  for (const quiz of unit.selfCheck || []) {
    if (quiz.answer !== quiz.choices[quiz.correctIndex]) {
      quiz.feedback[quiz.correctIndex] = quiz.answer;
      quiz.answer = quiz.choices[quiz.correctIndex];
    }
  }
}
const rubricsPath = path.join(root, 'runner/rubrics.json');
const rubrics = JSON.parse(fs.readFileSync(rubricsPath, 'utf8'));
for (const [id, answers] of Object.entries(mysqlRubrics)) rubrics[id] = answers.map((answer) => [answer]);
fs.writeFileSync(rubricsPath, JSON.stringify(rubrics, null, 2) + '\n');
const allReferences = {...editorialReferences, ...Object.fromEntries(Object.entries(references).map(([id, entry]) => [id, entry.code]))};
let codeExerciseCount = 0;
for (const unit of book.chapters.flatMap((chapter) => [chapter, ...chapter.supplements])) {
  const exercise = unit.projectExercise || unit.workshop?.codeExercise;
  if (!exercise) continue;
  const reference = allReferences[unit.id];
  if (!reference?.trim()) throw new Error(`missing reference answer: ${unit.id}`);
  exercise.referenceCode = reference;
  codeExerciseCount++;
}
if (Object.keys(allReferences).length !== codeExerciseCount) throw new Error('unused reference answer');

require('./mixue-scenario.cjs').applyMixueScenario(book);
require('./prose-v19.12.cjs').applyPlainProse(book);
require('./spacex-platform-v19.13.cjs').applySpacexPlatform(book);
book.version = '19.2.0';
function copyTree(from, to) {
  fs.mkdirSync(to, {recursive:true});
  for (const entry of fs.readdirSync(from, {withFileTypes:true})) {
    const source = path.join(from, entry.name), target = path.join(to, entry.name);
    if (entry.isDirectory()) copyTree(source, target); else fs.copyFileSync(source, target);
  }
}
copyTree(path.join(root, 'labs/minimal-agent'), path.join(root, 'interactive/labs/minimal-agent'));
copyTree(path.join(root, 'labs/incident-agent-lab'), path.join(root, 'interactive/labs/incident-agent-lab'));
copyTree(path.join(root, 'labs/dev-agent'), path.join(root, 'interactive/labs/dev-agent'));
copyTree(path.join(root, 'labs/ledger-agent'), path.join(root, 'interactive/labs/ledger-agent'));
copyTree(path.join(root, 'labs/harness-lab'), path.join(root, 'interactive/labs/harness-lab'));
book.stats = {
  chapters: book.chapters.length,
  supplements: book.chapters.reduce((sum, chapter) => sum + chapter.supplements.length, 0),
  dialogueTurns: book.chapters.reduce((sum, chapter) => sum + chapter.dialogue.length + chapter.supplements.reduce((n, item) => n + item.dialogue.length, 0), 0),
  codeBlocks: book.chapters.reduce((sum, chapter) => sum + (chapter.code ? 1 : 0) + chapter.supplements.reduce((n, item) => n + (item.code ? 1 : 0), 0), 0),
};

fs.writeFileSync(bookPath, JSON.stringify(book, null, 2) + '\n');
fs.writeFileSync(exercisesPath, JSON.stringify(exercises, null, 2) + '\n');
fs.writeFileSync(path.join(root, 'runner/reference-solutions-v18.9.json'), JSON.stringify(references, null, 2) + '\n');
require('./render-question-radar.cjs');
console.log(JSON.stringify({version:book.version, stats:book.stats, added:lessons.map((item)=>item.id)}, null, 2));
