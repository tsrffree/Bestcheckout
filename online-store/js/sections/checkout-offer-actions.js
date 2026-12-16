/* Presentation belongs to the section instance. The page's Product owns the decision. */
(function () {
  const {esc} = OS;
  for (const action of ['accept', 'decline']) {
    const yes = action === 'accept';
    const label = yes ? 'Yes, Add To Order' : 'No thanks, continue';
    const widthKey = action + '_width';
    const source = window.OS_OFFER_PRODUCT_BLOCKS[action];
    const sharedKeys = yes
      ? ['show_add', 'accept_button_type', 'atc_border', 'atc_icon', 'atc_shape', 'atc_custom_radius',
        'button_size', 'show_payment_note', 'payment_note', 'require_second_click_accept', 'accept_confirm_text']
      : ['decline_button_type', 'require_second_click_decline', 'decline_confirm_text'];
    const shared = source.fields.filter(f => sharedKeys.includes(f.key)).map(f => ({...f}));
    shared.forEach(f => {
      if (['atc_border', 'atc_icon'].includes(f.key)) delete f.visibleWhen;
    });
    const textField = {key:'label', label:yes ? 'Accept button text' : 'Decline button text', control:'text', default:label, info:yes ? source.fields.find(f => f.key === 'accept_text').info : ''};
    const width = {...source.fields.find(f => f.key === widthKey), refreshOnCommit:true};
    const position = {key:'position',label:'Action alignment',control:'select',default:'center',
      visibleWhen:s => Math.round(Number(s[widthKey])) !== 100 ||
        (yes && !!(s.guarantee?.trim() || (s.show_payment_note && s.payment_note?.trim()))),
      options:[
      {value:'left',label:'Left'},{value:'center',label:'Center'},{value:'right',label:'Right'}]};
    const acceptVisible = s => s.show_add !== false;
    const acceptFields = Object.fromEntries(shared.map(f => [f.key, f]));
    const colorField = {key:'color', label:yes ? 'Button text color' : 'Decline color', control:'color', default:yes ? '#FFFFFF' : '#000000', allowTransparent:true};
    OS.register('checkout-offer-' + action, {
      name: yes ? 'Accept offer button' : 'Decline offer link', icon: 'layers', defaultZone: 'offer',
      schema: yes ? [
        {...acceptFields.show_add, refreshPanel:true},
        ...[
          {sub:'Content'},
          textField,
          acceptFields.show_payment_note,
          {...acceptFields.payment_note, refreshPanel:true},
          {key:'guarantee', label:'Guarantee text', control:'text', default:'90 Day Money Back Guarantee', refreshPanel:true},
          {sub:'Behavior'},
          acceptFields.require_second_click_accept,
          acceptFields.accept_confirm_text,
          {sub:'Layout'},
          width,
          position,
          {sub:'Style'},
          acceptFields.atc_icon,
          acceptFields.atc_shape,
          acceptFields.atc_custom_radius,
          acceptFields.accept_button_type,
          acceptFields.button_size,
          colorField,
          {key:'background', label:'Button background', control:'color', default:'#009688'},
          acceptFields.atc_border,
          {key:'radius', label:'Button radius', control:'range', min:0,max:32,step:1,unit:'px',default:12,
            visibleWhen:s => !s.atc_shape || s.atc_shape === 'normal'},
        ].map(field => ({
          ...field,
          visibleWhen:(s, ctx) => acceptVisible(s) && (!field.visibleWhen || field.visibleWhen(s, ctx)),
        })),
      ] : [textField, width, ...shared, colorField, position],
      render(s) {
        if (yes && s.show_add === false) return '';
        const pos=['left','right'].includes(s.position)?s.position:'center';
        const configured = s[widthKey] != null && s[widthKey] !== '' && Number.isFinite(Number(s[widthKey]));
        const width = configured ? Math.max(20,Math.min(100,Math.round(Number(s[widthKey]))))+'%' : '';
        const type = s[action+'_button_type'] || (yes?'primary':'plain');
        const bg = type==='plain' ? 'transparent' : type==='secondary' ? '#FFFFFF' : yes ? s.background || '#009688' : s.color || '#d9534f';
        const color = type==='primary' ? (yes ? s.color || '#FFFFFF' : '#FFFFFF') : s.color && s.color !== '#FFFFFF' ? s.color : '#121927';
        const radius = yes && s.atc_shape === 'square' ? 0 : yes && s.atc_shape === 'pill' ? 999
          : yes && s.atc_shape === 'custom' ? Math.max(0,Math.min(40,Number(s.atc_custom_radius??8))) : Math.max(0,Math.min(32,Number(s.radius??12)));
        const glyph = yes && s.atc_icon && s.atc_icon !== 'none' ? window.OS_THEME_ICONS?.svg?.(s.atc_icon,18) || '' : '';
        const second = s['require_second_click_'+action];
        return '<div class="ck-repeat-action '+pos+(configured?' has-width':'')+'"><div><button type="button" disabled data-repeat-action="'+action+
          '" data-label="'+esc(s.label || label)+'"' +
          (second != null ? ' data-action-second-click="'+(second?'1':'0')+'"' : '')+
          ' data-confirm-text="'+esc(s[action+'_confirm_text'] || '')+'" style="color:'+esc(color)+
          ';background:'+esc(bg)+';border-radius:'+radius+'px;border:'+
          (type==='secondary' ? '1px solid '+esc(s.atc_border || '#d1d5db') : s.atc_border ? '1px solid '+esc(s.atc_border) : '0')+
          ';text-decoration:'+(type==='plain'?'underline':'none')+
          (width?';width:'+width:'')+
          (s.button_size==='large'?';min-height:52px;font-size:16px':'')+
          (!yes && type!=='plain'?';padding:.85em 1em':'')+
          '">'+glyph+'<span data-accept-label>'+esc(s.label || label)+'</span></button>'+
          (yes&&s.guarantee?'<small>'+esc(s.guarantee)+'</small>':'')+
          (yes&&s.show_payment_note&&s.payment_note?'<small>'+esc(s.payment_note)+'</small>':'')+'</div></div>';
      },
    });
  }
  OS.css('ck-repeat-action',`
    .ck-repeat-action{display:flex;justify-content:center;padding:0 10px 10px}
    .ck-repeat-action.right{justify-content:flex-end}.ck-repeat-action.left{justify-content:flex-start}
    .ck-repeat-action>div{width:min(100%,24rem);text-align:center}
    .ck-repeat-action.has-width>div{width:100%;min-width:0}
    .ck-repeat-action.left>div{text-align:left}.ck-repeat-action.right>div{text-align:right}
    .ck-repeat-action button{box-sizing:border-box;min-width:0}
    .ck-repeat-action button{font:inherit;cursor:pointer;border:0;max-width:100%;overflow-wrap:anywhere}
    .ck-repeat-action button:disabled{opacity:.6;cursor:default}
    .ck-repeat-action [data-repeat-action=accept]{width:100%;padding:.85em 1em;font-weight:700}
    .ck-repeat-action [data-repeat-action=decline]{background:none;text-decoration:underline;font-size:14px}
    .ck-repeat-action small{display:block;margin-top:.5em;color:#777}
    .mwt-copy>.os-sec:has(>.ck-repeat-action){width:100%;margin-top:10px}
    .mwt-copy .ck-repeat-action{padding-inline:0}
  `);
})();
