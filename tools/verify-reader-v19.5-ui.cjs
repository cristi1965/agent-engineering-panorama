const assert=require('assert').strict,{chromium}=require('playwright');
(async()=>{const browser=await chromium.launch({headless:true});try{
 const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:4173/#chapter-24',{waitUntil:'networkidle'});
 await page.evaluate(async()=>{
  const data=await(await fetch('data/book.json')).json();const unit=data.chapters.find(c=>c.id==='chapter-25'),answers=unit.workshop.fields.map((f,i)=>f.options[[2,1,0][i]]);
  const checked=await(await fetch('/api/check',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({unitId:unit.id,answers,quizAnswers:unit.selfCheck.map(q=>q.correctIndex)})})).json();
  if(!checked.ok)throw Error('valid completion fixture rejected');
  localStorage.setItem('jianjian-completed',JSON.stringify([unit.id]));
  localStorage.setItem('jianjian-responses',JSON.stringify({...Object.fromEntries(unit.selfCheck.map((q,i)=>[unit.id+':'+i,q.correctIndex])),sentinel:'preserved'}));
  localStorage.setItem('manga-go-practices',JSON.stringify({[unit.id]:{answers,workshopOk:true,workshopVerifierVersion:checked.verifierVersion,workshopDigest:checked.artifactDigest,completionDigest:checked.completionDigest}}));
 });
 await page.reload({waitUntil:'networkidle'});
 await page.locator('[data-navigation-view="capability"]').click();
 const before=await page.locator('#progressLabel').textContent();
 const nextBefore=await page.locator('#nextButton').getAttribute('title');
 await page.locator('[data-navigation-view="progression"]').click();
 assert.equal(new URL(page.url()).hash,'#chapter-24');assert.equal(await page.locator('.capability-group').count(),6);assert.equal(await page.locator('.nav-item').count(),275);
 assert((await page.locator('#unitVolume').textContent()).includes('卷三'));assert.equal(await page.locator('#progressLabel').textContent(),before);
 assert.notEqual(await page.locator('#nextButton').getAttribute('title'),nextBefore);
 await page.locator('#nextButton').click();assert.equal(new URL(page.url()).hash,'#supplement-harness-handler-worker-skeleton');
 await page.reload({waitUntil:'networkidle'});assert.equal(await page.evaluate(()=>localStorage.getItem('manga-go-navigation-view')),'progression');
 assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('jianjian-completed'))),['chapter-25']);
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('jianjian-responses')).sentinel),'preserved');
 await page.locator('#navFilter').fill('事务');assert(await page.locator('.nav-item:visible').count()>0);await page.locator('#clearNavFilter').click();
 await page.locator('[data-navigation-view="capability"]').click();assert.equal(await page.locator('.capability-group').count(),14);assert.equal(new URL(page.url()).hash,'#supplement-harness-handler-worker-skeleton');
 // All 120 prose pages follow one narrative flow; the legacy explanatory layers do not return on supplements.
 const units=await page.evaluate(async()=>(await(await fetch('data/book.json')).json()).chapters.flatMap(c=>[c,...c.supplements]).filter(u=>u.engineeringArticle).map(u=>({id:u.id,turns:u.dialogue.length,runnable:u.runnable&&u.verified})));
 for(const unit of units){
  await page.locator(`.nav-item[data-unit="${unit.id}"]`).evaluate(e=>e.click());
  await page.locator('#readerExpandAll').click();
  const scene=await page.locator('#incidentCard').boundingBox(),chat=await page.locator('#chatCard').boundingBox(),article=await page.locator('#technicalCard').boundingBox(),questions=await page.locator('#interviewSummary').boundingBox();
  assert(scene&&chat&&article&&scene.y<article.y&&article.y<chat.y,unit.id);
  if(questions)assert(questions.y>article.y,unit.id);
  assert.equal(await page.locator('#chatCard .bubble:visible').count(),unit.turns,unit.id);
  assert.equal(await page.locator('#flowCard:visible, #technicalCard .engineering-related, #codeCard [data-code-lesson]').count(),0,unit.id);
  if(unit.runnable)assert(await page.locator('#codeCard .full-code').count(),unit.id);
 }
 await page.locator('.nav-item[data-unit="chapter-24"]').evaluate(e=>e.click());
 await page.locator('.nav-item[data-unit="supplement-sql-video-001"]').evaluate(e=>e.click());
 assert((await page.locator('#unitVolume').innerText()).includes('延伸视频库'));assert.equal(await page.locator('#referenceCard:visible').count(),0);assert.equal(await page.locator('#referenceCard a').count(),0);
 assert.equal(errors.length,0,errors.join(';'));
 console.log('PASS v19.5 UI: 120 narrative routes; 6-volume / capability switch, footer order and persistence; nonempty completion/responses preserved; both-view filter; SQL extension label / no stale references; runnable code retained; zero page errors');
 }finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1);});
