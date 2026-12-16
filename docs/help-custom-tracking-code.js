(() => {
  const entries = [...document.querySelectorAll('[data-guide]')].map(node => ({
    node, key: node.dataset.guide, source: [...node.childNodes], code: [...node.querySelectorAll('code')]
  }));
  const images = [...document.querySelectorAll('[data-alt]')].map(node => [node, node.getAttribute('aria-label')]);
  const rows = new Map([...document.querySelectorAll('#events tbody tr')].map(row =>
    [row.querySelector('th code').textContent, row]));

  helpLanguage('zh', (lang, initial) => {
    const index = ['en', 'nl', 'fr', 'vi'].indexOf(lang);
    const text = key => pixelGuide[key][index];
    const path = index < 0 ? '' : `${text('settings')} / ${text('category')}`;
    for (const {node, key, source, code} of entries) {
      if (lang === 'zh') {
        node.replaceChildren(...source);
        continue;
      }
      const value = key === 'crumbs' ? `${text('center')} / ${text('category')}`
        : key === 'path' ? path : key === 'category' ? text(key).replace(' / ', ' · ') : text(key);
      // Move the original code nodes, keeping the executable examples and IDs untouched.
      node.replaceChildren(...value.replace('{path}', path).split(/\{(\d+)\}/).map(
        (part, i) => i % 2 ? code[Number(part)] : part
      ));
    }
    for (const [node, source] of images) node.setAttribute('aria-label',lang === 'zh' ? source : text(node.dataset.alt));
    const translate = (zh, en) => lang === 'zh' ? zh : lang === 'en' ? en : eventTranslations[lang][zh];
    for (const event of helpEvents) {
      const row = rows.get(event.id);
      row.querySelector('span').textContent = translate(event.zh, event.english);
      row.cells[1].textContent = translate(event.desc, event.description) +
        (lang === 'zh' ? '' : ' ') + translate(event.tip, event.note);
    }
    const center = lang === 'zh' ? '帮助中心' : text('center');
    document.querySelector('.help-brand').setAttribute('aria-label', center);
    document.title = `${document.querySelector('h1').textContent} | ${lang === 'fr' || lang === 'vi' ? `${center} BestCheckout` : `BestCheckout ${center}`}`;
    document.querySelector('.toc').setAttribute('aria-label', document.querySelector('.toc strong').textContent);
    document.querySelector('#event-reference-link').search = `?lang=${lang}`;
    if (!initial) document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:'instant'});
  });
})();
