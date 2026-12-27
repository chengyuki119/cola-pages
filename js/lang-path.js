/* ═══════════ 全站语言路径控制器（唯一语言判定来源）═══════════
   20261129 改造（她任务书）：中文回归默认语言，英文改走 /en/ 前缀
   - 中文 = 默认 = 根路径： /  /shop/  /bjd/  /color-card/ ...
   - 英文 = /en/ 前缀：    /en/  /en/shop/  /en/bjd/  /en/color-card/ ...
   - URL 路径优先级最高：路径以 /en 开头就是英文，其余一律中文。
     浏览器语言、localStorage 一律不能覆盖当前访问的明确语言路径。
   - 切换语言 = 跳到同一页面的另一种语言路径，保留 query 与 hash；不会统一跳回首页。
   - 旧 /zh/... 链接：zh/ 目录里留了跳转页把它送回中文默认路径；即使跳转页没命中，
     这里也把 /zh 前缀当「中文默认路径的过去式」处理——归一成 /xxx，绝不 404。

   本文件必须在 <head> 里、其它脚本之前同步加载：
   site-common.js / site-menu.js / shop-app.js 等旧逻辑都从 localStorage['yuki-lang']
   读语言，这里先把路径对应的语言写进去，旧逻辑就自动跟着 URL 走，无需重写翻译系统。
   ═══════════════════════════════════════════════════════════ */
(function () {
  var EN_PREFIX = '/en';   // 英文前缀（20261129 起）
  var ZH_PREFIX = '/zh';   // 旧中文前缀，只用于识别与归一旧链接

  /* 有中英双路径的页面（由 tools/build-lang.ps1 生成 /en 镜像）。
     没列进来的（admin.html / 404 / offline 等静态文件）只在根路径存在：
     切语言时回退到该语言的首页，而不是跳出一个 404。 */
  var ROUTES = [
    '/',
    '/shop/',
    '/bjd/',
    '/color-card/',
    '/works/',
    '/photos/',
    '/askbox/',
    '/about/',
    '/account/',
    '/policies/',
    '/faq/',
    '/brand/',
    '/how-to-order/',
    '/service/',
    '/tracking/',
    '/privacy-policy/',
    '/terms-of-service/',
    '/return-policy/',
    '/shipping-policy/',
    '/bjdselfie/',
    '/foodie/',
    '/foodie/map/',
    '/foodie/recommend/', // 她 20261212 §三：小柚推荐独立页（主页重构后从地图页分出）
    '/foodie/restaurant/',
    '/what-to-eat/',
    '/collection/', // 她 20261124：收藏展示主页面（中英双路径）
    '/circle/', // 她 20261226：原创圈（我的门槛 / 我的色卡 / 我的OC / 我的稿件）
    '/circle/oc/', // 她 20261226：原创圈 · 我的OC
    '/receipt/' // 她 20261226 17:06：小票收据
  ];

  var path = location.pathname || '/';

  /* 旧 /zh/... 链接万一直接落到某个真页面上（跳转页没命中）：原地归一成中文默认路径，
     不动 query/hash、不 reload、不产生第二条历史记录。 */
  if (path === ZH_PREFIX || path.indexOf(ZH_PREFIX + '/') === 0) {
    var legacy = path.slice(ZH_PREFIX.length) || '/';
    try { history.replaceState(null, '', legacy + (location.search || '') + (location.hash || '')); } catch (e) {}
    path = legacy;
  }

  var isEn = path === EN_PREFIX || path.indexOf(EN_PREFIX + '/') === 0;
  var LANG = isEn ? 'en' : 'zh';

  // 1) 路径 → localStorage（旧逻辑从 localStorage 读语言，这里把 URL 结论喂给它）
  try { localStorage.setItem('yuki-lang', LANG); } catch (e) {}
  // 2) <html lang>
  try { document.documentElement.lang = LANG === 'en' ? 'en' : 'zh-CN'; } catch (e) {}

  function pageOf(p) { // '/shop/index.html' → '/shop/'
    p = p.replace(/\/index\.html?$/i, '/');
    if (p.charAt(0) !== '/') p = '/' + p;
    if (p.charAt(p.length - 1) !== '/') p += '/';
    return p;
  }
  function hasRoute(p) { return ROUTES.indexOf(p) !== -1; }
  function enOf(p) { return p === '/' ? '/en/' : EN_PREFIX + p; }

  /* 内部页面链接 → 当前语言对应的路径。
     外部链接、协议相对链接、资源（css/js/img）、admin.html、已经是 /en 的不动；
     旧 /zh/xxx 一律换成中文默认路径 /xxx（英文页则是 /en/xxx）。 */
  function link(url) {
    if (!url || typeof url !== 'string') return url;
    if (url.charAt(0) !== '/' || url.charAt(1) === '/') return url; // 站外 / 协议相对
    if (url === ZH_PREFIX || url.indexOf(ZH_PREFIX + '/') === 0 || url.indexOf(ZH_PREFIX + '?') === 0) {
      var lz = url.slice(ZH_PREFIX.length);
      url = (!lz || lz.charAt(0) === '?' || lz.charAt(0) === '#') ? ('/' + lz) : lz; // /zh → /；/zh/shop/ → /shop/
    }
    var q = url.indexOf('?'), h = url.indexOf('#');
    var cut = (q === -1 ? url.length : q);
    if (h !== -1 && h < cut) cut = h;
    var p = url.slice(0, cut), rest = url.slice(cut);
    var page = pageOf(p);
    if (!hasRoute(page)) return url;      // admin.html / css / js / 图片等：保持原样
    if (LANG !== 'en') return url;        // 中文默认根路径：原样
    if (url === EN_PREFIX || url.indexOf(EN_PREFIX + '/') === 0) return url;
    return enOf(page) + rest;
  }

  /* 当前页 → 另一种语言的目标 URL（保留 query + hash）；目标语言没有这页就回退该语言首页 */
  function switchUrl(want) {
    var base = isEn ? (path === EN_PREFIX ? '/' : path.slice(EN_PREFIX.length)) : path;
    var page = pageOf(base || '/');
    var target;
    if (want === 'en') target = hasRoute(page) ? enOf(page) : '/en/';
    else target = hasRoute(page) ? page : '/';
    return target + (location.search || '') + (location.hash || '');
  }

  function go(url) { location.href = link(url); }

  window.YK = {
    lang: LANG,
    isZh: LANG === 'zh',
    isEn: isEn,
    enPrefix: EN_PREFIX,
    routes: ROUTES.slice(),
    link: link,
    go: go,
    switchUrl: switchUrl,
    home: isEn ? '/en/' : '/'
  };
  // 全局快捷函数：各页内联脚本与公共 JS 直接用 ykLink('/shop/') 就能跟随语言路径
  window.ykLink = link;

  /* 语言按钮：捕获阶段接管，压掉各页面原有的「存 localStorage 再 reload」逻辑。
     点当前语言 = 什么都不做；点另一种语言 = 跳到同一页面的另一种语言路径。
     她 20261103：切换语言后落地页默认再自动刷新一遍——确保照片墙、小铺等
     异步拉库的动态内容全部按新语言重新渲染，不残留旧语言的文案。 */
  document.addEventListener('click', function (e) {
    var t = e.target;
    var btn = t && t.closest ? t.closest('.lang-btn') : null;
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    var want = btn.getAttribute('data-lang') === 'zh' ? 'zh' : 'en';
    if (want === LANG) return;                // 已经是这个语言：不刷新、不丢状态
    try { sessionStorage.setItem('yuki-lang-switched', '1'); } catch (err) {}
    location.href = switchUrl(want);
  }, true);

  /* 兜底（20261129）：英文页里若有漏改的站内静态链接（异步插入的卡片、后台配置的链接等），
     点击时先补 /en 前缀再交给浏览器默认跳转，保证不把英文用户送回中文页。 */
  document.addEventListener('click', function (e) {
    if (LANG !== 'en') return;
    var t = e.target;
    var a = t && t.closest ? t.closest('a[href]') : null;
    if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
    var raw = a.getAttribute('href');
    if (!raw || raw.charAt(0) !== '/' || raw.charAt(1) === '/') return;
    var fixed = link(raw);
    if (fixed !== raw) a.setAttribute('href', fixed);
  }, true);

  /* 落地后补一次刷新：标记只生效一次，刷完即清，不会循环 */
  try {
    if (sessionStorage.getItem('yuki-lang-switched') === '1') {
      sessionStorage.removeItem('yuki-lang-switched');
      setTimeout(function () { location.reload(); }, 60);
    }
  } catch (err) {}
})();
