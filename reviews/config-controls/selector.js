/* Shopify selector rule demo only. Business editors remain unchanged. */
window.initSelectorReview = function(show) {
  const $=s=>document.querySelector(s);
  const demo=$('#segmented .demo'), readout=demo.querySelector('.readout');
  [...demo.children].forEach(e=>{if(e!==readout)e.remove();});
  demo.insertAdjacentHTML('afterbegin',`
    <h3>公共 select 选型实验 / v2</h3>
    <p>先看字段选的是预设值还是店铺资源. 只有 select 预设值适用此规则: 2-5 项 + 无分组 + 完整容纳 = 分段.</p>
    <div id="strategy-vs-product-picker" style="scroll-margin-top: 5rem">
      <h4>只有两个推荐策略, 或店里只有一个商品系列, 会固定用下拉吗?</h4>
      <p>推荐策略是预设值. <a href="https://github.com/Shopify/horizon/blob/c531fd5bb8904e7f871c308b15c64a7cb0de8e20/sections/product-recommendations.liquid#L230-L251">Horizon 的 Product recommendations</a> 把 Type 定义为 select, 只有 Related / Complementary, 未设置 group. 按官方 select 规则, 两项放得下时用分段, 放不下时用下拉. 同区的 Product 则是商品对象字段.</p>
      <p>商品系列是店内对象. <a href="https://github.com/Shopify/dawn/blob/779b2830977d6c9ebc817422e09de21885c33217/sections/featured-collection.liquid#L226-L231">Dawn 的 Featured collection</a> 用 collection 选择一个系列. collection_list 选多个系列, product / product_list 同理选一个或多个商品. 店内可选对象的数量不是 select 的选项数. 官方文档未规定只有一个系列时入口是否折叠或自动选中.</p>
      <p>用户实机截图 1-2: Featured collection > Collection. 截图 3-4: Collection list > Collection block > Collection. 两处都是单次选一个已有系列. 点击 Select 后打开带 Search 的浮层, 列出 Automated Collection, Home page, Hydrogen, 底部有 Create collection 入口. 有 3 个候选时仍是资源选择器, 没有转成分段.</p>
      <p>Collection list 是区段名称. 图中的每个 Collection block 各选一个系列, 并非一个 collection_list 多选字段. 单次选一个也不等于只有一个候选.</p>
      <p><a href="https://shopify.dev/docs/storefronts/themes/architecture/settings/dynamic-sources">连接动态来源</a>是让字段从当前上下文的兼容资源或元字段取值. 截图展示的是 Select 打开的系列列表, 没有展示右侧动态来源入口打开后的内容.</p>
      <p class="muted">BestCheckout 设计建议: 若用 Best sellers / Specific products 作为策略, 可按 select 规则选型, 再在指定商品模式显示商品选择器. 这是本地产品建议. 尚未登录实测 Shopify 的策略外观或单系列店铺入口.</p>
    </div>
    <div class="lab-settings">
      <label>选项数量<select id="lab-count" class="control">${[2,3,4,5,6].map(n=>`<option>${n}</option>`).join('')}</select></label>
      <label>选项文案<select id="lab-labels" class="control"><option value="short">短文案</option><option value="long">长文案</option></select></label>
      <label>语言<select id="lab-lang" class="control"><option value="zh">中文</option><option value="en">English</option></select></label>
      <label>分组<select id="lab-group" class="control"><option value="none">无分组</option><option value="grouped">按实际方向生成分组</option><option value="explicit">文档边界: 已写入同一 group</option></select></label>
      <label class="lab-width">模拟字段可用宽度 (px)<input id="lab-width" class="control" type="number" min="140" max="900" value="268"></label>
    </div>
    <p class="panel-ref muted" id="panel-ref">线上 BestCheckout 主题编辑器实测 (1920 视口, Upsell · New customer offer · Order confirmation): 右栏外宽 <code>.ve-config</code> = 300px (含 1px 左边框); 滚动层 299px; <code>.ve-panel-stack</code> = 288px (左右 padding 各 10px); 字段内容宽 = 268px. Shopify 1600px 仅为双侧栏视口阈值. 本地原型 1440 视口仍约外栏 340px / 字段 319px.</p>
    <div id="panel-presets" class="panel-presets">
      <button type="button" class="preset" data-width="268">模拟 268px (线上字段)</button>
      <button type="button" class="preset" data-width="300">模拟 300px (线上外栏)</button>
      <button type="button" class="preset" data-width="319">模拟 319px (本地字段)</button>
      <button type="button" class="preset" data-width="340">模拟 340px (本地外栏)</button>
    </div>
    <div id="selector-panel"><div id="selector-host"></div><div id="selector-measure" class="segment" aria-hidden="true" inert></div></div>
    <p id="selector-reason" role="status"></p><p id="selector-invalid" class="notice" hidden></p>
    <p class="muted">预设模拟字段可用宽度. 容器更窄时, 按实际可用宽度判断完整按钮文案和内边距能否放下.</p>
    <a href="https://shopify.dev/docs/storefronts/themes/architecture/settings/input-settings#selector-fields" target="_blank" rel="noreferrer">官方来源: Shopify / Selector fields</a>
    <p class="muted">规则来自 Shopify Theme Editor 文档. 尺寸沿用本页 BestCheckout 演示风格, 键盘由本页实现, 不声称同引擎或 Shopify 实机验收.</p>`);
  const secondary=$('#select .demo'), secondaryRead=secondary.querySelector('.readout');
  [...secondary.children].forEach(e=>{if(e!==secondaryRead)e.remove();});
  secondary.insertAdjacentHTML('afterbegin','<h3>同一 select 的下拉分支</h3><p>上方实验的选项和值同步显示在这里. 调整数量、实际宽度或分组以触发外观变化.</p><a href="#segmented">操作公共选择器实验</a><p id="secondary-mode"></p>');
  const panel=$('#selector-panel'),host=$('#selector-host'),measure=$('#selector-measure');
  const labels={
    zh:{short:['左','中','右','上','下','自动'],long:['水平内容靠左对齐','水平内容居中对齐','水平内容靠右对齐','垂直内容顶部对齐','垂直内容底部对齐','根据容器自动对齐']},
    en:{short:['Left','Center','Right','Top','Bottom','Auto'],long:['Align horizontal content to the left','Align horizontal content to the center','Align horizontal content to the right','Align vertical content to the top','Align vertical content to the bottom','Automatically align to container']}
  };
  let selected='option-1',signature='',scheduled=false;
  function render() {
    scheduled=false;
    const count=Number($('#lab-count').value),lang=$('#lab-lang').value,style=$('#lab-labels').value,groupMode=$('#lab-group').value;
    const width=Number($('#lab-width').value);
    panel.style.width=Math.max(140,Math.min(900,Number.isFinite(width)?width:300))+'px';
    const directions=['水平 / Horizontal','水平 / Horizontal','水平 / Horizontal','垂直 / Vertical','垂直 / Vertical','自动 / Automatic'].slice(0,count);
    const autoGroup=groupMode==='grouped' && new Set(directions).size>1;
    const options=labels[lang][style].slice(0,count).map((label,i)=>({value:'option-'+(i+1),label,...(autoGroup?{group:directions[i]}:groupMode==='explicit'?{group:'对齐 / Alignment'}:{})}));
    const grouped=options.some(o=>Object.hasOwn(o,'group'));
    measure.replaceChildren(...options.map(o=>{const b=document.createElement('button');b.textContent=o.label;return b;}));
    const required=4+[...measure.children].reduce((n,b)=>n+b.getBoundingClientRect().width,0);
    const available=panel.getBoundingClientRect().width;
    const reasons=[];
    if(count>5)reasons.push(`${count} 项超过 5 项`);
    if(grouped)reasons.push('选项已设置 group 属性');
    if(required>available)reasons.push('完整文案放不下');
    const mode=reasons.length?'dropdown':'segmented';
    const valid=options.some(o=>o.value===selected);
    $('#selector-reason').textContent=`${mode==='segmented'?'分段 / Segmented':'下拉 / Dropdown'}: ${reasons.length?reasons.join(' + '):`${count} 项, 无分组, 完整容纳`}. 需要 ${required.toFixed(1)}px / 可用 ${available.toFixed(1)}px.`;
    if(groupMode==='grouped' && !grouped)$('#selector-reason').append(' 当前选项都属于水平方向, 不生成 group 属性.');
    $('#secondary-mode').textContent=$('#selector-reason').textContent;
    $('#selector-invalid').hidden=valid;
    $('#selector-invalid').textContent=`当前值 ${selected} 不在新选项中. 已保留原值, 请重新选择.`;
    const next=JSON.stringify([mode,options,grouped,selected]);
    if(next!==signature) {
      const active=document.activeElement,hadFocus=host.contains(active),focusedValue=active.dataset.value||selected;
      host.replaceChildren();
      if(mode==='segmented') {
        const group=document.createElement('div');group.className='segment adaptive-segment';group.setAttribute('role','radiogroup');group.setAttribute('aria-label','对齐选项');
        options.forEach(o=>{
          const b=document.createElement('button');b.textContent=o.label;b.dataset.value=o.value;b.setAttribute('role','radio');b.setAttribute('aria-checked',String(o.value===selected));
          b.onclick=()=>{selected=o.value;render();};
          group.append(b);
        });host.append(group);
      } else {
        const select=document.createElement('select');select.className='control';select.setAttribute('aria-label','对齐选项');
        if(!valid){const o=new Option(`需重新选择 / ${selected}`,selected,true,true);o.disabled=true;select.add(o);}
        const containers={};
        options.forEach(o=>{
          let parent=select;
          if(grouped){if(!containers[o.group]){const g=document.createElement('optgroup');g.label=o.group;containers[o.group]=g;select.append(g);}parent=containers[o.group];}
          parent.append(new Option(o.label,o.value,false,o.value===selected));
        });
        select.value=selected;select.onchange=()=>{selected=select.value;render();};
        select.onkeydown=e=>{
          if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
          e.preventDefault();
          const index=options.findIndex(o=>o.value===selected);
          const next=e.key==='Home'?0:e.key==='End'?options.length-1:Math.max(0,Math.min(options.length-1,index+(e.key==='ArrowDown'?1:-1)));
          selected=options[next].value;render();
        };
        host.append(select);
      }
      signature=next;
      if(hadFocus)(host.querySelector(`[data-value="${focusedValue}"]`)||host.querySelector(`[data-value="${selected}"]`)||host.querySelector('select,button')).focus({preventScroll:true});
    }
    const state={value:selected,label:options.find(o=>o.value===selected)?.label||'需重新选择',mode};
    show('segmented',state);show('select',state);
    host.dataset.mode=mode;host.dataset.value=selected;
  }
  function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(render);}}
  ['count','labels','lang','group'].forEach(id=>$('#lab-'+id).addEventListener('change',render));
  $('#lab-width').addEventListener('input',render);
  document.querySelectorAll('#panel-presets .preset').forEach(btn=>btn.addEventListener('click',()=>{
    $('#lab-width').value=btn.dataset.width;
    render();
  }));
  new ResizeObserver(schedule).observe(panel);
  window.addEventListener('resize',schedule);
  document.fonts.ready.then(schedule);document.fonts.addEventListener('loadingdone',schedule);
  render();
};
