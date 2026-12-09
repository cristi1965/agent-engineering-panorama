/* Book-owned SVG rendering; Dagre 1.1.5 only computes graph coordinates. */
(()=>{
 let serial=0;
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const timers=new Map();
 const visibility=new Map();
 const diagrams=new Map();let sequenceQueue=Promise.resolve();
 const scriptPromises=new Map();
 function loadScriptOnce(src){
  if(scriptPromises.has(src))return scriptPromises.get(src);
  const promise=new Promise((resolve,reject)=>{
   const tag=document.createElement('script');tag.src=src;tag.async=true;
   tag.onload=()=>resolve();tag.onerror=()=>reject(new Error('Failed to load '+src));
   document.head.appendChild(tag);
  });
  scriptPromises.set(src,promise);
  return promise;
 }
 let mermaidInitialized=false;
 async function ensureMermaid(){
  if(!window.mermaid)await loadScriptOnce('vendor/mermaid/mermaid-10.9.3.min.js');
  if(!mermaidInitialized){
   window.mermaid.initialize({startOnLoad:false,securityLevel:'strict',theme:'base',sequence:{useMaxWidth:false,mirrorActors:false,actorMargin:32,messageMargin:24,width:128,height:46,diagramMarginX:14,diagramMarginY:14},themeVariables:{fontFamily:'system-ui, sans-serif',fontSize:'14px',actorFontSize:'14px',messageFontSize:'13px',noteFontSize:'13px',primaryColor:'#edf6f3',primaryTextColor:'#1c2423',primaryBorderColor:'#5a6765',lineColor:'#0f766e'}});
   mermaidInitialized=true;
  }
  return window.mermaid;
 }
 async function ensureDagre(){
  if(!window.dagre)await loadScriptOnce('vendor/dagre/dagre-1.1.5.min.js');
  return window.dagre;
 }
 const kindNames={flow:'运行流程',state:'状态变化',data:'数据流向',relationship:'结构关系'};
 function svg(diagram,key){
  const g=new dagre.graphlib.Graph({multigraph:true}).setGraph({rankdir:'LR',nodesep:28,ranksep:52,edgesep:18,marginx:24,marginy:24}).setDefaultEdgeLabel(()=>({}));
  diagram.nodes.forEach((n,i)=>{const decision=n.shape==='decision'||(diagram.edges.filter(e=>e.from===n.id).length>1&&/判断|检查|是否|决定|选择|分类|校验|有效/.test(n.label));g.setNode(n.id,{width:decision?228:196,height:decision?84:62,decision,index:i});});
  diagram.edges.forEach((e,i)=>g.setEdge(e.from,e.to,{label:e.label,width:Math.max(34,[...e.label].length*12),height:20,labelpos:'c'},String(i)));
  dagre.layout(g);
  // Dagre clips endpoints to rectangles; clip decision edges to the actual diamond.
  const clipDiamond=(id,towards)=>{const n=g.node(id),dx=towards.x-n.x,dy=towards.y-n.y;const t=1/(Math.abs(dx)/(n.width/2)+Math.abs(dy)/(n.height/2));return {x:n.x+dx*t,y:n.y+dy*t};};
  const size=g.graph(),marker='arrow-'+key;
  const lines=diagram.edges.map((e,i)=>{const data=g.edge({v:e.from,w:e.to,name:String(i)}),p=data.points.map(v=>({...v}));if(g.node(e.from).decision)p[0]=clipDiamond(e.from,p[1]);if(g.node(e.to).decision)p[p.length-1]=clipDiamond(e.to,p[p.length-2]);const d=p.map((point,j)=>(j?'L':'M')+point.x.toFixed(1)+','+point.y.toFixed(1)).join(' ');return `<g class="diagram-edge" data-edge-index="${i}" data-edge-from="${esc(e.from)}" data-edge-to="${esc(e.to)}"><path d="${d}" marker-end="url(#${marker})"/><text x="${data.x}" y="${data.y}" dy="4" text-anchor="middle">${esc(e.label)}</text></g>`;}).join('');
  const nodes=diagram.nodes.map(n=>{const p=g.node(n.id),x=p.x-p.width/2,y=p.y-p.height/2;const shape=p.decision?`<polygon points="${p.x},${y} ${x+p.width},${p.y} ${p.x},${y+p.height} ${x},${p.y}"/>`:`<rect x="${x}" y="${y}" width="${p.width}" height="${p.height}" rx="8"/>`;return `<g role="button" tabindex="0" aria-label="${esc(n.label)}：${esc(n.detail)}" aria-pressed="false" class="diagram-node${p.decision?' diagram-decision':''}" data-diagram-node="${esc(n.id)}">${shape}<text x="${p.x}" y="${p.y-3}" text-anchor="middle">${esc(n.label)}</text><text class="diagram-node-index" x="${p.x}" y="${p.y+17}" text-anchor="middle">${String(p.index+1).padStart(2,'0')} · ${p.decision?'条件判断':'点选查看说明'}</text></g>`;}).join('');
  return `<svg class="mechanism-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size.width} ${size.height}" width="${size.width}" height="${size.height}" style="width:${size.width}px;max-width:none" data-layout="LR" aria-labelledby="${key}-svg-title" role="group"><title id="${key}-svg-title">${esc(diagram.title)}</title><defs><marker id="${marker}" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto" markerUnits="strokeWidth"><path d="M0,0 L8,4 L0,8 z"/></marker></defs>${lines}${nodes}</svg>`;
 }
 function render(diagram){
  const key='mechanism-'+(++serial);diagrams.set(key,diagram);
  const participantCount=diagram.sequence?.source.match(/^\s*participant /gm)?.length;
  const messageCount=diagram.sequence?.source.split('\n').filter(line=>/[-]{1,2}>>/.test(line)).length;
  return `<figure class="mechanism-diagram" data-diagram="${key}" data-kind="${esc(diagram.kind)}">
   <figcaption><div class="diagram-heading"><span class="diagram-type">${diagram.sequence?'交互时序':esc(kindNames[diagram.kind]||'机制图')}</span><strong>${esc(diagram.title)}</strong><span class="diagram-meta">${diagram.sequence?participantCount+' 位参与者 · '+messageCount+' 条消息':diagram.nodes.length+' 个节点 · '+diagram.edges.length+' 条路径'}</span></div><button type="button" data-diagram-expand aria-label="放大${esc(diagram.title)}">展开 ↗</button></figcaption>
   <div class="diagram-controls">${diagram.sequence?'<div class="diagram-view-switch" role="group" aria-label="图解视图"><button type="button" data-diagram-view="sequence" aria-pressed="true">时序图</button><button type="button" data-diagram-view="flow" aria-pressed="false">横向流程</button></div>':'<span class="diagram-direction">从左向右阅读 →</span>'}<div class="diagram-scale-switch" role="group" aria-label="显示比例"><button type="button" data-diagram-fit>整图</button><span aria-hidden="true">/</span><button type="button" data-diagram-native>原字号</button></div></div>
   <div class="diagram-playback" role="group" aria-label="图解演示"><button type="button" data-diagram-prev>上一节点</button><button type="button" data-diagram-play aria-pressed="false">播放流向</button><button type="button" data-diagram-next>下一节点</button><output data-diagram-progress aria-live="polite"></output><button type="button" data-diagram-restart>重来</button><label class="diagram-speed">速度 <select data-diagram-speed aria-label="演示速度"><option value="1">正常</option><option value="0.6">慢速</option><option value="1.6">快速</option></select></label><small>机制示意 · 遇到分支，请选择一条路线</small></div>
   <p class="diagram-reading-note">${esc(diagram.kind==='relationship'?'连线表示结构关系，不代表执行顺序。':diagram.kind==='data'?'箭头表示数据流向。':'主流程从左向右；返回箭头表示重试或回退。')}点选节点查看说明。</p>
   <div class="diagram-canvas" tabindex="0" role="region" aria-label="${esc(diagram.title)}，可横向滚动">${svg(diagram,key)}</div>
   <p class="diagram-detail" data-diagram-detail aria-live="polite"><b>${esc(diagram.nodes[0].label)}</b><span>${esc(diagram.nodes[0].detail)}</span></p>
   <div class="diagram-routes" data-diagram-routes aria-label="选择演示路线"></div>
   <p class="diagram-caption">${esc(diagram.caption)}</p>
   <details class="diagram-text"><summary>文字路径与图源</summary><ol>${diagram.edges.map(e=>`<li>${esc(diagram.nodes.find(n=>n.id===e.from).label)} <span>— ${esc(e.label)} →</span> ${esc(diagram.nodes.find(n=>n.id===e.to).label)}</li>`).join('')}</ol>${diagram.sequence?`<p>时序图按消息的上下顺序阅读，参与者横向排列。</p><pre class="diagram-source"><code>${esc(diagram.sequence.source)}</code></pre>`:''}</details>
  </figure>`;
 }
 function updateHeading(figure,graph,sequence){
  figure.querySelector('.diagram-type').textContent=sequence?'交互时序':(kindNames[graph.kind]||'机制图');
  figure.querySelector('.diagram-meta').textContent=sequence?(graph.sequence.source.match(/^\s*participant /gm)||[]).length+' 位参与者 · '+graph.sequence.source.split('\n').filter(line=>/[-]{1,2}>>/.test(line)).length+' 条消息':graph.nodes.length+' 个节点 · '+graph.edges.length+' 条路径';
 }
 function showSequence(figure,graph){
  stop(figure);
  figure.dataset.view='sequence';figure.dataset.sequenceReady='pending';updateHeading(figure,graph,true);
  figure.querySelector('[data-diagram-detail]').textContent=graph.sequence.caption;window.ReaderProse?.enhance(figure.querySelector('[data-diagram-detail]'));
  figure.querySelector('.diagram-reading-note').textContent='从上到下读消息先后 · 分支与循环按框内条件执行';
  sequenceQueue=sequenceQueue.catch(()=>{}).then(async()=>{
   if(!figure.isConnected||figure.dataset.view!=='sequence')return;
   const canvas=figure.querySelector('.diagram-canvas');
   try{
    if(!window.mermaid){canvas.innerHTML='<p class="muted" style="padding:18px;text-align:center">正在按需加载时序图引擎…</p>';}
    const m=await ensureMermaid();
    if(!figure.isConnected||figure.dataset.view!=='sequence')return;
    const {svg:markup}=await m.render('sequence-'+(++serial),graph.sequence.source);
    if(!figure.isConnected||figure.dataset.view!=='sequence')return;
    canvas.innerHTML=markup;
    const node=canvas.querySelector('svg');node.classList.add('sequence-svg');node.style.maxWidth='none';node.style.width=node.viewBox.baseVal.width+'px';node.setAttribute('role','img');node.setAttribute('aria-label',graph.title+'时序图');
    figure.dataset.sequenceReady='true';
    const available=canvas.clientWidth-40,native=node.viewBox.baseVal.width;
    if(figure.dataset.scale==='fit'||(figure.dataset.scale!=='native'&&available/native>=.8))node.style.maxWidth='100%';
    figure.dispatchEvent(new Event('diagram-ready'));
   }catch(error){figure.dataset.sequenceReady='error';figure.querySelector('[data-diagram-detail]').textContent='时序图未能渲染，可切换横向流程或查看文字路径。';console.error(error);}
  });
 }
 function stop(figure){
  const run=timers.get(figure);
  if(run){clearTimeout(run.timeout);cancelAnimationFrame(run.frame);run.dot?.remove();}
  timers.delete(figure);figure.dataset.playing='false';
  const button=figure.querySelector('[data-diagram-play]');
  if(button){button.textContent='播放流向';button.setAttribute('aria-pressed','false');}
 }
 function note(figure,text){figure.querySelector('.diagram-playback small').textContent=text;}
 function travel(figure,index,automatic=false,count=0){
  stop(figure);
  const graph=diagrams.get(figure.dataset.diagram),edge=graph?.edges[index];
  if(!edge||graph.kind==='relationship'||figure.dataset.view==='sequence')return;
  const element=figure.querySelector(`[data-edge-index="${index}"]`),path=element?.querySelector('path');
  if(!path)return;
  figure.querySelectorAll('.diagram-edge').forEach(e=>e.classList.toggle('active',e===element));
  const run={count};timers.set(figure,run);figure.dataset.playing='true';
  const button=figure.querySelector('[data-diagram-play]');button.textContent='暂停';button.setAttribute('aria-pressed','true');
  note(figure,`${graph.nodes.find(n=>n.id===edge.from).label} → ${edge.label||'传递'} → ${graph.nodes.find(n=>n.id===edge.to).label}`);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const duration=1200/Number(figure.querySelector('[data-diagram-speed]').value);
  const finish=()=>{
   if(timers.get(figure)!==run)return;
   if(!figure.isConnected||figure.closest('[hidden]')||document.hidden){stop(figure);return;}
   run.dot?.remove();select(figure,edge.to);reveal(figure);
   if(!automatic){stop(figure);return;}
   const next=graph.edges.map((e,i)=>({e,i})).filter(({e})=>e.from===edge.to);
   if(count>=Math.max(12,graph.nodes.length*2)){stop(figure);note(figure,'已到演示步数上限，可重来或点选节点继续。');return;}
   if(next.length!==1){stop(figure);note(figure,next.length?'这里有分支，请选择下面的一条路线。':'这条路线已走完。可以重来，或点选其他节点。');return;}
   run.timeout=setTimeout(()=>travel(figure,next[0].i,true,count+1),650);
  };
  if(reduced){run.timeout=setTimeout(finish,350);return;}
  const dot=document.createElementNS('http://www.w3.org/2000/svg','circle');dot.setAttribute('r','5');dot.setAttribute('class','diagram-packet');element.append(dot);run.dot=dot;
  const length=path.getTotalLength();let start;
  const tick=time=>{
   if(timers.get(figure)!==run)return;
   if(!figure.isConnected||figure.closest('[hidden]')||document.hidden){stop(figure);return;}
   start??=time;const t=Math.min(1,(time-start)/duration),point=path.getPointAtLength(length*t);
   dot.setAttribute('cx',point.x);dot.setAttribute('cy',point.y);
   if(t<1)run.frame=requestAnimationFrame(tick);else finish();
  };run.frame=requestAnimationFrame(tick);
 }
 function play(figure){
  const graph=diagrams.get(figure.dataset.diagram);if(graph.kind==='relationship')return;
  const id=graph.nodes[Number(figure.dataset.step||0)].id;
  const choices=graph.edges.map((e,i)=>({e,i})).filter(({e})=>e.from===id);
  if(choices.length===1)travel(figure,choices[0].i,true);
  else note(figure,choices.length?'这里有分支，请选择下面的一条路线。':'这条路线已走完，点击「重来」从头演示。');
 }
 function reveal(figure){
  const selected=figure.querySelector('[data-diagram-node][aria-pressed="true"]');
  if(selected){const canvas=figure.querySelector('.diagram-canvas'),a=selected.getBoundingClientRect(),b=canvas.getBoundingClientRect();if(a.left<b.left||a.right>b.right)canvas.scrollLeft+=a.left-b.left-(b.width-a.width)/2;}
 }
 function step(figure,delta){
  const graph=diagrams.get(figure.dataset.diagram);if(!graph)return;
  const index=Math.max(0,Math.min(graph.nodes.length-1,Number(figure.dataset.step||0)+delta));
  select(figure,graph.nodes[index].id);
  const selected=[...figure.querySelectorAll('[data-diagram-node]')].find(n=>n.dataset.diagramNode===graph.nodes[index].id);
  if(selected){const canvas=figure.querySelector('.diagram-canvas');const a=selected.getBoundingClientRect(),b=canvas.getBoundingClientRect();if(a.left<b.left||a.right>b.right)canvas.scrollLeft+=a.left-b.left-(b.width-a.width)/2;}
 }
 function select(figure,id){
  const graph=diagrams.get(figure.dataset.diagram),node=graph?.nodes.find(n=>n.id===id);if(!node)return;
  const index=graph.nodes.indexOf(node);figure.dataset.step=String(index);
  figure.querySelector('[data-diagram-prev]').disabled=index===0;
  figure.querySelector('[data-diagram-next]').disabled=index===graph.nodes.length-1;
  figure.querySelector('[data-diagram-progress]').textContent=(index+1)+' / '+graph.nodes.length;

  figure.querySelectorAll('[data-diagram-node]').forEach(n=>n.setAttribute('aria-pressed',String(n.dataset.diagramNode===id)));
  figure.querySelectorAll('.diagram-edge').forEach(e=>e.classList.toggle('active',graph.kind==='relationship'&&(e.dataset.edgeFrom===id||e.dataset.edgeTo===id)));
  figure.querySelector('[data-diagram-detail]').innerHTML=`<b>${esc(node.label)}</b><span>${esc(node.detail)}</span>`;
  window.ReaderProse?.enhance(figure.querySelector('[data-diagram-detail]'));
  const routes=figure.querySelector('[data-diagram-routes]');
  const choices=graph.edges.map((e,i)=>({e,i})).filter(({e})=>e.from===id);
  routes.innerHTML=graph.kind==='relationship'?'':choices.map(({e,i})=>`<button type="button" data-diagram-route="${i}"><span>${esc(e.label||'继续')}</span> → ${esc(graph.nodes.find(n=>n.id===e.to).label)}</button>`).join('');
  note(figure,graph.kind==='relationship'?'点选节点查看关联；连线不表示执行顺序。':choices.length>1?'选择一条路线，看信息如何传过去。':'机制示意 · 点播放或选择下面的路线');
 }
 function expand(figure){
  stop(figure);
  const dialog=document.createElement('dialog');dialog.className='diagram-dialog';dialog.setAttribute('aria-label','放大机制图');
  const graph=diagrams.get(figure.dataset.diagram);
  dialog.innerHTML=`<div class="diagram-dialog-toolbar"><b>${esc(graph.title)}</b><div><button type="button" data-zoom="-1" aria-label="缩小">−</button><output>100%</output><button type="button" data-zoom="1" aria-label="放大">＋</button><button type="button" data-fit>适应宽度</button><button type="button" data-close aria-label="关闭放大图">关闭 ×</button></div></div><div class="diagram-dialog-content">${render(graph)}</div>`;
  document.body.append(dialog);const clone=dialog.querySelector('.mechanism-diagram');clone.dataset.view=figure.dataset.view||'flow';bind(dialog);dialog.showModal();
  if(clone.dataset.view==='flow'&&graph.sequence){clone.querySelector('[data-diagram-view="flow"]').setAttribute('aria-pressed','true');clone.querySelector('[data-diagram-view="sequence"]').setAttribute('aria-pressed','false');}
  let zoom=1;const dimensions=()=>{const svgNode=dialog.querySelector('svg');return {svgNode,nativeWidth:svgNode.viewBox.baseVal.width||Number(svgNode.getAttribute('width'))};};
  const scale=()=>{const {svgNode,nativeWidth}=dimensions();svgNode.style.width=Math.max(120,nativeWidth*zoom)+'px';svgNode.style.maxWidth='none';dialog.querySelector('output').textContent=Math.round(zoom*100)+'%';};
  dialog.querySelectorAll('[data-zoom]').forEach(button=>button.onclick=()=>{zoom=Math.max(.25,Math.min(3,zoom+Number(button.dataset.zoom)*.25));scale();});
  dialog.querySelector('[data-fit]').onclick=()=>{zoom=Math.max(.1,Math.min(1,(dialog.querySelector('.diagram-canvas').clientWidth-18)/dimensions().nativeWidth));scale();};
  dialog.querySelector('[data-close]').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{stop(clone);visibility.get(clone)?.disconnect();visibility.delete(clone);diagrams.delete(dialog.querySelector('[data-diagram]').dataset.diagram);dialog.remove();figure.querySelector('[data-diagram-expand]').focus();});
  clone.addEventListener('diagram-ready',()=>{scale();});scale();dialog.querySelector('[data-close]').focus();
 }
 function bind(root){
  root.querySelectorAll('.mechanism-diagram').forEach(figure=>{
   if(figure.dataset.bound)return;figure.dataset.bound='true';
   figure.addEventListener('click',event=>{const node=event.target.closest('[data-diagram-node]');if(node){stop(figure);select(figure,node.dataset.diagramNode);}});
   figure.addEventListener('keydown',event=>{const node=event.target.closest('[data-diagram-node]');if(node&&(event.key==='Enter'||event.key===' ')){event.preventDefault();stop(figure);select(figure,node.dataset.diagramNode);}});
   figure.querySelector('[data-diagram-expand]').addEventListener('click',()=>expand(figure));
   const graph=diagrams.get(figure.dataset.diagram);
   figure.querySelector('[data-diagram-prev]').onclick=()=>{stop(figure);step(figure,-1);};
   figure.querySelector('[data-diagram-next]').onclick=()=>{stop(figure);step(figure,1);};
   figure.querySelector('[data-diagram-play]').onclick=()=>{if(timers.has(figure))stop(figure);else play(figure);};
   figure.querySelector('[data-diagram-restart]').onclick=()=>{stop(figure);select(figure,graph.nodes[0].id);reveal(figure);};
   figure.querySelector('[data-diagram-speed]').onchange=()=>stop(figure);
   figure.querySelector('[data-diagram-routes]').onclick=event=>{const route=event.target.closest('[data-diagram-route]');if(route)travel(figure,Number(route.dataset.diagramRoute),true);};
   figure.querySelector('[data-diagram-play]').hidden=graph.kind==='relationship';
   const observer=new IntersectionObserver(entries=>{if(!entries[0].isIntersecting)stop(figure);});observer.observe(figure.querySelector('.diagram-canvas'));visibility.set(figure,observer);
   const canvas=figure.querySelector('.diagram-canvas');
   const edges=()=>{figure.classList.toggle('diagram-can-scroll-left',canvas.scrollLeft>2);figure.classList.toggle('diagram-can-scroll-right',canvas.scrollWidth-canvas.clientWidth-canvas.scrollLeft>2);};
   canvas.addEventListener('scroll',edges,{passive:true});figure.addEventListener('diagram-ready',edges);requestAnimationFrame(edges);
   figure.querySelector('[data-diagram-fit]').onclick=()=>{figure.dataset.scale='fit';figure.querySelector('svg').style.maxWidth='100%';};
   figure.querySelector('[data-diagram-native]').onclick=()=>{figure.dataset.scale='native';figure.querySelector('svg').style.maxWidth='none';};
   figure.querySelectorAll('[data-diagram-view]').forEach(button=>button.onclick=()=>{
    stop(figure);
    figure.querySelectorAll('[data-diagram-view]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    if(button.dataset.diagramView==='sequence')showSequence(figure,graph);
    else {figure.dataset.view='flow';updateHeading(figure,graph,false);figure.querySelector('.diagram-canvas').innerHTML=svg(graph,figure.dataset.diagram);figure.querySelector('.diagram-reading-note').textContent='主流程从左向右；返回箭头表示重试或回退。点选节点查看说明。';figure.querySelector('[data-diagram-detail]').innerHTML=`<b>${esc(graph.nodes[0].label)}</b><span>${esc(graph.nodes[0].detail)}</span>`;select(figure,graph.nodes[Number(figure.dataset.step||0)].id);figure.dispatchEvent(new Event('diagram-ready'));}
   });
   if(graph.sequence&&figure.dataset.view!=='flow')showSequence(figure,graph);else {figure.dataset.view='flow';updateHeading(figure,graph,false);select(figure,graph.nodes[0].id);}
  });
 }
 function reset(){for(const figure of timers.keys())stop(figure);for(const observer of visibility.values())observer.disconnect();visibility.clear();diagrams.clear();}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)for(const figure of timers.keys())stop(figure);});
 window.ReaderDiagrams={render,bind,reset,ensureDagre,ensureMermaid,ready:()=>sequenceQueue};
})();
