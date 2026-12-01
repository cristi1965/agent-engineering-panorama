const assert=require('node:assert/strict'),{chromium}=require('playwright');
const fs=require('node:fs');
(async()=>{const browser=await chromium.launch();try{
 const page=await browser.newPage({reducedMotion:"reduce"}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 let marks=0;
 for(const width of [1440,390])for(const dark of [false,true]){
  await page.setViewportSize({width,height:1000});
  await page.goto('http://127.0.0.1:4173/#chapter-17',{waitUntil:'networkidle'});
  await page.evaluate(d=>document.body.classList.toggle('dark',d),dark);
  const check=await page.evaluate(()=>{
   const luminance=color=>{const c=color.match(/[\d.]+/g).slice(0,3).map(Number).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});return .2126*c[0]+.7152*c[1]+.0722*c[2]};
   const contrasts=[...document.querySelectorAll('[data-prose-emphasis]')].map(e=>{let parent=e,bg;while(parent){bg=getComputedStyle(parent).backgroundColor;if(!bg.includes('rgba')&&bg!=='transparent')break;parent=parent.parentElement}const a=luminance(getComputedStyle(e).color),b=luminance(bg||'rgb(255,255,255)');return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)});
   const maxMarks=Math.max(0,...[...document.querySelectorAll('.prose-item,.prose-line,.engineering-section p')].filter(e=>!e.querySelector('.prose-item,.prose-line')).map(e=>e.querySelectorAll('[data-prose-emphasis]').length));
   const root=document.querySelector('#unitView'),text=root.textContent,codes=[...root.querySelectorAll('pre,textarea')].map(e=>e.textContent),count=root.querySelectorAll('[data-prose-emphasis]').length;
   ReaderProse.enhance(root);ReaderProse.enhance(root);
   const fixture=document.createElement('div');fixture.innerHTML='<section class="engineering-section"><p>PRD 对应 commit；先检查证据链。权限不足时停止。PRD 不应重复标记。commitment 不属于字段。</p><pre><code>const run_id = "commit";</code></pre><p><a href="#">PRD</a><button>commit</button><label>run_id</label></p></section>';
   const original=fixture.textContent;ReaderProse.enhance(fixture);ReaderProse.enhance(fixture);
   return {minContrast:Math.min(...contrasts),maxMarks,textStable:text===root.textContent,codeStable:JSON.stringify(codes)===JSON.stringify([...root.querySelectorAll('pre,textarea')].map(e=>e.textContent)),count,stable:count===root.querySelectorAll('[data-prose-emphasis]').length,nested:root.querySelectorAll('[data-prose-emphasis] [data-prose-emphasis]').length,unsafe:root.querySelectorAll('pre [data-prose-emphasis],code [data-prose-emphasis],label [data-prose-emphasis],button [data-prose-emphasis],a [data-prose-emphasis]').length,fixtureStable:original===fixture.textContent,fixtureMarks:fixture.querySelectorAll('[data-prose-emphasis]').length,overflow:document.documentElement.scrollWidth-innerWidth};
  });
  assert(check.minContrast>=4.5,'contrast '+check.minContrast);assert(check.maxMarks<=3,'mark limit');assert(check.textStable&&check.codeStable&&check.stable&&check.fixtureStable);assert.equal(check.nested,0);assert.equal(check.unsafe,0);assert.equal(check.fixtureMarks,3);assert(check.count>10);assert(check.overflow<=1);marks=check.count;
  await page.locator('.engineering-section').nth(4).scrollIntoViewIfNeeded();
  await page.screenshot({path:`docs/prose-emphasis-v19.12.2/chapter17-${width}-${dark?'dark':'light'}.png`});
 }
 await page.goto('http://127.0.0.1:4173/references/agent-question-radar.html',{waitUntil:'networkidle'});
 assert(await page.locator('.answer-card [data-prose-emphasis]').count()>0);
 assert.deepEqual(errors,[]);
 const result=`PASS prose emphasis: chapter17 ${marks} marks; 2 widths × 2 themes; text/code preserved; repeated calls stable; 3 marks maximum per short point; emphasis contrast >=4.5:1; links, buttons and options untouched; aggregate answers share emphasis; no overflow/page errors.`;
 console.log(result);fs.writeFileSync('docs/prose-emphasis-v19.12.2/verification.txt',result+'\n');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1)});
