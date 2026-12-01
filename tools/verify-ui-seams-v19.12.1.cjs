const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{const browser=await chromium.launch();try{const page=await browser.newPage({reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 for(const width of [1440,1280,1024,390,320])for(const dark of [false,true]){
  await page.setViewportSize({width,height:1000});await page.goto('http://127.0.0.1:4173/#chapter-17',{waitUntil:'networkidle'});await page.evaluate(dark=>document.body.classList.toggle('dark',dark),dark);
  const seam=await page.locator('.unit-header').evaluate(e=>({border:getComputedStyle(e).borderBottomWidth,bottom:e.getBoundingClientRect().bottom,tab:document.querySelector('#readingSections').getBoundingClientRect().top}));assert.equal(seam.border,'0px');assert(seam.tab-seam.bottom>=20,'header/tab spacing');
  assert.equal(await page.locator('#reader-panel-read .scenario-note').count(),0,'dev article should not carry store context');
  for(const tab of ['practice','reference','read']){
   await page.locator('#reader-tab-'+tab).click();
   const box=await page.locator('#readingSections').boundingBox(),header=await page.locator('.topbar').boundingBox();assert(box.y>=header.y+header.height-1,'sticky header overlap');
   for(const selector of ['#reader-tab-read','#reader-tab-practice','#reader-tab-reference','#readerExpandAll']){const b=await page.locator(selector).boundingBox();assert(b.x>=box.x+3&&b.x+b.width<=box.x+box.width-3,'tab safety inset '+selector);}
   assert(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=1));
  }
  if([1440,390].includes(width))await page.screenshot({path:`docs/ui-seams-v19.12.1/article-${width}-${dark?'dark':'light'}.png`});
  await page.goto('http://127.0.0.1:4173/#chapter-32',{waitUntil:'networkidle'});const context=page.locator('#reader-panel-read .scenario-note');assert(await context.isVisible());assert.equal(await context.locator('details').getAttribute('open'),null);assert((await context.boundingBox()).height<70);
  await context.locator('summary').focus();await page.keyboard.press('Enter');assert.notEqual(await context.locator('details').getAttribute('open'),null);assert((await context.innerText()).includes('虚构'));await page.keyboard.press('Enter');
  if([1440,390].includes(width))await page.screenshot({path:`docs/ui-seams-v19.12.1/sql-${width}-${dark?'dark':'light'}.png`});
 }
 assert.deepEqual(errors,[]);console.log('PASS UI seams: no duplicate header rule, >=20px header/tab separation; 5 widths × 2 themes, tab safe insets, sticky header clearance, no overflow/errors, dev/store context placement, compact disclosure and keyboard expansion.');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1)});
