// Engineering case design; reported topics are not production acceptance claims.
const notes = {
  "chapter-17": {
    "title": "研发 Agent：先确定问题与证据边界",
    "evidence": "收到“生产提交一直转圈”，先确定项目、环境、时间和用户路径，再把 PRD 预期与实际行为分开。",
    "points": [
      "入口只提交故障对象与来源，身份和资源权限由服务端核实。",
      "绑定 PRD 修订、各端仓库 commit 和实际部署版本。",
      "下一步在追问、只读取证和给出结论之间选择；资料不足时说清缺口。"
    ],
    "discussion": "论道：为什么先查环境与 commit，才能决定代码分析的范围？"
  },
  "chapter-18": {
    "title": "研发 Agent：把取证工具接成契约",
    "evidence": "代码、生产日志和测试执行是三种能力，读写风险和返回结构各不相同。",
    "points": [
      "工具返回文件行与 commit、日志时间与 trace，不能只返回模型整理后的叙述。",
      "Schema 检查参数形状，服务端校验项目、环境与具体对象权限。",
      "测试只在隔离环境执行；生产改动必须独立审批并绑定输入摘要。"
    ],
    "discussion": "论道：日志工具接通之后，还缺哪些权限与审计边界？"
  },
  "chapter-21": {
    "title": "研发 Agent：权限随执行而检查",
    "evidence": "能访问研发平台，不等于能读取所有项目的生产日志。",
    "points": [
      "每次工具执行重新核对 user、project、environment、object、action。",
      "模型兜底切换仍检查数据范围与工具能力；不能因通道故障绕过授权。",
      "摘要、缓存和检索材料要响应撤权；审计日志自身也要脱敏与鉴权。"
    ],
    "discussion": "论道：PRD 可读但生产日志不可读时，应怎样给出有边界的结论？"
  },
  "chapter-22": {
    "title": "研发 Agent：从日志线索走到可复现根因",
    "evidence": "前端现象、后端异常和模型猜测不能混为一种证据。",
    "points": [
      "按同一次 trace 对齐客户端请求、网关与服务端日志，再对齐实际部署 commit。",
      "PRD 说明预期，代码说明分支，日志说明实际发生；交叉核对后提出可证伪假设。",
      "在测试环境复现故障，修复后重放原用例，并检查成功、超时、权限与重复提交。"
    ],
    "discussion": "论道：模型归因与日志证据冲突时，怎样设计下一步验证？"
  },
  "chapter-24": {
    "title": "研发 Agent：从生产报错到回归验证",
    "evidence": "一条完整链路要能从结论回到 PRD、各端代码和生产日志。",
    "points": [
      "输入故障现象与环境 → 取 PRD 预期 → 追各端调用链 → 对齐 trace 与部署 commit。",
      "候选根因写明证据与缺口，修复建议附文件位置、影响范围与验证方式。",
      "根据 PRD 与根因生成用例，在隔离环境执行，留下截图、接口回执、版本和清理结果。",
      "发布审核绑定应用、工具、提示词与模型策略；上线后检查同类故障与回归结果。"
    ],
    "discussion": "论道：怎样证明这份报告来自真实执行，而不是一段顺畅的猜测？"
  }
};

function applyAnonymousAgentCase(book) {
  for (const chapter of book.chapters) {
    if (notes[chapter.id]) chapter.agentCase = notes[chapter.id];
  }
}

module.exports = {applyAnonymousAgentCase};
