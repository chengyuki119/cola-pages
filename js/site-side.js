/* ═══════════ 全站左侧固定栏（她 20261226 17:32 / 17:50 / 17:56）═══════════
   她：「左边的这个目录不管去哪个页面都要在，不要乱改位置，不要往上往下」
        「为什么左上角这个头像的东西不见了」——
   所以每个页面（含主页）左侧这一列都是同一套：上面是头像卡，下面是目录，位置由 site-side.css 的
   --side-avtop / --side-top 算死（跟主页那个位置一致），翻页不动。主页自己带那张头像卡，这里只补目录。 */
(function () {
  var LANG = (window.YK && window.YK.lang) || 'zh';
  function t(zh, en) { return LANG === 'en' ? en : zh; }

  var path = location.pathname;
  if (path.indexOf('/en/') === 0) path = path.slice(3);
  else if (path === '/en') path = '/';
  else if (path.indexOf('/zh/') === 0) path = path.slice(3);
  else if (path === '/zh') path = '/';
  var isHome = (path === '/' || path === '/index.html');

  if (path.indexOf('/admin') === 0) return;                  /* 后台不挂 */
  if (document.querySelector('.site-side')) return;

  var ITEMS = [
    // 她 20261226 22:46：原创圈拆成四个并列入口（原创圈=门槛 / 色卡 / OC / 稿件），一共 10 项
    { zh: '柚の小铺',   en: '柚の小铺',        url: '/shop/',       cur: /^\/shop(\/|\.html)?$/ },
    { zh: '照片展示', en: 'Photo Gallery',   url: '/photos/',     cur: /^\/photos\// },
    { zh: '原创圈',   en: 'Original Circle', url: '/circle/',     cur: /^\/circle(\/|\.html)?$/ },
    { zh: '色卡',     en: 'Color Cards',     url: '/color-card/', cur: /^\/color-card\// },
    { zh: 'OC',       en: 'OC',              url: '/circle/oc/',  cur: /^\/circle\/oc\// },
    { zh: '稿件',     en: 'Commissions',     url: '/works/',      cur: /^\/works\// },
    { zh: 'BJD',      en: 'BJD',             url: '/bjd/',        cur: /^\/bjd\// },
    { zh: '美食地图', en: 'Foodie Map',      url: '/foodie/map/', cur: /^\/foodie\// },
    { zh: '小票收据', en: 'Receipt',         url: '/receipt/',    cur: /^\/receipt\// },
    { zh: '我的账号', en: 'My Account',      url: '/account/',    cur: /^\/account\// }
  ];
  var link = (typeof window.ykLink === 'function') ? window.ykLink : function (u) { return u; };
  function lang(u) { return (typeof window.ykLink === 'function') ? link(u) : u; }

  var aside = document.createElement('aside');
  aside.className = 'site-side';
  aside.setAttribute('aria-label', t('站点目录', 'Site Menu'));

  /* 头像卡：主页自带那一张，别的页面在这里补上，位置/大小都跟主页那张对齐 */
  if (!isHome) {
    var av = document.createElement('a');
    av.className = 'side-avatar';
    av.href = '/admin.html#profile';   /* 她 20261226 21:20：点头像卡去后台 Profile 编辑 */
    av.setAttribute('aria-label', t('编辑资料', 'Edit profile'));
    av.title = t('编辑资料', 'Edit profile');
    var sig1zh = 'ᜊ ·̩͙ Hello~ 欢迎来到小柚世界の指南 ·̩͙ ᜊ';
    var sig1en = 'ᜊ ·̩͙ Hello~ Welcome to Yuki’s Little World ·̩͙ ᜊ';
    var sig2zh = '°⑅+「全世界最好の小桓宝宝」+⑅°';
    var sig2en = '°⑅+「The Best Baby HuanHuan in the Whole World」+⑅°';
    av.innerHTML =
      '<span class="side-avatar-img"><img src="/avatar.jpg" alt=""></span>' +
      '<b class="side-avatar-name" data-zh="Yuki/柚子" data-en="Yuki/柚子">Yuki/柚子</b>' +
      '<p><span data-zh="' + sig1zh + '" data-en="' + sig1en + '">' + t(sig1zh, sig1en) + '</span><br>' +
      '<span data-zh="' + sig2zh + '" data-en="' + sig2en + '">' + t(sig2zh, sig2en) + '</span></p>';
    aside.appendChild(av);
  }

  var dir = document.createElement('nav');
  dir.className = 'side-dir';
  ITEMS.forEach(function (it) {
    var a = document.createElement('a');
    a.href = link(it.url);
    a.setAttribute('data-zh', it.zh);
    a.setAttribute('data-en', it.en);
    a.textContent = t(it.zh, it.en);
    if (!isHome && it.cur.test(path)) { a.className = 'cur'; a.setAttribute('aria-current', 'page'); }
    dir.appendChild(a);
  });
  aside.appendChild(dir);

  /* 她 20261227：窄屏（≤1099px）左栏不再是 position:absolute 的固定栏，而是页面里的一段（site-side.css 里改成 static），
     所以挂载位置跟着断点走：窄屏插在顶栏/菜单后面（所有子页通用，列表↔详情切换也不会跟着被藏掉），
     宽屏照旧挂 body 末尾。 */
  var narrowMQ = window.matchMedia ? window.matchMedia('(max-width: 1099px)') : null;
  function placeAside() {
    if (isHome) { if (aside.parentNode !== document.body) document.body.appendChild(aside); return; }
    if (narrowMQ && narrowMQ.matches) {
      /* 登录门禁页（bjdselfie 等）：site-common 的提示卡是 body 最前面那个 min-height:62vh 的 div，
         左栏要排在提示卡前面，手机端才是「顶栏 → 头像+目录 → 提示卡」而不是提示卡压在头像上面 */
      var gate = document.querySelector('body > div[style*="62vh"]');
      if (gate && gate.parentNode === document.body) {
        if (aside.nextElementSibling !== gate) document.body.insertBefore(aside, gate);
        return;
      }
      var anchor = document.querySelector('nav#menu') || document.getElementById('menu') || document.querySelector('.menu-mask');
      if (anchor && anchor.parentNode) {
        if (aside.previousElementSibling !== anchor) anchor.parentNode.insertBefore(aside, anchor.nextSibling);
        return;
      }
    }
    if (aside.parentNode !== document.body) document.body.appendChild(aside);
  }
  placeAside();
  if (narrowMQ && narrowMQ.addEventListener) narrowMQ.addEventListener('change', placeAside);
  else if (narrowMQ && narrowMQ.addListener) narrowMQ.addListener(placeAside);
  document.body.classList.add('has-site-side');

  /* 她 20261226 22:42：主页那个鼠标拖尾小星星 / 点击飘心同步到全站（桌面端才撒，尊重「减少动态效果」） */
  (function () {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (window.innerWidth < 901) return;
    if (document.getElementById('rt-trail')) return;
    var cv = document.createElement('canvas'); cv.id = 'rt-trail'; cv.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cv);
    var ctx = cv.getContext('2d'), dpr = Math.min(window.devicePixelRatio || 1, 2), P = [], raf = 0;
    function size() { cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    size(); addEventListener('resize', size);
    var GLYPH = ['♥', '☆', '✿', '·', '♡'], COL = ['#F48FB1', '#F6C5D7', '#F9B7CF', '#E9A7C4'];
    function spawn(x, y, burst) {
      var k = burst ? 5 : 1;
      for (var i = 0; i < k; i++) {
        if (P.length > 70) break;
        P.push({
          x: x + (Math.random() - .5) * 12, y: y + (Math.random() - .5) * 12,
          vx: (Math.random() - .5) * (burst ? 1.5 : .5), vy: burst ? -(0.6 + Math.random() * 1.1) : 0.12 + Math.random() * .35,
          r: 6 + Math.random() * 7, life: 0, ttl: burst ? 40 + Math.random() * 22 : 26 + Math.random() * 16,
          ch: GLYPH[Math.floor(Math.random() * GLYPH.length)], c: COL[Math.floor(Math.random() * COL.length)],
          spin: (Math.random() - .5) * .05, rot: (Math.random() - .5) * .6
        });
      }
      if (!raf) raf = requestAnimationFrame(tick);
    }
    var lx = -999, ly = -999;
    addEventListener('mousemove', function (e) {
      var dx = e.clientX - lx, dy = e.clientY - ly;
      if (dx * dx + dy * dy < 196) return;
      lx = e.clientX; ly = e.clientY; spawn(e.clientX, e.clientY, false);
    }, { passive: true });
    addEventListener('click', function (e) { spawn(e.clientX, e.clientY, true); }, { passive: true });
    function tick() {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      for (var i = P.length - 1; i >= 0; i--) {
        var pp = P[i];
        pp.life++; pp.x += pp.vx; pp.y += pp.vy; pp.vy += pp.life > pp.ttl * .5 ? 0.04 : 0; pp.rot += pp.spin;
        if (pp.life >= pp.ttl) { P.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - pp.life / pp.ttl);
        ctx.translate(pp.x, pp.y); ctx.rotate(pp.rot);
        ctx.fillStyle = pp.c; ctx.font = (pp.r * 1.6).toFixed(0) + 'px "Millo Body", "PingFang SC", serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(pp.ch, 0, 0);
        ctx.restore();
      }
      if (P.length) { raf = requestAnimationFrame(tick); } else { raf = 0; ctx.clearRect(0, 0, innerWidth, innerHeight); }
    }
  })();
})();
