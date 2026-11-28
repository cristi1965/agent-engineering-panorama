const book = require('../interactive/data/book.json');

const units = book.chapters.flatMap((chapter) => [chapter, ...chapter.supplements]);
const rows = units.map((unit) => ({
  id: unit.id,
  title: unit.title,
  questions: (unit.selfCheck || []).map((quiz) => quiz.question),
  sources: (unit.sourceRefs || []).map((source) => ({label: source.label, url: source.url})),
}));

if (process.argv.includes('--json')) {
  console.log(JSON.stringify({book: book.title, units: rows}, null, 2));
} else {
  console.log(`# ${book.title} · 内容更新清单`);
  console.log(`\n${rows.length} 页，${rows.reduce((count, row) => count + row.questions.length, 0)} 道题，${rows.filter((row) => row.sources.length).length} 页有外部来源。链接覆盖不代表逐句核实。\n`);
  for (const row of rows) {
    console.log(`## ${row.id} · ${row.title}`);
    console.log(`来源：${row.sources.length ? row.sources.map((source) => `${source.label} (${source.url})`).join('；') : '待核对'}`);
    row.questions.forEach((question, index) => console.log(`${index + 1}. ${question}`));
    console.log('');
  }
}
