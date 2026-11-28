const assert=require('assert').strict;
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
 for(const width of [1440,1280,1024,390,320])for(const dark of [false,true]){
  const context=await browser.newContext({viewport:{width,height:900},permissions:['clipboard-read','clipboard-write'],reducedMotion:'reduce'});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:4173/#chapter-24',{waitUntil:'networkidle'});
  if(dark)await page.locator('#themeToggle').click();
  assert.equal(await page.locator('#themeToggle').getAttribute('aria-pressed'),String(dark));
  assert.equal(await page.locator('#outlineDisclosure').evaluate(e=>e.open),width>1200);
  if(width<=1200)await page.locator('#outlineDisclosure summary').click();
  await page.locator('[data-outline="2"]').click();
  await page.waitForTimeout(100);
  assert.equal(new URL(page.url()).hash,'#chapter-24');
  assert(await page.evaluate(()=>document.activeElement.id.startsWith('reader-section-')));
  assert.equal(await page.locator('#outlineDisclosure').evaluate(e=>e.open),width>1200);
  await page.locator('#readerExpandAll').click();
  await page.locator('[data-copy-snippet]').first().click();
  const code=await page.locator('.engineering-code code').first().textContent();
  assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),code);
  assert.equal(await page.locator('#toast').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(32, 59, 50)');
  assert.equal(await page.locator('#toast').evaluate(e=>getComputedStyle(e).color),'rgb(241, 250, 245)');
  if(width<=900){
   await page.locator('#menuToggle').click();assert.equal(await page.locator('#menuToggle').getAttribute('aria-expanded'),'true');
   await page.keyboard.press('Escape');assert.equal(await page.locator('#menuToggle').getAttribute('aria-expanded'),'false');
   assert.equal(await page.evaluate(()=>document.activeElement.id),'menuToggle');
  }
  await page.locator('#unitTitle').scrollIntoViewIfNeeded();
  assert(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=1);
  await page.screenshot({path:`/tmp/reader-v19.3-${width}-${dark?'dark':'light'}.png`});
  assert.equal(errors.length,0,errors.join(';'));await context.close();
 }
 console.log('PASS 5 widths x 2 themes: outline, route retention, focus, code clipboard, toast contrast, mobile menu/Escape, no overflow/page errors');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
