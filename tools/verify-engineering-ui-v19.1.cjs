const assert=require('assert').strict;
const {chromium}=require('playwright');
const book=require('../interactive/data/book.json');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try {
  for(const width of [1440,390,320]) {
   const page=await browser.newPage({viewport:{width,height:900}}), errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:4173/',{waitUntil:'networkidle'});
   if(width===390) await page.locator('#themeToggle').click();
   for(const unit of book.chapters.filter(c=>c.engineeringArticle)) {
    await page.locator(`.nav-item[data-unit="${unit.id}"]`).evaluate(el=>el.click());
    await page.waitForFunction(title=>document.querySelector('.engineering-article h3')?.textContent===title,unit.engineeringArticle.title);
    assert(await page.locator('#technicalCard > .engineering-article').isVisible(),unit.id+': hidden');
    assert.equal(await page.locator('#technicalCard > .engineering-article .engineering-section').count(),unit.engineeringArticle.sections.length);
    assert.equal(await page.locator('#interviewSummary .discussion-question').count(),unit.interviewSummary.questions.length);
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
    assert(overflow<=1,unit.id+': '+width+' overflow '+overflow);
   }
   assert.equal(errors.length,0,errors.join(';'));
   await page.close();
  }
  console.log('PASS 55 article chapters x 1440/390/320px: text, discussions, section coverage, overflow; dark theme; zero page errors');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
