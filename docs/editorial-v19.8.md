# Editorial coherence v19.8

本轮新增 `tools/editorial-coherence-v19.8.cjs`，导出 `applyEditorialCoherence(book)`。这是 source-only editorial pass：不写 `interactive/data/book.json`，不改 integrator。

## 审计与改动

- 当前书稿审计到 275 个 units。旧泛句 `这一页要处理什么`、`这一页的关键` 仅出现在 SQL roots 32–46 的 authored dialogue/closing；补丁逐章替换这些 stems。
- SQL roots 32–46 的 dialogue 长度保持原契约：root 32 为 4 turns，其余 14 个 root 为 2 turns。新问题和回答均按本页真实 SQL 机制撰写，每 turn Unicode 字符数不超过 65。
- SQL34 的 article lead、首节两段和 result 现在明确落到代码样本：Ana 对应 101/102 产生两行，Bo 对应 103 产生一行，Cy 没有匹配但 LEFT JOIN 保留一行，右侧字段为 NULL，排序后共四行。
- closing 统一改为可迁移的机制原因，避免把未在本页建立的结果当作前提。
- `sqlVideoPart` 及 155 个 SQL 视频 supplement 未改；exercise、answer、ID、route 和 interactive 内容也未改。视频内容如需 editorial 调整，留待后续 approval。

## 验证边界

工具必须由后续 source integration 显式调用，本轮不生成或覆盖 book.json。运行时会检查章节存在、dialogue 长度不变和 turn 长度上限；只处理 SQL roots 32–46 及 SQL34 article/sqlLesson，不做全书宽泛改写。
