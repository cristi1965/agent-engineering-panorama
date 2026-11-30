const assert=require('node:assert/strict'),fs=require('fs'),{chromium}=require('playwright');
(async()=>{const browser=await chromium.launch();try{
 const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:4173/#chapter-17',{waitUntil:'networkidle'});
 // Small deterministic graphs exercise branch choice, cycles and structure without changing book data.
 const mount=async(kind='flow',cycle=false)=>{await page.evaluate(({kind,cycle})=>{
  document.querySelector('#motion-fixture')?.remove();const host=document.createElement('div');host.id='motion-fixture';host.style='position:fixed;inset:70px 0 0;background:var(--paper);z-index:1000;overflow:auto';
  document.body.append(host);host.innerHTML=ReaderDiagrams.render({kind,title:'路线演示验证',caption:'机制示意',nodes:[{id:'a',label:'收到请求',detail:'读取目标'},{id:'b',label:'检查权限',detail:'两条互斥路线'},{id:'c',label:'执行工具',detail:'权限通过'},{id:'d',label:'停止',detail:'权限不足'}],edges:[{from:'a',to:'b',label:'送去检查'},{from:'b',to:'c',label:'允许'},{from:'b',to:'d',label:'拒绝'},...(cycle?[{from:'c',to:'c',label:'重试'}]:[])]});ReaderDiagrams.bind(host);
 },{kind,cycle});return page.locator('#motion-fixture .mechanism-diagram');};
 let f=await mount();await f.locator('[data-diagram-play]').click();await page.waitForTimeout(300);assert.equal(await f.locator('.diagram-packet').count(),1);assert.equal(await f.locator('.diagram-edge.active').count(),1);
 await f.locator('[data-diagram-play]').click();assert.equal(await f.locator('.diagram-packet').count(),0);assert.equal(await f.getAttribute('data-playing'),'false');
 await f.locator('[data-diagram-restart]').click();await f.locator('[data-diagram-play]').click();
 await f.locator('[data-diagram-expand]').click();assert.equal(await f.getAttribute('data-playing'),'false');assert.equal(await f.locator('.diagram-packet').count(),0);await page.keyboard.press('Escape');
 await f.locator('[data-diagram-play]').click();await f.locator('.diagram-canvas').evaluate(e=>e.style.display='none');await page.waitForTimeout(200);assert.equal(await f.getAttribute('data-playing'),'false');await f.locator('.diagram-canvas').evaluate(e=>e.style.display='');await page.waitForTimeout(100);
 await f.locator('[data-diagram-restart]').click();await f.locator('[data-diagram-play]').click();await page.waitForTimeout(1500);
 assert.equal(await f.locator('[data-diagram-node="b"]').getAttribute('aria-pressed'),'true');assert.equal(await f.getAttribute('data-playing'),'false');assert.equal(await f.locator('[data-diagram-route]').count(),2);
 await f.locator('[data-diagram-route="2"]').click();await page.waitForTimeout(1500);assert.equal(await f.locator('[data-diagram-node="d"]').getAttribute('aria-pressed'),'true');
 await f.locator('[data-diagram-restart]').click();assert.equal(await f.locator('[data-diagram-node="a"]').getAttribute('aria-pressed'),'true');
 await page.emulateMedia({reducedMotion:'reduce'});await f.locator('[data-diagram-play]').click();assert.equal(await f.locator('.diagram-packet').count(),0);await page.waitForTimeout(500);assert.equal(await f.locator('[data-diagram-node="b"]').getAttribute('aria-pressed'),'true');
 f=await mount('flow',true);await f.locator('[data-diagram-node="c"]').click();await f.locator('[data-diagram-speed]').selectOption('1.6');await f.locator('[data-diagram-play]').click();await page.waitForTimeout(13500);assert.equal(await f.getAttribute('data-playing'),'false');assert((await f.locator('.diagram-playback small').innerText()).includes('上限'));
 f=await mount('relationship');assert.equal(await f.locator('[data-diagram-play]').isVisible(),false);assert.equal(await f.locator('[data-diagram-route]').count(),0);
 await page.evaluate(()=>document.querySelector('#motion-fixture').remove());
 await page.emulateMedia({reducedMotion:'no-preference'});
 for(const width of [1440,390,320])for(const dark of [false,true]){
  await page.setViewportSize({width,height:1000});await page.evaluate(dark=>document.body.classList.toggle('dark',dark),dark);
  const figure=page.locator('#technicalCard .mechanism-diagram').first();await figure.scrollIntoViewIfNeeded();await page.evaluate(()=>ReaderDiagrams.ready());
  if(await figure.locator('[data-diagram-view="flow"]').count())await figure.locator('[data-diagram-view="flow"]').click();
  assert(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=1));
  await page.addStyleTag({content:'.topbar,.reading-sections{visibility:hidden!important}'});
  if(width!==320)await figure.screenshot({path:`docs/mechanism-motion-v19.11/card-${width}-${dark?'dark':'light'}.png`});
  if(width===1440&&!dark){await figure.locator('[data-diagram-route]').first().click();await page.waitForTimeout(300);assert.equal(await figure.locator('.diagram-packet').count(),1);await figure.screenshot({path:'docs/mechanism-motion-v19.11/in-motion-1440.png'});await figure.locator('[data-diagram-play]').click();}
 }
 assert.deepEqual(errors,[]);console.log('PASS motion: single-edge movement, pause cleanup, modal/background isolation, offscreen stop, branch stop/choice, restart, reduced motion, cycle cap, relationship semantics; 3 widths × 2 themes, zero overflow/pageerror.');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1)});
