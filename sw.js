// Yuki 站点 Service Worker：只在断网时兜底导航请求到 offline.html，不做其它缓存
// 她 20261226 20:35：「不能弄成直接进入网站就能看到吗」——GitHub Pages 给 HTML 的响应头是 cache-control: max-age=600，
// 不绕的话发完新版最多 10 分钟内进站仍是旧 HTML（旧 HTML 里没有新功能）；所以导航请求一律 cache: 'no-store' 走网络
var OFFLINE_URL = '/offline.html';
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open('yuki-offline-v2').then(function (c) { return c.add(OFFLINE_URL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(self.clients.claim());
});
self.addEventListener('fetch', function (e) {
  if (e.request.mode !== 'navigate') return; // 只管页面导航，不碰图片/接口
  e.respondWith(
    fetch(e.request, { cache: 'no-store' }).catch(function () {
      return fetch(e.request).catch(function () { // 断网兜底：先试普通缓存，再退到 offline.html
        return caches.match(OFFLINE_URL);
      });
    })
  );
});
