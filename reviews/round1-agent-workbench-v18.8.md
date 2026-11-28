# v18.8 独立评审：第一轮

- 评审范围：第 20 章新增补页、课程项目、验收器、浏览器完成证据与来源清单。
- 初次结论：`issues_found`，1 个 blocker、4 个 major、1 个 minor。
- 关闭结论：6 项均已修复并由测试或浏览器证据复核，`blockers_open = 0`。

| ID | 初始级别 | 发现 | 修复与复核 |
| --- | --- | --- | --- |
| R1-01 | blocker | learner09 只算撤销集合也可能通过，未强制 bundle 引用记录有效 | 固定测试新增当前 epoch 的已撤销记录、inactive、missing 与内容摘要变化；弱 starter 在浏览器返回 422，参考实现通过 challenge 和企业实验 |
| R1-02 | major | 教材声称检查内容不变，但 fixture 没有内容证据 | `MemoryRecord.ContentDigest` 与 `ContextBundle.Digests` 进入课程契约、参考实现、教材代码和验收说明 |
| R1-03 | major | 普通补页只凭本地选择题恢复完成状态 | 完成时保存 artifact/completion/verifier 三类证据；刷新时调用 `/api/check` 重验。篡改摘要或删除 practice 后完成状态均被撤销 |
| R1-04 | major | README 来源摘要少 3 个十六进制字符 | 修正为 64 位 SHA-256，并与下载源码重新比对 |
| R1-05 | major | 20.B 要求五项证据，但只验两道选择题 | 新增五项结构化能力证据矩阵、服务端 rubric 与近似干扰项；矩阵摘要成为完成条件 |
| R1-06 | minor | 必修项目仍显示为选修补页 | 必修补页显示“必修项目”，普通补页显示“选修补页”，首页统计改为“进阶补页” |

复核命令与结果：

- `go test ./...`（runner）：通过。
- `go test -race ./...`（ledger-agent）：通过。
- JSON、JavaScript 语法和两份实验目录镜像：通过。
- Playwright：桌面完成路径通过；`390x844` 下 `scrollWidth == innerWidth == 390`。
