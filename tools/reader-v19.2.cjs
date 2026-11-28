const {applySupplementArticles} = require('./reader-supplements-v19.5.cjs');
const go = require('./reader-go-v19.2.cjs').articles;
const models = require('./reader-model-v19.2.cjs').articles;
const modules = require('./module-practice-v19.2.cjs').modules;
function applyReader(book) {
 const units=book.chapters.flatMap(c=>[c,...c.supplements]);
 const refs=(unit, incoming)=>{unit.sourceRefs=[...unit.sourceRefs,...incoming].filter((r,i,a)=>a.findIndex(v=>v.url===r.url)===i);};
 for(const [raw,article] of Object.entries({...go,...models})) {
  const id=raw.replace(/^chapter(\d+)$/,'chapter-$1');
  const unit=units.find(u=>u.id===id);if(!unit)throw new Error('reader missing '+id);
  unit.engineeringArticle=article;
  unit.interviewSummary={...unit.interviewSummary,questions:article.questions};
  refs(unit,article.sourceRefs);
 }
 for(const c of book.chapters.filter(c=>c.sqlLesson)) {
  const sections=c.sqlLesson.sections;
  c.engineeringArticle={title:c.shortTitle,lead:c.opening?.[0]||c.goal,
   sections:sections.map(s=>({title:s.title.replace(/^\d+[A-Z]?[.、\s]+/,''),paragraphs:[s.why],code:{language:'sql',label:'查询示例',text:s.sql},result:s.result})),
   verification:[],questions:[],sourceRefs:c.sourceRefs};
 }
 for(const m of modules) {
  const unit=units.find(u=>u.id===m.primaryUnitId);if(!unit)throw new Error('module missing '+m.id);
  unit.modulePractice=m;refs(unit,m.article.sourceRefs);
 }
 const overview=units.find(u=>u.id==='supplement-anonymous-agent-project');
 overview.engineeringArticle.lead='页面显示发布成功，服务端却返回了错误。定位这类问题，要把页面行为、实际运行的代码、对应日志和 PRD 放在同一次请求里核对。本章沿着这次故障，把研发 Agent 从查资料到验证修复的过程串起来。';
 overview.engineeringArticle.sections[0].title='发布功能的业务规则';
 overview.devAgent={title:'把这条排障链实际跑起来',paragraphs:[
  '配套 dev-agent 把模型接口、只读工具和会话文件接在一起。你提出问题，模型可以搜索或读取材料；程序检查调用，把结果保存下来，再交给模型决定下一步。最终答案需要附上文件、行号和内容摘要。',
  '默认 demo 使用写好的模型脚本，用来观察每轮消息和恢复过程。配置真实接口后，同一套工具循环会把下一步选择交给模型。HTTP 协议已通过本地测试服务器验证；真实供应商接口尚未用密钥验收。',
  '示例只读本地 PRD、部署信息、前后端代码和日志，不改企业代码，不执行命令，也不发布应用。单机快照不等于生产数据库，引用存在也不代表推理一定正确。后续十二个模块会指出还需要补哪些条件。'
 ],commands:'cd labs/dev-agent\ngo test -v ./...\ngo run . demo',files:['README.md','agent.go','provider.go','store.go','materials.go','agent_test.go']};
 overview.sourceRefs.push({label:'可读性参考：Hugging Face Agent 循环',url:'https://huggingface.co/learn/agents-course/en/unit1/what-are-agents',use:'具体例子与机制相连的解释方式；正文原创，不复制原句'});
 applySupplementArticles(book);
 book.capabilityModules=modules.map(m=>({id:m.id,title:m.title,goal:m.goal,entryId:m.primaryUnitId}));
}
module.exports={applyReader};
