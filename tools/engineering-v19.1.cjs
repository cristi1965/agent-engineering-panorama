const core = require('./engineering-core-v19.1.cjs').articles;
const project = require('./engineering-project-v19.1.cjs').articles;
const sqliteCode = `-- SQLite 示意；可运行的并发/回滚检查见 tools/verify-compaction-v19.1.py
CREATE TABLE sessions (
 id TEXT PRIMARY KEY, source_revision INTEGER NOT NULL,
 last_seq INTEGER NOT NULL, projection_revision INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE session_events (
 session_id TEXT NOT NULL, seq INTEGER NOT NULL, kind TEXT NOT NULL,
 payload TEXT NOT NULL, PRIMARY KEY(session_id, seq)
);
CREATE TABLE context_views (
 session_id TEXT PRIMARY KEY, covered_seq INTEGER NOT NULL,
 source_revision INTEGER NOT NULL, summary TEXT NOT NULL
);
CREATE TABLE compaction_jobs (
 id TEXT PRIMARY KEY, session_id TEXT NOT NULL, state TEXT NOT NULL
 -- state 初始为 pending；摘要计算在事务外完成
);
-- 原事件保留。所有追加者也必须事务更新 source_revision 与 last_seq。
BEGIN;
UPDATE sessions SET projection_revision = projection_revision + 1
 WHERE id = :id AND source_revision = :source_revision
 AND projection_revision = :projection_revision AND last_seq = :last_seq
 AND :covered_seq >= 0 AND :covered_seq <= last_seq;
-- 应用立即检查受影响行必须为 1，否则 ROLLBACK，不能继续。
INSERT INTO context_views(session_id, covered_seq, source_revision, summary)
 VALUES (:id, :covered_seq, :source_revision, :summary)
 ON CONFLICT(session_id) DO UPDATE SET
 covered_seq = excluded.covered_seq, source_revision = excluded.source_revision,
 summary = excluded.summary
 WHERE context_views.covered_seq <= excluded.covered_seq;
-- 受影响行仍须为 1；覆盖游标倒退则 ROLLBACK。
UPDATE compaction_jobs SET state = 'completed'
 WHERE id = :job AND session_id = :id AND state = 'pending';
-- job 受影响行不是 1 或任何语句出错，整次 ROLLBACK。
COMMIT;
-- 上下文在同一读取快照中取摘要 + seq > covered_seq 的原事件。
`;
function applyEngineering(book) {
 const articles = {...core,...project};
 if (Object.keys(articles).length !== 17) throw new Error('engineering article coverage changed');
 for (const [id, article] of Object.entries(articles)) {
  const unit = book.chapters.find(x=>x.id===id);
  if (!unit) throw new Error(`missing engineering chapter ${id}`);
  unit.engineeringArticle = JSON.parse(JSON.stringify(article));
  unit.interviewSummary = {problem:article.lead,boundary:article.sections[0].paragraphs[0],evidence:article.verification.map(x=>`${x.action}：${x.expected}`).join('；'),questions:article.questions};
  const refs = [...unit.sourceRefs,...article.sourceRefs];
  unit.sourceRefs = refs.filter((r,i)=>refs.findIndex(x=>x.url===r.url)===i);
 }
 const c20 = book.chapters.find(x=>x.id==='chapter-20');
 c20.code = sqliteCode;
 c20.codeKind = 'sql';
 c20.codeGuides = ['原事件保留，原消息追加也必须维护 source_revision 和 last_seq。','先检查源版本与投影版本，受影响行不是一行就回滚。','投影、覆盖游标和压缩任务结束状态一起提交；失败不留下半次更新。'];
 const overview = book.chapters.find(x=>x.id==='supplement-anonymous-agent-project');
 overview.engineeringArticle.sections.push({title:'把材料变成能运行的最小验证',paragraphs:[
  '配套 incident-agent-lab 使用五份 JSON 固定材料，Model.Plan 只决定下一份读取什么，连接器提供材料，Harness 检查项目、环境、PRD、部署版本与请求编号后再判断。它是确定性逻辑示例，不调用真实大模型、不读取生产系统，也不测自然语言理解准确率。',
  '实验中的 web-a1 和 api-b2 同时充当简化的部署版本与源码修订标识；正文额外用 a111111/b222222 说明真实系统的部署到 commit 映射。PRD-7 是文档标识，正文 r3 是它的示例修订。实际接入应拆开保存这些字段，不能把实验省略当作生产设计。',
  '从原始文件查看 README、main.go 与 fixtures，运行下面命令。正常例仅在全部证据模式匹配时确认；缺部署、请求编号错配、越权和日志超时分别停止。状态与预期一致只证明这套固定规则符合夹具，仍需接入真实模型、真实连接器和更广任务集后另做评测。'
 ],code:{language:'text',label:'本地可运行逻辑基准，不是 LLM 效果指标',text:'cd labs/incident-agent-lab\ngo test -v ./...\ngo run .'}});
}
module.exports = {applyEngineering};
