const fs=require('fs'),path=require('path');
const groups=[...require('./harness-runtime-v19.9.cjs').groups,...require('./harness-data-v19.9.cjs').groups,...require('./harness-delivery-v19.9.cjs').groups];
// Memory and compression share chapter 20. Keep the existing supplement's 2–3 section contract.
const targetFor=g=>g.moduleId==='M06'?'chapter-20':g.targetUnitId;
function applyHarnessIntegration(book){
 const radar=JSON.parse(fs.readFileSync(path.join(__dirname,'../docs/agent-question-radar-2026-11-28.json'),'utf8'));
 const units=book.chapters.flatMap(c=>[c,...c.supplements]),byId=new Map(units.map(u=>[u.id,u]));
 const questions=radar.groups.flatMap(g=>g.questions),expected=questions.filter(q=>q.added),index=new Map(),anchors=new Set();
 if(groups.length!==15)throw Error('Expected fifteen question modules');
 for(const g of groups){
  const unit=byId.get(targetFor(g));if(!unit?.engineeringArticle)throw Error('Missing article '+targetFor(g));
  const article=unit.engineeringArticle;
  for(const section of g.sections){
   if(!section.anchor||anchors.has(section.anchor)||!section.paragraphs?.length)throw Error('Invalid section '+section.anchor);
   anchors.add(section.anchor);
   if(/学习|实战|面试|补页/.test(JSON.stringify(section)))throw Error('Restricted wording '+section.anchor);
  }
  const incoming=JSON.parse(JSON.stringify(g.sections));
  // Reapplication is safe, and mechanism sections stay ahead of any pattern index.
  article.sections=article.sections.filter(s=>!g.sections.some(n=>s.anchor===n.anchor));
  const catalog=article.sections.findIndex(s=>s.patternIndex);
  article.sections.splice(catalog<0?article.sections.length:catalog,0,...incoming);
  article.verification=[...(article.verification||[]),...g.verification].filter((x,i,a)=>a.findIndex(y=>y.action===x.action)===i);
  for(const item of g.questions){
   const original=expected.find(q=>q.id===item.radarId);
   if(!original||index.has(item.radarId)||!g.sections.some(s=>s.anchor===item.sectionAnchor)||!item.answer||!item.followUp)throw Error('Question not integrated '+item.radarId);
   const copy={...item,question:item.question||original.question};
   if(/学习|实战|面试|补页/.test(JSON.stringify(copy)))throw Error('Restricted discussion '+item.radarId);
   unit.interviewSummary.questions=unit.interviewSummary.questions.filter(q=>q.radarId!==copy.radarId);
   unit.interviewSummary.questions.push(copy);
   index.set(item.radarId,{radarId:item.radarId,moduleId:g.moduleId,unitId:unit.id,unitTitle:article.title,sectionAnchor:item.sectionAnchor,question:copy.question,answer:copy.answer,followUp:copy.followUp});
  }
  const sourceIds=[...new Set(g.questions.flatMap(q=>expected.find(x=>x.id===q.radarId).sourceIds||[]))];
  const community=sourceIds.map(id=>{const s=radar.sources.find(s=>s.id===id);if(!s)throw Error('Missing source '+id);return {label:'问题线索 · '+s.title,url:s.url,use:s.evidence+'；只用于发现追问，不作为技术效果保证'};});
  unit.sourceRefs=[...(unit.sourceRefs||[]),...g.officialRefs,...community].filter((r,i,a)=>a.findIndex(x=>x.url===r.url)===i);
 }
 if(index.size!==expected.length)throw Error(`Question coverage ${index.size}/${expected.length}`);
 const answers={...require('./harness-runtime-answers-v19.9.cjs').answers,...require('./harness-data-answers-v19.9.cjs').answers,...require('./harness-delivery-answers-v19.9.cjs').answers};
 for(const module of radar.groups){
  const unit=byId.get(targetFor(groups.find(g=>g.moduleId===module.id)));
  for(const q of module.questions.filter(q=>!q.added)){
   const a=answers[q.id];if(!a?.answer||!a.followUp)throw Error('Missing answer '+q.id);
   const item={radarId:q.id,question:q.question,...a};
   if(/学习|实战|面试|补页/.test(JSON.stringify(item)))throw Error('Restricted answer '+q.id);
   unit.interviewSummary.questions=unit.interviewSummary.questions.filter(x=>x.radarId!==q.id);
   unit.interviewSummary.questions.push(item);
   index.set(q.id,{...item,moduleId:module.id,unitId:unit.id,unitTitle:unit.engineeringArticle.title,status:'chapter-answer'});
  }
 }
 const entries=questions.map(q=>index.get(q.id));
 if(entries.some(x=>!x)||index.size!==233)throw Error('Incomplete answer coverage');
 book.harnessIntegration={revision:'19.9',date:'2026-11-28',modules:groups.map(g=>({id:g.moduleId,unitId:targetFor(g),sectionAnchors:g.sections.map(s=>s.anchor),questionIds:radar.groups.find(m=>m.id===g.moduleId).questions.map(q=>q.id)})),entries,explainedQuestions:index.size,deepenedQuestions:expected.length,indexedQuestions:questions.length};
}
module.exports={groups,targetFor,applyHarnessIntegration};
