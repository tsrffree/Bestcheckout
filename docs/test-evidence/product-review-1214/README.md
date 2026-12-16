# Product 版式反查｜本地评审
基线 18a9b13。打开 index.html 查看设计师操作单。双页型共 14 份，桌面上排目标、下排试搭；390 图片仅为目标。试搭从 Default Offer 开始，不是逐像素复刻或已分发证明。原有目标页只用作对照。未改正式 PRD。

## M1 / M3 证据与建议
- A 公开能力：商品、价格、媒体、面板样式、组件树和显隐。B 模板能力：Product layout。14 个目标均使用共用 Product，未发现非空 section custom_css。未把试搭中不可读取的控件计入“覆盖率”。
- C（需核实正式编辑器）：`online-store/js/app.js` 的 offerContentMaxPx 优先读 `offer-library.js` 的 contentWidthFor。Default 沿用主题，Tall 600、Small 960、TSL One 880，其余四套 760px。面板宽度不等于页面版心。800px 宽的桌面截图无法证明 880/960px 的版心相同。优先确认平台已有页级设置或允许差异，不修改全局主题。
- D（专属样式）：TSL One 在 `offer-library.js` 标记 tsl_one_role，app.js 设置 24px 桌面内边距，`checkout-offer-product.js` 的 data-tsl-one 选择器控制图文高度、勾选、进度及按钮。设计不可直接生成。建议先接受标准组件外观，必须保留的细节再评估通用化。
- D（历史数据路径）：`legacyTrustBlock` 与 `benefitRowsHtml` 依赖非 inline 的旧 trust 块；新增 Text 会被设为 inline。TSL Two/Bold Warning 的勾选权益行不应承诺由普通 Text 自动生成。可先用普通文本，以真实交易规则复核静态优惠承诺。
- Tall/VSL One：图片、封面和播放未证明等价，不以测试素材认定缺少上传能力。Small 的采集字段无差异不代表全页通过。Classic 仍有换行、位置及圆角差异，需手调后复验。未证实 E 类必须新增能力，不要求研发写模板专属分支。

### 侧图面板实测差异（目标 → 从 Default Offer 试搭）
Upsell 和 Downsell 均执行。TSL Two 每页 76 次字段修改，Bold Warning 每页 133 次，均已将 Text 拖到 Accept 前。四页实测内容宽度 760 → 800px；TSL Two 商品卡高 436 → 353px，Bold Warning 325 → 289px。Bold Warning 主图高 Upsell 1103 → 1163px、Downsell 495 → 522px。先对齐版心，再复查富文本强调、段落间距和权益行，不将高度差直接转为固定高度要求。

## M2 / M4 / M5
`baseline.json` 与 `integrated.json`：Upsell 常规、卡片1、卡片2的正常/移动及两种面板 280px 情况，6 组各 8 行。基线 6 行出现溢出，含 1 行短规格重复对照。修复后 0 行溢出；8 行不能代表三轴长规格。普通、精简、长按钮、订阅及全部可新增块覆盖，不代表长描述、遮挡或全部交互通过。

卡片1在实际内容宽度 ≤300px 时改纵排，保持数据结构。TSL One 新模板图文枚举改为 Middle center，不迁移历史草稿。Decline 的 Include decline in panel 仅卡片2可见。

本地 18876 模板管理 / 页面管理走原生嵌入编辑器，18875 的 editObject=template 仅模拟展示上下文，生产端必须复用真实编辑对象。列表入口联验屏蔽了外部 CDN，未验证外部样式加载；中台未接入真实保存发布。使用临时命名草稿核对保存、重载及商家端继承。模板默认入口与独立 Page 的演示对照均以常规起步。M7 删除重加未处理，勿在商家试用时通过删除 Product 换版。

复测：本地启动两端，设置 PLAYWRIGHT_CORE 指向 playwright-core 后分别运行 `node docs/test-evidence/m2-product-1214.cjs integrated` 和 `node docs/test-evidence/m5-product-context-1214.cjs`。需要 Chrome。移动端使用编辑器的 390px 设备模式。
