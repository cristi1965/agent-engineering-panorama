# DeepSeek Harness 来源核查

## 范围

- 核查 X、DeepSeek 官方 API 文档、官方 GitHub 仓库、MCP 规范与用户提供的社区插件索引。
- 给相关章节贴可直接打开的原文链接，区分官方文档、官方源码和社区索引。
- 社区插件只作案例，不按收录数、星数或下载量判断可靠性；不执行安装命令。
- 第 18 章讲清模型工具调用、MCP 长任务和社区插件的不同边界，避免混为一谈。

## 任务

- [x] 查官方 DeepSeek API、GitHub 和 MCP 规范。
- [x] 查 X 与社区插件索引，记录无法核实的内容。
- [x] 将可核实来源接入对应章节，补社区插件判断案例。
- [x] 检查链接、生成数据、交互和浏览器表现。

## 已确认

- 官方 GitHub `deepseek-ai/deepseek-harness` 提供子系统文档，插件安装与生命周期说明以该仓库为准。
- DeepSeek Tool Calls 文档说明模型提出调用请求，外部程序执行工具并回传结果。
- MCP 2026-07-28 是已发布的规范版本，长任务改用扩展和显式任务身份；适用行为仍取决于实际协商的协议版本。
- `awesome-dsh-plugin.com` 是社区项目，页面声明与 DeepSeek 无隶属关系。索引可帮助发现候选插件，不证明插件安全、兼容或适合本项目。
- X 账号页面返回 403；搜索结果没有可核对的官方原帖，因此本轮不把 X 帖作为事实来源。

## 验证记录

- 2026-11-14：`node tools/frontier-audit-v18.9.cjs` 显示 89/89 页有来源，共 129 条引用；这只是来源入口覆盖。
- `node tools/verify-frontier-sources-v18.10.cjs --live`：100/100 个去重链接返回可访问状态。
- `tools/verify-reader-ui-v18.9.cjs`：桌面浅色和手机深色均显示第 18 章来源、社区插件判断清单与代码答案。
- 当前浏览的 `supplement-harness-tool-contract-gate` 手机视口显示 2 条官方来源，没有横向溢出。
- `node tools/verify-questions-v18.9.cjs`、`node tools/verify-dialogue-v18.9.cjs`、仓库 `python3 scripts/validate.py` 均通过。
- 这次没有安装或运行社区插件，也没有把索引中的下载量、安全承诺当作已验证事实。
