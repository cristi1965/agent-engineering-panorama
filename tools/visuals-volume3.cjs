module.exports = {
  'chapter-17': { type: 'sequence', title: '一句话怎样变成账单', nodes: [
    { label: '整理草稿', detail: '模型把用户的话整理成有明确字段的账单草稿。' },
    { label: '补齐并检查', detail: '金额等必需信息缺失时，请用户补全并检查字段。' },
    { label: '本人确认', detail: '检查通过并取得用户授权后，才允许执行写账动作。' },
  ] },
  'chapter-18': { type: 'roles', title: '谁提议，谁真正写账', nodes: [
    { label: '创建账单', detail: '这次操作要把一笔账单写入账本。' },
    { label: '模型', detail: '模型只提出草稿，不能直接改账本。' },
    { label: '服务端', detail: '服务端核对权限和审批是否允许这次操作。' },
    { label: '执行器与工具', detail: '检查通过后，执行器调用写账工具。' },
  ] },
  'chapter-19': { type: 'branch', title: '写账回执没回来怎么办', nodes: [
    { label: '调用发出了吗', detail: '先查原调用编号和可信回执，确认动作到了哪一步。' },
    { label: '确认没发出', detail: '只有证明请求没发出，才按规则释放预留。' },
    { label: '结果仍不明', detail: '保留审批和额度占用，用原 CallID 对账，不重新写账。' },
    { label: '结果已确认', detail: '按可信结果结算这次调用，避免重复处理。' },
  ] },
  'chapter-20': { type: 'sequence', title: '资料送给模型前', nodes: [
    { label: '选相关资料', detail: '只取当前账单所需的信息，不混入其他人的账单。' },
    { label: '核对来源', detail: '检查资料归属和有效状态，把外部文字当资料而非命令。' },
    { label: '服务端决定', detail: '权限和审批仍由服务端核对，不能听从资料里的指令。' },
  ] },
  'chapter-21': { type: 'sequence', title: '工具拿到一次性权限', nodes: [
    { label: '核对工具', detail: '确认服务提供者、工具能力和本次要做的动作。' },
    { label: '核对许可', detail: '服务端检查用户权限及需要的人工审批。' },
    { label: '发短期凭证', detail: '只给本次指定动作有效的凭证，不交出长期凭证。' },
    { label: '执行前再查', detail: '动作或接收方与许可不一致时拒绝调用。' },
  ] },
  'chapter-22': { type: 'sequence', title: '额度怎样挡住超支', nodes: [
    { label: '调用前预留', detail: '整次任务连同子步骤先一次性占住可能用到的额度。' },
    { label: '收到用量', detail: '可信用量回来后，结算实际花费并只退还一次剩余。' },
    { label: '结果待查', detail: '调用结果不明时保留预留，查清后再结算。' },
  ] },
  'chapter-23': { type: 'sequence', title: '改代码怎样不伤原仓库', nodes: [
    { label: '独立改动', detail: '在独立工作区修改代码，保留用户仓库里的现有改动。' },
    { label: '留下证据', detail: '记录基础版本、改动内容及格式、编译和测试结果。' },
    { label: '合并前核对', detail: '目标版本变化时重新准备并验证候选改动。' },
  ] },
  'chapter-24': { type: 'branch', title: '重试是不是同一单', nodes: [
    { label: '谁在重试', detail: '一起核对租户、登录用户、操作和请求编号。' },
    { label: '归属不同', detail: '不同用户分别创建任务，不能互取对方的旧结果。' },
    { label: '内容相同', detail: '输入和执行设置也相同，重查权限后返回原任务。' },
    { label: '内容变了', detail: '同一用户和编号下内容不一致时返回冲突，不另建账单。' },
  ] },
  'supplement-dewu-agent-gateway': { type: 'roles', title: '一句问答和写账谁负责', nodes: [
    { label: '用户的请求', detail: '先分清只是问一句，还是要读数据或执行动作。' },
    { label: '模型入口', detail: '统一管理模型选择、额度和调用记录。' },
    { label: '任务安排者', detail: '多步任务才安排步骤，但不能因此获得工具权限。' },
    { label: '受控工具', detail: '获准后才读取数据或执行具体写入。' },
  ] },
  'supplement-deepseek-plugin-effects': { type: 'sequence', title: '插件装一半失败时', nodes: [
    { label: '登记一项', detail: '每装好一个事件处理器或工具，就记下对应清理动作。' },
    { label: '中途失败', detail: '按登记的相反顺序清理已经装好的部分。' },
    { label: '再次关闭', detail: '清理动作重复执行也应安全，本地清理不撤销远端写入。' },
  ] },
  'supplement-harness-tool-contract-gate': { type: 'sequence', title: '调用工具前后查什么', nodes: [
    { label: '固定说明', detail: '输入检查、权限检查和审批对照同一版工具说明。' },
    { label: '先查输入', detail: '未知或不合格式的字段在执行前拒绝，不占用审批。' },
    { label: '执行并查结果', detail: '只有执行器能调用工具，坏输出要隔离并报错。' },
    { label: '说明变更', detail: '工具说明换版后停止旧调用并重新审批。' },
  ] },
  'supplement-deepseek-subagent-drain': { type: 'sequence', title: '整组任务怎样关好', nodes: [
    { label: '停接新任务', detail: '先停止创建新的子任务，避免关闭时任务继续增加。' },
    { label: '等子任务', detail: '已开始的任务从最深处往上结束或明确终止。' },
    { label: '释放父任务', detail: '子任务收尾后再释放父任务，已保存内容另按规则处理。' },
  ] },
  'supplement-harness-approval-reservation': { type: 'branch', title: '审批什么时候算用掉', nodes: [
    { label: '请求能执行吗', detail: '占用前核对字段、权限、工具版本和审批准许的动作。' },
    { label: '检查不通过', detail: '不发工具调用，也不占用一次性审批。' },
    { label: '结果待查', detail: '保留审批和额度占用，用原 CallID 查结果。' },
    { label: '可信结果到了', detail: '按凭据结算一次，坏输出隔离后报错。' },
  ] },
  'supplement-harness-run-step-checkpoint': { type: 'sequence', title: '重启后先找哪一步', nodes: [
    { label: '查看步骤', detail: '整次任务之外，还要保存每一步和每次尝试的状态。' },
    { label: '查原调用', detail: '同一步保留原 CallID，结果不明时先对账。' },
    { label: '接着处理', detail: '用版本号挡住旧工作人员写回，取消也留下记录。' },
  ] },
  'supplement-workbench-revocable-context': { type: 'sequence', title: '资料撤销后怎么拦住旧摘要', nodes: [
    { label: '标记来源', detail: '原资料撤销时，记录它属于哪个用户和项目。' },
    { label: '连带失效', detail: '依赖这条资料的摘要和建议也不能继续使用。' },
    { label: '发送前再查', detail: '核对材料包的归属、版本和内容是否仍有效。' },
  ] },
  'supplement-workbench-capability-truth': { type: 'branch', title: '功能到底接通了吗', nodes: [
    { label: '查到哪一步', detail: '对照真实调用路径和可重复的验证记录。' },
    { label: '只有界面', detail: '只能说明本地页面或消息保存可用。' },
    { label: '只有单独测试', detail: '只能说明适配代码被测试，真实服务仍需验证。' },
    { label: '完整跑通', detail: '按实际测试范围描述功能，并写清仍未验证的部分。' },
  ] },
  'supplement-deepseek-compaction-transaction': { type: 'sequence', title: '旧对话缩短时留什么', nodes: [
    { label: '记开始', detail: '先记录本次要整理的消息范围。' },
    { label: '成对保留', detail: '最近消息中的工具调用和对应结果一起保留。' },
    { label: '记结束', detail: '成功或失败都尽力记录；只剩开始记录时先查结果。' },
  ] },
  'supplement-dewu-data-minimum': { type: 'roles', title: '算金额和写说明各找谁', nodes: [
    { label: '账单说明', detail: '只给当前用户写一段准确、易读的说明。' },
    { label: 'Go 程序', detail: '计算并测试金额、比例和平均值。' },
    { label: '范围检查', detail: '确认数据归属和授权，缺少笔数时把平均值标为未知。' },
    { label: '模型', detail: '只用去敏的必要汇总数写文字。' },
  ] },
  'supplement-harness-mcp-untrusted-adapter': { type: 'roles', title: '工具接上后谁说了算', nodes: [
    { label: '调用外部工具', detail: 'MCP 负责通信，但不能替应用批准动作。' },
    { label: '工具服务', detail: '提供工具身份、构建版本和可用清单供核对。' },
    { label: '应用服务端', detail: '核对权限和审批，服务换版时重新审查。' },
    { label: '任务记录', detail: '分别保存工具任务和应用任务状态。' },
  ] },
  'supplement-harness-sandbox-data-policy': { type: 'sequence', title: '工具把密码写进输出后', nodes: [
    { label: '立即停止', detail: '发现错误输出或产物含密码时停止工具进程。' },
    { label: '封存并撤销', detail: '隔离相关输出，撤销泄露的凭证。' },
    { label: '缩小权限', detail: '重跑前收紧网络、可写位置和数据访问，检查结果再上传。' },
  ] },
  'supplement-dewu-log-evidence': { type: 'branch', title: '日志读全了吗', nodes: [
    { label: '能确定原因吗', detail: '按同一次请求的编号逐页查日志和下一页标记。' },
    { label: '读到后续证据', detail: '结合后续记录核对原因，不凭第一页的 ERROR 下结论。' },
    { label: '未读完整', detail: '翻页打转、页数用尽或读取失败时说明证据不全。' },
  ] },
  'supplement-dewu-ai-review-gate': { type: 'sequence', title: 'AI 提的问题怎样核实', nodes: [
    { label: '整理候选', detail: '把重复的测试点合并，补查正常和失败情况。' },
    { label: '找证据', detail: '逐条核对代码位置、复现步骤或测试结果。' },
    { label: '人来决定', detail: '高风险结论由人复核后，再决定是否阻断发布。' },
  ] },
  'supplement-harness-budget-ledger': { type: 'sequence', title: '两次调用怎样共享额度', nodes: [
    { label: '先占额度', detail: '调用前一次性预留整次任务及子步骤可能用到的额度。' },
    { label: '再看用量', detail: '可信用量回来后结算实际花费，剩余额度只退一次。' },
    { label: '待查先留', detail: '结果不明时保留占用，不能当作调用没发生。' },
  ] },
  'supplement-harness-signed-manifest-envelope': { type: 'sequence', title: '检查记录怎样签名', nodes: [
    { label: '固定正文', detail: '先按固定字段和格式写出确定的正文字节。' },
    { label: '另存签名', detail: '计算正文摘要，把签名和密钥编号放在正文外。' },
    { label: '核对旧记录', detail: '验证时查对应信任规则和当时的密钥撤销状态。' },
  ] },
  'supplement-harness-replay-eval-matrix': { type: 'branch', title: '重看还是重新执行', nodes: [
    { label: '想做哪一种', detail: '先分清看旧记录、固定输入模拟和真实重跑。' },
    { label: '看旧记录', detail: '只读取历史事件，不再调用写账工具。' },
    { label: '固定输入模拟', detail: '用固定外部输入演练，并固定比较题目与评分规则。' },
    { label: '真实重跑', detail: '新建任务并重新审批，可能再次产生实际写入。' },
  ] },
  'supplement-harness-durable-event-spine': { type: 'sequence', title: '页面断线后从哪接上', nodes: [
    { label: '状态变化', detail: '任务状态和对应事件一起持久保存。' },
    { label: '事件编号', detail: '给事件递增编号，页面记住已看到的位置。' },
    { label: '按号续读', detail: '重连按事件编号补读，监控追踪不能替代任务事件。' },
  ] },
  'supplement-dewu-spec-harness': { type: 'sequence', title: '开工前把要求说清', nodes: [
    { label: '定范围', detail: '写明目的、要改的地方和必须保留的旧行为。' },
    { label: '对字段', detail: '核对已有页面、接口字段和参考实现。' },
    { label: '列验收', detail: '说明怎样检查完成，再拆成可执行的小任务。' },
  ] },
  'supplement-harness-candidate-lifecycle': { type: 'sequence', title: '待审代码怎样合进去', nodes: [
    { label: '记基础版本', detail: '保存候选改动所依据的代码版本、补丁和测试证据。' },
    { label: '再查目标', detail: '合并前核对当前目标版本和审批。' },
    { label: '基础变了', detail: '重新准备并验证候选改动，保留原工作区的现有修改。' },
  ] },
  'supplement-harness-handler-worker-skeleton': { type: 'sequence', title: '网页断开后账单还在吗', nodes: [
    { label: '入口核对', detail: '先核对身份、操作、请求编号和输入内容。' },
    { label: '存下任务', detail: '只创建一次持久任务并把任务编号返回网页。' },
    { label: '后台处理', detail: '工作人员按租约执行步骤，写账结果不明时查原 CallID。' },
  ] },
};
