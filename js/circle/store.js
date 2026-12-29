/* 门槛手账 · 本机存储（IndexedDB）与图片处理 */
(function (global) {
  'use strict';

  const DB_NAME = 'yuki-circle'; // 她 20261226：yukicheng.com 上的原创圈门槛手账（IndexedDB，只在本机）
  const DB_VERSION = 1;
  const STORE_RECORDS = 'records';
  const STORE_TEMPLATES = 'templates';
  const STORE_CATEGORIES = 'categories';
  const STORE_KV = 'kv';
  const MAX_FILE = 40 * 1024 * 1024;
  const MAX_EDGE = 2000;
  const THUMB_EDGE = 420;

  let dbPromise = null;

  function open() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_RECORDS)) db.createObjectStore(STORE_RECORDS, { keyPath: 'id' });
        if (!db.objectStoreNames.contains(STORE_TEMPLATES)) db.createObjectStore(STORE_TEMPLATES, { keyPath: 'id' });
        if (!db.objectStoreNames.contains(STORE_CATEGORIES)) db.createObjectStore(STORE_CATEGORIES, { keyPath: 'id' });
        if (!db.objectStoreNames.contains(STORE_KV)) db.createObjectStore(STORE_KV, { keyPath: 'key' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('无法打开本机档案'));
    });
    return dbPromise;
  }

  function tx(stores, mode, work) {
    return open().then((db) => new Promise((resolve, reject) => {
      const t = db.transaction(stores, mode);
      let result;
      t.oncomplete = () => resolve(result);
      t.onerror = () => reject(t.error || new Error('本机档案读写失败'));
      t.onabort = () => reject(t.error || new Error('本机档案读写中断'));
      const request = (r) => new Promise((res, rej) => {
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      });
      Promise.resolve(work(t, request))
        .then((value) => { result = value; })
        .catch((error) => { try { t.abort(); } catch (e) { /* noop */ } reject(error); });
    }));
  }

  const getAll = (store) => tx([store], 'readonly', (t) => new Promise((res, rej) => {
    const r = t.objectStore(store).getAll();
    r.onsuccess = () => res(r.result || []);
    r.onerror = () => rej(r.error);
  }));

  function putMany(store, list) {
    return tx([store], 'readwrite', (t) => {
      const s = t.objectStore(store);
      for (const item of list) s.put(item);
    });
  }

  function removeMany(store, ids) {
    return tx([store], 'readwrite', (t) => {
      const s = t.objectStore(store);
      for (const id of ids) s.delete(id);
    });
  }

  async function loadAll() {
    const [records, templates, categories] = await Promise.all([
      getAll(STORE_RECORDS), getAll(STORE_TEMPLATES), getAll(STORE_CATEGORIES)
    ]);
    return { records, templates, categories };
  }

  async function kvGet(key, fallback) {
    const rows = await tx([STORE_KV], 'readonly', (t) => new Promise((res, rej) => {
      const r = t.objectStore(STORE_KV).get(key);
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    }));
    return rows ? rows.value : fallback;
  }

  const kvSet = (key, value) => tx([STORE_KV], 'readwrite', (t) => { t.objectStore(STORE_KV).put({ key, value }); });

  /* ---------- 图片处理 ---------- */

  function canvasToBlob(canvas, type, quality) {
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('图片导出失败'))), type, quality);
    });
  }

  async function encodeBest(canvas, quality) {
    // 优先 webp（体积小、保字清楚），不支持时回退 jpeg
    try {
      const webp = await canvasToBlob(canvas, 'image/webp', quality);
      if (webp && webp.type === 'image/webp') return webp;
    } catch (e) { /* 回退 */ }
    return canvasToBlob(canvas, 'image/jpeg', quality);
  }

  function drawScaled(source, width, height, edge) {
    const scale = Math.min(1, edge / Math.max(width, height));
    const w = Math.max(1, Math.round(width * scale));
    const h = Math.max(1, Math.round(height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, 0, 0, w, h);
    return canvas;
  }

  async function readImageFile(file) {
    if (!file || !/^image\//.test(file.type || '')) throw new Error('请选择图片文件。');
    if (file.size > MAX_FILE) throw new Error('图片超过 40 MB。');
    let source;
    try {
      source = await createImageBitmap(file);
    } catch (e) {
      try {
        source = await new Promise((resolve, reject) => {
          const img = new Image();
          const url = URL.createObjectURL(file);
          img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
          img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('图片无法读取')); };
          img.src = url;
        });
      } catch (err) {
        throw new Error('图片无法读取：' + (file.name || '未知文件'));
      }
    }
    const width = source.width || source.naturalWidth;
    const height = source.height || source.naturalHeight;
    if (!width || !height) throw new Error('图片尺寸无效：' + (file.name || '未知文件'));
    const big = drawScaled(source, width, height, MAX_EDGE);
    const small = drawScaled(source, width, height, THUMB_EDGE);
    if (source.close) source.close();
    const [image, thumb] = await Promise.all([encodeBest(big, 0.93), encodeBest(small, 0.82)]);
    return { image, thumb, width, height, filename: file.name || '证明截图' };
  }

  /* ---------- 备份 ---------- */

  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result || '');
        resolve({ type: blob.type, data: dataUrl.slice(dataUrl.indexOf(',') + 1) });
      };
      reader.onerror = () => reject(reader.error || new Error('图片读取失败'));
      reader.readAsDataURL(blob);
    });
  }

  function base64ToBlob(entry) {
    if (!entry || !entry.data) return null;
    const binary = atob(entry.data);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new Blob([bytes], { type: entry.type || 'image/png' });
  }

  async function exportBackup() {
    const { records, templates, categories } = await loadAll();
    const packed = [];
    for (const r of records) {
      const { image, thumb, images, ...rest } = r;
      /* 她 20261229：一条档案可以有多张图 —— images 数组一起打包（老的只有 image/thumb 的，按一张处理） */
      const src = Array.isArray(images) && images.length ? images
        : (image ? [{ image, thumb: thumb || image, filename: r.filename, width: r.width, height: r.height }] : []);
      const packedImgs = [];
      for (const im of src) {
        packedImgs.push({
          image: im.image ? await blobToBase64(im.image) : null,
          thumb: im.thumb ? await blobToBase64(im.thumb) : null,
          filename: im.filename || '证明截图', width: im.width || 0, height: im.height || 0
        });
      }
      packed.push(Object.assign(rest, {
        image: image ? await blobToBase64(image) : null,
        thumb: thumb ? await blobToBase64(thumb) : null,
        images: packedImgs
      }));
    }
    return {
      format: 'menkan-journal-backup',
      version: 1,
      exportedAt: new Date().toISOString(),
      records: packed,
      templates,
      categories
    };
  }

  async function importBackup(data) {
    if (!data || data.format !== 'menkan-journal-backup' || !Array.isArray(data.records)) {
      throw new Error('这不是门槛手账的备份文件。');
    }
    const existing = await loadAll();
    const recById = new Map(existing.records.map((r) => [r.id, r]));
    const catIds = new Set(existing.categories.map((c) => c.id));
    const tplIds = new Set(existing.templates.map((t) => t.id));

    const addRecords = [];
    const updateRecords = [];
    let skipped = 0;

    for (const raw of data.records) {
      if (!raw || typeof raw.id !== 'string' || !Number.isSafeInteger(raw.cents) || raw.cents < 0) { skipped += 1; continue; }
      const rawImgs = Array.isArray(raw.images) && raw.images.length
        ? raw.images
        : [{ image: raw.image, thumb: raw.thumb, filename: raw.filename, width: raw.width, height: raw.height }];
      const imgs = rawImgs.map((it) => {
        const im = base64ToBlob(it && it.image);
        return { image: im, thumb: (it && base64ToBlob(it.thumb)) || im, filename: (it && typeof it.filename === 'string' && it.filename) || '证明截图',
          width: Number.isFinite(it && it.width) ? it.width : 0, height: Number.isFinite(it && it.height) ? it.height : 0 };
      }).filter((it) => it.image);
      if (!imgs.length) { skipped += 1; continue; }
      const image = imgs[0].image;
      const thumb = imgs[0].thumb;
      const record = {
        id: raw.id,
        library: Object.hasOwn(global.Model.LIBRARIES, raw.library) ? raw.library : 'original',
        category: typeof raw.category === 'string' ? raw.category : 'unclassified',
        cents: raw.cents,
        name: typeof raw.name === 'string' ? raw.name.slice(0, 80) : '',
        date: typeof raw.date === 'string' && global.Model.validDate(raw.date) ? raw.date : '',
        updateStatus: global.Model.STATUS_KEYS.includes(raw.updateStatus) ? raw.updateStatus : '',
        note: typeof raw.note === 'string' ? raw.note.slice(0, 1000) : '',
        po: typeof raw.po === 'string' ? raw.po.slice(0, 60) : '',
        filename: imgs[0].filename,
        width: imgs[0].width,
        height: imgs[0].height,
        createdAt: raw.createdAt || new Date().toISOString(),
        updatedAt: raw.updatedAt || new Date().toISOString(),
        image, thumb, images: imgs
      };
      const current = recById.get(record.id);
      if (!current) { addRecords.push(record); continue; }
      if ((current.updatedAt || '') >= (record.updatedAt || '')) { skipped += 1; continue; }
      updateRecords.push(record);
    }

    const addCats = (data.categories || []).filter((c) => c && typeof c.id === 'string' && !catIds.has(c.id) && global.Model.validCustomCategory(c, existing.categories.concat(data.categories || [])));
    const addTpls = (data.templates || []).filter((t) => t && typeof t.id === 'string' && !tplIds.has(t.id));

    await putMany(STORE_RECORDS, addRecords.concat(updateRecords));
    if (addCats.length) await putMany(STORE_CATEGORIES, addCats);
    if (addTpls.length) await putMany(STORE_TEMPLATES, addTpls);

    return { added: addRecords.length, updated: updateRecords.length, skipped, categories: addCats.length, templates: addTpls.length };
  }

  global.Store = {
    MAX_FILE, STORE_RECORDS, STORE_TEMPLATES, STORE_CATEGORIES,
    loadAll, putRecords: (list) => putMany(STORE_RECORDS, list), deleteRecords: (ids) => removeMany(STORE_RECORDS, ids),
    putTemplates: (list) => putMany(STORE_TEMPLATES, list), deleteTemplates: (ids) => removeMany(STORE_TEMPLATES, ids),
    putCategories: (list) => putMany(STORE_CATEGORIES, list), deleteCategories: (ids) => removeMany(STORE_CATEGORIES, ids),
    kvGet, kvSet, readImageFile, exportBackup, importBackup, canvasToBlob
  };
})(window);
