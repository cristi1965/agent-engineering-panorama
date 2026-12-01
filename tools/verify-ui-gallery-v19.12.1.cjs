const {chromium}=require('playwright'),assert=require('assert').strict;
(async()=>{const b=await chromium.launch(),p=await b.newPage({reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));for(const width of [1440,1024,390,320])for(const dark of [false,true]){
await p.setViewportSize({width,height:1000});await p.goto('http://127.0.0.1:4173/#supplement-dewu-agent-gateway',{waitUntil:'networkidle'});await p.evaluate(d=>document.body.classList.toggle('dark',d),dark);
for(const tab of ['read','practice','reference','all']){
if(tab==='all')await p.locator('#readerExpandAll').click();else await p.locator('#reader-tab-'+tab).click();await p.evaluate(()=>window.scrollTo(0,0));
assert(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=1));
const overlap=await p.locator('.unit-header').evaluate(e=>{const range=document.createRange();range.selectNodeContents(e.querySelector('.eyebrow'));const a=range.getBoundingClientRect(),b=e.querySelector('.unit-actions').getBoundingClientRect();return Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;});assert(!overlap,'chapter marker/navigation collision');
if(width!==320)await p.screenshot({path:`docs/ui-seams-v19.12.1/gateway-${width}-${dark?'dark':'light'}-${tab}.png`});
}}
assert.deepEqual(errors,[]);console.log('PASS screenshot route: 4 widths × 2 themes × 4 views, no chapter marker/navigation collision, no overflow or pageerrors.');await b.close()})().catch(e=>{console.error(e);process.exit(1)});
