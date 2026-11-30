# 机制图动态呈现 · 19.11.0

全书检查覆盖275个单元、135张机制图（78流程、27数据、17结构、13状态），其中16张另有时序视图。此次是图解呈现及交互检查，不代表对全部正文事实重新核查。

118张流程/数据/状态图共用沿线移动标记；每次只走一条真实连线，唯一后继可继续，分支由读者选，循环有步数上限。上一/下一节点用于逐点阅读，和路线演示分别标注。17张结构图只突出关联。16张含条件、并行、循环的时序图保留准确条件框，不冒充真实执行记录；切换横向流程可演示单条路线。

暂停、重来、三档速度、减少动态效果、后台/离屏/切页停止均支持。展开弹窗前停止背景图，关闭时清理弹窗状态。连续正文、ID、练习、历史进度、来源和聊天气泡契约不变，book.json未修改。

视觉采用纸白/深石板表面，流程青绿、数据蓝、状态紫、结构暖金，细线与柔和底色；手机横向浏览及放大入口保留。参考用户提供的抖音机制动画的稳定构图和信息移动方式，不复制其素材。

## 真实验证输出

### node tools/verify-motion-v19.11.cjs

```text
PASS motion: single-edge movement, pause cleanup, modal/background isolation, offscreen stop, branch stop/choice, restart, reduced motion, cycle cap, relationship semantics; 3 widths × 2 themes, zero overflow/pageerror.
```

### node tools/verify-all-pages-v19.cjs

```text
PASS 275 routes × 3 true tabs + all-expanded (1100 states), 390px: panel isolation, complete dialogue, reference visibility, restricted wording, no overflow/page errors
```

### node tools/verify-horizontal-v19.8.cjs

```text
PASS v19.8: 135 LR diagrams / 16 Mermaid sequence views syntax + browser rendering; all275routes 390px no overflow or errors; 1440/390/320 x light/dark view switches, actor contrast, node keyboard, fit/native, modal zoom/Escape/focus; generic SQL dialogue stems removed
```

### node tools/verify-reader-v19.3-ui.cjs

```text
PASS 5 widths x 2 themes: outline, route retention, focus, code clipboard, toast contrast, mobile menu/Escape, no overflow/page errors
```

### node tools/verify-continuous-reading-v19.10.cjs

```text
PASS continuous articles: 1440/390/320; all sections visible by default and after outline/search/tab navigation; no section pager; route/focus preserved; no overflow/page errors
```

## 截图

- 桌面浅色/深色：card-1440-light.png、card-1440-dark.png
- 手机浅色/深色：card-390-light.png、card-390-dark.png
- 真实连线播放中：in-motion-1440.png

无需生成图片或视频；截图只用来记录呈现，实际图为可交互SVG。
