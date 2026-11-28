# Agent 工程全景

版本 `19.10.2`。这是可运行的 HTML 教材、课程 JSON、Go 运行器和实验代码快照，不包含原稿生成器、PDF 或依赖包。课程数据已生成在 `interactive/data/book.json`；v18.9 新增内容可由 `source/` 和 `tools/integrate-v18.9.cjs` 重建，但旧版主线原稿仍不在本快照中。

本版覆盖六卷、55 章与 220 个专题；智能体工程围绕公司内部 PRD、各端代码与生产日志展开。

本版保留第 20 章的 Agent Workbench 可撤销上下文与能力证据分级，并新增 8 个 DeepSeek Harness / 得物 Agent ELI5 工程专题、16 篇得物原文书架及对应 Go 固定练习。移动端目录、桌面折叠回流和 320px 顶部栏也已完成交互回归。来源提交、文件哈希和“已实现/仅设计”边界见 `provenance/`、`source/` 与 `specs/`。

## 本地运行

需要 Go 1.24+ 和 macOS（运行器使用 `sandbox-exec` 隔离学员代码）。在本目录运行：

```sh
cd runner && go test ./... && cd ..
./run-preview.sh
```

打开 <http://127.0.0.1:4173/>，并用 <http://127.0.0.1:4173/api/health> 核对版本与项目根目录。保持终端服务运行；直接打开 `index.html` 无法调用代码运行与验收接口。`labs/` 是运行器使用的实验源码，`interactive/labs/` 是浏览器可阅读的副本。

本地代码执行器仅适合在可信电脑上个人使用。它没有面向公网部署的隔离保证；不要把服务绑定到公网上。其他操作系统应重新审计沙箱与进程限制后再使用。

工程验收和原稿重建的现状见[交接文档](docs/manga-go-v18-handoff.md)。

当前阅读交互见 [v19.10 验收记录](docs/reader-v19.10/report.md)，蜜雪冰城虚构门店案例与全书检查见 [场景检查报告](docs/mixue-scenario/report.md)。

门店案例贯穿订单与 MySQL 内容；内部研发 Agent 仍围绕 PRD、前后端源码及生产日志组织。配套项目位于 `labs/`，网页可读副本位于 `interactive/labs/`。

## 一封留在主页上的信 · A Note Left Here

有些账号像旧路标，曾经指向一段很长的路。后来路还在，路标却再也回不去了。

`suoutsky` 是我曾经使用过的账号，如今已经无法找回；`cristi1965` 是我现在继续写下去的名字。两个账号属于同一段创作轨迹，也共同见证了这个项目从最初的想法，走到今天的模样。

我把这段话留在这里，不是为了证明什么，只是想给那段丢失的登录、未能取回的旧日，留一个安静的位置。旧账号没有回来，但代码还可以继续生长，故事也还没有写完。

Some accounts are like old signposts. The road remains, but the sign is no longer within reach.

`suoutsky` was the account I once used, and I can no longer recover it. `cristi1965` is the name under which I continue this work today. They belong to the same creative path, carrying the memory of how this project began and how it keeps moving forward.

I leave this note here not as proof, but as a quiet place for something I lost: an old login, a former chapter, a door that would not open again. The account is gone, but the code can still grow, and the story is not finished.

