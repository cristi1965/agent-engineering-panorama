import {createKnowledgeSearch, queryTerms} from './knowledge-search.mjs?v=19.14.1';

function readStoredJSON(key, fallback, validate) {
  try {
    const value = localStorage.getItem(key);
    const parsed = value === null ? fallback : JSON.parse(value);
    if (validate && !validate(parsed)) throw new TypeError('unexpected stored value');
    return parsed;
  } catch (_error) {
    localStorage.removeItem(key);
    return fallback;
  }
}

const DATA_VERSION = '19.15.0';
let runnerAvailable = /^(127\.0\.0\.1|localhost)$/.test(location.hostname) ? null : false;
let runnerProbePromise = null;
const chapterLoadPromises = new Map();
let harnessLoadPromise = null;

async function ensureRunnerChecked() {
  if (runnerAvailable !== null) return runnerAvailable;
  if (!runnerProbePromise) {
    runnerProbePromise = fetch('/api/health', {cache: 'no-store'})
      .then((res) => {
        const ct = res.headers.get('content-type') || '';
        runnerAvailable = Boolean(res.ok && ct.includes('json'));
        return runnerAvailable;
      })
      .catch(() => {
        runnerAvailable = false;
        return false;
      });
  }
  return runnerProbePromise;
}

function hydrateChapterChunk(chapterId, fullChapter) {
  const targetChapter = state.data.chapters.find((ch) => ch.id === chapterId);
  if (!targetChapter || !fullChapter) return;
  const fullSupById = new Map((fullChapter.supplements || []).map((s) => [s.id, s]));
  const existingSups = targetChapter.supplements || [];
  Object.assign(targetChapter, fullChapter, {
    supplements: existingSups.map((sup) => {
      const fullSup = fullSupById.get(sup.id);
      if (fullSup) {
        Object.assign(sup, fullSup, {_chapterId: chapterId, _partial: false});
      }
      return sup;
    }),
    _chapterId: chapterId,
    _partial: false,
  });
}

async function ensureChapterLoaded(unitId) {
  const unit = state.units.find((item) => item.id === unitId);
  if (!unit || !unit._partial) return unit;
  const chapterId = unit._chapterId || unit.id;
  if (!chapterLoadPromises.has(chapterId)) {
    const p = fetch(`data/chapters/${encodeURIComponent(chapterId)}.json?v=${DATA_VERSION}`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((fullChapter) => {
        hydrateChapterChunk(chapterId, fullChapter);
      })
      .catch((err) => {
        chapterLoadPromises.delete(chapterId);
        throw err;
      });
    chapterLoadPromises.set(chapterId, p);
  }
  await chapterLoadPromises.get(chapterId);
  return state.units.find((item) => item.id === unitId);
}

async function ensureHarnessIntegration() {
  if (state.data?.harnessIntegration) return state.data.harnessIntegration;
  if (!harnessLoadPromise) {
    harnessLoadPromise = fetch(`data/harness-integration.json?v=${DATA_VERSION}`)
      .then((res) => (res.ok ? res.json() : {entries: []}))
      .catch(() => ({entries: []}))
      .then((payload) => {
        if (state.data) state.data.harnessIntegration = payload;
        return payload;
      });
  }
  return harnessLoadPromise;
}

function showStaticRunFallback(result, output, meta, codeText) {
  result.classList.remove('hidden', 'failure');
  result.classList.add('success');
  if (meta) meta.textContent = '静态阅读模式 · 仅需电脑端执行 Go 沙箱';
  output.textContent = '当前为纯静态阅读模式（适合手机/网页随时阅读与打卡）。\n如需在隔离沙箱中实际编译运行 Go 代码，请在电脑终端运行项目根目录的 ./run-preview.sh。';
  if (codeText && !result.querySelector('[data-copy-static-code]')) {
    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'text-button';
    copyBtn.dataset.copyStaticCode = '1';
    copyBtn.style.marginTop = '8px';
    copyBtn.textContent = '一键复制当前代码';
    copyBtn.onclick = async () => {
      try {
        await navigator.clipboard.writeText(codeText);
        copyBtn.textContent = '已复制 ✓';
        showToast('代码已复制到剪贴板');
      } catch (_e) {
        showToast('请手动选中代码复制');
      }
    };
    result.appendChild(copyBtn);
  }
}

const state = {
  data: null,
  units: [],
  currentIndex: 0,
  stage: 'understand',
  completed: new Set(readStoredJSON('jianjian-completed', [], Array.isArray)),
  wrong: readStoredJSON('jianjian-wrong', [], Array.isArray),
  answered: new Set(readStoredJSON('jianjian-answered', [], Array.isArray)),
  responses: readStoredJSON('jianjian-responses', {}, (value) => value && typeof value === 'object' && !Array.isArray(value)),
  practices: readStoredJSON('manga-go-practices', {}, (value) => value && typeof value === 'object' && !Array.isArray(value)),
  reviewHistory: readStoredJSON('manga-go-review-history', [], Array.isArray),
};

const $ = (selector) => document.querySelector(selector);
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
function highlightSql(code) {
  const keywords = /^(?:SELECT|FROM|WHERE|JOIN|INNER|LEFT|RIGHT|CROSS|ON|USING|AS|AND|OR|NOT|IN|BETWEEN|LIKE|REGEXP|IS|NULL|ORDER|BY|GROUP|HAVING|LIMIT|OFFSET|UNION|ALL|DISTINCT|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|TABLE|DATABASE|VIEW|PROCEDURE|FUNCTION|TRIGGER|EVENT|INDEX|ALTER|DROP|SHOW|EXPLAIN|START|TRANSACTION|COMMIT|ROLLBACK|PRIMARY|FOREIGN|KEY|REFERENCES|CHECK|DEFAULT|UNIQUE|WITH|ROLLUP|CASE|WHEN|THEN|ELSE|END|IF|EXISTS|OUT|DECLARE|SIGNAL|GRANT|REVOKE|TO|FOR|CURRENT_USER|COUNT|SUM|AVG|MIN|MAX|COALESCE|IFNULL|ROUND|CONCAT|YEAR|MONTH|DATE_ADD|DATE_FORMAT|JSON_EXTRACT|CAST|DECIMAL|BIGINT|INT|VARCHAR|CHAR|TEXT|BLOB|TIMESTAMP|DATETIME|BOOLEAN|ENUM|FULLTEXT|ENGINE|STATUS|READ|COMMITTED|UNCOMMITTED|REPEATABLE|SERIALIZABLE)$/i;
  return String(code).split(/(--[^\n]*|'(?:''|[^'])*'|\b[A-Za-z_]+\b|\b\d+(?:\.\d+)?\b)/g).map((token) => {
    if (/^--/.test(token)) return `<span class="sql-comment">${esc(token)}</span>`;
    if (/^'/.test(token)) return `<span class="sql-string">${esc(token)}</span>`;
    if (keywords.test(token)) return `<span class="sql-keyword">${esc(token)}</span>`;
    if (/^\d+(?:\.\d+)?$/.test(token)) return `<span class="sql-number">${esc(token)}</span>`;
    return esc(token);
  }).join('');
}
let navigationView=localStorage.getItem('manga-go-navigation-view')==='capability'?'capability':'progression';
const mobileSidebarQuery = window.matchMedia('(max-width: 900px)');
let desktopSidebarCollapsed = localStorage.getItem('manga-go-sidebar-collapsed') === 'true';

function displayTitle(unit) {
  return unit.engineeringArticle?.title || (unit.sqlVideoPart || unit.agentWeeklyItems || unit.agentModule ? unit.title : (unit.kind === 'chapter' ? unit.shortTitle : `${unit.learning?.required ? '必做练习' : '选看专题'} · ${unit.title}`));
}
let outlineObserver;
let syncArticleOutline=()=>{};
window.matchMedia('(min-width: 1201px)').addEventListener('change',event=>{const disclosure=$('#outlineDisclosure');if(disclosure)disclosure.open=event.matches;});
function renderOutline() {
  outlineObserver?.disconnect();
  const aside=$('#articleOutline');
  const targets=[];
  const add=(node,label,sub=false)=>{if(!node || node.classList.contains('hidden'))return;node.id=node.id||`reader-section-${targets.length}`;targets.push({node,label,sub});};
  add($('#incidentCard'),'场景');add($('#chatCard'),'人物对话');
  if(!$('#technicalCard > .engineering-article'))add($('#technicalCard'),'正文');
  document.querySelectorAll('#technicalCard > .engineering-article > .engineering-section').forEach(node=>add(node,node.querySelector('h4')?.textContent.replace(/^\d+\s*/,'').trim()||'正文小节',true));
  add($('#technicalCard > .dev-agent-guide'),'配套项目',true);
  add($('#labRouteCard'),'配套项目');add($('#architectureMap'),'系统结构');
  add($('#codeCard'),'交互代码与实验');add($('#interviewSummary'),'高频追问');add($('#exerciseCard'),'动手验收');add($('#referenceCard'),'参考资料');
  aside.classList.remove('hidden');
  $('#outlineCount').textContent=`${targets.length} 项`;
  $('#outlineDisclosure').open=window.innerWidth>1200;
  $('#outlineLinks').innerHTML=targets.map(({node,label,sub},i)=>`<a href="#${esc(state.units[state.currentIndex].id)}" data-outline="${i}" class="${sub?'outline-sub':''}">${esc(label)}</a>`).join('');
  const activate=index=>{const node=targets[index]?.node;if(node){const sections=[...document.querySelectorAll('[data-reading-section]')];const current=sections.filter(a=>{const target=$('#'+a.dataset.readingSection);return target===node||Boolean(target.compareDocumentPosition(node)&Node.DOCUMENT_POSITION_FOLLOWING);}).pop();sections.forEach(a=>{if(a===current)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});}aside.querySelectorAll('[data-outline]').forEach(a=>{const on=Number(a.dataset.outline)===index;a.classList.toggle('active',on);if(on)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});};
  syncArticleOutline=()=>false;
  const jump=index=>{const node=targets[index].node;revealReaderTarget(node);activate(index);if(window.innerWidth<=1200)$('#outlineDisclosure').open=false;};
  aside.querySelectorAll('[data-outline]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();jump(Number(a.dataset.outline));}));
  outlineObserver=new IntersectionObserver(entries=>{if(syncArticleOutline())return;const entering=entries.filter(e=>e.isIntersecting).sort((a,b)=>a.boundingClientRect.top-b.boundingClientRect.top);if(entering.length)activate(targets.findIndex(t=>t.node===entering[0].target));},{rootMargin:'-80px 0px -60% 0px'});
  targets.forEach(t=>outlineObserver.observe(t.node));activate(0);syncArticleOutline();
}
function labRouteHtml(current) {
  return `<h2>四个项目，一条进阶路线</h2><div class="lab-route-table" role="region" aria-label="三阶段项目路线" tabindex="0"><table><thead><tr><th>阶段 / 对应章节</th><th>项目</th><th>目标与边界</th></tr></thead><tbody>${state.data.labRoute.map(stage=>`<tr ${stage.id===current?'class="current-lab-stage"':''}><td><b>${esc(stage.stage)}</b><small>${esc(stage.chapters)}</small></td><td>${stage.labs.map(lab=>`<a href="labs/${esc(lab)}/README.md" target="_blank" rel="noopener">${esc(lab)}</a>`).join('<br>')}</td><td>${esc(stage.goal)}<small>${esc(stage.boundary)}</small></td></tr>`).join('')}</tbody></table></div>`;
}
function renderLabRoute(unit) {
 const card=$('#labRouteCard');card.classList.toggle('hidden',!unit.labStage||unit.sqlVideoPart);
 card.innerHTML=unit.labStage?labRouteHtml(unit.labStage):'';
}
function switchNavigation(view) {
 if(!['capability','progression'].includes(view)||view===navigationView)return;
 const currentId=state.units[state.currentIndex]?.id;navigationView=view;
 localStorage.setItem('manga-go-navigation-view',view);state.units=flattenUnits(state.data);state.currentIndex=Math.max(0,state.units.findIndex(unit=>unit.id===currentId));
 if($('#unitView').classList.contains('hidden'))renderNav();else openUnit(currentId,state.stage);
}
let readerTab='read', readerAll=false;
const focusPanels={read:['incidentCard','predictionCard','technicalCard','architectureMap','chatCard'],practice:['labRouteCard','codeCard','exerciseCard','supplementList'],reference:['interviewSummary','referenceCard']};
function arrangeReader(){
 const view=$('#unitView');
 if(!$('#reader-panel-read')){
  const prediction=document.createElement('section');prediction.id='predictionCard';prediction.className='prediction-card';view.append(prediction);
  for(const [name,ids] of Object.entries(focusPanels)){
   const panel=document.createElement('div');panel.id='reader-panel-'+name;panel.className='reader-panel';panel.dataset.readerPanel=name;panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby','reader-tab-'+name);
   for(const id of ids)panel.append($('#'+id));
   if(name==='read'){panel.append($('.concept-reference'));const next=document.createElement('button');next.className='primary-button practice-bridge';next.textContent='打开本章练习 →';next.onclick=()=>setReaderTab('practice',true);panel.append(next);}
   view.insertBefore(panel,$('.unit-footer'));
  }
 }
}
function updateArticlePage(){
 // Article sections stay visible: navigation scrolls instead of replacing content.
 document.querySelectorAll('#technicalCard > .engineering-article > .engineering-section, #technicalCard .engineering-verification').forEach(node=>node.hidden=false);
 updateChapterProgress();
}
function renderPrediction(unit){
 const card=$('#predictionCard');card.replaceChildren();const quiz=unit.selfCheck?.[0];card.hidden=!quiz||unit.sqlVideoPart||Number.isInteger(state.responses[unit.id+':0']);if(card.hidden)return;
 card.innerHTML='<p class="card-kicker">30 秒先猜一猜</p>'+quizHtml({...unit,selfCheck:[quiz]}).replaceAll('name="'+unit.id+':0"','name="prediction-'+unit.id+'"');
 card.querySelector('[data-submit-answer]').textContent='看看判断对不对';bindQuiz(card,unit);
}
function setReaderTab(tab,focus=false){
 if(!focusPanels[tab])return;readerTab=tab;
 const guide=$('#readerViewHint');if(guide)guide.textContent=readerAll?'当前合并显示正文、练习和问答。点击“分开查看”恢复三个入口。':({read:'正文连续显示，向下阅读即可；用本章目录可直接跳到某个小节。',practice:'当前是练习。这里提供任务、代码和结果检查；可从上方切回正文。',reference:'当前是问答。点击问题展开回答，参考资料在页面下方。'}[tab]);
 for(const panel of document.querySelectorAll('[data-reader-panel]'))panel.hidden=!readerAll&&panel.dataset.readerPanel!==tab;
 document.querySelectorAll('[data-reader-tab]').forEach(button=>{const active=button.dataset.readerTab===tab;button.setAttribute('aria-selected',String(active));button.tabIndex=active?0:-1;});
 $('#unitView').dataset.readerTab=tab;$('#unitView').classList.toggle('reader-all',readerAll);updateArticlePage();
 if(focus){const panel=$('#reader-panel-'+tab);panel.tabIndex=-1;panel.focus({preventScroll:true});$('#readingSections').scrollIntoView({block:'start',behavior:'auto'});}
 updateChapterProgress();
 syncArticleOutline();
}
function revealReaderTarget(node){
 const panel=node.closest('[data-reader-panel]');if(panel&&!readerAll)setReaderTab(panel.dataset.readerPanel);

 node.tabIndex=-1;node.focus({preventScroll:true});node.scrollIntoView({block:'start',behavior:'auto'});
}
function updateChapterProgress(){
 const view=$('#unitView'),bar=$('#chapterProgress');if(!bar||view.classList.contains('hidden')){if(bar)bar.style.width='0%';return;}
 const rect=view.getBoundingClientRect(),travel=Math.max(1,rect.height-innerHeight+80);bar.style.width=Math.max(0,Math.min(100,(-rect.top+80)/travel*100))+'%';
}
window.addEventListener('scroll',()=>requestAnimationFrame(updateChapterProgress),{passive:true});
let printSnapshot;
window.addEventListener('beforeprint',()=>{printSnapshot={all:readerAll,details:[...document.querySelectorAll('#unitView details')].map(node=>[node,node.open])};readerAll=true;setReaderTab(readerTab);printSnapshot.details.forEach(([node])=>node.open=true);});
window.addEventListener('afterprint',()=>{if(!printSnapshot)return;readerAll=printSnapshot.all;printSnapshot.details.forEach(([node,open])=>node.open=open);setReaderTab(readerTab);printSnapshot=null;});
function renderReadingSections(){
 arrangeReader();const unit=state.units[state.currentIndex];readerAll=false;
 document.querySelectorAll('[data-reader-extra]').forEach(node=>node.remove());
 $('#technicalCard').querySelectorAll(':scope > .module-practice,:scope > .dev-agent-guide').forEach(node=>{node.dataset.readerExtra='';$('#reader-panel-practice').prepend(node);});
 $('#readingSections').innerHTML=`<div role="tablist" aria-label="章节内容"><button role="tab" id="reader-tab-read" aria-controls="reader-panel-read" data-reader-tab="read"><b>正文</b><small>文章、图解与对话</small></button><button role="tab" id="reader-tab-practice" aria-controls="reader-panel-practice" data-reader-tab="practice"><b>练习</b><small>写代码、运行与检查</small></button><button role="tab" id="reader-tab-reference" aria-controls="reader-panel-reference" data-reader-tab="reference" data-reading-section="interviewSummary"><b>问答</b><small>常见追问与参考资料</small></button></div><button id="readerExpandAll" aria-pressed="false" title="在一页显示正文、练习和问答，适合连续浏览或打印">全文浏览</button>`;
 let hint=$('#readerViewHint');if(!hint){hint=document.createElement('p');hint.id='readerViewHint';hint.className='reader-view-hint';$('#readingSections').after(hint);}
 $('#readingSections').querySelectorAll('[data-reader-tab]').forEach(button=>{button.onclick=()=>setReaderTab(button.dataset.readerTab,true);button.onkeydown=e=>{const tabs=[...$('#readingSections').querySelectorAll('[role=tab]')],i=tabs.indexOf(button);if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();const index=e.key==='Home'?0:e.key==='End'?2:(i+(e.key==='ArrowRight'?1:2))%3;setReaderTab(tabs[index].dataset.readerTab);tabs[index].focus();}};});
 $('#readerExpandAll').onclick=e=>{readerAll=!readerAll;e.currentTarget.setAttribute('aria-pressed',String(readerAll));e.currentTarget.textContent=readerAll?'分开查看':'全文浏览';setReaderTab(readerTab);};
 renderPrediction(unit);setReaderTab(state.stage==='practice'?'practice':'read');
}
function collectReferences() {
  const card=$('#referenceCard');card.replaceChildren();
  if(state.units[state.currentIndex]?.sqlVideoPart){card.classList.add('hidden');return;}
  const shelves=[...$('#unitView').querySelectorAll('.source-shelf')];
  const seen=new Set(),links=[];
  shelves.forEach(shelf=>{shelf.querySelectorAll('a').forEach(link=>{if(!seen.has(link.href)){seen.add(link.href);links.push(link.cloneNode(true));}});if(shelf.closest('#memoryCard'))shelf.hidden=true;else shelf.remove();});
  card.classList.toggle('hidden',!links.length);
  if(!links.length)return;
  const shelf=document.createElement('div');shelf.className='source-shelf';
  const title=document.createElement('h2');title.textContent='参考资料';
  const count=document.createElement('p');count.className='reference-intro';count.textContent=`${links.length} 项来源 · 原文与本章对应说明`;
  shelf.append(...links);card.append(title,count,shelf);
}
function enhanceArticleCode() {
  document.querySelectorAll('.engineering-code').forEach(figure=>{
    if(figure.querySelector('[data-copy-snippet]'))return;
    const button=document.createElement('button');button.className='snippet-copy';button.dataset.copySnippet='';button.textContent='复制';button.setAttribute('aria-label','复制这段代码');
    const caption=figure.querySelector('figcaption');
    if(!caption)return;
    caption.append(button);
    button.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(figure.querySelector('code').textContent);button.textContent='已复制';showToast('代码已复制');setTimeout(()=>button.textContent='复制',1500);}catch(_){showToast('复制未成功，可选中代码手动复制');}});
  });
}

function flattenUnits(data) {
  const units = data.chapters.flatMap(chapter => [chapter, ...chapter.supplements]);
  const navigation=navigationView==='progression'?data.progressionNavigation:data.navigation;
  if (!navigation) return units;
  const byId = new Map(units.map(unit => [unit.id, unit]));
  return navigation.groups.flatMap(group => group.unitIds.map(id => byId.get(id)));
}

function avatar(data, speaker) {
  const path = data.avatars[speaker];
  return path ? `<img class="avatar" src="${encodeURI(path)}" alt="${esc(speaker)}头像" loading="lazy" decoding="async">` : `<span class="avatar" aria-hidden="true"></span>`;
}

function dialogueHtml(data, lines) {
  return `<div class="chat-list">${lines.map(({speaker, text}) => `<div class="chat-row ${speaker === '陈平安' ? 'learner' : ''}" data-speaker="${esc(speaker)}"><div class="chat-person">${avatar(data, speaker)}<span class="speaker">${esc(speaker)}</span></div><div class="bubble">${esc(text)}</div></div>`).join('')}</div>`;
}

const expandedModules = new Set();
let navFilterRestore=[];
let knowledgeSearch, navKnowledgeHits=new Map();
function highlightedKnowledge(text, query) {
  const terms=queryTerms(query);
  if(!terms.length)return esc(text);
  const pattern=new RegExp('('+terms.map(term=>term.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')','gi');
  return String(text).split(pattern).map((part,index)=>index%2?`<mark>${esc(part)}</mark>`:esc(part)).join('');
}
async function openKnowledgeHit(hit) {
  await openUnit(hit.unit.id);
  closeSidebar();
  const target=hit.target;
  let node;
  if(target.type==='section')node=document.querySelectorAll('#technicalCard > .engineering-article > .engineering-section')[target.index];
  else if(target.type==='discussion')node=document.querySelectorAll('#interviewSummary .discussion-question')[target.index];
  else if(target.type==='card')node=document.getElementById(target.id);
  else if(target.type==='concept')node=document.querySelector('#reader-panel-read .concept-reference')||$('#technicalCard');
  else node=$('#unitTitle');
  if(!node)return;
  for(let current=node;current&&current!==$('#unitView');current=current.parentElement)if(current.tagName==='DETAILS')current.open=true;
  revealReaderTarget(node);
}
function applyNavFilter() {
  const query=$('#navFilter').value.trim().toLocaleLowerCase();const nav=$('#chapterNav');
  if(query&&!navFilterRestore.length)navFilterRestore=[...nav.querySelectorAll('details')].map(node=>[node,node.open]);
  navKnowledgeHits=new Map((knowledgeSearch?.search(query)||[]).map(hit=>[hit.unit.id,hit]));
  let matches=0;
  nav.querySelectorAll('.capability-group').forEach(group=>{
    const allMatch=query&&group.querySelector('summary').textContent.toLocaleLowerCase().includes(query);
    const buttons=[...group.querySelectorAll('[data-unit]')];
    buttons.forEach(button=>{
      button.querySelector('.nav-search-context')?.remove();
      const hit=navKnowledgeHits.get(button.dataset.unit);
      button.classList.toggle('search-match',Boolean(query&&hit));
      button.hidden=Boolean(query&&!allMatch&&!hit&&!button.textContent.toLocaleLowerCase().includes(query));
      if(!button.hidden){matches++;if(query&&hit){const context=document.createElement('span');context.className='nav-search-context';context.innerHTML=`<b>${esc(hit.label)}</b><span>${highlightedKnowledge(hit.snippet,query)}</span>`;button.append(context);}}
    });
    group.hidden=Boolean(query&&buttons.every(button=>button.hidden));
    if(query){group.querySelectorAll('details').forEach(detail=>{detail.hidden=![...detail.querySelectorAll('[data-unit]')].some(button=>!button.hidden);if(!detail.hidden)detail.open=true;});group.querySelectorAll('.sql-nav-topic').forEach(topic=>topic.hidden=![...topic.querySelectorAll('[data-unit]')].some(button=>!button.hidden));if(!group.hidden)group.open=true;}
    else {group.querySelectorAll('[hidden]').forEach(node=>node.hidden=false);}
  });
  if(!query){navFilterRestore.forEach(([node,open])=>{if(node.isConnected)node.open=open;});navFilterRestore=[];}
  $('#clearNavFilter').hidden=!query;$('#navFilterStatus').hidden=!query;$('#navFilterStatus').textContent=matches?`找到 ${matches} 篇 · 已搜索正文、术语与追问`:'没有找到相关知识点，换个关键词试试';
}
function renderCapabilityEntrances() {
  if(!state.data)return;
  const byId=new Map(state.units.map(unit=>[unit.id,unit]));
  $('#capabilityEntrances').innerHTML=state.data.navigation.groups.filter(g=>g.id!=='project'&&g.id!=='sql-library').map((group,i)=>{
    const ids=group.unitIds.filter(id=>!byId.get(id).sqlVideoPart),done=ids.filter(id=>state.completed.has(id)).length;
    const percentage=Math.round(done/ids.length*100)||0;
    return `<button data-start-unit="${esc(group.entryId)}"><span class="capability-card-top"><span class="capability-number">${String(i+1).padStart(2,'0')}</span><span>${ids.length} 篇${group.unitIds.length>ids.length?` · ${group.unitIds.length-ids.length} 视频`:""} <span aria-hidden="true">↗</span></span></span><b>${esc(group.title)}</b><span class="capability-description">${esc(group.goal)}</span><span class="capability-card-foot"><span>${done}/${ids.length} 已完成</span><span>${percentage}%</span></span><span class="capability-progress" aria-hidden="true"><i style="width:${percentage}%"></i></span></button>`;
  }).join('');
}
function renderNav() {
  const nav = $('#chapterNav');
  const currentId = state.units[state.currentIndex]?.id;
  const byId = new Map(state.units.map(unit => [unit.id, unit]));
  const button = (unit, sub = false) => `<button class="nav-item ${sub ? 'sub' : ''} ${currentId === unit.id ? 'active' : ''}" data-unit="${esc(unit.id)}" ${currentId === unit.id ? 'aria-current="page"' : ''}><span class="nav-num">${esc(unit.sqlVideoPart ? unit.sqlVideoPart.page : (unit.kind==='chapter' ? String(unit.number||'').padStart(2,'0') : '↳'))}</span><span>${esc(unit.engineeringArticle?.title || unit.shortTitle || unit.title)}</span>${state.completed.has(unit.id) ? '<span class="nav-done" aria-label="已完成">✓</span>' : ''}</button>`;
  const groups=navigationView==='progression'?state.data.progressionNavigation.groups:state.data.navigation.groups;
  $('#navCaption').textContent=navigationView==='progression'?'进阶目录':'能力目录';
  document.querySelectorAll('[data-navigation-view]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.navigationView===navigationView)));
  nav.innerHTML = groups.map((group, index) => {
    const active = group.unitIds.includes(currentId);
    const open = active || expandedModules.has(group.id);
    const trackable = group.unitIds.filter(id => !byId.get(id).sqlVideoPart);
    const done = trackable.filter(id => state.completed.has(id)).length;
    const items = group.unitIds.map(id => byId.get(id));
    const sql = items.filter(u => u.sqlTopicNumber && !u.sqlVideoPart);
    const sqlIds = new Set(sql.flatMap(u => [u.id,...u.supplements.map(v=>v.id)]));
    const normal = items.filter(u => !sqlIds.has(u.id));
    const sqlActive = sqlIds.has(currentId);
    const sqlHtml = sql.length ? `<details class="sql-nav-collection" ${sqlActive ? 'open' : ''}><summary>延伸视频库 · MySQL / 155 页</summary>${sql.map(topic => `<div class="sql-nav-topic">${button(topic)}<details class="sql-nav-group" ${topic.supplements.some(u=>u.id===currentId) ? 'open' : ''}><summary>${esc(topic.shortTitle)} · ${topic.supplements.length} 页</summary>${topic.supplements.map(u=>button(u,true)).join('')}</details></div>`).join('')}</details>` : '';
    const sequential=navigationView==='progression'?group.chapterIds.map(id=>{const chapter=byId.get(id);return `${button(chapter)}${chapter.supplements.length?`<details class="chapter-topics" ${chapter.supplements.some(u=>u.id===currentId)?'open':''}><summary>${chapter.sqlLesson?'延伸视频库':'相关专题'} · ${chapter.supplements.length} 篇</summary>${chapter.supplements.map(u=>button(u,true)).join('')}</details>`:''}`;}).join(''):null;
    return `<details class="capability-group" data-module="${esc(group.id)}" ${open ? 'open' : ''}><summary><span class="module-number">${group.id==='project' ? '◎' : String(group.number || index+1).padStart(2,'0')}</span><span class="module-name">${esc(group.title)}</span><small class="module-count" aria-label="${done}/${trackable.length} 已完成">${done}/${trackable.length}</small></summary><p class="module-goal">${esc(group.goal)}</p>${sequential===null?normal.map(u=>button(u,u.kind!=='chapter')).join('')+sqlHtml:sequential}</details>`;
  }).join('');
  nav.querySelectorAll('[data-unit]').forEach(button => button.addEventListener('click', () => { const hit=navKnowledgeHits.get(button.dataset.unit);if(hit)openKnowledgeHit(hit);else{openUnit(button.dataset.unit);closeSidebar();} }));
  nav.querySelectorAll('.capability-group').forEach(group => group.addEventListener('toggle', () => { if($('#navFilter').value.trim())return; if(group.open) expandedModules.add(group.dataset.module); else expandedModules.delete(group.dataset.module); }));
  navFilterRestore=[];applyNavFilter();
  nav.querySelector('.active:not([hidden])')?.scrollIntoView({block:'nearest'});
}

function progress() {
  const count = state.data.chapters.filter((chapter) => state.completed.has(chapter.id)).length;
  const projects = state.units.filter((unit) => unit.projectLab);
  const projectDone = projects.filter((unit) => state.completed.has(unit.id)).length;
  const value = Math.round(((count + projectDone) / (state.data.chapters.length + projects.length)) * 100) || 0;
  $('#progressLabel').textContent = `${value}%`;
  $('#progressButton').setAttribute('aria-label', `总进度 ${value}%，主线 ${count}/${state.data.chapters.length}，项目 ${projectDone}/${projects.length}，待复习 ${state.wrong.length+Object.values(questionReview()).filter(v=>v==='review').length} 题`);
  $('.progress-ring').style.setProperty('--progress', `${value}%`);
  renderCapabilityEntrances();
}

function saveState() {
  localStorage.setItem('jianjian-completed', JSON.stringify([...state.completed]));
  localStorage.setItem('jianjian-wrong', JSON.stringify(state.wrong));
  localStorage.setItem('jianjian-answered', JSON.stringify([...state.answered]));
  localStorage.setItem('jianjian-responses', JSON.stringify(state.responses));
  localStorage.setItem('manga-go-practices', JSON.stringify(state.practices));
  localStorage.setItem('manga-go-review-history', JSON.stringify(state.reviewHistory));
  if (state.data?.version) localStorage.setItem('manga-go-version', state.data.version);
  const count = state.data.chapters.filter((chapter) => state.completed.has(chapter.id)).length;
  const projects = state.units.filter((unit) => unit.projectLab);
  const projectDone = projects.filter((unit) => state.completed.has(unit.id)).length;
  $('#savedStatus').textContent = `主线 ${count}/${state.data.chapters.length} · 项目 ${projectDone}/${projects.length} · 复习 ${state.wrong.length}`;
  progress();
}

function visualMarkup(unit) {
  const visual = unit.visual;
  if (!visual) return '';
  const payment = visual.type === 'payment';
  const inputs = payment ? `<div class="visual-payment-inputs"><label>价格 <input data-price type="number" min="1" max="999" value="7" inputmode="numeric"> 文</label><label>付款 <input data-paid type="number" min="0" max="999" value="10" inputmode="numeric"> 文</label></div>` : '';
  const nodes = visual.nodes.map((node, index) => `<button type="button" class="visual-node" data-visual-node="${index}" aria-pressed="false"><span class="visual-node-number">${index === 0 && visual.type !== 'sequence' ? '?' : String(index + (visual.type === 'sequence')).padStart(2, '0')}</span><strong>${esc(node.label)}</strong></button>`).join('');
  const columns = ['branch', 'roles', 'payment'].includes(visual.type) ? visual.nodes.length - 1 : visual.nodes.length;
  return `<div class="visual-map visual-${visual.type}" data-visual-map data-visual-unit="${esc(unit.id)}"><div class="visual-head"><span class="card-kicker">流程与关系</span><h2>${esc(visual.title)}</h2></div>${inputs}<div class="visual-nodes" style="--visual-columns:${columns}" role="group" aria-label="${esc(visual.title)}">${nodes}</div><p class="visual-detail" data-visual-detail aria-live="polite"></p></div>`;
}

function incidentMarkup(unit) {
  const paragraphs = (unit.opening || [unit.goal || unit.kicker]).map((paragraph) => `<p>${esc(paragraph)}</p>`).join('');
  if (!unit.visual) return `<div class="card-kicker">问题背景</div>${paragraphs}`;
  return `${visualMarkup(unit)}${unit.agentModule ? '' : `<div class="incident-copy">${paragraphs}</div>`}`;
}

function bindVisuals(container) {
  container.querySelectorAll('[data-visual-map]').forEach((map) => {
    const buttons = [...map.querySelectorAll('[data-visual-node]')];
    const detail = map.querySelector('[data-visual-detail]');
    const visual = state.units.find((unit) => unit.id === map.dataset.visualUnit)?.visual;
    if (!visual) return;
    const select = (index, message = visual.nodes[index].detail) => {
      buttons.forEach((button, position) => {
        button.classList.toggle('active', position === index);
        button.setAttribute('aria-pressed', String(position === index));
      });
      detail.textContent = message;
    };
    const price = map.querySelector('[data-price]');
    const paid = map.querySelector('[data-paid]');
    if (price && paid) {
      const update = () => {
        const cost = Number(price.value);
        const given = Number(paid.value);
        if (!Number.isInteger(cost) || cost < 1 || cost > 999 || !Number.isInteger(given) || given < 0 || given > 999 || price.value === '' || paid.value === '') {
          buttons.forEach((button) => { button.classList.remove('active'); button.setAttribute('aria-pressed', 'false'); });
          detail.textContent = '请输入有效金额：价格 1–999 文，付款 0–999 文。';
          return;
        }
        const difference = given - cost;
        const index = difference < 0 ? 1 : difference === 0 ? 2 : 3;
        select(index, `${visual.nodes[index].detail} ${difference < 0 ? `还差 ${-difference} 文。` : `找零 ${difference} 文。`}`);
      };
      [price, paid].forEach((input) => input.addEventListener('input', update));
      buttons.forEach((button, index) => button.addEventListener('click', () => {
        if (index === 0) { select(0, `付款额 ${paid.value || 0} 文减去价格 ${price.value || 0} 文。`); return; }
        const cost = Number(price.value) >= 1 && Number(price.value) <= 999 ? Number(price.value) : 7;
        price.value = String(cost);
        paid.value = String(index === 1 ? cost - 1 : index === 2 ? cost : Math.min(cost + 3, 999));
        update();
      }));
      update();
    } else {
      buttons.forEach((button, index) => button.addEventListener('click', () => select(index)));
      select(0);
    }
  });
}

function renderIncident(unit) {
  if(unit.engineeringArticle){$('#incidentCard').className='incident-card stage-understand article-scene';$('#incidentCard').innerHTML=`<p class="card-kicker">场景</p><p>${esc(unit.engineeringArticle.lead)}</p>`;return;}
  const card = $('#incidentCard');
  card.classList.toggle('visual-incident', Boolean(unit.visual));
  card.innerHTML = incidentMarkup(unit);
  bindVisuals(card);
}

function renderArchitecture(unit) {
  const card = $('#architectureMap');
  const map = unit.agentArchitecture;
  card.classList.toggle('hidden', !map);
  if (!map) { card.innerHTML = ''; return; }
  card.innerHTML = `<p class="card-kicker">流程总览 · 可点击</p><h2>${esc(map.title)}</h2><p class="architecture-help">按编号看这次请求的处理过程。点击步骤只更新下方说明，不会翻页。</p><div class="architecture-steps" role="group" aria-label="${esc(map.title)}">${map.nodes.map((node, index) => `<button type="button" class="architecture-step ${index === 0 ? 'active' : ''}" data-architecture-step="${index}" aria-pressed="${index === 0}"><span>${String(index + 1).padStart(2, '0')}</span><b>${esc(node.label)}</b></button>`).join('')}</div><div class="architecture-detail" aria-live="polite"><p id="architectureDetail">${esc(map.nodes[0].detail)}</p><button type="button" id="architectureJump" ${map.nodes[0].target && map.nodes[0].target !== unit.id ? '' : 'hidden'}>打开相关章节 →</button></div>`;
  const detail = card.querySelector('#architectureDetail');
  const jump = card.querySelector('#architectureJump');
  let active = 0;
  const updateJump=()=>{const target=state.units.find(item=>item.id===map.nodes[active].target);jump.textContent=target?`另读：${displayTitle(target)} →`:'当前章节';};updateJump();
  card.querySelectorAll('[data-architecture-step]').forEach((button, index) => button.addEventListener('click', () => {
    active = index;updateJump();
    card.querySelectorAll('[data-architecture-step]').forEach((item, position) => { item.classList.toggle('active', position === index); item.setAttribute('aria-pressed', String(position === index)); });
    detail.textContent = map.nodes[index].detail;
    jump.hidden = !map.nodes[index].target || map.nodes[index].target === unit.id;
  }));
  jump.addEventListener('click', () => {
    if (state.units.some((item) => item.id === map.nodes[active].target)) openUnit(map.nodes[active].target, 'understand');
  });
}

function renderChat(unit) {
  const dialogue = unit.dialogue || [];
  $('#chatCard').classList.toggle('hidden', dialogue.length === 0);
  if (!dialogue.length) { $('#chatCard').innerHTML = ''; return; }
  $('#chatCard').innerHTML = `<h2 class="sr-only">本章内容</h2><div class="chat-title"><h3>人物对话</h3><span>${dialogue.length} 句</span></div>${dialogueHtml(state.data, dialogue)}<div class="chat-close"><b>这节的结论</b><span>${esc(unit.closing || unit.accept)}</span></div>`;
}

function interviewSummaryHtml(unit) {
  const summary = unit.interviewSummary;
  if (!summary) return '';
  return `<h2>论道</h2><p><a href="references/agent-question-radar.html">按分类聚合查看问题与答案 ↗</a></p><dl><div><dt>解决什么</dt><dd>${esc(summary.problem)}</dd></div><div><dt>边界在哪</dt><dd>${esc(summary.boundary)}</dd></div><div><dt>怎么证明</dt><dd>${esc(summary.evidence)}</dd></div></dl>${(summary.questions || []).map((item,index) => `<details class="discussion-question" ${item.radarId ? `data-radar-id="${esc(item.radarId)}"` : ''}><summary><span class="discussion-number">${String(index+1).padStart(2,'0')}</span><span>${esc(item.question)}</span></summary>${item.radarId?`<div class="question-review-actions" data-review-actions="${esc(item.radarId)}"><button data-question-status="mastered">已掌握</button><button data-question-status="review">标为待复习</button></div>`:''}<p>${esc(item.answer)}</p><p class="discussion-followup"><b>继续追问：</b>${esc(item.followUp)}</p></details>`).join('')}`;
}

function renderInterviewSummary(unit) {
  $('#interviewSummary').classList.toggle('hidden', !unit.interviewSummary);
  $('#interviewSummary').innerHTML = interviewSummaryHtml(unit);
}

function renderMemory(unit) {
  $('#memoryCard').classList.toggle('hidden', Boolean(unit.agentModule));
  $('#glossaryCard').classList.toggle('hidden', !unit.glossary?.length);
  const eli5 = unit.eli5;
  const eli5Steps = eli5 ? [
    ['用途', eli5.purpose],
    ['直观解释', eli5.analogy],
    ['工作机制', eli5.mechanism],
    ['适用场景', eli5.whenItMatters],
  ] : [];
  const eli5Html = eli5Steps.length ? `<div class="eli5-steps">${eli5Steps.map(([label, text]) => `<div><b>${esc(label)}</b><span>${esc(text)}</span></div>`).join('')}</div>` : `<p class="memory-quote">“${esc(unit.mnemonic || unit.kicker)}”</p><p class="memory-analogy">${esc(unit.analogy || unit.goal)}</p>`;
  $('#memoryCard').innerHTML = `<h3>概念说明</h3>${eli5Html}${sourceRefsHtml(unit)}`;
  const glossary = unit.glossary?.length ? unit.glossary : [{term: '本节没有新术语', meaning: '接着看问题和代码。'}];
  $('#glossaryCard').innerHTML = `<h3>术语说明</h3><ul class="glossary-list">${glossary.map(({term, meaning}) => `<li><b>${esc(term)}</b><span>${esc(meaning)}</span></li>`).join('')}</ul>`;
}

function sourceRefsHtml(unit) {
  const refs = unit.sourceRefs || [];
  if (!refs.length) return '';
  return `<div class="source-shelf"><h4>资料来源</h4>${refs.map((ref) => `<a href="${esc(ref.url)}" target="_blank" rel="noreferrer"><b>${esc(ref.label)}</b><span>${esc(ref.use || '查看官方来源')}</span></a>`).join('')}</div>`;
}

function renderFlow(unit) {
  $('#flowCard').classList.add('hidden');
  const nodes = [
    ['问题', unit.opening?.[0] || unit.goal || unit.kicker],
    ['规则', unit.principles[0] || unit.kicker],
    ['怎么做', unit.code ? '看输入、处理过程和结果' : '看处理过程和检查结果'],
    ['检查结果', unit.accept],
  ];
  $('#flowCard').innerHTML = `<div class="section-heading"><h3>这节要做哪几步</h3><small>处理顺序</small></div><div class="flow-map">${nodes.map(([title, detail], index) => `<button class="flow-node ${index === 0 ? 'active' : ''}" data-flow="${index}"><b>${esc(title)}</b><span>${esc(detail).slice(0, 32)}${detail.length > 32 ? '…' : ''}</span></button>${index < nodes.length - 1 ? '<span class="flow-arrow" aria-hidden="true">→</span>' : ''}`).join('')}</div><div class="flow-detail" id="flowDetail">${esc(nodes[0][1])}</div>`;
  $('#flowCard').querySelectorAll('[data-flow]').forEach((item, index) => item.setAttribute('aria-pressed', String(index === 0)));
  const detail = $('#flowDetail');
  $('#flowCard').querySelectorAll('[data-flow]').forEach((button) => button.addEventListener('click', () => {
    $('#flowCard').querySelectorAll('[data-flow]').forEach((item) => item.classList.remove('active'));
    button.classList.add('active');
    $('#flowCard').querySelectorAll('[data-flow]').forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
    detail.textContent = nodes[Number(button.dataset.flow)][1];
  }));
}

function highlightGo(line) {
  return String(line).split(/(\/\/[^\n]*|"(?:\\.|[^"\\])*"|`[^`]*`|\b[A-Za-z_]\w*\b|\b\d+(?:\.\d+)?\b)/g).map(token=>{
    if(token.startsWith('//'))return `<span class="comment">${esc(token)}</span>`;
    if(/^['"`]/.test(token))return `<span class="str">${esc(token)}</span>`;
    if(/^(package|import|func|return|if|else|for|range|switch|case|default|type|struct|interface|var|const|go|select|defer|break|continue|map|chan)$/.test(token))return `<span class="kw">${esc(token)}</span>`;
    if(/^(string|int|int64|uint64|float64|bool|error|Context|Time)$/.test(token))return `<span class="type">${esc(token)}</span>`;
    if(/^\d/.test(token))return `<span class="sql-number">${esc(token)}</span>`;
    return esc(token);
  }).join('');
}
function highlightJson(code) {
  return String(code).split(/("(?:\\.|[^"\\])*"\s*(?=:)|"(?:\\.|[^"\\])*"|\b(?:true|false|null)\b|-?\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b)/g).map(token=>{
    if(/^"/.test(token))return `<span class="str">${esc(token)}</span>`;
    if(/^(true|false|null)$/.test(token))return `<span class="kw">${token}</span>`;
    if(/^-?\d/.test(token))return `<span class="sql-number">${esc(token)}</span>`;
    return esc(token);
  }).join('');
}

function codeLessonFor(unit) {
  if (unit.beginnerCode) return unit.beginnerCode;
  const guides = (unit.codeGuides || []).slice(0, 4);
  const subject = guides[0]?.match(/^先看 ([A-Za-z_]\w*)/)?.[1];
  const labelFor = (guide, index) => {
    if (/输入和返回值|字段和约束|读写什么状态/.test(guide)) return '先认入口出口';
    if (/守门条件/.test(guide)) return '找到坏输入';
    if (/ctx|取消和超时/.test(guide)) return '跟住取消信号';
    if (/err|错误/.test(guide)) return '别让错误失踪';
    if (/稳定身份|号码/.test(guide)) return '认准同一件事';
    if (/最后核对|状态出口/.test(guide)) return '核对最后结果';
    return `第 ${index + 1} 步`;
  };
  return {
    summary: subject
      ? `先看 ${subject} 收到什么、在哪些情况下提前返回、最后返回什么。`
      : `先看输入是什么、代码怎样处理、最后得到什么。${unit.kicker || unit.mnemonic || unit.goal || ''}`,
    steps: guides.map((guide, index) => ({
      label: labelFor(guide, index),
      explanation: guide,
    })),
    cases: [],
    terms: [],
  };
}

function codeLinesHtml(code, language = 'go') {
  return code.split('\n').map((line, index) => `<span class="code-line" data-code-line="${index + 1}"><span class="line-number">${String(index + 1).padStart(2, '0')}</span>${language === 'sql' ? highlightSql(line) : highlightGo(line)}</span>`).join('');
}

function enhanceCodeEditors(container) {
  container.querySelectorAll('textarea.code-editor:not([data-highlighted])').forEach((editor) => {
    const wrapper = document.createElement('div');
    wrapper.className = 'highlight-editor';
    const mirror = document.createElement('pre');
    mirror.className = 'highlight-mirror';
    mirror.setAttribute('aria-hidden', 'true');
    editor.before(wrapper);
    wrapper.append(mirror, editor);
    editor.dataset.highlighted = 'true';
    editor.wrap='off';
    const sync = () => {
      const style=getComputedStyle(editor);
      const height=Math.max(140,Math.min(440,editor.value.split('\n').length*parseFloat(style.lineHeight)+parseFloat(style.paddingTop)+parseFloat(style.paddingBottom)+2));
      editor.style.height=`${height}px`;
      mirror.innerHTML = editor.value.split('\n').map(highlightGo).join('\n') + '\n';
      mirror.scrollTop = editor.scrollTop;
      mirror.scrollLeft = editor.scrollLeft;
    };
    editor.addEventListener('input', sync);
    editor.addEventListener('scroll', sync);
    sync();
  });
}

function codeLessonHtml(unit) {
  const lesson = codeLessonFor(unit);
  const steps = lesson.steps || [];
  const cases = lesson.cases?.length ? `<div class="case-table" role="table" aria-label="测试场景"><div class="case-row case-head" role="row"><b role="columnheader">场景</b><b role="columnheader">给什么</b><b role="columnheader">应该得到什么</b></div>${lesson.cases.map((item) => `<div class="case-row" role="row"><strong role="cell">${esc(item.name)}</strong><span role="cell">${esc(item.given)}</span><span role="cell">${esc(item.expect)}</span></div>`).join('')}</div>` : '';
  const terms = lesson.terms?.length ? `<div class="code-terms"><h4>代码里的符号是什么意思</h4>${lesson.terms.map((item) => `<div><code>${esc(item.code)}</code><span>${esc(item.meaning)}</span></div>`).join('')}</div>` : '';
  const stepButtons = steps.length ? `<div class="code-steps" aria-label="代码阅读步骤">${steps.map((step, index) => `<button class="code-step ${index === 0 ? 'active' : ''}" data-code-step="${index}" aria-pressed="${index === 0}"><span>${index + 1}</span>${esc(step.label)}</button>`).join('')}</div><div class="step-explanation" aria-live="polite">${esc(steps[0].explanation)}</div>` : '';
  const labels = {sql: 'SQL 事务示意', go: 'Go 核心代码', json: 'JSON 契约', dockerfile: 'Dockerfile', tree: '目录结构', concept: '概念页'};
  const runnable = Boolean(unit.runnable && unit.verified);
  const codeLabel = runnable ? `原始示例已验证 · ${labels[unit.codeKind] || '可运行示例'}` : `${unit.syntaxVerified ? '语法已校验 · ' : ''}${labels[unit.codeKind] || '核心代码片段'}`;
  const codeHint = runnable ? `${unit.verificationCommand} 已通过` : (unit.codeKind === 'go' ? '省略 package、import 与上一章已有类型' : '这是配置或结构示例，不按 Go 编译');
  const runButton = runnable ? `<button class="run-code" data-run-unit="${esc(unit.id)}">编译运行</button>` : '';
  const codeView = runnable
    ? `<textarea class="code-editor" aria-label="Go 代码编辑器" spellcheck="false" wrap="off">${esc(unit.code)}</textarea>`
    : `<pre class="code-block">${codeLinesHtml(unit.code, unit.codeKind)}</pre>`;
  return `<div class="code-teacher" data-code-lesson><p class="code-first-label">这段代码做什么</p><h3>${esc(lesson.summary)}</h3>${cases}${stepButtons}${terms}</div><details class="full-code"><summary><span>${codeLabel}</span><small>${codeHint}</small></summary><div class="code-shell"><div class="code-toolbar"><span>${runnable ? '可修改代码；刷新页面恢复初始内容' : '当前步骤会在代码中标亮'}</span><div class="code-actions">${runButton}<button class="copy-code">复制代码</button></div></div><div class="code-wrap">${codeView}</div><div class="run-result hidden" aria-live="polite"><div><b>运行结果</b><span></span></div><pre></pre></div></div></details>`;
}

async function runCode(button, container, unitID) {
  const scope = button.closest('.code-shell, .lab-callout') || container;
  const result = scope.querySelector('.run-result');
  const output = result.querySelector('pre');
  const meta = result.querySelector('span');
  const codeText = scope.querySelector('.code-editor')?.value || '';
  if (!(await ensureRunnerChecked())) {
    showStaticRunFallback(result, output, meta, codeText);
    showToast('静态阅读模式：已提供代码复制，电脑端可运行 run-preview.sh');
    return;
  }
  result.classList.remove('hidden', 'success', 'failure');
  button.disabled = true;
  button.textContent = '运行中…';
  output.textContent = '正在启动隔离的临时工作目录…';
  meta.textContent = '';
  try {
    const response = await fetch('/api/run', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({unitId: unitID, code: codeText}),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const payload = await response.json();
    result.classList.add(payload.ok ? 'success' : 'failure');
    output.textContent = payload.output || (payload.ok ? '运行成功（程序没有输出）' : '运行失败');
    meta.textContent = `${payload.command || 'Go'} · ${payload.durationMs ?? 0}ms`;
  } catch (_error) {
    runnerAvailable = false;
    showStaticRunFallback(result, output, meta, codeText);
  } finally {
    button.disabled = false;
    button.textContent = unitID === 'harness-lab' ? '运行实验' : '编译运行';
  }
}

function bindCodeLesson(container, unit) {
  const lesson = codeLessonFor(unit);
  const explanation = container.querySelector('.step-explanation');
  container.querySelectorAll('[data-code-step]').forEach((button) => button.addEventListener('click', () => {
    const step = lesson.steps[Number(button.dataset.codeStep)];
    container.querySelectorAll('[data-code-step]').forEach((item) => {
      const active = item === button;
      item.classList.toggle('active', active);
      item.setAttribute('aria-pressed', String(active));
    });
    if (explanation) explanation.textContent = step.explanation;
    const details = container.querySelector('.full-code');
    if (details) details.open = true;
    const [start, end] = step.lines || [];
    container.querySelectorAll('[data-code-line]').forEach((line) => {
      const number = Number(line.dataset.codeLine);
      line.classList.toggle('focused', Boolean(start && number >= start && number <= end));
    });
  }));
  container.querySelector('.copy-code')?.addEventListener('click', async () => {
    await navigator.clipboard.writeText(container.querySelector('.code-editor')?.value || unit.code);
    showToast('代码已复制');
  });
  container.querySelectorAll('[data-run-unit]').forEach((button) => button.addEventListener('click', () => {
    const details = button.closest('.full-code');
    if (details) details.open = true;
    runCode(button, container, button.dataset.runUnit);
  }));
  container.querySelector('[data-code-step]')?.click();
  const initialDetails = container.querySelector('.full-code');
  if (initialDetails) initialDetails.open = false;
}

function renderCode(unit) {
  const card = $('#codeCard');
  if (!unit.code) { card.classList.add('hidden'); card.innerHTML = ''; return; }
  card.classList.remove('hidden');
  const lab = unit.kind === 'chapter' && unit.number >= 19 && unit.number <= 24 ? `<div class="lab-callout"><div><b>第 19–24 章共用的基础实验</b><span>只验证审批、绑定、Unknown 对账、重复调用和回执摘要；不代表本章全部架构已实现。</span></div><div><button class="run-code lab-run" data-run-unit="harness-lab">运行实验</button><a href="labs/harness-lab/harness_test.go" target="_blank">查看测试代码</a></div><div class="run-result hidden" aria-live="polite"><div><b>运行结果</b><span></span></div><pre></pre></div></div>` : '';
  card.innerHTML = codeLessonHtml(unit) + lab;
  if(unit.engineeringArticle){card.querySelector('[data-code-lesson]')?.remove();if(!(unit.runnable&&unit.verified))card.querySelector('.full-code')?.remove();if(!card.children.length){card.classList.add('hidden');return;}}
  bindCodeLesson(card, unit);
  if(unit.engineeringArticle&&unit.runnable&&unit.verified)card.querySelector('.full-code').open=true;
  enhanceCodeEditors(card);
}

function sqlFixtureContext(lesson) {
  if(!lesson||!/Ana|Bo|Cy|customers|orders/.test(lesson.sql+' '+lesson.result))return '';
  const products=/order_items|products/.test(lesson.sql);
  return `<aside class="sql-fixture-context"><p><b>例子从哪里来</b>这里使用蜜雪冰城虚构门店的会员与团购订单，价格不是单杯标价。沿用<a href="#chapter-32">建表与样本数据</a>：Ana 有订单 101、102，Bo 有订单 103，Cy 没有订单。${/points|积分|平均/.test(lesson.sql+lesson.result)?'初始积分分别是 80、20、120。':''}</p>${products?'<p>本查询还需要商品和订单明细。先运行<a href="#chapter-44">表关系设计</a>中的建表与插入语句：订单 101 有柠檬水、奶茶两条明细，102 有奶茶一条明细。</p>':''}<details><summary>展开核对样本</summary><table><thead><tr><th>顾客</th><th>编号</th><th>初始积分</th><th>订单</th></tr></thead><tbody><tr><td>Ana</td><td>1</td><td>80</td><td>101、102</td></tr><tr><td>Bo</td><td>2</td><td>20</td><td>103</td></tr><tr><td>Cy</td><td>3</td><td>120</td><td>无</td></tr></tbody></table><p>如果执行过前面的修改语句，当前数据可能不同。先核对表中记录，再比较这里的初始样本结果。</p></details></aside>`;
}

function engineeringArticleHtml(article, primary=false) {
  if (!article) return '';
  const codeHtml = (code) => {
    const lines = code.text.split('\n').map(line => code.language === 'sql' ? highlightSql(line) : code.language === 'go' ? highlightGo(line) : code.language === 'json' ? highlightJson(line) : esc(line)).join('\n');
    return `<figure class="engineering-code"><figcaption>${esc(code.label || '机制示意，需结合本节契约实现')} <span class="code-language">${esc(code.language || 'text')}</span></figcaption><pre tabindex="0" aria-label="${esc(code.label || '代码示意')}"><code>${lines}</code></pre></figure>`;
  };
  return `<article class="engineering-article">${primary?'':`<header><h3>${esc(article.title)}</h3><p class="article-lead">${esc(article.lead)}</p></header>`}${article.sections.map((section, index) => `<section class="engineering-section"${section.anchor?` id="${esc(section.anchor)}"`:""}><h4><span>${String(index + 1).padStart(2, '0')}</span>${esc(section.title)}</h4>${section.paragraphs.map(text => `<p>${esc(text)}</p>`).join('')}${section.flow ? `<ol class="engineering-flow" aria-label="${esc(section.title)}流程">${section.flow.map(node => `<li><strong>${esc(node.label)}</strong><span>${esc(node.detail)}</span></li>`).join('')}</ol>` : ''}${section.diagram ? ReaderDiagrams.render(section.diagram) : ''}${section.patternIndex ? `<nav class="pattern-index" aria-label="Agent 设计模式索引">${section.patternIndex.map((p,i)=>`<a href="#${esc(p.unit)}" data-pattern-unit="${esc(p.unit)}" data-pattern-id="${esc(p.id)}"><span>${String(i+1).padStart(2,'0')}</span>${esc(p.title)}</a>`).join('')}</nav>` : ''}${section.table ? `<div class="engineering-table" tabindex="0" role="region" aria-label="${esc(section.title)}对照表"><table><thead><tr>${section.table.headers.map(text => `<th scope="col">${esc(text)}</th>`).join('')}</tr></thead><tbody>${section.table.rows.map(row => `<tr>${row.map(text => `<td>${esc(text)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : ''}${section.code ? codeHtml(section.code) : ''}${section.result ? `<p class="sql-result"><b>查询结果：</b>${esc(section.result)}</p>` : ''}</section>`).join('')}${article.verification.length ? `<section class="engineering-verification"><h4>验证这些行为</h4><ol>${article.verification.map(item => `<li><p>${esc(item.action)}</p><p class="expected-result"><b>应该看到：</b>${esc(item.expected)}</p></li>`).join('')}</ol></section>` : ''}</article>`;
}

function renderTechnical(unit) {
  ReaderDiagrams.reset();
  const principles = unit.principles || [];
  const pitfalls = unit.pitfalls || [];
  const frontier = unit.frontierNote ? `<div class="frontier-note"><h4>${esc(unit.frontierNote.title)}</h4><ul>${unit.frontierNote.points.map((point) => `<li>${esc(point)}</li>`).join('')}</ul></div>` : '';
  const plugin = unit.pluginNote ? `<div class="frontier-note"><h4>${esc(unit.pluginNote.title)}</h4><ul>${unit.pluginNote.points.map((point) => `<li>${esc(point)}</li>`).join('')}</ul></div>` : '';
  const deepDive = unit.deepDive ? `<details class="deep-dive" open><summary>${esc(unit.deepDive.title)}</summary><ol class="bullet-list">${unit.deepDive.items.map((item) => `<li>${esc(item)}</li>`).join('')}</ol></details>` : '';
  const platformVisual = unit.platformVisual ? `<div class="frontier-note"><h4>${esc(unit.platformVisual.title)}</h4><ol class="bullet-list">${unit.platformVisual.nodes.map((node) => `<li><strong>${esc(node.label)}</strong>：${esc(node.detail)}</li>`).join('')}</ol></div>` : '';
  const sqlLesson = unit.sqlLesson ? `<div class="sql-lesson">${unit.sqlLesson.sections.map((section) => `<section class="sql-step"><h4>${esc(section.title)}</h4><p>${esc(section.why)}</p><pre><code>${highlightSql(section.sql)}</code></pre><p class="sql-result"><b>运行后：</b>${esc(section.result)}</p></section>`).join('')}</div>` : '';
  const sqlVideos = unit.sqlVideoParts ? `<details class="sql-videos"><summary>逐页内容：${unit.sqlVideoParts.length} 页</summary><p>每页有原创解释、SQL 和填空，并附对应原视频。文字按 MySQL 官方文档编写，尚未逐句核对原视频。</p><ol>${unit.sqlVideoParts.map((part) => `<li><a href="#supplement-sql-video-${String(part.page).padStart(3, '0')}">P${part.page} · ${esc(part.title)}</a><small>${esc(part.contentStatus)}</small></li>`).join('')}</ol></details>` : '';
  const agentCase = unit.agentCase ? `<section class="agent-case"><h4>${esc(unit.agentCase.title)}</h4><p class="muted">依据：${esc(unit.agentCase.evidence)}</p><ol>${unit.agentCase.points.map((point) => `<li>${esc(point)}</li>`).join('')}</ol><p><b>${esc(unit.agentCase.discussion)}</b></p></section>` : '';
  const weekly = unit.agentProjectStages ? `<section class="agent-weekly"><h3>一次生产故障怎样走完整条链</h3>${unit.agentProjectStages.map((stage) => `<article class="agent-weekly-item"><h4>${esc(stage.title)}</h4><p><b>眼前的事：</b>${esc(stage.scene)}</p><p><b>具体怎么做：</b>${esc(stage.build)}</p><p><b>举个例子：</b>${esc(stage.example)}</p><p class="agent-weekly-question"><b>怎么验：</b>${esc(stage.check)}</p><small>这里用到：${esc(stage.topics)}</small></article>`).join('')}</section>` : '';
  const module = unit.agentModule ? `<section class="agent-module-detail"><h3>把这一块做出来</h3><p><b>需要什么：</b>${esc(unit.agentModule.input)}</p><ol>${unit.agentModule.steps.map((step) => `<li>${esc(step)}</li>`).join('')}</ol><h4>数据存在哪里</h4><p>${esc(unit.agentModule.record)}</p><h4>带入一次研发排障</h4><p>${esc(unit.agentModule.example)}</p><h4>出错时怎么办</h4><p>${esc(unit.agentModule.failure)}</p><h4>怎么检查</h4><p>${esc(unit.agentModule.verify)}</p></section>` : '';
  if (unit.engineeringArticle) {
    const practice = unit.modulePractice ? `<details class="module-practice"><summary>项目任务：${esc(unit.modulePractice.article.title)}</summary>${engineeringArticleHtml(unit.modulePractice.article)}</details>` : '';
    const project = unit.devAgent ? `<section class="dev-agent-guide"><h3>${esc(unit.devAgent.title)}</h3>${unit.devAgent.paragraphs.map(p=>`<p>${esc(p)}</p>`).join('')}<pre><code>cd labs/dev-agent\ngo test ./...\ngo run . demo</code></pre><p><a href="labs/dev-agent/README.md" target="_blank">运行说明与真实 API 配置</a> · <a href="labs/dev-agent/agent.go" target="_blank">Agent 循环源码</a> · <a href="labs/dev-agent/agent_test.go" target="_blank">恢复与故障测试</a></p></section>` : '';
    $('#technicalCard').innerHTML = `${engineeringArticleHtml(unit.engineeringArticle,true)}${project}${practice}${plugin}${sourceRefsHtml(unit)}`;
    return;
  }
  if (unit.agentModule) { $('#technicalCard').innerHTML = `${module}${deepDive}${sourceRefsHtml(unit)}`; return; }
  $('#technicalCard').innerHTML = `<div class="article-paragraphs">${principles.map(item=>`<p>${esc(item)}</p>`).join('')}</div>${platformVisual}${deepDive}${agentCase}${weekly}${module}${sqlLesson}${sqlVideos}${frontier}${plugin}<details><summary>常见错误</summary>${pitfalls.length ? `<ul class="bullet-list">${pitfalls.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>` : '<p class="muted">这节先接着处理上一个问题。</p>'}</details>`;
}

function quizHtml(unit) {
  return (unit.selfCheck || []).map((quiz, index) => {
    const key = `${unit.id}:${index}`;
    const response = state.responses[key];
    const hasResponse = Number.isInteger(response);
    const correct = hasResponse && response === quiz.correctIndex;
    const choices = quiz.choices.map((choice, choiceIndex) => `<label><input type="radio" name="${esc(key)}" value="${choiceIndex}" ${response === choiceIndex ? 'checked' : ''}><span>${esc(choice)}</span></label>`).join('');
    const reason = quiz.feedback?.[response] || '';
    const feedback = hasResponse ? `<b>${correct ? '答对了' : '还差一步'}</b>${!correct && reason ? `<p>${esc(reason)}</p>` : ''}<p>${esc(quiz.answer)}</p>` : '';
    return `<fieldset class="quiz-item ${state.wrong.includes(key) ? 'review' : ''} ${hasResponse ? 'open' : ''}" data-quiz="${index}" data-key="${key}" tabindex="-1"><legend class="quiz-question">${index + 1}. ${esc(quiz.question)}</legend><div class="quiz-choices">${choices}</div><button class="answer-button" data-submit-answer>${hasResponse ? '重新提交' : '提交答案'}</button><div class="answer" aria-live="polite">${feedback}</div></fieldset>`;
  }).join('');
}

function bindQuiz(container, unit) {
  container.querySelectorAll('[data-submit-answer]').forEach((button) => button.addEventListener('click', () => {
    const item = button.closest('.quiz-item');
    const index = Number(item.dataset.quiz);
    const selected = item.querySelector('input:checked');
    if (!selected) { showToast('先选一个答案'); return; }
    const quiz = unit.selfCheck[index];
    const correct = Number(selected.value) === quiz.correctIndex;
    const key = item.dataset.key;
    state.responses[key] = Number(selected.value);
    state.wrong = state.wrong.filter((value) => value !== key);
    if (correct) state.answered.add(key);
    else {
      state.answered.delete(key); state.wrong.push(key); state.completed.delete(unit.id);
      if (!state.reviewHistory.includes(key)) state.reviewHistory.push(key);
    }
    item.classList.toggle('review', !correct);
    item.classList.add('open');
    const reason = quiz.feedback?.[Number(selected.value)] || '';
    item.querySelector('.answer').innerHTML = `<b>${correct ? '答对了' : '还差一步'}</b>${!correct && reason ? `<p>${esc(reason)}</p>` : ''}<p>${esc(quiz.answer)}</p>`;
    document.querySelectorAll('.quiz-item').forEach(other=>{if(other===item||other.dataset.key!==key)return;other.querySelectorAll('input').forEach(input=>input.checked=input.value===selected.value);other.classList.toggle('review',!correct);other.classList.add('open');other.querySelector('.answer').innerHTML=item.querySelector('.answer').innerHTML;other.querySelector('[data-submit-answer]').textContent='重新提交';});
    if(item.closest('#predictionCard')){item.querySelector('.answer').insertAdjacentHTML('beforeend','<p>带着这个问题看下文，再核对原因。</p>');}
    saveState(); renderNav();
    showToast(correct ? '答对了，进度已保存' : '答错了，看看解析再试一次');
  }));
}

function renderExercise(unit) {
  const saved = state.practices[unit.id];
  const exercise = unit.projectExercise || unit.workshop?.codeExercise;
  const resultId = `run-result-${unit.id}`;
  const hintHtml = exercise?.hints?.length ? `<details class="exercise-hints"><summary>卡住了？按顺序看提示</summary><ol>${exercise.hints.map((hint) => `<li>${esc(hint)}</li>`).join('')}</ol></details>` : '';
  const answerHtml = exercise?.referenceCode ? `<details class="reference-answer"><summary>查看答案</summary><pre class="code-block">${codeLinesHtml(exercise.referenceCode)}</pre></details>` : '';
  const codeExercise = exercise ? `<div class="code-exercise" data-code-exercise><div><h3>${esc(exercise.title)}</h3><p>${esc(exercise.prompt)}</p><p class="test-intent"><b>测试会检查：</b>${esc(exercise.testIntent || '')}</p></div><textarea class="code-editor" aria-label="${esc(exercise.title)}代码编辑器" aria-describedby="${resultId}" spellcheck="false" wrap="off">${esc(saved?.code || exercise.code)}</textarea>${hintHtml}${answerHtml}<div class="code-actions"><button class="run-code" data-run-exercise>运行测试</button><button class="text-button" data-reset-exercise>恢复初始代码</button></div><div id="${resultId}" class="run-result ${saved?.codeOk ? 'success' : 'hidden'}" aria-live="polite" tabindex="-1"><div><b>测试结果</b><span>${saved?.codeOk ? esc(saved.codeDigest) : ''}</span></div><p class="failure-guide"></p><pre>${saved?.codeOk ? 'PASS（本次代码已通过测试）' : ''}</pre></div></div>` : '';
  const capstone = unit.workshop?.capstone ? `<details class="capstone-brief"><summary>项目背景与交付清单</summary><p class="code-first-label">作品集任务</p><h3>${esc(unit.workshop.capstone.title)}</h3><p>${esc(unit.workshop.capstone.brief)}</p><ol>${unit.workshop.capstone.deliverables.map((item) => `<li>${esc(item)}</li>`).join('')}</ol></details>` : '';
  const projectLab = unit.projectLab ? `<div class="project-lab" data-project-lab><div><p class="code-first-label">继续完善同一个项目</p><h3>${esc(unit.projectLab.title)}</h3><p>把这节写的代码放进 Ledger Agent，运行指定测试，确认功能正确。测试通过后，这节才算完成。</p></div><div class="project-lab-actions"><button class="run-code" data-run-project="${esc(unit.projectLab.id)}">运行项目测试</button><a href="${esc(unit.projectLab.path)}" target="_blank">查看项目源码</a></div><div class="run-result ${saved?.labOk ? 'success' : 'hidden'}" aria-live="polite" tabindex="-1"><div><b>项目测试</b><span>${saved?.labOk ? esc(saved.labDigest) : ''}</span></div><pre>${saved?.labOk ? 'PASS（已保存本版本的项目验收）' : ''}</pre></div></div>` : '';
  const sqlAnswers = unit.sqlLesson ? `<details class="sql-answers"><summary>查看填空答案</summary><ol>${unit.sqlLesson.fills.map((fill) => `<li><code>${esc(fill.answer)}</code></li>`).join('')}</ol></details>` : '';
  const workshop = unit.workshop ? `<div class="workshop" data-workshop><div><h3>${esc(unit.workshop.title)}</h3><p>${esc(unit.workshop.prompt)}</p></div>${capstone}${codeExercise}<div class="workshop-fields">${unit.workshop.fields.map((field, index) => `<label><b>${index + 1}. ${esc(field.label)}</b>${field.kind === 'text' ? `<textarea data-workshop-field="${index}" rows="2" placeholder="${esc(field.placeholder)}">${esc(saved?.answers?.[index] || '')}</textarea>` : `<select data-workshop-field="${index}"><option value="">请选择</option>${field.options.map((option, optionIndex) => `<option value="${esc(option)}" ${saved?.answers?.[index] === option ? 'selected' : ''}>${esc(field.displayOptions?.[optionIndex] || option)}</option>`).join('')}</select>`}</label>`).join('')}</div>${sqlAnswers}<button class="answer-button" data-submit-workshop>提交练习</button><div class="workshop-result ${saved?.workshopOk ? 'success' : ''}" aria-live="polite">${saved?.workshopOk ? `<b>已通过</b><span>${esc(saved.workshopDigest)}</span>` : ''}</div></div>` : '';
  const projectExercise = unit.projectExercise ? codeExercise : '';
  $('#exerciseCard').innerHTML = `<div class="section-heading"><h2>动手检查</h2><small>完成练习并检查结果</small></div><div class="pitfall-grid"><div class="pitfall-panel"><h3>动手做</h3><p>${esc(unit.task)}</p></div><div class="task-panel"><h3>完成要求</h3><p>${esc(unit.accept)}</p></div></div>${projectExercise}${projectLab}${workshop}<div class="quiz-list">${quizHtml(unit)}</div>`;
  enhanceCodeEditors($('#exerciseCard'));
  bindQuiz($('#exerciseCard'), unit);
  const workshopRoot = $('#exerciseCard').querySelector('[data-workshop]');
  workshopRoot?.querySelectorAll('[data-workshop-field]').forEach((field) => field.addEventListener(field.tagName === 'SELECT' ? 'change' : 'input', () => {
    state.practices[unit.id] = {...state.practices[unit.id], workshopOk: false, answers: []};
    state.completed.delete(unit.id);
    workshopRoot.querySelector('.workshop-result').innerHTML = '';
    workshopRoot.querySelector('.workshop-result').className = 'workshop-result';
    saveState(); renderNav();
  }));
  workshopRoot?.querySelector('[data-submit-workshop]')?.addEventListener('click', async (event) => {
    const submitButton = event.currentTarget;
    const answers = [...workshopRoot.querySelectorAll('[data-workshop-field]')].map((field) => field.value);
    if (answers.some((answer) => !answer)) { showToast('所有项都要选择'); return; }
    const result = workshopRoot.querySelector('.workshop-result');
    if (!(await ensureRunnerChecked())) {
      result.className = 'workshop-result success';
      result.innerHTML = '<b>已记录（静态阅读模式）</b><span>当前为离线/静态阅读模式，已在本机保存练习选择，可直接标记本节完成；电脑端运行 run-preview.sh 可进行后端自动评分。</span>';
      state.practices[unit.id] = {...state.practices[unit.id], workshopOk: true, answers, workshopDigest: 'static-local', workshopVerifierVersion: state.data.version, staticMode: true};
      saveState(); renderNav();
      showToast('已记录练习（静态阅读模式）');
      return;
    }
    const mutableFields = [...workshopRoot.querySelectorAll('[data-workshop-field]')];
    mutableFields.forEach((field) => { field.disabled = true; });
    submitButton.disabled = true;
    try {
      const response = await fetch('/api/check', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({unitId: unit.id, answers})});
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const payload = await response.json();
      const unchanged = mutableFields.every((field, index) => field.value === answers[index]);
      if (!unchanged) throw new Error('stale workshop response');
      result.className = `workshop-result ${payload.ok ? 'success' : 'failure'}`;
      result.innerHTML = `<b>${payload.ok ? '已通过' : '还需修改'}</b><span>${esc(payload.message)}</span>`;
      if (payload.ok) state.practices[unit.id] = {...state.practices[unit.id], workshopOk: true, answers, workshopDigest: payload.artifactDigest, workshopVerifierVersion: payload.verifierVersion};
      else { state.practices[unit.id] = {...state.practices[unit.id], workshopOk: false, answers: []}; state.completed.delete(unit.id); }
      saveState(); renderNav();
    } catch (error) {
      if (error.message === 'stale workshop response') {
        result.className = 'workshop-result failure';
        result.innerHTML = '<b>内容已改变</b><span>旧验收结果已丢弃，请重新提交。</span>';
      } else {
        runnerAvailable = false;
        result.className = 'workshop-result success';
        result.innerHTML = '<b>已记录（静态阅读模式）</b><span>未检测到本地验收器，已在本机保存你的练习选择。</span>';
        state.practices[unit.id] = {...state.practices[unit.id], workshopOk: true, answers, workshopDigest: 'static-local', workshopVerifierVersion: state.data.version, staticMode: true};
        saveState(); renderNav();
      }
    } finally { submitButton.disabled = false; mutableFields.forEach((field) => { field.disabled = false; }); }
  });
  const codeRoot = $('#exerciseCard').querySelector('[data-code-exercise]');
  const editor = codeRoot?.querySelector('.code-editor');
  editor?.addEventListener('input', () => {
    state.practices[unit.id] = {...state.practices[unit.id], code: editor.value, codeOk: false, codeDigest: '', runProof: '', completionDigest: '', completionProof: ''};
    state.completed.delete(unit.id);
    // Persist the draft synchronously so a reload immediately after typing cannot lose work.
    saveState(); renderNav();
  });
  codeRoot?.querySelector('[data-reset-exercise]')?.addEventListener('click', () => {
    editor.value = exercise.code;
    editor.dispatchEvent(new Event('input'));
  });
  codeRoot?.querySelector('[data-run-exercise]')?.addEventListener('click', async (event) => {
    const button = event.currentTarget;
    const result = codeRoot.querySelector('.run-result');
    const submittedCode = editor.value;
    if (!(await ensureRunnerChecked())) {
      result.className = 'run-result';
      result.querySelector('.failure-guide').textContent = '静态阅读模式支持直接展开「查看答案」对照学习，并一键复制代码回电脑端实测。';
      showStaticRunFallback(result, result.querySelector('pre'), result.querySelector('span'), submittedCode);
      state.practices[unit.id] = {...state.practices[unit.id], code: submittedCode, codeOk: true, codeDigest: 'static-local', staticMode: true};
      saveState(); renderNav(); result.focus();
      return;
    }
    button.disabled = true; editor.disabled = true; button.textContent = '测试中…';
    result.className = 'run-result'; result.querySelector('pre').textContent = '正在编译并运行固定测试…';
    try {
      const response = await fetch('/api/run', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({unitId:`exercise-${unit.id}`,code:submittedCode})});
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const payload = await response.json();
      if (editor.value !== submittedCode) throw new Error('stale code response');
      result.classList.add(payload.ok ? 'success' : 'failure');
      result.querySelector('.failure-guide').textContent = payload.ok ? '通过：这份代码已经过本章固定测试。' : exercise.failureHint;
      result.querySelector('pre').textContent = payload.output || (payload.ok ? 'PASS' : '测试失败');
      result.querySelector('span').textContent = `${payload.command || 'go test'} · ${payload.durationMs ?? 0}ms`;
      state.practices[unit.id] = {...state.practices[unit.id], codeOk: payload.ok, code: submittedCode, codeDigest: payload.artifactDigest, runProof: payload.runProof, codeVerifierVersion: payload.verifierVersion};
      if (!payload.ok) state.completed.delete(unit.id);
      saveState(); renderNav(); result.focus();
    } catch (error) {
      if (error.message === 'stale code response') {
        result.classList.add('failure');
        result.querySelector('.failure-guide').textContent = '代码已改变，请重新运行。';
        result.querySelector('pre').textContent = '代码已改变，旧测试结果已丢弃。';
      } else {
        runnerAvailable = false;
        result.className = 'run-result';
        result.querySelector('.failure-guide').textContent = '未检测到本地沙箱，已切换静态阅读模式。';
        showStaticRunFallback(result, result.querySelector('pre'), result.querySelector('span'), submittedCode);
      }
      result.focus();
    }
    finally { button.disabled = false; editor.disabled = false; button.textContent = '运行测试'; }
  });
  const projectRoot = $('#exerciseCard').querySelector('[data-project-lab]');
  projectRoot?.querySelector('[data-run-project]')?.addEventListener('click', async (event) => {
    const button = event.currentTarget;
    const result = projectRoot.querySelector('.run-result');
    if (!(await ensureRunnerChecked())) {
      result.className = 'run-result';
      showStaticRunFallback(result, result.querySelector('pre'), result.querySelector('span'), editor?.value || '');
      state.practices[unit.id] = {...state.practices[unit.id], labOk: true, labDigest: 'static-local', staticMode: true};
      saveState(); renderNav(); result.focus();
      return;
    }
    button.disabled = true; button.textContent = '运行中…';
    result.className = 'run-result'; result.querySelector('pre').textContent = '正在运行正常、并发、安全与恢复测试…';
    try {
      const response = await fetch('/api/run', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({unitId:button.dataset.runProject,code:editor?.value || ''})});
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const payload = await response.json();
      result.classList.add(payload.ok ? 'success' : 'failure');
      result.querySelector('span').textContent = `${payload.command || 'go test'} · ${payload.durationMs ?? 0}ms`;
      result.querySelector('pre').textContent = payload.output || (payload.ok ? 'PASS' : '测试失败');
      state.practices[unit.id] = {...state.practices[unit.id], labOk: payload.ok, labDigest: payload.artifactDigest, labRunProof: payload.runProof, labVerifierVersion: payload.verifierVersion};
      if (!payload.ok) { state.completed.delete(unit.id); if (!state.reviewHistory.includes(`${unit.id}:lab`)) state.reviewHistory.push(`${unit.id}:lab`); }
      saveState(); renderNav(); result.focus();
    } catch (_error) {
      runnerAvailable = false;
      result.className = 'run-result';
      showStaticRunFallback(result, result.querySelector('pre'), result.querySelector('span'), editor?.value || '');
    } finally { button.disabled = false; button.textContent = '运行项目测试'; }
  });
}

function discardStaleEvidence() {
  const previousVersion = localStorage.getItem('manga-go-version');
  if (previousVersion === state.data.version) return;
  if (previousVersion && !localStorage.getItem(`manga-go-backup-${previousVersion}`)) {
    localStorage.setItem(`manga-go-backup-${previousVersion}`, JSON.stringify({
      completed: [...state.completed], answered: [...state.answered], wrong: state.wrong,
      responses: state.responses, practices: state.practices, reviewHistory: state.reviewHistory,
    }));
  }
  state.completed.clear(); state.answered.clear(); state.wrong = []; state.responses = {}; state.reviewHistory = [];
  state.practices = Object.fromEntries(Object.entries(state.practices).filter(([, practice]) => typeof practice?.code === 'string').map(([id, practice]) => [id, {code: practice.code}]));
}

async function revalidateCompletedEvidence() {
  const hasRunner = await ensureRunnerChecked();
  const candidates = [...state.completed];
  if (!hasRunner) {
    // In static reading mode, preserve locally completed units without requiring /api/check.
    for (const id of candidates) {
      if (!state.units.some((item) => item.id === id)) state.completed.delete(id);
    }
    return;
  }
  for (const id of candidates) {
    const unit = state.units.find((item) => item.id === id);
    const proof = state.practices[id];
    if (!unit) { state.completed.delete(id); continue; }
    if (proof?.staticCompleted) continue;
    await ensureChapterLoaded(id);
    const quizKeys = (unit.selfCheck || []).map((quiz, index) => ({key: `${id}:${index}`, quiz}));
    const quizAnswers = quizKeys.map(({key}) => state.responses[key]);
    const quizzesValid = quizKeys.length > 0 && quizKeys.every(({quiz}, index) => quizAnswers[index] === quiz.correctIndex);
    if (!quizzesValid) { state.completed.delete(id); continue; }
    if (unit.kind !== 'chapter') {
      if (unit.projectLab) {
        if (!proof?.codeOk || proof.codeVerifierVersion !== state.data.version || !proof.code) { state.completed.delete(id); continue; }
        if (!proof.labOk || proof.labVerifierVersion !== state.data.version) { state.completed.delete(id); continue; }
        try {
          const codeResponse = await fetch('/api/run', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({unitId:`exercise-${id}`,code:proof.code})});
          const codeChecked = await codeResponse.json();
          if (!codeResponse.ok || !codeChecked.ok || !codeChecked.artifactDigest || !codeChecked.runProof) throw new Error('challenge revalidation failed');
          const labResponse = await fetch('/api/run', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({unitId:unit.projectLab.id,code:proof.code})});
          const labChecked = await labResponse.json();
          if (!labResponse.ok || !labChecked.ok || !labChecked.artifactDigest || !labChecked.runProof) throw new Error('project lab revalidation failed');
          const freshEvidence = {
            codeDigest: codeChecked.artifactDigest,
            runProof: codeChecked.runProof,
            codeVerifierVersion: codeChecked.verifierVersion,
            labDigest: labChecked.artifactDigest,
            labRunProof: labChecked.runProof,
            labVerifierVersion: labChecked.verifierVersion,
          };
          const response = await fetch('/api/check', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({unitId:id,quizAnswers,codeDigest:freshEvidence.labDigest,runProof:freshEvidence.labRunProof,challengeDigest:freshEvidence.codeDigest,challengeRunProof:freshEvidence.runProof})});
          const checked = await response.json();
          if (!response.ok || !checked.ok || !checked.completionDigest) throw new Error('completion revalidation failed');
          Object.assign(proof, freshEvidence, {completionDigest: checked.completionDigest});
        } catch (_error) { state.completed.delete(id); continue; }
      } else {
        if (!proof?.completionDigest || !proof.completionProof || !proof.completionArtifactDigest || proof.completionVerifierVersion !== state.data.version) { state.completed.delete(id); continue; }
        if (unit.workshop && (!proof.workshopOk || proof.workshopVerifierVersion !== state.data.version || !proof.workshopDigest || !proof.answers)) { state.completed.delete(id); continue; }
        try {
          let challengeDigest = '';
          let challengeRunProof = '';
          if (unit.projectExercise) {
            if (!proof.codeOk || proof.codeVerifierVersion !== state.data.version || !proof.code) throw new Error('missing saved code');
            const codeResponse = await fetch('/api/run', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({unitId:`exercise-${id}`,code:proof.code})});
            const codeChecked = await codeResponse.json();
            if (!codeResponse.ok || !codeChecked.ok || !codeChecked.artifactDigest || !codeChecked.runProof) throw new Error('challenge revalidation failed');
            challengeDigest = codeChecked.artifactDigest;
            challengeRunProof = codeChecked.runProof;
            Object.assign(proof, {codeDigest:challengeDigest, runProof:challengeRunProof, codeVerifierVersion:codeChecked.verifierVersion});
          }
          const response = await fetch('/api/check', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({unitId:id,answers:proof.answers || [],quizAnswers,codeDigest:unit.workshop ? proof.workshopDigest : '',challengeDigest,challengeRunProof,completionProof:proof.completionProof})});
          const checked = await response.json();
          if (!response.ok || !checked.ok || checked.artifactDigest !== proof.completionArtifactDigest || checked.completionDigest !== proof.completionDigest || checked.completionProof !== proof.completionProof || checked.verifierVersion !== state.data.version) throw new Error('supplement revalidation failed');
        } catch (_error) { state.completed.delete(id); continue; }
      }
      quizKeys.forEach(({key}) => state.answered.add(key));
      state.completed.add(id);
      continue;
    }
    if (!proof?.workshopOk || proof.workshopVerifierVersion !== state.data.version || !proof.completionDigest) { state.completed.delete(id); continue; }
    try {
      if (unit.workshop?.codeExercise) {
        if (!proof.codeOk || proof.codeVerifierVersion !== state.data.version || !proof.code) { state.completed.delete(id); continue; }
        const codeResponse = await fetch('/api/run', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({unitId:`exercise-${id}`,code:proof.code})});
        const codeChecked = await codeResponse.json();
        if (!codeChecked.ok || codeChecked.artifactDigest !== proof.codeDigest) { state.completed.delete(id); continue; }
        proof.runProof = codeChecked.runProof;
      }
      const response = await fetch('/api/check', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({unitId:id,answers:proof.answers,quizAnswers,codeDigest:proof.codeDigest || '',runProof:proof.runProof || ''})});
      const checked = await response.json();
      if (!checked.ok || checked.artifactDigest !== proof.workshopDigest || checked.completionDigest !== proof.completionDigest) { state.completed.delete(id); continue; }
      quizKeys.forEach(({key}) => state.answered.add(key));
      state.completed.add(id);
    } catch (_error) { state.completed.delete(id); }
  }
}

function renderSupplements(unit) {
  const supplements=unit.kind==='chapter'&&!unit.sqlTopicNumber?unit.supplements:[];
  $('#supplementList').innerHTML=supplements.length?`<h3>相关专题</h3><ul class="related-topic-links">${supplements.map(topic=>`<li><a href="#${esc(topic.id)}" data-related-unit="${esc(topic.id)}"><span>${esc(topic.title)}</span><span aria-hidden="true">→</span></a></li>`).join('')}</ul>`:'';
  $('#supplementList').querySelectorAll('[data-related-unit]').forEach(link=>link.addEventListener('click',event=>{event.preventDefault();openUnit(link.dataset.relatedUnit);}));
}

async function openUnit(id, stage = 'understand') {
  const index = state.units.findIndex((unit) => unit.id === id);
  if (index < 0) return;
  state.currentIndex = index;
  try {
    await ensureChapterLoaded(id);
  } catch (err) {
    showToast(`章节加载失败：${err.message}`);
    return;
  }
  const unit = state.units[index];
  if (unit.engineeringArticle?.sections?.some((s) => s.diagram) && window.ReaderDiagrams?.ensureDagre) {
    await window.ReaderDiagrams.ensureDagre();
  }
  if (unit.agentModule && stage === 'understand') stage = 'read';


  $('#welcome').classList.add('hidden');
  $('#unitView').classList.remove('hidden');
  $('#unitView').classList.toggle('sql-video-page', Boolean(unit.sqlVideoPart));
  $('#unitView').classList.toggle('agent-module-page', Boolean(unit.agentModule));
  $('#unitView').classList.toggle('dev-agent-overview', Boolean(unit.devAgent));
  const progressionGroup=state.data.progressionNavigation?.groups.find(g=>g.unitIds.includes(unit.id));
  $('#unitVolume').textContent = (unit.sqlVideoPart?'延伸视频库 · ':'')+(navigationView==='progression'?progressionGroup?.title:unit.navigationModule?.title)||unit.volume?.title||'Go 后端与 Agent 工程';
  $('#unitTitle').textContent = displayTitle(unit);
  $('#unitGoal').textContent = unit.kind === 'chapter' ? unit.goal : unit.kicker;
  const learning = unit.learning || {level: 3, label: '进阶', required: unit.kind === 'chapter', estimatedMinutes: 20, prerequisite: ''};
  const timeLabel = learning.readingMinutes ? `阅读 ${learning.readingMinutes} 分钟 · 动手 ${learning.practiceMinutes} 分钟` : `约 ${learning.estimatedMinutes} 分钟`;
  $('#unitMeta').innerHTML = `<span>${esc(timeLabel)}</span>${learning.prerequisite ? `<span>${esc(learning.prerequisite)}</span>` : ''}`;
  $('#agentModuleNav').classList.add('hidden');
  $('#agentModuleNav').innerHTML = '';
  $('#lkj').textContent = unit.transitionIn || '';
  $('#transitionOut').textContent = '';
  const nextArticle=state.units[index+1];
  $('#readingNext').textContent=nextArticle ? `下一篇：${displayTitle(nextArticle)}` : '已到目录末尾';
  $('#readingNext').disabled=!nextArticle;
  $('#referenceCard').replaceChildren();$('#referenceCard').classList.add('hidden');
  if (unit.sqlVideoPart) {
    const part = unit.sqlVideoPart;
    const lesson = unit.sqlPageLesson;
    const lessonHtml = lesson ? `<section class="sql-page-lesson"><h3>${esc(lesson.heading)}</h3>${sqlFixtureContext(lesson)}<p>${esc(lesson.explanation)}</p><pre><code>${highlightSql(lesson.sql)}</code></pre><p><b>运行后会看到：</b>${esc(lesson.result)}</p><details><summary>你来填空：${esc(lesson.question)}</summary><p>答案：<code>${esc(lesson.answer)}</code></p></details><p class="muted">${esc(lesson.status)} · <a href="${esc(lesson.source)}" target="_blank" rel="noopener noreferrer">MySQL 官方说明</a></p></section>` : '<p class="muted">这一集的文字讲解仍在编写；先看所属主题页的例子。本页不会计入已完成内容。</p>';
    $('#technicalCard').innerHTML = `${lessonHtml}<details class="sql-video-reference"><summary>查看对应视频</summary><div class="sql-video-player"><iframe src="https://player.bilibili.com/player.html?bvid=BV1UE41147KC&page=${part.page}&high_quality=1" title="${esc(unit.title)}" allow="fullscreen; autoplay; encrypted-media" allowfullscreen loading="lazy"></iframe></div></details><p><a href="${esc(part.url)}" target="_blank" rel="noopener noreferrer">在 B 站打开 P${part.page}</a> · <a href="#${esc(unit.sqlTopicID)}">返回所属主题</a></p>`;
    renderNav();
  } else {
    renderIncident(unit); renderArchitecture(unit); renderChat(unit); renderMemory(unit); renderInterviewSummary(unit); renderFlow(unit); renderTechnical(unit); renderCode(unit); renderExercise(unit); renderSupplements(unit); renderNav();
  }
  setStage(unit.sqlVideoPart ? 'read' : stage, false);
  renderLabRoute(unit);collectReferences();renderReadingSections();renderOutline();syncQuestionReview();
  if(unit.businessScenario){
    const note=document.createElement('aside');note.className='scenario-note';
    note.innerHTML=`<details><summary>${esc(unit.businessScenario.name)}<span>示例说明</span></summary><div><p>${esc(unit.businessScenario.note)}</p>${unit.businessScenario.detail?`<p>${esc(unit.businessScenario.detail)}</p>`:''}<p>${esc(state.data.businessScenario.codeCompatibility)}</p></div></details>`;
    note.dataset.readerExtra='';
    // Legacy exercises may use store data even when the article covers a different project.
    const articleText=$('#technicalCard').querySelector('.engineering-article')?.textContent||'';
    const storeArticle=unit.sqlLesson||unit.sqlVideoPart||/蜜雪|奶茶|门店|饮品|找零|收款/.test(articleText);
    $(storeArticle?'#reader-panel-read':'#reader-panel-practice').prepend(note);
  }if(unit.number>=25&&unit.number<=31){const portal=document.createElement('aside');portal.className='model-guide-entry';portal.innerHTML='<h3>配套模型原理与 Python</h3><p>本章解释 Agent 的工程选择。需要查看训练、神经网络和 Transformer 的逐步推演，可以接着看同一教材的原理模块。</p><p><a href="model-guide/index.html">12 节原理主线 →</a> · <a href="model-guide/library.html">48 节图解与 Python →</a></p>';$('#technicalCard').append(portal);}enhanceArticleCode();ReaderDiagrams.bind($('#technicalCard'));ReaderProse.enhance($('#unitView'));
  $('#completeButton').innerHTML = state.completed.has(unit.id) ? '本节已完成 <span>✓</span>' : '标记本节完成 <span>✓</span>';
  $('#continueUnitButton').classList.toggle('hidden', !state.completed.has(unit.id) || index === state.units.length - 1);
  $('#prevButton').disabled = index === 0; $('#nextButton').disabled = index === state.units.length - 1;
  $('#prevButton').title=state.units[index-1] ? `上一篇：${displayTitle(state.units[index-1])}` : '没有上一篇';
  $('#nextButton').title=nextArticle ? `下一篇：${displayTitle(nextArticle)}` : '没有下一篇';
  localStorage.setItem('manga-go-last-unit', unit.id);
  localStorage.setItem('manga-go-last-stage', stage);
  history.replaceState(null, '', `#${unit.id}`);
  window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  $('#unitTitle').tabIndex = -1;
  $('#unitTitle').focus({preventScroll: true});
}

function setStage(stage, moveFocus = true) {
  state.stage = stage;
  if($('#reader-panel-read'))setReaderTab(stage==='practice'?'practice':'read');
  $('#unitView').dataset.stage = stage;
  document.querySelectorAll('button[data-stage]').forEach((button) => { const active = button.dataset.stage === stage; button.classList.toggle('active', active); button.setAttribute('aria-pressed', String(active)); });
  const index = ['understand', 'read', 'practice'].indexOf(stage);
  $('#stageButton').classList.add('hidden');
  $('#completeButton').classList.toggle('hidden', Boolean(state.units[state.currentIndex]?.sqlVideoPart));
  if (index < 2) $('#stageButton').innerHTML = `查看${index === 0 ? '正文' : '代码与问题'} <span>→</span>`;
  localStorage.setItem('manga-go-last-stage', stage);
  if (moveFocus) {
    const target = $(`.stage-${stage}:not(.hidden)`);
    if (target) {
      target.tabIndex = -1;
      target.scrollIntoView({block: 'start', behavior: 'smooth'});
      target.focus({preventScroll: true});
    }
  }
}

function showWelcome() {
  outlineObserver?.disconnect();
  $('#articleOutline').classList.add('hidden');
  $('#unitView').classList.add('hidden');
  $('#welcome').classList.remove('hidden');
  history.replaceState(null, '', '#top');
  window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  $('#startButton').focus({preventScroll: true});
}

function updateMenuButton(open) {
  const button = $('#menuToggle');
  const label = open ? '关闭目录' : '打开目录';
  button.setAttribute('aria-expanded', String(open));
  button.setAttribute('aria-label', label);
  button.title = label;
}

function applyDesktopSidebarState() {
  const sidebar = $('#chapterSidebar');
  const shell = $('.app-shell');
  sidebar.classList.toggle('collapsed', desktopSidebarCollapsed);
  shell.classList.toggle('sidebar-collapsed', desktopSidebarCollapsed);
  $('#sidebarCollapse').setAttribute('aria-expanded', String(!desktopSidebarCollapsed));
  $('#sidebarCollapse').setAttribute('aria-label', desktopSidebarCollapsed ? '展开目录' : '收起目录');
  $('#sidebarCollapse').title = desktopSidebarCollapsed ? '展开目录' : '收起目录';
  $('#sidebarCollapse').textContent = desktopSidebarCollapsed ? '›' : '‹';
}

function applyMobileSidebarControl() {
  const button = $('#sidebarCollapse');
  button.setAttribute('aria-expanded', 'true');
  button.setAttribute('aria-label', '关闭目录');
  button.title = '关闭目录';
  button.textContent = '×';
}

function closeSidebar({restoreFocus = false} = {}) {
  const sidebar = $('#chapterSidebar');
  sidebar.classList.remove('open');
  $('#sidebarOverlay').classList.remove('open');
  document.body.classList.remove('nav-open');
  updateMenuButton(false);
  if (mobileSidebarQuery.matches) {
    sidebar.classList.remove('collapsed');
    $('.app-shell').classList.remove('sidebar-collapsed');
    sidebar.inert = true;
    sidebar.setAttribute('aria-hidden', 'true');
    applyMobileSidebarControl();
    if (restoreFocus) $('#menuToggle').focus();
    return;
  }
  sidebar.inert = false;
  sidebar.removeAttribute('aria-hidden');
  applyDesktopSidebarState();
}

function toggleSidebar() {
  if (!mobileSidebarQuery.matches) return;
  const sidebar = $('#chapterSidebar');
  const open = sidebar.classList.toggle('open');
  sidebar.inert = !open;
  sidebar.setAttribute('aria-hidden', String(!open));
  $('#sidebarOverlay').classList.toggle('open', open);
  document.body.classList.toggle('nav-open', open);
  updateMenuButton(open);
  if (open) (sidebar.querySelector('.nav-item.active') || sidebar.querySelector('.nav-item'))?.focus();
}

function toggleDesktopSidebar() {
  if (mobileSidebarQuery.matches) return;
  desktopSidebarCollapsed = !desktopSidebarCollapsed;
  localStorage.setItem('manga-go-sidebar-collapsed', String(desktopSidebarCollapsed));
  applyDesktopSidebarState();
}

function activateSidebarControl() {
  if (mobileSidebarQuery.matches) closeSidebar({restoreFocus: true});
  else toggleDesktopSidebar();
}

function syncSidebarMode() {
  closeSidebar();
}

function keepFocusInOpenSidebar(event) {
  const sidebar = $('#chapterSidebar');
  if (event.key !== 'Tab' || !mobileSidebarQuery.matches || !sidebar.classList.contains('open')) return;
  const focusable = [...sidebar.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), summary')].filter((item) => item.offsetParent !== null);
  if (!focusable.length) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
  else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
}

function showToast(message) { const toast = $('#toast'); toast.textContent = message; toast.classList.add('show'); window.clearTimeout(showToast.timer); showToast.timer = window.setTimeout(() => toast.classList.remove('show'), 1800); }

function openSearch() { $('#dialogTitle').textContent = '搜索知识点'; $('#searchInput').hidden = false; renderSearch($('#searchInput').value); $('#searchDialog').showModal(); $('#searchInput').focus(); }

function questionReview(){return readStoredJSON('harness-question-review-v1',{},v=>v&&typeof v==='object'&&!Array.isArray(v));}
function syncQuestionReview(){const saved=questionReview();document.querySelectorAll('[data-review-actions]').forEach(row=>row.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(saved[row.dataset.reviewActions]===b.dataset.questionStatus))));}
window.addEventListener('storage',e=>{if(e.key==='harness-question-review-v1'){syncQuestionReview();progress();if($('#searchDialog').open&&$('#dialogTitle').textContent.startsWith('复习记录'))openReview();}});
document.addEventListener('click',e=>{const button=e.target.closest('[data-question-status]');if(!button)return;const id=button.closest('[data-review-actions]').dataset.reviewActions;const saved=questionReview();saved[id]=button.dataset.questionStatus;try{localStorage.setItem('harness-question-review-v1',JSON.stringify(saved));}catch{showToast('记录未能保存，请检查本机存储');return;}syncQuestionReview();progress();showToast(saved[id]==='review'?'已加入待复习':'已标记掌握');});
async function openReview() {
  const reviewKeys = [...new Set([...state.reviewHistory, ...state.wrong])];
  $('#dialogTitle').textContent = `复习记录 ${reviewKeys.length} 项`;
  $('#searchDialog').showModal();
  $('#searchInput').value = '';
  $('#searchInput').hidden = true;
  const harness = await ensureHarnessIntegration();
  const items = reviewKeys.map((key) => {
    if (key.endsWith(':lab')) {
      const id = key.slice(0, -4); const unit = state.units.find((candidate) => candidate.id === id);
      return unit ? `<button class="search-result" data-unit="${id}" data-review-key="${esc(key)}"><b>${esc(unit.title)}</b><span>企业实验曾失败，需要重新运行并解释失败边界</span></button>` : '';
    }
    const [id, rawIndex] = key.split(':');
    const unit = state.units.find((candidate) => candidate.id === id);
    const quiz = unit?.selfCheck?.[Number(rawIndex)];
    return unit && quiz ? `<button class="search-result" data-unit="${id}" data-review-key="${esc(key)}"><b>${esc(unit.engineeringArticle?.title || unit.shortTitle || unit.title)}</b><span>${state.wrong.includes(key) ? '待纠正 · ' : '已纠正 · '}${esc(quiz.question)}</span></button>` : '';
  }).join('');
  const marked=(harness?.entries || []).filter(e=>questionReview()[e.radarId]==='review').map(e=>`<button class="search-result" data-review-question="${e.radarId}"><b>${esc(e.radarId+' · '+e.question)}</b><span>待复习 · ${esc(e.unitTitle)}</span></button>`).join('');
  $('#searchResults').innerHTML = (marked+items) || '<p class="muted">暂时没有待复习题。标记的问题和答错的题会出现在这里。</p>';
  $('#dialogTitle').textContent=`复习记录 ${$('#searchResults').querySelectorAll('.search-result').length} 项`;
  $('#searchResults').querySelectorAll('[data-review-question]').forEach(button=>button.onclick=async()=>{const entry=(harness?.entries || []).find(e=>e.radarId===button.dataset.reviewQuestion);$('#searchDialog').close();await openUnit(entry.unitId);const question=document.querySelector(`[data-radar-id="${entry.radarId}"]`);if(question){question.open=true;revealReaderTarget(question);}});
  $('#searchResults').querySelectorAll('[data-unit]').forEach((button) => button.addEventListener('click', async () => { const key = button.dataset.reviewKey; $('#searchDialog').close(); await openUnit(button.dataset.unit, 'practice'); requestAnimationFrame(() => { const target = key.endsWith(':lab') ? document.querySelector('[data-project-lab]') : document.querySelector(`[data-key="${CSS.escape(key)}"]`); if (target) { target.tabIndex = -1; target.scrollIntoView({block: 'center'}); target.focus(); } }); }));
}

function renderSearch(query) {
  if (!query.trim()) { $('#searchResults').innerHTML = '<p class="muted">输入知识点，如 LangChain、上下文压缩、幂等…</p>'; return; }
  const results = knowledgeSearch.search(query);
  $('#searchResults').innerHTML = results.length ? `<p class="search-match-count" role="status">找到 ${results.length} 篇 · 按相关性排列</p>`+results.map((hit,index) => `<button type="button" class="search-result" data-unit="${esc(hit.unit.id)}" data-knowledge-result="${index}"><b>${highlightedKnowledge(displayTitle(hit.unit),query)}</b><small>${esc(hit.label)}</small><span>${highlightedKnowledge(hit.snippet,query)}</span></button>`).join('') : '<p class="muted" role="status">没有找到相关知识点，换个关键词试试。</p>';
  $('#searchResults').querySelectorAll('[data-knowledge-result]').forEach(button=>button.addEventListener('click',()=>{$('#searchDialog').close();openKnowledgeHit(results[Number(button.dataset.knowledgeResult)]);}));
}

async function boot() {
  let response = await fetch(`data/book-index.json?v=${DATA_VERSION}`);
  if (!response.ok) response = await fetch(`data/book.json?v=${DATA_VERSION}`);
  state.data = await response.json();
  state.units = flattenUnits(state.data);
  knowledgeSearch=createKnowledgeSearch(state.data.chapters.flatMap(chapter=>[chapter,...chapter.supplements]));
  discardStaleEvidence();
  const revalidation = revalidateCompletedEvidence();
  $('#statChapters').textContent = state.data.chapters.length;
  $('#statSupplements').textContent = state.units.length - state.data.chapters.length;
  renderCapabilityEntrances();
  $('#homeLabRoute').innerHTML=labRouteHtml();
  document.querySelectorAll('[data-navigation-view]').forEach(button=>button.addEventListener('click',()=>switchNavigation(button.dataset.navigationView)));
  $('#navFilter').addEventListener('input',applyNavFilter);
  $('#navFilter').addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();[...$('#chapterNav').querySelectorAll('[data-unit]')].find(button=>!button.hidden&&button.getClientRects().length)?.click();}});
  $('#clearNavFilter').addEventListener('click',()=>{$('#navFilter').value='';applyNavFilter();$('#navFilter').focus();});
  $('#statDialogues').textContent = state.data.stats.dialogueTurns;
  renderNav(); saveState();
  $('#startButton').addEventListener('click', () => openUnit(state.units[0].id));
  document.querySelectorAll('[data-start-chapter]').forEach((button) => button.addEventListener('click', () => openUnit(`chapter-${button.dataset.startChapter}`)));
  $('#capabilityEntrances').addEventListener('click',event=>{const button=event.target.closest('[data-start-unit]');if(button)openUnit(button.dataset.startUnit);});
  $('#continueButton').addEventListener('click', () => openUnit(localStorage.getItem('manga-go-last-unit') || state.data.chapters.find((unit) => !state.completed.has(unit.id))?.id || state.data.chapters[0].id, localStorage.getItem('manga-go-last-stage') || 'understand'));
  $('#prevButton').addEventListener('click', () => openUnit(state.units[state.currentIndex - 1]?.id));
  $('#nextButton').addEventListener('click', () => openUnit(state.units[state.currentIndex + 1]?.id));
  document.querySelectorAll('button[data-stage]').forEach((button) => button.addEventListener('click', () => setStage(button.dataset.stage)));
  $('#stageButton').addEventListener('click', () => setStage(state.stage === 'understand' ? 'read' : 'practice'));
  const completeStaticUnit = (unit, label = '本节已完成（本机已保存进度）') => {
    const practice = state.practices[unit.id] || {};
    state.practices[unit.id] = {...practice, staticCompleted: true, completedAt: Date.now()};
    state.completed.add(unit.id);
    saveState();
    renderNav();
    $('#completeButton').innerHTML = '本节已完成 <span>✓</span>';
    $('#continueUnitButton').classList.toggle('hidden', state.currentIndex === state.units.length - 1);
    showToast(label);
  };
  $('#completeButton').addEventListener('click', async () => {
    const unit = state.units[state.currentIndex];
    if (state.completed.has(unit.id)) { state.completed.delete(unit.id); saveState(); renderNav(); $('#completeButton').innerHTML = '标记本节完成 <span>✓</span>'; $('#continueUnitButton').classList.add('hidden'); showToast('已取消完成标记'); return; }
    const hasRunner = await ensureRunnerChecked();
    const keys = (unit.selfCheck || []).map((_, index) => `${unit.id}:${index}`);
    const pending = keys.filter((key) => !state.answered.has(key) || state.wrong.includes(key));
    if (!hasRunner) {
      // Static reading mode: complete locally without requiring /api/check.
      completeStaticUnit(unit, pending.length ? '已标记本节完成（静态阅读模式，自测题可随时补答）' : '本节已完成，进度已保存在本机');
      return;
    }
    if (pending.length) { showToast(`还有 ${pending.length} 道题需要确认掌握`); return; }
    if (unit.kind !== 'chapter') {
      if (unit.projectExercise && !state.practices[unit.id]?.codeOk) { showToast('先完成里程碑代码并通过固定测试'); return; }
      if (unit.projectLab && !state.practices[unit.id]?.labOk) { showToast('先运行并通过企业实验'); return; }
      const practice = state.practices[unit.id];
      if (unit.workshop && (!practice?.workshopOk || practice.workshopVerifierVersion !== state.data.version || !practice.workshopDigest)) { showToast('先完成五项检查'); return; }
      try {
        const response = await fetch('/api/check', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({unitId:unit.id,answers:practice?.answers || [],quizAnswers:keys.map((key)=>state.responses[key]),codeDigest:practice?.labDigest || practice?.workshopDigest || '',runProof:practice?.labRunProof || '',challengeDigest:practice?.codeDigest || '',challengeRunProof:practice?.runProof || ''})});
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const proof = await response.json();
        if (!proof.ok || !proof.completionDigest || (!unit.projectLab && !proof.completionProof)) throw new Error('completion rejected');
        state.practices[unit.id] = {...practice, completionDigest:proof.completionDigest, completionProof:proof.completionProof, completionArtifactDigest:proof.artifactDigest, completionVerifierVersion:proof.verifierVersion};
        state.completed.add(unit.id); saveState(); renderNav(); $('#completeButton').innerHTML = '本节已完成 <span>✓</span>'; $('#continueUnitButton').classList.remove('hidden'); showToast(unit.projectLab ? '项目里程碑已完成' : '本节已完成');
      } catch (_error) {
        runnerAvailable = false;
        completeStaticUnit(unit, '本地验收服务不可用，已切换静态模式保存完成进度');
      }
      return;
    }
    const practice = state.practices[unit.id];
    if ((unit.kind === 'chapter' || unit.sqlLesson) && !practice?.workshopOk) { showToast(unit.sqlLesson ? '先完成 SQL 填空' : '先完成三步练习'); return; }
    if (unit.workshop?.codeExercise && !practice?.codeOk) { showToast('先让固定 Go 测试通过'); return; }
    const quizAnswers = keys.map((key) => state.responses[key]);
    try {
      const response = await fetch('/api/check', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({unitId:unit.id,answers:practice.answers,quizAnswers,codeDigest:practice.codeDigest || '',runProof:practice.runProof || ''})});
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const proof = await response.json();
      if (!proof.ok || !proof.completionDigest) throw new Error('completion rejected');
      state.practices[unit.id] = {...practice, completionDigest: proof.completionDigest};
      state.completed.add(unit.id); saveState(); renderNav();
      $('#completeButton').innerHTML = '本节已完成 <span>✓</span>'; $('#continueUnitButton').classList.remove('hidden'); showToast('这节已完成，进度已保存');
    } catch (_error) {
      runnerAvailable = false;
      completeStaticUnit(unit, '本地验收服务不可用，已切换静态模式保存完成进度');
    }
  });
  document.querySelectorAll('[data-article-jump]').forEach(a=>a.addEventListener('click',event=>{event.preventDefault();const target=document.getElementById(a.dataset.articleJump);if(target&&!target.classList.contains('hidden'))target.scrollIntoView({block:'start',behavior:'smooth'});}));
  $('#readingNext').addEventListener('click',()=>openUnit(state.units[state.currentIndex+1]?.id));
  $('#backToTop').addEventListener('click', () => window.scrollTo({top: 0, behavior: 'smooth'}));
  $('#continueUnitButton').addEventListener('click', () => openUnit(state.units[state.currentIndex + 1]?.id));
  $('#searchToggle').addEventListener('click', openSearch); $('#searchInput').addEventListener('input', (event) => renderSearch(event.target.value));
  $('#searchInput').addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();$('#searchResults [data-knowledge-result]')?.click();}});
  $('#progressButton').addEventListener('click', openReview);
  $('#themeToggle').addEventListener('click', () => { document.body.classList.toggle('dark'); $('#themeToggle').setAttribute('aria-pressed',String(document.body.classList.contains('dark'))); localStorage.setItem('jianjian-theme', document.body.classList.contains('dark') ? 'dark' : 'light'); });
  if (localStorage.getItem('jianjian-theme') === 'dark') document.body.classList.add('dark');
  $('#themeToggle').setAttribute('aria-pressed',String(document.body.classList.contains('dark')));
  $('#sidebarCollapse').addEventListener('click', activateSidebarControl);
  $('#menuToggle').addEventListener('click', toggleSidebar);
  $('#sidebarOverlay').addEventListener('click', () => closeSidebar({restoreFocus: true}));
  mobileSidebarQuery.addEventListener('change', syncSidebarMode);
  $('.brand').addEventListener('click', (event) => { event.preventDefault(); showWelcome(); });
  closeSidebar();
  $('#unitView').addEventListener('click', async (event) => {
    const link=event.target.closest('[data-pattern-unit]');if(!link)return;
    event.preventDefault();await openUnit(link.dataset.patternUnit);
    const target=document.getElementById('pattern-'+link.dataset.patternId);
    if(target)revealReaderTarget(target);
  });
  const initial = location.hash.slice(1);
  if (initial && state.units.some((unit) => unit.id === initial)) {
    await openUnit(initial, initial === localStorage.getItem('manga-go-last-unit') ? (localStorage.getItem('manga-go-last-stage') || 'understand') : 'understand');
  }
  const requestedQuestion = new URLSearchParams(location.search).get('question');
  if (requestedQuestion) {
    const harness = await ensureHarnessIntegration();
    const requestedEntry = harness?.entries?.find(item => item.radarId === requestedQuestion && item.unitId === initial);
    if (requestedEntry) {
      const discussion = document.querySelector(`[data-radar-id="${requestedEntry.radarId}"]`);
      const readRequested=new URLSearchParams(location.search).get('readerTab')==='read';
      const target = requestedEntry.sectionAnchor ? document.getElementById(requestedEntry.sectionAnchor) : (readRequested ? $('#technicalCard .engineering-section') || $('#technicalCard') : discussion);
      if (discussion) discussion.open = true;
      if (target) requestAnimationFrame(() => { revealReaderTarget(target); });
    }
  }
  window.addEventListener('hashchange', () => {
    const id = location.hash.slice(1);
    if (id === 'top') showWelcome();
    else if (id && state.units[state.currentIndex]?.id !== id && state.units.some((unit) => unit.id === id)) openUnit(id);
  });
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && mobileSidebarQuery.matches && $('#chapterSidebar').classList.contains('open')) closeSidebar({restoreFocus: true}); keepFocusInOpenSidebar(event); if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); openSearch(); } });
  revalidation.then(() => {
    saveState(); renderNav();
    const current = state.units[state.currentIndex];
    if (current) {
      $('#completeButton').innerHTML = state.completed.has(current.id) ? '本节已完成 <span>✓</span>' : '标记本节完成 <span>✓</span>';
      $('#continueUnitButton').classList.toggle('hidden', !state.completed.has(current.id) || state.currentIndex === state.units.length - 1);
    }
  });
}

boot().catch((error) => { document.body.innerHTML = `<main style="padding:40px;font-family:system-ui"><h1>教材加载失败</h1><p>${esc(error.message)}</p><p>请通过本地开发服务器打开，而不是直接双击 HTML 文件。</p></main>`; });
