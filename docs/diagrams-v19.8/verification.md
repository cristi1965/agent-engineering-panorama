# 横向图解、视觉与语境修订 v19.8

## 已交付

- 134张机制图统一 Dagre LR 横向布局；120个正文页全部覆盖。
- 14种Agent模式加恢复、上下文压缩，共16个真实 Mermaid 时序视图；参与者横向排列，消息按上下顺序。保留 alt/loop/par 分支或循环，不把状态图伪装成调用过程。
- 库固定为本地 Dagre1.1.5、Mermaid10.9.3，保留MIT许可证与来源。网页动态SVG渲染，不生成位图、不调用远程渲染服务。
- 图标题、元信息、控件分层：参与者/消息或节点/路径数随视图同步；时序/横向切换、整图/原字号、放大窗口、缩放、横向/纵向滚动及键盘焦点。
- 纸白与墨色，青绿用于强调，细线与低饱和边框；图内滚动不撑长页面。图默认保留字号，宽屏适度缩放至不低于80%；手机可横移或展开，整图模式需要切回原字号读细字。
- 3处旧正文步骤列表、5处架构导航改为连续横排；旧visual-map在现有120正文中不渲染，155SQL视频页也没有残留纵向机制图。
- 275单元扫描突兀套话，修订SQL32–46共15章的对话/结语/验收表述，保持每单元原对话句数、总586句与65字符上限。
- SQL34明确样本关系：Ana的101/102、Bo的103、Cy无订单，再解释LEFT JOIN扩行与NULL。不是把具体结果硬写为通用结论。
- 103个涉及共享customers/orders样本的SQL视频页在展示层补“例子从哪里来”及可展开样本，按涉及积分/商品明细补充相关前置；155页底层数据完全不变。
- 全书扫描清除“这一页要处理什么”“这一页的关键”模板共性问题，不声称自动扫描证明了275篇每一句都无语义问题。深度人工审读覆盖SQL主章和16时序图；既有其他篇章保留原文。

## 回归结果（原始日志）

- [verify-horizontal-v19.8.cjs](verify-horizontal-v19.8.cjs.log)：134LR/16时序源码解析与浏览器渲染；275路由390px无溢出/错误；1440/390/320双主题，文字与背景区分，切换、放大、缩放显示值与实际比例一致、Escape/焦点、SQL样本提示。
- [verify-all-pages-v19.cjs](verify-all-pages-v19.cjs.log)：275路由标题、对话数量、禁用词、来源、追问，无溢出/页面异常。
- [verify-reader-v19.3-ui.cjs](verify-reader-v19.3-ui.cjs.log)：5宽度×2主题，目录、路由、焦点、剪贴板、toast与手机菜单。
- [verify-reader-v19.4-ui.cjs](verify-reader-v19.4-ui.cjs.log)：来源去重、冗余流程收口、快速跳转、追问、目录筛选、编辑器、草稿、高亮。
- [verify-reader-v19.5-ui.cjs](verify-reader-v19.5-ui.cjs.log)：120正文路线、双视图、页脚顺序及持久化。
- [verify-reader-ui-v18.9.cjs](verify-reader-ui-v18.9.cjs.log)：正文/问题/代码/答案/草稿及旧版本记录迁移。
- [verify-diagrams-v19.7.cjs](verify-diagrams197.log)：既有134SVG/14模式交互与菱形端点；旧校验先切横向视图再检查图节点，宽度检查改为画布边界，允许图内横滚。
- [verify-pi-v19.6.cjs](verify-pi-v19.6.cjs.log)：Pi对照8区块与来源。
- [verify-dialogue-v18.9.cjs](verify-dialogue.log)：55主章220专题586句，最长60字符。
- [verify-content-v19.5.cjs](verify-content.log)：275ID、41Go练习判分文件哈希、155SQL视频数据、4Lab49镜像文件不变。
- [verify-reader-v19.2.cjs](verify-reader.log)：目录12能力模块加项目与275唯一ID。
- [runner go test](verify-runner.log)：通过（缓存）。
- [父仓库校验](verify-parent.log)：通过。
- [可重复生成](build.log)：连续integrate相同数据SHA256。

## 独立审查关闭的问题

1. 模型/worker直接写状态的图示：改为向协调器提交候选，由受控入口写入。
2. 压缩图缺少并发语义：补源版本与投影版本CAS，摘要+活动指针同事务，冲突中止、写入失败回滚。
3. 深浅主题参与者文字：背景样式仅作用rect.actor，文字和tspan独立使用正文色。
4. 放大后切图比例显示与实际不一致：图就绪/视图切换后重新应用当前比例，并增加断言。
5. 横向视图标题仍标时序：切换时同步类型和计数。

两位独立浏览器审查者检查了SQL34、SQL视频24、压缩及Routing桌面/手机实页与截图；自动检查覆盖全部路由，人工视觉检查为代表页面，不宣称逐图人工审完134张。

## 文件与来源

新增源：tools/sequences-v19.8.cjs、horizontal-diagrams-v19.8.cjs、editorial-coherence-v19.8.cjs、verify-horizontal-v19.8.cjs；构建接入integrate-v18.9.cjs。UI修改diagrams.js、reader-ui.css、app.js、index.html（缓存19.8.0）；book.json只由构建生成。时序源码与Markdown成对保存figures/sequences-v19.8/。

[外部技能与设计依据](design-and-skill-references.md)；[文字审读记录](../editorial-v19.8.md)。未安装baoyu/textbook插件、未运行其完整新书生成或图片生成流程。

## 截图

- [桌面Routing](routing-native-1440.png)、[手机Routing](routing-native-390.png)、[桌面放大窗口](routing-modal-1440.png)
- [SQL34桌面全文](sql34-1440.png)、[SQL34手机全文](sql34-390.png)、[SQL24手机](sql024-390.png)
