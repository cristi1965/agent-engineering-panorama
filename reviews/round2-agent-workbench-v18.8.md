# v18.8 独立评审：第二轮

- 方式：盲审当前候选，不读取第一轮报告。
- 初次结论：`issues_found`，3 个 major、1 个 minor、0 个 blocker。
- 关闭结论：4 项均经原审查者只读复核关闭，`status = pass`，`blockers_open = 0`。

| ID | 初始级别 | 发现 | 关闭证据 |
| --- | --- | --- | --- |
| R2-01 | major | 公开输入的确定性完成摘要可被离线伪造 | 普通补页新增服务端随机密钥 HMAC `completionProof`；刷新必须携带并由服务端常量时间比较。原 proof 返回 200，篡改 proof 返回 422 |
| R2-02 | major | 损坏或类型错误的 localStorage JSON 会在 boot 前抛错 | `readStoredJSON` 捕获解析错误并验证数组/对象类型，删除坏键后回退安全默认值；浏览器用非法 JSON 和错误类型复现通过 |
| R2-03 | major | 20.B 对 Wails 自动化覆盖的声明过满 | 正确项收窄到消息、技能收藏、笔记和持久化自动化测试，以及会话手工桥接记录；明确项目、会话和技能写入的覆盖缺口 |
| R2-04 | minor | 五项能力矩阵的直接来源链不完整 | manifest 与 `claims_refs` 新增 desktop、remoteauth、actions 和 prototype 的实现、测试与文档，共 13 个文件摘要全部匹配 |

关闭复核：

- `go test -race ./...`（runner）：通过，覆盖签发、重验和篡改拒绝。
- Node 模拟六个坏持久化键：全部回退，无启动异常。
- 20.B 教材选项与服务端 rubric：完全一致。
- 13 个来源文件：SHA-256 全部匹配，所有 `claims_refs` 均在 manifest 中。

残余边界：完成签名只在当前预览服务进程内有效；服务重启后普通补页需要重新生成完成证明。这避免把本地公开材料当作长期可信签名密钥。
