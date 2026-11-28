const fs = require('fs');
const path = require('path');
const {chromium} = require('playwright');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'output/playwright');
fs.mkdirSync(output, {recursive: true});
const assert = (condition, message) => { if (!condition) throw new Error(message); };

async function inspect(browser, name, viewport, dark) {
  const page = await browser.newPage({viewport});
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('http://127.0.0.1:4173/#chapter-18', {waitUntil: 'networkidle'});
  await page.locator('#readerExpandAll').click();
  if (dark) await page.locator('#themeToggle').click();
  assert(await page.title() === 'DeepSeek Harness · Go 后端与 Agent 工程', `${name}: browser title`);
  assert(await page.locator('#interviewSummary dd').count() === 3, `${name}: missing module summary`);
  assert(await page.locator('#memoryCard .source-shelf a').count() >= 6, `${name}: missing chapter sources`);
  assert(await page.locator('#incidentCard').isVisible(), `${name}: introduction is hidden`);
  assert(await page.locator('#technicalCard').isVisible(), `${name}: main text is hidden`);
  assert(await page.locator('#exerciseCard').isVisible(), `${name}: exercise is hidden`);
  assert((await page.locator('#technicalCard').innerText()).includes('社区插件怎么选'), `${name}: missing plugin checklist`);
  const quiz = page.locator('#exerciseCard [data-quiz="0"]');
  assert(!(await quiz.innerText()).includes('陈平安：'), `${name}: old dialogue answer`);
  const exercise = page.locator('#exerciseCard [data-code-exercise]');
  const editor = exercise.locator('textarea.code-editor');
  const draft = await editor.inputValue();
  assert(await exercise.locator('.highlight-mirror .kw').count() > 0, `${name}: no syntax colors`);
  const answer = exercise.locator('.reference-answer');
  await answer.locator('summary').click();
  assert(await answer.locator('.code-line').count() > 3, `${name}: answer is empty`);
  assert(await editor.inputValue() === draft, `${name}: answer replaced draft`);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert(overflow <= 1, `${name}: ${overflow}px horizontal overflow`);
  assert(errors.length === 0, `${name}: ${errors.join(' | ')}`);
  await page.screenshot({path: path.join(output, `v18.9-${name}-reader-ui.png`), fullPage: true});
  await page.close();
  console.log(`${name}: continuous text, summary, question, code colors, answer, draft, overflow`);
}

async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    await inspect(browser, 'desktop-light', {width: 1440, height: 900}, false);
    await inspect(browser, 'small-light', {width: 320, height: 720}, false);
    await inspect(browser, 'mobile-dark', {width: 390, height: 844}, true);
    const page = await browser.newPage();
    await page.addInitScript(() => {
      localStorage.setItem('manga-go-version', '18.9.0');
      localStorage.setItem('jianjian-completed', JSON.stringify(['chapter-18']));
      localStorage.setItem('jianjian-answered', JSON.stringify(['chapter-18:0']));
      localStorage.setItem('manga-go-practices', JSON.stringify({'chapter-18': {code: 'package main\n// draft', codeOk: true}}));
    });
    await page.goto('http://127.0.0.1:4173/#chapter-18', {waitUntil: 'networkidle'});
    const migration = await page.evaluate(() => ({
      version: localStorage.getItem('manga-go-version'),
      backup: JSON.parse(localStorage.getItem('manga-go-backup-18.9.0') || '{}'),
      completed: JSON.parse(localStorage.getItem('jianjian-completed') || '[]'),
      answered: JSON.parse(localStorage.getItem('jianjian-answered') || '[]'),
      draft: JSON.parse(localStorage.getItem('manga-go-practices') || '{}')['chapter-18'],
    }));
    assert(migration.version === '19.2.0', 'content version did not update');
    assert(migration.backup.completed?.includes('chapter-18'), 'old progress was not backed up');
    assert(!migration.completed.includes('chapter-18') && !migration.answered.includes('chapter-18:0'), 'old answers still count');
    assert(migration.draft?.code === 'package main\n// draft' && !migration.draft.codeOk, 'draft was not preserved cleanly');
    await page.close();
    console.log('version update: old results backed up, old answers invalidated, code draft preserved');
  } finally { await browser.close(); }
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
