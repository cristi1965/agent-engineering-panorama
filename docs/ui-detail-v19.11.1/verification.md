# 全局UI细节检查 · 19.11.1

修正共用入口栏贴边、吸顶定位遮挡、折叠卡片焦点裁切，以及select缺少焦点提示。手机入口只显示短标签，副标题在桌面保留。场景说明改为默认折叠，SQL/门店正文保留上下文；其他主题将既有门店练习说明移到练习区。兼容字段仍可展开查看。

本次是全局共用组件与275路由的呈现检查，未逐字重核正文技术事实。book.json和练习契约没有改动。

## 真实验证输出

`node tools/verify-ui-detail-v19.11.1.cjs`

```text
PASS UI details: 5 widths × 2 themes, tab safe insets, sticky header clearance, no overflow/errors, dev/store context placement, compact disclosure and keyboard expansion.
```

`node tools/verify-all-pages-v19.cjs`

```text
PASS 275 routes × 3 true tabs + all-expanded (1100 states), 390px: panel isolation, complete dialogue, reference visibility, restricted wording, no overflow/page errors
```

`node tools/verify-reader-v19.3-ui.cjs`

```text
PASS 5 widths x 2 themes: outline, route retention, focus, code clipboard, toast contrast, mobile menu/Escape, no overflow/page errors
```

`node tools/verify-continuous-reading-v19.10.cjs`

```text
PASS continuous articles: 1440/390/320; all sections visible by default and after outline/search/tab navigation; no section pager; route/focus preserved; no overflow/page errors
```

截图：article/sql × 1440/390 × light/dark；覆盖切换栏、场景说明位置和折叠状态。
