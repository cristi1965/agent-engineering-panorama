const fs=require('fs'),assert=require('assert').strict,{chromium}=require('playwright');
const book=JSON.parse(fs.readFileSync('interactive/data/book.json')),units=book.chapters.flatMap(c=>[c,...c.supplements]);
const sources=require('./sequences-v19.8.cjs');
assert.equal(book.diagramPresentation.graphs,134);assert.equal(book.diagramPresentation.sequences,16);
assert(!units.some(u=>!u.sqlVideoPart&&/这一页要处理什么|这一页的关键/.test(JSON.stringify(u))));
(async()=>{const b=await chromium.launch();try{
 const p=await b.newPage({viewport:{width:390,height:900},reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await p.goto('http://127.0.0.1:4173/#chapter-1',{waitUntil:'networkidle'});
 assert.deepEqual(await p.evaluate(()=>fetch('data/book.json',{cache:'no-store'}).then(r=>r.json()).then(b=>b.diagramPresentation)),book.diagramPresentation);
 for(const [id,s] of Object.entries({...sources.patternSequences,...sources.chapterSequences}))assert(await p.evaluate(source=>mermaid.parse(source).then(()=>true),s.source),id);
 let graphs=0,sequences=0;
 for(const u of units){
  await p.locator(`.nav-item[data-unit="${u.id}"]`).evaluate(e=>e.click());if(await p.locator('#readerExpandAll').getAttribute('aria-pressed')!=='true')await p.locator('#readerExpandAll').click();await p.evaluate(()=>ReaderDiagrams.ready());
  const figures=p.locator('#technicalCard .mechanism-diagram');
  for(const f of await figures.all()){
   if(await f.locator('[data-diagram-view="flow"]').count()){assert.equal(await f.getAttribute('data-sequence-ready'),'true',u.id);sequences++;await f.locator('[data-diagram-view="flow"]').click();}
   const svg=f.locator('svg');assert.equal(await svg.getAttribute('data-layout'),'LR');
   assert(!/NaN|undefined/.test(await svg.evaluate(e=>e.outerHTML)));graphs++;
   assert(await f.locator('.diagram-canvas').evaluate(e=>e.clientWidth<=innerWidth),u.id);
  }
  assert(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=1,u.id);
  assert.equal(await p.locator('#chatCard .bubble:visible').count(),u.dialogue.length,u.id);
 }
 assert.equal(graphs,134);assert.equal(sequences,16);
 for(const width of [1440,390,320])for(const dark of [false,true]){
  await p.setViewportSize({width,height:950});if(await p.locator('#themeToggle').getAttribute('aria-pressed')!==String(dark))await p.locator('#themeToggle').click();
  await p.locator('.nav-item[data-unit="supplement-agent-module-orchestration"]').evaluate(e=>e.click());if(await p.locator('#readerExpandAll').getAttribute('aria-pressed')!=='true')await p.locator('#readerExpandAll').click();await p.evaluate(()=>ReaderDiagrams.ready());
  const f=p.locator('#pattern-routing .mechanism-diagram');assert.equal(await f.getAttribute('data-view'),'sequence');
  assert((await f.locator('.diagram-detail').innerText()).length>0);
  const color=await f.locator('text.actor').first().evaluate(e=>({text:getComputedStyle(e).fill,bg:getComputedStyle(e.closest('svg').querySelector('rect.actor')).fill}));assert.notEqual(color.text,color.bg);
  if(width<=650){assert(!await f.locator('[data-diagram-fit]').isVisible());await f.locator('[data-diagram-fit]').evaluate(e=>e.click());}else await f.locator('[data-diagram-fit]').click();assert(await f.locator('svg').evaluate(e=>e.getBoundingClientRect().width<=e.parentElement.clientWidth));
  await p.locator('.topbar').evaluate(e=>e.style.visibility='hidden');await f.screenshot({path:`docs/diagrams-v19.8/routing-${width}-${dark?'dark':'light'}.png`});await p.locator('.topbar').evaluate(e=>e.style.visibility='');
  if(width<=650){assert(!await f.locator('[data-diagram-native]').isVisible());await f.locator('[data-diagram-native]').evaluate(e=>e.click());}else await f.locator('[data-diagram-native]').click();await f.locator('[data-diagram-expand]').click();await p.evaluate(()=>ReaderDiagrams.ready());const dialog=p.locator('.diagram-dialog');assert(await dialog.isVisible());assert.equal(await dialog.locator('.sequence-svg').count(),1);
  await dialog.locator('[data-zoom="1"]').click();assert.equal(await dialog.locator('.diagram-dialog-toolbar output').textContent(),'125%');await dialog.locator('[data-fit]').click();
  await dialog.locator('[data-diagram-view="flow"]').click();
  const zoomState=await dialog.evaluate(d=>{const s=d.querySelector('svg');return {display:parseInt(d.querySelector('.diagram-dialog-toolbar output').textContent),actual:Math.round(s.getBoundingClientRect().width/s.viewBox.baseVal.width*100)};});assert(Math.abs(zoomState.display-zoomState.actual)<=1);
  await dialog.locator('[data-diagram-view="sequence"]').click();await p.evaluate(()=>ReaderDiagrams.ready());
  const sequenceZoom=await dialog.evaluate(d=>{const s=d.querySelector('svg');return {display:parseInt(d.querySelector('.diagram-dialog-toolbar output').textContent),actual:Math.round(s.getBoundingClientRect().width/s.viewBox.baseVal.width*100)};});assert(Math.abs(sequenceZoom.display-sequenceZoom.actual)<=1);
  await p.keyboard.press('Escape');await dialog.waitFor({state:'detached'});assert(await f.locator('[data-diagram-expand]').evaluate(e=>e===document.activeElement));
  await f.locator('[data-diagram-view="flow"]').click();assert((await f.locator('.diagram-meta').innerText()).includes('个节点'));const node=f.locator('[data-diagram-node]').first();await node.focus();await p.keyboard.press('Enter');assert.equal(await node.getAttribute('aria-pressed'),'true');
  await f.locator('[data-diagram-expand]').click();assert.equal(await p.locator('.diagram-dialog .mechanism-svg').count(),1);await p.keyboard.press('Escape');await p.locator('.diagram-dialog').waitFor({state:'detached'});
  await f.locator('[data-diagram-view="sequence"]').click();await p.evaluate(()=>ReaderDiagrams.ready());assert.equal(await f.locator('.sequence-svg').count(),1);
  assert(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=1);
 }
 await p.locator('.nav-item[data-unit="chapter-34"]').evaluate(e=>e.click());if(await p.locator('#readerExpandAll').getAttribute('aria-pressed')!=='true')await p.locator('#readerExpandAll').click();assert((await p.locator('#chatCard').innerText()).includes('要把没下单的顾客也列出来'));assert((await p.locator('#technicalCard').innerText()).includes('订单 101、102'));
 await p.locator('.nav-item[data-unit="supplement-sql-video-024"]').evaluate(e=>e.click());assert(await p.locator('.sql-fixture-context').isVisible());assert((await p.locator('.sql-fixture-context').innerText()).includes('Cy 没有订单'));
 assert.equal(errors.length,0,errors.join('\n'));
 console.log('PASS v19.8: 134 LR diagrams / 16 Mermaid sequence views syntax + browser rendering; all275routes 390px no overflow or errors; 1440/390/320 x light/dark view switches, actor contrast, node keyboard, fit/native, modal zoom/Escape/focus; generic SQL dialogue stems removed');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
