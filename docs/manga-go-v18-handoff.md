# 漫画Go学习 v18 交接

更新日期：2026-09-16。当前课程版本：`18.7.0`。

## 范围与状态

- 工作源目录：`../work/book/v15-text-review/`（相对 `nemo-skill-library/`；它本身不是 Git 仓库）。
- 拟归档位置：`books/manga-go-learning-v18/`，目标是可运行的互动课源码快照（前端、课程 JSON、Go runner、实验代码与必要头像），不含依赖目录、临时浏览器记录、缓存、截图或 PDF 产物。它不是完整的“从原稿重建”源码包。
- 当前交互预览由 Go runner 在 `http://127.0.0.1:4173/` 提供；服务进程需要单独启动，不由 GitHub 自动托管。浏览器入口的查询参数仅用于刷新资源缓存，内容版本以 `VERSION` 与 `/api/health` 为准。
- 技能仓库为私有 `cristi1965/nemo-skill-library`。这次归档和远端推送以仓库实际提交/远端状态为准，不因本文存在而视为已上传。

## 内容与架构

- `interactive/data/book.json` 是目前可运行快照的课程数据，前端入口是 `interactive/index.html`、`app.js`、`styles.css`。工作源中的 `build_html.py` 可生成该 JSON，但不随独立快照宣称可用。
- 24 章、79 个学习单元；章节、补页、Go 后端与 Harness AI 企业项目衔接。章节/补页中的对话与自测题覆盖是结构性门禁，并不等于读者理解已被证明。
- `runner/main.go` 提供静态文件、`/api/health`、`/api/run` 和 `/api/check`；练习使用受限的临时 Go 工作区和固定测试，进度凭证绑定运行结果。
- `labs/harness-lab` 与 `labs/ledger-agent` 是真实测试项目；`runner/exercises.json`、`rubrics.json` 是运行器的固定契约。
- `browser_audit.mjs` 和 `enterprise_learning_audit.mjs` 验收桌面/手机阅读、交互及企业学习链路。生成数据和源码都要一起保存，不能只提交 `interactive/`。

## 复现与验收

1. 对独立快照：准备 Go 工具链（企业实验模块要求 Go 1.24+）；进入 `runner/` 执行 `go test ./...`，返回项目根目录运行 `./run-preview.sh`。访问 `/api/health` 检查 `root` 和 `version`，再访问 `http://127.0.0.1:4173/`。静态 HTML 单独打开不提供练习 API。
2. 对本机完整工作源：Node 至少 18（本次成功使用 24.19.0），准备 Python 3.12、Go、`package-lock.json` 的开发依赖及 Playwright 浏览器；运行 `MANGA_GO_NODE=/path/to/node python3.12 verify_v18.py`。`verify-v18.sh` 会选捆绑运行时，在新机器上先检查路径。
3. 验收脚本自己的临时服务退出不代表用户预览仍在线，预览需要另行运行 `./run-preview.sh`。归档快照必须使用自己的轻量验收，不能宣称运行了依赖历史构建链的 `verify_v18.py`。

2026-09-16 本机完整验收报告为 `evidence/v18-engineering-acceptance.json`：`status=pass`、`score=100`、`version=18.7.0`，包括 runner、race 测试、API 拒绝/超时路径、浏览器与企业学习链路。这个 100 是脚本覆盖的工程断言，不是独立教学效果或法律/IP 审核结论。报告含本机绝对路径和临时端口，不作为源码归档的一部分。

## 已知边界

- 此 runner 的隔离策略使用 macOS `sandbox-exec` 和固定本机临时路径；其他系统不能直接承诺相同隔离级别。不要把它公开部署成任意代码执行服务。
- `build_html.py` -> `build_text_review.py` -> v14 -> v11 -> v10 -> v9/v5 依赖历史 `work/book` 目录和数据。要实现独立重建，应抽出本地课程数据模型并改用相对路径，随后在全新目录验证；这不在快照的已完成范围内。
- 端到端验收会反复编译并运行 `-race` 固定测试，耗时可能数分钟。先检查单个请求耗时和 Python/Node 版本，再判断是否真的卡住。旧环境中的 Python 3.13 导入项目 `vendor/lxml` 失败，Node 14 无法运行 Playwright。
- 头像和小说人物仅供私人学习版本使用；若扩大公开传播，应另做素材授权与内容审查。归档到私有仓库也不替代授权。
- `verify_v18.py` 的隔离测试在运行时构造宿主家目录的 `.ssh/config` 路径；这是测试目标而非真实密钥。跨机器运行仍需确认该目标存在，才能把读取失败归因于沙箱而非文件不存在。
- 课程仍需真人学习者试读、代码任务迁移测试和两轮独立教学评审。请将该证据与工程验收分开记录。

## 下一轮任务

- [x] 确认当前版本、运行器/浏览器/企业项目验收。
- [x] 将 HTML 教材的四层验收与运行时预检沉淀到 skill。
- [ ] 核对归档文件清单、私有信息、素材许可和体积，再导入私有仓库。
- [ ] 提交并推送到已确认的 GitHub 远端，核对远端提交哈希。
- [ ] 邀请真实读者完成从解释到独立写代码的迁移测试，记录误解与重做证据。
