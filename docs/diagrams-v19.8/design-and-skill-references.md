# 图解与文章编排依据

## 视觉取向
沿用纸白#fafaf8、墨色#1c2423、品牌青绿#0f766e、细边框#e3e7e4。图标题、元信息、操作区分层；视图使用紧凑分段控件；比例使用次级文字按钮。画布默认保留文字尺寸，可横向滚动，440px/手机360px内纵向查看；避免长图把正文撑成海报。放大视图保留整体操作、键盘与焦点归还。没有位图生成或远端渲染依赖。

## 查看的外部技能

- [JimLiu/baoyu-skills](https://github.com/JimLiu/baoyu-skills)：检查了 article-illustrator 和 format-markdown。前者要求位图后端，与本次明确的库渲染偏好不符，因此没有使用其图片生成工作流；后者限定格式整理、不重写内容，不能替代本次语境修订。没有安装插件、运行发布脚本或配置账号。
- [Textbook-Writer-Skills](https://github.com/cabbage2000-lab/textbook-writer-skills)：查看 textbook-chapter 与 [writing-style](https://github.com/cabbage2000-lab/textbook-writer-skills/blob/main/skills/textbook-chapter/references/writing-style.md)，参考单线叙事、图文分工、先动机后机制、一段一个新概念的编辑原则。现有章节结构已由用户确定，本轮不启动新书规划流程或复制其固定标题。
- [Mermaid sequenceDiagram](https://mermaid.js.org/syntax/sequenceDiagram.html)：参与者横向排列、消息按上下先后；分支alt、循环loop、并行par。保留作者源文件在figures/sequences-v19.8/。
- [Dagre layout](https://github.com/dagrejs/dagre/wiki)：134机制图统一LR。状态、结构和数据图不伪装成调用时序。

本轮是参照这些公开方法修订现有书与交互，并未宣称完整运行两套技能全部流程。
