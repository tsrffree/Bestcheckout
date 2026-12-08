/* Read-only documentation crosswalk. Never writes review status or editor data. */
(() => {
  const base = 'https://shopify.dev/docs/storefronts/themes/architecture/settings';
  const rows = {
    segmented: [
      ['select','可操作','返回选项 value 字符串. 未设 default 时选第一项. 未写 group 且 2-5 项全部放得下才显示分段. 键盘策略和失效值提示是本地实现.'],
      ['radio','未演示','独立类型, options 包含 value 和 label, 未设 default 时选第一项. select 的分段外观不算 radio 类型演示.'],
      ['text_alignment','未演示','专用图标分段控件, 不能用本页通用文字 select 替代.']
    ],
    select: [
      ['select','同一类型的下拉分支','选项使用 group, 超过 5 项, 或文案放不下, 均用下拉. 即使显式写入相同组名也用下拉. 产品示例仅在出现不同方向时自动写入 group.']
    ],
    toggle: [
      ['checkbox','值语义对应','返回布尔值, 未指定 default 时为 false. 本例明确初始开启. 开关外观和关联字段属于本页配置, Shopify 未规定此处尺寸.']
    ],
    range: [
      ['range','滑杆和数字框','min / max / default 必填且为数字. step 默认 1, unit 可选. 越界取边界, 非步进值取最近步进. Enter / 失焦是本地提交约定.']
    ],
    number: [
      ['number','业务例外','普通 number 未输入返回 nil, default 如提供必须是数字. 本例折扣和保险金额清空归零, 两位精度和上限是业务规则.']
    ],
    color: [
      ['color','部分对应','未提供 default 时可 Clear, 存储空字符串, Liquid 返回 blank. 未设置与透明色 #00000000 不同. 本地 T 只演示透明, 不演示平台返回值.'],
      ['color_background','未演示','接受 CSS 背景值, 不支持图片相关背景属性.'],
      ['color_palette','未演示','命名调色板, 2-20 色, 可供 color 和 color_background 引用.'],
      ['color_scheme','未演示','选择主题中定义的配色方案并预览.'],
      ['color_scheme_group','未演示','定义方案包含的颜色设置和预览角色. 不是单一颜色选择器.']
    ],
    text: [
      ['text','未单独演示','单行纯文本. 本页 Heading 演示行内富文本.'],
      ['textarea','未单独演示','多行纯文本. 本页 Description 演示支持段落和列表的富文本.'],
      ['url','部分对应','可手输外部 URL 或相对路径, 也可选店铺资源. 本地仅提供输入框.'],
      ['inline_richtext','已确认标题特例','官方工具为粗体 / 斜体 / 链接, 无段落包装, 不支持换行. 标题工具栏对应, 不等于已验证所有粘贴 / HTML 输出行为.'],
      ['richtext','部分对应','多行, 支持段落 / 无序列表 / B / I / 链接, 下划线通过快捷键. 本地工具栏和引擎不同.'],
      ['html','未演示','接受 HTML 标记的多行输入, 不等于富文本工具栏.'],
      ['liquid','不纳入本地编辑','接受 HTML 和受限 Liquid. 保留既有产品范围, 不恢复 Liquid 入口.']
    ],
    media: [
      ['image_picker','本地预览','官方可选店铺 Files 图片或上传, 设置 alt 和焦点. 本地文件预览未覆盖这些能力.'],
      ['video','本地预览','官方可选店铺 Files 视频或上传. 本页不上传, 不产生店铺视频对象.'],
      ['video_url','未演示','外部视频地址, accept 必填, 可限制 YouTube / Vimeo. 与选择本地视频文件不同.']
    ],
    special: [
      ['article','未接店铺','选择一篇店铺文章.'],['article_list','未接店铺','选择多篇文章, 返回文章列表.'],
      ['blog','未接店铺','选择一个博客, 与选择单篇文章不同.'],
      ['collection','用户截图验证 / 本页未接店铺','Featured collection > Collection 和 Collection list > Collection block 均为单选. Select 打开带 Search 的浮层, 有 Automated Collection, Home page, Hydrogen 和 Create collection 入口. 3 个候选仍用资源选择器. 只有 1 个候选时的外观未实测.'],
      ['collection_list','官方文档 / 本页未接店铺','一个字段可选多个系列. 用户截图中的 Collection list 区段包含多个单选 block, 不能验证此多选字段.'],
      ['product','未接店铺','选择一个商品.'],['product_list','未接店铺','选择多个商品, 不等于商品规格排序.'],
      ['page','未接店铺','选择店铺页面.'],['link_list','未接店铺','选择店铺导航菜单.'],
      ['metaobject','未接店铺','选择指定类型的一条元对象记录.'],['metaobject_list','未接店铺','选择该类型的多条记录.'],
      ['font_picker','未演示','从 Shopify 字体库选择字体.'],
      ['header','说明元素','Sidebar 标题, content 必填, info 可选, 不持有设置值.'],
      ['paragraph','说明元素','Sidebar 说明正文, content 必填, 不持有设置值.']
    ]
  };
  const intro = document.createElement('section');
  intro.id='shopify-audit';
  intro.innerHTML='<h2>Shopify 开发文档核对 / 2026-12-07</h2><p>9 个本地分类, 对照 7 个基础输入类型, 26 个专用输入类型及 2 个只读说明类型. 每类下方可展开查看对应规则和缺口. 两种 select 外观只计一个类型. 类型已收录不等于已实现.</p><p>Shopify 的 theme / section / block 是设置所在层级. 本页演示控件, 不模拟 Liquid 返回对象, 动态来源, 翻译, 主题预设或完整 visible_if 引擎. 日期, 规格排序和商品映射不是本次官方目录中的独立类型. Custom CSS 属平台控制, 不是可在 schema 添加的输入类型.</p>';
  ['','/input-settings','/sidebar-settings'].forEach((suffix,i)=>{const a=document.createElement('a');a.href=base+suffix;a.textContent=['Settings 总览','输入类型','侧栏说明'][i];intro.append(a,' / ');});
  document.querySelector('#intro').append(intro);
  for(const [id,entries] of Object.entries(rows)){
    const details=document.createElement('details'),summary=document.createElement('summary');
    summary.textContent='Shopify 文档逐项核对 ('+entries.length+')';
    details.append(summary);
    for(const [type,status,text] of entries){
      const p=document.createElement('p'),a=document.createElement('a');
      a.href=base+(['header','paragraph'].includes(type)?'/sidebar-settings':'/input-settings')+'#'+type;
      a.textContent=type;a.dataset.docType=type;p.append(a,' / '+status+': '+text);details.append(p);
    }
    document.querySelector('#'+id+' .review').before(details);
  }
})();
