/* BestShopio prototypes — SPA shell + hash router (single persistent chrome).
   Mounted once from index.html into #app. Renders the top header (logo) + a
   persistent sidebar (the real bestvoy-admin menu), and routes by hash WITHOUT
   page reloads — module views are lazy-loaded and mounted into #root.

   A module registers itself as:
     window.VIEWS['orders'] = { render: function(rootEl, rest){...}, unmount: function(){} }
   where `rest` is the part of the hash after the module id (e.g. '5042' for
   #/orders/5042, or 'base' for #/settings/base). Internal navigation just sets
   location.hash; the router re-dispatches. */
(function () {
  var V = '20260827-multi-offers1'; // cache-bust for lazy-loaded module scripts
  var PUBLIC_SHOPIFY_CONNECTION_URL = './?entry=connect-new-shopify-store#/connect-shopify';
  var s = function (p) { return '<svg class="nav-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>'; };
  var ICONS = {
    home: s('<path d="M3 9.5 12 3l9 6.5"/><path d="M5 10v10h14V10"/>'),
    inbox: s('<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>'),
    tag: s('<path d="M12.6 2.6A2 2 0 0 0 11.2 2H4a2 2 0 0 0-2 2v7.2a2 2 0 0 0 .6 1.4l8.7 8.7a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4z"/><circle cx="7.5" cy="7.5" r="1.3"/>'),
    userPen: s('<path d="M2 21a8 8 0 0 1 10.4-7.6"/><circle cx="10" cy="8" r="5"/><path d="M21.4 12.6a2 2 0 0 1 0 2.8L17 19.8 14 20l.2-3 4.4-4.4a2 2 0 0 1 2.8 0z"/>'),
    badgePercent: s('<path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"/><path d="m15 9-6 6"/><path d="M9 9h.01"/><path d="M15 15h.01"/>'),
    newspaper: s('<path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2"/><path d="M16 6h-6v4h6z"/><path d="M16 14h-6M13 18h-3"/>'),
    globe: s('<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14.5 14.5 0 0 0 0 18 14.5 14.5 0 0 0 0-18"/>'),
    analytics: s('<path d="M4 4v16h16"/><rect x="7" y="11" width="3" height="6"/><rect x="12" y="7" width="3" height="10"/><rect x="17" y="13" width="3" height="4"/>'),
    google: s('<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>'),
    facebook: s('<path d="M4 12c0-2.5 2-4.5 4.5-4.5 2 0 3 1.5 3.5 3 .5-1.5 1.5-3 3.5-3 2.5 0 4.5 2 4.5 4.5s-2 4.5-4.5 4.5c-2 0-3-1.5-3.5-3-.5 1.5-1.5 3-3.5 3-2.5 0-4.5-2-4.5-4.5z"/>'),
    settings: s('<circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.1-1.3l2-1.5-2-3.4-2.3 1a7 7 0 0 0-2.3-1.3L14 1h-4l-.3 2.5a7 7 0 0 0-2.3 1.3l-2.3-1-2 3.4 2 1.5A7 7 0 0 0 5 12a7 7 0 0 0 .1 1.3l-2 1.5 2 3.4 2.3-1a7 7 0 0 0 2.3 1.3L10 23h4l.3-2.5a7 7 0 0 0 2.3-1.3l2.3 1 2-3.4-2-1.5A7 7 0 0 0 19 12z"/>'),
    card: s('<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>'),
    coin: s('<circle cx="12" cy="12" r="9"/><path d="M14.5 9a2.5 2 0 0 0-2.5-1.5c-1.5 0-2.5.8-2.5 2s1 1.6 2.5 2 2.5.8 2.5 2-1 2-2.5 2A2.5 2 0 0 1 9.5 16"/><path d="M12 6v12"/>'),
    cart: s('<circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/><path d="M2 3h3l2.4 12.4a1.5 1.5 0 0 0 1.5 1.2h8.7a1.5 1.5 0 0 0 1.5-1.2L22 7H6"/>'),
    code: s('<path d="m16 18 6-6-6-6"/><path d="m8 6-6 6 6 6"/>'),
    pin: s('<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>'),
    search: s('<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>'),
    bell: s('<path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>'),
    help: s('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.2a2.65 2.65 0 1 1 4.36 2.03c-.98.8-1.86 1.34-1.86 2.77"/><path d="M12 17.35h.01"/>'),
    spark: s('<path d="M12 3v3M12 18v3M3 12h3M18 12h3M6.2 6.2l2.1 2.1M15.7 15.7l2.1 2.1M17.8 6.2l-2.1 2.1M8.3 15.7l-2.1 2.1"/><circle cx="12" cy="12" r="3"/>'),
    chevDown: s('<path d="m6 9 6 6 6-6"/>'),
    caret: s('<path d="m9 18 6-6-6-6"/>'),
    menu: s('<path d="M3 6h18M3 12h18M3 18h18"/>'),
    user: s('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
    x: s('<path d="M18 6 6 18M6 6l12 12"/>'),
    collections: s('<path d="m12 2 9 5-9 5-9-5 9-5z"/><path d="m3 12 9 5 9-5"/><path d="m3 17 9 5 9-5"/>'),
    reviews: s('<path d="m12 3 2.9 6 6.1.9-4.5 4.3 1 6.1-5.5-2.9-5.5 2.9 1-6.1L3 9.9 9 9z"/>'),
    page: s('<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/><path d="M9 13h6M9 17h6"/>'),
    apps: s('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/>'),
    refresh: s('<path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v5h-5"/>'),
    box: s('<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>'),
  };
  window.ICONS = ICONS;

  var MENU = window.NAV_MENU || [];
  var SETTINGS = window.NAV_SETTINGS || [];
  var ROUTE_MODULE = window.ROUTE_MODULE || {};
  var SITE = window.SITE || { store: 'Store' };
  var STORES = window.STORES || [];
  // A store's Home state comes from store metadata in production. The query fallback
  // preserves the existing Provisioning -> Home prototype handoff.
  var isNewStore = false, activeStore = null, shopifyConnectionState = 'connected';
  try {
    var query = new URLSearchParams(location.search);
    var qsStore = query.get('store');
    // Hash links resolve against <base href="../"> and reload the app without
    // the query string. Remember the chosen store so that reload stays put.
    try {
      if (qsStore) sessionStorage.setItem('bc-demo-store', qsStore);
      else qsStore = sessionStorage.getItem('bc-demo-store') || '';
    } catch (err) {}
    var connectedStores = STORES.filter(function (store) { return !store.connectStatus; });
    activeStore = connectedStores.filter(function (store) { return store.name === qsStore; })[0] || null;
    if (activeStore) SITE.store = activeStore.name;
    if (!activeStore) activeStore = connectedStores.filter(function (store) { return store.name === SITE.store; })[0] || connectedStores[0] || null;
    if (activeStore) SITE.store = activeStore.name;
    var shopifyQuery = query.get('shopify');
    shopifyConnectionState = (shopifyQuery === 'unlinked' || shopifyQuery === 'pending' || shopifyQuery === 'install' || shopifyQuery === 'failed')
      ? shopifyQuery
      : 'connected';
    // Unlinked stores start in the public connect flow. Pending / install / failed
    // stay in the workspace so merchants can see connection progress.
    if (shopifyConnectionState === 'unlinked') {
      location.replace(PUBLIC_SHOPIFY_CONNECTION_URL);
      return;
    }
    // V1.139 provisioning still sends ?new=1. Normal entry derives the Home from store state.
    isNewStore = !!(activeStore && activeStore.homeState === 'setup') || query.get('new') === '1';
  } catch (e) {}
  window.BESTCHECKOUT_SHOPIFY_CONNECTION = shopifyConnectionState;
  var setupDismissed = false;
  window.VIEWS = window.VIEWS || {};

  var navEl, footEl, settingsBar, root, current = null, loaded = {}, curActiveId = 'home', homeLoaded = null, homeRange = '7d';

  // Sidebar menu source: prefer nav.js buildMenu() (adds enabled pluggable apps), else static MENU.
  function getMenu() { return (typeof window.buildMenu === 'function') ? window.buildMenu() : MENU; }

  // ---------- route parsing ----------
  function parse() {
    var h = (location.hash || '').replace(/^#\/?/, '').split('?')[0];
    var parts = h.split('/').filter(Boolean);
    var first = parts[0] || 'home';
    return { first: first, rest: parts.slice(1).join('/'), settings: first === 'settings' };
  }

  // ---------- sidebar ----------
  function itemHtml(it, activeId) {
    var icon = it.icon ? (ICONS[it.icon] || '') : '';
    if (it.children) {
      var childActive = it.children.some(function (c) { return c.id === activeId; });
      var open = childActive || it.id === activeId;
      var subs = it.children.map(function (c) {
        return '<a class="nav-sub' + (c.id === activeId ? ' active' : '') + '" data-nav-id="' + c.id + '" href="' + c.route + '">' + navText(c.label) + '</a>';
      }).join('');
      return '<div class="nav-group">' +
        '<a class="nav-item nav-parent' + (it.id === activeId || childActive ? ' active' : '') + '" data-nav-id="' + it.id + '" href="' + it.route + '">' + icon + '<span>' + navText(it.label) + '</span></a>' +
        '<div class="nav-subs' + (open ? '' : ' collapsed') + '">' + subs + '</div>' +
      '</div>';
    }
    return '<a class="nav-item' + (it.id === activeId ? ' active' : '') + '" data-nav-id="' + it.id + '" href="' + it.route + '">' + icon + '<span>' + navText(it.label) + '</span></a>';
  }

  function renderSidebar(activeId) {
    // Entries with `_group` are section dividers (nav.js buildMenu returns
    // a flat list with these sentinels). Render them as <div class="nav-group-label">.
    navEl.innerHTML = getMenu().map(function (it) {
      if (it && it._group) return '<div class="nav-group-label">' + navText(it._group) + '</div>';
      return itemHtml(it, activeId);
    }).join('');
    footEl.innerHTML = '';
  }
  function syncSidebar(activeId) {
    if (!navEl || !navEl.querySelector('[data-nav-id]')) {
      renderSidebar(activeId);
      return;
    }
    var byId = {};
    getMenu().forEach(function (it) {
      if (!it || it._group) return;
      byId[it.id] = it;
      if (it.children) it.children.forEach(function (c) { byId[c.id] = c; });
    });
    var links = navEl.querySelectorAll('[data-nav-id]');
    for (var i = 0; i < links.length; i++) {
      var el = links[i];
      var id = el.getAttribute('data-nav-id');
      var it = byId[id];
      var childActive = !!(it && it.children && it.children.some(function (c) { return c.id === activeId; }));
      if (el.classList.contains('nav-parent')) {
        el.classList.toggle('active', id === activeId || childActive);
        var subs = el.parentNode && el.parentNode.querySelector('.nav-subs');
        if (subs) subs.classList.toggle('collapsed', !(childActive || id === activeId));
      } else {
        el.classList.toggle('active', id === activeId);
      }
    }
  }

  // ---------- full-screen Settings modal (matches the live admin) ----------
  var settingsModal = null;
  var settingsHeadEl = null;
  var settingsHeadHandlers = {};
  function navText(s) {
    return (window.I18N && window.I18N.t) ? window.I18N.t(s) : s;
  }
  function settingsNavItem(it, sub) {
    var icon = ICONS[it.icon] || '';
    if (it.children) {
      var childActive = it.children.some(function (c) { return c.id === sub; });
      var subs = it.children.map(function (c) { return '<a class="settings-sub' + (c.id === sub ? ' active' : '') + '" data-settings-id="' + c.id + '" href="' + c.route + '">' + navText(c.label) + '</a>'; }).join('');
      return '<div class="settings-group"><a class="settings-nav-item' + (childActive ? ' active-parent' : '') + '" data-settings-id="' + it.id + '" href="' + it.route + '">' + icon + '<span>' + navText(it.label) + '</span></a><div class="settings-subs">' + subs + '</div></div>';
    }
    return '<a class="settings-nav-item' + (it.id === sub ? ' active' : '') + '" data-settings-id="' + it.id + '" href="' + it.route + '">' + icon + '<span>' + navText(it.label) + '</span></a>';
  }
  function syncSettingsNav(sub) {
    if (!settingsModal) return;
    var items = settingsModal.querySelectorAll('[data-settings-id]');
    for (var i = 0; i < items.length; i++) {
      var el = items[i];
      var id = el.getAttribute('data-settings-id');
      if (el.classList.contains('settings-sub')) {
        el.classList.toggle('active', id === sub);
        continue;
      }
      var it = null;
      for (var j = 0; j < SETTINGS.length; j++) if (SETTINGS[j].id === id) { it = SETTINGS[j]; break; }
      if (it && it.children) {
        el.classList.toggle('active-parent', it.children.some(function (c) { return c.id === sub; }));
        el.classList.remove('active');
      } else {
        el.classList.toggle('active', id === sub);
      }
    }
  }
  function renderSettingsHead(dirty) {
    if (!settingsHeadEl) return;
    var info = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/></svg>';
    settingsHeadEl.classList.toggle('dirty', !!dirty);
    if (dirty) {
      settingsHeadEl.innerHTML =
        '<div class="settings-head-sp"></div>' +
        '<div class="settings-unsaved">' + info + '<span>' + navText('You have unsaved changes') + '</span></div>' +
        '<div class="settings-unsaved-actions"><button class="btn settings-discard" data-st-discard>' + navText('Discard') + '</button><button class="btn btn-primary" data-st-update>' + navText('Update') + '</button></div>';
      settingsHeadEl.querySelector('[data-st-discard]').onclick = function () { if (settingsHeadHandlers.onDiscard) settingsHeadHandlers.onDiscard(); };
      settingsHeadEl.querySelector('[data-st-update]').onclick = function () { if (settingsHeadHandlers.onUpdate) settingsHeadHandlers.onUpdate(); };
    } else {
      settingsHeadEl.innerHTML = '<span class="settings-modal-title">' + navText('Settings') + '</span><a class="settings-modal-x" href="#/orders" title="' + navText('Close') + '">' + ICONS.x + '</a>';
    }
  }
  function renderSettings(p) {
    var sub = p.rest.split('/')[0] || 'base';
    if (!settingsModal) {
      settingsModal = document.createElement('div');
      settingsModal.className = 'settings-modal';
      settingsModal.innerHTML =
        '<header class="settings-modal-head"></header>' +
        '<div class="settings-modal-body"><nav class="settings-nav scroll-thin"></nav><div class="settings-content scroll-thin" id="settings-content"></div></div>';
      document.body.appendChild(settingsModal);
      settingsHeadEl = settingsModal.querySelector('.settings-modal-head');
      renderSettingsHead(false);
      window.SettingsChrome = { setDirty: function (dirty, h) { if (h) settingsHeadHandlers = h; renderSettingsHead(dirty); } };
      settingsModal.querySelector('.settings-nav').innerHTML = SETTINGS.map(function (it) { return settingsNavItem(it, sub); }).join('');
    } else {
      syncSettingsNav(sub);
    }
    var contentEl = settingsModal.querySelector('#settings-content');
    var ready = window.VIEWS && window.VIEWS.settings && window.VIEWS.settings.render;
    if (!ready) contentEl.innerHTML = '<div class="placeholder">' + navText('Loading…') + '</div>';
    loadModule('settings').then(function () {
      if (!parse().settings) return;
      var v = window.VIEWS.settings;
      if (v && v.render) v.render(contentEl, p.rest);
      if (window.UI) window.UI.scan(contentEl); // enhance settings selects right after render
      contentEl.scrollTop = 0;
    });
  }
  function removeSettings() { if (settingsModal) { settingsModal.remove(); settingsModal = null; settingsHeadEl = null; settingsHeadHandlers = {}; window.SettingsChrome = null; } }

  var accountModal = null;
  var lastShopHash = '#/home';
  var restoreShopView = false;
  var MCP_URL = 'https://mcp.bestcheckout.com';
  var mcpToken = { value: 'bcmcp_live_7k9m2q4x8n3p', shops: 'all', lastUsed: '2 hours ago' };
  var MCP_CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';
  function shellEsc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function mcpShops() { return window.STORES || []; }
  function mcpShopScope(shops) {
    return shops === 'all' ? 'All ' + mcpShops().length + ' shops' : shops.join(', ');
  }
  function mcpNewToken() {
    return 'bcmcp_live_' + Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 8);
  }
  function setHdrAiOn(on) {
    var el = document.querySelector('.hdr-ai');
    if (el) el.classList.toggle('is-on', !!on);
  }
  function closeAccountAi() {
    if (!accountModal) return;
    document.removeEventListener('keydown', onAccountAiEsc, true);
    accountModal.remove();
    accountModal = null;
    setHdrAiOn(false);
  }
  function onAccountAiEsc(e) {
    if (e.key === 'Escape' && accountModal) closeAccountAiRoute();
  }
  function closeAccountAiRoute() {
    closeAccountAi();
    if (parse().first === 'account') {
      var dest = lastShopHash || '#/home';
      if ((location.hash || '') !== dest) {
        restoreShopView = true;
        location.hash = dest;
      }
    }
  }
  function ensureShopUnderlay() {
    if (current) return Promise.resolve();
    renderSidebar('home');
    return loadHomeDependencies().then(function () {
      if (current) return;
      renderHome();
      current = 'home';
    });
  }
  function renderAccountAiContent() {
    if (!accountModal) return;
    var contentEl = accountModal.querySelector('#acct-ai-content');
    var shops = mcpToken.shops;
    contentEl.innerHTML =
      '<div class="mcp-stack">' +
        '<div class="mcp-grid">' +
          '<div class="mcp-card"><div class="mcp-field"><div class="mcp-field-head"><strong>Connection address</strong></div>' +
            '<div class="mcp-url"><code>' + shellEsc(MCP_URL) + '</code><button class="btn btn-gray" data-copy-mcp>Copy</button></div></div></div>' +
          '<div class="mcp-card"><div class="mcp-field"><div class="mcp-field-head"><strong>Access token</strong></div>' +
            '<div class="mcp-url"><code>' + shellEsc(mcpToken.value) + '</code>' +
              '<button class="btn btn-gray" data-copy-token>Copy</button><button class="btn btn-gray" data-mcp-rotate>Rotate token</button></div>' +
            '<div class="mcp-meta"><span>' + shellEsc(mcpShopScope(shops)) + '</span> · <span>Last used ' + shellEsc(mcpToken.lastUsed) + '</span>' +
              ' · <button class="btn btn-gray" style="height:26px;padding:0 8px;margin-left:4px" data-mcp-shops>Shop access</button>' +
            '</div></div></div>' +
          '<div class="mcp-card">' +
            '<div class="mcp-card-head"><strong>Claude Code, Codex, Cursor, Gemini CLI, and others</strong></div>' +
            '<p class="mcp-how">Copy the address and the token above, add an MCP server in the tool, paste the address as the server URL, and paste the token as the Authorization Bearer header.</p></div>' +
          '<div class="mcp-card">' +
            '<div class="mcp-card-head mcp-card-head--split"><strong>Claude.ai on the web</strong>' +
              '<a class="mcp-preview" href="oauth/consent.html?client=Claude" target="_blank" rel="noopener">Preview authorization</a></div>' +
            '<p class="mcp-how">Open Customize → Connectors → Add custom connector, paste the address, click Add, leave token or header fields empty, then click Connect and sign in to BestCheckout to approve.</p></div>' +
          '<div class="mcp-card">' +
            '<div class="mcp-card-head mcp-card-head--split"><strong>ChatGPT on the web</strong>' +
              '<a class="mcp-preview" href="oauth/consent.html?client=ChatGPT" target="_blank" rel="noopener">Preview authorization</a></div>' +
            '<p class="mcp-how">Open Settings → Security and login and turn on Developer mode, open Plugins, click +, paste the address, choose OAuth, then sign in to BestCheckout to approve.</p></div>' +
          '<div class="mcp-card">' +
            '<div class="mcp-card-head"><strong>What the assistant can do</strong>' +
              '<small>The assistant can do what this account can do in each selected shop.</small></div>' +
            '<ul class="mcp-can">' +
              '<li><i>' + MCP_CHECK + '</i><span>Create and edit purchase flows, plus Checkout, Upsell, Downsell, and Thank you pages.</span></li>' +
              '<li><i>' + MCP_CHECK + '</i><span>Manage bundles, subscriptions, orders, and abandoned checkouts.</span></li>' +
              '<li><i>' + MCP_CHECK + '</i><span>Update Settings: Shopify connection, checkout domain, payments, ad data, email, roles, and staff.</span></li>' +
              '<li><i>' + MCP_CHECK + '</i><span>Read overview metrics and shop health for those shops.</span></li>' +
              '<li><i>' + MCP_CHECK + '</i><span>Answer setup questions from official BestCheckout help.</span></li>' +
            '</ul></div>' +
        '</div></div>';
    var copyUrl = contentEl.querySelector('[data-copy-mcp]');
    if (copyUrl) copyUrl.onclick = function () {
      try { navigator.clipboard.writeText(MCP_URL); } catch (e) {}
      shellToast('Address copied');
    };
    var copyToken = contentEl.querySelector('[data-copy-token]');
    if (copyToken) copyToken.onclick = function () {
      try { navigator.clipboard.writeText(mcpToken.value); } catch (e) {}
      shellToast('Token copied');
    };
    var shopBtn = contentEl.querySelector('[data-mcp-shops]');
    if (shopBtn) shopBtn.onclick = openMcpShopAccessModal;
    var rotate = contentEl.querySelector('[data-mcp-rotate]');
    if (rotate) rotate.onclick = rotateMcpToken;
    if (window.I18N) window.I18N.apply(accountModal);
  }
  function openMcpShopAccessModal() {
    var all = mcpToken.shops === 'all';
    var shops = mcpShops();
    var backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    var rows = shops.map(function (s, i) {
      return '<label class="mcp-shop-pick"><input type="checkbox" data-mcp-shop="' + i + '"' +
        (all || mcpToken.shops.indexOf(s.name) >= 0 ? ' checked' : '') + '/>' +
        '<span class="mcp-shop-name">' + shellEsc(s.name) + '</span>' +
        '<span class="mcp-shop-url">' + shellEsc(s.url) + '</span></label>';
    }).join('');
    backdrop.innerHTML = '<div class="modal" style="width:440px;max-width:calc(100vw - 24px)">' +
      '<div class="modal-head flex items-center justify-between"><span>Shop access</span>' +
        '<button type="button" class="acct-modal-x" data-x>' + ICONS.x + '</button></div>' +
      '<div class="modal-body" style="max-height:none;overflow:visible;padding-top:12px;padding-bottom:12px">' +
        '<p class="mcp-shop-hint">This token can only access the shops you select.</p>' +
        '<div class="mcp-shop-list">' + rows + '</div></div>' +
      '<div class="modal-foot"><button class="btn btn-default" data-cancel>Cancel</button>' +
        '<button class="btn btn-primary" data-ok>Save</button></div></div>';
    document.body.appendChild(backdrop);
    if (window.I18N) window.I18N.apply(backdrop);
    var close = function () { backdrop.remove(); };
    backdrop.querySelector('[data-x]').onclick = close;
    backdrop.querySelector('[data-cancel]').onclick = close;
    backdrop.onclick = function (e) { if (e.target === backdrop) close(); };
    backdrop.querySelector('[data-ok]').onclick = function () {
      var picked = shops.filter(function (s, i) {
        return backdrop.querySelector('[data-mcp-shop="' + i + '"]').checked;
      }).map(function (s) { return s.name; });
      if (!picked.length) { shellToast('Select at least one shop'); return; }
      mcpToken.shops = picked.length === shops.length ? 'all' : picked;
      close();
      shellToast('Shop access updated');
      renderAccountAiContent();
    };
  }
  function rotateMcpToken() {
    if (window.UI && window.UI.confirm) {
      window.UI.confirm({
        title: 'Rotate this token?',
        okText: 'Rotate',
        danger: true,
        content: 'The current token stops working immediately. Update it in every AI tool that still uses it.',
        onOk: function () {
          mcpToken.value = mcpNewToken();
          mcpToken.lastUsed = 'Never used';
          shellToast('Token rotated');
          renderAccountAiContent();
        }
      });
      return;
    }
    mcpToken.value = mcpNewToken();
    mcpToken.lastUsed = 'Never used';
    shellToast('Token rotated');
    renderAccountAiContent();
  }
  function openAccountAi() {
    closeHdrMenus();
    if (!accountModal) {
      accountModal = document.createElement('div');
      accountModal.className = 'acct-modal-bd';
      accountModal.innerHTML =
        '<div class="acct-modal" role="dialog" aria-modal="true" aria-labelledby="acct-ai-title">' +
          '<header class="acct-modal-head"><span class="acct-modal-title" id="acct-ai-title">AI & MCP</span>' +
            '<button type="button" class="acct-modal-x" data-acct-close title="Close" aria-label="Close">' + ICONS.x + '</button></header>' +
          '<div class="acct-modal-body" id="acct-ai-content"></div>' +
        '</div>';
      document.body.appendChild(accountModal);
      accountModal.addEventListener('click', function (e) { if (e.target === accountModal) closeAccountAiRoute(); });
      accountModal.querySelector('[data-acct-close]').onclick = closeAccountAiRoute;
      document.addEventListener('keydown', onAccountAiEsc, true);
    }
    renderAccountAiContent();
    setHdrAiOn(true);
    if (!current) ensureShopUnderlay();
  }

  // ---------- lazy module loader ----------
  function loadScript(src) {
    return new Promise(function (res, rej) {
      var sc = document.createElement('script');
      sc.src = src; sc.onload = res; sc.onerror = function () { rej(new Error('load ' + src)); };
      document.body.appendChild(sc);
    });
  }
  function loadModule(id) {
    if (loaded[id]) return loaded[id];
    // BestCheckout's retained modules use the shared icon set from this shell.
    // The former BestShopio loader probed every module for an optional icons.js,
    // producing a harmless but noisy 404 on each first visit.
    var chain = Promise.resolve();
    // Customer detail renders canonical order snapshots. Load the shared order data
    // first so a direct #/customers entry cannot fall back to stale duplicate mocks.
    chain = chain.then(function () {
      if ((id === 'customers' || id === 'abandoned-checkouts') && !window.DATA_ORDERS) return loadScript('orders/js/data.js?v=20261016-ac-detail');
    });
    var moduleV = id === 'settings' ? '20261127-trybe-copy7'
      : id === 'online-store' ? '20261202-pxpair1'
      : id === 'bestcheckout' ? '20261202-pxpair1'
      : id === 'bundles' ? '20261013-pdp1'
      : id === 'orders' ? '20261016-ac-detail'
      : id === 'abandoned-checkouts' ? '20261022-ac-sent-pair' : V;
    chain = chain.then(function () {
      if (id === 'online-store' && !window.POST_PURCHASE_ORDER_MOCK)
        return loadScript('assets/post-purchase-order-mock.js?v=' + moduleV);
    });
    // Shared WYSIWYG (Aa | B I list link | Insert variable | More) for theme editor richtext fields.
    chain = chain.then(function () {
      if ((id === 'online-store' || id === 'bestcheckout') && !window.BSRichText)
        return loadScript('assets/richtext-editor.js?v=20261202-richtext1');
    });
    chain = chain.then(function () {
      // Always (re)load offer seeds with moduleV so template chrome edits are not sticky.
      if (id === 'online-store' || id === 'bestcheckout')
        return loadScript('online-store/js/offer-library.js?v=' + moduleV);
    });
    chain = chain.then(function () {
      if (id === 'bundles' && !window.DATA_SETTINGS)
        return loadScript('settings/js/data.js?v=20260920-pl-id1');
    });
    chain = chain.then(function () {
      if (id === 'subscriptions' && window.DATA_SUBS) return;
      return loadScript(id + '/js/data.js?v=' + moduleV);
    }).catch(function () {}); // optional
    chain = chain.then(function () {
      if (id === 'settings' && !window.BestCheckoutBilling) return loadScript('settings/js/billing.js?v=20261102-paiddate1');
    });
    chain = chain.then(function () { return loadScript(id + '/js/app.js?v=' + moduleV); });    // required
    loaded[id] = chain;
    return loaded[id];
  }

  function loadHomeDependencies() {
    if (homeLoaded) return homeLoaded;
    var billingData = window.BestCheckoutBilling ? Promise.resolve() : loadScript('settings/js/billing.js?v=20261102-paiddate1');
    var homeData = window.DATA_HOME ? Promise.resolve() : loadScript('home/js/data.js?v=' + V);
    var orderData = window.DATA_ORDERS ? Promise.resolve() : loadScript('orders/js/data.js?v=' + V);
    homeLoaded = Promise.all([billingData, homeData, orderData]).catch(function () {});
    return homeLoaded;
  }

  // ---------- Setup guide (V1.139) — store-onboarding card on Home ----------
  // Shown when a merchant enters a freshly-provisioned store (?new=1). Tasks bind
  // to the activation milestones (D1 product / D3 payments / D7 go-live). PRD §7.4.
  var SETUP_STYLES =
    '.sg-card{padding:0;overflow:hidden;margin-bottom:22px;border:1px solid var(--hair)}' +
    '.sg-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:18px 22px 12px}' +
    '.sg-h1{font-size:17px;font-weight:700;color:var(--ink)}' +
    '.sg-meta{font-size:12.5px;color:var(--ink-muted);margin-top:4px}' +
    '.sg-x{border:0;background:none;color:var(--ink-muted);cursor:pointer;display:inline-flex;padding:4px;border-radius:6px}' +
    '.sg-x:hover{background:var(--panel);color:var(--ink)}.sg-x svg{width:18px;height:18px}' +
    '.sg-bar{height:7px;margin:0 22px 6px;background:var(--panel);border-radius:999px;overflow:hidden}' +
    '.sg-bar i{display:block;height:100%;background:var(--brand);border-radius:999px}' +
    '.sg-task{display:flex;align-items:center;gap:14px;padding:14px 22px;border-top:1px solid var(--hair)}' +
    '.sg-tc{width:24px;height:24px;border-radius:50%;border:2px solid var(--ctl);flex:none;display:inline-flex;align-items:center;justify-content:center;color:transparent}' +
    '.sg-tc.done{background:#2bb673;border-color:#2bb673;color:#fff}.sg-tc svg{width:13px;height:13px}' +
    '.sg-tt{flex:1;min-width:0}.sg-tname{font-size:14px;font-weight:600;color:var(--ink)}' +
    '.sg-task.done .sg-tname{color:var(--ink-muted);text-decoration:line-through}' +
    '.sg-tdesc{font-size:12.5px;color:var(--ink-muted);margin-top:2px}' +
    '.sg-opt{font-size:11px;color:var(--ink-muted);font-weight:600;border:1px solid var(--hair);border-radius:4px;padding:1px 6px;margin-left:4px}' +
    '.sg-cta{height:32px;padding:0 14px;font-size:13px}';
  function setupGuideHtml() {
    var tasks = [
      // 'Choose a theme' removed in V1.139 review (theme selection deferred — see PRD §10 follow-up).
      // A default starter theme is still auto-applied at provisioning; merchants customize it via Online store › Theme.
      { done: true,  title: 'Add your first product',  desc: 'List a product so customers have something to buy.',     route: '#/products',         cta: 'Add' },
      { done: false, title: 'Set up payments',         desc: 'Connect Airwallex, Stripe or PayPal to get paid.',       route: '#/settings/payments', cta: 'Start' },
      { done: false, title: 'Connect your domain',     desc: 'Use your own domain instead of the free one.',           route: '#/settings/domains', cta: 'Start', opt: true },
      { done: false, title: 'Preview & go live',       desc: 'Review your store and open it to customers.',            route: '#/online-store',     cta: 'Start' },
    ];
    var doneN = tasks.filter(function (t) { return t.done; }).length;
    var pct = Math.round(doneN / tasks.length * 100);
    var rows = tasks.map(function (t) {
      var check = '<span class="sg-tc' + (t.done ? ' done' : '') + '">' + (t.done ? MICO.check : '') + '</span>';
      var cta = t.done ? '' : '<a class="btn btn-primary sg-cta" href="' + t.route + '">' + t.cta + '</a>';
      var opt = t.opt ? ' <span class="sg-opt">Optional</span>' : '';
      return '<div class="sg-task' + (t.done ? ' done' : '') + '">' + check +
        '<div class="sg-tt"><div class="sg-tname">' + t.title + opt + '</div><div class="sg-tdesc">' + t.desc + '</div></div>' + cta + '</div>';
    }).join('');
    return '<div class="sg-card panel"><style>' + SETUP_STYLES + '</style>' +
      '<div class="sg-head"><div><div class="sg-h1">Set up your store</div>' +
        '<div class="sg-meta">' + doneN + ' of ' + tasks.length + ' tasks done · ' + pct + '%</div></div>' +
        '<button class="sg-x" data-sg-dismiss title="Hide">' + ICONS.x + '</button></div>' +
      '<div class="sg-bar"><i style="width:' + pct + '%"></i></div>' +
      '<div class="sg-tasks">' + rows + '</div>' +
    '</div>';
  }
  function wireSetupGuide() {
    var x = root.querySelector('[data-sg-dismiss]');
    if (x) x.onclick = function () { setupDismissed = true; var c = root.querySelector('.sg-card'); if (c) c.remove(); };
  }

  // ---------- Legacy Home hub (kept as a reference while Home becomes an operations dashboard) ----------
  function renderLegacyHome() {
    var CL = window.CHANGELOG || [];
    var cards = [];
    getMenu().forEach(function (m) {
      cards.push(m);
      // Only sub-items that carry their own desc are real Home cards (Collections, Blog…).
      // Workspace children (Analytics / Subscriptions) have no desc and can duplicate a
      // top-level label — skip them so Home stays one clean card per module.
      (m.children || []).forEach(function (c) { if (c.desc) cards.push(c); });
    });
    var cardHtml = cards.map(function (m) {
      var icon = ICONS[m.icon] || ICONS.tag;
      return '<a class="mod-card" href="' + m.route + '">' +
        '<div class="mod-ico">' + icon + '</div>' +
        '<div class="mod-body"><div class="mod-name">' + m.label + '</div>' +
        '<div class="mod-desc">' + (m.desc || '') + '</div></div></a>';
    }).join('');
    var resolve = function (id) {
      var found = null;
      getMenu().forEach(function (m) { if (m.id === id) found = m; (m.children || []).forEach(function (c) { if (c.id === id) found = c; }); });
      return found;
    };
    var clHtml = CL.map(function (e, i) {
      var mods = (e.modules || []).map(function (id) { var m = resolve(id); return m ? '<a class="cl-mod" href="' + m.route + '">' + m.label + '</a>' : id; }).join(' · ');
      var lis = (e.items || []).map(function (t) { return '<li class="cl-li">' + ICONS.tag + '<span>' + t + '</span></li>'; }).join('');
      return '<div class="cl-item"><div class="cl-rail"><div class="cl-dot"></div>' + (i === CL.length - 1 ? '' : '<div class="cl-line"></div>') + '</div>' +
        '<div class="cl-body"><div class="cl-head"><span class="cl-ver">' + e.version + '</span><span class="cl-date">' + (e.date || '') + '</span></div>' +
        '<div class="cl-title">' + e.title + (mods ? ' &mdash; ' + mods : '') + '</div><ul class="cl-list">' + lis + '</ul></div></div>';
    }).join('');
    var setupHtml = (isNewStore && !setupDismissed) ? setupGuideHtml() : '';
    root.innerHTML =
      '<div class="view-wrap">' +
        setupHtml +
        '<div class="hub-hero"><div class="hub-h1">' + (SITE.brand || 'BestShopio') + ' &mdash; Admin prototype</div>' +
        '<div class="hub-sub">One living set of merchant-admin prototypes, mirroring the live admin. Pick a module, or see what changed below.</div></div>' +
        '<div class="builder hub-cols" style="gap:24px"><div class="builder-main"><div class="mod-grid">' + cardHtml + '</div></div>' +
        '<div class="builder-side"><div class="panel card-pad"><div class="card-title" style="margin-bottom:14px">What changed</div><div class="cl">' + clHtml + '</div></div></div></div>' +
      '</div>';
    if (setupHtml) wireSetupGuide();
  }

  // ---------- Merchant operating Home ----------
  function homeEsc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }
  function homePill(label, tone) {
    return '<span class="home-pill home-pill-' + tone + '"><i></i>' + homeEsc(label) + '</span>';
  }
  function homeOrderState(order) {
    var states = {
      synced: ['Synced to Shopify', 'ok'],
      pending: ['Syncing to Shopify', 'warn'],
      failed: ['Sync needs review', 'danger']
    };
    return states[order.shopify_writeback_status] || ['Syncing to Shopify', 'warn'];
  }
  function homeOrderTags(order) {
    var tags = [];
    if (order.bundle) tags.push('<span class="home-order-tag">Bundle</span>');
    if (order.sub || order.has_subscription) tags.push('<span class="home-order-tag home-order-sub">Subscription</span>');
    return tags.join('');
  }
  function homeFlowCounts() {
    var fallback = [{ status: 'Live' }, { status: 'Draft' }, { status: 'Live' }], flows = fallback;
    try {
      var stored = JSON.parse(localStorage.getItem('bsio_bc_purchase_flows') || 'null');
      if (Array.isArray(stored) && stored.length) flows = stored;
    } catch (e) {}
    return flows.reduce(function (counts, flow) {
      var status = String((flow || {}).status || '').toLowerCase();
      if (status === 'live') counts.live += 1;
      else counts.draft += 1;
      return counts;
    }, { live: 0, draft: 0 });
  }
  function homeScenario() {
    var state = (activeStore && activeStore.homeState) || 'unconfigured';
    if (state === 'unconfigured' || state === 'ready' || state === 'live') return state;
    return 'live';
  }
  function homeDataPack() {
    var data = window.DATA_HOME || { periods: {}, storeHealth: [], update: {}, stores: {} };
    var key = activeStore && activeStore.homeDataKey;
    var storePack = key && data.stores && data.stores[key];
    if (storePack && storePack.periods) {
      return {
        periods: storePack.periods,
        storeHealth: storePack.storeHealth || data.storeHealth || [],
        update: storePack.update || data.update || {}
      };
    }
    return data;
  }
  function homeBehindShopify(period) {
    return !!(period && period.behindShopify);
  }
  function homeShopifyLiftHtml(lift) {
    var text = String(lift || '').trim();
    // Per metric: only show when this value is ahead of Shopify. A store can
    // be behind overall while one purchase flow still beats the control.
    if (!text || text.charAt(0) !== '+') return '';
    return '<small class="home-positive">' + homeEsc(text) + ' <span>vs Shopify</span></small>';
  }
  function emptyHomePeriod(period) {
    var source = period || {};
    var labels = source.labels && source.labels.length ? source.labels.slice() : ['—'];
    return {
      label: source.label || 'Last 7 days',
      comparison: 'No checkout data yet',
      empty: true,
      metrics: [
        { title: 'Sales through BestCheckout', value: '$0', change: '' },
        { title: 'Completed orders', value: '0', change: '' },
        { title: 'Checkout conversion', value: '--', change: '' },
        { title: 'Additional offer sales', value: '$0', change: '' }
      ],
      series: labels.map(function () { return 0; }),
      labels: labels,
      flows: [],
      offers: []
    };
  }
  function homeChartHtml(period) {
    var values = period.series || [];
    var labels = period.labels || [];
    var width = 720, height = 178, padX = 18, padY = 18;
    var max = Math.max.apply(null, values.concat([1]));
    var min = Math.min.apply(null, values.concat([0]));
    var span = Math.max(max - min, 1);
    var points = values.map(function (value, index) {
      var x = padX + (width - padX * 2) * (values.length === 1 ? 0 : index / (values.length - 1));
      var y = height - padY - ((value - min) / span) * (height - padY * 2 - 8);
      return [x.toFixed(1), y.toFixed(1)];
    });
    var line = points.map(function (point) { return point.join(','); }).join(' ');
    var area = points.length ? 'M' + points[0].join(',') + ' L' + points.map(function (point) { return point.join(','); }).join(' L') + ' L' + points[points.length - 1][0] + ',' + (height - padY) + ' L' + points[0][0] + ',' + (height - padY) + ' Z' : '';
    var grid = [0.18, 0.45, 0.72].map(function (ratio) {
      var y = (padY + (height - padY * 2) * ratio).toFixed(1);
      return '<line x1="' + padX + '" x2="' + (width - padX) + '" y1="' + y + '" y2="' + y + '" class="home-chart-grid" />';
    }).join('');
    // Keep date labels out of the stretched SVG. `preserveAspectRatio="none"`
    // makes the chart line fill any width, but SVG text would scale with it.
    var xLabels = '<div class="home-chart-labels' + (labels.length > 7 ? ' is-dense' : '') + '" style="grid-template-columns:repeat(' + Math.max(labels.length, 1) + ',minmax(0,1fr))">' + labels.map(function (label) {
      return '<span title="' + homeEsc(label) + '">' + homeEsc(label) + '</span>';
    }).join('') + '</div>';
    var emptyNote = period.empty
      ? '<p class="home-chart-empty">Completed checkout sales will appear after the first paid order.</p>'
      : '';
    return '<div class="home-chart-wrap' + (period.empty ? ' is-empty' : '') + '"><svg class="home-chart" viewBox="0 0 ' + width + ' ' + height + '" preserveAspectRatio="none" role="img" aria-label="Checkout sales trend for ' + homeEsc(period.label) + '">' +
      grid + '<path d="' + area + '" class="home-chart-area" /><polyline points="' + line + '" class="home-chart-line" /></svg>' + xLabels + emptyNote + '</div>';
  }
  function homeMetricHtml(metric, comparison) {
    var change = metric.change
      ? '<b>' + homeEsc(metric.change) + '</b> '
      : '';
    var inner = '<span class="home-kpi-label">' + homeEsc(metric.title) + '</span>' +
      '<strong>' + homeEsc(metric.value) + '</strong><span class="home-kpi-meta">' + change + homeEsc(comparison) + '</span>';
    return metric.href ? '<a class="home-kpi" href="' + metric.href + '">' + inner + '</a>' : '<article class="home-kpi">' + inner + '</article>';
  }
  function homeAttentionHtml(orders, flows) {
    var failedWritebacks = orders.filter(function (order) {
      return order.source === 'BestCheckout' && order.shopify_writeback_status === 'failed';
    }).length;
    var items = [];
    if (failedWritebacks) items.push({ count: failedWritebacks, label: 'Shopify order sync needs review', detail: 'Review failed order syncs before fulfillment starts.', href: '#/orders', icon: 'card', tone: 'danger' });
    var actionArea = items.length
      ? '<div class="home-attention-grid' + (items.length === 1 ? ' is-single' : '') + '">' + items.map(function (item) {
      return '<a class="home-attention-item" href="' + item.href + '"><span class="home-attention-icon home-attention-' + item.tone + '">' + (ICONS[item.icon] || ICONS.inbox) + '</span><span class="home-attention-copy"><strong><b>' + item.count + '</b>' + item.label + '</strong><small>' + item.detail + '</small></span><span class="home-row-caret">&rsaquo;</span></a>';
      }).join('') + '</div>'
      : '<div class="home-attention-clear"><div class="home-attention-clear-icon">' + ICONS.home + '</div><div><strong>All checkout actions are complete</strong><span>No purchase flow or Shopify sync needs attention right now.</span></div></div>';
    return '<section class="home-attention"><div class="home-attention-top"><div><div class="home-overline">Attention</div><div class="home-attention-title">Orders need attention</div></div></div>' + actionArea + '</section>';
  }
  function homeRecentOrdersHtml(orders) {
    var rows = orders.slice(0, 3).map(function (order) {
      var state = homeOrderState(order);
      return '<a class="home-order-row" href="#/orders/' + homeEsc(order.order_id) + '"><span class="home-order-main"><span class="home-order-id">' + homeEsc(order.order_sn) + '</span><span class="home-order-customer">' + homeEsc((order.user || {}).nickname || 'Guest') + '</span><span class="home-order-tags">' + homeOrderTags(order) + '</span></span><span class="home-order-side">' + homePill(state[0], state[1]) + '<strong>$' + Number(order.total || 0).toFixed(2) + '</strong></span></a>';
    }).join('');
    return rows || '<div class="home-empty-list">Your latest paid orders will appear here.</div>';
  }
  function homeHealthHtml(items, flows) {
    var icons = ['globe', 'card', 'pin', 'analytics'];
    return items.map(function (item, index) {
      if (item.key === 'flows') {
        item = {
          label: item.label,
          value: flows.live + ' live',
          detail: flows.draft ? flows.draft + ' draft needs review' : 'All flows are published',
          tone: flows.draft ? 'warn' : 'ok',
          href: item.href
        };
      }
      return '<a class="home-health-row" href="' + item.href + '"><span class="home-health-icon">' + (ICONS[icons[index]] || ICONS.settings) + '</span><span class="home-health-copy"><strong>' + homeEsc(item.label) + '</strong><small>' + homeEsc(item.detail) + '</small></span><span class="home-health-value home-health-' + item.tone + '">' + homeEsc(item.value) + '</span></a>';
    }).join('');
  }
  function homeRevenueHtml(flows) {
    return '<a class="home-app-row" href="#/flows"><span class="home-app-icon home-app-checkout">' + ICONS.card + '</span><span class="home-app-copy"><strong>Purchase flows</strong><small>Live checkout routes and their post-purchase offers</small></span><span class="home-app-stats"><b>' + flows.live + '</b><small>live</small><b>' + flows.draft + '</b><small>draft</small></span><span class="home-row-caret">&rsaquo;</span></a>';
  }
  function homeFlowPerformanceHtml(period) {
    var rows = (period.flows || []).map(function (flow) {
      return '<tr><td><a href="#/flows/' + homeEsc(flow.id) + '">' + homeEsc(flow.name) + '</a><small>Attributed in this period</small></td><td>' + homeEsc(flow.sessions) + '</td><td><strong>' + homeEsc(flow.orders) + '</strong></td><td><strong>' + homeEsc(flow.conversion) + '</strong>' + homeShopifyLiftHtml(flow.lift) + '</td><td>' + homeEsc(flow.aov) + '</td><td><strong>' + homeEsc(flow.sales) + '</strong></td></tr>';
    }).join('');
    if (!rows) {
      rows = '<tr><td colspan="6" class="home-data-empty">No purchase flow results yet.</td></tr>';
    }
    return '<section class="home-panel home-flow-performance"><div class="home-section-head"><div><h2>Purchase flow performance</h2><p>Compare purchase flow results during the selected period.</p></div><a class="home-text-link" href="#/flows">Manage purchase flows</a></div><div class="home-data-table-wrap"><table class="home-data-table"><thead><tr><th>Purchase flow</th><th>Entered checkout</th><th>Completed orders</th><th>Conversion</th><th>Average order value</th><th>Sales</th></tr></thead><tbody>' + rows + '</tbody></table></div></section>';
  }
  function homeOfferSalesValue(offer) {
    return Number(String((offer && offer.sales) || '').replace(/[^0-9.]/g, '')) || 0;
  }
  function homeOfferCards(period) {
    return (period.offers || []).slice().sort(function (a, b) {
      var typeRank = (a.type === 'Downsell' ? 1 : 0) - (b.type === 'Downsell' ? 1 : 0);
      if (typeRank) return typeRank;
      return homeOfferSalesValue(b) - homeOfferSalesValue(a);
    });
  }
  function homeOfferPerformanceHtml(period) {
    var offers = homeOfferCards(period).map(function (offer) {
      return '<article class="home-offer-card"><span class="home-offer-tag home-offer-' + homeEsc(offer.tone) + '">' + homeEsc(offer.type) + '</span><strong>' + homeEsc(offer.title) + '</strong><p>' + homeEsc(offer.note) + '</p><div><span><small>Accept rate</small><b>' + homeEsc(offer.rate) + '</b></span><span><small>Added sales</small><b>' + homeEsc(offer.sales) + '</b></span></div></article>';
    }).join('');
    if (!offers) {
      offers = '<div class="home-offer-empty">No Upsell or Downsell results yet.</div>';
    }
    return '<section class="home-offer-section"><div class="home-section-head home-offer-section-head"><div><h2>Offer performance</h2><p>Each Upsell and Downsell is listed separately for the selected period.</p></div><a class="home-text-link" href="#/flows">Manage offers</a></div><div class="home-offer-grid">' + offers + '</div></section>';
  }
  function homeDataInsightHtml(period) {
    if (period.empty) {
      return '<section class="home-panel home-data-insight is-empty"><div class="home-section-head"><div><div class="home-overline">This period</div><h2>Waiting for the first paid order</h2><p>Sales and conversion appear after a buyer completes a paid checkout.</p></div></div><div class="home-data-insight-value"><span>Checkout conversion</span><strong>--</strong><small>No checkout data yet</small></div><a class="btn btn-primary" href="#/flows">Review purchase flows</a></section>';
    }
    var conversionMetric = period.metrics && period.metrics[2] ? period.metrics[2] : null;
    var conversion = conversionMetric ? conversionMetric.value : '--';
    var behind = homeBehindShopify(period);
    var title = behind ? 'Keep testing the current setup' : 'More shoppers complete checkout';
    var body = behind
      ? 'Review the live purchase flows first. Change one thing at a time so the next period is easier to read.'
      : 'Your checkout conversion is higher than the Shopify control group. Keep the current setup running, then test the next segment.';
    var shopifyLift = conversionMetric
      ? (conversionMetric.shopifyLift != null ? conversionMetric.shopifyLift : (behind ? '' : conversionMetric.change))
      : '';
    var lift = homeShopifyLiftHtml(shopifyLift);
    return '<section class="home-panel home-data-insight' + (behind ? ' is-behind' : '') + '"><div class="home-section-head"><div><div class="home-overline">This period</div><h2>' + title + '</h2><p>' + body + '</p></div></div><div class="home-data-insight-value"><span>Checkout conversion</span><strong>' + homeEsc(conversion) + '</strong>' + lift + '</div><a class="btn btn-primary" href="#/flows">Review purchase flows</a></section>';
  }
  function checkoutLaunchGuideHtml(scenario) {
    // The connection is completed automatically during Shopify authorization.
    // The remaining steps mirror the buyer journey and link to the workspace
    // where each launch outcome is configured.
    var connected = shopifyConnectionState === 'connected';
    var permissionsHealthy = typeof window.shopifyPermissionsHealthy === 'function'
      ? window.shopifyPermissionsHealthy(SITE.store)
      : true;
    var launchReady = (scenario === 'ready' || scenario === 'live') && permissionsHealthy && connected;
    var connectTask = connected
      ? { done: true, title: 'Shopify store connected', desc: 'Products, discounts and delivery options are ready for checkout.' }
      : shopifyConnectionState === 'pending'
        ? { done: false, current: true, title: 'Preparing your install link', desc: 'BestCheckout is creating a Custom App for this store. This usually takes about 1 day.', href: PUBLIC_SHOPIFY_CONNECTION_URL.replace('#/connect-shopify', '#/connect-shopify?status=pending'), action: 'View status' }
        : shopifyConnectionState === 'install'
          ? { done: false, current: true, title: 'Install BestCheckout', desc: 'Install from BestCheckout or from the email. Selecting Install does not finish this step.', href: PUBLIC_SHOPIFY_CONNECTION_URL.replace('#/connect-shopify', '#/connect-shopify?status=install'), action: 'Open install' }
          : shopifyConnectionState === 'failed'
            ? { done: false, current: true, title: 'Shopify connection failed', desc: 'Check the myshopify.com address and who opened the install link, then try again.', href: PUBLIC_SHOPIFY_CONNECTION_URL.replace('#/connect-shopify', '#/connect-shopify?status=failed'), action: 'Try again' }
            : { done: false, current: true, title: 'Connect your Shopify store', desc: 'Submit your myshopify.com address. BestCheckout emails an install link — you do not paste credentials.', href: PUBLIC_SHOPIFY_CONNECTION_URL, action: 'Connect' };
    var tasks = [connectTask];
    if (connected && !permissionsHealthy) {
      tasks.push({
        done: false,
        current: true,
        title: 'Grant required Shopify permissions',
        desc: 'Some required Admin API scopes were not selected when this app was created. Re-authorize before sending live traffic.',
        href: '#/settings/base',
        action: 'Review permissions'
      });
    }
    tasks.push(
      launchReady
        ? { done: true, title: 'Set checkout domain', desc: 'Use a branded, secure address throughout checkout, Upsell, Downsell, and Thank you pages.' }
        : { done: false, current: connected && permissionsHealthy, title: 'Set checkout domain', desc: 'Use a branded, secure address throughout checkout, Upsell, Downsell, and Thank you pages.', href: '#/settings/domains', action: 'Set up' },
      launchReady
        ? { done: true, title: 'Connect payment service', desc: 'Choose how buyers can pay and complete a test payment.' }
        : { done: false, title: 'Connect payment service', desc: 'Choose how buyers can pay and complete a test payment.', href: '#/settings/payments', action: 'Set up' }
    );
    var complete = tasks.filter(function (task) { return task.done; }).length;
    var rows = tasks.map(function (task) {
      var state = task.done ? ' done' : task.current ? ' current' : '';
      var marker = task.done ? '&#10003;' : task.current ? '<i></i>' : '';
      var end = task.done
        ? '<span class="onboard-complete">Completed</span>'
        : '<a class="onboard-action" href="' + task.href + '">' + task.action + '<span>&rsaquo;</span></a>';
      return '<div class="onboard-row' + state + '"><span class="onboard-step">' + marker + '</span><div class="onboard-copy"><strong>' + homeEsc(task.title) + '</strong><small>' + homeEsc(task.desc) + '</small></div>' + end + '</div>';
    }).join('');
    var safety = launchReady
      ? ''
      : '<div class="onboard-safety"><span>!</span><p>Your default checkout pages and purchase flow are ready to use. Finish the steps above before routing live shoppers to BestCheckout.</p></div>';
    return '<section class="home-onboarding">' +
      '<header class="onboard-head"><div><div class="home-overline">Quick start</div><h2>Complete your launch setup</h2><p>Follow these steps once to start taking orders with BestCheckout.</p></div>' +
      '<div class="onboard-progress"><div><strong>' + complete + ' / ' + tasks.length + '</strong><span>complete</span></div><i><b style="width:' + Math.round(complete / tasks.length * 100) + '%"></b></i></div></header>' +
      '<div class="onboard-rows">' + rows + '</div>' +
      safety +
    '</section>';
  }
  function renderNewStoreHome() {
    var launchRows = [
      { label: 'Products', value: '1 added', tone: 'ok', href: '#/products' },
      { label: 'Payments', value: 'Required', tone: 'warn', href: '#/settings/payments' },
      { label: 'Domain', value: 'Optional', tone: 'muted', href: '#/settings/domains' },
      { label: 'Store visibility', value: 'Private', tone: 'warn', href: '#/online-store' }
    ];
    var setupHtml = setupDismissed ? '' : setupGuideHtml();
    root.innerHTML = '<div class="home-page home-launch"><div class="home-head"><div><div class="home-overline">Store setup</div><h1>Finish setting up ' + homeEsc(SITE.store || 'your store') + '</h1><p>Complete the required steps before customers can place an order.</p></div><div class="home-actions"><a class="btn" href="#/products">Products</a><a class="btn btn-primary" href="#/online-store">Preview store</a></div></div>' + setupHtml +
      '<section class="home-panel home-launch-status"><div class="home-section-head"><div><h2>Store readiness</h2><p>Required and optional launch checks</p></div></div><div class="home-launch-grid">' + launchRows.map(function (row) {
        return '<a class="home-launch-row" href="' + row.href + '"><span>' + homeEsc(row.label) + '</span>' + homePill(row.value, row.tone) + '<span class="home-row-caret">&rsaquo;</span></a>';
      }).join('') + '</div></section></div>';
    if (setupHtml) wireSetupGuide();
    // Home is rendered after the shared chrome. Reapply the runtime locale so
    // lazy-loaded metrics, dates and status labels follow the current language.
    if (window.I18N) window.I18N.apply(root);
  }
  function wireHome() {
    Array.prototype.forEach.call(root.querySelectorAll('[data-home-range]'), function (button) {
      button.onclick = function () { homeRange = this.getAttribute('data-home-range'); renderHome(); };
    });
  }
  function homeBillingTaskHtml() {
    var task = window.BestCheckoutBilling && window.BestCheckoutBilling.overviewTask
      ? window.BestCheckoutBilling.overviewTask(SITE.store)
      : null;
    if (!task) return '';
    var amount = task.amount ? ' <span class="i18n-skip">' + homeEsc(task.amount) + '</span>' : '';
    var tail = task.tail ? ' <span>' + homeEsc(task.tail) + '</span>' : '';
    var lead = task.html || (homeEsc(task.lead || '') + amount + tail);
    return '<section class="home-onboarding is-billing" style="margin-top:16px"><header class="onboard-head"><div><div class="home-overline">Billing</div><h2>' + homeEsc(task.title) + '</h2><p>' + lead + '</p></div><a class="btn btn-primary" href="' + task.href + '">' + homeEsc(task.action) + '</a></header></section>';
  }
  function renderHome() {
    if (isNewStore) { renderNewStoreHome(); return; }
    var scenario = homeScenario();
    var data = homeDataPack();
    var period = data.periods[homeRange] || data.periods['30d'] || { label: 'Last 30 days', comparison: 'vs previous period', metrics: [], series: [], labels: [], flows: [], offers: [] };
    var hasCheckoutData = scenario === 'live';
    if (!hasCheckoutData) period = emptyHomePeriod(period);
    // BestCheckout owns only orders created through its checkout. Shopify native
    // checkout orders remain in Shopify Admin and must not influence this home view.
    var orders = hasCheckoutData ? ((window.DATA_ORDERS || {}).ORDERS || []).filter(function (order) {
      return order && order.source === 'BestCheckout' && order.payment_status === 'paid';
    }) : [];
    var flowCounts = homeFlowCounts();
    var rangeTabs = [['7d', 'Last 7 days'], ['30d', 'Last 30 days'], ['90d', 'Last 90 days']].map(function (tab) {
      return '<button type="button" class="home-range-tab' + (homeRange === tab[0] ? ' active' : '') + '" data-home-range="' + tab[0] + '" aria-pressed="' + (homeRange === tab[0] ? 'true' : 'false') + '">' + tab[1] + '</button>';
    }).join('');
    var attention = scenario === 'unconfigured' ? '' : homeAttentionHtml(orders, flowCounts);
    root.innerHTML = '<div class="home-page"><div class="home-head"><div><h1>Good morning, ' + homeEsc(SITE.store || 'your store') + '</h1><p>Review the setup and results that affect buyers in BestCheckout.</p></div></div>' +
      checkoutLaunchGuideHtml(scenario) +
      homeBillingTaskHtml() +
      attention +
      '<section class="home-data" id="home-data"><div class="home-section-head home-performance-head"><div><div class="home-overline">Data</div><h2>Checkout data</h2><p>' + homeEsc(period.label) + (period.empty ? '' : ' ' + homeEsc(period.comparison)) + '</p></div><div class="home-range-tabs" role="group" aria-label="Data period">' + rangeTabs + '</div></div><div class="home-kpi-grid">' + (period.metrics || []).map(function (metric) { return homeMetricHtml(metric, period.comparison); }).join('') + '</div>' +
      '<div class="home-main-grid"><section class="home-panel home-chart-panel"><div class="home-section-head"><div><h2>Checkout sales trend</h2><p><span>Completed checkout sales</span> · <span>' + homeEsc(period.label) + '</span></p></div></div>' + homeChartHtml(period) + '</section>' + homeDataInsightHtml(period) + '</div>' + homeFlowPerformanceHtml(period) + homeOfferPerformanceHtml(period) + '<section class="home-data-note"><span>i</span><div><strong>How sales are counted</strong><p>Sales are counted after payment succeeds. Paid orders are then sent to Shopify, so the result here matches the orders your team fulfills.</p></div></section></section></div>';
    wireHome();
    // See renderNewStoreHome: this view is assembled after the initial i18n pass.
    if (window.I18N) window.I18N.apply(root);
  }

  // ---------- router ----------
  function dispatch() {
    var p = parse();
    if (shopifyConnectionState === 'unlinked') {
      location.assign(PUBLIC_SHOPIFY_CONNECTION_URL);
      return;
    }
    // Performance is now part of Overview. Keep existing shared links useful.
    if (p.first === 'performance') { location.hash = '#/home'; return; }
    // Preserve previously shared links while grouping these operational pages
    // under Settings in the primary navigation.
    if (p.first === 'payments' || p.first === 'domains' || p.first === 'notifications') {
      location.hash = '#/settings/' + p.first + (p.rest ? '/' + p.rest : '');
      return;
    }
    if (p.first === 'settings' && p.rest.split('/')[0] === 'subscriptions') { location.hash = '#/subscriptions'; return; }
    if (p.first === 'settings' && (p.rest.split('/')[0] === 'ai-mcp' || p.rest.split('/')[0] === 'ai')) {
      location.hash = '#/account/ai';
      return;
    }
    if (p.first === 'account' && p.rest !== 'ai') { location.hash = '#/account/ai'; return; }
    if (p.first === 'account') {
      closeHdrMenus();
      openAccountAi();
      return;
    }
    closeAccountAi();
    if (restoreShopView) {
      restoreShopView = false;
      lastShopHash = '#/' + (p.first === 'home' ? 'home' : (p.first + (p.rest ? '/' + p.rest : '')));
      return;
    }
    lastShopHash = '#/' + (p.first === 'home' ? 'home' : (p.first + (p.rest ? '/' + p.rest : '')));
    // Checkout appearance is edited in Checkout pages. Keep old bookmarks useful
    // without retaining a second, competing settings surface.
    if (p.first === 'checkout' || (p.first === 'settings' && p.rest.split('/')[0] === 'checkout')) { location.hash = '#/pages'; return; }
    // The standalone Post purchase app has been retired. Preserve old bookmarks
    // without attempting to lazy-load its deleted assets.
    if (p.first === 'post-purchase') { location.hash = '#/home'; return; }
    // Activity is not part of the current BestCheckout merchant workspace.
    // Preserve any old bookmark without loading its retired module assets.
    if (p.first === 'activity') { location.hash = '#/home'; return; }
    // The copied baseline used this path for a broader internal workspace.
    // Preserve bookmarks without exposing that unrelated surface to merchants.
    if (p.first === 'bestcheckout') {
      if (p.rest === 'connect') location.assign(PUBLIC_SHOPIFY_CONNECTION_URL);
      else location.hash = '#/flows';
      return;
    }
    if (p.first === 'connect-shopify') {
      location.assign(PUBLIC_SHOPIFY_CONNECTION_URL);
      return;
    }
    removeSettings();
    var moduleId = ROUTE_MODULE[p.first] || p.first;
    /* BestCheckout has first-level navigation, while the reused module keeps
       its mature funnel/template implementations under one runtime folder. */
    var viewRest = p.rest;
    if (p.first === 'settings') viewRest = p.rest || 'base';
    if (p.first === 'subscriptions') viewRest = p.rest ? 'subscriptions/' + p.rest : 'subscriptions';
    // The flows landing page is a list; a flow id opens the existing canvas as
    // that flow's detail workspace.
    if (p.first === 'flows') viewRest = p.rest ? 'funnel/' + p.rest : 'flows';
    if (p.first === 'pages') viewRest = 'templates';
    var activeId = p.first;
    if (p.first === 'settings') { var settingsSub = p.rest.split('/')[0] || 'base'; activeId = 'settings-' + settingsSub; }
    if (p.first === 'analytics') { var asub = p.rest.split('/')[0]; activeId = asub ? 'analytics-' + asub : 'analytics'; }
    if (p.first === 'subscriptions') activeId = ((p.rest || '').split('/')[0] === 'contracts') ? 'subscriptions-contracts' : 'subscriptions';
    curActiveId = activeId;
    syncSidebar(activeId);
    if (current && current !== moduleId && window.VIEWS[current] && window.VIEWS[current].unmount) {
      try { window.VIEWS[current].unmount(); } catch (e) {}
    }
    if (moduleId === 'home') {
      root.innerHTML = '<div class="view-wrap"><div class="placeholder">Loading...</div></div>';
      loadHomeDependencies().then(function () {
        if (parse().first !== 'home') return;
        renderHome(); current = 'home'; root.scrollTop = 0;
      });
      return;
    }
    if (!(window.VIEWS[moduleId] && window.VIEWS[moduleId].render)) {
      root.innerHTML = '<div class="view-wrap"><div class="placeholder">' + navText('Loading…') + '</div></div>';
    }
    loadModule(moduleId).then(function () {
      if (parse().first !== p.first) return; // route changed while loading
      var v = window.VIEWS[moduleId];
      if (!v || !v.render) { root.innerHTML = '<div class="view-wrap"><div class="placeholder">Module “' + moduleId + '” not found.</div></div>'; return; }
      v.render(root, viewRest);
      if (window.UI) window.UI.scan(root); // enhance selects/date-pickers right after render (no observer-timing dependency)
      current = moduleId;
      root.scrollTop = 0;
    }).catch(function () {
      root.innerHTML = '<div class="view-wrap"><div class="placeholder">Failed to load “' + moduleId + '”.</div></div>';
    });
  }

  // ---------- header dropdowns: store switcher + account menu (V1.129 SSO) ----------
  var MICO = {
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
    spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v3M12 18v3M3 12h3M18 12h3M6.2 6.2l2.1 2.1M15.7 15.7l2.1 2.1M17.8 6.2l-2.1 2.1M8.3 15.7l-2.1 2.1"/><circle cx="12" cy="12" r="3"/></svg>',
    out: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/></svg>',
  };
  function closeHdrMenus() {
    var open = document.querySelectorAll('.hdr-menu');
    open.forEach(function (m) { m.remove(); });
    document.removeEventListener('mousedown', onDocClickHdr, true);
  }
  function onDocClickHdr(e) { if (!(e.target.closest && e.target.closest('.hdr-menu-wrap'))) closeHdrMenus(); }
  function toggleHdrMenu(wrap, html, onMount) {
    var already = wrap.querySelector('.hdr-menu');
    closeHdrMenus();
    if (already) return;
    var panel = document.createElement('div');
    panel.className = 'hdr-menu';
    panel.innerHTML = html;
    wrap.appendChild(panel);
    if (onMount) onMount(panel);
    setTimeout(function () { document.addEventListener('mousedown', onDocClickHdr, true); }, 0);
  }
  function connectStateLabel(status) {
    if (status === 'pending') return 'Preparing install link';
    if (status === 'install') return 'Ready to install';
    if (status === 'expired') return 'Install link expired';
    if (status === 'disabled') return 'Disabled';
    return '';
  }
  function storeShopHandle(st) {
    return String((st && st.url) || '').replace(/\.myshopify\.com$/i, '').replace(/[^a-z0-9-]/g, '') || 'your-store';
  }
  function storeSwitcherHtml() {
    var rows = STORES.map(function (st) {
      var cur = !st.connectStatus && st.name === SITE.store;
      var state = st.connectStatus ? '<span class="hdr-store-state is-' + st.connectStatus + '">' + connectStateLabel(st.connectStatus) + '</span>' : '';
      return '<button class="hdr-store-row' + (cur ? ' current' : '') + (st.connectStatus ? ' is-pending-connect' : '') + '" data-store="' + st.name + '"' +
        (st.connectStatus ? ' data-connect-status="' + st.connectStatus + '" data-shop="' + storeShopHandle(st) + '"' : '') + '>' +
        '<span class="hdr-store-ico"></span>' +
        '<span class="hdr-store-meta"><span class="hdr-store-name">' + st.name + '</span><span class="hdr-store-url">' + st.url + '</span>' + state + '</span>' +
        (cur ? '<span class="hdr-store-check">' + MICO.check + '</span>' : '') +
      '</button>';
    }).join('');
    return '<div class="hdr-store-list">' + rows + '</div>' +
      '<a class="hdr-menu-foot" href="./?entry=connect-new-shopify-store#/connect-shopify">Connect new Shopify store</a>';
  }
  function userMenuHtml() {
    return '<div class="hdr-menu-head">' + MICO.user + '<span>' + (SITE.email || 'owner@bestshopio.com') + '</span></div>' +
      '<div class="hdr-menu-divider"></div>' +
      '<a class="hdr-menu-item" href="#/account/ai" data-account-ai>' + MICO.spark + 'AI & MCP</a>' +
      '<div class="hdr-menu-divider"></div>' +
      '<button class="hdr-menu-item" data-changepw>' + MICO.lock + 'Change password</button>' +
      '<button class="hdr-menu-item" data-signout>' + MICO.out + 'Sign out</button>';
  }
  // Change password — shell-level dialog (PRD 7.3 store-admin top bar)
  function openChangePassword() {
    var bd = document.createElement('div');
    bd.className = 'sh-modal-bd';
    var fld = function (label, id, ph) {
      return '<div class="sh-fld"><label class="sh-fld-label">' + label + '</label>' +
        '<input id="' + id + '" class="sh-fld-input" type="password" placeholder="' + ph + '" />' +
        '<div class="sh-fld-error" data-err="' + id + '"></div></div>';
    };
    bd.innerHTML = '<div class="sh-modal">' +
      '<div class="sh-modal-head"><span>Change password</span><button data-x>' + ICONS.x + '</button></div>' +
      '<div class="sh-modal-body">' +
        fld('Current password', 'cp-cur', 'Enter current password') +
        fld('New password', 'cp-new', 'Enter new password') +
        fld('Confirm new password', 'cp-cf', 'Re-enter new password') +
      '</div>' +
      '<div class="sh-modal-foot"><button class="btn btn-default" data-cancel>Cancel</button><button class="btn btn-primary" data-done>Done</button></div>' +
    '</div>';
    document.body.appendChild(bd);
    var close = function () { bd.remove(); };
    bd.addEventListener('mousedown', function (e) { if (e.target === bd) close(); });
    bd.querySelector('[data-x]').onclick = close;
    bd.querySelector('[data-cancel]').onclick = close;
    var setErr = function (id, msg) {
      var el = bd.querySelector('[data-err="' + id + '"]'); var inp = bd.querySelector('#' + id);
      if (el) el.textContent = msg || ''; if (inp) inp.classList.toggle('has-error', !!msg);
    };
    bd.querySelector('[data-done]').onclick = function () {
      var cur = bd.querySelector('#cp-cur').value, nw = bd.querySelector('#cp-new').value, cf = bd.querySelector('#cp-cf').value;
      var ok = true;
      setErr('cp-cur', ''); setErr('cp-new', ''); setErr('cp-cf', '');
      if (!cur) { setErr('cp-cur', 'Please enter current password'); ok = false; }
      if (!nw) { setErr('cp-new', 'Please enter new password'); ok = false; }
      else if (nw.length < 8) { setErr('cp-new', '8 characters minimum'); ok = false; }
      if (cf !== nw) { setErr('cp-cf', 'Passwords do not match.'); ok = false; }
      if (!ok) return;
      close();
      shellToast('Change password successfully');
    };
  }
  // small bottom toast for shell-level actions (settings module has its own)
  function shellToast(msg) {
    var t = document.createElement('div');
    t.textContent = msg;
    t.style.cssText = 'position:fixed;left:50%;bottom:26px;transform:translateX(-50%);background:#eafaf1;color:#1f8f4e;border:1px solid #cdeedb;padding:10px 16px;border-radius:8px;font-size:13.5px;font-weight:500;z-index:200;box-shadow:0 8px 24px rgba(20,40,28,.14)';
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 2000);
  }
  function wireHeader(app) {
    var storeBtn = app.querySelector('#hdr-store');
    var userBtn = app.querySelector('#hdr-user');
    var aiBtn = app.querySelector('.hdr-ai');
    if (aiBtn) aiBtn.onclick = function (e) {
      e.preventDefault();
      if (accountModal) closeAccountAiRoute();
      else openAccountAi();
    };
    if (storeBtn) storeBtn.onclick = function (e) {
      e.stopPropagation();
      toggleHdrMenu(storeBtn.parentNode, storeSwitcherHtml(), function (panel) {
        panel.querySelectorAll('[data-store]').forEach(function (row) {
          row.onclick = function () {
            var status = row.getAttribute('data-connect-status');
            var shop = row.getAttribute('data-shop');
            closeHdrMenus();
            if (status) {
              window.location.assign(new URL('./?entry=connect-new-shopify-store#/connect-shopify?status=' + encodeURIComponent(status) + '&shop=' + encodeURIComponent(shop || 'your-store'), document.baseURI).href);
              return;
            }
            var name = row.getAttribute('data-store');
            if (name === SITE.store) return;
            var dest = new URL(window.location.href);
            dest.searchParams.set('store', name);
            window.location.assign(dest.pathname + dest.search + dest.hash);
          };
        });
      });
    };
    if (userBtn) userBtn.onclick = function (e) {
      e.stopPropagation();
      toggleHdrMenu(userBtn.parentNode, userMenuHtml(), function (panel) {
        var ai = panel.querySelector('[data-account-ai]');
        if (ai) ai.onclick = function (e) { e.preventDefault(); closeHdrMenus(); openAccountAi(); };
        var cp = panel.querySelector('[data-changepw]');
        if (cp) cp.onclick = function () { closeHdrMenus(); openChangePassword(); };
        var signout = panel.querySelector('[data-signout]');
        if (signout) signout.onclick = function () {
          closeHdrMenus();
          try { localStorage.removeItem('bestcheckout-prototype-session'); } catch (error) { /* no-op */ }
          window.location.assign(new URL('./#/landing', document.baseURI).href);
        };
      });
    };
  }

  function helpCenterUrl() {
    if (window.BESTSHOPIO_HELP_CENTER_URL) return window.BESTSHOPIO_HELP_CENTER_URL;
    var isLocal = location.hostname === '127.0.0.1' || location.hostname === 'localhost';
    return isLocal ? 'http://127.0.0.1:10830/help/' : 'https://zjc66666-pm.github.io/shop/official-site/help/';
  }

  // ---------- build persistent chrome ----------
  function build() {
    var app = document.getElementById('app');
    if (!app) return;
    app.classList.add('shell-root');
    app.innerHTML =
      '<header class="app-header">' +
        '<button class="sidebar-toggle" aria-label="Menu">' + ICONS.menu + '</button>' +
        '<a class="hdr-logo" href="#/home" title="BestCheckout"><img class="brand-mark" src="assets/brand-mark.svg?v=20260723brandmark1" alt="" aria-hidden="true"><span class="hdr-logo-name">BestCheckout</span></a>' +
        '<div class="hdr-right">' +
          '<a class="hdr-help" href="' + helpCenterUrl() + '" target="_blank" rel="noopener" aria-label="Help Center" title="Help Center" data-tooltip="Help Center">' + ICONS.help + '</a>' +
          '<a class="hdr-ai" href="#/account/ai" aria-label="AI & MCP">' + ICONS.spark + '<span>AI & MCP</span></a>' +
          '<div class="hdr-menu-wrap"><button class="hdr-store" id="hdr-store">' + (SITE.store || 'Store') + ICONS.chevDown + '</button></div>' +
          '<div class="hdr-menu-wrap"><button class="hdr-user" id="hdr-user" aria-label="Account">' + ICONS.user + '</button></div>' +
        '</div>' +
      '</header>' +
      '<div class="app-body">' +
        '<aside class="app-sidebar scroll-thin">' +
          '<nav class="nav-scroll scroll-thin"></nav>' +
          '<div class="nav-footer"></div>' +
        '</aside>' +
        '<div class="content-col flex-1 flex flex-col min-w-0"><main id="view" class="shell-view flex-1 overflow-auto scroll-thin"><div id="root"></div></main></div>' +
      '</div>';

    navEl = app.querySelector('.nav-scroll');
    footEl = app.querySelector('.nav-footer');
    root = document.getElementById('root');
    wireHeader(app);

    // mobile drawer
    var backdrop = document.createElement('div'); backdrop.className = 'sidebar-backdrop'; document.body.appendChild(backdrop);
    var aside = app.querySelector('.app-sidebar');
    var toggle = app.querySelector('.sidebar-toggle');
    var closeDrawer = function () { aside.classList.remove('open'); backdrop.classList.remove('show'); };
    if (toggle) toggle.addEventListener('click', function () { aside.classList.toggle('open'); backdrop.classList.toggle('show'); });
    backdrop.addEventListener('click', closeDrawer);
    app.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('a[href^="#/"]')) closeDrawer(); });

    // Pluggable-app toggles (Apps page) call this to re-render the sidebar in place.
    window.Shell = { refresh: function () { if (navEl) renderSidebar(curActiveId); } };
    var qs = new URLSearchParams(location.search || '');
    if (qs.get('preview_id')) {
      if ((location.hash || '').indexOf('#/online-store') !== 0)
        location.replace(location.pathname + location.search + '#/online-store');
    } else if (!location.hash) {
      location.replace('#/home');
    }
    window.addEventListener('hashchange', dispatch);
    dispatch();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
