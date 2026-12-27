/* 门槛手账 · 证明拼图：版面计算与绘制 */
(function (global) {
  'use strict';

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const median = (arr) => { const s = [...arr].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };

  // 把高度序列切成 columns 段，尽量让最高的那一列最矮
  function partition(heights, columns, gap) {
    const bands = heights.map((h) => h + gap);
    let low = Math.max(...bands);
    let high = bands.reduce((a, b) => a + b, 0);
    function groups(limit) {
      const ends = [];
      let used = 0;
      for (let i = 0; i < bands.length; i++) {
        if (used + bands[i] > limit && used > 0) { ends.push(i); used = 0; }
        used += bands[i];
      }
      return [...ends, bands.length];
    }
    for (let step = 0; step < 24; step++) {
      const mid = (low + high) / 2;
      if (groups(mid).length > columns) low = mid; else high = mid;
    }
    const ends = groups(high + 1e-5);
    while (ends.length < columns) {
      let start = 0; let best = null;
      for (const end of ends) {
        const length = end - start;
        if (length > 1 && (!best || length > best.length)) best = { group: ends.indexOf(end), start, length };
        start = end;
      }
      ends.splice(best.group, 0, best.start + Math.floor(best.length / 2));
    }
    return ends;
  }

  function cappedSize(width, height, requested) {
    const scale = Math.min(requested, 8192 / Math.max(width, height), Math.sqrt(24e6 / (width * height)));
    return { scale, width: Math.max(1, Math.floor(width * scale)), height: Math.max(1, Math.floor(height * scale)) };
  }

  function collageLayout(images, { columns = 0, gap = 14, show = true } = {}) {
    if (!images.length) return null;
    const width = clamp(median(images.map((im) => im.width)), 440, 1300);
    const pad = Math.max(16, gap);
    const maximum = Math.min(8, images.length);
    let best = null;
    for (let count = 1; count <= maximum; count++) {
      if (columns && count !== Math.min(columns, maximum)) continue;
      const heights = images.map((im) => im.height * width / im.width);
      const ends = partition(heights, count, gap);
      const header = show ? 136.4 + gap : 0;
      const fullWidth = 2 * pad + width * count + gap * (count - 1);
      const placements = [];
      const columnHeights = [];
      let index = 0;
      for (let col = 0; col < count; col++) {
        let y = pad + header;
        for (; index < ends[col]; index++) {
          placements.push({ x: pad + col * (width + gap), y, width, height: heights[index] });
          y += heights[index] + gap;
        }
        columnHeights.push(y - gap - pad - header);
      }
      const maxHeight = Math.max(...columnHeights);
      const fullHeight = Math.ceil(2 * pad + header + maxHeight);
      const aspect = fullWidth / fullHeight;
      const imbalance = maxHeight ? (maxHeight - Math.min(...columnHeights)) / maxHeight : 0;
      const readability = (count - 1) * 0.075;
      const extreme = Math.max(0, 360 - cappedSize(fullWidth, fullHeight, 2).scale * width) / 360;
      const score = Math.abs(Math.log(aspect)) + imbalance * 0.24 + readability + extreme;
      const layout = { width: fullWidth, height: fullHeight, placements, columns: count, pad, header, score };
      if (!best || layout.score < best.score) best = layout;
    }
    return best;
  }

  // 标注文字的位置：归一化坐标 (x,y) 表示在「可移动范围」里的相对位置
  function labelBox(ctx, layout, settings, text, position) {
    const size = settings.size;
    ctx.font = '700 ' + size + 'px system-ui, "PingFang SC", "Microsoft YaHei", sans-serif';
    const measured = ctx.measureText(text).width;
    const requiredWidth = measured + Math.max(8, size * 0.3);
    const fontSize = size * Math.min(1, (layout.width - 2) / requiredWidth, (layout.height - 2) / (size * 1.38));
    const width = Math.min(layout.width - 2, Math.ceil(requiredWidth * fontSize / size));
    const height = Math.min(layout.height, fontSize * 1.38);
    const x = clamp(position.x, 0, 1) * (layout.width - width);
    const y = clamp(position.y, 0, 1) * (layout.height - height);
    return { fontSize, width, height, x, y };
  }

  function defaultPosition(layout, ctx, settings, text) {
    const pos = { x: 1, y: 1 };
    if (!layout.header) return { x: 1, y: 0 };
    const box = labelBox(ctx, layout, settings, text, { x: 0, y: 0 });
    return {
      x: clamp(1 - layout.pad / Math.max(1, layout.width - box.width), 0, 1),
      y: clamp((layout.pad + (layout.header - box.height) / 2) / Math.max(1, layout.height - box.height), 0, 1)
    };
  }

  function roundRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  /**
   * 把拼图画到 canvas 上。
   * images: [{ bitmap, width, height }]
   * scale: 输出缩放（预览用 <1，导出用 1 或 2）
   */
  function draw(canvas, images, layout, settings, text, position, scale) {
    const w = Math.max(1, Math.round(layout.width * scale));
    const h = Math.max(1, Math.round(layout.height * scale));
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = settings.color;
    ctx.fillRect(0, 0, w, h);
    ctx.imageSmoothingQuality = 'high';
    images.forEach((im, index) => {
      const p = layout.placements[index];
      if (!p) return;
      ctx.save();
      roundRect(ctx, p.x * scale, p.y * scale, p.width * scale, p.height * scale, 10 * scale);
      ctx.clip();
      ctx.drawImage(im.bitmap, p.x * scale, p.y * scale, p.width * scale, p.height * scale);
      ctx.restore();
    });
    if (settings.show && text) {
      const box = labelBox(ctx, layout, settings, text, position);
      ctx.font = '700 ' + (box.fontSize * scale) + 'px system-ui, "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillStyle = settings.textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, (box.x + box.width / 2) * scale, (box.y + box.height / 2) * scale);
    }
  }

  global.Collage = { collageLayout, cappedSize, labelBox, defaultPosition, draw };
})(window);
