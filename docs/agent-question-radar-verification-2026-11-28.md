# 问题清单验证记录

日期：2026-11-28。

本次交付为独立审阅清单，尚未把 180 题批量插入教材正文。未改 book.json、构建链路、练习、ID 或运行器契约。

- 30 个去重视频入口；证据来自搜索索引，未观看音视频，部分标题简写。直开抽查 3 页没有可读正文，不宣称正文核验完成。
- 15 类、180 个独立编号的工程追问，均为重新组织的问题，不声称是视频逐字原问题。
- 15 个教材核对入口均对应现有单元 ID；这不代表各题已被对应章节深入覆盖。
- 浏览器实际检查通过：15 个分类、180 个问题；筛选、全部展开、本地勾选及刷新恢复；1440/390/320 无横向溢出、无页面脚本错误。
- 仓库规范检查实际输出：PASS illustrated-book-pipeline / Checked 1 skill(s)。
- 原教材服务已启动：http://127.0.0.1:4173/ 。

实际浏览器输出：

```
PASS 15 categories / 180 questions; filter, expand, saved checks; 1440/390/320 no overflow or page errors
PASS 30 unique source URLs; all 15 chapter links resolve to existing unit IDs
```

未运行教材全量回归与 Go 测试：本次只新增审阅资料及独立 HTML，不涉及教材渲染和运行器实现。截图保存在 /tmp/agent-radar-1440.png、/tmp/agent-radar-390.png、/tmp/agent-radar-320.png。

## 跨平台补强（同日追加）

- 保留原 Q001–Q180、15 类目录和本地勾选 key；新增 Q181–Q233，共 53 个深化追问，每题附主题来源、关联旧题和核对产物。
- 来源总计 59：抖音 30、牛客 13、知乎 6、Reddit 10。知乎部分直开 403，只能使用搜索索引；牛客含个人回忆与合集；Reddit 为讨论线索，不作为效果、公司要求或发生率证据。
- 新增 tools/enrich-question-radar.cjs、tools/question-radar-reddit.cjs、tools/render-question-radar.cjs；来源与问题生成到既有 JSON/Markdown/独立审阅 HTML。
- 生成两次 SHA256 一致；233 题无重复编号或完全重复文本；59 个来源 URL 无完全重复；全部章节 ID、来源 ID 和关联旧题 ID 有效。
- 实测 1440/390/320：仅本轮 53 题筛选、关键词、关联旧题展开、勾选持久化、无横向溢出和脚本错误，全部通过。
- 根目录规范验证 PASS。未修改教材 book.json、章节构建链路或 Go 运行器，因此未重跑全书与 Go 测试。

实际输出：

```
PASS 233 unique questions / 59 sources / 53 additions; all chapter/source/related IDs valid; 1440/390/320 filter, new-only, old-question links, persisted checks, no overflow/page errors
PASS repeat generation identical; all related question references valid
PASS illustrated-book-pipeline
Checked 1 skill(s)
```
