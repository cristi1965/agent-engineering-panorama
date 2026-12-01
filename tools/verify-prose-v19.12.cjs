const fs=require('fs'),assert=require('assert').strict,{chromium}=require('playwright');
const book=require('../interactive/data/book.json'),groups=['go','agent','model-sql'].map(g=>require('./prose-v19.12-'+g+'.json'));
const units=book.chapters.flatMap(c=>[c,...c.supplements]),byId=new Map(units.map(u=>[u.id,u]));
const edits=groups.flatMap(g=>g.edits);assert.equal(new Set(groups.flatMap(g=>g.reviewedUnits)).size,275);
let lists=0;for(const e of edits){let v=byId.get(e.unitId);for(const k of e.path)v=v[k];assert.equal(v,e.after,e.unitId+':'+e.path.join('.'));assert(!/学习|实战|面试|补页/.test(e.after));if(e.after.includes('\n- '))lists++;}
const expected=JSON.parse(JSON.stringify(book));require('./prose-v19.12.cjs').applyPlainProse(expected);assert.deepEqual(expected,book,'prose layer must be idempotent');
let turns=0;for(const u of units)for(const d of u.dialogue){turns++;assert(d.text.length<=65);}assert.equal(turns,586);
const beforePath=process.env.PROSE_BASELINE;if(beforePath){
 const old=JSON.parse(fs.readFileSync(beforePath)),oldUnits=old.chapters.flatMap(c=>[c,...c.supplements]);assert.deepEqual(units.map(u=>u.id),oldUnits.map(u=>u.id));
 const protectedValues=u=>{const out={};function walk(v,p=[]){if(!v||typeof v!=='object')return;for(const [k,x] of Object.entries(v)){if(k==='supplements')continue;if(/^(code|sql|source|url|choices|options|correctIndex|answer|referenceCode|speaker)$/.test(k))out[JSON.stringify([...p,k])]=x;else walk(x,[...p,k]);}}walk(u);return out;};
 for(let i=0;i<units.length;i++){
  const a=protectedValues(oldUnits[i]),b=protectedValues(units[i]);
  // Question prose answers may change; code/SQL and selection answers do not.
  for(const k of Object.keys(a)){const p=JSON.parse(k);if(p.at(-1)==='answer'&&(p.includes('questions')||p.includes('engineeringArticle')))continue;assert.deepEqual(b[k],a[k],units[i].id+':'+k);}
 }
}
(async()=>{const browser=await chromium.launch();try{const p=await browser.newPage({reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 for(const width of [1440,390]){
  await p.setViewportSize({width,height:1000});
  for(const id of ['chapter-1','chapter-17','chapter-20','chapter-26','chapter-28','chapter-31','chapter-36']){
   await p.goto('http://127.0.0.1:4173/#'+id,{waitUntil:'networkidle'});assert(await p.locator('#unitView .prose-item').count()>0,id);
   const card=p.locator('#technicalCard .engineering-article');if(await card.count())assert(!/\n- /.test(await card.innerText()),'raw list markers '+id);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=1));
   if(id==='chapter-17'){await p.locator('#technicalCard .engineering-section').first().scrollIntoViewIfNeeded();await p.screenshot({path:`docs/prose-v19.12/chapter17-${width}.png`});}
  }
 }
 await p.goto('http://127.0.0.1:4173/references/agent-question-radar.html',{waitUntil:'networkidle'});assert(await p.locator('.answer-card .prose-item').count()>0);await p.locator('[data-mode="random"]').click();await p.locator('#show-points').click();await p.locator('#show-answer').click();assert(await p.locator('#flash-answer').isVisible());
 await p.evaluate(()=>{const root=document.createElement('div');root.id='prose-security';const text=document.createElement('p');text.textContent='- <img src=x onerror=alert(1)>\n- 文字';const code=document.createElement('pre');code.textContent='- code\n- unchanged';root.append(text,code);document.body.append(root);ReaderProse.enhance(root);ReaderProse.enhance(root);});
 assert.equal(await p.locator('#prose-security img').count(),0);assert.equal(await p.locator('#prose-security [role="listitem"]').count(),2);assert.equal(await p.locator('#prose-security pre').innerText(),'- code\n- unchanged');
 assert.deepEqual(errors,[]);console.log(`PASS prose: ${units.length} inventoried units, ${edits.length} exact edits, ${lists} short-point passages; 586 dialogue turns; idempotent application; IDs/code/SQL/quiz contracts preserved when baseline supplied; 7 representative chapters × desktop/mobile, aggregate/flash answers, safe list rendering, no overflow/pageerror.`);
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1)});
