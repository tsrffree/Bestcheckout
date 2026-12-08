/* Isolated review adapters. No editor state, business algorithms or network writes. */
(() => {
  'use strict';
  const KEY = 'bc-control-review-v1';
  const groups = [
    ['segmented','01','分段选择','Segmented','58','线上 DOM + 交互','verified',
      'Discount type / 折扣类型. 32px 高, 4px 圆角, 灰底 #f2f2f3, padding 2px. 选中白底, 12px / 400.',
      '逐按钮 Tab + Enter 激活已核实. ArrowRight 不切换. 两个选项不一定使用分段, Content style 仍是下拉.',
      '当前原型共用样式为 8px 圆角 / padding 3px / 字重 500, 缺 radio 语义. 本页使用隔离演示适配.',
      '<label class="field">折扣类型 <em>Discount type</em></label><div class="segment" role="radiogroup" aria-label="折扣类型"><button role="radio" aria-checked="true" data-discount="percent">% Off</button><button role="radio" aria-checked="false" data-discount="fixed">Currency off</button></div><p class="muted">与下方数值类示例联动. 不计算商品价格.</p>'],
    ['select','02','下拉选择','Select','94','线上 DOM + 部分键盘','verified',
      'Content style / 内容样式. 闭合与选项高 32px, 圆角 4px, 选项 padding 5px 12px. 选中灰底.',
      '线上为 Ant Design Select. 方向键移动高亮, Escape 取消已有实测. Enter 提交仍待线上核实; 本页实现 Enter 供评审.',
      '当前原型为原生 select / 34px / 8px. 本页轻量弹层不是 Ant Design 同引擎. allowClear / 动态 options 未在本演示覆盖.',
      '<label class="field" id="style-label">内容样式 <em>Content style</em></label><div class="dropdown"><button class="control dropdown-trigger" id="style-trigger" role="combobox" aria-labelledby="style-label" aria-controls="style-options" aria-expanded="false" aria-haspopup="listbox"><span>Notice bar</span><span aria-hidden="true">⌄</span></button><div class="options" id="style-options" role="listbox" hidden><button id="style-0" role="option" aria-selected="true" data-option="Notice bar">Notice bar / 通知栏</button><button id="style-1" role="option" aria-selected="false" data-option="Plain text">Plain text / 纯文本</button></div></div>'],
    ['toggle','03','开关','Toggle','121','线上 DOM + Space','verified',
      'Show payment reassurance / 显示支付说明. 原生 checkbox, 28 x 16px, 圆角 2px, 开启背景 #121927.',
      'Space 提交布尔值已核实. 本示例关闭时隐藏 Payment reassurance 文本. 关联字段是否隐藏由各字段定义决定.',
      '当前原型共用 span + onclick, 缺原生 checked / 键盘语义. 本页使用 checkbox.',
      '<label class="row field"><span>显示支付说明 <em>Show payment reassurance</em></span><input class="switch" id="payment-toggle" type="checkbox" checked></label><div id="payment-dependent"><label class="field" for="payment-text">支付说明 <em>Payment reassurance</em></label><input id="payment-text" class="control" value="Secure payment"></div>'],
    ['range','04','滑杆与单位','Range + number + unit','74','线上 DOM + 提交时机','verified',
      'Card radius / 卡片圆角. min 0 / max 24 / step 1 / unit px. 滑杆即时提交; 数字框 Enter 或 blur 才提交.',
      '输入草稿和已提交值分离. 提交时夹取范围, 空值转 0. 本例不把公共 range 证据外推为所有字号字段的业务依据.',
      '当前原型 wireRange 在合法 oninput 即提交. 本页将草稿与提交值分开显示.',
      '<label class="field" for="radius-number">卡片圆角 <em>Card radius</em></label><div class="row"><input id="radius-slider" type="range" min="0" max="24" step="1" value="0" aria-label="卡片圆角滑杆"><div class="unitbox"><input id="radius-number" type="number" min="0" max="24" step="1" value="0" aria-label="卡片圆角数字"><span>px</span></div></div><div class="sample" id="radius-preview">观察圆角变化, 输入未提交时保留原样.</div>'],
    ['number','05','数值与金额','Number','40','折扣实测 / 其余构建证据','verified',
      '折扣 min 0 / precision 2 / step 1. % Off 最大 100; Currency off 无 max. 动态标签 Discount value / Discount amount.',
      '123.456 失焦变 100.00; 12.345 变 12.35; 清空变 0.00. step 是步进量, precision 是小数精度, 两者独立.',
      '原型没有统一 precision. 线上使用 Ant Design InputNumber, 本页是隔离适配. 保险价格上限 9999 不外推到运费金额.',
      '<label class="field" for="discount-value" id="discount-label">折扣值 <em>Discount value</em></label><div class="row number-row"><input class="control" id="discount-value" type="number" min="0" max="100" step="1" value="15.00"><div class="step-buttons"><button id="decrease" aria-label="减少折扣">-</button><button id="increase" aria-label="增加折扣">+</button></div></div><p id="discount-params" class="muted">min 0 / max 100 / precision 2 / step 1</p><p class="muted">Empty or 0 means no discount / 空值或 0 表示无折扣</p><label class="field" for="price">保险价格 <em>Price</em></label><input class="control" id="price" type="number" min="0" max="9999" step=".01" value="2.00"><p class="muted">构建依据: min 0 / max 9999 / precision 2 / step .01. 非现场验收.</p>'],
    ['color','06','颜色','Color','112','线上 DOM + 构建证据','verified',
      '色块 32 x 32px, hex 框高 32px, 圆角 4px. T 幂等设置 Transparent, 再点仍透明.',
      '线上字符串输入直接提交, 未发现统一 hex 校验. 透明时原生色块用 #000000 回退. alpha / 主题 token 待核实.',
      '原型 T 再点恢复旧色, 并规范化 hex. 本页保留字符串原值, 不冒充线上有格式校验.',
      '<label class="field" for="color-text">背景颜色 <em>Background color</em></label><div class="row"><input class="color-chip" id="color-picker" type="color" value="#eaf1fc" aria-label="颜色选择"><input class="control" id="color-text" value="#eaf1fc"><button id="transparent" title="Transparent / 透明">T</button></div><div class="sample" id="color-preview">本地色彩预览</div>'],
    ['text','07','文本与富文本','Text / Richtext','174','混合证据 / 已批准特例','warning',
      '线上字段统计: text 138 / textarea 9 / URL 8 / richtext 19. 本页 Heading 和 Description 均以空值开始. URL 仍为独立输入框.',
      'Heading 与替代商品标题仅支持粗体 / 斜体 / 链接. Description 与下方富文本均支持段落和列表. 将光标放在正文, 点链接右侧的 { } 插入变量. 本页采用 Offer pitch 的 {title}, {amount}, {compare_price}, 保留变量原文.',
      '标题输出含 html 的对象, 说明输出 HTML 字符串. 此处演示本地编辑器, 与线上 TinyMCE 的工具栏及长度限制未全对齐. 本页不提供插入图标.',
      '<span class="field" id="heading-label">标题 <em>Heading</em></span><div id="heading"></div><span class="field" id="description-label">说明 <em>Description</em></span><div id="description"></div><label class="field" for="url">链接 <em>URL</em></label><input class="control" id="url" type="url" placeholder="https://example.com"><span class="field" id="richtext-label">富文本 <em>Richtext / 当前原型实现</em></span><div id="richtext"></div><span class="field" id="title-richtext-label">替代商品标题 <em>Alternative product title</em> <span class="badge warning">已批准特例</span></span><div id="title-richtext"></div>'],
    ['media','08','媒体选择','Image / Video','31','构建证据 / 本地模拟','warning',
      'Image 30 / video 1. 线上空态选择, 有值态缩略图 / 文件名 / Replace / Remove. 成功取得 URL 才提交; 取消不改变原值.',
      '本页仅浏览本机图片或视频, 用临时 Blob URL 预览, 不上传. 刷新后媒体选择清空. 真实资源库 / 上传失败恢复 / 拖放待核实.',
      '本页不能用于验收线上上传服务. Remove 仅移除本页临时预览, 不删除本机文件.',
      '<label class="field" for="media-file">选择本地媒体 <em>Select image / video</em></label><input class="file-input" id="media-file" type="file" accept="image/jpeg,image/png,image/webp,video/*"><div id="media-preview" class="sample">尚未选择本地文件</div><button id="media-remove" disabled>移除预览 / Remove</button>'],
    ['special','09','资源与特殊编辑','Resource / CSS / Date','37','仅构建依据 / 部分未实现','warning',
      'Page 6 / product 2 / collection 1 / ordered variants 2 / mappings 1 / CSS 25. 当前目录没有 control=date / radio / numberInherit.',
      '线上构建有 DatePicker, MMM D, YYYY 显示 / YYYY-MM-DD 存储, Review date 线上有 date 定义而原型是 text. 本页不放无字段绑定的假日期控件.',
      'CSS 线上为代码编辑器, 本页只提供明确标注的 textarea 内容草稿, 不执行 CSS. 资源选择 / 排序 / 映射依赖真实商店上下文, 本页未实现, 不可确认其交互通过.',
      '<label class="field" for="css-draft">自定义 CSS <em>Custom CSS / 文本草稿模拟</em></label><textarea class="control code" id="css-draft" rows="7" spellcheck="false" placeholder=".example { color: #121927; }"></textarea><p class="muted">仅记录文本, 不注入样式. 语法高亮 / 提示 / 真实资源选择待核实.</p><ul class="plain-list muted"><li>资源选择: 未实现</li><li>规格排序与商品映射: 未实现</li><li>日期: 构建证据, 非现场验收</li></ul>']
  ];
  const $ = s => document.querySelector(s);
  const escape = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let reviews = {};
  try { const parsed = JSON.parse(localStorage.getItem(KEY) || '{}'); if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) reviews = parsed; } catch (_) { $('#save-state').textContent = '存储读取失败, 可导出备份'; }
  const SELECT_REV = 'shopify-select-2-5-v2';
  let migrated = false;
  const revisions = {segmented:SELECT_REV,select:SELECT_REV,text:'text-editors-vars-v3'};
  Object.entries(revisions).forEach(([id,version]) => {
    const r = reviews[id];
    if (r && r.ruleVersion !== version) {
      reviews[id] = {...r,previousStatus:r.status,status:r.status==='confirmed'?'pending':r.status,needsReview:true,ruleVersion:version};
      migrated = true;
    }
  });
  groups[0][5]='Shopify 选型规则 / 本地演示';
  groups[0][6]='warning';
  groups[0][7]='同一 select: 无分组, 2-5 项且完整放进容器时显示分段. 按实际渲染宽度判断, 不按字符数.';
  groups[0][8]='超过 5 项 / 内容放不下 / 有实际分组, 使用下拉. 中英文、容器 resize 和字体加载后重新测量. 本页键盘行为是演示实现, Shopify 实机键盘契约待核实.';
  groups[0][9]='BestCheckout 快照: Discount type 为分段, Content style 两项为下拉. 本次仅更新独立页选型规则, 不自动修改任何业务模板. 不使用跨模板 3 项阈值.';
  groups[1][5]='同一公共选择器 / 下拉分支';
  groups[1][6]='warning';
  groups[1][7]='与 UI-CFG-01 使用同一选项和值契约. 任一条件成立即下拉: >5 项, 文案溢出, 使用有意义的 group.';
  groups[1][8]='请在上方选型实验中切换 2-6 项、长短文案、语言、分组与宽度. 外观切换保留已选 value 和选择器内焦点. 数量缩减使旧 value 失效时保留并提示重新选择.';
  groups[1][9]='Shopify 官方没有固定字符阈值, 没有跨模板统一 3 项规则. 不为强制下拉制造无意义分组. 其它控件仍是 BestCheckout 证据快照, 不代表 Shopify 通用规范.';
  $('#nav').innerHTML = groups.map(([id,n,name])=>`<a href="#${id}" data-nav="${id}"><small>${n}</small>${name}<i>未确认</i></a>`).join('');
  $('#groups').innerHTML = groups.map(([id,n,name,en,count,badge,kind,params,rule,diff,demo])=>`
    <section class="group" id="${id}"><div class="group-head"><span class="id">UI-CFG-${n}</span><h2>${name}</h2><span class="badge ${kind}">${badge}</span></div>
    <div class="spec-grid"><div class="demo">${demo}<div class="readout" aria-live="polite"><div><span>当前输入 / Draft</span><code data-draft="${id}">-</code></div><div><span>已提交 / Committed</span><code data-value="${id}">-</code></div></div></div>
    <div class="rules"><p><strong>${en} / ${count} 个字段定义</strong></p><h3>参数与线上依据</h3><p>${params}</p><h3>交互与边界</h3><p>${rule}</p><h3>当前原型差异</h3><p>${diff}</p>
    <div class="review"><label>本类评审状态<select class="control" data-status="${id}" aria-label="${name}评审状态"><option value="pending">未确认</option><option value="confirmed">已确认本页规范</option><option value="adjust">需调整</option></select></label><label>备注 / Notes<textarea class="control" data-note="${id}" aria-label="${name}评审备注" placeholder="记录需要调整的规则或未验证项"></textarea></label></div></div></div></section>`).join('');
  const values = {};
  function show(id,draft,committed=draft) {
    const render = v => typeof v === 'object' ? JSON.stringify(v) : String(v);
    $(`[data-draft="${id}"]`).textContent = render(draft);
    $(`[data-value="${id}"]`).textContent = render(committed);
    $(`[data-draft="${id}"]`).classList.toggle('pending',render(draft)!==render(committed));
    values[id] = {draft,committed};
  }
  function progress() {
    let count = 0;
    groups.forEach(([id])=>{
      const r = reviews[id] || {};
      const valid = ['pending','confirmed','adjust'].includes(r.status) ? r.status : 'pending';
      $(`[data-status="${id}"]`).value = valid;
      $(`[data-note="${id}"]`).value = typeof r.note === 'string' ? r.note : '';
      $(`[data-nav="${id}"] i`).textContent = {pending:'未确认',confirmed:'已确认',adjust:'需调整'}[valid];
      if(valid==='confirmed') count++;
      let notice = $(`#${id} .revision-notice`);
      if (r.needsReview && !notice) {
        notice=document.createElement('p');notice.className='notice revision-notice';
        notice.textContent=id==='text'?'标题和说明已使用富文本编辑器, 说明与通用富文本增加了变量入口. 请重新评审, 原备注已保留.':'规范已更新为 Shopify 2-5 + 容器适配规则, 原确认需复核. 原备注已保留.';
        $(`#${id} .review`).before(notice);
      } else if (!r.needsReview && notice) notice.remove();
    });
    $('#progress').textContent = `${count} / ${groups.length} 类由你确认`;
  }
  function persist() {
    try { localStorage.setItem(KEY,JSON.stringify(reviews)); $('#save-state').textContent='评审已保存到本机'; }
    catch (_) { $('#save-state').textContent='本机保存失败, 请导出 JSON'; }
  }
  document.querySelectorAll('[data-status],[data-note]').forEach(el=>el.addEventListener(el.tagName==='SELECT'?'change':'input',()=>{
    const id = el.dataset.status || el.dataset.note;
    reviews[id] = {...reviews[id],status:$(`[data-status="${id}"]`).value,note:$(`[data-note="${id}"]`).value,updatedAt:new Date().toISOString(),...(revisions[id]?{ruleVersion:revisions[id]}:{}),...(el.tagName==='SELECT'?{needsReview:false}:{})};
    persist();
    if(el.tagName==='SELECT') progress();
  }));
  progress();
  if (migrated) persist();
  $('#export').onclick=()=>{
    const blob = new Blob([JSON.stringify({version:1,exportedAt:new Date().toISOString(),scope:'isolated-control-spec-review',reviews,demoValues:values,limitations:'Not a global business-control replacement. Media is local only.'},null,2)],{type:'application/json'});
    const a=document.createElement('a'); a.href=URL.createObjectURL(blob);a.download='bestcheckout-control-review.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  };
  $('#reset').onclick=()=>{if(confirm('重置全部类型的评审状态和备注? 此操作仅影响本机评审记录, 示例输入保留.')){reviews={};persist();progress();}};
  let discountType='percent', discount=15;
  const number = $('#discount-value');
  function commitDiscount() {
    const n=Number(number.value);
    discount = Math.round(Math.min(discountType==='percent'?100:Infinity,Math.max(0,Number.isFinite(n)?n:0))*100)/100;
    number.value=discount.toFixed(2);syncNumber();
  }
  function syncNumber() {
    $('#decrease').disabled=discount<=0;$('#increase').disabled=discountType==='percent'&&discount>=100;
    show('number',number.value,discount.toFixed(2));
  }
  document.querySelectorAll('[data-discount]').forEach(b=>b.onclick=()=>{
    discountType=b.dataset.discount;
    document.querySelectorAll('[data-discount]').forEach(x=>x.setAttribute('aria-checked',String(x===b)));
    $('#discount-label').innerHTML=discountType==='percent'?'折扣值 <em>Discount value</em>':'折扣金额 <em>Discount amount</em>';
    if(discountType==='percent') number.max='100';else number.removeAttribute('max');
    $('#discount-params').textContent=`min 0 / max ${discountType==='percent'?'100':'无限制'} / precision 2 / step 1`;
    commitDiscount();
  });
  number.addEventListener('input',()=>show('number',number.value,discount.toFixed(2)));
  number.addEventListener('blur',commitDiscount);number.addEventListener('keydown',e=>{if(e.key==='Enter')commitDiscount();});
  $('#decrease').onclick=()=>{number.value=discount-1;commitDiscount();};
  $('#increase').onclick=()=>{number.value=discount+1;commitDiscount();};
  let price=2;
  $('#price').oninput=e=>show('number',{discount:number.value,price:e.target.value},{discount:discount.toFixed(2),price:price.toFixed(2)});
  const commitPrice=()=>{price=Math.round(Math.min(9999,Math.max(0,Number($('#price').value)||0))*100)/100;$('#price').value=price.toFixed(2);show('number',{discount:number.value,price:price.toFixed(2)});};
  $('#price').onblur=commitPrice;$('#price').onkeydown=e=>{if(e.key==='Enter')commitPrice();};
  show('segmented','% Off');syncNumber();
  const discountSegment=$('#segmented .segment');
  $('#number .demo').prepend(discountSegment);
  const lab=document.createElement('p');lab.className='field';lab.textContent='折扣类型 / BestCheckout 业务示例';
  discountSegment.before(lab);
  window.initSelectorReview(show);
  $('#payment-toggle').onchange=e=>{$('#payment-dependent').hidden=!e.target.checked;show('toggle',e.target.checked);};
  $('#payment-text').oninput=e=>show('toggle',{enabled:true,text:e.target.value});
  show('toggle',true);
  let radius=0;
  function radiusCommit(){const slider=$('#radius-slider');slider.value=$('#radius-number').value||slider.min;radius=slider.valueAsNumber;$('#radius-number').value=radius;$('#radius-preview').style.borderRadius=radius+'px';show('range',radius,radius);}
  $('#radius-number').oninput=e=>show('range',e.target.value,radius);
  $('#radius-number').onblur=radiusCommit;$('#radius-number').onkeydown=e=>{if(e.key==='Enter')radiusCommit();};
  $('#radius-slider').oninput=e=>{$('#radius-number').value=e.target.value;radiusCommit();};show('range',0);
  function color(value) {
    $('#color-text').value=value;
    $('#color-picker').value=/^#[0-9a-f]{6}$/i.test(value)?value:'#000000';
    const valid=CSS.supports('color',value);
    $('#color-preview').style.backgroundColor=valid?value:'transparent';
    $('#color-preview').textContent=valid?'本地色彩预览':'浏览器无法显示此颜色, 原始字符串仍保留';
    show('color',value);
  }
  $('#color-picker').oninput=e=>color(e.target.value);$('#color-text').oninput=e=>color(e.target.value);$('#transparent').onclick=()=>color('Transparent');color('#eaf1fc');
  const textState={heading:{html:''},description:'',url:'',richtext:'<p>编辑这段说明.</p>',title:{html:'Your product title'}};
  // This isolated demo follows Offer pitch, including its field-specific reference price.
  const reviewVariables=[{value:'{title}',label:'Product title'},{value:'{amount}',label:'Product amount'},{value:'{compare_price}',label:'Reference price'}];
  function mountText(hostId,key,inlineTitle=false,placeholder) {
    const host=$('#'+hostId);
    const variables=inlineTitle?[]:reviewVariables;
    host.innerHTML=BSRichText.render({id:'review-'+key,html:inlineTitle?textState[key].html:textState[key],inlineTitle,autoHeight:inlineTitle,placeholder,variables});
    if(!inlineTitle) host.querySelector('[data-rt-cmd="insertIcon"]').hidden=true;
    const editor=host.querySelector('[data-rt-editor]');
    editor.setAttribute('role','textbox');
    editor.setAttribute('aria-multiline',String(!inlineTitle));
    editor.setAttribute('aria-labelledby',hostId+'-label');
    BSRichText.wire(host.querySelector('[data-rt-root]'),(_,value)=>{
      // Chrome can leave a caret-only <br> after deleting the description.
      textState[key]=key==='description' && value==='<br>'?'':value;
      show('text',textState);
    },{variables});
    if(variables.length) {
      const trigger=host.querySelector('[data-rt-cmd="insertVariable"]');
      trigger.title='插入变量 / Insert variable';
      trigger.setAttribute('aria-label',trigger.title);
      trigger.setAttribute('aria-haspopup','menu');
      let saved;
      function remember() {
        const selection=window.getSelection();
        if(selection.rangeCount && editor.contains(selection.getRangeAt(0).commonAncestorContainer))
          saved=selection.getRangeAt(0).cloneRange();
      }
      editor.addEventListener('focusout',remember);
      trigger.addEventListener('click',()=>{
        remember();
        const menu=document.querySelector('.bs-rt-var-pop');
        if(!menu)return;
        const restore=()=>{
          editor.focus();
          if(!saved || !editor.contains(saved.commonAncestorContainer)){
            saved=document.createRange();saved.selectNodeContents(editor);saved.collapse(false);
          }
          const selection=window.getSelection();selection.removeAllRanges();selection.addRange(saved);
        };
        menu.addEventListener('click',e=>{if(e.target.closest('[data-rt-var]'))restore();},true);
        menu.addEventListener('keydown',e=>{
          if(e.key==='Escape'){e.preventDefault();menu.remove();restore();}
        });
        const rect=menu.getBoundingClientRect();
        if(rect.bottom>innerHeight)menu.style.top=Math.max(4,trigger.getBoundingClientRect().top-rect.height-4)+'px';
        menu.querySelector('button').focus({preventScroll:true});
      });
    }
  }
  mountText('heading','heading',true,'Add heading');
  mountText('description','description');
  mountText('richtext','richtext');
  mountText('title-richtext','title',true);
  $('#url').oninput=e=>{textState.url=e.target.value;show('text',textState);};
  show('text',textState);
  let mediaURL='';
  $('#media-file').onchange=e=>{
    const file=e.target.files[0];if(!file)return;
    if(!/^image\/(jpeg|png|webp)$/.test(file.type)&&!file.type.startsWith('video/')){$('#media-preview').textContent='格式不支持, 请选择 JPG / PNG / WebP / 视频';return;}
    if(mediaURL)URL.revokeObjectURL(mediaURL);mediaURL=URL.createObjectURL(file);
    const node=document.createElement(file.type.startsWith('video/')?'video':'img');node.src=mediaURL;
    if(node.tagName==='VIDEO')node.controls=true;else node.alt='本地媒体预览';
    $('#media-preview').replaceChildren(node,document.createTextNode(file.name));$('#media-remove').disabled=false;
    show('media',{name:file.name,type:file.type,bytes:file.size,localOnly:true});
  };
  $('#media-remove').onclick=()=>{if(mediaURL)URL.revokeObjectURL(mediaURL);mediaURL='';$('#media-file').value='';$('#media-preview').textContent='尚未选择本地文件';$('#media-remove').disabled=true;show('media','');};
  show('media','');
  $('#css-draft').oninput=e=>show('special',e.target.value);show('special','');
  const observer=new IntersectionObserver(entries=>{entries.forEach(e=>{if(e.isIntersecting){document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.dataset.nav===e.target.id));}});},{rootMargin:'-15% 0px -60% 0px'});
  document.querySelectorAll('.group').forEach(el=>observer.observe(el));
})();
