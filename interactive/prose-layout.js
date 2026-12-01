/* Present authored line breaks as short paragraphs and semantic lists; never infer meaning. */
(()=>{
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
 }
 window.ReaderProse={enhance};
})();
