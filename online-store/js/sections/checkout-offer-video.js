/* Checkout Theme · Offer video (M2).
   Page-level video above the Offer card. Theme editor owns source/cover/ratio;
   production streaming/CDN remains service-owned. */
(function () {
  if (!window.OS) return;
  const { esc } = OS;

  const PLAY = '<svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true"><path d="M8 5.14v13.72L19 12 8 5.14z"/></svg>';

  function ratioPadding(ratio) {
    if (ratio === '1:1') return '100%';
    if (ratio === '4:3') return '75%';
    return '56.25%'; // 16:9
  }

  OS.register('checkout-offer-video', {
    name: 'Offer video', icon: 'layers', align: 'new',
    schema: [
      { sub: 'Media' },
      { key: 'video_url', label: 'Video URL', control: 'url', default: '',
        info: 'Direct MP4 / WebM URL. Leave empty to preview cover only.' },
      { key: 'poster_image', label: 'Cover image', control: 'image', default: '' },
      { key: 'aspect_ratio', label: 'Aspect ratio', control: 'segmented', default: '16:9', options: [
        { value: '16:9', label: '16:9' },
        { value: '4:3', label: '4:3' },
        { value: '1:1', label: '1:1' },
      ] },
      { key: 'autoplay', label: 'Autoplay (muted)', control: 'toggle', default: false,
        info: 'Editor preview only. Buyers still need a tap when browsers block autoplay.' },
      { sub: 'Style' },
      { key: 'border_radius', label: 'Corner radius', control: 'range', default: 12, min: 0, max: 24, unit: 'px' },
      { key: 'background_color', label: 'Background', control: 'color', default: '#111827', allowTransparent: true },
      { sub: 'Advanced' },
      { key: 'custom_css', label: 'Custom CSS', control: 'custom_css', default: '' },
    ],
    defaults() {
      return {
        // Sample clip for structure demos; merchants replace via Video URL / Cover.
        video_url: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
        poster_image: '',
        aspect_ratio: '16:9',
        autoplay: false,
        border_radius: 12,
        background_color: '#111827',
      };
    },
    render(s) {
      const ratio = s.aspect_ratio || '16:9';
      const radius = s.border_radius == null ? 12 : +s.border_radius;
      const bgRaw = String(s.background_color == null ? '' : s.background_color).trim();
      const bg = !bgRaw ? '#111827' : bgRaw;
      const url = String(s.video_url || '').trim();
      const poster = String(s.poster_image || '').trim();
      const autoplay = !!s.autoplay && !!url;
      const pad = ratioPadding(ratio);
      let media = '';
      if (url) {
        media = '<video class="ckov-video" playsinline' +
          (autoplay ? ' autoplay muted loop' : ' controls') +
          (poster ? ' poster="' + esc(poster) + '"' : '') +
          ' src="' + esc(url) + '"' +
          (autoplay ? '' : '') +
          '></video>';
      } else if (poster) {
        media = '<img class="ckov-poster" src="' + esc(poster) + '" alt="">' +
          '<span class="ckov-play" aria-hidden="true">' + PLAY + '</span>';
      } else {
        media = '<div class="ckov-empty"><span class="ckov-play" aria-hidden="true">' + PLAY + '</span>' +
          '<span>Add a video URL or cover image</span></div>';
      }
      return '<div class="cksec ckov" style="--ckov-radius:' + radius + 'px;--ckov-bg:' + esc(bg) + '">' +
        '<div class="ckov-frame" style="padding-bottom:' + pad + '">' +
          '<div class="ckov-inner">' + media + '</div>' +
        '</div>' +
        (s.custom_css ? '<style>' + s.custom_css + '</style>' : '') +
      '</div>';
    },
  });

  OS.css('ckov', `
  .ckov{width:100%}
  .ckov-frame{position:relative;width:100%;border-radius:var(--ckov-radius,12px);overflow:hidden;background:var(--ckov-bg,#111827)}
  .ckov-inner{position:absolute;inset:0;display:flex;align-items:center;justify-content:center}
  .ckov-video,.ckov-poster{width:100%;height:100%;object-fit:cover;display:block;background:#000}
  .ckov-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:#e5e7eb;font-size:13px;width:100%;height:100%}
  .ckov-play{display:inline-flex;align-items:center;justify-content:center;width:56px;height:56px;border-radius:999px;background:rgba(255,255,255,.92);color:#111827;box-shadow:0 4px 16px rgba(0,0,0,.25)}
  .ckov-poster + .ckov-play{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);pointer-events:none}
  `);
})();
