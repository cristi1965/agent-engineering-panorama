const book = require('../interactive/data/book.json');
const http = require('http');

const units = book.chapters.flatMap((chapter) => [chapter, ...chapter.supplements]);
const exercises = units.filter((unit) => unit.projectExercise || unit.workshop?.codeExercise);

async function check(unit) {
  const exercise = unit.projectExercise || unit.workshop.codeExercise;
  const body = JSON.stringify({unitId: `exercise-${unit.id}`, code: exercise.referenceCode});
  const result = await new Promise((resolve, reject) => {
    const request = http.request('http://127.0.0.1:4173/api/run', {method: 'POST', headers: {'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body)}}, (response) => {
      let text = '';
      response.on('data', (chunk) => { text += chunk; });
      response.on('end', () => { try { resolve(JSON.parse(text)); } catch (error) { reject(error); } });
    });
    request.on('error', reject);
    request.end(body);
  });
  if (!result.ok) throw new Error(`${unit.id}: ${String(result.output || result.message).slice(0, 320)}`);
  return unit.id;
}

async function main() {
  if (exercises.length !== 41) throw new Error(`expected 41 exercises, got ${exercises.length}`);
  for (let index = 0; index < exercises.length; index += 2) {
    const passed = await Promise.all(exercises.slice(index, index + 2).map(check));
    console.log(passed.join(', '));
  }
  console.log(`PASS ${exercises.length}/${exercises.length} reference answers`);
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
