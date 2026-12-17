/* i18n: orders + customers */
window.I18N.extend({
  // ===================== ORDERS =====================
  // ---- page title ----
  "Orders": "订单",
  "Simulation": "模拟订单",
  "Tip": "小费",
  "Simulate refund": "模拟退款",
  "Available to refund": "剩余可退",
  "Abandoned checkouts": "未完成结账",
  "Abandoned checkout": "未完成结账",
  "Open": "未完成",
  "Recoverable": "可挽回",
  "No contact": "无联系方式",
  "Phone only": "仅有手机号",
  "This abandoned checkout has a phone number only. Copy the recovery link instead.": "此弃单只有手机号。请改为复制恢复链接。",
  "Recovered": "已挽回",
  "Expired": "已过期",
  "Last step": "停留步骤",
  "Abandoned": "已弃单",
  "Recovery": "挽回",
  "Email status": "邮件状态",
  "Region": "地区",
  "Recovery status": "挽回状态",
  "Total price": "总价",
  "Sent": "已发送",
  "Not sent": "未发送",
  "Scheduled": "已排期",
  "Cart recovery email scheduled": "弃单挽回邮件已排期",
  "Cart recovery email canceled": "弃单挽回邮件已取消",
  "Cancel email": "取消邮件",
  "Recovery email canceled": "已取消挽回邮件",
  "Not recovered": "未挽回",
  "No abandoned checkouts match these filters.": "没有符合筛选条件的弃单。",
  "Abandoned checkout recovered": "弃单已挽回",
  "You can view the order": "可以查看订单",
  "Cart recovery email sent": "弃单挽回邮件已发送",
  "Cart recovery email not sent": "弃单挽回邮件未发送",
  "A checkout was completed before the email was sent.": "结账在邮件发出前已经完成。",
  "The abandoned checkout email is turned off.": "Abandon Checkout 邮件未开启。",
  "The items in this checkout are no longer available.": "商品都已不可购买。",
  "Unlisted": "已下架",
  "Deleted": "已删除",
  "Contact customer": "联系客户",
  "No email provided": "未提供邮箱",
  "Print": "打印",
  "Checkout summary": "结账摘要",
  "Checkout details": "结账明细",
  "From Hosted Checkout": "来自 Hosted Checkout",
  "Discount": "折扣",
  "Subtotal": "小计",
  "Shipping": "运费",
  "Estimated tax": "预估税费",
  "To be paid by customer": "买家待付",
  "To be paid": "待支付",
  "Add a note to this checkout": "给这笔结账添加备注",
  "Contact information": "联系信息",
  "No account": "无账户",
  "Billing address": "账单地址",
  "Same as shipping address": "与收货地址相同",
  "Marketing subscriptions": "营销订阅",
  "Subscribed": "已订阅",
  "Not subscribed": "未订阅",
  "1 order": "1 笔订单",
  "No shipping address": "无收货地址",
  "Note saved": "备注已保存",
  "Note updated": "备注已更新",
  "Email copied": "邮箱已复制",
  "Could not copy": "无法复制",
  "Ready to send": "可发送",
  "Reminder sent": "已发送提醒",
  "Send recovery email": "发送挽回邮件",
  "Copy recovery link": "复制恢复链接",
  "Open recovery page": "打开恢复页",
  "Recovery email sent": "挽回邮件已发送",
  "Recovery link copied": "恢复链接已复制",
  "Abandoned checkout reminder": "未完成结账提醒",
  "Marketing emails": "营销邮件",
  "Timeline": "时间线",

  // ---- list tabs (data.js TABS) ----
  "All": "全部",
  "To Pay": "待付款",
  "To Ship": "待发货",
  "Shipped": "已发货",
  "Awaiting Review": "待评价",
  "Archived": "已归档",
  "Refund": "退款",
  "Cancel": "取消",

  // ---- keyword-type select (data.js KEYWORD_OPTIONS) ----
  "Order number": "订单号",
  "Receiver": "收货人",
  "Email": "邮箱",
  "Phone": "电话",
  "Country/Region": "国家/地区",
  "Product name": "商品名称",
  "Product SPU": "商品 SPU",
  "Product SKU": "商品 SKU",
  "Product barcode": "商品条码",
  "Product ID": "商品 ID",
  "Variant ID": "款式 ID",
  "User": "用户",

  // ---- time-type select (data.js TIME_OPTIONS) ----
  "Creation time": "创建时间",
  "Payment time": "付款时间",
  "Fulfillment time": "发货时间",

  // ---- filter bar ----
  "Search": "搜索",
  "Clear": "清除",
  "Total range": "金额区间",
  "Min": "最小值",
  "Max": "最大值",
  "to": "至",
  "Apply": "应用",

  // ---- list table headers ----
  "Order date": "订单日期",
  "Shipping address": "收货地址",
  "Total": "合计",
  "Order status": "订单状态",
  "Payment status": "付款状态",
  "Payment method": "付款方式",
  "Fulfillment status": "发货状态",
  "Action": "操作",
  "No orders match these filters.": "没有符合筛选条件的订单。",
  "Channel": "渠道",
  "Source": "来源",
  "Shopify write-back": "Shopify 回写",
  "Checkout source": "下单来源",
  "Shopify status": "Shopify 状态",
  "Shopify sync status": "Shopify 同步状态",
  "Shopify order sync": "Shopify 订单同步",
  "Paid BestCheckout orders are automatically created in Shopify. Fulfillment is managed there. Refunds are issued in BestCheckout because payment is captured here.": "BestCheckout 的已付款订单会自动创建到 Shopify。发货请在 Shopify 中处理。退款在 BestCheckout 发起，因为收款发生在这里。",
  "Fulfillment is managed in Shopify. Refunds are issued in BestCheckout because payment is captured here.": "发货请在 Shopify 中处理。退款在 BestCheckout 发起，因为收款发生在这里。",
  "Review order": "查看订单",
  "Review sync": "检查同步",
  "View in Shopify": "在 Shopify 中查看订单",
  "BestCheckout details": "BestCheckout 订单详情",
  "Order source": "下单来源",
  "Shopify order": "Shopify 订单",
  "Fulfillment": "发货",
  "Managed in Shopify": "在 Shopify 中处理",
  "Issued in BestCheckout": "在 BestCheckout 发起",
  "Not recorded on this billing history": "此账单历史不记录履约信息",
  "In Shopify": "已进入 Shopify",
  "Sending to Shopify": "正在同步到 Shopify",
  "Syncing": "同步中",
  "Needs attention": "需处理",
  "Sync after payment": "付款后同步",
  "Created in Shopify": "已在 Shopify 创建",
  "Review": "查看",
  "Retry sync": "重新同步",

  // ---- order status / payment status / fulfillment pills ----
  "To pay": "待付款",
  "To ship": "待发货",
  "Refunded": "已退款",
  "Canceled": "已取消",
  "Done": "完成",
  "Paid": "已付款",
  "Unpaid": "未付款",
  "Fulfilled": "已发货",
  "Unfulfilled": "未发货",

  // ---- inline order source tags ----
  "Bundle": "套装",
  "Subscription": "订阅",
  "View contract": "查看合约",
  "BestCheckout": "BestCheckout",
  "Online store": "在线商店",
  "synced": "已同步",
  "pending": "待处理",
  "failed": "失败",

  // ---- detail header actions ----
  "Verify order": "核销订单",
  "Shipping": "配送",
  "Edit shipping address": "编辑收货地址",
  "Copied": "已复制",

  // ---- detail card titles ----
  "Product": "商品",
  "Amount": "金额",
  "BestCheckout checkout": "BestCheckout 结账",
  "Checkout page": "结账页",
  "Buyer entry": "买家入口",
  "Checkout session": "结账会话",
  "Attribution": "归因",
  "Post-purchase offer": "后购优惠",
  "No offer shown": "未展示优惠",
  "Subscription managed": "由订阅合约管理",
  "Subscription renewal": "订阅续费",
  "Subscription renewal automation": "订阅续费自动扣款",
  "Subscription · Core flow": "订阅 · 核心流程",
  "Standard checkout · v3": "标准结账页 · v3",
  "Subscription checkout · v4": "订阅结账页 · v4",
  "Recurring charge · no checkout page": "周期扣款 · 无结账页",
  "Subscription contract": "订阅合约",
  "Paid social · US": "付费社媒 · 美国",
  "US paid social · Core flow": "美国付费社媒 · 核心流程",
  "Not shown on renewal": "续费订单不展示",
  "Existing subscriber": "现有订阅用户",
  "Shopify cart redirect": "Shopify 购物车跳转",
  "Payment": "支付",
  "Captured": "已扣款",
  "Not paid": "未付款",
  "Processor": "处理器",
  "Transaction reference": "交易参考",
  "Captured at": "扣款时间",
  "Risk check": "风控检查",
  "Standard review passed": "常规风控已通过",
  "Subscription charge confirmed": "订阅扣款已确认",
  "Not evaluated": "未评估",
  "Fully refunded": "已全额退款",
  "Partially refunded": "已部分退款",
  "Subscription selected at checkout": "结账时已选择订阅",
  "Awaiting successful payment": "等待支付成功",
  "Order canceled before payment": "付款前已取消订单",
  "no subscription contract was created.": "尚未创建订阅合约。",
  "This recurring charge is managed by its subscription contract. Shopify fulfillment is not recorded on this billing history entry.": "该周期扣款由订阅合约管理；此账单历史不记录 Shopify 履约信息。",
  "This billing history entry does not contain Shopify fulfillment activity.": "此账单历史不包含 Shopify 履约活动。",
  "Bundle snapshot": "套餐快照",
  "Shipping logistics": "物流信息",
  "Integration": "集成状态",
  "Timeline": "动态时间线",
  "Notes": "备注",

  // ---- products card ----
  "FREE GIFT": "免费赠品",
  "Free": "免费",
  "Included": "已包含",
  "Recurring order": "周期订单",

  // ---- amount card ----
  "Subtotal": "小计",
  "Order discount": "订单折扣",
  "Order Discount": "订单优惠",
  "Product Discount": "商品优惠",
  "Bundle discount": "套装折扣",
  "Subscription discount": "订阅折扣",
  "FREE": "免运费",
  "Free Shipping": "免运费",

  // ---- shipping logistics card ----
  "Logistics": "物流商",
  "Tracking number": "物流单号",
  "Order tracking": "物流追踪",

  // ---- timeline card ----
  "No data": "暂无数据",
  "Order placed": "订单已创建",
  "Captured by BestCheckout funnel": "由 BestCheckout 漏斗捕获",
  "Shopify write-back pending": "Shopify 回写待处理",
  "Written back to Shopify · #SHP-89142": "已回写 Shopify · #SHP-89142",
  "Fulfillment app notified from Shopify": "Shopify 已通知履约 App",
  "Shopify write-back failed · shipping profile stale": "Shopify 回写失败 · 运费配置过期",
  "Waiting for Shopify Admin API acceptance. Fulfillment is held until write-back succeeds.": "等待 Shopify Admin API 接收。回写成功前暂不触发履约。",
  "Written back to Shopify and ready for the installed fulfillment app.": "已回写 Shopify，可由已安装的履约 App 继续处理。",
  "Shopify rejected the write-back because shipping profile data is stale. Retry after fixing Connection.": "Shopify 因运费配置过期拒绝回写。请修复 Connection 后重试。",
  "Order has been written back to Shopify.": "订单已回写 Shopify。",
  "Write-back is queued.": "回写已排队。",
  "Write-back needs attention.": "回写需要处理。",
  "No Shopify write-back status.": "暂无 Shopify 回写状态。",
  "This order was created in Shopify.": "这笔订单已在 Shopify 中创建。",
  "This order is in Shopify and can follow your usual fulfillment process.": "这笔订单已进入 Shopify，可继续沿用原有的发货流程。",
  "This paid order is being sent to Shopify. Fulfillment starts after it appears there.": "这笔已付款订单正在同步到 Shopify；同步完成后即可进入原有发货流程。",
  "Shopify could not create this order. Check the connection, then try again.": "Shopify 未能创建这笔订单。请检查连接后重新同步。",
  "This order will be sent to Shopify after payment.": "这笔订单会在付款后同步到 Shopify。",
  "This paid order is being sent to Shopify again.": "这笔已付款订单正在重新同步到 Shopify。",
  "Shopify sync retried": "已重新发起 Shopify 同步",
  "Order is in Shopify": "订单已进入 Shopify",
  "Order is in Shopify · #SHP-89137": "订单已进入 Shopify · #SHP-89137",
  "Hosted Checkout started.": "已进入结账。",
  "Contact captured.": "已记录联系方式。",
  "Payment succeeded": "支付成功",
  "Payment failed": "支付失败",
  "Buyer tried to pay. Result: Out of stock. Payment was not started.": "买家尝试支付。结果：缺货。未发起支付。",
  "Buyer started payment. Result: Payment failed. Payment method: Card. The payment service returned: The card was declined. Do not honor.": "买家发起支付。结果：支付失败。付款方式：Card。支付机构返回：银行卡被拒绝。不予承兑。",
  "Buyer started payment. Result: Payment succeeded. Payment method: Shop Pay. The payment service returned: Approved.": "买家发起支付。结果：支付成功。付款方式：Shop Pay。支付机构返回：已批准。",
  "Buyer started payment. Result: Payment succeeded. Payment method: PayPal. The payment service returned: Approved.": "买家发起支付。结果：支付成功。付款方式：PayPal。支付机构返回：已批准。",
  "The card was declined.": "银行卡被拒绝。",
  "Contact captured. Customer marked subscribed to marketing.": "已记录联系方式。客户已订阅营销邮件。",
  "Marked abandoned.": "已记为弃单。",
  "Marked abandoned after the email was left and the checkout stayed unpaid for about 10 minutes.": "留下邮箱后，结账约 10 分钟仍未付款，记为弃单。",
  "Recovery email was not sent. The items in this checkout are no longer available.": "挽回邮件未发送。商品都已不可购买。",
  "Recovery email failed to send.": "挽回邮件发送失败。",
  "A newer abandoned checkout for this email is already scheduled.": "该邮箱已有更新的待发送弃单。",
  "Recovery email was not sent. A newer abandoned checkout for this email is already scheduled.": "挽回邮件未发送。该邮箱已有更新的待发送弃单。",
  "Recovery email was not scheduled. The abandoned checkout email is turned off.": "挽回邮件未排期。Abandon Checkout 邮件未开启。",
  "Abandoned checkout reminder sent.": "已发送弃单挽回邮件。",
  "Buyer entered shipping and left.": "买家填写收货信息后离开。",
  "Buyer reached payment and left. No Shopify order was created.": "买家到达支付步骤后离开。未创建 Shopify 订单。",
  "Buyer paid through the recovery link. Shopify order write-back started.": "买家通过恢复链接完成支付。Shopify 订单回写已开始。",

  // ---- notes card ----
  "No notes": "暂无备注",

  // ---- shipping address card ----
  "First name": "名",
  "Last name": "姓",
  "Address": "地址",
  "Apartment": "公寓/门牌",
  "City": "城市",
  "State": "州/省",
  "ZIP code": "邮编",
  "Country": "国家/地区",

  // ---- customer quick profile ----
  "Customer": "客户",
  "View customer": "查看客户",
  "Customer ID": "客户 ID",
  "Customer ID:": "客户 ID：",
  "Nickname": "昵称",
  "User ID": "用户 ID",

  // ---- missing-detail placeholder ----
  "Detail not available in this prototype": "本原型暂无该详情",
  "Open one of the orders with sample detail: SILIX1042, SILIX1041, SILIX1040, SILIX1039 or SILIX1037.": "请打开带示例详情的订单：SILIX1042、SILIX1041、SILIX1040、SILIX1039 或 SILIX1037。",

  // ---- modals: shared footer ----
  "Confirm": "确认",

  // ---- shipping modal ----
  "Please enter Logistics": "请输入物流商",
  "Please enter Tracking number": "请输入物流单号",

  // ---- refund modal ----
  "Refund amount": "退款金额",
  "Reason for refund": "退款原因",
  "Please enter Refund reason": "请输入退款原因",
  "Only you and other staff can see this reason": "该原因仅你和其他员工可见",
  "Please enter Refund amount": "请输入退款金额",
  "Refund submitted": "退款已提交",
  "Refund issued": "退款已发出",

  // ---- verify order modal ----
  "Order:": "订单：",
  "Code:": "核销码：",
  "Price": "价格",
  "Remaining": "剩余",
  "Verify qty": "核销数量",
  "Verify": "核销",
  "Please select products to verify": "请选择要核销的商品",
  "Verified": "已核销",

  // ---- edit shipping address modal ----
  "Contact": "联系方式",
  "Delivery": "配送信息",
  "Apartment, suite, etc.(optional)": "公寓、套间等（选填）",
  "Please fill in all required fields.": "请填写所有必填项。",
  "Updated": "已更新",

  // ---- edit note modal (orders + customers) ----
  "Edit note": "编辑备注",
  "Enter note": "请输入备注",
  "Can't be blank": "不能为空",

  // ---- refund reasons (data.js REFUND_REASONS) ----
  "Out of stock": "缺货",
  "Customer changed mind": "客户改变主意",
  "Wrong item shipped": "发错商品",
  "Damaged in transit": "运输中损坏",
  "Size / fit issue": "尺码/版型问题",
  "Duplicate order": "重复下单",
  "Other": "其他",

  // ===================== CUSTOMERS =====================
  // ---- page title ----
  "Customers": "客户",

  // ---- marketing / email subscription status (app.js MK + data.js MARKETING_OPTIONS) ----
  "Subscribed": "已订阅",
  "Not subscribed": "未订阅",
  "Unsubscribed": "已退订",

  // ---- account status (app.js acctBadge + data.js ACCOUNT_OPTIONS) ----
  "Guest": "访客",
  "Registered": "已注册",

  // ---- customer order-status enum (app.js orderStatusCell mapA / mapB) ----
  "Failed group": "拼团失败",
  "To pay balance": "待付尾款",
  "Balance payment expired": "尾款支付已过期",
  "To pick up": "待自提",

  // ---- keyword-type select (data.js KEYWORD_OPTIONS) ----
  "Customer name": "客户名称",

  // ---- filter bar ----
  "Email subscription": "邮件订阅",
  "Account status": "账户状态",
  "Order range": "订单数区间",
  "Amount spent range": "消费金额区间",

  // ---- list table headers ----
  "Location": "地区",
  "Orders": "订单",
  "Amount spent": "消费金额",
  "No customers match these filters.": "没有符合筛选条件的客户。",

  // ---- detail header ----
  "Customer since:": "成为客户时间：",
  "Last order:": "最近订单：",
  "Source:": "来源：",
  "Last signed in :": "上次登录：",
  "Source :": "来源：",

  // ---- stats cards ----
  "Average Order Value": "客单价",

  // ---- order list card ----
  "Order list": "订单列表",
  "View detail": "查看详情",
  "No orders": "暂无订单",
  "Unnamed product": "未命名商品",

  // ---- timeline card ----
  "No activity yet.": "暂无动态。",

  // ---- details card ----
  "Details": "详情",
  "Copy email": "复制邮箱",
  "No information": "暂无信息",

  // ---- subscriptions card ----
  "Subscriptions": "订阅",
  "Subscription date:": "订阅时间：",

  // ---- address card ----
  "No address": "暂无地址",

  // ---- missing-detail placeholder ----
  "Open one of the customers flagged with sample detail: Emma Whitfield, Yuki Tanaka, Ava Johnson or the Toronto guest shopper.": "请打开带示例详情的客户：Emma Whitfield、Yuki Tanaka、Ava Johnson 或多伦多的访客买家。",

  // ---- edit note modal ----
  "Note": "备注"
});

window.I18N.addRules([
  // pagination footer: "Total N records" (orders list, customer list, order-list card)
  { re: /^Total (\d+) records$/, zh: function (m) { return '共 ' + m[1] + ' 条'; } },
  { re: /^(\d+) items?$/, zh: function (m) { return m[1] + ' 件商品'; } },
  { re: /^A reminder email was sent to the customer at (.+)\.$/, zh: function (m) { return '已于 ' + m[1] + ' 向客户发送提醒邮件。'; } },
  { re: /^A reminder email will be sent to the customer at (.+)\.$/, zh: function (m) { return '将于 ' + m[1] + ' 向客户发送提醒邮件。'; } },
  { re: /^(.+) canceled this email on (.+)\. It will not be sent\.$/, zh: function (m) { return m[1] + ' 于 ' + m[2] + ' 取消了这封邮件。不会再发送。'; } },
  { re: /^Abandoned after an email is left and the checkout stays unpaid for (\d+) minutes\. Not written to Shopify\.$/, zh: function (m) { return '留下邮箱后，结账超过 ' + m[1] + ' 分钟仍未付款即成为弃单。不会回写到 Shopify。'; } },
  { re: /^Abandoned after an email is left and the checkout stays unpaid for (\d+) minutes\.$/, zh: function (m) { return '留下邮箱后，结账超过 ' + m[1] + ' 分钟仍未付款即成为弃单。'; } },
  // amount card subtotal sub-label: "· N items"
  { re: /^·\s(\d+) items$/, zh: function (m) { return '· ' + m[1] + ' 件商品'; } },
  // customer order-list card subtotal label: "Subtotal . N items"
  { re: /^Subtotal \. (\d+) items$/, zh: function (m) { return '小计 · ' + m[1] + ' 件商品'; } },
  // total-savings row (orders amount card + customer order-list card): "TOTAL SAVINGS $X"
  { re: /^TOTAL SAVINGS (.+)$/, zh: function (m) { return '共省 ' + m[1]; } },
  // product line unit price x qty: "$X x N"
  { re: /^(\$[\d.,]+) x (\d+)$/, zh: function (m) { return m[1] + ' x ' + m[2]; } },
  // bundle component / customer order product qty: "x N"
  { re: /^x (\d+)$/, zh: function (m) { return 'x ' + m[1]; } },
  { re: /^(\d+) offer accepted$/, zh: function (m) { return '已接受 ' + m[1] + ' 个优惠'; } },
  { re: /^Delivery every (\d+) months?$/, zh: function (m) { return '每 ' + m[1] + ' 个月配送'; } },
  // Subscription snapshot: a dynamic cycle and a product name are rendered in one text node.
  { re: /^Initial order · cycle (\d+)$/, zh: function (m) { return '首单 · 第 ' + m[1] + ' 期'; } },
  { re: /^Renewal · cycle (\d+)$/, zh: function (m) { return '续费 · 第 ' + m[1] + ' 期'; } },
  { re: /^Delivery every (\d+) months? · (.+)$/, zh: function (m) { return '每 ' + m[1] + ' 个月配送 · ' + m[2]; } },
  { re: /^(\S+) · (\d+) components? · (\d+) free gifts?$/, zh: function (m) { return m[1] + ' · ' + m[2] + ' 个组件 · ' + m[3] + ' 件免费赠品'; } },
  { re: /^(\d+) components? · (\d+) free gifts?$/, zh: function (m) { return m[1] + ' 个组件 · ' + m[2] + ' 件免费赠品'; } },
  { re: /^(\d+) components?$/, zh: function (m) { return m[1] + ' 个组件'; } },
  { re: /^(\d+) free gifts?$/, zh: function (m) { return m[1] + ' 件免费赠品'; } },
  { re: /^(Bundle|Subscription|Product) discount \((.+)\)$/, zh: function (m) { return ({ Bundle: '套装', Subscription: '订阅', Product: '商品' })[m[1]] + '优惠（' + m[2] + '）'; } },
  { re: /^Payment captured · (.+)$/, zh: function (m) { return '支付已扣款 · ' + m[1]; } },
  { re: /^Refund cannot exceed the paid amount \((.+)\).$/, zh: function (m) { return '退款金额不能超过已付金额（' + m[1] + '）。'; } },
  { re: /^(Full|Partial) refund of (.+) issued · (.+)$/, zh: function (m) { return (m[1] === 'Full' ? '全额' : '部分') + '退款 ' + m[2] + ' 已发出 · ' + m[3]; } },
  { re: /^Subscription (\S+) started \((.+)\)$/, zh: function (m) { return '订阅 ' + m[1] + ' 已开通（' + m[2] + '）'; } },
  { re: /^Shopify write-back synced · (.+)$/, zh: function (m) { return 'Shopify 回写已同步 · ' + m[1]; } },
  // customer list "Orders" cell: "N order" / "N orders"
  { re: /^(\d+) orders?$/, zh: function (m) { return m[1] + ' 笔订单'; } },
  // customer stats card Orders value: "N Orders"
  { re: /^(\d+) Orders$/, zh: function (m) { return m[1] + ' 笔订单'; } },
  // recurring-order strip (subscription order): "... · from SUB-x · cycle N · next charge DATE"
  { re: /^· from (\S+) · cycle (\d+)(?: · next charge (.+))?$/, zh: function (m) {
      return '· 来自 ' + m[1] + ' · 第 ' + m[2] + ' 期' + (m[3] ? ' · 下次扣款 ' + m[3] : '');
  } },
  // customer header source line: "YYYY-MM-DD HH:MM from SOURCE" (date-anchored to stay narrow)
  { re: /^(\d{4}-\d{2}-\d{2} \d{2}:\d{2}) from (.+)$/, zh: function (m) { return m[1] + ' · 来自 ' + m[2]; } },
  { re: /^Buyer started payment for (\S+)\. Result: Payment succeeded\. Payment method: (.+)\. The payment service returned: Approved\.$/, zh: function (m) { return '买家发起支付，订单 ' + m[1] + '。结果：支付成功。付款方式：' + m[2] + '。支付机构返回：已批准。'; } },
  { re: /^Buyer started payment for (\S+)\. Result: Payment failed\. Payment method: (.+)\. The payment service returned: The card was declined\. Do not honor\.$/, zh: function (m) { return '买家发起支付，订单 ' + m[1] + '。结果：支付失败。付款方式：' + m[2] + '。支付机构返回：银行卡被拒绝。不予承兑。'; } },
  { re: /^Buyer tried to pay for (\S+)\. Result: Out of stock\. Payment was not started\.$/, zh: function (m) { return '买家尝试支付，订单 ' + m[1] + '。结果：缺货。未发起支付。'; } },
  { re: /^Checkout started\. Unpaid order (\S+) created\.$/, zh: function (m) { return '已进入结账。未付订单 ' + m[1] + ' 已创建。'; } },
  { re: /^Hosted Checkout started\. Unpaid order (\S+) created\.$/, zh: function (m) { return '已进入结账。未付订单 ' + m[1] + ' 已创建。'; } },
  { re: /^Payment method: (.+)$/, zh: function (m) { return '付款方式：' + m[1]; } },
  { re: /^Buyer paid\. (\S+) entered Orders\. This row stays and is marked Recovered\.$/, zh: function (m) { return '买家已付款。' + m[1] + ' 已进入订单。这一行保留并标为已挽回。'; } },
  { re: /^Buyer paid before the recovery email was sent\. (\S+) entered Orders\. This row stays and is marked Recovered\.$/, zh: function (m) { return '挽回邮件发出前，买家已付款。' + m[1] + ' 已进入订单。这一行保留并标为已挽回。'; } },
  { re: /^Hosted Checkout started from Shopify cart handoff\. Unpaid order (\S+) created\.$/, zh: function (m) { return '已从 Shopify 购物车交接进入结账。未付订单 ' + m[1] + ' 已创建。'; } },
  { re: /^Hosted Checkout started\. Unpaid order (\S+) reused for this cart\.$/, zh: function (m) { return '已进入结账。未付订单 ' + m[1] + ' 已复用于当前购物车。'; } },
  { re: /^Recovery email scheduled for (.+)\.$/, zh: function (m) { return '挽回邮件已排期，发送时间 ' + m[1] + '。'; } },
  { re: /^Abandoned checkout reminder sent to (\S+)\.$/, zh: function (m) { return '已向 ' + m[1] + ' 发送弃单挽回邮件。'; } },
  { re: /^Buyer paid from the checkout page before the recovery email was sent\. (\S+) entered Orders\. This row stays and is marked Recovered\.$/, zh: function (m) { return '挽回邮件发出前，买家已在结账页完成支付。' + m[1] + ' 已进入订单。这一行保留并标为已挽回。'; } }
  // note: char counter "N/5000" is digits-only -> no rule. Filter pills ("Total range: $X – $Y",
  // "Email subscription: ...", etc.) are interpolated data; their static labels are translated via
  // the dictionary chips above, and the value half stays as data — no extra rule added.
]);
