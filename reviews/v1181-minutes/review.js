/* V1.181 meeting-minutes progress tracker. Local review only; no PRD/product writes. */
(() => {
  'use strict';

  const STORAGE_KEY = 'bc-v1181-minutes-review-v1';
  const AUDIT_AT = '2026-12-07T22:14:00+08:00';

  const ITEMS = [
    {
      id: '01',
      title: 'Product type 推荐',
      summary: '方案已定; 装修原型已落地 Product type 推荐规则, 待 PM 确认原型.',
      audit: '方案已定; 装修原型已落地 Product type 推荐 (Upsell/Downsell), 待确认原型.',
      decisionSeed: 'confirmed',
      prototypeSeed: 'ready_to_confirm',
      needs: ['体验验收后点「确认原型」'],
      excludeFromPrd: false
    },
    {
      id: '02',
      title: 'SaaS 中台模板管理',
      summary: '本地主要流程已实现并有验收; 不纳入本轮 PRD 批量更新.',
      audit: '本地主要流程已实现 / 有验收; 排除本轮 PRD 更新.',
      decisionSeed: 'confirmed',
      prototypeSeed: 'ready_to_confirm',
      needs: ['可在本页确认原型跟踪', '不进入本轮 PRD 批量更新'],
      excludeFromPrd: true
    },
    {
      id: '03',
      title: 'Checkout / Thank you 视频',
      summary: '已拍板按需添加 + 默认不自动播放 + 可开自动播放; 两页已复用 Video 组件入库.',
      audit: '已拍板按需添加 + 默认不自动播放 + 可开自动播放; 原型已落地两页按需添加.',
      decisionSeed: 'confirmed',
      prototypeSeed: 'ready_to_confirm',
      needs: ['体验验收后点「确认原型」'],
      excludeFromPrd: false
    },
    {
      id: '04',
      title: 'Offer / Product 互斥',
      summary: '已实施, 有回归脚本, 待全量验收 / 确认原型.',
      audit: '已实施, 有回归脚本, 待全量验收 / 确认原型.',
      decisionSeed: 'confirmed',
      prototypeSeed: 'ready_to_confirm',
      needs: ['全量体验验收后点「确认原型」'],
      excludeFromPrd: false
    },
    {
      id: '05',
      title: 'Discount / 九类控件',
      summary: '已落到 Pages / Flows 编辑器; 待体验验收确认原型.',
      audit: '已落到 Pages / Flows 编辑器; 待体验验收确认原型.',
      decisionSeed: 'confirmed',
      prototypeSeed: 'ready_to_confirm',
      needs: ['体验验收后确认原型'],
      excludeFromPrd: false
    },
    {
      id: '06',
      title: 'Add section 目录排序',
      summary: '目录排序按当前原型确认. 已在页上的单例不重复出现在添加目录.',
      audit: '2026-12-08 产品负责人确认当前目录排序原型.',
      decisionSeed: 'confirmed',
      prototypeSeed: 'confirmed',
      needs: [],
      excludeFromPrd: false
    },
    {
      id: '07',
      title: 'Liquid 移除',
      summary: '已实施并验证; 可确认原型.',
      audit: '已实施并验证; 可确认原型.',
      decisionSeed: 'confirmed',
      prototypeSeed: 'ready_to_confirm',
      needs: ['点「确认原型」关项'],
      excludeFromPrd: false
    },
    {
      id: '08',
      title: '移动端选中边界',
      summary: '已复现, 尚未修复.',
      audit: '已复现未修复.',
      decisionSeed: 'confirmed',
      prototypeSeed: 'needs_work',
      needs: ['发起修改原型修复移动端选中边界', '修复后确认原型'],
      excludeFromPrd: false
    },
    {
      id: '09',
      title: 'Block 选中样式',
      summary: '部分验证, 未关项.',
      audit: '部分验证未关项.',
      decisionSeed: 'partial',
      prototypeSeed: 'needs_work',
      needs: ['补齐剩余验证口径或拍板', '必要时发起修改原型', '确认原型后关项'],
      excludeFromPrd: false
    },
    {
      id: '10',
      title: 'Image Action 移除',
      summary: '已实施并验证; 可确认原型. 与第 12 项无关.',
      audit: '已实施并验证; 可确认原型 (distinct from 12).',
      decisionSeed: 'confirmed',
      prototypeSeed: 'ready_to_confirm',
      needs: ['点「确认原型」关项'],
      excludeFromPrd: false
    },
    {
      id: '11',
      title: 'Theme settings 引用',
      summary: '源码盘点已交付; PRD / 效果验证未完成.',
      audit: '源码盘点已交付; PRD / 效果验证未完成.',
      decisionSeed: 'partial',
      prototypeSeed: 'needs_work',
      needs: ['补齐效果验证与方案拍板', '如需改原型则发起修改', '确认原型'],
      excludeFromPrd: false
    },
    {
      id: '12',
      title: '图片全宽 / Width auto 布局',
      summary: 'Upsell / Downsell 独立 Image 组件原型已确认.',
      audit: '2026-12-08 02:17, 产品负责人确认当前 Image 原型.',
      decisionSeed: 'confirmed',
      prototypeSeed: 'confirmed',
      needs: [],
      excludeFromPrd: false
    },
    {
      id: '13',
      title: '倒计时天数',
      summary: '横幅方案已落地: `2 Days 03:04:05` / `1 Day 03:04:05`, 不足一天去掉天数; Checkout 数字格不变.',
      audit: '横幅方案已拍板并落地; 待确认原型.',
      decisionSeed: 'confirmed',
      prototypeSeed: 'ready_to_confirm',
      needs: ['体验验收后点「确认原型」'],
      excludeFromPrd: false
    }
  ];

  // Keep the original review history, but only track this round's items.
  const activeItems = ITEMS.filter(item => item.id !== '02');
  const DECISION_LABEL = {
    open: '决策待拍板',
    partial: '决策部分确认',
    confirmed: '决策 / 方案已确认'
  };

  const PROTO_LABEL = {
    blocked: '原型阻塞 (等拍板)',
    needs_work: '原型待修改',
    modify_requested: '已发起改原型',
    ready_to_confirm: '可确认原型',
    confirmed: '原型已确认'
  };

  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));
  const escape = (s) => String(s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  function nowIso() {
    return new Date().toISOString();
  }

  function defaultItemState(meta) {
    return {
      decisionStatus: meta.decisionSeed,
      prototypeStatus: meta.prototypeSeed,
      note: '',
      excludeFromPrd: !!meta.excludeFromPrd,
      history: [{
        at: AUDIT_AT,
        action: 'seed_from_audit',
        detail: meta.audit
      }],
      updatedAt: AUDIT_AT
    };
  }

  function buildSeedState() {
    const items = {};
    ITEMS.forEach((meta) => {
      items[meta.id] = defaultItemState(meta);
    });
    return {
      version: 1,
      scope: 'v1181-meeting-minutes-review',
      storageKey: STORAGE_KEY,
      seededFromAuditAt: AUDIT_AT,
      updatedAt: AUDIT_AT,
      prdBatchPolicy: {
        updateAfterAllPrototypeConfirms: true,
        excludeItemIds: ['02'],
        note: '全部需纳入项确认原型后, 再一次性更新 PRD; 02 不纳入本轮 PRD 批量更新.'
      },
      items,
      queue: []
    };
  }

  // One-shot landings: promote modify_requested/needs_work -> ready_to_confirm without wiping confirms/notes.
  const PROTO_LANDINGS = {
    '01': {
      marker: 'proto_landed_product_type_20261207',
      at: '2026-12-07T22:50:00+08:00',
      detail: '装修原型已落地 Product type 推荐 (Upsell/Downsell). 待 PM 点击「确认原型」.',
      noteHint: '原型已落地 Product type 推荐. 待确认原型.'
    },
    '03': {
      marker: 'proto_landed_ck_ty_video_20261207',
      at: '2026-12-07T23:05:00+08:00',
      detail: 'Checkout / Thank you 已按需注册 Video (复用 offer video); 默认不自动播放, 可开; 新建页不预置. 假设: Checkout 默认插 Header 下, Thank you 默认插 Order details 下; 无素材显示空态占位.',
      noteHint: '原型已落地两页按需 Video. 待确认原型.'
    },
    '04': {
      marker: 'proto_verified_offer_product_mutex_20261207',
      at: '2026-12-07T23:05:00+08:00',
      detail: '核验通过: Offer/Product 双向添加守卫, 隐藏不解除互斥, 保存/发布空态与冲突二次确认, 回归脚本 docs/test-evidence/offer-product-exclusion.cjs.',
      noteHint: '互斥已核验通过. 待确认原型.'
    },
    '05': {
      marker: 'proto_verified_discount_controls_20261207',
      at: '2026-12-07T23:05:00+08:00',
      detail: '核验通过: Discount type (% Off / Currency off) 与九类控件已落到 Pages/Flows 编辑器; 证据 docs/test-evidence/control-rollout-20261207/, four-authorized-20261207.',
      noteHint: 'Discount / 九类控件已核验. 待确认原型.'
    },
    '07': {
      marker: 'proto_verified_liquid_removed_20261207',
      at: '2026-12-07T23:05:00+08:00',
      detail: '核验通过: Product Custom Liquid 已从 Add block 移除; 历史块只读不渲染; Collapsible custom_liquid 未改.',
      noteHint: 'Liquid 移除已核验. 待确认原型.'
    },
    '13': {
      marker: 'proto_landed_countdown_days_banner_20261207',
      at: '2026-12-07T23:05:00+08:00',
      detail: 'Upsell/Downsell 横幅已改为 `N Day(s) HH:MM:SS`, 不足一天去掉天数单位, 保留商家 Days label; Checkout 数字格不变.',
      noteHint: '倒计时横幅天数已落地. 待确认原型.'
    }
  };

  function applyPrototypeLandings(state) {
    Object.keys(PROTO_LANDINGS).forEach((id) => {
      const landing = PROTO_LANDINGS[id];
      const row = state.items[id];
      if (!row) return;
      const history = Array.isArray(row.history) ? row.history : [];
      if (history.some((h) => h && h.action === landing.marker)) return;
      history.unshift({ at: landing.at, action: landing.marker, detail: landing.detail });
      row.history = history.slice(0, 40);
      if (row.prototypeStatus === 'needs_work' || row.prototypeStatus === 'modify_requested') {
        row.prototypeStatus = 'ready_to_confirm';
      }
      if (typeof row.note === 'string' && row.note && row.note.indexOf(landing.noteHint) === -1) {
        row.note = row.note.replace(/\s+$/, '') + '\n' + landing.noteHint;
      } else if (!row.note) {
        row.note = landing.noteHint;
      }
      row.updatedAt = landing.at;
    });
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return buildSeedState();
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || !parsed.items) return buildSeedState();
      const base = buildSeedState();
      ITEMS.forEach((meta) => {
        const saved = parsed.items[meta.id];
        if (!saved || typeof saved !== 'object') return;
        base.items[meta.id] = {
          ...base.items[meta.id],
          ...saved,
          excludeFromPrd: !!meta.excludeFromPrd,
          decisionStatus: ['open', 'partial', 'confirmed'].includes(saved.decisionStatus)
            ? saved.decisionStatus
            : meta.decisionSeed,
          prototypeStatus: ['blocked', 'needs_work', 'modify_requested', 'ready_to_confirm', 'confirmed'].includes(saved.prototypeStatus)
            ? saved.prototypeStatus
            : meta.prototypeSeed,
          note: typeof saved.note === 'string' ? saved.note : '',
          history: Array.isArray(saved.history) ? saved.history : base.items[meta.id].history
        };
      });
      base.queue = Array.isArray(parsed.queue) ? parsed.queue : [];
      const catalog = base.items['06'];
      if (!catalog.history.some(h => h?.action === 'catalog_approved_20261208')) {
        catalog.decisionStatus = catalog.prototypeStatus = 'confirmed';
        catalog.updatedAt = '2026-12-08T02:24:00+08:00';
        catalog.history.unshift({at:catalog.updatedAt,action:'catalog_approved_20261208',detail:'产品负责人确认目录排序原型.'});
      }
      const image = base.items['12'];
      if (!image.history.some(h => h?.action === 'image_approved_20261208')) {
        image.decisionStatus = image.prototypeStatus = 'confirmed';
        image.updatedAt = '2026-12-08T02:17:00+08:00';
        image.history.unshift({at:image.updatedAt,action:'image_approved_20261208',detail:'产品负责人确认 Image 组件原型.'});
      }
      base.updatedAt = typeof parsed.updatedAt === 'string' ? parsed.updatedAt : nowIso();
      applyPrototypeLandings(base);
      return base;
    } catch (_) {
      $('#save-state').textContent = '存储读取失败, 可导出备份';
      return buildSeedState();
    }
  }

  let state = loadState();

  function rebuildQueue() {
    state.queue = activeItems
      .filter((meta) => state.items[meta.id].prototypeStatus === 'modify_requested')
      .map((meta) => ({
        itemId: meta.id,
        title: meta.title,
        requestedAt: state.items[meta.id].updatedAt,
        note: state.items[meta.id].note || '',
        excludeFromPrd: !!meta.excludeFromPrd,
        action: 'modify_prototype'
      }));
  }

  function persist(msg) {
    rebuildQueue();
    state.updatedAt = nowIso();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      $('#save-state').textContent = msg || '状态已保存到本机';
    } catch (_) {
      $('#save-state').textContent = '本机保存失败, 请导出 JSON';
    }
  }

  function pushHistory(itemId, action, detail) {
    const row = state.items[itemId];
    const history = Array.isArray(row.history) ? row.history.slice() : [];
    history.unshift({ at: nowIso(), action, detail: detail || '' });
    row.history = history.slice(0, 40);
    row.updatedAt = nowIso();
  }

  function decisionBadge(status) {
    if (status === 'confirmed') return ['ok', DECISION_LABEL[status]];
    if (status === 'partial') return ['warn', DECISION_LABEL[status]];
    return ['neutral', DECISION_LABEL[status]];
  }

  function protoBadge(status) {
    if (status === 'confirmed') return ['ok', PROTO_LABEL[status]];
    if (status === 'ready_to_confirm') return ['info', PROTO_LABEL[status]];
    if (status === 'modify_requested') return ['warn', PROTO_LABEL[status]];
    if (status === 'blocked') return ['bad', PROTO_LABEL[status]];
    return ['neutral', PROTO_LABEL[status]];
  }

  function nextNeeded(meta, row) {
    const out = [];
    if (row.decisionStatus !== 'confirmed') out.push('确认决策 / 方案');
    if (row.prototypeStatus === 'blocked') out.push('等拍板后再改原型');
    if (row.prototypeStatus === 'needs_work') out.push('发起修改原型');
    if (row.prototypeStatus === 'modify_requested') out.push('已入队, 等待父 Agent 改原型; 改完后可再点确认原型');
    if (row.prototypeStatus === 'ready_to_confirm') out.push('确认原型');
    if (row.prototypeStatus === 'confirmed') {
      out.push(meta.excludeFromPrd ? '原型已确认 (不纳入本轮 PRD)' : '已可进入 PRD 批量更新池');
    } else if (meta.excludeFromPrd) {
      out.push('不纳入本轮 PRD 批量更新');
    }
    if (!out.length) out.push('暂无待办');
    return out;
  }

  /** Button enablement / labels must match sidebar + card badges. */
  function actionUi(row) {
    const decisionDone = row.decisionStatus === 'confirmed';
    const proto = row.prototypeStatus;
    const ui = {
      decisionEnabled: !decisionDone,
      decisionLabel: decisionDone ? '已确认决策 / 方案' : '确认决策 / 方案',
      decisionClass: 'primary',
      modifyEnabled: false,
      modifyLabel: '发起修改原型',
      modifyClass: 'accent',
      confirmEnabled: false,
      confirmLabel: '确认原型',
      confirmClass: 'ok'
    };

    if (proto === 'needs_work') {
      ui.modifyEnabled = true;
      ui.modifyLabel = '发起修改原型';
      ui.modifyClass = 'accent';
    } else if (proto === 'modify_requested') {
      ui.modifyEnabled = false;
      ui.modifyLabel = '已入队';
      ui.modifyClass = 'accent';
      ui.confirmEnabled = true;
      ui.confirmLabel = '确认原型';
      ui.confirmClass = 'ok';
    } else if (proto === 'ready_to_confirm') {
      // Primary: confirm. Re-open modify is intentional secondary only.
      ui.modifyEnabled = true;
      ui.modifyLabel = '再次修改';
      ui.modifyClass = 'secondary';
      ui.confirmEnabled = true;
      ui.confirmLabel = '确认原型';
      ui.confirmClass = 'ok';
    } else if (proto === 'confirmed') {
      ui.modifyEnabled = false;
      ui.modifyLabel = '发起修改原型';
      ui.modifyClass = 'accent';
      ui.confirmEnabled = false;
      ui.confirmLabel = '已确认原型';
      ui.confirmClass = 'ok';
    }
    // blocked: both prototype actions stay disabled
    return ui;
  }

  function counts() {
    const rows = activeItems.map((m) => state.items[m.id]);
    return {
      total: rows.length,
      decisionDone: rows.filter((r) => r.decisionStatus === 'confirmed').length,
      protoConfirmed: rows.filter((r) => r.prototypeStatus === 'confirmed').length,
      modifyQueued: rows.filter((r) => r.prototypeStatus === 'modify_requested').length,
      prdReady: ITEMS.filter((m) => !m.excludeFromPrd && state.items[m.id].prototypeStatus === 'confirmed').length,
      prdTarget: ITEMS.filter((m) => !m.excludeFromPrd).length
    };
  }

  function renderSummary() {
    const c = counts();
    $('#summary-cards').innerHTML = [
      ['决策已确认', `${c.decisionDone}/${c.total}`],
      ['原型已确认', `${c.protoConfirmed}/${c.total}`],
      ['改原型队列', String(c.modifyQueued)],
      ['可进 PRD 池', `${c.prdReady}/${c.prdTarget}`]
    ].map(([label, value]) => (
      `<div class="summary-card"><b>${escape(value)}</b><span>${escape(label)}</span></div>`
    )).join('');
    $('#progress').textContent = `原型确认 ${c.protoConfirmed}/${c.total} · 队列 ${c.modifyQueued} · PRD 池 ${c.prdReady}/${c.prdTarget} (不含 02)`;
  }

  function renderNav() {
    $('#nav').innerHTML = activeItems.map((meta) => {
      const row = state.items[meta.id];
      const [, protoText] = protoBadge(row.prototypeStatus);
      return `<a href="#item-${meta.id}" data-nav="${meta.id}"><small>${meta.id}</small><span class="nav-text"><span class="nav-title">${escape(meta.title)}</span><i>${escape(protoText)}</i></span></a>`;
    }).join('');
  }

  function renderItems() {
    $('#items').innerHTML = activeItems.map((meta) => {
      const row = state.items[meta.id];
      const [dKind, dText] = decisionBadge(row.decisionStatus);
      const [pKind, pText] = protoBadge(row.prototypeStatus);
      const needed = nextNeeded(meta, row);
      const ui = actionUi(row);
      const skipBadge = meta.excludeFromPrd
        ? '<span class="badge skip">不纳入本轮 PRD 批量更新</span>'
        : '';
      return `
        <section class="item" id="item-${meta.id}" data-proto="${escape(row.prototypeStatus)}" data-decision="${escape(row.decisionStatus)}">
          <div class="item-head">
            <div class="item-title">
              <span class="id">V1181-${meta.id}</span>
              <h2>${escape(meta.title)}</h2>
            </div>
            <div class="badges">
              <span class="badge ${dKind}">${escape(dText)}</span>
              <span class="badge ${pKind}">${escape(pText)}</span>
              ${skipBadge}
            </div>
          </div>
          <div class="item-grid">
            <div class="panel">
              <h3>当前结论</h3>
              <p>${escape(meta.summary)}</p>
              <p class="muted">审计快照: ${escape(meta.audit)}</p>
              <h3 style="margin-top:14px">仍需要</h3>
              <ul class="need-list">${needed.map((n) => `<li>${escape(n)}</li>`).join('')}</ul>
              <div class="actions-row">
                <button type="button" class="${ui.decisionClass}" data-action="confirm-decision" data-id="${meta.id}" ${ui.decisionEnabled ? '' : 'disabled'}>${escape(ui.decisionLabel)}</button>
                <button type="button" class="${ui.modifyClass}" data-action="request-modify" data-id="${meta.id}" ${ui.modifyEnabled ? '' : 'disabled'}>${escape(ui.modifyLabel)}</button>
                <button type="button" class="${ui.confirmClass}" data-action="confirm-prototype" data-id="${meta.id}" ${ui.confirmEnabled ? '' : 'disabled'}>${escape(ui.confirmLabel)}</button>
              </div>
              <div class="meta-row">
                <div>最近更新: <code>${escape(row.updatedAt || '-')}</code></div>
                <div>队列动作: <code>${row.prototypeStatus === 'modify_requested' ? 'modify_prototype' : 'none'}</code></div>
              </div>
            </div>
            <div class="panel">
              <label class="note-label" for="note-${meta.id}">备注 / Notes</label>
              <textarea class="note" id="note-${meta.id}" data-note="${meta.id}" placeholder="记录拍板口径, 改原型诉求, 或验收意见">${escape(row.note || '')}</textarea>
              <div class="queue-hint">父 Agent 只读取已「发起修改原型」的队列项, 并在全部相关项「确认原型」后统一更新 PRD (排除 02).</div>
            </div>
          </div>
        </section>`;
    }).join('');
  }

  function render() {
    renderSummary();
    renderNav();
    renderItems();
    $('#storage-key-label').textContent = STORAGE_KEY;
  }

  function confirmDecision(id) {
    const row = state.items[id];
    if (!row || row.decisionStatus === 'confirmed') return;
    row.decisionStatus = 'confirmed';
    if (row.prototypeStatus === 'blocked') row.prototypeStatus = 'needs_work';
    pushHistory(id, 'confirm_decision', 'PM 确认决策 / 方案');
    persist(`已确认决策: ${id}`);
    render();
  }

  function requestModify(id) {
    const row = state.items[id];
    if (!row) return;
    if (row.prototypeStatus === 'modify_requested') {
      window.alert('该项已在改原型队列中, 勿重复发起.');
      return;
    }
    if (row.prototypeStatus === 'confirmed') {
      window.alert('原型已确认, 不能再发起修改. 如需重开请先重置该项或联系父 Agent.');
      return;
    }
    if (row.prototypeStatus === 'blocked') {
      window.alert('原型仍阻塞 (等拍板). 请先确认决策 / 方案.');
      return;
    }
    if (row.prototypeStatus !== 'needs_work' && row.prototypeStatus !== 'ready_to_confirm') {
      return;
    }
    if (row.decisionStatus === 'open') {
      const ok = window.confirm(`第 ${id} 项决策仍待拍板. 仍要先发起修改原型吗?`);
      if (!ok) return;
    }
    const fromReady = row.prototypeStatus === 'ready_to_confirm';
    row.prototypeStatus = 'modify_requested';
    pushHistory(
      id,
      'request_modify_prototype',
      fromReady ? 'PM 再次修改 (从可确认原型重新入队)' : 'PM 发起修改原型'
    );
    persist(`已发起改原型: ${id}`);
    render();
  }

  function confirmPrototype(id) {
    const meta = ITEMS.find((m) => m.id === id);
    const row = state.items[id];
    if (!row) return;
    if (row.prototypeStatus === 'confirmed') return;
    if (row.prototypeStatus === 'needs_work' || row.prototypeStatus === 'blocked') {
      window.alert('当前状态还不能确认原型. 请先完成修改或拍板.');
      return;
    }
    if (row.prototypeStatus !== 'ready_to_confirm' && row.prototypeStatus !== 'modify_requested') {
      return;
    }
    row.prototypeStatus = 'confirmed';
    if (row.decisionStatus !== 'confirmed') row.decisionStatus = 'confirmed';
    pushHistory(id, 'confirm_prototype', meta && meta.excludeFromPrd
      ? 'PM 确认原型 (不纳入本轮 PRD 批量更新)'
      : 'PM 确认原型');
    persist(`已确认原型: ${id}`);
    render();
  }

  function exportJson() {
    rebuildQueue();
    const payload = {
      ...state,
      exportedAt: nowIso(),
      counts: counts(),
      itemIndex: activeItems.map((m) => ({
        id: m.id,
        title: m.title,
        excludeFromPrd: m.excludeFromPrd,
        decisionStatus: state.items[m.id].decisionStatus,
        prototypeStatus: state.items[m.id].prototypeStatus
      })),
      links: {
        localEditor: 'http://127.0.0.1:18975/app/#/online-store/edit/aura/upsell?from=bestcheckout&return=%23%2Fpages&tpl=lasso-tall',
        minutes: 'https://bestfulfill.feishu.cn/wiki/WYvBwuvU8iEFOgkHBwLcgTFLnwe',
        prd: 'https://bestfulfill.feishu.cn/wiki/Qe5XwkD1XiCXA1k74DmcfBhTnOd',
        page: location.href
      }
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'bestcheckout-v1181-minutes-review.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    $('#save-state').textContent = '已导出 JSON';
  }

  async function copyQueue() {
    rebuildQueue();
    const text = JSON.stringify({
      storageKey: STORAGE_KEY,
      updatedAt: state.updatedAt,
      queue: state.queue,
      prdBatchPolicy: state.prdBatchPolicy,
      prototypeConfirmedIds: activeItems
        .filter((m) => state.items[m.id].prototypeStatus === 'confirmed')
        .map((m) => m.id),
      prdEligibleConfirmedIds: ITEMS
        .filter((m) => !m.excludeFromPrd && state.items[m.id].prototypeStatus === 'confirmed')
        .map((m) => m.id)
    }, null, 2);
    try {
      await navigator.clipboard.writeText(text);
      $('#save-state').textContent = '待办队列已复制';
    } catch (_) {
      window.prompt('复制以下队列 JSON', text);
    }
  }

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn || btn.disabled) return;
    const id = btn.getAttribute('data-id');
    const action = btn.getAttribute('data-action');
    if (action === 'confirm-decision') confirmDecision(id);
    if (action === 'request-modify') requestModify(id);
    if (action === 'confirm-prototype') confirmPrototype(id);
  });

  document.addEventListener('input', (e) => {
    const el = e.target;
    if (!(el instanceof HTMLTextAreaElement) || !el.dataset.note) return;
    const id = el.dataset.note;
    state.items[id].note = el.value;
    state.items[id].updatedAt = nowIso();
    persist('备注已保存');
  });

  $('#export').onclick = exportJson;
  $('#copy-queue').onclick = copyQueue;
  $('#reset').onclick = () => {
    if (!window.confirm('重置全部 13 项为本审计种子状态? 仅影响本机 localStorage.')) return;
    state = buildSeedState();
    persist('已重置为种子状态');
    render();
  };

  rebuildQueue();
  if (!localStorage.getItem(STORAGE_KEY)) persist('种子状态已写入本机');
  else persist('状态已从本机恢复');
  render();
})();
