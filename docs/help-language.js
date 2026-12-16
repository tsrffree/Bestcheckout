// Use explicit deep links first. Opening a guide from Settings must not
// change the merchant's own language preference.
function helpLanguage(fallback, render) {
  const languages = {
    en: ['EN', 'English', 'Language', 'Back to BestCheckout home'],
    nl: ['NL', 'Nederlands', 'Taal', 'Terug naar de startpagina van BestCheckout'],
    fr: ['FR', 'Français', 'Langue', 'Retour à l’accueil de BestCheckout'],
    vi: ['VI', 'Tiếng Việt', 'Ngôn ngữ', 'Về trang chủ BestCheckout'],
    zh: ['中', '中文', '语言', '返回 BestCheckout 首页']
  };
  const picker = document.querySelector('#lang');
  const url = new URL(location.href);
  let lang = url.searchParams.get('lang');
  if (!Object.hasOwn(languages, lang)) {
    lang = fallback;
    try {
      const admin = localStorage.getItem('bsio_lang');
      if (admin === 'en' || admin === 'zh') lang = admin;
    } catch { /* Storage disabled. */ }
  }
  picker.innerHTML = Object.entries(languages).map(([key, [label, name]]) =>
    `<button type="button" data-lang="${key}" lang="${key}" title="${name}" aria-label="${name}">${label}</button>`
  ).join('');
  function apply(initial) {
    const current = new URL(location.href);
    current.searchParams.set('lang', lang);
    history.replaceState(history.state, '', current);
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang;
    picker.setAttribute('aria-label', languages[lang][2]);
    document.querySelector('header .brand')?.setAttribute('aria-label', languages[lang][3]);
    for (const button of picker.children) button.setAttribute('aria-pressed', String(button.dataset.lang === lang));
    render(lang, initial);
  }
  picker.onclick = e => {
    const next = e.target.dataset.lang;
    if (!next || next === lang) return;
    lang = next;
    apply(false);
  };
  apply(true);
}
