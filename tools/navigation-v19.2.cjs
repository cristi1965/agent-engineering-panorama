// Stable IDs remain the routing contract. Navigation is a separate capability view.
const definitions = [
 ['backend','后端与业务集成','接口、事务、并发和异步任务怎样支撑 Agent。','supplement-agent-module-entry'],
 ['model-api','模型 API 与结构化输出','把模型接进程序，处理工具参数、失败和用量。','chapter-24'],
 ['decision','Agent 下一步决策','根据目标和缺失证据，决定继续查、追问还是停止。','chapter-17'],
 ['state-recovery','会话、状态与恢复','保存任务进度，断线或重启后接着做。','chapter-19'],
 ['context','上下文、压缩与缓存','决定本次给模型看什么，旧材料怎样安全压缩。','chapter-20'],
 ['retrieval','检索与代码理解','按权限和版本找出 PRD、各端代码和日志。','supplement-agent-module-context'],
 ['tools','工具、MCP 与 Skill','把模型的动作建议变成可检查的工具调用。','chapter-18'],
 ['permissions','权限、委托与提示注入','谁能看什么、执行什么，外部资料不能改规则。','chapter-21'],
 ['sandbox','沙箱与代码修改','隔离修改和测试，把补丁与审批绑定。','chapter-23'],
 ['evaluation','评测与失败归因','用任务和反例检查系统，区分没查到与判断错。','chapter-22'],
 ['observability','观测、性能与成本','沿请求找证据，量出哪里慢、哪里贵。','supplement-agent-module-diagnosis'],
 ['release','版本发布与业务价值','把模型、工具和资料一起管理，验证收益并能回退。','supplement-agent-module-release']
];
function applyNavigation(book) {
 const chapters=book.chapters;
 const units=chapters.flatMap(c=>[c,...c.supplements]);
 const assignment=new Map();
 const set=(id,group)=>{if(!units.some(u=>u.id===id))throw new Error('navigation missing '+id);assignment.set(id,group);};
 for(const c of chapters) {
  let group='backend';
  if(c.sqlLesson) group='sql-library';
  if(c.number===15) group='observability';
  if(c.number===16) group='release';
  if(c.number>=17&&c.number<=24) group=['decision','tools','state-recovery','context','permissions','evaluation','sandbox','model-api'][c.number-17];
  if(c.number>=25&&c.number<=31) group=c.number===30?'retrieval':'model-api';
  if(c.id==='supplement-anonymous-agent-project') group='project';
  const projectGroups={entry:'backend',context:'retrieval',orchestration:'decision',tools:'tools',questions:'evaluation',gateway:'model-api',release:'release',diagnosis:'observability'};
  if(c.id.startsWith('supplement-agent-module-')) group=projectGroups[c.id.slice('supplement-agent-module-'.length)];
  for(const u of [c,...c.supplements])set(u.id,group);
 }
 const overrides={
  permissions:['supplement-backend-09-authn-oidc','supplement-backend-09-object-authz','supplement-backend-10-tenant-defense','supplement-go-ai-04','supplement-harness-tool-contract-gate','supplement-harness-approval-reservation'],
  'model-api':['supplement-go-ai-01','supplement-go-ai-02'],
  'state-recovery':['supplement-go-ai-03','supplement-go-ai-05','supplement-go-ai-06','chapter-14','supplement-backend-14-stream-slow-client','supplement-harness-handler-worker-skeleton'],
  tools:['supplement-deepseek-plugin-effects','supplement-dewu-agent-gateway'],
  evaluation:['supplement-go-ai-08','supplement-go-daily-tooling-gate'],
  observability:['supplement-go-ai-07','supplement-dewu-log-evidence','supplement-harness-budget-ledger','supplement-harness-durable-event-spine'],
  sandbox:['supplement-harness-sandbox-data-policy'],
  release:['supplement-workbench-capability-truth','supplement-harness-signed-manifest-envelope']
 };
 for(const [group,ids]of Object.entries(overrides))for(const id of ids)set(id,group);
 const groups=[{id:'project',title:'贯穿项目：研发排障 Agent',goal:'把十二个能力串成一条可运行链路。',entryId:'supplement-anonymous-agent-project'},...definitions.map(([id,title,goal,entryId],i)=>({id,title,goal,entryId,number:i+1})),{id:'sql-library',title:'延伸视频库 · MySQL（15 主题 / 155 页）',goal:'按专题查阅SQL正文与对应视频。',entryId:'chapter-32'}];
 for(const g of groups) {
  const capability=book.capabilityModules?.find(m=>m.id===g.id);
  if(capability)g.entryId=capability.entryId;
  g.unitIds=units.filter(u=>assignment.get(u.id)===g.id).map(u=>u.id);
  if(!g.unitIds.includes(g.entryId))throw new Error('entry outside module '+g.id);
  // Put the overview first. SQL topics keep their original relative order.
  g.unitIds=[g.entryId,...g.unitIds.filter(id=>id!==g.entryId)];
  for(const id of g.unitIds) {
   const u=units.find(u=>u.id===id);
   u.navigationModule={id:g.id,title:g.title,goal:g.goal,entryId:g.entryId};
  }
 }
 const ids=groups.flatMap(g=>g.unitIds);
 if(ids.length!==units.length||new Set(ids).size!==units.length)throw new Error('navigation must cover every page exactly once');
 book.navigation={title:'能力目录',groups};
 const volumes=[['go','卷一 · Go 基础','从函数、类型到错误与并发。'],['backend','卷二 · Go 后端','接住请求，保存状态，限制容量并交付服务。'],['harness','卷三 · Harness','把模型、工具、状态、权限与评测接在一起。'],['agent','卷四 · 智能体工程','串起内部研发 Agent 的完整链路。'],['models','卷五 · 模型原理','分清模型计算、检索与工具的边界。'],['sql','卷六 · SQL','从表与查询到事务、索引和运行管理。']].map(([id,title,goal])=>({id,title,goal,chapterIds:[],unitIds:[]}));
 for(const chapter of chapters){
  const i=chapter.agentModule||chapter.agentProjectStages?3:chapter.number<=8?0:chapter.number<=16?1:chapter.number<=24?2:chapter.number<=31?4:5;
  volumes[i].chapterIds.push(chapter.id);volumes[i].unitIds.push(chapter.id,...chapter.supplements.map(u=>u.id));
 }
 const progressionIds=volumes.flatMap(g=>g.unitIds);
 if(progressionIds.length!==units.length||new Set(progressionIds).size!==units.length)throw Error('progression must cover every page exactly once');
 book.progressionNavigation={title:'进阶目录',groups:volumes};
 // The old eight-part project menu now points at the same twelve public capability entrances.
 for(const c of chapters)if(c.agentModuleLinks)c.agentModuleLinks=groups.filter(g=>g.id!=='project'&&g.id!=='sql-library').map(g=>({id:g.entryId,title:g.title}));
}
module.exports={applyNavigation,definitions};
