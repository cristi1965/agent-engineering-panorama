const fs=require('fs'),assert=require('assert').strict,{chromium}=require('playwright');
const {validateDiagram}=require('./diagrams-v19.7.cjs');
const book=JSON.parse(fs.readFileSync('interactive/data/book.json','utf8'));
const units=book.chapters.flatMap(c=>[c,...c.supplements]);
const graphUnits=units.filter(u=>!u.sqlVideoPart);
assert.equal(units.length,275);assert.equal(graphUnits.length,120);assert.equal(book.diagramAudit.units.length,275);assert.equal(book.agentPatterns.catalog.length,14);
let total=0;for(const u of graphUnits){const graphs=u.engineeringArticle.sections.filter(s=>s.diagram);assert(graphs.length>0,u.id);for(const s of graphs){validateDiagram(s.diagram,u.id);total++;}}
assert.equal(total,134);
fs.writeFileSync('docs/diagrams-v19.7/coverage.json',JSON.stringify(book.diagramAudit,null,2)+'\n');
(async()=>{const browser=await chromium.launch({headless:true});try{
 const page=await browser.newPage({viewport:{width:390,height:900},reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:4173/#chapter-1',{waitUntil:'networkidle'});
 for(const u of graphUnits){
  await page.locator(`.nav-item[data-unit="${u.id}"]`).evaluate(e=>e.click());
  await page.evaluate(()=>ReaderDiagrams.ready());for(const button of await page.locator('#technicalCard [data-diagram-view="flow"]').all())await button.click();const graphs=page.locator('#technicalCard .mechanism-svg');assert.equal(await graphs.count(),u.engineeringArticle.sections.filter(s=>s.diagram).length,u.id);
  assert(!await graphs.evaluateAll(es=>es.some(e=>/NaN|undefined/.test(e.outerHTML))),u.id);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=1,u.id);
  assert.equal(await page.locator('#chatCard .bubble:visible').count(),u.dialogue.length,u.id);
  assert(await graphs.evaluateAll(es=>es.every(e=>e.closest('.diagram-canvas').getBoundingClientRect().right<=innerWidth+1)),u.id);
 }
 for(const width of [1440,390])for(const dark of [false,true]){
  await page.setViewportSize({width,height:900});
  if((await page.locator('#themeToggle').getAttribute('aria-pressed'))!==String(dark))await page.locator('#themeToggle').click();
  await page.locator('.nav-item[data-unit="supplement-agent-module-orchestration"]').evaluate(e=>e.click());
  await page.evaluate(()=>ReaderDiagrams.ready());const figure=page.locator('#pattern-routing .mechanism-diagram');await figure.locator('[data-diagram-view="flow"]').click();
  assert(await figure.locator('polygon').count()>=1);
  assert(await figure.evaluate(f=>[...f.querySelectorAll('.diagram-edge')].every(edge=>{
   const path=edge.querySelector('path');return ['from','to'].every(side=>{
    const polygon=f.querySelector('[data-diagram-node="'+edge.dataset[side==='from'?'edgeFrom':'edgeTo']+'"] polygon');if(!polygon)return true;
    const b=polygon.getBBox(),p=path.getPointAtLength(side==='from'?0:path.getTotalLength());
    return Math.abs(Math.abs(p.x-b.x-b.width/2)/(b.width/2)+Math.abs(p.y-b.y-b.height/2)/(b.height/2)-1)<.02;
   });
  })), 'decision edges touch diamond boundaries');
  const node=figure.locator('[data-diagram-node]').nth(1);await node.focus();await page.keyboard.press('Enter');assert.equal(await node.getAttribute('aria-pressed'),'true');assert(await figure.locator('.diagram-edge.active').count()>0);
  await page.locator('.topbar').evaluateAll(es=>es.forEach(e=>e.style.visibility='hidden'));await figure.screenshot({path:`docs/diagrams-v19.7/routing-${width}-${dark?'dark':'light'}.png`});
  await page.locator('.topbar').evaluateAll(es=>es.forEach(e=>e.style.visibility=''));const expand=figure.locator('[data-diagram-expand]');await expand.click();const dialog=page.locator('dialog.diagram-dialog');assert(await dialog.isVisible());
  await dialog.locator('[data-zoom="1"]').click();assert.equal(await dialog.locator('output').textContent(),'125%');
  await dialog.locator('[data-fit]').click();assert(await dialog.locator('svg').evaluate(e=>e.getBoundingClientRect().width<=e.parentElement.clientWidth));
  await page.keyboard.press('Escape');await dialog.waitFor({state:'detached'});assert.equal(await dialog.count(),0);assert(await expand.evaluate(e=>e===document.activeElement));
  assert(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=1);
 }
 await page.locator('[data-pattern-id="react"]').evaluate(e=>e.click());assert.equal(new URL(page.url()).hash,'#chapter-17');assert.equal(await page.evaluate(()=>document.activeElement.id),'pattern-react');
 assert.equal(errors.length,0,errors.join(';'));
 console.log('PASS diagrams v19.7: 275 audited / 120 graph pages / 134 SVGs / 14 patterns; all 120 pages at 390px without overflow or render errors; dialogue counts unchanged; 1440+390 x light+dark node keyboard selection, zoom, fit, Escape/focus, pattern routing');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
