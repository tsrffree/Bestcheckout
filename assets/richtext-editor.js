/* 富文本编辑器组件 (text / 文本组件规范)
   Shared rich-text editor for theme editor, product detail, and other surfaces.
   Compact single-row toolbar: Aa | Bold | Italic | Bullet | Number | Link | More
   More panel keeps Text color, Highlight, and Insert icon collapsed.
   Call BSRichText.render / BSRichText.wire; do not fork a second toolbar. */
(function (global) {
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function svg(paths, size) {
    const px = size || 14;
    return '<svg viewBox="0 0 24 24" width="' + px + '" height="' + px + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>';
  }

  const BLOCK_OPTS = [
    { value: 'P', label: 'Paragraph', cls: 'is-p' },
    { value: 'H1', label: 'Heading 1', cls: 'is-h1' },
    { value: 'H2', label: 'Heading 2', cls: 'is-h2' },
    { value: 'H3', label: 'Heading 3', cls: 'is-h3' },
    { value: 'H4', label: 'Heading 4', cls: 'is-h4' },
    { value: 'H5', label: 'Heading 5', cls: 'is-h5' },
    { value: 'H6', label: 'Heading 6', cls: 'is-h6' },
  ];

  const I = {
    chevron: svg('<path d="m7 10 5 5 5-5"/>', 12),
    check: svg('<path d="m5 12 5 5 9-10"/>', 14),
    link: svg('<path d="M10 13a5 5 0 0 0 7.07 0l1.41-1.41a5 5 0 0 0-7.07-7.07L10 5"/><path d="M14 11a5 5 0 0 0-7.07 0L5.5 12.4a5 5 0 0 0 7.07 7.07L14 19"/>'),
    textColor: '<span class="bs-rt-icolor" title="Text color"><span class="bs-rt-icolor-a">A</span><i></i>' + svg('<path d="m8 10 4 4 4-4"/>', 10) + '</span>',
    highlighter: '<span class="bs-rt-ihl" title="Highlight">' + svg('<path d="M5 16 14 7l3 3-9 9H5z"/><path d="M12 9l3 3"/>') + '<i></i>' + svg('<path d="m8 10 4 4 4-4"/>', 10) + '</span>',
    bullet: svg('<circle cx="5" cy="7" r="1.3" fill="currentColor" stroke="none"/><circle cx="5" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="5" cy="17" r="1.3" fill="currentColor" stroke="none"/><path d="M9 7h10M9 12h10M9 17h10"/>'),
    number: svg('<path d="M4 7h2M4 12h2.4M4 17h2"/><path d="M9 7h10M9 12h10M9 17h10"/>'),
    more: svg('<circle cx="6" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="18" cy="12" r="1.4" fill="currentColor" stroke="none"/>'),
    icon: svg('<circle cx="12" cy="12" r="8"/><path d="M8.5 11.2c.4-.8 1.2-1.3 2.1-1.3.8 0 1.5.4 1.9 1M13.5 11.2c.4-.8 1.2-1.3 2.1-1.3"/><path d="M9 14.2c.8.9 1.8 1.4 3 1.4s2.2-.5 3-1.4"/>'),
    database: svg('<ellipse cx="12" cy="5" rx="7" ry="3"/><path d="M5 5v7c0 1.7 3.1 3 7 3s7-1.3 7-3V5"/><path d="M5 12v7c0 1.7 3.1 3 7 3s7-1.3 7-3v-7"/>'),
    search: svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
  };

  function btn(cmd, title, content, disabled) {
    return '<button type="button" class="bs-rt-btn" data-rt-cmd="' + esc(cmd) + '" title="' + esc(title) + '"' + (disabled ? ' disabled' : '') + '>' + content + '</button>';
  }

  function blockMenuHtml(disabled) {
    const items = BLOCK_OPTS.map((o) =>
      '<button type="button" class="bs-rt-block-item ' + o.cls + '" data-rt-block="' + o.value + '" role="option">' +
        '<span>' + esc(o.label) + '</span><span class="bs-rt-block-check" hidden>' + I.check + '</span>' +
      '</button>'
    ).join('');
    // Online paragraph control: compact Aa + chevron (not the word "Paragraph")
    return '<div class="bs-rt-block-wrap">' +
      '<button type="button" class="bs-rt-block-btn" data-rt-block-toggle title="Paragraph" aria-label="Paragraph"' + (disabled ? ' disabled' : '') + '>' +
        '<span class="bs-rt-aa" aria-hidden="true">Aa</span>' + I.chevron +
      '</button>' +
      '<div class="bs-rt-block-menu" hidden data-rt-block-menu role="listbox">' + items + '</div>' +
    '</div>';
  }

  function morePanelHtml(disabled, omitIcon) {
    // Collapsed remainder: Text color / Highlight / Insert icon
    return '<div class="bs-rt-more-panel" hidden data-rt-more-panel>' +
      '<div class="bs-rt-more-row">' +
        btn('foreColor', 'Text color', I.textColor, disabled) +
        btn('hiliteColor', 'Highlight', I.highlighter, disabled) +
        (omitIcon ? '' : btn('insertIcon', 'Insert icon', I.icon, disabled)) +
      '</div>' +
    '</div>';
  }

  function varBtnHtml(disabled) {
    return '<button type="button" class="bs-rt-btn bs-rt-var" data-rt-cmd="insertVariable" aria-haspopup="menu" aria-label="Insert variable" title="Insert variable"' +
      (disabled ? ' disabled' : '') + '><span class="bs-rt-var-mark">{ }</span></button>';
  }

  function isMultilineHtml(html, editorEl) {
    const text = editorEl
      ? String(editorEl.innerText || '').replace(/\u00a0/g, ' ')
      : String(html || '')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/&nbsp;/gi, ' ')
        .replace(/\u00a0/g, ' ');
    if (!text.trim()) return false;
    if ((text.match(/\n/g) || []).length > 0) return true;
    if (editorEl) {
      const blocks = [...editorEl.children].filter((el) =>
        /^(P|DIV|LI|H[1-6]|UL|OL)$/i.test(el.tagName) && String(el.innerText || '').replace(/\u00a0/g, ' ').trim()
      );
      return blocks.length > 1;
    }
    return false;
  }

  function refreshAutoHeight(root, editor) {
    if (!root || !editor || !root.classList.contains('is-autoheight')) return;
    const text = String(editor.innerText || '').replace(/\u00a0/g, ' ');
    const empty = !text.replace(/\n/g, '').trim();
    const tall = !empty && isMultilineHtml('', editor);
    root.classList.toggle('is-tall', tall);
    // Fit height to content: empty = one line; filled = no spare blank line.
    editor.style.height = 'auto';
    const minPx = 36;
    if (empty) {
      editor.style.height = minPx + 'px';
      return;
    }
    editor.style.overflow = 'hidden';
    editor.style.height = Math.max(minPx, editor.scrollHeight) + 'px';
  }

  function safeTitleUrl(value) {
    const url = String(value || '').trim();
    return !!url && !/[\u0000-\u0020\u007f\\]/.test(url) &&
      (/^https?:\/\/[^/]+/i.test(url) || /^mailto:[^@]+@/i.test(url) || /^\/(?!\/)/.test(url) || /^#/.test(url));
  }

  function cleanTitle(html) {
    const doc = new DOMParser().parseFromString(String(html || ''), 'text/html');
    const walk = (node) => {
      if (node.nodeType === 3) return esc(node.textContent);
      if (node.nodeType !== 1 || /^(SCRIPT|STYLE|IFRAME|OBJECT|SVG|MATH)$/.test(node.tagName)) return '';
      let body = Array.from(node.childNodes).map(walk).join('');
      if (/^(B|STRONG)$/.test(node.tagName)) body = '<b>' + body + '</b>';
      if (/^(I|EM)$/.test(node.tagName)) body = '<i>' + body + '</i>';
      if (node.tagName === 'SPAN') {
        if (node.style.fontWeight === 'bold' || Number(node.style.fontWeight) >= 600) body = '<b>' + body + '</b>';
        if (node.style.fontStyle === 'italic') body = '<i>' + body + '</i>';
      }
      if (node.tagName === 'A' && safeTitleUrl(node.getAttribute('href'))) body = '<a href="' + esc(node.getAttribute('href').trim()) + '">' + body + '</a>';
      return body;
    };
    return Array.from(doc.body.childNodes).map(walk).join('');
  }

  function titleHtml(value, legacy) {
    if (value && typeof value === 'object') return cleanTitle(value.html);
    let html = esc(value || '');
    if (legacy && legacy.bold) html = '<b>' + html + '</b>';
    if (legacy && legacy.italic) html = '<i>' + html + '</i>';
    return html;
  }

  function titleText(value) {
    if (!value || typeof value !== 'object') return String(value || '');
    return new DOMParser().parseFromString(cleanTitle(value.html), 'text/html').body.textContent;
  }

  // Untouched legacy strings remain literal text, even when they look like HTML.
  // Edited headings use {html}; edited descriptions use an HTML string.
  function textMarkup(settings, key, fallback, transform) {
    const value = settings[key];
    if (value && typeof value === 'object') return titleHtml(value);
    if (value && settings[key + '_format'] === 'html') return bodyMarkup(value, transform);
    return esc(transform ? transform(value || fallback || '') : value || fallback || '');
  }

  function bodyMarkup(html, transform) {
    const doc = new DOMParser().parseFromString(String(html || ''), 'text/html');
    function walk(n) {
      if (n.nodeType === 3) return esc(transform ? transform(n.textContent) : n.textContent);
      if (n.nodeType !== 1 || /^(SCRIPT|STYLE|SVG|MATH|IFRAME|OBJECT|TEMPLATE)$/.test(n.tagName)) return '';
      const content = Array.from(n.childNodes).map(walk).join('');
      const tag = n.tagName.toLowerCase();
      if (tag === 'br') return '<br>';
      if (!/^(p|div|h[1-6]|b|strong|i|em|ol|ul|li|a|span|font)$/.test(tag)) return content;
      const href = n.getAttribute('href');
      const style = doc.createElement('span').style;
      for (const prop of ['color', 'background-color', 'font-weight', 'font-style']) style.setProperty(prop, n.style.getPropertyValue(prop));
      if (tag === 'font' && n.hasAttribute('color')) style.color = n.getAttribute('color');
      return '<' + tag + (tag === 'a' && safeTitleUrl(href) ? ' href="' + esc(href) + '"' : '') +
        (style.cssText ? ' style="' + esc(style.cssText) + '"' : '') + '>' + content + '</' + tag + '>';
    }
    return Array.from(doc.body.childNodes).map(walk).join('');
  }

  function render(opts) {
    opts = opts || {};
    const id = opts.id || ('bs-rt-' + Math.random().toString(36).slice(2, 10));
    const html = opts.html || '';
    const placeholder = opts.placeholder ?? 'Add description...';
    const connected = !!opts.connected;
    const sourceLabel = opts.sourceLabel || 'Value';
    const attrs = opts.attrs || '';
    const disabled = connected;
    const autoHeight = !!opts.autoHeight;
    const tall = autoHeight && isMultilineHtml(html);
    const variables = Array.isArray(opts.variables) ? opts.variables : [];
    const hasVars = variables.length > 0;
    const inlineTitle = !!opts.inlineTitle;

    const sourcePath = opts.sourcePath || '';
    const sourcePill = connected
      ? ('<div class="bs-rt-source-wrap i18n-skip">' +
          '<button type="button" class="bs-rt-source" data-rt-source data-rt-source-label="' + esc(sourceLabel) + '"' +
            (sourcePath ? ' data-rt-source-path="' + esc(sourcePath) + '"' : '') +
            ' aria-haspopup="menu" title="Dynamic source">' +
            '<span class="bs-rt-source-icon">' + I.database + '</span><span>' + esc(sourceLabel) + '</span>' +
          '</button></div>')
      : '';

    const editor = connected
      ? ('<div class="bs-rt-editor is-bound" data-rt-editor data-rt-bound="1">' + sourcePill + '</div>')
      : ('<div class="bs-rt-editor i18n-skip" role="textbox" aria-label="' + esc(opts.label || placeholder) + '" aria-multiline="' + !inlineTitle + '" contenteditable="true" data-rt-editor data-placeholder="' + esc(placeholder) + '">' + html + '</div>');

    return '<div class="bs-richtext' + (connected ? ' is-bound' : '') + (autoHeight ? ' is-autoheight' : '') + (tall ? ' is-tall' : '') +
      (hasVars ? ' has-vars' : '') + '" data-rt-root data-rt-id="' + esc(id) + '" data-rt-source-label="' + esc(sourceLabel) + '"' +
      (autoHeight ? ' data-rt-autoheight="1"' : '') +
      (inlineTitle ? ' data-rt-inline-title="1"' : '') +
      (hasVars ? ' data-rt-has-vars="1"' : '') + ' ' + attrs + '>' +
      '<div class="bs-rt-toolbar">' +
        (opts.showSource && !connected ? '<button type="button" class="bs-rt-btn" data-rt-source title="Dynamic source" aria-label="Dynamic source">' + I.database + '</button>' : '') +
        (inlineTitle ? '' : blockMenuHtml(disabled)) +
        btn('bold', 'Bold', '<b>B</b>', disabled) +
        btn('italic', 'Italic', '<i>I</i>', disabled) +
        (inlineTitle ? '' : btn('insertUnorderedList', 'Bulleted list', I.bullet, disabled) +
        btn('insertOrderedList', 'Numbered list', I.number, disabled)) +
        btn('createLink', 'Insert link', I.link, disabled) +
        (hasVars ? varBtnHtml(disabled) : '') +
        (inlineTitle ? '' : '<span class="bs-rt-more-wrap">' +
          btn('more', 'More formatting', I.more, disabled) +
          morePanelHtml(disabled, opts.omitIcon) +
        '</span>') +
      '</div>' +
      editor +
    '</div>';
  }

  // Keep toolbar pops fully visible: .os-right overflow clips absolute panels,
  // so park on body as fixed and nudge inside the right panel / viewport.
  function clearRtPopPos(panel) {
    if (!panel) return;
    panel.removeAttribute('data-rt-pop-live');
    if (panel._rtPopHost && panel.parentElement !== panel._rtPopHost) {
      panel._rtPopHost.appendChild(panel);
    }
    panel.style.position = '';
    panel.style.left = '';
    panel.style.top = '';
    panel.style.right = '';
    panel.style.bottom = '';
    panel.style.zIndex = '';
  }
  function placeRtPop(panel, anchor) {
    if (!panel || !anchor) return;
    if (!panel._rtPopHost) panel._rtPopHost = panel.parentElement;
    if (panel.parentElement !== document.body) document.body.appendChild(panel);
    panel.hidden = false;
    panel.setAttribute('data-rt-pop-live', '1');
    const ar = anchor.getBoundingClientRect();
    const host = anchor.closest('.os-right') || anchor.closest('.os-fld');
    const pr = host ? host.getBoundingClientRect() : null;
    const pad = 8;
    panel.style.position = 'fixed';
    panel.style.right = 'auto';
    panel.style.bottom = 'auto';
    panel.style.zIndex = '260';
    panel.style.left = '0px';
    panel.style.top = '0px';
    const mw = panel.offsetWidth || 120;
    const mh = panel.offsetHeight || 44;
    // Prefer right-align under the More button (toolbar sits at the panel edge)
    let left = ar.right - mw;
    let top = ar.bottom + 4;
    const maxRight = Math.min(window.innerWidth - pad, pr ? pr.right - pad : window.innerWidth - pad);
    const minLeft = Math.max(pad, pr ? pr.left + pad : pad);
    if (left + mw > maxRight) left = maxRight - mw;
    if (left < minLeft) left = minLeft;
    if (top + mh > window.innerHeight - pad) {
      const above = ar.top - 4 - mh;
      if (above >= pad) top = above;
    }
    panel.style.left = Math.round(left) + 'px';
    panel.style.top = Math.round(top) + 'px';
  }

  function closeAllPops(except) {
    document.querySelectorAll('.bs-rt-more-panel').forEach((p) => {
      if (p === except) return;
      p.hidden = true;
      clearRtPopPos(p);
    });
    document.querySelectorAll('.bs-rt-block-menu').forEach((p) => {
      if (p !== except) p.hidden = true;
    });
    document.querySelectorAll('.bs-rt-icon-pop, .bs-rt-source-pop, .bs-rt-color-pop, .bs-rt-var-pop').forEach((p) => {
      if (p !== except) p.remove();
    });
  }

  function iconOptions() {
    const api = global.OS_THEME_ICONS;
    if (api && typeof api.options === 'function') {
      return api.options(false);
    }
    return [
      { value: 'star', label: 'Star' },
      { value: 'heart', label: 'Heart' },
      { value: 'check-mark', label: 'Check Mark' },
      { value: 'truck', label: 'Truck' },
      { value: 'leaf', label: 'Leaf' },
      { value: 'fire', label: 'Fire' },
    ];
  }

  function iconSvg(name) {
    const api = global.OS_THEME_ICONS;
    if (api && typeof api.svg === 'function') return api.svg(name, 18) || '';
    return '';
  }

  function openIconPicker(anchor, editor, sync) {
    closeAllPops();
    const pop = document.createElement('div');
    pop.className = 'bs-rt-icon-pop i18n-skip';
    pop.setAttribute('role', 'menu');
    const items = iconOptions().map((o) => {
      const mark = iconSvg(o.value) || ('<span class="bs-rt-icon-fallback">' + esc(o.label.charAt(0)) + '</span>');
      return '<button type="button" data-rt-icon="' + esc(o.value) + '" title="' + esc(o.label) + '">' + mark + '</button>';
    }).join('');
    pop.innerHTML = '<div class="bs-rt-icon-title">Insert icon</div><div class="bs-rt-icon-grid">' + items + '</div>';
    document.body.appendChild(pop);
    const rect = anchor.getBoundingClientRect();
    pop.style.left = Math.max(8, Math.min(rect.left, window.innerWidth - 280)) + 'px';
    pop.style.top = (rect.bottom + 6) + 'px';
    pop.querySelectorAll('[data-rt-icon]').forEach((b) => {
      b.onclick = () => {
        const name = b.getAttribute('data-rt-icon');
        const svgHtml = iconSvg(name);
        if (!svgHtml) return;
        editor.focus();
        try {
          document.execCommand('insertHTML', false, '<span class="bs-rt-inline-icon" contenteditable="false" data-icon="' + esc(name) + '">' + svgHtml + '</span>&nbsp;');
        } catch (e) {}
        sync();
        pop.remove();
      };
    });
    const close = (e) => {
      if (!pop.contains(e.target) && e.target !== anchor) {
        pop.remove();
        document.removeEventListener('mousedown', close);
      }
    };
    setTimeout(() => document.addEventListener('mousedown', close), 0);
  }

  function insertPlainToken(editor, token, sync) {
    if (!editor || !token) return;
    editor.focus();
    let ok = false;
    try { ok = document.execCommand('insertText', false, token); } catch (e) { ok = false; }
    if (!ok) {
      try { ok = document.execCommand('insertHTML', false, esc(token)); } catch (e2) { ok = false; }
    }
    if (!ok) editor.insertAdjacentText('beforeend', token);
    if (typeof sync === 'function') sync();
  }

  function openVariablePicker(anchor, editor, variables, sync, savedRange) {
    closeAllPops();
    const list = Array.isArray(variables) ? variables : [];
    if (!list.length) return;
    const pop = document.createElement('div');
    const range = saveEditorSelection(editor) || savedRange || document.createRange();
    if (!editor.contains(range.commonAncestorContainer)) { range.selectNodeContents(editor); range.collapse(false); }
    pop.className = 'bs-rt-var-pop';
    pop.setAttribute('role', 'menu');
    pop.innerHTML = '<div class="bs-rt-icon-title">Insert variable</div>' +
      list.map((v) => {
        const value = String((v && v.value) || '');
        const label = String((v && v.label) || value);
        return '<button type="button" data-rt-var="' + esc(value) + '">' +
          '<span class="bs-rt-var-token">' + esc(value) + '</span>' +
          '<span class="bs-rt-var-label">' + esc(label) + '</span></button>';
      }).join('');
    document.body.appendChild(pop);
    const rect = anchor.getBoundingClientRect();
    pop.style.left = Math.max(8, Math.min(rect.left, window.innerWidth - 280)) + 'px';
    pop.style.top = (rect.bottom + 6) + 'px';
    if (pop.getBoundingClientRect().bottom > innerHeight) pop.style.top = Math.max(4, rect.top - pop.offsetHeight - 4) + 'px';
    pop.addEventListener('keydown', e => {
      if (e.key === 'Escape') { pop.remove(); restoreEditorSelection(editor, range); }
    });
    pop.querySelector('button').focus({ preventScroll: true });
    pop.querySelectorAll('[data-rt-var]').forEach((b) => {
      b.onclick = () => {
        restoreEditorSelection(editor, range);
        insertPlainToken(editor, b.getAttribute('data-rt-var'), sync);
        pop.remove();
      };
    });
    const close = (e) => {
      if (!pop.contains(e.target) && e.target !== anchor && !(anchor.contains && anchor.contains(e.target))) {
        pop.remove();
        document.removeEventListener('mousedown', close);
      }
    };
    setTimeout(() => document.addEventListener('mousedown', close), 0);
  }

  function resolveSourceOptions(opts) {
    if (!opts) return [];
    if (typeof opts.sourceOptions === 'function') {
      try { return opts.sourceOptions() || []; } catch (e) { return []; }
    }
    return opts.sourceOptions || [];
  }

  function saveEditorSelection(editor) {
    try {
      const sel = window.getSelection();
      if (!sel || !sel.rangeCount) return null;
      const range = sel.getRangeAt(0);
      if (!editor || !editor.contains(range.commonAncestorContainer)) return null;
      return range.cloneRange();
    } catch (e) { return null; }
  }

  function restoreEditorSelection(editor, range) {
    if (!editor) return;
    editor.focus();
    try {
      const sel = window.getSelection();
      if (!sel) return;
      sel.removeAllRanges();
      if (range) sel.addRange(range);
    } catch (e) { /* ignore */ }
  }

  function insertMetafieldChip(editor, path, label, sync) {
    if (!editor || !path) return;
    const chip = '<span class="bs-rt-mf-chip" contenteditable="false" data-mf-path="' + esc(path) + '">' +
      '<span class="bs-rt-mf-ico">' + I.database + '</span>' + esc(label || path) +
      '</span>\u00a0';
    editor.focus();
    let ok = false;
    try { ok = document.execCommand('insertHTML', false, chip); } catch (e) { ok = false; }
    if (!ok) {
      const sel = window.getSelection();
      if (sel && sel.rangeCount) {
        const range = sel.getRangeAt(0);
        range.deleteContents();
        const holder = document.createElement('span');
        holder.innerHTML = chip;
        const nodes = Array.prototype.slice.call(holder.childNodes);
        nodes.forEach((n) => range.insertNode(n));
        range.collapse(false);
        sel.removeAllRanges();
        sel.addRange(range);
      } else {
        editor.insertAdjacentHTML('beforeend', chip);
      }
    }
    if (typeof sync === 'function') sync();
  }

  function filterSourceOptions(options, query) {
    const q = String(query || '').trim().toLowerCase();
    if (!q) return options.slice();
    return options.filter((o) => {
      const label = String(o.label || '').toLowerCase();
      const value = String(o.value || '').toLowerCase();
      return label.indexOf(q) >= 0 || value.indexOf(q) >= 0;
    });
  }

  function sourceListButtonsHtml(options, currentPath) {
    if (!options.length) return '<div class="bs-rt-source-empty">No matching sources</div>';
    return options.map((o) => {
      const on = currentPath && String(o.value) === String(currentPath);
      return '<button type="button" data-rt-pick-source="' + esc(o.value) + '" data-rt-pick-label="' + esc(o.label) + '"' + (on ? ' class="on"' : '') + '>' +
        '<span>' + I.database + '</span>' + esc(o.label) +
      '</button>';
    }).join('');
  }

  // Shared dynamic-source picker: crumb + search + selectable list (chip insert or whole-field bind).
  function openSourcePickerList(pop, opts) {
    const options = resolveSourceOptions(opts);
    const currentPath = opts.currentPath || '';
    const crumb = opts.crumbHtml || '<div class="bs-rt-source-crumb">Template <span>›</span> Product</div>';
    pop.classList.add('is-list');
    pop.innerHTML = crumb +
      '<div class="bs-rt-source-search">' +
        '<span class="bs-rt-source-search-ico" aria-hidden="true">' + I.search + '</span>' +
        '<input type="text" data-rt-source-q placeholder="Search" autocomplete="off">' +
      '</div>' +
      '<div class="bs-rt-source-list" data-rt-source-list>' +
        (options.length
          ? sourceListButtonsHtml(options, currentPath)
          : '<div class="bs-rt-source-empty">No metafields available</div>') +
      '</div>';
    const listEl = pop.querySelector('[data-rt-source-list]');
    const search = pop.querySelector('[data-rt-source-q]');
    const wirePicks = () => {
      pop.querySelectorAll('[data-rt-pick-source]').forEach((btn) => {
        btn.onclick = () => {
          const path = btn.getAttribute('data-rt-pick-source') || '';
          const label = btn.getAttribute('data-rt-pick-label') || path;
          if (typeof opts.onPick === 'function') opts.onPick(path, label);
        };
      });
    };
    wirePicks();
    if (search) {
      search.addEventListener('input', () => {
        if (!listEl) return;
        listEl.innerHTML = sourceListButtonsHtml(filterSourceOptions(options, search.value), currentPath);
        wirePicks();
      });
      setTimeout(() => { try { search.focus(); } catch (e) { /* ignore */ } }, 0);
    }
  }

  function openSourceMenu(field, editor, key, onChange, bound, opts) {
    closeAllPops();
    opts = opts || {};
    const sourceLabel = field.getAttribute('data-rt-source-label') || opts.fixedSourceLabel || 'Value';
    const mode = opts.sourceMode || field.getAttribute('data-rt-source-mode') || 'fixed';
    const options = resolveSourceOptions(opts);
    // Metafields mode inserts inline variable chips — never blank the editor into a bound pill.
    const chipMode = mode === 'metafields';
    const connected = !chipMode && !opts.forcePicker && (bound || field.classList.contains('is-connected') || field.classList.contains('bs-rt-source'));
    const savedRange = chipMode ? (opts.savedRange || saveEditorSelection(editor)) : null;
    const currentPath = opts.currentPath || field.getAttribute('data-rt-source-path') || '';
    const pop = document.createElement('div');
    pop.className = 'bs-rt-source-pop i18n-skip';
    pop.setAttribute('role', 'menu');

    // Grow to fit long source labels on one line; expand left inside .os-right
    // (same clamp pattern as placeRtPop / image Change menu).
    const placePop = () => {
      const rect = field.getBoundingClientRect();
      const clip = field.closest('.os-right') || field.closest('.os-left');
      const cr = clip ? clip.getBoundingClientRect() : null;
      const pad = 8;
      const maxRight = Math.min(window.innerWidth - pad, cr ? cr.right - pad : window.innerWidth - pad);
      const minLeft = Math.max(pad, cr ? cr.left + pad : pad);
      const maxW = Math.max(220, maxRight - minLeft);
      pop.style.boxSizing = 'border-box';
      pop.style.width = 'auto';
      pop.style.minWidth = '280px';
      pop.style.maxWidth = maxW + 'px';
      let pw = Math.ceil(pop.offsetWidth || 280);
      if (pw < 280) pw = 280;
      if (pw > maxW) pw = maxW;
      pop.style.width = pw + 'px';
      let left = rect.right - pw;
      if (left < minLeft) left = minLeft;
      if (left + pw > maxRight) left = Math.max(minLeft, maxRight - pw);
      let top = rect.bottom + 6;
      const ph = pop.offsetHeight || 120;
      if (top + ph > window.innerHeight - pad) {
        const above = rect.top - 6 - ph;
        if (above >= pad) top = above;
      }
      pop.style.left = Math.round(left) + 'px';
      pop.style.top = Math.round(top) + 'px';
    };

    const attachClose = () => {
      const close = (e) => {
        if (!pop.contains(e.target) && e.target !== field && !field.contains(e.target)) {
          pop.remove();
          document.removeEventListener('mousedown', close);
        }
      };
      setTimeout(() => document.addEventListener('mousedown', close), 0);
    };

    if (connected && !opts.forcePicker) {
      pop.innerHTML = '<div class="bs-rt-source-crumb">Template <span>›</span> Product <span>›</span> ' + esc(sourceLabel) + '</div>' +
        '<button type="button" data-rt-change-source><span>' + I.database + '</span>Change dynamic source</button>' +
        '<button type="button" data-rt-edit-source><span>' + svg('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>') + '</span>Edit value</button>' +
        '<button type="button" class="danger" data-rt-remove-source><span>' + svg('<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m2 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/>') + '</span>Remove dynamic source</button>';
      document.body.appendChild(pop);
      placePop();
      const edit = pop.querySelector('[data-rt-edit-source]');
      if (edit) edit.onclick = () => {
        pop.remove();
        const notify = opts.toast || global.toast;
        if (typeof notify === 'function') notify('Edit this value on the product details page');
      };
      const change = pop.querySelector('[data-rt-change-source]');
      if (change) change.onclick = () => {
        openSourcePickerList(pop, {
          sourceOptions: options,
          currentPath: currentPath,
          crumbHtml: '<div class="bs-rt-source-crumb">Template <span>›</span> Product</div>',
          onPick: (path) => {
            pop.remove();
            onChange(key + '_dynamic_source', path || true, true);
          },
        });
        placePop();
      };
      const remove = pop.querySelector('[data-rt-remove-source]');
      if (remove) remove.onclick = () => {
        pop.remove();
        onChange(key + '_dynamic_source', false, true);
      };
      attachClose();
      return;
    }

    // Disconnected / chip mode: same searchable list component for every richtext source.
    document.body.appendChild(pop);
    openSourcePickerList(pop, {
      sourceOptions: options,
      currentPath: chipMode ? '' : currentPath,
      crumbHtml: chipMode
        ? '<div class="bs-rt-source-crumb">Template <span>›</span> Product <span>›</span> Metafields</div>'
        : '<div class="bs-rt-source-crumb">Template <span>›</span> Product</div>',
      onPick: (path, label) => {
        pop.remove();
        if (!path) return;
        if (chipMode) {
          if (!editor) return;
          onChange(key + '_dynamic_source', false, false);
          restoreEditorSelection(editor, savedRange);
          insertMetafieldChip(editor, path, label, () => onChange(key, editor.innerHTML, false));
          return;
        }
        onChange(key + '_dynamic_source', path, true);
      },
    });
    placePop();
    attachClose();
  }

  function wire(el, onChange, opts) {
    opts = opts || {};
    const key = el.getAttribute('data-fkey') || opts.key || '';
    const editor = el.querySelector('[data-rt-editor]');
    if (!editor) return;
    const bound = editor.getAttribute('data-rt-bound') === '1';
    const inlineTitle = el.hasAttribute('data-rt-inline-title');
    const autoHeight = el.getAttribute('data-rt-autoheight') === '1' || !!opts.autoHeight;
    const variables = Array.isArray(opts.variables) ? opts.variables : [];
    let lastTextRange = null;
    editor.addEventListener('focusout', () => { lastTextRange = saveEditorSelection(editor) || lastTextRange; });
    if (autoHeight) el.classList.add('is-autoheight');
    const sync = () => {
      if (bound) return;
      if (autoHeight) refreshAutoHeight(el, editor);
      onChange(key, inlineTitle ? { html: cleanTitle(editor.innerHTML) } : editor.innerHTML, false);
    };
    if (!bound) {
      editor.addEventListener('input', sync);
      if (inlineTitle) {
        editor.style.fontWeight = '400';
        editor.style.fontStyle = 'normal';
        editor.addEventListener('paste', (e) => {
          e.preventDefault();
          document.execCommand('insertText', false, e.clipboardData.getData('text/plain').replace(/\r?\n/g, ' '));
          sync();
        });
        editor.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') e.preventDefault();
          if ((e.ctrlKey || e.metaKey) && ['u'].includes(e.key.toLowerCase())) e.preventDefault();
        });
      }
      if (autoHeight) refreshAutoHeight(el, editor);
    }

    const fld = el.closest('.os-fld') || el.parentElement;
    const sourceButtons = (fld || el).querySelectorAll('[data-rt-source]');
    let pendingMfRange = null;
    sourceButtons.forEach((btn) => {
      // Capture caret before the meta button steals focus (chip-at-cursor insert).
      btn.addEventListener('mousedown', () => {
        pendingMfRange = saveEditorSelection(editor);
      });
      btn.onclick = (event) => {
        event.preventDefault();
        event.stopPropagation();
        openSourceMenu(btn, editor, key, onChange, bound, Object.assign({}, opts, {
          savedRange: pendingMfRange,
        }));
        pendingMfRange = null;
      };
    });

    const moreBtn = el.querySelector('[data-rt-cmd="more"]');
    const morePanel = el.querySelector('[data-rt-more-panel]');
    let onMoreOutside = null;
    const unbindMoreOutside = () => {
      if (!onMoreOutside) return;
      document.removeEventListener('mousedown', onMoreOutside, true);
      onMoreOutside = null;
    };
    const closeMorePanel = () => {
      if (!morePanel) return;
      morePanel.hidden = true;
      clearRtPopPos(morePanel);
      unbindMoreOutside();
    };
    const bindMoreOutside = () => {
      unbindMoreOutside();
      onMoreOutside = (e) => {
        if (!morePanel || morePanel.hidden) { unbindMoreOutside(); return; }
        if (morePanel.contains(e.target)) return;
        if (moreBtn && (e.target === moreBtn || moreBtn.contains(e.target))) return;
        // Color / icon sub-pops are body-level; keep More open while they are used
        if (e.target.closest && e.target.closest('.bs-rt-color-pop, .bs-rt-icon-pop')) return;
        closeMorePanel();
      };
      setTimeout(() => document.addEventListener('mousedown', onMoreOutside, true), 0);
    };
    if (moreBtn && morePanel) {
      moreBtn.onclick = (event) => {
        event.preventDefault();
        event.stopPropagation();
        if (moreBtn.disabled) return;
        const willOpen = morePanel.hidden;
        closeAllPops(morePanel);
        if (willOpen) {
          placeRtPop(morePanel, moreBtn);
          bindMoreOutside();
        } else {
          closeMorePanel();
        }
      };
    }

    const blockToggle = el.querySelector('[data-rt-block-toggle]');
    const blockMenu = el.querySelector('[data-rt-block-menu]');
    let currentBlock = 'P';
    const syncBlockUI = () => {
      const hit = BLOCK_OPTS.find((o) => o.value === currentBlock) || BLOCK_OPTS[0];
      if (blockToggle) {
        blockToggle.title = global.I18N?.t?.(hit.label) || hit.label;
        blockToggle.setAttribute('aria-label', blockToggle.title);
      }
      if (blockMenu) {
        blockMenu.querySelectorAll('[data-rt-block]').forEach((item) => {
          const on = item.getAttribute('data-rt-block') === currentBlock;
          item.classList.toggle('is-on', on);
          const check = item.querySelector('.bs-rt-block-check');
          if (check) check.hidden = !on;
        });
      }
    };
    syncBlockUI();
    if (blockToggle && blockMenu) {
      const blockWrap = blockToggle.closest('.bs-rt-block-wrap') || blockMenu.parentElement;
      let onBlockOutside = null;
      const unbindBlockOutside = () => {
        if (!onBlockOutside) return;
        document.removeEventListener('mousedown', onBlockOutside, true);
        onBlockOutside = null;
      };
      const closeBlockMenu = () => {
        blockMenu.hidden = true;
        unbindBlockOutside();
      };
      const bindBlockOutside = () => {
        unbindBlockOutside();
        onBlockOutside = (e) => {
          if (blockMenu.hidden) { unbindBlockOutside(); return; }
          if (blockWrap && blockWrap.contains(e.target)) return;
          // Click outside = abandon local block selection and collapse the list
          closeBlockMenu();
        };
        setTimeout(() => document.addEventListener('mousedown', onBlockOutside, true), 0);
      };
      blockToggle.onclick = (event) => {
        event.preventDefault();
        event.stopPropagation();
        if (blockToggle.disabled) return;
        const willOpen = blockMenu.hidden;
        closeAllPops(blockMenu);
        blockMenu.hidden = !willOpen;
        if (willOpen) bindBlockOutside();
        else unbindBlockOutside();
      };
      blockMenu.querySelectorAll('[data-rt-block]').forEach((item) => {
        item.onmousedown = (e) => e.preventDefault();
        item.onclick = () => {
          currentBlock = item.getAttribute('data-rt-block') || 'P';
          syncBlockUI();
          closeBlockMenu();
          if (bound) return;
          editor.focus();
          try { document.execCommand('formatBlock', false, '<' + currentBlock + '>'); } catch (e) {}
          sync();
        };
      });
    }

    const exec = (cmd, value) => {
      if (bound) return;
      editor.focus();
      try { document.execCommand(cmd, false, value); } catch (e) {}
      sync();
    };

    const openColorPop = (anchor, kind) => {
      closeAllPops();
      const colors = kind === 'hiliteColor'
        ? ['#fff3bf', '#ffd8a8', '#ffc9c9', '#b2f2bb', '#a5d8ff', '#d0bfff', '#e9ecef', 'transparent']
        : ['#111111', '#616161', '#d92d20', '#e8590c', '#f08c00', '#2f9e44', '#1971c2', '#7048e8'];
      const pop = document.createElement('div');
      pop.className = 'bs-rt-color-pop i18n-skip';
      pop.innerHTML = '<div class="bs-rt-color-grid">' + colors.map((c) =>
        '<button type="button" data-rt-color="' + esc(c) + '" style="' + (c === 'transparent' ? 'background:conic-gradient(#ccc 0 25%,#fff 0 50%,#ccc 0 75%,#fff 0)' : 'background:' + c) + '"></button>'
      ).join('') + '</div>';
      document.body.appendChild(pop);
      const rect = anchor.getBoundingClientRect();
      pop.style.left = Math.max(8, Math.min(rect.left, window.innerWidth - 180)) + 'px';
      pop.style.top = (rect.bottom + 6) + 'px';
      pop.querySelectorAll('[data-rt-color]').forEach((b) => {
        b.onclick = () => {
          const color = b.getAttribute('data-rt-color');
          if (kind === 'hiliteColor') exec('hiliteColor', color === 'transparent' ? '#ffffff' : color);
          else exec('foreColor', color);
          pop.remove();
          closeMorePanel();
        };
      });
      const close = (e) => {
        if (!pop.contains(e.target) && e.target !== anchor && !anchor.contains(e.target)) {
          pop.remove();
          document.removeEventListener('mousedown', close);
        }
      };
      setTimeout(() => document.addEventListener('mousedown', close), 0);
    };

    el.querySelectorAll('[data-rt-cmd]').forEach((button) => {
      const cmd = button.getAttribute('data-rt-cmd');
      if (cmd === 'more') return;
      button.onmousedown = (e) => e.preventDefault();
      button.onclick = () => {
        if (button.disabled) return;
        if (inlineTitle) {
          let range = saveEditorSelection(editor);
          if (!range) {
            range = document.createRange();
            range.selectNodeContents(editor);
          }
          restoreEditorSelection(editor, range);
          if (cmd === 'createLink') {
            let node = range.startContainer.nodeType === 1 ? range.startContainer : range.startContainer.parentElement;
            const anchor = node.closest('a');
            const link = anchor && editor.contains(anchor) ? anchor : null;
            if (link) {
              range.selectNodeContents(link);
              restoreEditorSelection(editor, range);
            }
            const label = 'Link URL (leave empty to remove)';
            const url = window.prompt(global.I18N && global.I18N.t ? global.I18N.t(label) : label, link ? link.getAttribute('href') : 'https://');
            if (url === null) return;
            restoreEditorSelection(editor, range);
            if (!url.trim()) exec('unlink');
            else if (safeTitleUrl(url)) exec('createLink', url.trim());
            return;
          }
        }
        if (cmd === 'insertIcon') {
          openIconPicker(button, editor, sync);
          return;
        }
        if (cmd === 'insertVariable') {
          openVariablePicker(button, editor, variables, sync, lastTextRange);
          return;
        }
        if (cmd === 'createLink') {
          const url = window.prompt(global.I18N?.t?.('Link URL') || 'Link URL', 'https://');
          if (safeTitleUrl(url)) exec(cmd, url.trim());
        } else if (cmd === 'foreColor' || cmd === 'hiliteColor') {
          openColorPop(button, cmd);
          return;
        } else {
          exec(cmd);
        }
        closeMorePanel();
      };
    });
  }

  const STYLE_ID = 'bs-richtext-style';
  function ensureStyles() {
    let st = document.getElementById(STYLE_ID);
    if (!st) {
      st = document.createElement('style');
      st.id = STYLE_ID;
      document.head.appendChild(st);
    }
    st.textContent = [
      '.bs-richtext{width:100%;border:1px solid var(--ctl,#c9cccf);border-radius:8px;background:#fff;overflow:visible}',
      /* Single compact toolbar row — do not wrap B / I / lists / link / more */
      '.bs-rt-toolbar{display:flex;align-items:center;gap:2px;flex-wrap:nowrap;padding:4px 6px;border-bottom:1px solid #e3e3e3;background:#f7f7f7;border-radius:8px 8px 0 0;min-width:0}',
      '.bs-rt-sep{width:1px;height:18px;margin:0 2px;background:#d4d4d4;flex:none}',
      '.bs-rt-btn{min-width:26px;height:26px;padding:0 4px;border:1px solid transparent;border-radius:6px;background:transparent;color:#303030;font:inherit;font-size:12px;line-height:1;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;flex:none}',
      '.bs-rt-btn:hover:not(:disabled){background:#fff;border-color:#d4d4d4}',
      '.bs-rt-btn:disabled{opacity:.45;cursor:default}',
      '.bs-rt-btn svg{width:14px;height:14px;display:block}',
      '.bs-rt-select{height:26px;max-width:120px;border:1px solid #d4d4d4;border-radius:6px;background:#fff;color:#303030;font:inherit;font-size:12px}',
      '.bs-rt-select:disabled{opacity:.45}',
      '.bs-rt-block-wrap{position:relative;display:inline-flex;flex:none}',
      '.bs-rt-block-btn{height:26px;min-width:26px;padding:0 4px;border:1px solid transparent;border-radius:6px;background:transparent;color:#303030;font:inherit;font-size:12px;line-height:1;cursor:pointer;display:inline-flex;align-items:center;gap:1px;white-space:nowrap}',
      '.bs-rt-block-btn:hover:not(:disabled){background:#fff;border-color:#d4d4d4}',
      '.bs-rt-block-btn:disabled{opacity:.45;cursor:default}',
      '.bs-rt-aa{font-size:13px;font-weight:700;letter-spacing:-0.04em;line-height:1;font-family:Georgia,"Times New Roman",serif}',
      '.bs-rt-block-btn svg{width:10px;height:10px;opacity:.7;flex:none}',
      '.bs-rt-block-menu{position:absolute;left:0;top:calc(100% + 4px);z-index:45;min-width:168px;padding:6px;border:1px solid #d9d9d9;border-radius:10px;background:#fff;box-shadow:0 8px 24px rgba(0,0,0,.14)}',
      '.bs-rt-block-menu[hidden]{display:none!important}',
      '.bs-rt-block-item{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;padding:7px 10px;border:0;border-radius:8px;background:#fff;color:#303030;text-align:left;font:inherit;cursor:pointer}',
      '.bs-rt-block-item:hover{background:#f5f6f7}',
      '.bs-rt-block-item.is-on{background:#005bd3;color:#fff}',
      '.bs-rt-block-item.is-on .bs-rt-block-check{color:#fff}',
      '.bs-rt-block-check{display:inline-flex;width:14px;height:14px}',
      '.bs-rt-block-check[hidden]{display:none!important}',
      '.bs-rt-block-check svg{width:14px;height:14px}',
      '.bs-rt-block-item.is-p{font-size:13px;font-weight:400}',
      '.bs-rt-block-item.is-h1{font-size:22px;font-weight:700;line-height:1.2}',
      '.bs-rt-block-item.is-h2{font-size:18px;font-weight:700;line-height:1.25}',
      '.bs-rt-block-item.is-h3{font-size:16px;font-weight:700;line-height:1.3}',
      '.bs-rt-block-item.is-h4{font-size:14px;font-weight:700;line-height:1.35}',
      '.bs-rt-block-item.is-h5{font-size:13px;font-weight:700;line-height:1.4}',
      '.bs-rt-block-item.is-h6{font-size:12px;font-weight:700;line-height:1.4}',
      '.bs-rt-more-wrap{position:relative;display:inline-flex}',
      /* Default absolute; opened state is re-parked fixed via placeRtPop so .os-right cannot clip it */
      '.bs-rt-more-panel{position:absolute;right:0;left:auto;top:calc(100% + 4px);z-index:40;display:flex;flex-direction:column;gap:4px;min-width:auto;padding:6px;border:1px solid #d9d9d9;border-radius:10px;background:#fff;box-shadow:0 8px 24px rgba(0,0,0,.14)}',
      '.bs-rt-more-panel[hidden]{display:none!important}',
      '.bs-rt-more-panel[data-rt-pop-live="1"]{position:fixed}',
      '.bs-rt-more-row{display:flex;align-items:center;gap:2px}',
      '.bs-rt-more-divider{height:1px;margin:2px 4px;background:#e3e3e3}',
      '.bs-rt-icolor,.bs-rt-ihl{display:inline-flex;align-items:center;gap:1px;line-height:1}',
      '.bs-rt-icolor-a{font-weight:700;font-size:13px;line-height:1}',
      '.bs-rt-icolor i,.bs-rt-ihl i{display:block;width:12px;height:3px;border-radius:1px;background:#111;margin:0 1px}',
      '.bs-rt-ihl i{background:#f08c00}',
      '.bs-rt-icolor svg,.bs-rt-ihl svg{width:10px;height:10px;opacity:.7}',
      '.bs-rt-color-pop{position:fixed;z-index:510;padding:8px;border:1px solid #d9d9d9;border-radius:10px;background:#fff;box-shadow:0 8px 24px rgba(0,0,0,.16)}',
      '.bs-rt-color-grid{display:grid;grid-template-columns:repeat(4,28px);gap:6px}',
      '.bs-rt-color-grid button{width:28px;height:28px;padding:0;border:1px solid #d4d4d4;border-radius:6px;cursor:pointer}',
      '.bs-rt-color-grid button:hover{outline:2px solid #005bd3;outline-offset:1px}',
      '.bs-rt-editor{min-height:112px;padding:10px 12px;color:var(--ink,#1a1a1a);font-size:13px;line-height:1.55;outline:none;overflow:auto;background:#fff;border-radius:0 0 8px 8px}',
      '.bs-richtext.is-autoheight .bs-rt-editor{min-height:36px;height:36px;overflow:hidden;padding-top:8px;padding-bottom:8px;box-sizing:border-box}',
      '.bs-richtext.is-autoheight.is-tall .bs-rt-editor{padding-top:10px;padding-bottom:10px}',
      '.bs-rt-editor:empty:before{content:attr(data-placeholder);color:#9aa3b0}',
      '.bs-rt-editor.is-bound{min-height:52px;display:flex;align-items:flex-start}',
      '.bs-rt-editor img,.bs-rt-editor video{display:block;max-width:100%;height:auto;margin:8px 0;border-radius:6px}',
      '.bs-rt-editor a{color:#005bd3;text-decoration:underline}',
      '.bs-rt-editor ul,.bs-rt-editor ol{padding-left:22px;margin:.4em 0}',
      '.bs-rt-editor p{margin:.4em 0}',
      '.bs-richtext.is-autoheight:not(.is-tall) .bs-rt-editor p{margin:0}',
      '.bs-rt-inline-icon{display:inline-flex;vertical-align:-3px;color:currentColor}',
      '.bs-rt-inline-icon svg{width:18px;height:18px;display:block}',
      '.bs-rt-mf-chip{display:inline-flex;align-items:center;gap:5px;max-width:100%;margin:0 1px;padding:2px 8px 2px 6px;border-radius:6px;background:#eaf2ff;color:#005bd3;font-size:12px;font-weight:550;line-height:1.3;vertical-align:baseline;user-select:none;white-space:nowrap}',
      '.bs-rt-mf-chip .bs-rt-mf-ico{display:inline-flex;color:#005bd3}',
      '.bs-rt-mf-chip .bs-rt-mf-ico svg{width:12px;height:12px;display:block}',
      '.bs-rt-source-wrap{display:inline-flex;max-width:100%}',
      '.bs-rt-source{display:inline-flex;align-items:center;gap:6px;max-width:100%;padding:5px 10px 5px 8px;border:0;border-radius:8px;background:#eaf2ff;color:#005bd3;font:inherit;font-size:13px;font-weight:550;line-height:1.2;cursor:pointer}',
      '.bs-rt-source:hover{background:#dceaff}',
      '.bs-rt-source-icon{display:inline-flex;color:#005bd3}',
      '.bs-rt-source-icon svg{width:14px;height:14px;display:block}',
      '.bs-rt-source-pop,.bs-rt-icon-pop{position:fixed;z-index:500;min-width:220px;padding:8px 0;border:1px solid #d9d9d9;border-radius:10px;background:#fff;box-shadow:0 8px 24px rgba(0,0,0,.16);color:#303030}',
      /* min 280; grow with longest label; placePop clamps inside .os-right and expands left */
      '.bs-rt-source-pop.is-list{min-width:280px;width:max-content;max-width:min(380px,calc(100vw - 16px));padding-bottom:4px}',
      '.bs-rt-source-crumb{padding:3px 12px 8px;color:#6b7280;font-size:12px;white-space:nowrap}',
      '.bs-rt-source-crumb span{padding:0 4px;color:#a0a6ad}',
      '.bs-rt-source-search{position:relative;margin:0 10px 8px}',
      '.bs-rt-source-search-ico{position:absolute;left:10px;top:0;bottom:0;display:inline-flex;align-items:center;color:#8a8a8a;pointer-events:none}',
      '.bs-rt-source-search-ico svg{width:14px;height:14px;display:block}',
      '.bs-rt-source-search input{width:100%;box-sizing:border-box;height:32px;padding:0 10px 0 32px;border:1px solid #c9cccf;border-radius:8px;background:#fff;color:#303030;font:inherit;font-size:13px;outline:none}',
      '.bs-rt-source-search input:focus{border-color:#005bd3;box-shadow:0 0 0 1px #005bd3}',
      '.bs-rt-source-pop button{display:flex;align-items:center;gap:9px;width:100%;padding:9px 12px;border:0;background:#fff;color:#303030;text-align:left;font:inherit;font-size:13px;cursor:pointer;white-space:nowrap}',
      '.bs-rt-source-pop button:hover,.bs-rt-source-pop button.on{background:#f5f6f7}',
      /* Remove dynamic source: same warning red bar as image Remove (#FEE1E6 / #8E0B21) */
      '.bs-rt-source-pop button.danger{color:#8E0B21}',
      '.bs-rt-source-pop button.danger:hover,.bs-rt-source-pop button.danger.on{background:#FEE1E6;color:#8E0B21}',
      '.bs-rt-source-pop button.danger span{color:inherit}',
      '.bs-rt-source-pop button span{display:inline-flex;flex:none;width:15px;color:#555}',
      '.bs-rt-source-pop button svg{width:15px;height:15px}',
      '.bs-rt-source-list{max-height:280px;overflow:auto;padding:0 0 4px}',
      '.bs-rt-source-empty{padding:10px 12px;color:#6b7280;font-size:12px}',
      '.bs-rt-icon-pop{padding:10px;min-width:260px}',
      '.bs-rt-icon-title{font-size:12px;font-weight:600;color:#4d4d4d;margin:0 2px 8px}',
      '.bs-rt-icon-grid{display:grid;grid-template-columns:repeat(6,32px);gap:6px}',
      '.bs-rt-icon-grid button{width:32px;height:32px;padding:0;border:1px solid #e3e3e3;border-radius:8px;background:#fff;color:#303030;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}',
      '.bs-rt-icon-grid button:hover{border-color:#005bd3;background:#f4f8ff}',
      '.bs-rt-icon-grid svg{width:16px;height:16px;display:block}',
      '.bs-rt-icon-fallback{font-size:12px;font-weight:700}',
      '.bs-rt-var{min-width:30px}',
      '.bs-rt-var-mark{font-size:12px;font-weight:700;letter-spacing:-0.02em;font-family:ui-monospace,SFMono-Regular,Menlo,monospace}',
      '.bs-rt-var-pop{position:fixed;z-index:500;min-width:220px;max-width:300px;padding:8px 0;border:1px solid #d9d9d9;border-radius:10px;background:#fff;box-shadow:0 8px 24px rgba(0,0,0,.16);color:#303030}',
      '.bs-rt-var-pop .bs-rt-icon-title{padding:0 12px 6px}',
      '.bs-rt-var-pop button{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;padding:9px 12px;border:0;background:#fff;color:#303030;text-align:left;font:inherit;font-size:13px;cursor:pointer}',
      '.bs-rt-var-pop button:hover{background:#f5f6f7}',
      '.bs-rt-var-token{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;font-weight:600;color:#005bd3}',
      '.bs-rt-var-label{color:#6b7280;font-size:12px}',
      '.bs-rt-editor .bs-rt-var-chip,.bs-rt-mf-chip{display:inline-flex}',
    ].join('');
  }

  ensureStyles();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', ensureStyles);
  }

  global.BSRichText = {
    textMarkup, bodyMarkup,
    titleHtml: titleHtml,
    titleText: titleText,
    cleanTitle: cleanTitle,
    icons: I,
    render: render,
    wire: wire,
    ensureStyles: ensureStyles,
  };
})(window);
