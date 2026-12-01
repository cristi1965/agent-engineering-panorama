# Agent 中文文字第二轮审阅

38个单元，共1072处精确路径改写。覆盖38个单元。

## 实际处理范围

逐单元检查标题、导语、对话。第二轮遍历工程文章全部段落、验证条目、问答、interviewSummary及图解中的中文说明。先应用第一轮改写，再以最终文字更新同一路径，before仍对应原始book.json。

对长段和分号串做保留原意的句子拆分；手工重写第17章完成条件、第19章消息视图恢复、第20章事务与覆盖范围、第21章撤权传播，以及入口、权限、诊断等机制说明。20项问答回答重新解释动作和专业术语；删除问句中不必要的“论道”前缀。重复摘要同步采用正文改写。

注意：遍历与格式化覆盖不等于每个字都经过人工复读。人工复读集中于上述机制段及全部工程文章问答；其余长段主要保留原文拆句。仍需主线程独立自然度复查。

## 检查

所有原句逐条精确匹配，路径没有重复。代码、SQL、Mermaid源文、URL、ID、技术标识符、选择题选项和答案不参与改写。对话保持原样。未运行全构建。

目标字段遍历：engineeringArticle中文字符串 2915 处，interviewSummary中文字符串 1056 处。
最终目标字段中超过100字且未分点的段落：0处。仍有51句超过65字符（含技术标识符）；未强行在中文逗号处切开，以免拆断条件关系。

## 代表性前后对比

### chapter-17 / engineeringArticle.sections.0.paragraphs.0

原：输入不能只有一句“查下按钮”。任务先固定项目、端、环境、发生时间和用户给出的现象；缺部署版本可以继续查，缺目标项目则要追问。输出也先约定：交付带位置的证据、候选根因和最小验证办法，证据不足时明确停在假设，不因文字完整就宣布排查结束。

改：

- 不能只给 Agent 一句“查下按钮”。
- 先写清项目、端、环境、发生时间和用户看到的现象。
- 缺部署版本时可以继续查询；连目标项目都不知道时，就要先问用户。
- 也要提前约定报告内容：注明证据在文档、代码或日志中的位置，列出可能的原因和最少需要做的验证。
- 证据不足就标为假设，不能因为报告写完整了就宣布查清原因。

### chapter-19 / engineeringArticle.sections.8.paragraphs.1

原：投影器在一个SQLite事务内读取下一序号、更新Part并推进offset。遇到重复seq不再追加片段，遇到缺号则等待补齐，未知schema_version停止并报警，不能跳过。提交前崩溃会整体回滚，提交后重试从新offset开始；长事务应拆成有界批次，避免占用单写者。

改：

- 投影器负责把事件转换成消息视图。它在同一个 SQLite 事务里读下一序号、更新 Part，并推进 offset。
- 重复 seq 不再追加片段，缺号时等待补齐。遇到未知 schema_version 就停止并报警，不能跳过。
- 提交前崩溃会整体回滚，提交后重试则从新 offset 开始。按有限批次处理，避免长时间占用 SQLite 的单个写入者。

### chapter-20 / engineeringArticle.sections.2.paragraphs.0

原：下面假设所有追加者也通过同一 session 行更新 revision 和 last_seq，并使用事务；应用统一处理错误回滚。先条件更新指针，在同一事务里插入摘要，指针到摘要的外键须定义为可延迟检查。这样失败的 worker 在插入前就退出，后续插入失败也回滚整个事务，不留下冲突投影。

改：

- 假设所有追加消息的程序都通过同一 session 行，在事务内更新 revision 和 last_seq。应用统一在出错时回滚。
- 先按版本条件更新指针，再在同一事务里插入摘要。指针到摘要的外键须允许延迟到提交时检查。
- 版本冲突的 worker 在插入前就退出。后续插入失败时，整个事务回滚，不留下与指针不一致的摘要。

## 单元改写数

- `chapter-17`：72
- `supplement-dewu-agent-gateway`：7
- `chapter-18`：68
- `supplement-deepseek-plugin-effects`：5
- `supplement-harness-tool-contract-gate`：6
- `chapter-19`：68
- `supplement-deepseek-subagent-drain`：7
- `supplement-harness-approval-reservation`：7
- `supplement-harness-run-step-checkpoint`：6
- `chapter-20`：89
- `supplement-workbench-revocable-context`：6
- `supplement-workbench-capability-truth`：8
- `supplement-deepseek-compaction-transaction`：8
- `chapter-21`：66
- `supplement-dewu-data-minimum`：8
- `supplement-harness-mcp-untrusted-adapter`：7
- `supplement-harness-sandbox-data-policy`：7
- `chapter-22`：60
- `supplement-dewu-log-evidence`：6
- `supplement-dewu-ai-review-gate`：5
- `supplement-harness-budget-ledger`：8
- `supplement-harness-signed-manifest-envelope`：8
- `supplement-harness-replay-eval-matrix`：5
- `supplement-harness-durable-event-spine`：5
- `chapter-23`：59
- `supplement-dewu-spec-harness`：6
- `supplement-harness-candidate-lifecycle`：10
- `chapter-24`：59
- `supplement-harness-handler-worker-skeleton`：10
- `supplement-anonymous-agent-project`：34
- `supplement-agent-module-entry`：43
- `supplement-agent-module-context`：54
- `supplement-agent-module-orchestration`：96
- `supplement-agent-module-tools`：23
- `supplement-agent-module-questions`：22
- `supplement-agent-module-gateway`：21
- `supplement-agent-module-release`：42
- `supplement-agent-module-diagnosis`：51
