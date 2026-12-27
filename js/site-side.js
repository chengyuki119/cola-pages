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
    // 她 20261226 19:09：小铺这一项用日文名「柚の小铺」（去掉「小」），中英一致
    { zh: '柚の小铺',   en: '柚の小铺',   url: '/shop/',       cur: /^\/shop(\/|\.html)?$/ },
    { zh: '照片展示', en: 'Photo Gallery',   url: '/photos/',     cur: /^\/photos\// },
    { zh: '原创圈',   en: 'Original Circle',              url: '/circle/',     cur: /^\/(circle|color-card)\// },
    { zh: 'BJD',      en: 'BJD',             url: '/bjd/',        cur: /^\/bjd\// },
    { zh: '稿件展示', en: 'Commissions',     url: '/works/',      cur: /^\/works\// },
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

  document.body.appendChild(aside);
  document.body.classList.add('has-site-side');
})();
