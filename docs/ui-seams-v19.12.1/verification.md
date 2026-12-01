# UI边界复查 · 19.12.1

截图里的直线来自标题底边与圆角切换栏顶边重合。移除标题底边，保留24px标题/入口间距；不靠遮盖或负margin处理。顶部章节标识为上一篇/下一篇预留空间，<=420px将文章导航放独立行。统一面板首尾外边距，避免第一张卡片重复叠加间距。

检查范围：全275路由 × 正文/练习/问答/全文浏览；5宽度双主题既有交互；用户截图对应专题在4宽度双主题4视图逐状态截图，检查章节标识与导航文字碰撞。截图人工查看桌面/手机练习态，确认圆角外无直线、标题与切换栏分开。没有修改正文与数据契约。

## 输出

`node tools/verify-ui-seams-v19.12.1.cjs`

```text
PASS UI seams: no duplicate header rule, >=20px header/tab separation; 5 widths × 2 themes, tab safe insets, sticky header clearance, no overflow/errors, dev/store context placement, compact disclosure and keyboard expansion.
```

`node tools/verify-ui-gallery-v19.12.1.cjs`

```text
PASS screenshot route: 4 widths × 2 themes × 4 views, no chapter marker/navigation collision, no overflow or pageerrors.
```

`node tools/verify-all-pages-v19.cjs`

```text
PASS 275 routes × 3 true tabs + all-expanded (1100 states), 390px: panel isolation, complete dialogue, reference visibility, restricted wording, no overflow/page errors
```

`node tools/verify-reader-v19.3-ui.cjs`

```text
PASS 5 widths x 2 themes: outline, route retention, focus, code clipboard, toast contrast, mobile menu/Escape, no overflow/page errors
```

