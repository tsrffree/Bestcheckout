/* Standalone image for offer pages. */
(function () {
  if (!window.OS) return;
  const { esc } = OS;
  const sides = ['top','bottom','left','right'];
  const clamp = (v, fallback = 0) => Math.max(0, Math.min(100, Number.isFinite(+v) && v != null && v !== '' ? +v : fallback));
  const options = list => list.map(([value,label]) => ({value,label}));
  const modes = options([['fit','Fit'],['fill','Fill'],['custom','Custom']]);
  const ratios = {portrait:'4 / 5', square:'1', landscape:'16 / 9'};
  function range(key,label,unit,value,visibleWhen) {
    return {key,label,control:'range',unit,min:0,max:100,step:1,default:value,visibleWhen};
  }
  function deviceFields(device) {
    const key = device + '_width';
    return [{key,label:device === 'desktop' ? 'Desktop width' : 'Mobile width',control:'segmented',options:modes,default:'fill',refreshPanel:true},
      range(key + '_percent','Custom width','%',100,s => s[key] === 'custom')];
  }
  function safeLink(raw) {
    const v = String(raw || '').trim();
    if (!v) return '';
    try { return /^https?:$/.test(new URL(v, location.href).protocol) ? v : ''; } catch (_) { return ''; }
  }
  OS.register('checkout-offer-image', {
    name:'Image', icon:'layers', align:'new', defaultZone:'progress',
    schema:[
      {key:'image',label:'Image',control:'image',default:''},
      {key:'alt',label:'Alternate text',control:'text',default:''},
      {key:'image_link',label:'Link',control:'text',default:'',placeholder:'Paste a link'},
      {sub:'Size'},
      {key:'image_ratio',label:'Aspect ratio',control:'select',selectorPresentation:'dropdown',default:'auto',refreshPanel:true,
        options:options([['auto','Auto'],['portrait','Portrait'],['square','Square'],['landscape','Landscape']])},
      ...deviceFields('desktop'), ...deviceFields('mobile'),
      {key:'align',label:'Image alignment',control:'segmented',default:'center',
        options:options([['left','Left'],['center','Center'],['right','Right']]),
        coerce:v => v === 'justify' ? 'left' : (v || 'center'),
        visibleWhen:s => ['fit','custom'].includes(s.desktop_width) || ['fit','custom'].includes(s.mobile_width) || Number(s.max_width) > 0},
      {key:'image_height',label:'Height',control:'segmented',default:'fit',options:modes.slice(0,2),visibleWhen:s => (s.image_ratio || 'auto') === 'auto'},
      {key:'max_width',label:'Maximum image width',control:'number',min:1,allowEmpty:true,unit:'px',visibleWhen:s => !!s.legacy_image_cap},
      range('corner_radius','Corner radius','px',0),
      {key:'background_color',label:'Background color',control:'color',default:'transparent',allowTransparent:true},
      {sub:'Padding'},
      ...sides.map(side => range('padding_' + side,side[0].toUpperCase() + side.slice(1),'px',0)),
      {sub:'Responsive design'},
      {key:'hide_desktop',label:'Hide on desktop',control:'toggle',default:false},
      {key:'hide_mobile',label:'Hide on mobile',control:'toggle',default:false}
    ],
    migrateImageSettings(raw) {
      if (!raw || raw.desktop_width || !['width','width_auto','padding','padding_more','max_width','align','background_color','hide_desktop','hide_mobile','alt'].some(k => Object.hasOwn(raw,k))) return raw;
      const s = {...raw};
      for (const device of ['desktop','mobile']) {
        s[device + '_width'] = s.width_auto === false ? 'custom' : 'fill';
        s[device + '_width_percent'] = clamp(s.width,100);
      }
      for (const side of sides) s['padding_' + side] = clamp(s.padding_more ? s['padding_' + side] : s.padding,10);
      s.legacy_image_cap = Number(s.max_width) > 0;
      return s;
    },
    render(raw,_blocks,ctx) {
      const s = OS.SECTIONS?.['checkout-offer-image']?.migrateImageSettings(raw) || raw;
      const mob = !!ctx?.mob;
      if (mob ? s.hide_mobile : s.hide_desktop) return '';
      const key = (mob ? 'mobile' : 'desktop') + '_width';
      const width = s[key] === 'fit' ? 'auto' : (s[key] === 'custom' ? clamp(s[key + '_percent'],100) : 100) + '%';
      const ratio = ratios[s.image_ratio] || 'auto';
      const radius = clamp(s.corner_radius);
      const pad = ['top','right','bottom','left'].map(side => clamp(s['padding_' + side]) + 'px').join(' ');
      const cap = Number(s.max_width);
      const style = 'width:' + width + ';max-width:' + (cap > 0 && isFinite(cap) ? 'min(100%,' + cap + 'px)' : '100%') +
        ';aspect-ratio:' + ratio + ';height:' + (ratio === 'auto' && s.image_height === 'fill' ? '100%' : 'auto') + ';border-radius:' + radius + 'px';
      const src = String(s.image || '').trim();
      const media = src ? '<img style="' + style + '" src="' + esc(src) + '" alt="' + esc(s.alt || '') + '">' :
        '<div class="ckimg-empty" style="' + style + (width === 'auto' ? ';width:240px' : '') + ';aspect-ratio:' + (ratio === 'auto' ? '16 / 9' : ratio) + '">Image</div>';
      const link = safeLink(s.image_link);
      const align = s.align === 'justify' ? 'left' : (['right','left'].includes(s.align) ? s.align : 'center');
      const bg = /^#[\da-f]{3,8}$/i.test(s.background_color || '') ? s.background_color : 'transparent';
      return '<section class="cksec ckimg" style="padding:' + pad + ';text-align:' + align + ';background-color:' + bg + '">' +
        (src && link ? '<a href="' + esc(link) + '">' + media + '</a>' : media) + '</section>';
    }
  });
  OS.css('ckimg', `
    .ckimg{width:100%;box-sizing:border-box}
    .ckimg img,.ckimg-empty{display:inline-block;vertical-align:middle;object-fit:cover;box-sizing:border-box}
    .ckimg-empty{display:inline-grid;place-items:center;background:#f4f5f6;color:#62666d;overflow:hidden;text-align:center}
  `);
})();
