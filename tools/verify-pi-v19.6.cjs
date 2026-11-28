const fs=require('fs'),assert=require('assert').strict,crypto=require('crypto'),{chromium}=require('playwright');
const {comparisons}=require('./pi-comparison-v19.6.cjs');
const book=JSON.parse(fs.readFileSync('interactive/data/book.json','utf8'));const units=book.chapters.flatMap(c=>[c,...c.supplements]);
assert.equal(Object.keys(comparisons).length,8);
for(const [id,entry] of Object.entries(comparisons)){
 const unit=units.find(u=>u.id===id),sections=unit.engineeringArticle.sections.filter(s=>s.title===entry.title);
 assert.equal(sections.length,1,id);assert(sections[0].paragraphs.length>=3);assert(sections[0].table.rows.length>=3);
 for(const paragraph of sections[0].paragraphs)assert(!/学习|实战|面试|补页/.test(paragraph),id);
}
(async()=>{const browser=await chromium.launch({headless:true});try{
 for(const width of [1440,390]){
  const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:4173/#chapter-31',{waitUntil:'networkidle'});
  for(const [id,entry] of Object.entries(comparisons)){
   await page.locator(`.nav-item[data-unit="${id}"]`).evaluate(e=>e.click());
   const section=page.locator('#technicalCard > .engineering-article > .engineering-section').filter({has:page.locator('h4',{hasText:entry.title})});
   assert.equal(await section.count(),1,id);assert(await section.isVisible(),id);
   assert.equal(await section.locator('table').count(),1,id);
   const piRefs=page.locator('#referenceCard a').filter({hasText:'Pi'});assert(await piRefs.count()>=1,id);
   for(const a of await piRefs.all())assert(await a.isVisible(),id);
   assert.equal(await page.locator('#outlineLinks a').filter({hasText:entry.title}).count(),1,id);
   assert.equal(await page.locator('#chatCard .bubble:visible').count(),units.find(u=>u.id===id).dialogue.length,id);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=1,id);
  }
  await page.locator('.nav-item[data-unit="chapter-31"]').evaluate(e=>e.click());
  const title=comparisons['chapter-31'].title;await page.locator('#outlineLinks a').filter({hasText:title}).evaluate(e=>e.click());
  assert.equal(new URL(page.url()).hash,'#chapter-31');
  await page.screenshot({path:`docs/pi-v19.6/chapter-31-pi-${width}.png`,fullPage:false});
  assert.equal(errors.length,0,errors.join(';'));await page.close();
 }
 console.log('PASS Pi v19.6: 8 integrated comparison sections / tables / behavioral checks; visible official sources and outline links; 1440/390px no overflow; unchanged dialogue counts; chapter hash retained; zero page errors');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1);});
