const fs=require('fs'),path=require('path');
const {patternSequences,chapterSequences}=require('./sequences-v19.8.cjs');
function applyHorizontalDiagrams(book){
 const units=book.chapters.flatMap(c=>[c,...c.supplements]);let graphs=0,sequences=0;
 for(const u of units)for(const section of u.engineeringArticle?.sections||[]){
  if(!section.diagram)continue;
  const d=section.diagram;d.direction='LR';graphs++;
  const p=section.anchor?.replace(/^pattern-/,''),sequence=patternSequences[p]||(!section.anchor?chapterSequences[u.id]:null);
  if(sequence){d.sequence={...sequence};sequences++;}
 }
 if(graphs!==134||sequences!==16)throw Error(`diagram coverage ${graphs}/${sequences}`);
 book.diagramPresentation={revision:'19.8',direction:'LR',graphs,sequences};
 const out=path.join(__dirname,'../figures/sequences-v19.8');fs.mkdirSync(out,{recursive:true});
 for(const [id,s] of Object.entries({...patternSequences,...chapterSequences})){
  fs.writeFileSync(path.join(out,id+'.mmd'),s.source+'\n');
  fs.writeFileSync(path.join(out,id+'.md'),'# '+id+'\n\n'+s.caption+'\n\n```mermaid\n'+s.source+'\n```\n');
 }
}
module.exports={applyHorizontalDiagrams};
