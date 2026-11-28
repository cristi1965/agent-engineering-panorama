const diagrams={...require('./diagrams-go-backend-v19.7.cjs').diagrams,...require('./diagrams-agent-v19.7.cjs').diagrams,...require('./diagrams-model-sql-v19.7.cjs').diagrams};
function validateDiagram(d,id){
 if(!d.title||!d.caption||d.nodes.length<3||d.nodes.length>10)throw Error('invalid graph '+id);
 const ids=new Set(d.nodes.map(n=>n.id));if(ids.size!==d.nodes.length)throw Error('duplicate node '+id);
 const seen=new Set();for(const e of d.edges){if(!ids.has(e.from)||!ids.has(e.to)||!e.label)throw Error('invalid edge '+id);const key=e.from+'>'+e.to+':'+e.label;if(seen.has(key))throw Error('duplicate edge '+id);seen.add(key);}
 const reached=new Set([d.nodes[0].id]);let last;do{last=reached.size;for(const e of d.edges)if(reached.has(e.from))reached.add(e.to);}while(last!==reached.size);
 if(reached.size!==ids.size)throw Error('unreachable node '+id);
 if(/学习|实战|面试|补页/.test(JSON.stringify(d)))throw Error('restricted visible term '+id);
}
function applyDiagrams(book){
 const units=book.chapters.flatMap(c=>[c,...c.supplements]),audit=[];
 for(const unit of units){
  if(unit.sqlVideoPart){audit.push({id:unit.id,decision:'preserve-video-example',reason:'延伸视频页保留SQL例子、输出与填空；避免重复所属主章的抽象机制图。'});continue;}
  const d=diagrams[unit.id];if(!d)throw Error('missing diagram '+unit.id);validateDiagram(d,unit.id);
  const section=unit.engineeringArticle?.sections[d.section];if(!section)throw Error('missing section '+unit.id);
  section.diagram=JSON.parse(JSON.stringify(d));audit.push({id:unit.id,decision:'diagram',title:d.title,section:d.section,kind:d.kind,reason:d.reason});
 }
 if(Object.keys(diagrams).length!==120)throw Error('expected120 diagrams');
 book.diagramAudit={checkedOn:'2026-11-27',units:audit};
}
module.exports={diagrams,validateDiagram,applyDiagrams};
