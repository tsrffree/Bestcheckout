(() => {
  const $ = selector => document.querySelector(selector);
  const languages={en:['EN','English'],nl:['NL','Nederlands'],fr:['FR','Français'],vi:['VI','Tiếng Việt'],zh:['中','中文']};
  const requested=new URLSearchParams(location.search).get('lang');
  let lang=Object.hasOwn(languages,requested)?requested:'en';
  const t = (zh, english) => lang==='zh'?zh:eventTranslations[lang]?.[zh]??english;
  const collapsed=new Set();
  const events = [
    ['begin_checkout',0,'开始结账','Checkout started','买家成功进入结账流程。','A buyer enters checkout successfully.','每个结账会话一次。进入失败不触发。','Once per checkout session. Failed navigation does not count.'],
    ['checkout_contact_info',0,'联系信息','Contact information','买家的联系信息通过校验并保存。','Contact information is validated and saved.','输入过程中或校验失败时不触发。has_email 仅表示是否有邮箱。','Typing or failing validation does not count. has_email indicates presence only.'],
    ['add_shipping_info',0,'配送信息','Shipping information','买家成功保存配送方式。','A shipping method is saved successfully.','只填写收货地址不代表已选择配送方式。','Entering an address alone does not select a shipping method.'],
    ['add_payment_info',0,'支付信息','Payment information','买家成功保存支付方式。','A payment method is saved successfully.','不代表扣款成功。请使用 purchase 判断成交。','This does not confirm payment. Use purchase for completed sales.'],
    ['post_purchase_offer_view',1,'购后优惠展示','Offer viewed','购后优惠已渲染，买家可以看到。','A post-purchase offer is rendered and visible.','预加载不算展示。金额是报价，不是收入。','Preloading is not a view. The quoted amount is not revenue.'],
    ['post_purchase_offer_accept',1,'接受购后优惠','Offer accepted','买家接受优惠，且追加购买接口返回成功。','The buyer accepts an offer and the request succeeds.','接受不代表扣款成功。若追加支付失败，不应计入成交。','Acceptance is not a charge. A failed payment is not a sale.'],
    ['post_purchase_offer_decline',1,'拒绝购后优惠','Offer declined','买家拒绝优惠并成功进入下一步或结束购后流程。','The buyer declines and proceeds or completes the offer flow.','关闭页面不等于明确拒绝。报价不应作为负收入。','Closing a page is not a decline. Do not subtract the offer value from revenue.'],
    ['purchase',2,'购买成功','Purchase completed','支付成功并取得本笔订单号，适用于主单及购后追加成交。','Payment succeeds and an order number is available, including post-purchase sales.','每笔成交按自己的 event_id 去重。接受优惠不代表成交，追加金额不含主单。','Deduplicate each sale by its own event_id. Acceptance is not payment. Additional payments exclude the original order.']
  ].map(([id,group,zh,english,desc,description,tip,note])=>({id,group,zh,english,desc,description,tip,note}));
  const refs = {common:['公共参数','Common properties'],items:['商品对象','Item object'],enums:['枚举值','Enumerations'],dedup:['去重规则','Deduplication']};
  const stages = {all:['全部成交','All purchases'],checkout:['普通结账成交','Checkout purchase'],upsell:['Upsell 成交','Upsell purchase'],downsell:['Downsell 成交','Downsell purchase']};
  const guideLink = (title,anchor='') => `<a href="help-custom-tracking-code.html?lang=${lang}${anchor}" target="_blank" rel="noopener">${title} ↗</a>`;
  const navLink = (id,title) => `<a href="#${id}" ${id===route?'aria-current="page"':''}>${title}</a>`;
  const title = e => t(e.zh,e.english);
  const describe = e => t(e.desc,e.description);
  let route, current, code='', timer;
  function navigation(){
    const term = $('#search').value.trim().toLowerCase();
    const group = (id,heading,body) => body ? `<details data-group="${id}" ${term||!collapsed.has(id)?'open':''}><summary><svg viewBox="0 0 12 12" aria-hidden="true"><path d="m2 4 4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>${heading}</summary><div class="tree-children">${body}</div></details>`:'';
    const results = events.filter(e=>[e.id,e.zh,e.english,title(e)].some(s=>s.toLowerCase().includes(term)));
    $('nav').innerHTML = (term?'':group('guides',t('快速开始','Getting started'),
      guideLink(t('使用自定义像素','Using custom pixels'))+guideLink(t('添加与启用','Add and enable'),'#add')+guideLink(t('测试与排查','Test and troubleshoot'),'#test')))+
      group('events',t('标准事件','Standard events'),navLink('overview',t('事件总览','Overview'))+
        results.map(e=>navLink(e.id,title(e))).join(''))+
      (!results.length?`<p>${t('未找到事件，请尝试其他名称或 ID。','No matches. Try a different name or ID.')}</p>`:'')+
      (term?'':group('reference',t('参数参考','Reference'),Object.entries(refs).map(([id,v])=>navLink(id,t(...v))).join('')));
  }
  function overview(){
    return `<h1>${t('标准事件','Standard events')}</h1>
      <p>${t('选择一个事件，查看触发条件、可读取的字段和订阅示例。只追踪成交时，订阅 purchase 即可。','Choose an event for its trigger, properties and subscription example. For sales tracking alone, subscribe to purchase.')}</p>
      <div class="cards">${events.map(e=>`
        <a class="card" href="#${e.id}"><b>${title(e)}</b><code>${e.id}</code><p>${describe(e)}</p></a>`).join('')}</div>`;
  }
  function example(e,stage){
    const offer=e.group===1, extra=offer||stage==='upsell'||stage==='downsell';
    const items=extra?[{item_id:'P2',item_name:'Tea',price:19,quantity:1}]:[{item_id:'P1',item_name:'Cotton Tee',price:49.9,quantity:2}];
    if(offer){
      const data={post_purchase_offer_id:'offer_15',post_purchase_offer_type:'upsell',parent_order_no:'BC1001',value:19,items};
      if(!e.id.endsWith('_view'))data.post_purchase_offer_action=e.id.split('_').pop();
      return data;
    }
    if(e.group===2)return {event_id:extra?'BC1002':'BC1001',currency:'USD',value:extra?19:104.8,purchase_stage:stage==='all'?'checkout':stage,parent_order_no:extra?'BC1001':'',items};
    const fields={begin_checkout:{coupon:'',checkout_type:'standard'},checkout_contact_info:{has_email:true},add_shipping_info:{shipping_tier:'Standard Shipping'},add_payment_info:{payment_type:'stripe_card'}};
    return {currency:'USD',value:99.8,...fields[e.id],items};
  }
  const enums={
    checkout_type:{standard:['标准结账','Standard checkout'],express:['快捷结账','Express checkout']},
    purchase_stage:{checkout:stages.checkout,upsell:stages.upsell,downsell:stages.downsell},
    post_purchase_offer_type:{upsell:['加购优惠','Upsell offer'],downsell:['降级优惠','Downsell offer']},
    post_purchase_offer_action:{accept:['接受优惠','Accept offer'],decline:['拒绝优惠','Decline offer']}
  };
  function field(key,value){
    const descriptions={
      name:['事件名称，与订阅 ID 一致。','Event name matching the subscription ID.'],
      timestamp:['事件发生时间，示例使用 ISO 8601。','Time of occurrence, shown in ISO 8601.'],
      currency:['交易币种。','Transaction currency.'],
      value:current?.group===1?['当前优惠报价，不是实付金额。','Quoted offer value, not a payment.']:current?.group===2?['本笔实际支付金额。','Amount paid for this transaction.']:['该结账步骤的金额。','Amount at this checkout step.'],
      coupon:['已应用的优惠码，无则为空字符串。','Applied discount code, empty when not applied.'],
      checkout_type:['结账方式。','Checkout method.'],
      has_email:['是否已填写邮箱，不包含邮箱地址。','Whether an email was provided, not the address.'],
      shipping_tier:['已选择的配送方式。','Selected shipping method.'],
      payment_type:['支付方式代码。','Payment method code.'],
      post_purchase_offer_id:['当前优惠的唯一标识。','Unique offer identifier.'],
      post_purchase_offer_type:['购后优惠类型。','Post-purchase offer type.'],
      post_purchase_offer_action:['买家对当前优惠的操作。','Buyer decision for this offer.'],
      parent_order_no:['初始订单号，普通结账成交时为空。','Original order number, empty for the initial purchase.'],
      event_id:['本笔成交的订单号。','Order number of this sale.'],
      purchase_stage:['本笔成交所属阶段。','Stage of this sale.'],
      item_id:['商品 ID','Product ID'],item_name:['商品名称','Product name'],price:['商品单价','Unit price'],quantity:['该行商品件数','Quantity in this line']
    };
    const head=`<code>${key}</code><small>· ${Array.isArray(value)?'Item[]':typeof value}</small>`;
    if(Array.isArray(value))return `<details class="prop"><summary>${head}</summary><p>${t('当前事件的商品行。以下结构仅供示例。','Item lines for this event. Illustrative structure only.')}</p><div class="children">${fields(value[0])}</div></details>`;
    const info=`<p>${t(...descriptions[key])}</p><span class="sample">${t('示例','Example')}: ${JSON.stringify(value)}</span>`;
    if(!enums[key])return `<div class="prop">${head}${info}</div>`;
    return `<details class="prop"><summary>${head}</summary>${info}${Object.entries(enums[key]).filter(([k])=>!current||key!=='post_purchase_offer_action'||k===value).map(([k,v])=>`<p><code>${k}</code> · ${t(...v)}</p>`).join('')}</details>`;
  }
  const fields = data=>Object.entries(data).map(([key,value])=>field(key,value)).join('');
  const stamp='2026-12-14T04:00:00.000Z';
  function reference(){
    const demo=example(events[7],'checkout');
    const info={
      common:fields({name:'purchase',timestamp:stamp})+`<div class="prop"><code>data</code> · Object<p>${t('业务数据随事件变化。订阅写法不变，字段以各事件详情为准。','Event-specific data. Use the same subscription syntax and read properties for the selected event.')}</p></div>`,
      items:`<p>${t('商品行示例，实际字段和金额口径待联调确认。','Illustrative line item. Fields and pricing are pending verification.')}</p>`+fields(demo.items[0]),
      enums:fields({checkout_type:'standard',purchase_stage:'checkout',post_purchase_offer_type:'upsell',post_purchase_offer_action:'accept'}),
      dedup:`<p>${t('同一目的地用一段代码。购买使用 event.data.event_id 区分成交，不要用 parent_order_no 合并主单和追加单。','Use one snippet per destination. Identify sales with event.data.event_id, not parent_order_no, which groups related purchases.')}</p>
        <p class="note">${t('例如，主单 BC1001 与追加单 BC1002 各计一次。相同订单号重试时，请在接收端去重。已在其他渠道配置同一目标时，不要重复发送。','Count BC1001 and its additional order BC1002 separately. Deduplicate retries at the destination. Avoid sending to an existing destination twice.')}</p>`
    };
    return `<h1>${t(...refs[route])}</h1>${info[route]}`;
  }
  function detail(e){
    return `<div class="columns"><article>
      <h1>${e.id}</h1><h3>${title(e)}</h3>
      <div class="tools"><button data-copy="id">${t('复制事件 ID','Copy event ID')}</button><button data-copy="link">${t('复制链接','Copy link')}</button><button class="jump">${t('查看代码 ↓','View code ↓')}</button></div>
      <p>${describe(e)}</p><p class="note">${t(e.tip,e.note)}</p>
      <h2>${t('事件属性','Properties')}</h2>${fields({name:e.id,timestamp:stamp})}
      <details class="prop" open><summary><code>data</code><small>· ${e.id.split('_').map(s=>s[0].toUpperCase()+s.slice(1)).join('')}Data</small></summary>
      <div id="data" class="children"></div></details></article>
      <section id="examples"><h2>${t('代码示例','Examples')}</h2>
      ${e.group===2?`<select aria-label="${t('成交场景','Purchase scenario')}">${Object.entries(stages).map(([key,v])=>`<option value="${key}">${t(...v)}</option>`).join('')}</select>`:''}
      <div class="editor"><div class="tabs"><button data-tab="js">JavaScript</button><button data-tab="json">${t('事件数据','Event data')}</button><button data-copy="code" id="copy">${t('复制','Copy')}</button></div>
      <pre tabindex="0"></pre></div><small id="hint"></small></section></div>`;
  }
  function updateExample(){
    const stage=$('select')?.value||'all';
    const data=example(current,stage);
    const json=new URLSearchParams(location.hash.split('?')[1]).get('tab')==='json';
    const guard=stage==='all'?'':`\n  if (data.purchase_stage !== "${stage}") return;`;
    code=json?JSON.stringify({name:current.id,timestamp:stamp,data},null,2):
`analytics.subscribe("${current.id}", (event) => {
  const data = event.data || {};${guard}
  console.log(event.name, {
${Object.keys(data).map(k=>`    ${k}: data.${k}`).join(',\n')}
  });
});`;
    document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===(json?'json':'js'))));
    $('pre').innerHTML=code.split('\n').map((line,i)=>`<i aria-hidden="true">${i+1}</i>`+line.replace(/"[^"]*"|\b(?:const|return|if|true|false|[0-9.]+)\b/g,x=>x.startsWith('"')?`<em>${x}</em>`:`<b>${x}</b>`)).join('\n');
    $('pre').scrollTop=$('pre').scrollLeft=0;
    $('#hint').textContent=json?t('模拟回调，不是实际订单。','Illustrative event, not a real order.')+
      (current.group===2&&stage==='all'?t('全部成交以主单为例。',' Showing an initial order for all purchases.'):''):
      t('仅打印日志，不向第三方发送数据。','Logs only. No data is sent to third parties.');
  }
  function changeExample(stage,tab){
    const params=new URLSearchParams();
    if(stage&&stage!=='all')params.set('stage',stage);
    if(tab==='json')params.set('tab',tab);
    history.replaceState(null,'','#'+route+(params.size?'?'+params:''));
    updateExample();
  }
  function menu(open){
    $('#nav').classList.toggle('open',open);
    $('#menu').setAttribute('aria-expanded',String(open));
  }
  function render(){
    const [key,query]=location.hash.slice(1).split('?');
    const params=new URLSearchParams(query);
    current=events.find(e=>e.id===key);
    route=current||Object.hasOwn(refs,key)?key:'overview';
    const heading=current?title(current):route==='overview'?t('事件总览','Overview'):t(...refs[route]);
    document.title=heading+' · BestCheckout';
    document.documentElement.lang=lang==='zh'?'zh-CN':lang;
    $('#lang').innerHTML=Object.entries(languages).map(([id,[label,name]])=>`<button type="button" data-lang="${id}" title="${name}" aria-label="${name}" aria-pressed="${id===lang}">${label}</button>`).join('');
    $('.sidebar-title span').textContent=t('帮助中心','Help center');
    $('#menu span').textContent=t('浏览指南','Browse guides');
    $('#menu').setAttribute('aria-label',t('事件目录','Event navigation'));
    $('#search').placeholder=t('搜索事件名称或 ID','Filter events by ID or name');
    $('#search').setAttribute('aria-label',$('#search').placeholder);
    navigation();
    $('main').innerHTML=`<div class="crumb">${guideLink(t('使用自定义像素','Custom pixel guide'))}　/　${route==='overview'?t('事件参考','Reference'):navLink('overview',t('事件总览','Overview'))}</div>`+
      (current?detail(current):route==='overview'?overview():reference());
    if(current){
      if($('select')&&Object.hasOwn(stages,params.get('stage')))$('select').value=params.get('stage');
      $('#data').innerHTML=fields(example(current,$('select')?.value||'all'));
      updateExample();
    }
    window.scrollTo(0,0);
  }
  $('#menu').onclick=()=>menu(!$('#nav').classList.contains('open'));
  $('#search').oninput=navigation;
  $('nav').addEventListener('toggle',e=>{
    if(!e.target.isConnected||$('#search').value.trim())return;
    const id=e.target.dataset.group;
    if(e.target.open)collapsed.delete(id);else collapsed.add(id);
  },true);
  $('#lang').onclick=e=>{
    const next=e.target.dataset.lang;
    if(!next||next===lang)return;
    lang=next;
    const url=new URL(location.href);
    url.searchParams.set('lang',lang);
    history.replaceState(null,'',url);
    render();
  };
  document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});
  document.addEventListener('click',async e=>{
    if(e.composedPath().includes($('#lang')))return;
    if(e.target.closest('a')||!e.target.closest('aside, #menu'))menu(false);
    const b=e.target.closest('button');
    if(!b)return;
    if(b.matches('.jump'))$('#examples').scrollIntoView();
    if(b.dataset.tab)changeExample($('select')?.value,b.dataset.tab);
    if(!b.dataset.copy)return;
    const value={id:current.id,link:location.href,code}[b.dataset.copy];
    try{
      await navigator.clipboard.writeText(value);
      $('#notice').textContent=t('已复制','Copied');
    }catch{
      $('#notice').textContent=t('复制失败，请手动复制。','Copy failed. Please copy manually.');
    }
    clearTimeout(timer);
    timer=setTimeout(()=>$('#notice').textContent='',1800);
  });
  $('main').onchange=e=>{
    if(e.target.matches('select')){
      $('#data').innerHTML=fields(example(current,e.target.value));
      changeExample(e.target.value,$('[data-tab][aria-pressed=true]').dataset.tab);
    }
  };
  window.addEventListener('hashchange',render);
  render();
})();
