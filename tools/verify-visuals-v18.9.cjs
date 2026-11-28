const fs = require('fs');
const path = require('path');
const {chromium} = require('playwright');

const root = path.resolve(__dirname, '..');
const units = JSON.parse(fs.readFileSync(path.join(root, 'interactive/data/book.json'), 'utf8'))
  .chapters.flatMap((chapter) => [chapter, ...chapter.supplements]);
const output = path.join(root, 'output/playwright');
fs.mkdirSync(output, {recursive: true});

function check(condition, message) {
  if (!condition) throw new Error(message);
}

async function inspect(page, unit) {
  await page.evaluate((id) => { location.hash = id; }, unit.id);
  await page.waitForFunction((id) => document.querySelector('#incidentCard [data-visual-unit]')?.dataset.visualUnit === id, unit.id);
  const map = page.locator('#incidentCard [data-visual-map]');
  const nodes = map.locator('[data-visual-node]');
  check(await nodes.count() === unit.visual.nodes.length, `${unit.id}: node count`);
  await nodes.last().click();
  check((await map.locator('[data-visual-detail]').innerText()).length > 0, `${unit.id}: empty detail`);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check(overflow <= 1, `${unit.id}: ${overflow}px overflow`);
}

async function main() {
  check(units.length === 95 && units.every((unit) => unit.visual), 'book coverage is incomplete');
  const browser = await chromium.launch({headless: true});
  try {
    for (const [name, viewport] of Object.entries({desktop: {width: 1440, height: 900}, mobile: {width: 390, height: 844}})) {
      const page = await browser.newPage({viewport});
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.goto('http://127.0.0.1:4173/#' + units[0].id, {waitUntil: 'networkidle'});
      for (const unit of units) await inspect(page, unit);
      const payment = units.find((unit) => unit.visual.type === 'payment');
      await page.evaluate((id) => { location.hash = id; }, payment.id);
      await page.waitForFunction((id) => document.querySelector('#incidentCard [data-visual-unit]')?.dataset.visualUnit === id, payment.id);
      const map = page.locator('#incidentCard [data-visual-map]');
      const price = map.locator('[data-price]');
      const paid = map.locator('[data-paid]');
      for (const [amount, expected] of [[5, 1], [7, 2], [10, 3]]) {
        await price.fill('7');
        await paid.fill(String(amount));
        check(await map.locator(`[data-visual-node="${expected}"]`).getAttribute('aria-pressed') === 'true', `payment branch ${amount}`);
      }
      await map.locator('[data-visual-node="1"]').focus();
      await page.keyboard.press('Enter');
      check(await map.locator('[data-visual-node="1"]').getAttribute('aria-pressed') === 'true', 'keyboard branch selection');
      await page.screenshot({path: path.join(output, `v18.9-${name}-payment-visual.png`), fullPage: true});
      check(errors.length === 0, `${name}: ${errors.join(' | ')}`);
      await page.close();
      console.log(`${name}: 95 pages, payment branches, keyboard, no overflow`);
    }
  } finally {
    await browser.close();
  }
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
