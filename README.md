# Agent 工程全景 · Agent Engineering Panorama

版本 `19.14.1`。这是可运行的 HTML 教材、课程 JSON、Go 运行器和实验代码快照，不包含原稿生成器、PDF 或依赖包。课程数据已生成在 `interactive/data/book.json`；v18.9 新增内容可由 `source/` 和 `tools/integrate-v18.9.cjs` 重建，但旧版主线原稿仍不在本快照中。

Version `19.14.1`. This repository contains the HTML reader, generated course JSON, Go runner and lab source snapshot. It excludes the original manuscript generator, PDFs and dependency bundles. The v18.9 additions can be rebuilt from `source/` through `tools/integrate-v18.9.cjs`; the original earlier manuscript is not included.

本版覆盖六卷、55 章与 220 个专题；智能体工程围绕公司内部 PRD、各端代码与生产日志展开。

This edition contains six volumes, 55 chapters and 220 supplementary topics. The development-agent material centers on internal product requirements, client/server source code and production logs.

本版保留第 20 章的 Agent Workbench 可撤销上下文与能力证据分级，并新增 8 个 DeepSeek Harness / 得物 Agent ELI5 工程专题、16 篇得物原文书架及对应 Go 固定练习。移动端目录、桌面折叠回流和 320px 顶部栏也已完成交互回归。来源提交、文件哈希和“已实现/仅设计”边界见 `provenance/`、`source/` 与 `specs/`。

The material includes revocable context, capability evidence levels, DeepSeek Harness and Dewu Agent topics, original-source references and fixed Go exercises. Provenance, file hashes and implementation/design boundaries are documented in `provenance/`, `source/` and `specs/`. The latest platform-mechanism additions cover Computer Use, scheduling, recovery, business graphs and document agents; see the [coverage map](docs/spacex-platform-v19.13/coverage.md).

## 模型原理已合并 / Model foundations merged

原 `ml-learning-guide` 的 12 节主线和 48 节深入资料库现已并入本仓库：包括分步图解、模型机制、Python 编辑器、练习和参考答案。首页、侧栏及第 25–31 章都可进入。它们是主线与资料库两个层次，不是 60 个互不重复的主题。

The former model guide is now maintained here, including its 12-lesson route and 48-lesson library, diagrams, Python editor, exercises and solutions. Enter through the home page, sidebar or chapters 25–31. The route references the library; these are not 60 non-overlapping topics.

- [模型原理主线 / Model route](interactive/model-guide/index.html)
- [原理与 Python / Foundations and Python](interactive/model-guide/library.html)
- [运行、来源与记录迁移 / Runtime, attribution and record migration](interactive/model-guide/README.md)

合并验收与运行限制见[合并报告](docs/model-guide-merge/report.md)。Merge checks and runtime limits are documented in the [merge report](docs/model-guide-merge/report.md).

主教材的 275 个单元、Go 练习与记录保留。Python 首次执行需联网下载固定运行环境。旧站浏览器记录不能自动跨域迁移；旧仓库暂保留备份，后续内容在这里维护。

Existing textbook IDs, Go exercises and saved records are preserved. Python needs a network download on first execution. Browser records cannot migrate automatically across origins. The old repository remains a backup; future updates belong here.

## 本地运行 / Run locally

需要 Go 1.24+ 和 macOS（运行器使用 `sandbox-exec` 隔离学员代码）。在本目录运行：

Requires Go 1.24+ and macOS. The runner uses `sandbox-exec` to constrain submitted code. Run the following from the repository root:

```sh
cd runner && go test ./... && cd ..
./run-preview.sh
```

打开 <http://127.0.0.1:4173/>，并用 <http://127.0.0.1:4173/api/health> 核对版本与项目根目录。保持终端服务运行；直接打开 `index.html` 无法调用代码运行与验收接口。`labs/` 是运行器使用的实验源码，`interactive/labs/` 是浏览器可阅读的副本。

Open <http://127.0.0.1:4173/> and check <http://127.0.0.1:4173/api/health> for the running version and project root. Keep the preview service running. Opening `index.html` directly does not provide the code-execution or verification endpoints. The `interactive/labs/` directory is a generated reading copy of `labs/`.

本地代码执行器仅适合在可信电脑上个人使用。它没有面向公网部署的隔离保证；不要把服务绑定到公网上。其他操作系统应重新审计沙箱与进程限制后再使用。

The local runner is intended for personal use on a trusted computer. Its isolation is not designed for public hosting. Bind it to loopback; review sandbox and process limits separately before using other operating systems.

工程验收和原稿重建的现状见[交接文档](docs/manga-go-v18-handoff.md)。

See the [handoff notes](docs/manga-go-v18-handoff.md) for verification and manuscript reconstruction status.

当前阅读交互见 [v19.10 验收记录](docs/reader-v19.10/report.md)，蜜雪冰城虚构门店案例与全书检查见 [场景检查报告](docs/mixue-scenario/report.md)。

See the [reader verification record](docs/reader-v19.10/report.md) and [fictional store scenario audit](docs/mixue-scenario/report.md) for their respective checks.

门店案例贯穿订单与 MySQL 内容；内部研发 Agent 仍围绕 PRD、前后端源码及生产日志组织。配套项目位于 `labs/`，网页可读副本位于 `interactive/labs/`。

The fictional store scenario connects the order-service and MySQL material. The internal development agent uses requirements, frontend/backend code and production logs. `labs/` contains the lab sources; `interactive/labs/` contains generated browser-readable copies.

## 一封留在主页上的信 · A Note Left Here

有些账号像旧路标，曾经指向一段很长的路。后来路还在，路标却再也回不去了。

`suoutsky` 是我曾经使用过的账号，如今已经无法找回；`cristi1965` 是我现在继续写下去的名字。两个账号属于同一段创作轨迹，也共同见证了这个项目从最初的想法，走到今天的模样。

我把这段话留在这里，不是为了证明什么，只是想给那段丢失的登录、未能取回的旧日，留一个安静的位置。旧账号没有回来，但代码还可以继续生长，故事也还没有写完。

Some accounts are like old signposts. The road remains, but the sign is no longer within reach.

`suoutsky` was the account I once used, and I can no longer recover it. `cristi1965` is the name under which I continue this work today. They belong to the same creative path, carrying the memory of how this project began and how it keeps moving forward.

I leave this note here not as proof, but as a quiet place for something I lost: an old login, a former chapter, a door that would not open again. The account is gone, but the code can still grow, and the story is not finished.

