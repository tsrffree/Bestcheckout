# Product text regression, 2026-12-10

从隔离工作树根目录运行. 先启动该工作树的静态服务. 需要 Node.js, Google Chrome 和 `playwright-core`. 如果依赖不在 Node 的模块搜索路径, 用 `PLAYWRIGHT_CORE` 指向本机已有的模块目录.

```sh
export BC_BASE=http://127.0.0.1:18986
# Optional: export PLAYWRIGHT_CORE=/path/to/node_modules/playwright-core
node docs/test-evidence/product-blocks-preview.cjs &&
node docs/test-evidence/product-text-merge.cjs
```

- 实测: 两个命令均退出 0. 第一个在默认 Upsell 编辑器实际添加 6 种块. Text 通过唯一的 `trust` 入口新增, 空块输入 `Product preview QA` 后在预览出现.
- 第二个在 1440x960 窗口对照 7 套的 Upsell 和 Downsell. 执行 14 次独立页面检查, 核实产品树节点和预览已加载, 再检查文本 DOM, 所属列, 字号, 颜色和相对位置/尺寸(容差 1 CSS px). TSL One 预期 0 个匹配的文本块. 期望值从原测试的改前样本归档, 两方向样本一致后去重. 运行时不生成或刷新期望值, 不依赖临时目录.
- VSL One 两方向各验证两个既有 Text 行, 一个可添加入口, 新增后变为三行. 输入独有文本并改为大写样式, 绑定后预览替换为资源文案, 解绑后恢复手输文本. [文本配置和预览](product-text-evidence/vsl-one-text.png), [唯一添加入口](product-text-evidence/single-entry.png).
- 旧格式兼容: 在独立浏览器上下文中装入含 `kind=text` 的 Small Upsell 本地草稿, 从编辑器打开并修改旧块, 桌面和移动预览都显示新值.
- 负控: 单独运行 `node -e "require('./docs/test-evidence/product-text-expected.json').tall[0].html='NEGATIVE CONTROL'; require('./docs/test-evidence/product-text-merge.cjs')"` 时, 首个 `tall/upsell/0 html` 断言实际失败, 退出 1. 此命令只改内存中的期望值. 两个常规命令才应退出 0.
- 范围仅限本地编辑器, 未测线上保存或发布.
