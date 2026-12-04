/* Presentation belongs to the section instance. The page's Product owns the decision. */
(function () {
  const {esc} = OS;
  for (const action of ['accept', 'decline']) {
    const yes = action === 'accept';
    const label = yes ? 'Yes, Add To Order' : 'No thanks, continue';
    OS.register('checkout-offer-' + action, {
      name: yes ? 'Accept offer button' : 'Decline offer link', icon: 'layers', defaultZone: 'offer',
      schema: [
        {key:'label', label:'Action label', control:'text', default:label},
        {key:'color', label:'Text color', control:'color', default:yes ? '#FFFFFF' : '#000000'},
        ...(yes ? [
          {key:'background', label:'Button background', control:'color', default:'#009688'},
          {key:'radius', label:'Button radius', control:'range', min:0,max:32,step:1,unit:'px',default:12},
          {key:'guarantee', label:'Guarantee text', control:'text', default:'90 Day Money Back Guarantee'},
        ] : []),
        {key:'position',label:'Action alignment',control:'select',default:'center',options:[
          {value:'left',label:'Left'},{value:'center',label:'Center'},{value:'right',label:'Right'}]},
      ],
      render(s) {
        const pos=['left','right'].includes(s.position)?s.position:'center';
        return '<div class="ck-repeat-action '+pos+'"><div><button type="button" disabled data-repeat-action="'+action+
          '" data-label="'+esc(s.label || label)+'" style="color:'+esc(s.color || (yes?'#FFFFFF':'#000000'))+
          (yes?';background:'+esc(s.background || '#009688')+';border-radius:'+Math.max(0,Math.min(32,Number(s.radius??12)))+'px':'')+
          '">'+esc(s.label || label)+'</button>'+(yes&&s.guarantee?'<small>'+esc(s.guarantee)+'</small>':'')+'</div></div>';
      },
    });
  }
  OS.css('ck-repeat-action',`
    .ck-repeat-action{display:flex;justify-content:center;padding:0 10px 10px}
    .ck-repeat-action.right{justify-content:flex-end}.ck-repeat-action.left{justify-content:flex-start}
    .ck-repeat-action>div{width:min(100%,24rem);text-align:center}
    .ck-repeat-action button{font:inherit;cursor:pointer;border:0;max-width:100%;overflow-wrap:anywhere}
    .ck-repeat-action button:disabled{opacity:.6;cursor:default}
    .ck-repeat-action [data-repeat-action=accept]{width:100%;padding:.85em 1em;font-weight:700}
    .ck-repeat-action [data-repeat-action=decline]{background:none;text-decoration:underline;font-size:14px}
    .ck-repeat-action small{display:block;margin-top:.5em;color:#777}
    .mwt-copy>.os-sec:has(>.ck-repeat-action){width:100%;margin-top:10px}
    .mwt-copy .ck-repeat-action{padding-inline:0}
  `);
})();
