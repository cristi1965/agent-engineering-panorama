'use strict';
const fs=require('fs'),path=require('path');
const files=['go','agent','model-sql'].map(group=>require('./prose-v19.12-'+group+'.json'));
function units(book){return book.chapters.flatMap(c=>[c,...c.supplements]);}
function edits(){return files.flatMap(file=>file.edits);}
function rewriteDialogue(unitId,index,text){
 const change=edits().find(e=>e.unitId===unitId&&JSON.stringify(e.path)===JSON.stringify(['dialogue',index,'text']));
 if(!change)return text;
 if(text!==change.before&&text!==change.after)throw Error('Dialogue source changed: '+unitId+':'+index);
 return change.after;
}
function applyPlainProse(book){
 const all=units(book),byId=new Map(all.map(u=>[u.id,u]));
 const reviewed=new Set(files.flatMap(f=>f.reviewedUnits));
 if(reviewed.size!==all.length||all.some(u=>!reviewed.has(u.id)))throw Error('Incomplete prose inventory');
 const seen=new Set();
 for(const e of edits()){
  const key=e.unitId+':'+JSON.stringify(e.path);if(seen.has(key))throw Error('Duplicate prose path '+key);seen.add(key);
  if(e.path.some(k=>/^(code|sql|source|url|id|choices|correctIndex|referenceCode|answerCode)$/.test(String(k))))throw Error('Protected prose path '+key);
  let parent=byId.get(e.unitId);if(!parent)throw Error('Missing prose unit '+e.unitId);
  for(const k of e.path.slice(0,-1))parent=parent?.[k];
  const keyAt=e.path.at(-1),current=parent?.[keyAt];
  if(typeof current!=='string'||(current!==e.before&&current!==e.after))throw Error('Prose source changed: '+key+'\n'+String(current).slice(0,180));
  if(/学习|实战|面试|补页/.test(e.after))throw Error('Restricted prose '+key);
  parent[keyAt]=e.after;
 }
 // Visible option labels can change without changing submitted answer values.
 for(const unit of all)for(const field of unit.workshop?.fields||[]){
  if(!field.options)continue;
  const labels=(field.displayOptions||field.options).map(text=>text.replaceAll('所有 goroutine 收口','所有 goroutine 都能退出').replaceAll('准入后取消由 fn 收口','启动后取消，由 fn 响应并结束'));
  if(labels.some((label,i)=>label!==(field.displayOptions||field.options)[i]))field.displayOptions=labels;
 }
 // Aggregate questions use the same authored answers as their chapter counterparts.
 const questions=new Map(all.flatMap(u=>(u.interviewSummary?.questions||[]).filter(q=>q.radarId).map(q=>[q.radarId,q])));
 for(const entry of book.harnessIntegration?.entries||[]){const q=questions.get(entry.radarId);if(q){entry.question=q.question;entry.answer=q.answer;entry.followUp=q.followUp;}entry.unitTitle=byId.get(entry.unitId)?.engineeringArticle?.title||entry.unitTitle;}
 return book;
}
module.exports={applyPlainProse,rewriteDialogue,edits};
