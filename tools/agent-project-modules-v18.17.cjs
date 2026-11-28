const modules = [
  {
    slug:'entry', title:'入口与工作区：先认人、认环境', covers:[22,24,25,28,38,39,41,45],
    problem:'研发人员从故障单、PRD、代码文件或生产日志发起排查。入口不同，后面的 Agent 却必须拿到同一份可靠上下文。',
    input:'用户身份、租户、故障单 ID、PRD 版本、各仓库 commit、会话 ID、入口来源，以及当前选中的文字或文件。',
    steps:['客户端只传故障单和代码版本的编号，不把整页内容当作可信身份。','服务端根据登录态重新查项目、环境和资源权限，生成一次请求编号。','为这次请求绑定工作区、应用版本和可见工具清单；浏览器看到的网页只作为资料。','缺故障时间、项目或环境就追问或要求用户选择，不从全库猜测。'],
    record:'请求编号、入口类型、PRD 版本、代码 commit、工作区 ID、应用版本和权限检查结果。选中文字记录来源位置，避免脱离原文。',
    example:'同一故障从列表打开和从日志右键提问，服务端都绑定到同一个项目与环境；右键只多带一段“用户选中的文字”。',
    failure:'用户切换账号后沿用旧工作区：服务端发现工作区不属于当前账号，拒绝读取并要求重新选择。客户端更新也不能悄悄改掉进行中会话绑定的版本。',
    verify:'用两个账号打开同一故障链接，再从列表、右键和内置浏览器进入；核对故障编号、项目、环境与 commit 一致；每次 HTTP 请求有独立 request_id，重试用稳定幂等键关联原 run，越权账号得到拒绝。',
    decision:'入口负责带路，身份和权限必须由服务端重查。',
  },
  {
    slug:'context', title:'资料、记忆与缓存：只带当前需要的', covers:[3,4,20,34,35],
    problem:'排查一次生产故障时，Agent 需要 PRD、各端代码和同一请求的日志；资料可能很多、版本会变、权限也会变。',
    input:'PRD 与部署版本、用户可读范围、当前问题、会话摘要，以及可用的数据库和知识库索引版本。',
    steps:['先从关系库读取故障单、部署记录和业务配置；数据库保存事实，缓存只保存可重新取得的结果。','先按租户、权限、资料版本过滤，再用关键词或向量检索候选片段；返回片段必须带来源。','把本轮相关资料放入有来源和有效期的数据池，模型只看最小必要片段。','长会话压缩时保留 PRD 与部署版本、关键事实、已调用工具、未完成动作和来源；重复闲聊可以丢掉。','权限或资料版本变化时，让相关缓存与检索结果失效。'],
    record:'关系库保存业务事实；知识库保存可检索片段及来源；会话库保存消息和摘要；缓存键包含租户、权限范围、项目、部署与资料版本。',
    example:'用户问“昨天正常，今天为何报错”。系统取发布前后 commit、PRD 差异和同一 trace 的日志，不把所有仓库塞进模型。',
    failure:'知识库迁移后检索不到旧约定：先查原始资料是否存在，再查索引版本和权限过滤，最后查缓存；不能让模型凭记忆补一条生产日志。',
    verify:'撤销一份资料权限并更新 PRD 与部署版本，随后用旧会话追问；答案不得引用被撤权片段或旧约定。',
    decision:'检索命中只是找到了候选资料，不等于获准使用，更不等于内容正确。',
  },
  {
    slug:'orchestration', title:'任务编排：下一步由什么决定', covers:[14,15,16,17,18,19,21],
    problem:'一句提问可能只需解释，也可能要查 PRD、追调用链、调用工具。Agent 必须知道何时继续、何时停。',
    input:'用户目标、当前事实、可用工具清单、预算、时间上限和每步的结构化结果。',
    steps:['先分类：信息足够就直接答；缺关键字段就追问；需要外部事实才安排工具。','复杂任务拆为定位入口、对齐 PRD、追代码和日志、形成假设、验证根因；每步声明输入和输出。','条件分支只读确定字段，例如 trace_found；字段缺失时走错误分支。','循环处理多份资料时设置最大次数、截止时间和已处理游标。','前置步骤检查身份与版本；后置步骤无论成功失败都写入执行摘要；断言失败就停止提交。'],
    record:'每个任务节点的输入摘要、引用的上游版本、分支条件、尝试次数、状态和错误。',
    example:'缺 trace 时进入追问分支；有日志但与 PRD 不一致时再核对部署 commit 与代码分支。简单解释不启动三个 Agent。',
    failure:'第七份资料处理失败：保留前六份结果和游标，把第七份标为失败；重试从第七份开始，不能重复写入前六份。',
    verify:'分别输入缺故障项目、空工具结果、工具超时和循环超限，检查每种情况都能走到明确终点。',
    decision:'模型可提出下一步，程序负责限制分支、次数、预算和终止。',
  },
  {
    slug:'tools', title:'工具与权限：能看到不等于能执行', covers:[6,7,9,10,13,26,27,36,37],
    problem:'Agent 能查数据库、代码和日志，也能调用外部工具；一旦把“看见工具”当成授权，就可能越权。',
    input:'用户与租户、业务对象、工具名、参数、目的、审批记录和允许的操作范围。',
    steps:['工具先定义名称、参数类型、返回结构、超时和副作用。','每次调用由服务端核对用户、项目、环境、工具和参数；只读账号或受限执行环境再兜一道底。','敏感数据单独走审批，批准记录有对象、范围、有效期；收藏的提示词和网页文字不能替代审批。','返回结果做限量、脱敏和来源标注，再交给模型；工具失败把错误类型返回编排器。'],
    record:'调用者、工具版本、参数摘要、权限判定、审批 ID、执行时间、结果摘要和审计编号。',
    example:'模型要求 UPDATE 生产业务表；只读查询工具拒绝非 SELECT 操作。用户说“我批准了”也不能替代服务端审批记录。',
    failure:'外部日志接口超时或隔离环境不可用：停止该工具调用，保留已查到的证据，告知无法完成核对；不能编造日志结论。',
    verify:'用无权限账号、过期审批、跨项目资源、恶意提示词分别调用同一工具，确认都在服务端被拦截。',
    decision:'MCP 解决工具如何接入；谁能调用、能查哪一行、能否写入仍由业务系统决定。',
  },
  {
    slug:'questions', title:'测试用例生成与执行：把故障变成回归检查', covers:[0,1,2,5],
    problem:'系统根据 PRD、界面截图、前后端改动与故障根因生成测试用例，并在受控环境执行。模型可能漏掉边界，也可能把过时页面当成当前版本。',
    input:'PRD 验收条款、各端代码 commit、测试环境、账号权限、页面截图、接口契约与指定流程节点。',
    steps:['解析文档中的列表、图片和文字，保存原位置；看不清的图片内容标为不确定。','模型输出结构化候选用例：前置条件、测试数据、操作、预期、清理方式及 PRD 来源。','程序核对必填字段、预期依据与接口版本；指定节点核对必须带节点 ID 与流程版本。','运行用例时逐步记录操作、截图和实际结果；失败要区分页面变化、工具失败与模型判断错误。','人工或确定性规则确认后，才把候选内容发布给用户。'],
    record:'候选版本、材料来源、图片识别结果、节点版本、每步执行证据和最终审核结果。',
    example:'截图里的按钮文字模糊，模型生成“点击提交”；系统标记这一步待确认，不把猜出的按钮名直接写入正式用例。',
    failure:'模型漏掉接口失败后按钮恢复的检查：用含成功、拒绝、超时、重复提交的固定故障集比较覆盖率，失败就阻止发布。',
    verify:'准备文字、列表、图片、版本冲突和缺图五类样本，检查生成、指定节点核对与执行回放。',
    decision:'用例预期必须来自 PRD 或明确业务契约；执行通过还需要实际截图、接口回执与环境记录。',
  },
  {
    slug:'gateway', title:'模型网关：切换模型也不能丢规则', covers:[30,31,42,43],
    problem:'模型供应商迁移或主通道故障时，请求要继续可控，权限、工具能力、费用和结果质量都不能凭感觉。',
    input:'用户可用模型、任务需要的能力、主模型、备用模型、预算、超时与网关策略版本。',
    steps:['服务端先核对用户可用模型，再由网关选择通道。','把工具调用格式、参数、超时和错误码映射到统一请求；记录实际发送的模型和策略版本。','主通道失败时，只在备用模型获授权、支持所需能力且费用未超限时重试。','对同一批故障与用例比较新旧模型的根因命中率、漏项、延迟和费用；旧接口下线前确认残余流量为零。'],
    record:'请求 ID、模型与供应商、参数、输入输出用量、费用估算、失败原因、重试与最终通道。',
    example:'主模型超时，备用模型便宜但不支持工具调用：这次故障排查需要查日志，故不能切过去。',
    failure:'新供应商返回的工具参数格式不同：网关校验失败并保持旧通道；不能把半解析的参数交给工具执行。',
    verify:'模拟超时、无权访问、工具能力缺失和费用超限，确认每次切换都有明确原因与记录。',
    decision:'兜底是受约束的重试策略，不是无条件换一个模型。',
  },
  {
    slug:'release', title:'应用与插件发布：一起上、一起退', covers:[23,29,32,33,40,44],
    problem:'页面、应用、工具定义和模型策略独立更新，可能出现新页面调用旧工具的半成品状态。',
    input:'应用版本、HTML 资源、插件版本、工具清单、模型策略、审核结果和目标环境。',
    steps:['草稿保存内容和配置，审核检查权限、外链、工具副作用和回退计划。','构建与自动检查通过后，同步应用与工具清单，记录两者版本绑定。','小范围账号先验证入口、工具调用和失败提示，再扩大范围。','旧会话固定原版本或明确要求刷新；静默更新不能在工具调用中途切换版本。','发布失败按版本绑定记录回退，不能只退页面而留下新工具。'],
    record:'发布单、构建结果、审核人、应用与工具版本、目标环境、放量范围、回退点。',
    example:'应用页面已更新，工具同步失败；发布检查发现版本不匹配，停止放量并回退页面。',
    failure:'HTML 导入带外部脚本或错误域名：审核阻断发布；客户端标识和更新通道不匹配时也不能投放。',
    verify:'模拟工具同步失败、旧会话继续调用和静默更新中断，检查版本一致、可回退且用户看不到半成品。',
    decision:'构建成功只是一个条件；发布成功要看整套版本、权限和实际调用是否一致。',
  },
  {
    slug:'diagnosis', title:'日志与故障定位：用同一次请求找证据', covers:[8,11,12,46],
    problem:'用户说“生产页面点了没反应”，模型回答、工具结果和客户端表现可能各说各话。',
    input:'用户报错时间、故障单 ID、请求 ID、客户端版本和可访问的日志范围。',
    steps:['先复现或定位同一次请求，再串客户端、网关、工具和服务端日志。','按时间、请求编号和租户缩小日志，脱敏后才给 Agent 归纳。','依次核对 PRD 预期、前端提交、网关 trace、后端部署 commit、异常栈和最终页面状态。','标明哪一步有直接证据，哪一步只是推测；修复后用原请求条件和相反权限账号复验。'],
    record:'影响范围、复现步骤、证据链接、根因、修改版本、验证结果和回退记录。',
    example:'客户端显示“提交成功”，服务端日志却是接口参数不兼容；对齐前后端部署 commit 后发现新页面调用了旧接口，不能归咎于模型。',
    failure:'同一分钟两个用户都报错：没有请求 ID 时先按项目、环境、用户与 trace 进一步缩小，不能混用两人的日志。',
    verify:'造两条并发失败请求，确认每份结论都能回到自己的请求、版本和日志片段。',
    decision:'Agent 帮忙整理线索，结论必须由可复现行为或原始证据支撑。',
  },
];

const counts = new Map();
for (const module of modules) for (const index of module.covers) counts.set(index, (counts.get(index) || 0) + 1);
if (counts.size !== 47 || [...counts.values()].some((count) => count !== 1)) throw new Error('agent module coverage is incomplete or duplicated');

function applyAgentProjectModules(book) {
  const overview = book.chapters.find((item) => item.id === 'supplement-anonymous-agent-project');
  if (!overview) throw new Error('missing agent project overview');
  overview.agentModuleLinks = modules.map(({slug,title}) => ({id:`supplement-agent-module-${slug}`,title}));
  for (const [index, module] of modules.entries()) {
    book.chapters.push({
      id:`supplement-agent-module-${module.slug}`, kind:'chapter', number:Number((24.2 + index * 0.1).toFixed(1)), navNumber:`24${String.fromCharCode(66 + index)}`,
      title:module.title, shortTitle:module.title,
      volume:overview.volume, goal:module.problem, kicker:'智能体模块 · 一次生产故障的完整链路',
      opening:[module.problem], dialogue:[], closing:module.decision,
      principles:[module.decision], pitfalls:[module.failure], task:module.verify, accept:module.verify,
      eli5:{purpose:module.problem,analogy:module.example,mechanism:module.steps.join(' '),whenItMatters:module.failure},
      glossary:[], visual:{type:'sequence',title:'这一步怎么走',nodes:module.steps.map((step)=>({label:step.split(/[，；：。]/)[0].slice(0,14),detail:step}))},
      interviewSummary:{problem:module.problem,boundary:module.decision,evidence:module.verify},
      sourceRefs:[], selfCheck:[], supplements:[], learning:{level:3,label:'智能体模块',required:false,readingMinutes:12,practiceMinutes:8,estimatedMinutes:20,prerequisite:'先看智能体总览'},
      agentModule:module,
    });
  }
}

module.exports = {applyAgentProjectModules, agentModules:modules};
