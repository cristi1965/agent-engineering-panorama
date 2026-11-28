const fs = require('fs');
const path = require('path');
const {chromium} = require('playwright');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'output/playwright');
fs.mkdirSync(output, {recursive:true});
const book = JSON.parse(fs.readFileSync(path.join(root, 'interactive/data/book.json'), 'utf8'));
const refs = JSON.parse(fs.readFileSync(path.join(root, 'runner/reference-solutions-v18.9.json'), 'utf8'));
const ids = [
  'supplement-dewu-agent-gateway',
  'supplement-deepseek-plugin-effects',
  'supplement-deepseek-subagent-drain',
  'supplement-deepseek-compaction-transaction',
  'supplement-dewu-data-minimum',
  'supplement-dewu-log-evidence',
  'supplement-dewu-ai-review-gate',
  'supplement-dewu-spec-harness',
];
const units = book.chapters.flatMap((chapter) => [chapter, ...chapter.supplements]);

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function auditViewport(browser, name, viewport, screenshotID) {
  const context = await browser.newContext({viewport});
  const page = await context.newPage();
  const errors = [];
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('pageerror', (error) => errors.push(error.message));
  const checks = [];

  for (const id of ids) {
    const unit = units.find((item) => item.id === id);
    await page.goto(`http://127.0.0.1:4173/#${id}`, {waitUntil:'networkidle'});
    await page.locator('#unitTitle').waitFor({state:'visible'});
    assert((await page.locator('#unitTitle').textContent()).startsWith('必做练习 · '), `${id}: unclear unit label`);
    assert(await page.locator('#memoryCard .eli5-steps > div').count() === 4, `${id}: missing four-step ELI5`);
    assert(await page.locator('#memoryCard .source-shelf a').count() === unit.sourceRefs.length, `${id}: source count mismatch`);
    assert(!/补页|学习|练拳铸胚|闯祸现场/.test(await page.locator('body').innerText()), `${id}: outdated visible wording`);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert(overflow <= 1, `${id}: horizontal overflow ${overflow}px`);
    checks.push({id, eli5:4, sources:unit.sourceRefs.length, overflow});
  }

  await page.goto(`http://127.0.0.1:4173/#${screenshotID}`, {waitUntil:'networkidle'});
  await page.locator('#memoryCard .eli5-steps').waitFor({state:'visible'});
  await page.screenshot({path:path.join(output, `v18.9-${name}-eli5.png`), fullPage:true});
  await page.locator('button[data-stage="practice"]').click();
  const editor = page.locator('#exerciseCard [data-code-exercise] .code-editor');
  await editor.fill(refs[screenshotID].code);
  await page.locator('#exerciseCard [data-run-exercise]').click();
  await page.locator('#exerciseCard [data-code-exercise] .run-result.success').waitFor({state:'visible', timeout:30000});

  const unit = units.find((item) => item.id === screenshotID);
  for (let index = 0; index < unit.selfCheck.length; index += 1) {
    const fieldset = page.locator(`#exerciseCard [data-quiz="${index}"]`);
    await fieldset.locator(`input[value="${unit.selfCheck[index].correctIndex}"]`).check();
    await fieldset.locator('[data-submit-answer]').click();
    await fieldset.locator('.answer').waitFor({state:'visible'});
  }
  await page.locator('#completeButton').click();
  await page.getByText('本节已完成', {exact:true}).last().waitFor({state:'visible', timeout:10000});
  assert(await page.evaluate((id) => JSON.parse(localStorage.getItem('jianjian-completed') || '[]').includes(id), screenshotID), `${screenshotID}: completion not persisted`);
  await page.screenshot({path:path.join(output, `v18.9-${name}.png`), fullPage:true});
  await page.reload({waitUntil:'networkidle'});
  await page.waitForFunction(() => document.querySelector('#completeButton')?.textContent.includes('本节已完成'));
  assert((await page.locator('#completeButton').textContent()).includes('本节已完成'), `${screenshotID}: completion did not revalidate`);
  assert(errors.length === 0, `${name}: console errors: ${errors.join(' | ')}`);
  await context.close();
  return {name, viewport, checks, completed:screenshotID, reloadRevalidated:true, consoleErrors:errors};
}

async function auditResponsiveNavigation(browser) {
  const context = await browser.newContext({viewport:{width:1440,height:900}});
  const page = await context.newPage();
  const errors = [];
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('http://127.0.0.1:4173/#supplement-dewu-spec-harness', {waitUntil:'networkidle'});

  const expanded = await page.evaluate(() => ({
    track:getComputedStyle(document.querySelector('.app-shell')).gridTemplateColumns,
    mainX:document.querySelector('.main-content').getBoundingClientRect().x,
  }));
  await page.locator('#sidebarCollapse').click();
  await page.waitForTimeout(300);
  const collapsed = await page.evaluate(() => ({
    track:getComputedStyle(document.querySelector('.app-shell')).gridTemplateColumns,
    mainX:document.querySelector('.main-content').getBoundingClientRect().x,
    expanded:document.querySelector('#sidebarCollapse').getAttribute('aria-expanded'),
  }));
  assert(parseFloat(expanded.track) === 258, `desktop: expected 258px sidebar, got ${expanded.track}`);
  assert(parseFloat(collapsed.track) === 72, `desktop: expected 72px collapsed sidebar, got ${collapsed.track}`);
  assert(collapsed.mainX < expanded.mainX, 'desktop: main content did not reflow after collapse');
  assert(collapsed.expanded === 'false', 'desktop: collapse control aria-expanded mismatch');

  const narrowChecks = [];
  for (const width of [320, 350, 390, 900]) {
    await page.setViewportSize({width, height:800});
    await page.waitForTimeout(300);
    const metrics = await page.evaluate(() => {
      const sidebar = document.querySelector('#chapterSidebar');
      const sidebarRect = sidebar.getBoundingClientRect();
      const main = document.querySelector('.main-content').getBoundingClientRect();
      const brand = document.querySelector('.brand').getBoundingClientRect();
      const actions = document.querySelector('.top-actions').getBoundingClientRect();
      return {
        sidebarClass:sidebar.className,
        sidebarInert:sidebar.inert,
        sidebarHidden:sidebar.getAttribute('aria-hidden'),
        sidebarRight:sidebarRect.right,
        mainWidth:main.width,
        overflow:document.documentElement.scrollWidth - document.documentElement.clientWidth,
        topbarFits:brand.left >= 0 && actions.right <= innerWidth && brand.right <= actions.left,
      };
    });
    assert(!metrics.sidebarClass.includes('collapsed'), `${width}px: desktop collapsed state leaked into mobile`);
    assert(metrics.sidebarInert && metrics.sidebarHidden === 'true', `${width}px: closed drawer remained interactive`);
    assert(metrics.sidebarRight <= 1, `${width}px: closed drawer still covers ${metrics.sidebarRight}px of the viewport`);
    assert(Math.abs(metrics.mainWidth - width) <= 1, `${width}px: main width ${metrics.mainWidth}px`);
    assert(metrics.overflow <= 1, `${width}px: horizontal overflow ${metrics.overflow}px`);
    assert(metrics.topbarFits, `${width}px: topbar controls overlap or leave viewport`);
    narrowChecks.push({width, ...metrics});
    if (width === 320) await page.screenshot({path:path.join(output, 'v18.9-ui-mobile-320.png'), fullPage:false});
  }

  await page.setViewportSize({width:350,height:800});
  await page.locator('#menuToggle').click();
  await page.waitForTimeout(300);
  const opened = await page.evaluate(() => {
    const sidebar = document.querySelector('#chapterSidebar');
    return {
      width:sidebar.getBoundingClientRect().width,
      navDisplay:getComputedStyle(document.querySelector('#chapterNav')).display,
      closeDisplay:getComputedStyle(document.querySelector('#sidebarCollapse')).display,
      bodyOverflow:getComputedStyle(document.body).overflow,
      focusInside:sidebar.contains(document.activeElement),
    };
  });
  assert(opened.width >= 250, `350px: drawer stayed collapsed at ${opened.width}px`);
  assert(opened.navDisplay !== 'none', '350px: chapter list is hidden in open drawer');
  assert(opened.closeDisplay !== 'none', '350px: drawer close control is hidden');
  assert(opened.bodyOverflow === 'hidden', '350px: background scroll is not locked');
  assert(opened.focusInside, '350px: focus did not enter the open drawer');
  await page.screenshot({path:path.join(output, 'v18.9-ui-drawer-350.png'), fullPage:false});

  await page.locator('#sidebarCollapse').focus();
  await page.keyboard.press('Shift+Tab');
  assert(await page.evaluate(() => document.querySelector('#chapterSidebar').contains(document.activeElement)), '350px: focus escaped the drawer');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  const escaped = await page.evaluate(() => ({
    open:document.querySelector('#chapterSidebar').classList.contains('open'),
    active:document.activeElement?.id,
    inert:document.querySelector('#chapterSidebar').inert,
    bodyOverflow:getComputedStyle(document.body).overflow,
  }));
  assert(!escaped.open && escaped.active === 'menuToggle' && escaped.inert, '350px: Escape did not close and restore focus');
  assert(escaped.bodyOverflow !== 'hidden', '350px: background remained locked after close');

  await page.setViewportSize({width:900,height:800});
  await page.locator('#menuToggle').click();
  await page.waitForTimeout(300);
  const breakpointOpened = await page.evaluate(() => {
    const sidebar = document.querySelector('#chapterSidebar');
    return {
      width:sidebar.getBoundingClientRect().width,
      visible:getComputedStyle(document.querySelector('#chapterNav')).display !== 'none',
      focusInside:sidebar.contains(document.activeElement),
      bodyOverflow:getComputedStyle(document.body).overflow,
    };
  });
  assert(breakpointOpened.width >= 300 && breakpointOpened.visible && breakpointOpened.focusInside, '900px: drawer did not open fully');
  assert(breakpointOpened.bodyOverflow === 'hidden', '900px: background remained scrollable');
  await page.locator('#chapterNav [data-unit="chapter-22"]').click();
  const breakpointSelected = await page.evaluate(() => ({
    unit:location.hash,
    open:document.querySelector('#chapterSidebar').classList.contains('open'),
    inert:document.querySelector('#chapterSidebar').inert,
    bodyOverflow:getComputedStyle(document.body).overflow,
  }));
  assert(breakpointSelected.unit === '#chapter-22' && !breakpointSelected.open && breakpointSelected.inert, '900px: choosing a chapter did not close the drawer');
  assert(breakpointSelected.bodyOverflow !== 'hidden', '900px: selecting a chapter left background locked');
  await page.locator('#menuToggle').click();
  await page.keyboard.press('Escape');
  const breakpointEscaped = await page.evaluate(() => ({
    open:document.querySelector('#chapterSidebar').classList.contains('open'),
    focus:document.activeElement?.id,
    inert:document.querySelector('#chapterSidebar').inert,
  }));
  assert(!breakpointEscaped.open && breakpointEscaped.focus === 'menuToggle' && breakpointEscaped.inert, '900px: Escape did not restore menu focus');

  await page.setViewportSize({width:901,height:800});
  await page.waitForTimeout(350);
  const restored = await page.evaluate(() => ({
    track:getComputedStyle(document.querySelector('.app-shell')).gridTemplateColumns,
    inert:document.querySelector('#chapterSidebar').inert,
    hidden:document.querySelector('#chapterSidebar').hasAttribute('aria-hidden'),
  }));
  assert(parseFloat(restored.track) === 72, `901px: desktop collapsed preference was not restored: ${restored.track}`);
  assert(!restored.inert && !restored.hidden, '901px: desktop sidebar stayed hidden or inert');
  assert(errors.length === 0, `responsive navigation console errors: ${errors.join(' | ')}`);
  await context.close();
  return {expanded, collapsed, narrowChecks, opened, escaped, breakpointOpened, breakpointSelected, breakpointEscaped, restored, consoleErrors:errors};
}

(async () => {
  const browser = await chromium.launch({headless:true});
  try {
    const responsiveNavigation = await auditResponsiveNavigation(browser);
    const desktop = await auditViewport(browser, 'desktop', {width:1440,height:1000}, 'supplement-dewu-spec-harness');
    const mobile = await auditViewport(browser, 'mobile', {width:390,height:844}, 'supplement-deepseek-compaction-transaction');
    const evidence = {version:book.version, url:'http://127.0.0.1:4173/', responsiveNavigation, desktop, mobile, checkedAt:new Date().toISOString()};
    fs.writeFileSync(path.join(root, 'evidence/browser-v18.9.json'), JSON.stringify(evidence, null, 2) + '\n');
    console.log(JSON.stringify(evidence, null, 2));
  } finally {
    await browser.close();
  }
})().catch((error) => { console.error(error); process.exit(1); });
