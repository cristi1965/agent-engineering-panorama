const book = require('../interactive/data/book.json');

const units = book.chapters.flatMap((chapter) => [chapter, ...chapter.supplements]);
const urls = [...new Set(units.flatMap((unit) => unit.sourceRefs.map((ref) => ref.url)))];
const missing = units.filter((unit) => !unit.sourceRefs?.length).map((unit) => unit.id);
if (units.length !== 275 || missing.length) throw new Error(`missing sources: ${missing.join(', ')}`);
for (const unit of units) {
  for (const ref of unit.sourceRefs) {
    if (!ref.label?.trim() || !ref.use?.trim() || !/^https:\/\//.test(ref.url)) throw new Error(`invalid source: ${unit.id}`);
  }
}

async function liveCheck() {
  const bad = [];
  for (let offset = 0; offset < urls.length; offset += 8) {
    await Promise.all(urls.slice(offset, offset + 8).map(async (url) => {
      try {
        const response = await fetch(url, {method: 'HEAD', signal: AbortSignal.timeout(15000)});
        if (!response.ok) bad.push(`${response.status} ${url}`);
      } catch (error) { bad.push(`${error.message} ${url}`); }
    }));
  }
  if (bad.length) throw new Error(`unreachable sources:\n${bad.join('\n')}`);
  console.log(`PASS ${urls.length}/${urls.length} source URLs reachable`);
}

console.log(`PASS ${units.length}/${units.length} pages have source references`);
if (process.argv.includes('--live')) liveCheck().catch((error) => { console.error(error); process.exitCode = 1; });
