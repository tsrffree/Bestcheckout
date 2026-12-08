/* Checkout Theme · Offer video / Video.
   Aligns with Shopify Video section capabilities using prototype controls.
   Theme editor owns source/cover/ratio; production streaming/CDN remains service-owned. */
(function () {
  if (!window.OS) return;
  const { esc } = OS;

  const PLAY = '<svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true"><path d="M8 5.14v13.72L19 12 8 5.14z"/></svg>';

  const HEAD_SIZE_LEGACY = { small: 14, medium: 18, large: 24, 'extra-large': 32 };

  function num(v, fb) {
    const n = Number(v);
    return (v == null || v === '' || !isFinite(n)) ? fb : n;
  }

  function headingSizePx(raw, themePx) {
    if (raw != null && HEAD_SIZE_LEGACY[raw] != null) return HEAD_SIZE_LEGACY[raw];
    const n = Number(raw);
    if (Number.isFinite(n) && n > 0) return Math.max(12, Math.min(48, Math.round(n)));
    return themePx;
  }

  function ratioPadding(ratio) {
    if (ratio === '1:1') return '100%';
    if (ratio === '4:3') return '75%';
    return '56.25%';
  }

  function themeTitleColor(fb) {
    if (typeof OS.themeColor === 'function') return OS.themeColor('text_color', fb);
    return fb;
  }

  function themeHeadingSize(fb) {
    if (typeof OS.themeHeadingSize === 'function') return OS.themeHeadingSize(fb);
    return fb != null ? fb : 18;
  }

  function titlePlain(html) {
    return String(html || '').replace(/<[^>]*>/g, '').replace(/&nbsp;/gi, ' ').trim();
  }

  function youtubeId(url) {
    const m = String(url || '').match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
    return m ? m[1] : '';
  }

  function vimeoId(url) {
    const m = String(url || '').match(/vimeo\.com\/(?:video\/)?(\d+)/);
    return m ? m[1] : '';
  }

  function embedFrame(src, title) {
    return '<iframe class="ckov-embed" src="' + esc(src) + '" title="' + esc(title || 'Video') +
      '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen loading="lazy"></iframe>';
  }

  OS.register('checkout-offer-video', {
    name: 'Offer video', icon: 'layers', align: 'new',
    schema: [
      { sub: 'Heading' },
      { key: 'title', label: 'Heading', control: 'richtext', textFormat: 'inline', autoHeight: true, default: '',
        placeholder: 'Add heading',
        info: 'Blank inherits Theme › Typography heading styles. Bold / italic / link apply on selected text.' },
      { key: 'heading_size', label: 'Heading size', control: 'range', default: 18, min: 0, max: 48, step: 1, unit: 'px',
        info: 'Defaults to Theme › Typography › Heading font size. Drag to set an explicit size.' },
      { key: 'title_align', label: 'Heading alignment', control: 'segmented', default: 'left', options: [
        { value: 'left', label: 'Left' },
        { value: 'center', label: 'Center' },
        { value: 'right', label: 'Right' },
      ] },
      { key: 'title_color', label: 'Heading color', control: 'color', default: '', allowTransparent: true,
        blankValue: () => themeTitleColor('#1F1F1F'),
        info: 'Blank inherits Theme › Colors › Text. T = transparent.' },

      { sub: 'Media' },
      { key: 'loop', label: 'Loop video', control: 'toggle', default: false },
      { key: 'hosted_video', label: 'Hosted video', control: 'video', default: '',
        info: 'Pick a video file from the media library. Takes priority over an embed URL when both are set.' },
      { key: 'video_url', label: 'Or embed video from URL', control: 'url', default: '',
        info: 'YouTube, Vimeo, or a direct MP4 / WebM URL. Leave empty to preview cover only.' },
      { key: 'poster_image', label: 'Cover image', control: 'image', default: '' },
      { key: 'video_alt', label: 'Video alt text', control: 'text', default: '',
        placeholder: 'Describe the video for those using screen readers' },
      { key: 'aspect_ratio', label: 'Aspect ratio', control: 'segmented', default: '16:9', options: [
        { value: '16:9', label: '16:9' },
        { value: '4:3', label: '4:3' },
        { value: '1:1', label: '1:1' },
      ] },
      { key: 'autoplay', label: 'Autoplay (muted)', control: 'toggle', default: false,
        info: 'Editor preview only. Buyers still need a tap when browsers block autoplay. Applies to hosted / MP4 sources.' },

      { sub: 'Layout' },
      { key: 'padding_top', label: 'Padding top', control: 'range', default: 0, min: 0, max: 100, step: 1, unit: 'px' },
      { key: 'padding_bottom', label: 'Padding bottom', control: 'range', default: 0, min: 0, max: 100, step: 1, unit: 'px' },

      { sub: 'Style' },
      { key: 'border_radius', label: 'Corner radius', control: 'range', default: 12, min: 0, max: 24, unit: 'px' },
      { key: 'background_color', label: 'Background', control: 'color', default: '#111827', allowTransparent: true },

      { sub: 'Advanced' },
      { key: 'custom_css', label: 'Custom CSS', control: 'custom_css', default: '' },
    ],
    defaults() {
      return {
        title: '',
        heading_size: themeHeadingSize(18),
        title_align: 'left',
        title_color: '',
        loop: false,
        hosted_video: '',
        video_url: '',
        poster_image: '',
        video_alt: '',
        aspect_ratio: '16:9',
        autoplay: false,
        padding_top: 0,
        padding_bottom: 0,
        border_radius: 12,
        background_color: '#111827',
      };
    },
    render(s, _blocks, ctx) {
      const ratio = s.aspect_ratio || '16:9';
      const radius = s.border_radius == null ? 12 : +s.border_radius;
      const bgRaw = String(s.background_color == null ? '' : s.background_color).trim();
      const bg = !bgRaw ? '#111827' : bgRaw;
      const hosted = String(s.hosted_video || '').trim();
      const url = String(s.video_url || '').trim();
      const poster = String(s.poster_image || '').trim();
      const alt = String(s.video_alt || '').trim();
      const loop = !!s.loop;
      const autoplay = !!s.autoplay;
      const pad = ratioPadding(ratio);
      const yt = youtubeId(url);
      const vim = vimeoId(url);

      let media = '';
      if (hosted) {
        media = '<video class="ckov-video" playsinline' +
          (autoplay ? ' autoplay muted' : ' controls') +
          (loop ? ' loop' : '') +
          (poster ? ' poster="' + esc(poster) + '"' : '') +
          (alt ? ' aria-label="' + esc(alt) + '"' : '') +
          ' src="' + esc(hosted) + '"></video>';
      } else if (yt) {
        const qs = 'rel=0' + (autoplay ? '&autoplay=1&mute=1' : '') + (loop ? '&playlist=' + encodeURIComponent(yt) + '&loop=1' : '');
        media = embedFrame('https://www.youtube.com/embed/' + encodeURIComponent(yt) + '?' + qs, alt || 'YouTube video');
      } else if (vim) {
        const qs = (autoplay ? 'autoplay=1&muted=1&' : '') + (loop ? 'loop=1&' : '') + 'title=0&byline=0&portrait=0';
        media = embedFrame('https://player.vimeo.com/video/' + encodeURIComponent(vim) + '?' + qs, alt || 'Vimeo video');
      } else if (url) {
        media = '<video class="ckov-video" playsinline' +
          (autoplay ? ' autoplay muted' : ' controls') +
          (loop ? ' loop' : '') +
          (poster ? ' poster="' + esc(poster) + '"' : '') +
          (alt ? ' aria-label="' + esc(alt) + '"' : '') +
          ' src="' + esc(url) + '"></video>';
      } else if (poster) {
        media = '<img class="ckov-poster" src="' + esc(poster) + '" alt="' + esc(alt) + '">' +
          '<span class="ckov-play" aria-hidden="true">' + PLAY + '</span>';
      } else {
        media = '<div class="ckov-empty"><span class="ckov-play" aria-hidden="true">' + PLAY + '</span>' +
          '<span>Add a video URL or cover image</span></div>';
      }

      const titleRaw = window.BSRichText
        ? BSRichText.textMarkup(s, 'title', '')
        : String(s.title || '');
      const hasTitle = !!titlePlain(titleRaw);
      const align = s.title_align === 'center' || s.title_align === 'right' ? s.title_align : 'left';
      const colorRaw = String(s.title_color == null ? '' : s.title_color).trim();
      const titleColor = colorRaw || themeTitleColor('#1F1F1F');
      const tokens = (ctx && ctx.tokens) || {};
      const ty = tokens.typography || {};
      const headingFont = typeof OS.headingFamily === 'function'
        ? OS.headingFamily(tokens)
        : (ty.heading_font ? "'" + ty.heading_font + "', system-ui, sans-serif" : 'var(--ck-heading-font, inherit)');
      const themePx = typeof OS.headingSize === 'function'
        ? OS.headingSize(tokens, ty.heading_font_size || 18)
        : (ty.heading_font_size || 18);
      const sizePx = headingSizePx(s.heading_size, themePx);
      const headingWeight = ty.font_weight_heading || '600';
      const titleHtml = hasTitle
        ? '<div class="ckov-title" style="text-align:' + align +
          ';color:' + esc(titleColor) +
          ';font-family:' + headingFont +
          ';font-size:' + sizePx + 'px' +
          ';font-weight:' + esc(String(headingWeight)) +
          '">' + titleRaw + '</div>'
        : '';

      const padT = Math.max(0, Math.min(100, num(s.padding_top, 0)));
      const padB = Math.max(0, Math.min(100, num(s.padding_bottom, 0)));
      const shellStyle = 'padding:' + padT + 'px 0 ' + padB + 'px;';

      return '<div class="cksec ckov" style="--ckov-radius:' + radius +
        'px;--ckov-bg:' + esc(bg) + ';' + shellStyle + '">' +
        titleHtml +
        '<div class="ckov-frame" style="padding-bottom:' + pad + '">' +
          '<div class="ckov-inner">' + media + '</div>' +
        '</div>' +
        (s.custom_css ? '<style>' + s.custom_css + '</style>' : '') +
      '</div>';
    },
    hydrate(el) {
      const media = el.querySelector('.ckov-video, .ckov-poster');
      if (!media) return;
      const failed = () => {
        if (!media.isConnected) return;
        const notice = document.createElement('div');
        notice.className = 'ckov-empty';
        notice.setAttribute('role', 'status');
        notice.textContent = media.tagName === 'VIDEO' ? 'Video unavailable.' : 'Cover image unavailable.';
        media.parentElement.replaceChildren(notice);
      };
      media.addEventListener('error', failed, { once: true });
      if (media.error || (media.tagName === 'IMG' && media.complete && !media.naturalWidth)) failed();
    },
  });

  OS.css('ckov', `
  .ckov{width:100%;box-sizing:border-box}
  .ckov-title{margin:0 0 12px;line-height:1.3;word-break:break-word}
  .ckov-title b,.ckov-title strong{font-weight:700}
  .ckov-title i,.ckov-title em{font-style:italic}
  .ckov-title a{color:inherit;text-decoration:underline}
  .ckov-frame{position:relative;width:100%;border-radius:var(--ckov-radius,12px);overflow:hidden;background:var(--ckov-bg,#111827)}
  .ckov-inner{position:absolute;inset:0;display:flex;align-items:center;justify-content:center}
  .ckov-video,.ckov-poster,.ckov-embed{width:100%;height:100%;object-fit:cover;display:block;background:#000;border:0}
  .ckov-embed{object-fit:unset}
  .ckov-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:#e5e7eb;font-size:13px;width:100%;height:100%}
  .ckov-play{display:inline-flex;align-items:center;justify-content:center;width:56px;height:56px;border-radius:999px;background:rgba(255,255,255,.92);color:#111827;box-shadow:0 4px 16px rgba(0,0,0,.25)}
  .ckov-poster + .ckov-play{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);pointer-events:none}
  `);
})();
