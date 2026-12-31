/* 门槛手账 · 界面与交互 */
(function () {
  'use strict';
  const M = window.Model;
  const S = window.Store;
  const Cl = window.Collage;

  const main = document.getElementById('main');
  const dialog = document.getElementById('dialog');
  const toastEl = document.getElementById('toast');
  const PAGE_SIZE = 24;

  /* ================= 图标 ================= */
  const ICONS = {
    search: '<circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"></rect><rect x="14" y="3" width="7" height="7" rx="1.5"></rect><rect x="3" y="14" width="7" height="7" rx="1.5"></rect><rect x="14" y="14" width="7" height="7" rx="1.5"></rect>',
    list: '<path d="M8 6h13M8 12h13M8 18h13"></path><circle cx="4" cy="6" r="1" fill="currentColor"></circle><circle cx="4" cy="12" r="1" fill="currentColor"></circle><circle cx="4" cy="18" r="1" fill="currentColor"></circle>',
    close: '<path d="m6 6 12 12M18 6 6 18"></path>',
    plus: '<path d="M12 5v14M5 12h14"></path>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"></path>',
    upload: '<path d="M12 16V4m-4 4 4-4 4 4M4 16v4h16v-4"></path>',
    download: '<path d="M12 4v12m-4-4 4 4 4-4M4 20h16"></path>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"></rect><path d="M8 11V8a4 4 0 0 1 8 0v3"></path>',
    filter: '<path d="M4 5h16l-6 7v6l-4 2v-8L4 5z"></path>',
    up: '<path d="m6 14 6-6 6 6"></path>',
    down: '<path d="m6 10 6 6 6-6"></path>',
    drag: '<circle cx="9" cy="6" r="1.2" fill="currentColor"></circle><circle cx="15" cy="6" r="1.2" fill="currentColor"></circle><circle cx="9" cy="12" r="1.2" fill="currentColor"></circle><circle cx="15" cy="12" r="1.2" fill="currentColor"></circle><circle cx="9" cy="18" r="1.2" fill="currentColor"></circle><circle cx="15" cy="18" r="1.2" fill="currentColor"></circle>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"></rect><circle cx="9" cy="9" r="1.5"></circle><path d="m3 17 5-4 3 3 4-5 6 6"></path>',
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"></rect><path d="M5 12v8h14v-8M12 8v12M12 8c-2 0-4-1-4-2.5S10 4 12 8zm0 0c2 0 4-1 4-2.5S14 4 12 8z"></path>',
    layers: '<path d="m12 3 9 5-9 5-9-5 9-5zM3 13l9 5 9-5"></path>',
    calendar: '<rect x="4" y="5" width="16" height="16" rx="2"></rect><path d="M8 3v4M16 3v4M4 11h16"></path>',
    gem: '<path d="m6 4 12 0 4 6-10 11L2 10l4-6zM2 10h20M9 4l3 16M15 4l-3 16"></path>',
    palette: '<path d="M12 3a9 9 0 1 0 0 18c1.7 0 2.5-1 2.5-2.2 0-1.8 1-2.3 2.5-2.3H20a1 1 0 0 0 1-1A9.3 9.3 0 0 0 12 3z"></path><circle cx="7.5" cy="10.5" r="1.2" fill="currentColor"></circle><circle cx="11" cy="7" r="1.2" fill="currentColor"></circle><circle cx="15.5" cy="9" r="1.2" fill="currentColor"></circle>',
    pen: '<path d="M4 20l1.5-5L16 4.5 19.5 8 9 18.5 4 20z"></path><path d="m13.5 7 3.5 3.5"></path>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.3-4.9L4 8m0-4v4h4M4 13a8 8 0 0 0 14.3 4.9L20 16m0 4v-4h-4"></path>',
    database: '<ellipse cx="12" cy="5" rx="8" ry="3"></ellipse><path d="M4 5v7c0 4 16 4 16 0V5M4 12v6c0 4 16 4 16 0v-6"></path>'
  };
  function icon(name) {
    return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[name] || '') + '</svg>';
  }

  /* ================= 小工具 ================= */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp01 = (n) => Math.min(1, Math.max(0, n));
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  let toastTimer = 0;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
  }

  function downloadBlob(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function stamp() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
  }

  const todayStamp = () => {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  };

  /* ================= 状态 ================= */
  const state = {
    records: [], templates: [], categories: [], catMap: {}, byId: new Map(),
    library: 'original',
    filters: { query: '', category: '', min: '', max: '', from: '', to: '' },
    sort: 'date-desc', view: 'grid', page: 1,
    selectedIds: [],
    showFilters: false,
    collage: {
      settings: { columns: 0, gap: 14, show: true, amountMode: 'counted', textColor: '#c22635', size: 140, color: '#f6f7fb', format: 'png', scale: 2 },
      labelPos: null,
      counted: null
    },
    editor: null,
    dialogCtx: null,
    collageView: null
  };

  const urlRegistry = [];
  function trackUrl(url) { if (url) urlRegistry.push(url); return url; }
  function revokeAllUrls() { urlRegistry.splice(0).forEach((u) => URL.revokeObjectURL(u)); }

  /* ================= 数据载入 ================= */
  function hydrate(list) {
    return list.map((r) => {
      const imgs = recordImages(r);   /* 她 20261229：一条档案可以有多张图（images 数组；老的只有 image/thumb，自动包成一张） */
      const urls = imgs.map((im) => trackUrl(URL.createObjectURL(im.image || im.thumb)));
      const firstThumb = imgs[0] && (imgs[0].thumb || imgs[0].image);
      return Object.assign({}, r, {
        images: imgs,
        imageUrls: urls,
        thumbUrl: (r.thumb || firstThumb) ? trackUrl(URL.createObjectURL(r.thumb || firstThumb)) : '',
        imageUrl: urls[0] || ''
      });
    });
  }

  function plain(r) {
    return {
      id: r.id, library: r.library, category: r.category, cents: r.cents,
      name: r.name || '', date: r.date || '', updateStatus: r.updateStatus || '',
      note: r.note || '', po: r.po || '', filename: r.filename || '',
      width: r.width || 0, height: r.height || 0,
      createdAt: r.createdAt || new Date().toISOString(), updatedAt: r.updatedAt || new Date().toISOString(),
      image: r.image, thumb: r.thumb, images: recordImages(r)
    };
  }

  async function reload(opts) {
    const data = await S.loadAll();
    revokeAllUrls();
    state.categories = data.categories;
    state.catMap = M.buildCategoryMap(data.categories);
    state.templates = data.templates;
    state.records = hydrate(data.records);
    state.byId = new Map(state.records.map((r) => [r.id, r]));
    state.selectedIds = state.selectedIds.filter((id) => state.byId.has(id));
    if (!(opts && opts.keepRouter)) render();
  }

  function catOf(id) { return state.catMap[id] || state.catMap.unclassified; }

  /* ================= 汇总与筛选 ================= */
  function summaryMatch(filter, catId) {
    if (!filter) return true;
    if (filter === catId) return true;
    const info = state.catMap[catId];
    if (!info) return false;
    const summary = M.summaryOf(catId, state.catMap);
    return filter === summary;
  }

  function visibleRecords() {
    const f = state.filters;
    const q = f.query.trim().toLowerCase();
    let list = state.records.filter((r) => r.library === state.library);
    if (f.category) list = list.filter((r) => summaryMatch(f.category, r.category));
    if (q) {
      list = list.filter((r) => {
        const info = catOf(r.category);
        return (r.name || '').toLowerCase().includes(q)
          || info.name.toLowerCase().includes(q)
          || info.short.toLowerCase().includes(q)
          || (r.note || '').toLowerCase().includes(q)
          || (r.po || '').toLowerCase().includes(q);
      });
    }
    const min = M.parseMoney(f.min);
    const max = M.parseMoney(f.max);
    if (min != null) list = list.filter((r) => r.cents >= min);
    if (max != null) list = list.filter((r) => r.cents <= max);
    if (f.from) list = list.filter((r) => r.date && r.date >= f.from);
    if (f.to) list = list.filter((r) => r.date && r.date <= f.to);

    const ts = (v) => v || '';
    const byDate = (a, b) => ts(b.date).localeCompare(ts(a.date)) || ts(b.createdAt).localeCompare(ts(a.createdAt));
    const copy = list.slice();
    switch (state.sort) {
      case 'date-asc': copy.sort((a, b) => ts(a.date).localeCompare(ts(b.date)) || ts(a.createdAt).localeCompare(ts(b.createdAt))); break;
      case 'amount-desc': copy.sort((a, b) => b.cents - a.cents); break;
      case 'amount-asc': copy.sort((a, b) => a.cents - b.cents); break;
      case 'name': copy.sort((a, b) => M.recordTitle(a, state.catMap).localeCompare(M.recordTitle(b, state.catMap), 'zh-CN')); break;
      case 'updated': copy.sort((a, b) => ts(b.updatedAt).localeCompare(ts(a.updatedAt))); break;
      default: copy.sort(byDate);
    }
    return copy;
  }

  function selectionIsOn() { return state.selectedIds.length > 0; }
  const isSelected = (id) => state.selectedIds.includes(id);

  function toggleSelect(id, on) {
    const idx = state.selectedIds.indexOf(id);
    if (on && idx < 0) state.selectedIds.push(id);
    if (!on && idx >= 0) state.selectedIds.splice(idx, 1);
    state.collage.counted = null;
    state.collage.labelPos = null;
    state.collageView = null;
  }

  /* ================= 公共片段 ================= */
  function shellTop(route) {
    const libs = Object.entries(M.LIBRARIES);
    const tabs = [['archive', '我的门槛'], ['collage', '证明拼图']];
    // 她 20261226 16:57：只要原创圈 —— 只剩一个库，库切换按钮整组不显示
    const libSwitch = libs.length > 1
      ? `<div class="library-switch" role="group" aria-label="当前门槛库">
          ${libs.map(([id, lib]) => `<button type="button" class="button library-button" data-action="library" data-id="${id}" aria-pressed="${state.library === id}"><span>${lib.name}</span></button>`).join('')}
        </div>`
      : '';
    // 她 20261229 13:34（截图「仅保存在本机 / 备份与恢复 / 自定义分类 / 录入证明」）：这一行整行删掉
    return `<nav class="mk-view-tabs" aria-label="门槛手账">
        ${tabs.map(([id, label]) => `<a class="mk-view-tab" href="#${id}" ${route === id ? 'aria-current="page"' : ''}><span>${label}</span></a>`).join('')}
      </nav>`;
  }

  function openDialog(html, ctx) {
    state.dialogCtx = ctx || null;
    dialog.innerHTML = html;
    if (!dialog.open) dialog.showModal();
  }
  function closeDialog() {
    if (dialog.open) dialog.close();
    dialog.innerHTML = '';
    state.dialogCtx = null;
  }

  /* ================= 我的门槛 ================= */
  function tileHtml(tile, all) {
    const list = all.filter((r) => summaryMatch(tile.key, r.category));
    const sum = M.recordedTotalCents(list);
    const active = state.filters.category === tile.key;
    return `<button type="button" class="category-card${active ? ' active' : ''}" data-action="tile" data-cat="${tile.key}">
      <span class="category-icon ${tile.tone}-bg">${icon(tile.icon)}</span>
      <span><span>${esc(tile.label)}</span><strong>${M.yuan(sum)}</strong><small>${list.length} 条</small></span>
    </button>`;
  }

  function filterCategoryOptions() {
    const lib = state.library;
    const opts = [['', '全部分类']];
    if (lib === 'original') {
      opts.push(['club', '会（套会 / 年会 / 永会 / 期会）'], ['car', '车（同人车 / 设车 / 福利车）'], ['watermark', '水印 / 预览'], ['colorcard', '色卡']);
    }
    for (const id of M.recordCategories(lib, state.categories)) {
      const info = catOf(id);
      opts.push([id, info.short]);
    }
    opts.push(['unclassified', '未分类']);
    return opts;
  }

  function filtersHtml() {
    const f = state.filters;
    const opts = filterCategoryOptions().map(([v, label]) => `<option value="${esc(v)}" ${f.category === v ? 'selected' : ''}>${esc(label)}</option>`).join('');
    return `<div class="filters">
      <div class="form-grid">
        <label>分类<select data-field="f-category">${opts}</select></label>
        <label>金额从（元）<input data-field="f-min" inputmode="decimal" placeholder="0.00" value="${esc(f.min)}"></label>
        <label>金额到（元）<input data-field="f-max" inputmode="decimal" placeholder="不限" value="${esc(f.max)}"></label>
        <label>日期从<input type="date" data-field="f-from" value="${esc(f.from)}"></label>
        <label>日期到<input type="date" data-field="f-to" value="${esc(f.to)}"></label>
        <label>&nbsp;<button type="button" class="button quiet" data-action="clear-filters"><span>清除筛选</span></button></label>
      </div>
    </div>`;
  }

  function sortSelectHtml() {
    const options = [
      ['date-desc', '日期从新到旧'], ['date-asc', '日期从旧到新'],
      ['amount-desc', '金额从高到低'], ['amount-asc', '金额从低到高'],
      ['name', '名称排序'], ['updated', '最近修改']
    ];
    return `<label class="sort-label"><span class="sr-only">排序方式</span><select data-field="sort">${options.map(([v, label]) => `<option value="${v}" ${state.sort === v ? 'selected' : ''}>${label}</option>`).join('')}</select></label>`;
  }

  function recordCard(r) {
    const info = catOf(r.category);
    const title = M.recordTitle(r, state.catMap);
    const selected = isSelected(r.id);
    return `<article class="proof${selected ? ' selected' : ''}">
      <label class="proof-select" title="选择档案"><input type="checkbox" data-field="select-record" data-id="${r.id}" aria-label="选择 ${esc(title)}" ${selected ? 'checked' : ''}></label>
      <h3 class="proof-title" title="${esc(title)}">${esc(title)}</h3>
      <div class="proof-meta">
        <span class="tag ${info.tone}">${esc(info.short)}</span>
        ${r.updateStatus && M.STATUSES[r.updateStatus] ? `<span class="update-tag status-${r.updateStatus}">${M.STATUSES[r.updateStatus]}</span>` : ''}
        ${r.po ? `<span class="muted" title="PO：${esc(r.po)}">PO·${esc(r.po)}</span>` : ''}
      </div>
      <strong class="amount proof-amount">${M.yuan(r.cents)}</strong>
      <button type="button" class="button quiet small proof-edit" data-action="edit" data-id="${r.id}" aria-label="编辑 ${esc(title)}"><span>编辑</span></button>
      <button type="button" class="proof-image" data-action="preview" data-id="${r.id}" aria-label="预览 ${esc(title)}" title="预览 ${esc(title)}">
        ${r.thumbUrl ? `<img alt="${esc(title)}的证明截图" loading="lazy" src="${r.thumbUrl}">` : ''}
        ${(r.images && r.images.length > 1) ? `<span class="proof-count" title="这条档案有 ${r.images.length} 张图">${r.images.length}</span>` : ''}
      </button>
    </article>`;
  }

  function archiveListHtml() {
    const list = visibleRecords();
    const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
    if (state.page > totalPages) state.page = totalPages;
    if (state.page < 1) state.page = 1;
    const pageItems = list.slice((state.page - 1) * PAGE_SIZE, state.page * PAGE_SIZE);
    const allOnPageSelected = pageItems.length > 0 && pageItems.every((r) => isSelected(r.id));

    if (!list.length) {
      const hasRecords = state.records.some((r) => r.library === state.library);
      return `<div class="empty">
        <span class="empty-icon">${icon('image')}</span>
        <h3>${hasRecords ? '没有符合条件的档案' : '还没有证明档案'}</h3>
        <p>${hasRecords ? '换个筛选条件，或清除筛选看看全部。' : '录入一张或多张截图，为每张填写金额和分类。'}</p>
        <div class="button-row">
          ${hasRecords ? '<button type="button" class="button quiet" data-action="clear-filters"><span>清除筛选</span></button>' : ''}
          <button type="button" class="button primary" data-action="add-records"><span>录入证明</span></button>
        </div>
      </div>`;
    }

    const selectedBar = state.selectedIds.length ? `<div class="selection-bar" role="status">
        <strong>已选 ${state.selectedIds.length} 张</strong>
        <button type="button" class="button primary small" data-action="to-collage"><span>去拼图</span></button>
        <button type="button" class="button quiet small" data-action="batch-category"><span>批量设置分类</span></button>
        <button type="button" class="button quiet danger-text small" data-action="delete-selected"><span>批量删除</span></button>
        <button type="button" class="button quiet small" data-action="clear-selection"><span>取消选择</span></button>
      </div>` : '';

    return `<div class="list-caption">
        <span role="status">${list.length} 条档案${totalPages > 1 ? ` · 第 ${state.page} / ${totalPages} 页` : ''}</span>
        <button type="button" class="button quiet small" data-action="select-page"><span>${allOnPageSelected ? '取消本页选择' : '选择本页'}</span></button>
      </div>
      ${selectedBar}
      <div class="proof-grid${state.view === 'list' ? ' list-view' : ''}">${pageItems.map(recordCard).join('')}</div>
      ${totalPages > 1 ? `<div class="pager">
        <button type="button" class="button quiet small" data-action="page-prev" ${state.page <= 1 ? 'disabled' : ''}>${icon('up')}<span>上一页</span></button>
        <span>${state.page} / ${totalPages}</span>
        <button type="button" class="button quiet small" data-action="page-next" ${state.page >= totalPages ? 'disabled' : ''}><span>下一页</span>${icon('down')}</button>
      </div>` : ''}`;
  }

  function renderArchive() {
    const lib = state.library;
    const all = state.records.filter((r) => r.library === lib);
    const recorded = M.recordedTotalCents(all);
    const refundedCount = all.filter((r) => M.isRefunded(r)).length;
    const tiles = M.tilesFor(lib, state.catMap);

    /* 她 20261226 20:36：「这个感觉可以删掉 然后把 p3 往上挪」——删掉这行说明文案，
       自定义分类 / 录入证明 两个按钮并进顶部动作行（就在「备份与恢复」旁边），overview 直接顶上来 */
    view.innerHTML = `
      <section class="overview" aria-label="金额概览">
        <div class="metric">
          <span>已记录金额</span>
          <strong class="balance">${M.yuan(recorded)}</strong>
          <small>${refundedCount ? `${all.length} 条档案，其中 ${refundedCount} 条已退款不计入` : '不含退款档案'}</small>
        </div>
        <div class="metric">
          <span>门槛档案</span>
          <strong>${all.length} 条</strong>
          <small>只在这台设备上</small>
        </div>
      </section>
      <div class="category-grid" role="group" aria-label="按分类查看">
        ${tiles.map((t) => tileHtml(t, all)).join('')}
      </div>
      <section class="records-section" aria-labelledby="records-title">
        <div class="section-heading"><h2 id="records-title">证明档案</h2></div>
        <div class="toolbar">
          <label class="search">${icon('search')}<input type="search" aria-label="搜索证明" data-field="query" placeholder="搜索名称、分类或备注" value="${esc(state.filters.query)}"></label>
          <div class="toolbar-actions">
            <button type="button" class="button" data-action="filters" aria-pressed="${state.showFilters}"><span>筛选</span></button>
            ${sortSelectHtml()}
            <div class="segmented" aria-label="显示方式">
              <button type="button" class="button icon-button" data-action="view-grid" aria-pressed="${state.view === 'grid'}" aria-label="网格视图" title="网格视图">${icon('grid')}</button>
              <button type="button" class="button icon-button" data-action="view-list" aria-pressed="${state.view === 'list'}" aria-label="列表视图" title="列表视图">${icon('list')}</button>
            </div>
          </div>
        </div>
        ${state.showFilters ? filtersHtml() : ''}
        <div id="archive-list">${archiveListHtml()}</div>
      </section>`;
  }

  function refreshArchiveList() {
    const box = document.getElementById('archive-list');
    if (box) box.innerHTML = archiveListHtml();
  }

  /* ================= 录入证明对话框（她 20261229 12:57 重做）=================
     她：「我不想要像现在这样上完图片才能填写这些信息。我想要直接就是一个填写信息的页面，然后选择上传照片。
     图片可以上传两张或者更多。不喜欢照片展示在左边那种，希望照片展示在建议上传照片的地方。
     名称、分类、金额、日期、状态、备注，希望它们都是符合这个弹窗的宽度。」
     她 20261229 13:09 / 13:12：「名称自己一行，金额跟分类在一行，日期跟状态在一行，然后照片在下面；
     保存放最右边，保存左边有一个再加一条，一次可以连着加 4、5 条以上（不用一条一条重新开弹窗）。」
     —— 所以：表单两列网格（名称 / 备注占整行，金额+分类一行，日期+状态一行），下面「上传照片」一块（缩略图就排在虚线框里），
     一条档案可以放多张图；底部「保存并再加一条」存完这条就地清空接着录下一条。 */
  function recordImages(r) {
    if (Array.isArray(r.images) && r.images.length) return r.images;
    if (r.image || r.thumb) return [{ image: r.image, thumb: r.thumb || r.image, filename: r.filename || '证明截图', width: r.width || 0, height: r.height || 0 }];
    return [];
  }
  function fieldsHtml(d, attr) {
    const draft = d || {};
    const a = attr || 'data-draft';
    const catRows = M.recordCategories(state.library, state.categories).map((id) => `<option value="${id}" ${draft.category === id ? 'selected' : ''}>${esc(catOf(id).short)}</option>`).join('');
    return `<div class="form-grid proof-form">
        <label class="wide">名称（可选）<input ${a}="name" maxlength="80" placeholder="例如 春日永会" value="${esc(draft.name || '')}"></label>
        <label>金额（元）<input ${a}="amount" inputmode="decimal" placeholder="0.00" value="${esc(draft.amount || '')}"></label>
        <label>分类<select ${a}="category"><option value="">请选择分类</option>${catRows}</select></label>
        <label>日期（可选）<input type="date" ${a}="date" value="${esc(draft.date || '')}"></label>
        <label>状态（可选）<select ${a}="updateStatus">
          <option value="">不填</option>
          ${M.STATUS_KEYS.map((k) => `<option value="${k}" ${draft.updateStatus === k ? 'selected' : ''}>${M.STATUSES[k]}</option>`).join('')}
        </select></label>
        <label class="wide">备注（可选）<textarea ${a}="note" maxlength="1000" rows="3">${esc(draft.note || '')}</textarea></label>
      </div>`;
  }
  function thumbsHtml(images, removeAction) {
    if (!images.length) return '';
    return '<div class="proof-thumbs">' + images.map((im, i) => `
        <figure class="proof-thumb">
          <img src="${im.url || ''}" alt="第 ${i + 1} 张证明预览">
          <figcaption title="${esc(im.filename || '')}">${esc(im.filename || '证明截图')}</figcaption>
          <button type="button" class="proof-thumb-x" data-action="${removeAction}" data-key="${esc(im.key)}" aria-label="移除这张" title="移除这张">×</button>
        </figure>`).join('') + '</div>';
  }
  function uploadRowHtml(count) {
    return `<div class="button-row proof-upload-row">
        <label class="button ${count ? 'secondary' : 'primary'} upload-button">
          <span>${count ? '继续添加图片' : '选择图片'}</span>
          <input type="file" id="proof-files" accept="image/png,image/jpeg,image/webp,image/avif,image/gif,image/bmp" multiple>
        </label>
        <span class="fine">${count ? `已选 ${count} 张` : '可以选择多张，也可以把图片拖到这里。'}</span>
      </div>`;
  }
  function editorDialogHtml() {
    const ed = state.editor;
    const images = ed.images;
    const libName = M.LIBRARIES[state.library].name;
    const thumbs = thumbsHtml(images.map((im) => ({ key: im.key, url: im.previewUrl, filename: im.filename })), 'remove-image');
    return `<header class="dialog-heading">
        <h2 id="dialog-title">录入证明</h2>
        <button type="button" class="button icon-button quiet" data-action="close-dialog" aria-label="关闭窗口" title="关闭窗口">${icon('close')}</button>
      </header>
      <div class="editor-content"><div class="editor-scroll"><div class="dialog-body">
        <p class="fine dialog-intro">当前门槛库：${libName}。一条档案可以放两张或更多截图，每张最大 40 MB。</p>
        ${fieldsHtml(ed.draft, 'data-draft')}
        <div class="proof-upload">
          <div class="proof-upload-head"><b>上传照片</b><span class="fine">可以上传两张或更多</span></div>
          <div class="drop-zone${ed.over ? ' over' : ''}" id="drop-zone">
            ${thumbs}
            ${uploadRowHtml(images.length)}
          </div>
        </div>
        <p class="form-error" id="editor-error" role="alert" hidden></p>
      </div></div>
      <footer class="dialog-footer">
        <div class="button-row"><button type="button" class="button quiet" data-action="close-dialog"><span>取消</span></button></div>
        <div class="button-row">
          <button type="button" class="button secondary" data-action="save-and-next" title="保存当前这条，接着录下一条" ${images.length ? '' : 'disabled'}><span>保存并再加一条</span></button>
          <button type="button" class="button primary" data-action="save-records" ${images.length ? '' : 'disabled'}><span>保存档案</span></button>
        </div>
      </footer>`;
  }

  function renderEditor() {
    if (!state.editor) return;
    const scroll = dialog.querySelector('.editor-scroll');
    const keep = scroll ? scroll.scrollTop : 0;
    dialog.innerHTML = editorDialogHtml();
    const next = dialog.querySelector('.editor-scroll');
    if (next) next.scrollTop = keep;
    bindEditorDrop();
  }

  function openEditorDialog() {
    state.editor = { images: [], draft: {}, over: false };
    openDialog(editorDialogHtml(), { type: 'editor' });
    bindEditorDrop();
  }

  function bindEditorDrop() {
    const zone = document.getElementById('drop-zone');
    if (!zone) return;
    zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('over'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('over'));
    zone.addEventListener('drop', (e) => {
      e.preventDefault();
      zone.classList.remove('over');
      if (e.dataTransfer && e.dataTransfer.files) {
        if (state.dialogCtx && state.dialogCtx.type === 'edit') addEditFiles(e.dataTransfer.files);
        else addFiles(e.dataTransfer.files);
      }
    });
  }

  async function addFiles(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length || !state.editor) return;
    collectEditorForm();
    const failed = [];
    for (const file of files) {
      try {
        const info = await S.readImageFile(file);
        state.editor.images.push({
          key: M.uid(), filename: info.filename,
          image: info.image, thumb: info.thumb, width: info.width, height: info.height,
          previewUrl: trackUrl(URL.createObjectURL(info.thumb))
        });
      } catch (err) {
        failed.push((file.name || '图片') + '：' + err.message);
      }
    }
    renderEditor();
    if (failed.length) {
      const nextErr = document.getElementById('editor-error');
      if (nextErr) { nextErr.hidden = false; nextErr.textContent = failed.join('；'); }
    }
  }

  function collectEditorForm() {
    const ed = state.editor;
    if (!ed) return;
    const next = Object.assign({}, ed.draft);
    $$('[data-draft]', dialog).forEach((el) => { next[el.dataset.draft] = el.value; });
    ed.draft = next;
  }

  async function saveEditorRecords(keepOpen) {
    const ed = state.editor;
    if (!ed) return;
    collectEditorForm();
    const errEl = document.getElementById('editor-error');
    const showError = (msg, el) => {
      if (errEl) { errEl.hidden = false; errEl.textContent = msg; }
      if (el) { el.focus(); el.scrollIntoView({ block: 'center' }); }
    };
    const d = ed.draft || {};
    if (!ed.images.length) return showError('先选一张照片吧。', dialog.querySelector('#proof-files'));
    const cents = M.parseMoney(d.amount || '');
    if (cents === null) return showError('金额需要填写（最多两位小数）。', dialog.querySelector('[data-draft="amount"]'));
    if (!d.category) return showError('还没选分类。', dialog.querySelector('[data-draft="category"]'));
    if (!M.validDate(d.date || '')) return showError('日期无效。', dialog.querySelector('[data-draft="date"]'));
    const now = new Date().toISOString();
    const images = ed.images.map((im) => ({ image: im.image, thumb: im.thumb, filename: im.filename, width: im.width, height: im.height }));
    const first = images[0];
    const record = {
      id: M.uid(), library: state.library, category: d.category, cents,
      name: (d.name || '').trim().slice(0, 80), date: d.date || '', updateStatus: d.updateStatus || '',
      note: (d.note || '').slice(0, 1000), po: '',
      filename: first.filename, width: first.width, height: first.height,
      image: first.image, thumb: first.thumb, images,
      createdAt: now, updatedAt: now
    };
    try {
      await S.putRecords([record]);
    } catch (err) {
      return showError('保存失败：' + (err && err.message ? err.message : '本机存储空间不足'));
    }
    if (keepOpen) {
      /* 她 20261229 13:09：存完这条就地清空表单，接着录下一条（不用一条一条重新开弹窗） */
      state.editor = { images: [], draft: {}, over: false };
      await reload();
      renderEditor();
      const sc = dialog.querySelector('.editor-scroll');
      if (sc) sc.scrollTop = 0;
      const firstInput = dialog.querySelector('[data-draft="name"]');
      if (firstInput) firstInput.focus();
      toast('已保存 1 条档案，接着录下一条');
      return;
    }
    state.editor = null;
    closeDialog();
    await reload();
    toast('已保存 1 条档案');
  }

  /* ================= 编辑单条 =================
     她 20261229：跟「录入证明」一样 —— 字段单列铺满弹窗，照片放在「照片」那一块里，可以继续加图 / 移除某一张。 */
  function editDialogHtml() {
    const buf = state.editBuf;
    const r = state.byId.get(buf.id);
    const info = catOf(r.category);
    const thumbs = thumbsHtml(buf.images.map((im) => ({ key: im.key, url: im.url, filename: im.filename })), 'remove-edit-image');
    return `<header class="dialog-heading">
        <h2 id="dialog-title">编辑档案</h2>
        <button type="button" class="button icon-button quiet" data-action="close-dialog" aria-label="关闭窗口" title="关闭窗口">${icon('close')}</button>
      </header>
      <div class="editor-content"><div class="editor-scroll"><div class="dialog-body">
        <p class="fine dialog-intro">这条档案属于「${esc(info.short)}」。照片可以放两张或更多。</p>
        ${fieldsHtml(buf.draft, 'data-edit')}
        <div class="proof-upload">
          <div class="proof-upload-head"><b>照片</b><span class="fine">${buf.images.length ? `一共 ${buf.images.length} 张` : '还没有照片'}</span></div>
          <div class="drop-zone" id="drop-zone">
            ${thumbs}
            ${uploadRowHtml(buf.images.length)}
          </div>
        </div>
        <p class="form-error" id="edit-error" role="alert" hidden></p>
      </div></div>
      <footer class="dialog-footer">
        <div class="button-row"><button type="button" class="button quiet danger-text" data-action="delete-record" data-id="${r.id}">${icon('trash')}<span>删除档案</span></button></div>
        <div class="button-row">
          <button type="button" class="button quiet" data-action="close-dialog"><span>取消</span></button>
          <button type="button" class="button primary" data-action="save-edit" data-id="${r.id}"><span>保存修改</span></button>
        </div>
      </footer>`;
  }

  function openEditDialog(id) {
    const r = state.byId.get(id);
    if (!r) return;
    state.editBuf = {
      id: r.id,
      images: recordImages(r).map((im, i) => ({
        key: 'e' + i, image: im.image, thumb: im.thumb || im.image,
        filename: im.filename || '证明截图', width: im.width || 0, height: im.height || 0,
        url: (r.imageUrls && r.imageUrls[i]) || ''
      })),
      draft: {
        name: r.name || '', category: r.category, amount: (r.cents / 100).toFixed(2),
        date: r.date || '', updateStatus: r.updateStatus || '', note: r.note || ''
      }
    };
    openDialog(editDialogHtml(), { type: 'edit', id });
    bindEditorDrop();
  }

  function collectEditForm() {
    const buf = state.editBuf;
    if (!buf) return;
    const next = Object.assign({}, buf.draft);
    $$('[data-edit]', dialog).forEach((el) => { next[el.dataset.edit] = el.value; });
    buf.draft = next;
  }

  function renderEditDialog() {
    if (!state.editBuf) return;
    const scroll = dialog.querySelector('.editor-scroll');
    const keep = scroll ? scroll.scrollTop : 0;
    dialog.innerHTML = editDialogHtml();
    const next = dialog.querySelector('.editor-scroll');
    if (next) next.scrollTop = keep;
    bindEditorDrop();
  }

  async function addEditFiles(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length || !state.editBuf) return;
    collectEditForm();
    const failed = [];
    for (const file of files) {
      try {
        const info = await S.readImageFile(file);
        state.editBuf.images.push({
          key: M.uid(), filename: info.filename,
          image: info.image, thumb: info.thumb, width: info.width, height: info.height,
          url: trackUrl(URL.createObjectURL(info.image))
        });
      } catch (err) {
        failed.push((file.name || '图片') + '：' + err.message);
      }
    }
    renderEditDialog();
    if (failed.length) {
      const errEl = document.getElementById('edit-error');
      if (errEl) { errEl.hidden = false; errEl.textContent = failed.join('；'); }
    }
  }

  async function saveEdit(id) {
    const r = state.byId.get(id);
    const buf = state.editBuf;
    if (!r || !buf) return;
    collectEditForm();
    const errEl = document.getElementById('edit-error');
    const fail = (msg, el) => { if (errEl) { errEl.hidden = false; errEl.textContent = msg; } if (el) el.focus(); };
    const d = buf.draft || {};
    const cents = M.parseMoney(d.amount || '');
    if (cents === null) return fail('金额需要填写（最多两位小数）。', dialog.querySelector('[data-edit="amount"]'));
    if (!M.validDate(d.date || '')) return fail('日期无效。', dialog.querySelector('[data-edit="date"]'));
    const images = buf.images.map((im) => ({ image: im.image, thumb: im.thumb, filename: im.filename, width: im.width, height: im.height }));
    const first = images[0] || { filename: r.filename, width: r.width, height: r.height, image: r.image, thumb: r.thumb };
    const updated = Object.assign({}, plain(r), {
      cents,
      category: d.category || r.category,
      name: (d.name || '').trim().slice(0, 80),
      date: d.date || '',
      updateStatus: d.updateStatus || '',
      note: (d.note || '').slice(0, 1000),
      filename: first.filename, width: first.width, height: first.height,
      image: first.image, thumb: first.thumb, images,
      updatedAt: new Date().toISOString()
    });
    await S.putRecords([updated]);
    state.editBuf = null;
    closeDialog();
    await reload();
    toast('已保存修改');
  }

  async function deleteRecords(ids, message) {
    if (!ids.length) return;
    await S.deleteRecords(ids);
    state.selectedIds = state.selectedIds.filter((id) => !ids.includes(id));
    ids.forEach((id) => bitmapCache.delete(id));
    await reload();
    toast(message || `已删除 ${ids.length} 条档案`);
  }

  function openPreviewDialog(id) {
    const r = state.byId.get(id);
    if (!r) return;
    const title = M.recordTitle(r, state.catMap);
    const info = catOf(r.category);
    openDialog(`<header class="dialog-heading">
        <h2 id="dialog-title">${esc(title)}</h2>
        <button type="button" class="button icon-button quiet" data-action="close-dialog" aria-label="关闭窗口">${icon('close')}</button>
      </header>
      <div class="editor-content"><div class="editor-scroll">
        <div class="proof-preview-dialog">
          <div class="proof-preview-imgs${((r.imageUrls && r.imageUrls.length) || 1) > 1 ? '' : ' one'}">
            ${(r.imageUrls && r.imageUrls.length ? r.imageUrls : [r.imageUrl]).map((u, i) => `<img src="${u}" alt="${esc(title)}的证明截图 ${i + 1}">`).join('')}
          </div>
          <div class="proof-preview-meta">
            <span class="tag ${info.tone}">${esc(info.short)}</span>
            <strong class="amount">${M.yuan(r.cents)}</strong>
            ${r.date ? `<span>${esc(r.date)}</span>` : ''}
            ${r.updateStatus && M.STATUSES[r.updateStatus] ? `<span>${M.STATUSES[r.updateStatus]}</span>` : ''}
            ${r.po ? `<span>PO·${esc(r.po)}</span>` : ''}
          </div>
          ${r.note ? `<p class="fine">${esc(r.note)}</p>` : ''}
          <div class="button-row">
            <button type="button" class="button secondary" data-action="edit" data-id="${r.id}"><span>编辑这条</span></button>
            <button type="button" class="button quiet" data-action="toggle-from-preview" data-id="${r.id}"><span>${isSelected(r.id) ? '取消拼图选择' : '加入拼图'}</span></button>
          </div>
        </div>
      </div></div>`, { type: 'preview', id });
  }

  /* ================= 自定义分类 ================= */
  function openCustomCatsDialog(editingId) {
    const lib = state.library;
    const libName = M.LIBRARIES[lib].name;
    const cats = state.categories.filter((c) => c.library === lib);
    const rows = cats.map((c) => {
      const parentLabel = c.parentGroup ? '母分类' : ('母分类：' + M.parentLabel(lib, c.parent, state.categories));
      if (editingId === c.id) {
        return `<div class="template-item" data-cat="${c.id}">
          <input data-field="rename-input" data-id="${c.id}" maxlength="20" value="${esc(c.name)}" aria-label="新名称">
          <button type="button" class="button secondary small" data-action="save-rename" data-id="${c.id}"><span>保存</span></button>
          <button type="button" class="button quiet small" data-action="cancel-rename"><span>取消</span></button>
        </div>`;
      }
      return `<div class="template-item">
        <span><strong>${esc(c.name)}</strong> <small class="muted">${esc(parentLabel)}</small></span>
        <button type="button" class="button quiet small" data-action="rename-cat" data-id="${c.id}"><span>重命名</span></button>
        <button type="button" class="button quiet danger-text small" data-action="delete-cat" data-id="${c.id}"><span>删除</span></button>
      </div>`;
    }).join('') || '<p class="fine">这个门槛库还没有自定义分类。</p>';

    const parents = M.parentChoices(lib, state.categories);
    state.dialogCtx = { type: 'custom-cats', editingId: editingId || null, newParent: false, parent: parents[0] ? parents[0].id : '' };

    openDialog(`<header class="dialog-heading">
        <h2 id="dialog-title">自定义分类</h2>
        <button type="button" class="button icon-button quiet" data-action="close-dialog" aria-label="关闭窗口">${icon('close')}</button>
      </header>
      <div class="editor-content"><div class="editor-scroll"><div class="dialog-body">
        <p class="fine dialog-intro">分类按门槛库分开维护（当前：${libName}）。删掉分类不会删除档案，找不到分类的档案会归到「未分类」。</p>
        <section class="section-heading" style="margin-top:4px"><h3>已有自定义分类</h3></section>
        <div>${rows}</div>
        <hr>
        <section class="section-heading"><h3>新建分类</h3></section>
        <div class="form-grid">
          <label>母分类
            <select data-field="new-cat-parent">
              ${parents.map((p) => `<option value="${p.id}" ${state.dialogCtx.parent === p.id ? 'selected' : ''}>${esc(p.label)}</option>`).join('')}
              <option value="__new__">新建母分类…</option>
            </select>
          </label>
          <label data-field="new-parent-wrap" ${state.dialogCtx.newParent ? '' : 'hidden'}>新母分类名称<input data-field="new-parent-name" maxlength="20" placeholder="例如 月会"></label>
          <label class="span-all">分类名称<input data-field="new-cat-name" maxlength="20" placeholder="例如 月会"></label>
        </div>
        <p class="form-error" id="cat-error" role="alert" hidden></p>
        <div class="button-row" style="margin-top:10px">
          <button type="button" class="button primary" data-action="save-cat"><span>保存分类</span></button>
        </div>
      </div></div>
      <footer class="dialog-footer">
        <div class="button-row"><button type="button" class="button quiet" data-action="close-dialog"><span>关闭</span></button></div>
        <div class="button-row"></div>
      </footer></div>`, state.dialogCtx);
  }

  async function saveCustomCategory() {
    const ctx = state.dialogCtx;
    if (!ctx) return;
    const lib = state.library;
    const errEl = document.getElementById('cat-error');
    const fail = (msg) => { if (errEl) { errEl.hidden = false; errEl.textContent = msg; } };
    const name = dialog.querySelector('[data-field="new-cat-name"]').value.trim();
    if (!name) return fail('请填写分类名称。');
    if (name.length > 20) return fail('分类名称最多 20 个字。');
    if (state.categories.some((c) => c.library === lib && c.name === name)) return fail('这个门槛库里已经有同名分类。');

    let parent = dialog.querySelector('[data-field="new-cat-parent"]').value;
    const newEntries = [];
    if (parent === '__new__') {
      const pname = dialog.querySelector('[data-field="new-parent-name"]').value.trim();
      if (!pname) return fail('请填写新母分类的名称。');
      const pid = 'user-' + lib + '-' + M.uid().replace(/-/g, '').slice(0, 12);
      newEntries.push({ id: pid, library: lib, name: pname, parentGroup: true });
      parent = pid;
    }
    const id = 'user-' + lib + '-' + M.uid().replace(/-/g, '').slice(0, 12);
    const entry = { id, library: lib, name, parent };
    const all = state.categories.concat(newEntries, [entry]);
    if (!M.validCustomCategory(entry, all)) return fail('分类信息无效，请检查母分类和名称。');
    await S.putCategories(newEntries.concat([entry]));
    closeDialog();
    await reload();
    toast('已新建分类「' + name + '」');
  }

  async function renameCustomCategory(id) {
    const input = dialog.querySelector(`[data-field="rename-input"][data-id="${id}"]`);
    const entry = state.categories.find((c) => c.id === id);
    if (!input || !entry) return;
    const name = input.value.trim();
    const errEl = document.getElementById('cat-error');
    const fail = (msg) => { if (errEl) { errEl.hidden = false; errEl.textContent = msg; } input.focus(); };
    if (!name) return fail('名称不能为空。');
    if (name.length > 20) return fail('名称最多 20 个字。');
    if (state.categories.some((c) => c.library === entry.library && c.id !== id && c.name === name)) return fail('已有同名分类。');
    await S.putCategories([Object.assign({}, entry, { name })]);
    await reload({ keepRouter: true });
    openCustomCatsDialog();
    toast('已重命名');
  }

  function confirmDialog(message, confirmLabel, onConfirm) {
    state.dialogCtx = Object.assign({ type: 'confirm', onConfirm }, state.dialogCtx || {});
    openDialog(`<header class="dialog-heading">
        <h2 id="dialog-title">确认操作</h2>
        <button type="button" class="button icon-button quiet" data-action="close-dialog" aria-label="关闭窗口">${icon('close')}</button>
      </header>
      <div class="editor-content"><div class="dialog-body" style="padding-top:16px">
        <p>${esc(message)}</p>
      </div>
      <footer class="dialog-footer">
        <div class="button-row"><button type="button" class="button quiet" data-action="close-dialog"><span>取消</span></button></div>
        <div class="button-row"><button type="button" class="button danger" data-action="confirm-yes"><span>${esc(confirmLabel)}</span></button></div>
      </footer></div>`, state.dialogCtx);
  }

  /* ================= 备份与恢复 ================= */
  function openBackupDialog() {
    state.dialogCtx = { type: 'backup' };
    openDialog(`<header class="dialog-heading">
        <h2 id="dialog-title">备份与恢复</h2>
        <button type="button" class="button icon-button quiet" data-action="close-dialog" aria-label="关闭窗口">${icon('close')}</button>
      </header>
      <div class="editor-content"><div class="editor-scroll"><div class="dialog-body">
        <p class="fine dialog-intro">清理浏览器站点数据、使用无痕窗口或更换设备，都可能导致档案丢失，请定期备份。</p>
        <section class="backup-section">
          <h3>导出完整备份</h3>
          <p class="fine">备份包含各门槛库的档案、原图、排序与金额、自定义分类和规则模板。文件可能含有个人信息，请妥善保存。</p>
          <div class="button-row"><button type="button" class="button primary" data-action="download-backup">${icon('download')}<span>下载 JSON 备份</span></button></div>
        </section>
        <section class="backup-section">
          <h3>从备份恢复</h3>
          <p class="fine">导入会合并资料：重复档案自动跳过，同一编号以修改时间较新的为准。</p>
          <div class="button-row">
            <label class="button secondary upload-button"><span>选择 JSON 备份</span><input type="file" id="backup-file" accept="application/json,.json"></label>
          </div>
          <p class="fine import-summary" id="import-summary" role="status"></p>
        </section>
      </div></div>
      <footer class="dialog-footer">
        <div class="button-row"><button type="button" class="button quiet" data-action="close-dialog"><span>关闭</span></button></div>
        <div class="button-row"></div>
      </footer></div>`, { type: 'backup' });
  }

  async function downloadBackup() {
    try {
      const data = await S.exportBackup();
      const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
      downloadBlob(blob, `门槛手账备份-${stamp()}.json`);
      toast(`已导出备份：${data.records.length} 条档案`);
    } catch (err) {
      toast('导出失败：' + (err && err.message ? err.message : '未知错误'));
    }
  }

  async function importBackupFile(file) {
    if (!file) return;
    const out = document.getElementById('import-summary');
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      const summary = await S.importBackup(data);
      await reload(); // 她 20261226：导入后必须重绘列表（原来 keepRouter 跳过 render，列表还是旧的）
      if (out) out.textContent = `已导入：新增 ${summary.added} 条、更新 ${summary.updated} 条、跳过 ${summary.skipped} 条；分类 ${summary.categories} 个、模板 ${summary.templates} 个。`;
      toast('备份已合并');
    } catch (err) {
      if (out) out.textContent = '导入失败：' + (err && err.message ? err.message : '文件无法读取');
      toast('导入失败');
    }
  }

  /* ================= 证明拼图 ================= */
  const bitmapCache = new Map();
  async function getBitmap(rec) {
    const key = rec.id + ':' + rec.updatedAt;
    if (bitmapCache.has(key)) return bitmapCache.get(key);
    let bmp = null;
    try { bmp = await createImageBitmap(rec.image); } catch (e) { bmp = null; }
    bitmapCache.set(key, bmp);
    return bmp;
  }

  function collageItems() {
    return state.selectedIds.map((id) => state.byId.get(id)).filter(Boolean);
  }

  function collageAmounts(items) {
    const raw = M.totalCents(items);
    const counted = state.collage.counted != null ? state.collage.counted : raw;
    return { raw, counted };
  }

  function collageLabelText(items) {
    const { raw, counted } = collageAmounts(items);
    return M.yuan(state.collage.settings.amountMode === 'raw' ? raw : counted);
  }

  function renderCollage() {
    const items = collageItems();
    const settings = state.collage.settings;
    if (!items.length) {
      state.collageView = null;
      view.innerHTML = `
        <div class="mk-heading"><p class="mk-lead">保留截图原始比例，调整版面和金额标注后导出。</p></div>
        <div class="empty">
          <span class="empty-icon">${icon('collage')}</span>
          <h3>还没有选定证明</h3>
          <p>在门槛档案里勾选截图，再来这里排版导出。</p>
          <div class="button-row">
            <a class="button primary" href="#archive"><span>去选择证明</span></a>
          </div>
        </div>`;
      return;
    }

    const layout = Cl.collageLayout(items.map((r) => ({ width: r.width || 1, height: r.height || 1 })), { columns: settings.columns, gap: settings.gap, show: settings.show });
    const { raw, counted } = collageAmounts(items);

    view.innerHTML = `
      <div class="mk-heading">
        <p class="mk-lead">保留截图原始比例，调整版面和金额标注后导出。</p>
        <div class="button-row collage-heading-actions">
          <button type="button" class="button quiet danger-text" data-action="clear-collage"><span>清空当前拼图</span></button>
          <button type="button" class="button primary" data-action="export-collage"><span>导出 ${settings.format === 'jpg' ? 'JPG' : 'PNG'}</span></button>
        </div>
      </div>
      <div class="work-grid collage-grid">
        <section class="panel preview-panel">
          <div class="section-heading"><h2>实时预览</h2></div>
          <p id="collage-export-status" class="inline-notice fine" role="status" hidden></p>
          <div class="stage-scroll">
            <div class="stage" id="stage">
              <canvas class="collage-preview-canvas" role="img" aria-label="拼图成图预览"></canvas>
              <button type="button" class="canvas-label" id="canvas-label" title="拖动金额标注，也可用方向键调整" aria-label="金额标注"></button>
            </div>
            <p class="fine preview-error" id="preview-error" role="alert" hidden></p>
          </div>
          <div id="collage-adjust">
            <label class="check-inline"><input type="checkbox" data-collage="show" ${settings.show ? 'checked' : ''}>显示总金额</label>
            <div class="form-grid">
              <label>标注金额<select data-collage="amountMode">
                <option value="raw" ${settings.amountMode === 'raw' ? 'selected' : ''}>原始总金额</option>
                <option value="counted" ${settings.amountMode === 'counted' ? 'selected' : ''}>实际计入金额</option>
              </select></label>
              <label>标注颜色<input data-collage="textColor" type="color" value="${settings.textColor}"></label>
              <label class="span-all slider-field">标注字号<span><input type="range" data-collage="size" min="24" max="360" value="${settings.size}"><output data-output="size">${settings.size} px</output></span></label>
            </div>
          </div>
          <div id="preview-caption">
            <div class="preview-caption"><span>${layout.columns} 列 · ${items.length} 张</span><span>${Math.round(layout.width * settings.scale)} × ${Math.round(layout.height * settings.scale)} px</span></div>
            <p class="fine">原始金额 ${M.yuan(raw)} · 实际计入 ${M.yuan(counted)}</p>
          </div>
        </section>
        <div class="collage-settings">
          <section class="panel">
            <div class="section-heading"><h2>拼图设置</h2></div>
            <div class="form-grid">
              <label>列数<select data-collage="columns">
                <option value="0" ${settings.columns === 0 ? 'selected' : ''}>自动（${layout.columns} 列）</option>
                <option value="1" ${settings.columns === 1 ? 'selected' : ''}>1 列</option>
                <option value="2" ${settings.columns === 2 ? 'selected' : ''}>2 列</option>
                <option value="3" ${settings.columns === 3 ? 'selected' : ''}>3 列</option>
              </select></label>
              <label>背景颜色<input data-collage="color" type="color" value="${settings.color}"></label>
              <label class="span-all slider-field">图片间距<span><input type="range" min="0" max="64" data-collage="gap" value="${settings.gap}"><output data-output="gap">${settings.gap} px</output></span></label>
            </div>
            <hr>
            <div class="form-grid">
              <label>导出格式<select data-collage="format">
                <option value="png" ${settings.format === 'png' ? 'selected' : ''}>PNG</option>
                <option value="jpg" ${settings.format === 'jpg' ? 'selected' : ''}>JPG</option>
              </select></label>
              <label>导出精度<select data-collage="scale">
                <option value="1" ${settings.scale === 1 ? 'selected' : ''}>标准 · 1×</option>
                <option value="2" ${settings.scale === 2 ? 'selected' : ''}>高清 · 2×</option>
              </select></label>
            </div>
          </section>
          <section class="panel">
            <div class="section-heading"><h2>图片顺序</h2></div>
            <p class="fine">拖动整行，或用上下箭头调整顺序。</p>
            <ol class="order-list" id="order-list">
              ${items.map((r, i) => `<li draggable="true" data-order-index="${i}">
                <span class="button icon-button quiet drag-handle" aria-hidden="true">${icon('drag')}</span>
                <img src="${r.thumbUrl}" alt="">
                <span>${esc(M.recordTitle(r, state.catMap))}</span>
                <button type="button" class="button icon-button quiet" data-action="move-up" data-index="${i}" ${i === 0 ? 'disabled' : ''} aria-label="上移 ${esc(M.recordTitle(r, state.catMap))}">${icon('up')}</button>
                <button type="button" class="button icon-button quiet" data-action="move-down" data-index="${i}" ${i === items.length - 1 ? 'disabled' : ''} aria-label="下移 ${esc(M.recordTitle(r, state.catMap))}">${icon('down')}</button>
              </li>`).join('')}
            </ol>
          </section>
        </div>
      </div>`;
    updateCollagePreview();
  }

  let collageToken = 0;
  async function updateCollagePreview() {
    const token = ++collageToken;
    const stage = document.getElementById('stage');
    if (!stage) return;
    const items = collageItems();
    if (!items.length) return;
    const settings = state.collage.settings;
    const layout = Cl.collageLayout(items.map((r) => ({ width: r.width || 1, height: r.height || 1 })), { columns: settings.columns, gap: settings.gap, show: settings.show });
    const holder = document.querySelector('.stage-scroll');
    const avail = Math.max(220, (holder ? holder.clientWidth : 600) - 2);
    const previewScale = Math.min(1, avail / layout.width);
    const bitmaps = [];
    for (const rec of items) bitmaps.push(await getBitmap(rec));
    if (token !== collageToken) return;

    const images = items.map((rec, i) => ({ bitmap: bitmaps[i], width: rec.width || 1, height: rec.height || 1 }));
    const missing = images.some((im) => !im.bitmap);
    const errEl = document.getElementById('preview-error');
    if (errEl) { errEl.hidden = !missing; errEl.textContent = missing ? '有图片无法读取，拼图里会留空。' : ''; }

    state.collageView = { items, layout, images, previewScale };
    const text = collageLabelText(items);
    const canvas = stage.querySelector('canvas');
    const ctx = document.createElement('canvas').getContext('2d');
    const pos = state.collage.labelPos || Cl.defaultPosition(ctx, layout, settings, text);
    Cl.draw(canvas, images, layout, settings, text, pos, previewScale);
    stage.style.width = Math.max(1, Math.round(layout.width * previewScale)) + 'px';
    positionLabel(layout, settings, text, pos, ctx);

    const cap = document.querySelector('#preview-caption .preview-caption');
    if (cap) cap.innerHTML = `<span>${layout.columns} 列 · ${items.length} 张</span><span>${Math.round(layout.width * settings.scale)} × ${Math.round(layout.height * settings.scale)} px</span>`;
  }

  function positionLabel(layout, settings, text, pos, ctx) {
    const overlay = document.getElementById('canvas-label');
    if (!overlay) return;
    if (!settings.show || !text) { overlay.hidden = true; return; }
    const box = Cl.labelBox(ctx, layout, settings, text, pos);
    overlay.hidden = false;
    overlay.style.left = (box.x / layout.width * 100) + '%';
    overlay.style.top = (box.y / layout.height * 100) + '%';
    overlay.style.width = (box.width / layout.width * 100) + '%';
    overlay.style.height = (box.height / layout.height * 100) + '%';
    overlay.setAttribute('aria-label', `金额标注 ${text}，拖动或用方向键调整`);
  }

  function redrawCollage() {
    const view = state.collageView;
    const stage = document.getElementById('stage');
    if (!view || !stage) return;
    const settings = state.collage.settings;
    const canvas = stage.querySelector('canvas');
    const items = view.items;
    const layout = Cl.collageLayout(items.map((r) => ({ width: r.width || 1, height: r.height || 1 })), { columns: settings.columns, gap: settings.gap, show: settings.show });
    view.layout = layout;
    const holder = document.querySelector('.stage-scroll');
    const avail = Math.max(220, (holder ? holder.clientWidth : 600) - 2);
    view.previewScale = Math.min(1, avail / layout.width);
    stage.style.width = Math.max(1, Math.round(layout.width * view.previewScale)) + 'px';
    const text = collageLabelText(items);
    const ctx = document.createElement('canvas').getContext('2d');
    const pos = state.collage.labelPos || Cl.defaultPosition(ctx, layout, settings, text);
    Cl.draw(canvas, view.images, layout, settings, text, pos, view.previewScale);
    positionLabel(layout, settings, text, pos, ctx);
    const cap = document.querySelector('#preview-caption .preview-caption');
    if (cap) cap.innerHTML = `<span>${layout.columns} 列 · ${items.length} 张</span><span>${Math.round(layout.width * settings.scale)} × ${Math.round(layout.height * settings.scale)} px</span>`;
  }

  async function exportCollage() {
    const view = state.collageView;
    if (!view) return;
    const items = view.items;
    const settings = state.collage.settings;
    const layout = Cl.collageLayout(items.map((r) => ({ width: r.width || 1, height: r.height || 1 })), { columns: settings.columns, gap: settings.gap, show: settings.show });
    const size = Cl.cappedSize(layout.width, layout.height, settings.scale);
    const text = collageLabelText(items);
    const ctx = document.createElement('canvas').getContext('2d');
    const pos = state.collage.labelPos || Cl.defaultPosition(ctx, layout, settings, text);
    const canvas = document.createElement('canvas');
    Cl.draw(canvas, view.images, layout, settings, text, pos, size.scale);
    const isJpg = settings.format === 'jpg';
    const blob = await new Promise((res) => canvas.toBlob(res, isJpg ? 'image/jpeg' : 'image/png', 0.92));
    if (!blob) { toast('导出失败，请换个小一点的精度再试'); return; }
    downloadBlob(blob, `门槛拼图-${stamp()}.${isJpg ? 'jpg' : 'png'}`);
    const status = document.getElementById('collage-export-status');
    if (status) { status.hidden = false; status.textContent = `已导出 ${size.width} × ${size.height} px`; }
    toast('拼图已导出');
  }

  /* ================= 路由与渲染 ================= */
  function currentRoute() {
    const h = location.hash.replace('#', '');
    // 她 20261226 18:47：门槛匹配整块删掉，旧的 #match 链接静默回到我的门槛
    if (h && h !== 'archive' && h !== 'collage') history.replaceState(null, '', '#archive');
    return ['archive', 'collage'].includes(h) ? h : 'archive';
  }

  let view = null;

  function render() {
    const route = currentRoute();
    main.innerHTML = shellTop(route) + '<div id="mk-view"></div>';
    view = document.getElementById('mk-view');
    if (route === 'collage') renderCollage();
    else renderArchive();
  }

  async function setLibrary(id) {
    if (state.library === id) return;
    state.library = id;
    state.page = 1;
    state.filters = { query: '', category: '', min: '', max: '', from: '', to: '' };
    await S.kvSet('library', id).catch(() => {});
    render();
  }

  /* ================= 事件 ================= */
  document.addEventListener('click', async (e) => {
    const navLink = e.target.closest('a[href^="#"]');
    if (navLink && navLink.getAttribute('href') === '#main') return;

    const actionEl = e.target.closest('[data-action]');
    if (!actionEl) return;
    const action = actionEl.dataset.action;

    switch (action) {
      case 'library': setLibrary(actionEl.dataset.id); break;
      case 'backup': openBackupDialog(); break;
      case 'close-dialog': closeDialog(); break;
      case 'add-records': openEditorDialog(); break;
      case 'custom-cats': openCustomCatsDialog(); break;
      case 'filters': state.showFilters = !state.showFilters; renderArchive(); break;
      case 'clear-filters':
        state.filters = { query: '', category: '', min: '', max: '', from: '', to: '' };
        state.page = 1;
        state.showFilters = false;
        renderArchive();
        break;
      case 'view-grid': state.view = 'grid'; renderArchive(); break;
      case 'view-list': state.view = 'list'; renderArchive(); break;
      case 'tile': {
        const cat = actionEl.dataset.cat;
        state.filters.category = state.filters.category === cat ? '' : cat;
        state.page = 1;
        renderArchive();
        break;
      }
      case 'select-page': {
        const list = visibleRecords().slice((state.page - 1) * PAGE_SIZE, state.page * PAGE_SIZE);
        const allOn = list.length > 0 && list.every((r) => isSelected(r.id));
        list.forEach((r) => toggleSelect(r.id, !allOn));
        refreshArchiveList();
        break;
      }
      case 'clear-selection': state.selectedIds = []; state.collage.counted = null; state.collage.labelPos = null; refreshArchiveList(); break;
      case 'to-collage': location.hash = '#collage'; break;
      case 'batch-category': openBatchCategoryDialog(); break;
      case 'apply-batch-category': {
        const val = dialog.querySelector('[data-field="batch-cat"]').value;
        if (!val) { toast('先选一个分类'); return; }
        const ids = state.selectedIds.slice();
        const now = new Date().toISOString();
        const updates = ids.map((id) => state.byId.get(id)).filter(Boolean).map((r) => Object.assign({}, plain(r), { category: val, updatedAt: now }));
        await S.putRecords(updates);
        closeDialog();
        await reload();
        toast(`已把 ${updates.length} 张档案改成「${catOf(val).short}」`);
        break;
      }
      case 'delete-selected': {
        const ids = state.selectedIds.slice();
        confirmDialog(`确定删除选中的 ${ids.length} 条档案吗？删除后无法恢复（原图也一并删掉）。`, `删除 ${ids.length} 条`, async () => {
          await deleteRecords(ids);
        });
        break;
      }
      case 'page-prev': state.page -= 1; refreshArchiveList(); break;
      case 'page-next': state.page += 1; refreshArchiveList(); break;
      case 'edit': openEditDialog(actionEl.dataset.id); break;
      case 'preview': openPreviewDialog(actionEl.dataset.id); break;
      case 'toggle-from-preview': {
        const id = actionEl.dataset.id;
        toggleSelect(id, !isSelected(id));
        state.collage.counted = null;
        openPreviewDialog(id);
        break;
      }
      case 'save-edit': await saveEdit(actionEl.dataset.id); break;
      case 'delete-record': {
        const id = actionEl.dataset.id;
        confirmDialog('确定删除这条档案吗？删除后无法恢复（原图也一并删掉）。', '删除档案', async () => { await deleteRecords([id]); });
        break;
      }
      case 'confirm-yes': {
        const ctx = state.dialogCtx;
        const run = ctx && ctx.onConfirm;
        closeDialog();
        if (run) await run();
        break;
      }
      case 'remove-image': {
        collectEditorForm();
        const key = actionEl.dataset.key;
        state.editor.images = state.editor.images.filter((im) => im.key !== key);
        renderEditor();
        break;
      }
      case 'remove-edit-image': {
        collectEditForm();
        const key = actionEl.dataset.key;
        state.editBuf.images = state.editBuf.images.filter((im) => im.key !== key);
        renderEditDialog();
        break;
      }
      case 'save-records': await saveEditorRecords(); break;
      case 'save-and-next': await saveEditorRecords(true); break;
      case 'rename-cat': openCustomCatsDialog(actionEl.dataset.id); break;
      case 'cancel-rename': openCustomCatsDialog(); break;
      case 'save-rename': await renameCustomCategory(actionEl.dataset.id); break;
      case 'save-cat': await saveCustomCategory(); break;
      case 'delete-cat': {
        const id = actionEl.dataset.id;
        const entry = state.categories.find((c) => c.id === id);
        if (!entry) break;
        confirmDialog(`删除分类「${entry.name}」？已经用它记的档案不会删除，会归到「未分类」。`, '删除这个分类', async () => {
          const affected = state.records.filter((r) => r.category === id).map((r) => Object.assign({}, plain(r), { category: entry.parentGroup ? 'unclassified' : 'unclassified', updatedAt: new Date().toISOString() }));
          if (affected.length) await S.putRecords(affected);
          const childIds = state.categories.filter((c) => c.parent === id).map((c) => c.id);
          const childRecords = childIds.length ? state.records.filter((r) => childIds.includes(r.category)).map((r) => Object.assign({}, plain(r), { category: 'unclassified', updatedAt: new Date().toISOString() })) : [];
          if (childRecords.length) await S.putRecords(childRecords);
          await S.deleteCategories([id].concat(childIds));
          await reload({ keepRouter: true });
          openCustomCatsDialog();
          toast('分类已删除，档案已归到「未分类」');
        });
        break;
      }
      case 'download-backup': await downloadBackup(); break;

      /* 拼图 */
      case 'clear-collage':
        state.selectedIds = [];
        state.collage.counted = null;
        state.collage.labelPos = null;
        state.collageView = null;
        renderCollage();
        break;
      case 'export-collage': await exportCollage(); break;
      case 'move-up': {
        const i = Number(actionEl.dataset.index);
        if (i <= 0) break;
        const ids = state.selectedIds;
        [ids[i - 1], ids[i]] = [ids[i], ids[i - 1]];
        state.collageView = null;
        renderCollage();
        break;
      }
      case 'move-down': {
        const i = Number(actionEl.dataset.index);
        const ids = state.selectedIds;
        if (i >= ids.length - 1) break;
        [ids[i + 1], ids[i]] = [ids[i], ids[i + 1]];
        state.collageView = null;
        renderCollage();
        break;
      }
      default: break;
    }
  });

  document.addEventListener('change', async (e) => {
    const el = e.target;
    if (!el || !el.dataset) return;

    if (el.id === 'proof-files') {
      if (!el.files || !el.files.length) return;
      if (state.dialogCtx && state.dialogCtx.type === 'edit') await addEditFiles(el.files);
      else await addFiles(el.files);
      return;
    }
    if (el.id === 'backup-file') {
      await importBackupFile(el.files && el.files[0]);
      return;
    }
    if (el.dataset.field === 'select-record') {
      toggleSelect(el.dataset.id, el.checked);
      const card = el.closest('.proof');
      if (card) card.classList.toggle('selected', el.checked);
      refreshArchiveList();
      return;
    }
    if (el.dataset.field === 'sort') { state.sort = el.value; state.page = 1; renderArchive(); return; }
    if (el.dataset.field === 'f-category') { state.filters.category = el.value; state.page = 1; refreshArchiveList(); return; }
    if (el.dataset.field === 'f-min') { state.filters.min = el.value.trim(); state.page = 1; refreshArchiveList(); return; }
    if (el.dataset.field === 'f-max') { state.filters.max = el.value.trim(); state.page = 1; refreshArchiveList(); return; }
    if (el.dataset.field === 'f-from') { state.filters.from = el.value; state.page = 1; refreshArchiveList(); return; }
    if (el.dataset.field === 'f-to') { state.filters.to = el.value; state.page = 1; refreshArchiveList(); return; }

    if (el.dataset.draft) {
      collectEditorForm();
      return;
    }
    if (el.dataset.field === 'new-cat-parent') {
      const wrap = dialog.querySelector('[data-field="new-parent-wrap"]');
      if (wrap) wrap.hidden = el.value !== '__new__';
      return;
    }
    if (el.dataset.collage) {
      const key = el.dataset.collage;
      const settings = state.collage.settings;
      const val = el.type === 'checkbox' ? el.checked : el.value;
      if (key === 'columns' || key === 'gap' || key === 'scale') settings[key] = Number(val);
      else settings[key] = val;
      if (key === 'format') { const btn = document.querySelector('[data-action="export-collage"] span'); if (btn) btn.textContent = '导出 ' + (settings.format === 'jpg' ? 'JPG' : 'PNG'); }
      if (key === 'textColor' || key === 'amountMode' || key === 'show' || key === 'columns' || key === 'gap') {
        state.collageView = null;
        updateCollagePreview();
      }
      return;
    }
  });

  document.addEventListener('input', (e) => {
    const el = e.target;
    if (!el || !el.dataset) return;
    if (el.dataset.field === 'query') {
      state.filters.query = el.value;
      state.page = 1;
      refreshArchiveList();
      return;
    }
    if (el.dataset.collage === 'size' || el.dataset.collage === 'gap') {
      const key = el.dataset.collage;
      state.collage.settings[key] = Number(el.value);
      const out = document.querySelector(`[data-output="${key}"]`);
      if (out) out.textContent = el.value + ' px';
      if (key === 'size') redrawCollage();
      else { state.collageView = null; updateCollagePreview(); }
      return;
    }
  });

  dialog.addEventListener('close', () => {
    if (state.dialogCtx && state.dialogCtx.type === 'editor' && state.editor) {
      state.editor = null;
    }
    state.editBuf = null;
    dialog.innerHTML = '';
    state.dialogCtx = null;
  });
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) closeDialog();
  });

  /* 拼图标注拖动 */
  document.addEventListener('pointerdown', (e) => {
    const overlay = e.target.closest('#canvas-label');
    if (!overlay || !state.collageView) return;
    const view = state.collageView;
    const settings = state.collage.settings;
    const items = view.items;
    const layout = view.layout;
    const text = collageLabelText(items);
    const ctx = document.createElement('canvas').getContext('2d');
    const pos = state.collage.labelPos || Cl.defaultPosition(ctx, layout, settings, text);
    const box = Cl.labelBox(ctx, layout, settings, text, pos);
    const drag = { startX: e.clientX, startY: e.clientY, box, layout };
    overlay.setPointerCapture(e.pointerId);
    e.preventDefault();

    const onMove = (ev) => {
      const stage = document.getElementById('stage');
      const stageRect = stage.getBoundingClientRect();
      const ratio = stageRect.width / drag.layout.width;
      const nx = (drag.box.x + (ev.clientX - drag.startX) / ratio) / Math.max(1, drag.layout.width - drag.box.width);
      const ny = (drag.box.y + (ev.clientY - drag.startY) / ratio) / Math.max(1, drag.layout.height - drag.box.height);
      state.collage.labelPos = { x: clamp01(nx), y: clamp01(ny) };
      redrawCollage();
    };
    const onUp = () => {
      overlay.removeEventListener('pointermove', onMove);
      overlay.removeEventListener('pointerup', onUp);
      overlay.removeEventListener('pointercancel', onUp);
    };
    overlay.addEventListener('pointermove', onMove);
    overlay.addEventListener('pointerup', onUp);
    overlay.addEventListener('pointercancel', onUp);
  });

  document.addEventListener('keydown', (e) => {
    const overlay = document.activeElement;
    if (!overlay || overlay.id !== 'canvas-label' || !state.collageView) return;
    const step = e.shiftKey ? 0.05 : 0.012;
    const view = state.collageView;
    const settings = state.collage.settings;
    const layout = view.layout;
    const text = collageLabelText(view.items);
    const ctx = document.createElement('canvas').getContext('2d');
    const pos = state.collage.labelPos || Cl.defaultPosition(ctx, layout, settings, text);
    let handled = true;
    const move = (dx, dy) => { state.collage.labelPos = { x: clamp01(pos.x + dx), y: clamp01(pos.y + dy) }; redrawCollage(); };
    switch (e.key) {
      case 'ArrowLeft': move(-step, 0); break;
      case 'ArrowRight': move(step, 0); break;
      case 'ArrowUp': move(0, -step); break;
      case 'ArrowDown': move(0, step); break;
      default: handled = false;
    }
    if (handled) e.preventDefault();
  });

  /* 拼图顺序拖动（原生拖放） */
  document.addEventListener('dragstart', (e) => {
    const li = e.target.closest && e.target.closest('#order-list li');
    if (!li) return;
    li.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', li.dataset.orderIndex);
  });
  document.addEventListener('dragover', (e) => {
    const li = e.target.closest && e.target.closest('#order-list li');
    if (!li) return;
    e.preventDefault();
    $$('#order-list li').forEach((node) => node.classList.toggle('drag-over', node === li));
  });
  document.addEventListener('drop', (e) => {
    const li = e.target.closest && e.target.closest('#order-list li');
    if (!li) return;
    e.preventDefault();
    const from = Number(e.dataTransfer.getData('text/plain'));
    const to = Number(li.dataset.orderIndex);
    if (!Number.isInteger(from) || !Number.isInteger(to) || from === to) return;
    const ids = state.selectedIds;
    const [moved] = ids.splice(from, 1);
    ids.splice(to, 0, moved);
    state.collageView = null;
    renderCollage();
  });
  document.addEventListener('dragend', () => {
    $$('#order-list li').forEach((node) => node.classList.remove('dragging', 'drag-over'));
  });

  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    if (currentRoute() !== 'collage' || !state.collageView) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { updateCollagePreview(); }, 180);
  });

  window.addEventListener('hashchange', () => {
    if (dialog.open) return;
    state.page = 1;
    render();
    const target = document.getElementById('main');
    if (target) target.focus({ preventScroll: true });
  });

  /* ================= 批量设置分类对话框 ================= */
  function openBatchCategoryDialog() {
    const ids = state.selectedIds.slice();
    if (!ids.length) return;
    const options = M.recordCategories(state.library, state.categories).map((id) => `<option value="${id}">${esc(catOf(id).short)}</option>`).join('');
    openDialog(`<header class="dialog-heading">
        <h2 id="dialog-title">批量设置分类</h2>
        <button type="button" class="button icon-button quiet" data-action="close-dialog" aria-label="关闭窗口">${icon('close')}</button>
      </header>
      <div class="editor-content"><div class="dialog-body" style="padding-top:14px">
        <p class="fine">把选中的 ${ids.length} 张档案统一改成：</p>
        <label>分类<select data-field="batch-cat"><option value="">选择分类</option>${options}</select></label>
      </div>
      <footer class="dialog-footer">
        <div class="button-row"><button type="button" class="button quiet" data-action="close-dialog"><span>取消</span></button></div>
        <div class="button-row"><button type="button" class="button primary" data-action="apply-batch-category"><span>应用</span></button></div>
      </footer></div>`);
  }

  /* ================= 站上种子导入 =================
     她 20261229 13:30：「你帮我直接上传 我不需要保存本地 只要单纯在网站这里上传完就好了」
     —— 站上放一份 seed JSON，门槛页第一次打开时自动合并进本机档案（importBackup 只合并不覆盖，重复的跳过），
     合并完在 kv 里打标记，以后不再重复。 */
  /* 她 20261229 14:00「图片是不是都是高清原图的啊」—— 之前为了体积把最长边压到 2000（长截图会缩），
     现在换成一份全尺寸的 seed-20261229c.json（118 张原尺寸，最长边 2868，webp q0.93，平均 16.6KB），
     原来两份 seed 被它完全覆盖（46 条 + 分类 + 色卡顺序 + 绵绵冰年会完结都在里面），只留一份。
     已经导入过的浏览器：c 的 key 没打勾 → 拉一次 c，importBackup 看到 updatedAt 更新就整条替换（图片换成全尺寸）。 */
  /* 她 20261230 17:26：安全检查 —— seed JSON 是放在公开仓库/公开站点上的（GitHub Pages 是公开的），
     里面是聊天记录/付款截图这些私事，任何人知道 URL 就能下。已从仓库和历史里全部清掉，SEEDS 清空，
     门槛手账的数据以后只在她自己这个浏览器的 IndexedDB 里。 */
  const SEEDS = [];
  async function applySeed() {
    for (const seed of SEEDS) {
      try {
        if (await S.kvGet(seed.key, false)) continue;
        const res = await fetch(seed.url, { cache: 'no-store' });
        if (!res.ok) continue;
        const data = await res.json();
        await S.importBackup(data);
        await S.kvSet(seed.key, true);
      } catch (err) { /* 网络不通 / 文件已撤，下次打开再说 */ }
    }
  }

  /* ================= 启动 ================= */
  async function init() {
    /* 她 20261229 13:42：「原创圈这个不要设定公开的」—— 门槛手账走柚子专属门禁（未登录/非专属账号看不到内容） */
    if (typeof window.ykGatePage === 'function') {
      try {
        const allowed = await window.ykGatePage('exclusive');
        if (!allowed) return;
      } catch (err) { /* 门禁检查失败就当没网，继续正常渲染 */ }
    }
    try {
      const savedLib = await S.kvGet('library', 'original');
      if (M.LIBRARIES[savedLib]) state.library = savedLib;
      await applySeed();
      await reload();
    } catch (err) {
      main.innerHTML = `<div class="empty"><h3>本机档案打不开</h3><p>${esc(err && err.message ? err.message : '未知错误')}。可以刷新页面重试；如果浏览器处于无痕模式，资料无法保存。</p></div>`;
      return;
    }
    if (!location.hash) location.hash = '#archive';
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
