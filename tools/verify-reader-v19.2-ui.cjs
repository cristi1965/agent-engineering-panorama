const assert=require('assert').strict;
const {chromium}=require('playwright');
const book=require('../interactive/data/book.json');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try {
  for(const width of [1440,390,320]) {
   const page=await browser.newPage({viewport:{width,height:900}}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:4173/',{waitUntil:'networkidle'});
   if(width===390)await page.locator('#themeToggle').click();
   await page.locator('[data-navigation-view="capability"]').evaluate(e=>e.click());
   assert.equal(await page.locator('.capability-group').count(),14);
   assert.equal(await page.locator('#capabilityEntrances button').count(),12);
   const ids=await page.locator('.nav-item').evaluateAll(es=>es.map(e=>e.dataset.unit));
   assert.equal(ids.length,275);assert.equal(new Set(ids).size,275);
   for(const group of book.navigation.groups) {
    await page.locator(`.nav-item[data-unit="${group.entryId}"]`).evaluate(e=>e.click());
    assert.equal(await page.locator('#unitVolume').textContent(),group.title);
   }
   for(const id of ['chapter-1','chapter-10','chapter-17','chapter-25','chapter-33','supplement-anonymous-agent-project']) {
    await page.locator(`.nav-item[data-unit="${id}"]`).evaluate(e=>e.click());
    await page.locator('#readerExpandAll').click();
    const text=await page.locator('#unitView').innerText();
    assert(!/先看懂|再动手|1 先懂|2 会读|3 会做/.test(text),id+': staged slogan');
    assert.equal(await page.locator('#technicalCard > .engineering-article').count(),1);
    assert((await page.locator('#incidentCard').boundingBox()).y<(await page.locator('#chatCard').boundingBox()).y,id+': scene order');
    assert((await page.locator('#technicalCard').boundingBox()).y<(await page.locator('#chatCard').boundingBox()).y,id+': article precedes dialogue');
    assert.equal(await page.locator('.concept-reference').getAttribute('open'),null);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)<=1,id+': overflow');
   }
   if(width===390)await page.screenshot({path:'/tmp/book-v19.2-mobile.png',fullPage:false});
   await page.locator('.nav-item[data-unit="chapter-10"]').evaluate(e=>e.click());
   await page.locator('#nextButton').click();
   const order=book.navigation.groups.flatMap(g=>g.unitIds);
   assert.equal(new URL(page.url()).hash,'#'+order[order.indexOf('chapter-10')+1]);
   assert.equal(errors.length,0,errors.join(';'));
   await page.close();
  }
  console.log('PASS 12 module entrances + 275 unique routes, article order, no staged slogans, folded references, navigation order, 1440/390/320px + dark theme');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
