const assert=require('assert').strict,{chromium}=require('playwright'),book=require('../interactive/data/book.json');
const units=book.chapters.flatMap(c=>[c,...c.supplements]);
(async()=>{const browser=await chromium.launch(),page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(e.message));try{
await page.goto('http://127.0.0.1:4173/',{waitUntil:'networkidle'});
for(const unit of units){await page.locator(`.nav-item[data-unit="${unit.id}"]`).evaluate(e=>e.click());await page.waitForFunction(id=>location.hash==='#'+id,unit.id);
for(const tab of['read','practice','reference','all']){
 if(tab==='all')await page.locator('#readerExpandAll').click();else await page.locator('#reader-tab-'+tab).click();
 const result=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth-innerWidth,text:document.querySelector('#unitView').innerText,bubbles:document.querySelectorAll('#chatCard .bubble').length,visibleBubbles:[...document.querySelectorAll('#chatCard .bubble')].filter(e=>e.getClientRects().length).length,sources:[...document.querySelectorAll('#referenceCard .source-shelf a')].filter(e=>e.getClientRects().length).length,panels:[...document.querySelectorAll('[data-reader-panel]')].filter(e=>!e.hidden).map(e=>e.dataset.readerPanel),discussions:document.querySelectorAll('#interviewSummary .discussion-question').length}));
 assert(result.overflow<=1,unit.id+' '+tab+' overflow '+result.overflow);assert(!/学习|实战|面试|补页/.test(result.text),unit.id+' '+tab+' wording');
 assert.deepEqual(result.panels,tab==='all'?['read','practice','reference']:[tab],unit.id+' panels');
 if(!unit.sqlVideoPart){assert.equal(result.bubbles,unit.dialogue.length,unit.id);assert.equal(result.visibleBubbles,tab==='read'||tab==='all'?unit.dialogue.length:0,unit.id+' chat '+tab);}
 if((unit.agentModule||unit.agentProjectStages)&&(tab==='reference'||tab==='all')){assert(result.sources>0,unit.id+' refs');assert(result.discussions>=3);}
}
}
assert.equal(errors.length,0,errors.join('\n'));console.log('PASS 275 routes × 3 true tabs + all-expanded (1100 states), 390px: panel isolation, complete dialogue, reference visibility, restricted wording, no overflow/page errors');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
