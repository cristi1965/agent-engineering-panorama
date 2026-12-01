/* Format authored short points and emphasize a limited, explicit technical vocabulary. */
(()=>{
 const vocabulary={
  field:['expectedRevision','authorization_version','idempotency_key','tool_call_id','request_id','session_id','tenant_id','effect_id','attempt_id','step_id','run_id','trace_id','token_count','commit','revision','PRD','TTL','top_k','top_p'],
  mechanism:['上下文压缩','权限检查','幂等键','结构化状态','证据链','前缀缓存','长期记忆','向量检索','混合检索','重排','事务边界','乐观锁','检查点','状态机'],
  constraint:['当前部署关联缺失','无进展阈值','停止原因','环境不符','权限不足','预算耗尽','超出预算','重复执行','不可撤销','不能替代正确来源','无休止重试','连续两轮','最多两轮']
 };
 const terms=Object.entries(vocabulary).flatMap(([kind,words])=>words.map(word=>({kind,word}))).sort((a,b)=>b.word.length-a.word.length);
 const pattern=new RegExp(terms.map(t=>t.word).join('|'),'g');
 const kinds=new Map(terms.map(t=>[t.word,t.kind]));
 function emphasize(root){
  const selector='.engineering-section p,.engineering-verification p,.article-paragraphs p,.bubble,.diagram-detail,.diagram-caption,.discussion-question p,.answer-card p,.review-note p,.discussion-answer,.question-answer,.answer';
  const hosts=[...(root.matches?.(selector)?[root]:[]),...root.querySelectorAll(selector)];
  const processed=new Set();
  for(const host of hosts){
   const walker=document.createTreeWalker(host,NodeFilter.SHOW_TEXT);let node;const nodes=[];
   while((node=walker.nextNode())){
    if(processed.has(node)||node.parentElement?.namespaceURI!=='http://www.w3.org/1999/xhtml'||node.parentElement.closest('pre,code,textarea,script,style,a,button,summary,select,label,h1,h2,h3,h4,[data-prose-emphasis]'))continue;
    nodes.push(node);processed.add(node);
   }
   const counts=new Map(),seen=new Map();
   for(const node of nodes){
    const block=node.parentElement.closest('.prose-item,.prose-line,p,.bubble,.diagram-detail,.diagram-caption,.discussion-answer,.question-answer,.answer')||host;
    if(!seen.has(block)){
     seen.set(block,new Set([...block.querySelectorAll('[data-prose-emphasis]')].map(e=>e.textContent)));
     counts.set(block,block.querySelectorAll('[data-prose-emphasis]').length);
    }
    const text=node.textContent,fragment=document.createDocumentFragment();let end=0,changed=false;
    for(const match of text.matchAll(pattern)){
     const word=match[0],start=match.index;
     if((counts.get(block)||0)>=3||seen.get(block).has(word))continue;
     // A field name is a whole identifier, never a substring of another field.
     if(/^[A-Za-z_]/.test(word)&&(/[A-Za-z0-9_]/.test(text[start-1]||'')||/[A-Za-z0-9_]/.test(text[start+word.length]||'')))continue;
     fragment.append(document.createTextNode(text.slice(end,start)));
     const mark=document.createElement('strong');mark.className='prose-emphasis prose-emphasis--'+kinds.get(word);mark.dataset.proseEmphasis='';mark.textContent=word;fragment.append(mark);
     end=start+word.length;changed=true;counts.set(block,(counts.get(block)||0)+1);seen.get(block).add(word);
    }
    if(changed){fragment.append(document.createTextNode(text.slice(end)));node.replaceWith(fragment);}
   }
  }
 }
 function enhance(root){
  if(!root)return;
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),nodes=[];
  while(walker.nextNode()){
   const node=walker.currentNode;
   if(node.textContent.includes('\n')&&node.parentElement?.namespaceURI==='http://www.w3.org/1999/xhtml'&&!node.parentElement.closest('pre,code,textarea,script,style,option,[data-prose-layout],button,summary'))nodes.push(node);
  }
  for(const node of nodes){
   const lines=node.textContent.split('\n').map(s=>s.trim()).filter(Boolean);if(lines.length<2||!lines.some(s=>s.startsWith('- ')))continue;
   const block=document.createElement('span');block.className='prose-block';block.dataset.proseLayout='';let list;
   for(const line of lines){
    if(line.startsWith('- ')){
     if(!list){list=document.createElement('span');list.className='prose-list';list.setAttribute('role','list');block.append(list);}
     const item=document.createElement('span');item.className='prose-item';item.setAttribute('role','listitem');item.textContent=line.slice(2);list.append(item);
    }else{list=null;const text=document.createElement('span');text.className='prose-line';text.textContent=line;block.append(text);}
   }
   node.replaceWith(block);
  }
  emphasize(root);
 }
 window.ReaderProse={enhance};
})();
