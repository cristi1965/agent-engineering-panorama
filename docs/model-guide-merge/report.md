# 模型教材合并结果

维护入口：Agent 工程全景 19.14.0。合并固定来源及文件摘要见 source/model-guide-import.json。

- 12 节主线和 48 节深入资料库整体迁入 interactive/model-guide/，包含源码 JSON、构建脚本、编辑器、固定 Python 运行器、练习与答案；两层内容有交叉，不计作 60 个独立主题。
- 既有第 25–31 章保留 Agent 工程选型内容，提供到详细原理模块的入口。首页、侧栏也有入口，四个模块 HTML 均提供返回主教材和切换主线/资料库导航。
- 两种存储键与练习 ID 保留；换浏览器 origin 不会自动迁移记录，旧站仍可导出。旧仓库保留备份，不删除。
- 两个单文件 HTML 是生成的离线阅读产物，不是另外维护两套课程。Python 首次执行仍依赖网络，不声称全离线运行。

## 验证

- 主线：12 节×4 宽度；24 道题错误/正确反馈、笔记、数值实验边界、手机目录、深链接及损坏存储检查通过。
- 资料库：48 节×手机/桌面，96 个编辑器、小测、步骤、范围筛选、搜索及笔记通过。
- 合并入口：1440/390/320 宽度；首页、模型章节入口；四个 HTML 返回导航；无溢出与页面报错。
- 原教材：275 单元×4 视图检查通过，未改 book.json 与 Go 题目、runner。
- 本机 Python：48 个起始版本失败符合预期，48 个参考答案通过固定断言。
- 浏览器 Python：首次下载 Pyodide 超时，未通过。此环境下应使用本机 Python，或在网络可达后重试；未改原有限时与错误反馈。

## 两轮审查

第一轮发现 library 两页省略 body 标签，导航注入静默失败；改成同时支持显式/隐式 body。第二轮确认四个 HTML 的导航、来源说明、运行边界与主教材入口无实际缺陷。审查为源码审查，浏览器验证单独记录。

## 再生成

python3 interactive/model-guide/scripts/build-course.py
python3 interactive/model-guide/scripts/build-mainline.py
node tools/merge-model-guide.cjs

保留课程 JSON 为原理内容源。完整上游源码逐行校验需 ML_SOURCE_ROOT 指向固定提交，不把历史通过记录当成本轮证据。
