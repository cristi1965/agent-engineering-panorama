const assert=require('assert').strict;
const fs=require('fs');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try {
  for(const width of [1440,1280,390,320])for(const dark of [false,true]){
   const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:4173/#chapter-24',{waitUntil:'networkidle'});
   if(dark)await page.locator('#themeToggle').click();
   await page.locator('#reader-tab-reference').click();
   const counts=await page.evaluate(()=>{const refs=[...document.querySelectorAll('#referenceCard .source-shelf a')];return {refs:refs.length,unique:new Set(refs.map(a=>a.href)).size,visible:refs.every(a=>a.getClientRects().length),flow:document.querySelector('#flowCard').getClientRects().length};});
   assert(counts.refs>0&&counts.refs===counts.unique&&counts.visible);assert.equal(counts.flow,0);
   await page.locator('[data-reading-section="interviewSummary"]').click();
   assert.equal(new URL(page.url()).hash,'#chapter-24');assert.equal(await page.evaluate(()=>document.activeElement.id),'reader-panel-reference');
   const discussion=page.locator('#interviewSummary .discussion-question').first();
   await discussion.locator('summary').click();assert(await discussion.evaluate(e=>e.open));
   await discussion.locator('summary').click();assert(!await discussion.evaluate(e=>e.open));
   if(width<=900)await page.locator('#menuToggle').click();
   await page.locator('[data-navigation-view="capability"]').click();
   if(width<=900)await page.keyboard.press('Escape');
   // A filter reveals matching SQL branches but never deletes route buttons; clearing restores them.
   if(width<=900)await page.locator('#menuToggle').click();
   await page.locator('#navFilter').fill('不存在的章节xyz');assert.equal(await page.locator('.capability-group:visible').count(),0);
   await page.locator('#navFilter').fill('SELECT');assert(await page.locator('.nav-item:visible').count()>0);assert.equal(await page.locator('.nav-item').count(),275);
   await page.locator('#clearNavFilter').click();assert.equal(await page.locator('.capability-group:visible').count(),14);
   if(width<=900)await page.keyboard.press('Escape');
   await page.locator('.nav-item[data-unit="chapter-18"]').evaluate(e=>e.click());
   await page.locator('#reader-tab-practice').click();
   const editor=page.locator('#exerciseCard textarea.code-editor').first();
   await editor.fill('package main\n\nfunc main() {}\n');
   const small=await editor.boundingBox();assert(small.height>=140&&small.height<=145);
   await editor.fill('package main\n'+Array.from({length:70},(_,i)=>'// 行 '+i).join('\n'));
   const large=await editor.boundingBox();assert(large.height>=439&&large.height<=440);
   const aligned=await editor.evaluate(e=>{const mirror=e.previousElementSibling,a=getComputedStyle(e),b=getComputedStyle(mirror);return ['fontFamily','fontSize','lineHeight','letterSpacing','tabSize','whiteSpace'].every(k=>a[k]===b[k])&&parseFloat(b.paddingLeft)===parseFloat(a.paddingLeft)+1;});assert(aligned);
   await editor.evaluate(e=>{e.scrollTop=200;e.dispatchEvent(new Event('scroll'));});
   assert.equal(await editor.evaluate(e=>e.scrollTop),await page.locator('#exerciseCard .highlight-mirror').first().evaluate(e=>e.scrollTop));
   await page.reload({waitUntil:'networkidle'});await page.locator('#reader-tab-practice').click();assert((await page.locator('#exerciseCard textarea.code-editor').first().inputValue()).includes('// 行 69'));
   await page.goto('http://127.0.0.1:4173/#top',{waitUntil:'networkidle'});assert.equal(await page.locator('#capabilityEntrances button').count(),12);
   await page.locator('#capabilityEntrances button').nth(1).click();assert.equal(new URL(page.url()).hash,'#chapter-24');
   assert(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=1);assert.equal(errors.length,0,errors.join(';'));
   await page.close();
  }
  // Exercise highlighters through a page that contains both real article code and hostile-looking strings.
  const p=await browser.newPage();await p.goto('http://127.0.0.1:4173/#chapter-24',{waitUntil:'networkidle'});
  const syntax=await p.evaluate(async()=>{const source=await(await fetch('app.js')).text();const start=source.indexOf('function highlightGo('),end=source.indexOf('function codeLessonFor(',start);const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const api=new Function('esc',source.slice(start,end)+';return {highlightGo,highlightJson};')(esc);return [api.highlightGo('var x = "func <script>" // return'),api.highlightJson('{"a":true,"b":42,"c":"<img>"}')];});
  assert(syntax[0].includes('class="kw">var'));assert(!syntax[0].includes('<script>'));assert(!syntax[1].includes('<img>'));assert(syntax[1].includes('class="kw">true'));assert(syntax[1].includes('class="sql-number">42'));
  await p.close();
  console.log('PASS v19.4: references deduplicated/visible, redundant flow hidden, quick jumps/hash/focus, foldable questions, filter/SQL branches/275 IDs, 140–440px editors/mirror scroll/drafts, 12 home cards, Go/JSON escaping, 4 widths x 2 themes');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
