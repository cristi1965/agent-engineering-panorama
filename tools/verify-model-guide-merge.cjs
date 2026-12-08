const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{const b=await chromium.launch({channel:'chrome'});try{const page=await b.newPage({reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
for(const width of [1440,390,320]){
 await page.setViewportSize({width,height:1000});await page.goto('http://127.0.0.1:4173/',{waitUntil:'networkidle'});assert(await page.locator('main > .model-guide-entry a').first().isVisible());await page.locator('main > .model-guide-entry a').first().click();assert(page.url().includes('/model-guide/'));assert(await page.locator('.atlas-bridge').isVisible());
 for(const file of ['index.html','library.html','course.html','library-offline.html']){await page.goto('http://127.0.0.1:4173/model-guide/'+file,{waitUntil:'networkidle'});assert.equal(await page.locator('.atlas-bridge').count(),1,file);assert(await page.locator('.atlas-bridge a').first().isVisible());assert(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=1),file+' overflow');}
 await page.goto('http://127.0.0.1:4173/#chapter-25',{waitUntil:'networkidle'});assert(await page.locator('#technicalCard .model-guide-entry a').first().isVisible());assert.equal(await page.locator('#unitView').innerText().then(t=>/学习|实战|面试|补页/.test(t)),false);
}
assert.deepEqual(errors,[]);console.log('PASS model module integration: home and model-chapter entries, four return bridges, 1440/390/320 widths, no overflow/page errors, original chapter wording contract.');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1)});
