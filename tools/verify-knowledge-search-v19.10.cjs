const assert=require('node:assert/strict');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
(async()=>{
 const {createKnowledgeSearch}=await import(pathToFileURL(require('node:path').resolve('interactive/knowledge-search.mjs')).href);
 const book=JSON.parse(fs.readFileSync('interactive/data/book.json'));
 const units=book.chapters.flatMap(c=>[c,...c.supplements]);
 const index=createKnowledgeSearch(units);
 for(const query of ['LangChain','langchain','ＬａｎｇＣｈａｉｎ'])assert.equal(index.search(query)[0].unit.id,'supplement-agent-module-orchestration');
 assert(index.search('上下文 压缩').length);
 assert.equal(index.search('').length,0);
 const fixture={id:'secret-metadata-only',title:'示例',sourceRefs:[{url:'secret-url-only'}],engineeringArticle:{sections:[{title:'普通小节',paragraphs:['OnlyBodyNeedle 出现在正文']} ]},interviewSummary:{questions:[{question:'普通问题',answer:'OnlyAnswerNeedle'}]}};
 const sample=createKnowledgeSearch([fixture]);
 assert.equal(sample.search('secret-metadata-only').length,0);assert.equal(sample.search('secret-url-only').length,0);
 assert.equal(sample.search('OnlyBodyNeedle')[0].target.type,'section');assert.equal(sample.search('OnlyAnswerNeedle')[0].target.type,'discussion');
 const browser=await chromium.launch();let errors=[];
 try{
  for(const width of [1440,390]){
   const page=await browser.newPage({viewport:{width,height:950},reducedMotion:'reduce'});
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:4173/#chapter-1',{waitUntil:'networkidle'});
   if(width<901)await page.locator('#menuToggle').click();
   await page.locator('#navFilter').fill('LangChain');
   const result=page.locator('#chapterNav .nav-item[data-unit="supplement-agent-module-orchestration"]');
   await result.waitFor({state:'visible'});
   assert((await result.innerText()).includes('正文 · LangChain'));
   assert((await page.locator('#navFilterStatus').innerText()).includes('已搜索正文'));
   assert(await result.locator('mark').count()>0);
   await page.locator('[data-navigation-view=capability]').click();
   await result.waitFor({state:'visible'});
   assert.equal(await page.locator('#navFilter').inputValue(),'LangChain');
   await page.locator('[data-navigation-view=progression]').click();
   await result.waitFor({state:'visible'});
   await page.screenshot({path:`docs/knowledge-search/sidebar-${width}.png`});
   await result.click();
   assert.equal(new URL(page.url()).hash,'#supplement-agent-module-orchestration');
   assert.equal(await page.locator('#unitView').getAttribute('data-reader-tab'),'read');
   assert((await page.evaluate(()=>document.activeElement.textContent)).includes('LangChain、LangGraph'));
   assert(await page.evaluate(()=>document.activeElement.getClientRects().length)>0);
   if(width<901)await page.locator('#menuToggle').click();
   await page.locator('#clearNavFilter').click();
   // Selecting a chapter may intentionally unfold its own module. Clear itself must restore the pre-filter tree.
   const before=await page.locator('#chapterNav details').evaluateAll(ds=>ds.map(d=>d.open));
   await page.locator('#navFilter').fill('zz-no-such-knowledge-827');
   assert.equal(await page.locator('#chapterNav .nav-item:visible').count(),0);
   await page.locator('#clearNavFilter').click();
   assert.deepEqual(await page.locator('#chapterNav details').evaluateAll(ds=>ds.map(d=>d.open)),before);
   await page.locator('#navFilter').fill('interrupt之前');
   await page.locator('#chapterNav .nav-item[data-unit="supplement-agent-module-orchestration"]').click();
   assert.equal(await page.locator('#unitView').getAttribute('data-reader-tab'),'reference');
   assert(await page.evaluate(()=>document.activeElement.matches('.discussion-question')&&document.activeElement.open));
   assert((await page.evaluate(()=>document.activeElement.textContent)).includes('interrupt之前'));
   await page.locator('#searchToggle').click();await page.locator('#searchInput').fill('LangChain');
   assert.equal(await page.locator('#searchResults .search-result').first().getAttribute('data-unit'),'supplement-agent-module-orchestration');
   await page.screenshot({path:`docs/knowledge-search/dialog-${width}.png`});
   await page.locator('#searchInput').press('Enter');
   assert.equal(await page.locator('#unitView').getAttribute('data-reader-tab'),'read');
   await page.locator('#searchToggle').click();await page.locator('#searchInput').fill('<img onerror=alert(1)>');
   assert.equal(await page.locator('#searchResults img').count(),0);assert.equal(await page.locator('#searchResults .search-result').count(),0);
   await page.keyboard.press('Escape');
   assert(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=1);
   await page.close();
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
 console.log('PASS knowledge search: case/fullwidth/multi-keyword, metadata exclusion, sidebar and global LangChain snippets, precise article/question tab+focus, empty/clear/no-result, HTML escaping; 1440/390px no overflow/page errors');
})().catch(e=>{console.error(e);process.exitCode=1;});
