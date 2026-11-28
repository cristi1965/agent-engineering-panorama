const fs=require('fs');
const path=require('path');
const stages=[
 {id:'minimal',stage:'第 1 阶段 · 最小闭环',chapters:'第 17 章',labs:['minimal-agent'],goal:'跑通 Model → Tool → Loop',boundary:'固定规则模型与标准库工具；不代表真实模型质量。'},
 {id:'foundation',stage:'第 2 阶段 · 后端与 Harness 基建',chapters:'第 1–24 章',labs:['ledger-agent','harness-lab'],goal:'用蜜雪冰城示例门店订单服务串起并发、事务幂等、权限隔离与可撤销上下文',boundary:'ledger-agent 使用内存存储；harness-lab 验证固定规则，不能替代生产数据库与完整沙箱。'},
 {id:'development',stage:'第 3 阶段 · 研发综合应用',chapters:'十二能力模块贯穿项目',labs:['dev-agent'],goal:'读取 PRD、前后端代码与日志，形成可核对的排障结论',boundary:'本地只读文件与会话快照；真实模型、连接器和生产质量需分别验证。'}
];
function applyLabRoute(book,root){
 book.labRoute=stages;
 for(const c of book.chapters){
  if(c.number>=1&&c.number<=24)c.labStage=c.number===17?'minimal':'foundation';
  if(c.agentModule||c.agentProjectStages)c.labStage='development';
 }
 const start='<!-- LAB-ROUTE:START -->',end='<!-- LAB-ROUTE:END -->';
 for(const lab of stages.flatMap(s=>s.labs)){
  const file=path.join(root,'labs',lab,'README.md');
  let text=fs.existsSync(file)?fs.readFileSync(file,'utf8'):'# Harness Lab\n\n在此目录运行 `go test ./...`。此包没有命令行入口，测试验证审批、能力绑定、未知结果核对和上下文撤销的规则。\n';
  const table=['## 四个项目怎样衔接','','| 阶段 | 对应章节 | 项目 | 交付目标与边界 |','| --- | --- | --- | --- |',...stages.map(s=>`| ${s.stage} | ${s.chapters} | ${s.labs.map(l=>`[${l}](../${l}/README.md)`).join(' + ')} | ${s.goal}。${s.boundary} |`)].join('\n');
  const block=`${start}\n${table}\n${end}`;
  if(text.includes(start))text=text.slice(0,text.indexOf(start))+block+text.slice(text.indexOf(end)+end.length);
  else {const at=text.indexOf('\n');text=text.slice(0,at+1)+'\n'+block+'\n'+text.slice(at+1);}
  fs.writeFileSync(file,text);
 }
}
module.exports={stages,applyLabRoute};
