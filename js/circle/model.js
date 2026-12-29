/* 门槛手账 · 数据模型：门槛库、分类、金额与日期工具 */
(function (global) {
  'use strict';

  // 她 20261226 16:57：只要原创圈，定制圈和其他两个库都不要了
  const LIBRARIES = {
    // 她 20261226 18:47：扭蛋、直购这两张分类卡删掉，分类里也不再出现
    original: { name: '原创圈', categories: ['season', 'annual', 'lifetime', 'term', 'fan', 'design', 'benefit', 'colorcard'] }
  };

  const UNCLASSIFIED = 'unclassified';

  const BUILTIN = {
    unclassified: { name: '未分类', short: '未分类', icon: 'layers', tone: 'sage' },
    season: { name: '套会（含半年会）', short: '套会', group: 'club', icon: 'layers', tone: 'sage' },
    annual: { name: '年会', short: '年会', group: 'club', icon: 'calendar', tone: 'purple' },
    lifetime: { name: '永会', short: '永会', group: 'club', icon: 'gem', tone: 'pink' },
    term: { name: '期会', short: '期会', group: 'club', icon: 'calendar', tone: 'sage' },
    fan: { name: '同人车', short: '同人车', group: 'car', icon: 'palette', tone: 'blue' },
    design: { name: '设车', short: '设车', group: 'car', icon: 'pen', tone: 'peach' },
    benefit: { name: '福利车', short: '福利车', group: 'car', icon: 'gift', tone: 'ochre' },
    /* 她 20261229 13:21：门槛手账里加一块「色卡」区域（跟展示色卡的那个页面没关系，是单独记买过的色卡） */
    colorcard: { name: '色卡', short: '色卡', group: 'colorcard', icon: 'palette', tone: 'peach' },
    'custom-club': { name: '定制会', short: '定制会', icon: 'gem', tone: 'purple' },
    'emoji-club': { name: '表情包会', short: '表情包会', icon: 'image', tone: 'pink' },
    'template-club': { name: '模板会', short: '模板会', icon: 'layers', tone: 'purple' },
    'source-club': { name: '图源会', short: '图源会', icon: 'image', tone: 'blue' },
    buyout: { name: '买断', short: '买断', icon: 'gem', tone: 'ochre' },
    capture: { name: '自截/漫截', short: '自截/漫截', icon: 'palette', tone: 'sage' }
  };

  // 水印/预览 子类
  const WATERMARK_IDS = ['watermark-lifetime', 'watermark-annual', 'watermark-quarter', 'watermark-term', 'watermark-single'];
  const WATERMARK_NAMES = { 'watermark-lifetime': '永会', 'watermark-annual': '年会', 'watermark-quarter': '季会', 'watermark-term': '期会', 'watermark-single': '单买' };

  // 母分类（可挂自定义子类的）
  const PARENTS = {
    club: { name: '会', short: '会', icon: 'gem', tone: 'purple' },
    car: { name: '车', short: '车', icon: 'palette', tone: 'blue' },
    watermark: { name: '水印', short: '水印', icon: 'image', tone: 'pink' },
    colorcard: { name: '色卡', short: '色卡', icon: 'palette', tone: 'peach' }
  };

  const PARENTS_BY_LIBRARY = {
    original: ['club', 'car', 'watermark', 'colorcard']
  };

  /* 她 20261229 13:32：车稿有跑路的 —— 状态加一个「跑路」 */
  const STATUSES = { updating: '在更', completed: '完结', refunded: '退款', gone: '跑路' };
  const STATUS_KEYS = ['updating', 'completed', 'refunded', 'gone'];

  /* ---------- 分类表（内置 + 自定义） ---------- */

  function parentMeta(id) {
    if (PARENTS[id]) return PARENTS[id];
    if (BUILTIN[id]) return BUILTIN[id];
    return null;
  }

  function parentLabel(library, parentId, custom) {
    const customParents = (custom || []).filter((c) => c.library === library && c.parentGroup);
    const found = customParents.find((c) => c.id === parentId);
    if (found) return found.name;
    if (WATERMARK_IDS.includes(parentId)) return '水印 · ' + WATERMARK_NAMES[parentId];
    const meta = parentMeta(parentId);
    return meta ? meta.short : parentId;
  }

  function parentChoices(library, custom) {
    const list = (PARENTS_BY_LIBRARY[library] || []).map((id) => ({ id, label: parentLabel(library, id, custom) }));
    for (const c of custom || []) {
      if (c.library === library && c.parentGroup) list.push({ id: c.id, label: c.name });
    }
    return list;
  }

  // 组装分类表：id -> {name, short, group, tone, icon, summary}
  function buildCategoryMap(custom) {
    const map = {};
    // 她 20261229 13:32：车稿（同人车 / 设车 / 福利车）要归到「车」那个方块 —— 之前内置车类没写 summary，方块永远 0 条
    for (const [id, info] of Object.entries(BUILTIN)) map[id] = Object.assign({ id }, info, info.group === 'car' ? { summary: 'car' } : null);
    for (const id of WATERMARK_IDS) {
      map[id] = { id, name: WATERMARK_NAMES[id], short: '水印 · ' + WATERMARK_NAMES[id], group: 'watermark', tone: 'pink', icon: 'image', summary: 'watermark' };
    }
    for (const c of custom || []) {
      if (c.parentGroup) {
        map[c.id] = { id: c.id, name: c.name, short: c.name, group: c.name, tone: 'sage', icon: 'layers', summary: 'group:' + c.id, custom: true, parentGroup: true };
        continue;
      }
      const parent = parentMeta(c.parent);
      map[c.id] = {
        id: c.id,
        name: c.name,
        short: (parent ? parent.short : '') + ' · ' + c.name,
        group: parent && parent.group ? parent.group : parent ? parent.name : '自定义',
        tone: parent ? parent.tone : 'sage',
        icon: parent ? parent.icon : 'layers',
        summary: summaryForParent(c.parent),
        custom: true
      };
    }
    return map;
  }

  function summaryForParent(parentId) {
    if (parentId === 'watermark') return 'watermark';
    if (parentId === 'car') return 'car';
    if (parentId === 'club') return 'club';
    if (parentId === 'colorcard') return 'colorcard';
    if (parentId && parentId.startsWith('user-')) return 'group:' + parentId;
    return parentId;
  }

  // 某分类归到哪个汇总格
  function summaryOf(id, map) {
    const info = map[id];
    if (!info) return id;
    if (info.summary) return info.summary.replace(/^group:/, '');
    return id;
  }

  // 该门槛库「归档」时可选的全部分类 id（含自定义）
  function recordCategories(library, custom) {
    const list = LIBRARIES[library] ? [...LIBRARIES[library].categories] : [];
    for (const c of custom || []) {
      if (c.library === library && !c.parentGroup) list.push(c.id);
    }
    if (library === 'original') list.push(...WATERMARK_IDS);
    return list;
  }

  // 门槛匹配里的默认范围（水印子类单列在后）
  function defaultScope(library, custom) {
    return recordCategories(library, custom).filter((id) => !WATERMARK_IDS.includes(id));
  }

  function scopeExtras(library, custom) {
    if (library !== 'original') return [];
    const list = [...WATERMARK_IDS];
    for (const c of custom || []) if (c.library === library && c.parent === 'watermark') list.push(c.id);
    return list;
  }

  function isWatermark(id, custom) {
    return WATERMARK_IDS.includes(id) || (custom || []).some((c) => c.id === id && c.parent === 'watermark');
  }

  // 汇总格（我的门槛页的分类方块）
  function tilesFor(library, map) {
    if (library === 'original') {
      return [
        { key: 'season', label: '套会', tone: 'sage', icon: 'layers' },
        { key: 'annual', label: '年会', tone: 'purple', icon: 'calendar' },
        { key: 'lifetime', label: '永会', tone: 'pink', icon: 'gem' },
        { key: 'car', label: '车', tone: 'blue', icon: 'palette' },
        { key: 'watermark', label: '水印', tone: 'pink', icon: 'image' },
        { key: 'colorcard', label: '色卡', tone: 'peach', icon: 'palette' }
      ];
    }
    const cats = (LIBRARIES[library] ? LIBRARIES[library].categories : []).slice();
    return cats.map((id) => ({
      key: id,
      label: (map[id] && map[id].short) || id,
      tone: (map[id] && map[id].tone) || 'sage',
      icon: (map[id] && map[id].icon) || 'layers'
    }));
  }

  /* ---------- 金额 ---------- */

  const MAX_CENTS = 99999999999;
  const moneyFmt = new Intl.NumberFormat('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const money = (cents) => moneyFmt.format(cents / 100);
  const yuan = (cents) => '¥' + money(cents);

  function parseMoney(value) {
    const raw = String(value == null ? '' : value).trim();
    if (!/^\d+(?:\.\d{1,2})?$/.test(raw)) return null;
    const [whole, decimal = ''] = raw.split('.');
    const cents = Number(whole) * 100 + Number(decimal.padEnd(2, '0'));
    return Number.isSafeInteger(cents) && cents <= MAX_CENTS ? cents : null;
  }

  function validDate(value) {
    if (!value) return true;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const d = new Date(value + 'T00:00:00Z');
    return !Number.isNaN(+d) && d.toISOString().slice(0, 10) === value;
  }

  /* ---------- 记录工具 ---------- */

  const isRefunded = (r) => r.updateStatus === 'refunded';
  const isEffective = (r) => !isRefunded(r) && r.proofPending !== true;
  const totalCents = (list) => list.reduce((s, r) => s + r.cents, 0);
  const recordedTotalCents = (list) => totalCents(list.filter((r) => !isRefunded(r)));

  function uid() {
    if (global.crypto && global.crypto.randomUUID) return global.crypto.randomUUID();
    return Array.from(global.crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
  }

  function recordTitle(record, map) {
    if (record.name && record.name.trim()) return record.name.trim();
    const info = map[record.category];
    return (info ? info.short : '未分类') + '证明';
  }

  /* ---------- 自定义分类校验 ---------- */

  function validCustomCategory(entry, existing) {
    if (!entry || !LIBRARIES[entry.library]) return false;
    if (typeof entry.id !== 'string' || !/^user-[a-z]+-[a-z0-9]{6,40}$/.test(entry.id)) return false;
    if (typeof entry.name !== 'string') return false;
    const name = entry.name.trim();
    if (!name || name.length > 20 || name !== entry.name) return false;
    if (entry.parentGroup) return entry.parent === undefined;
    const options = parentChoices(entry.library, existing || []);
    return options.some((o) => o.id === entry.parent);
  }

  global.Model = {
    LIBRARIES, BUILTIN, UNCLASSIFIED, WATERMARK_IDS, WATERMARK_NAMES, PARENTS, PARENTS_BY_LIBRARY,
    STATUSES, STATUS_KEYS, MAX_CENTS,
    parentLabel, parentChoices, buildCategoryMap, summaryOf, recordCategories, defaultScope, scopeExtras, isWatermark, tilesFor,
    money, yuan, parseMoney, validDate, isRefunded, isEffective, totalCents, recordedTotalCents, uid, recordTitle, validCustomCategory
  };
})(window);
