/* 安徽单招信息查询 —— Service Worker
 * 目的：国内访问 github.io 单资源 1-4 秒，二次访问靠本地缓存秒开，弱网/断网仍可用。
 * 策略：
 *   - 页面导航（HTML）：网络优先，3 秒拿不到就用缓存（避免永远看到旧数据）
 *   - 同源静态资源（js/css/图片/字体）：缓存优先（HTML 里的 ?v= 版本号负责失效）
 *   - 跨域（院校官网外链等）：不拦截，直接走网络
 */
'use strict';

const CACHE = 'adz-20261212a';
const NAV_TIMEOUT = 3000;
const MAX_ENTRIES = 240;

self.addEventListener('install', (e) => {
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    // 只清理本项目的旧版本缓存（同源下可能有别的项目在用 Cache Storage）
    await Promise.all(keys.filter(k => k.startsWith('adz-') && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

function isAsset(url) {
  return /\.(?:js|css|png|jpe?g|gif|svg|webp|ico|woff2?|ttf|json)(?:\?|$)/i.test(url.pathname + url.search);
}

async function trim(cache) {
  const keys = await cache.keys();
  if (keys.length <= MAX_ENTRIES) return;
  for (let i = 0; i < keys.length - MAX_ENTRIES; i++) await cache.delete(keys[i]);
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;            // 跨域不拦
  if (!isAsset(url) && req.mode !== 'navigate') return;        // 其余同源请求不拦

  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const net = fetch(req);
        const timeout = new Promise((_, rej) => setTimeout(() => rej(new Error('slow')), NAV_TIMEOUT));
        const res = await Promise.race([net, timeout]);
        if (res && res.ok) {
          cache.put(req, res.clone()).catch(() => {});
          return res;
        }
        throw new Error('bad status');
      } catch (err) {
        const hit = await cache.match(req, { ignoreSearch: true });
        if (hit) return hit;
        const home = await cache.match('/anhui-danzhao/index.html');
        if (home) return home;
        throw err;
      }
    })());
    return;
  }

  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req);
    if (hit) {
      // 后台静默更新，下次访问即最新
      fetch(req).then(res => {
        if (res && res.ok) cache.put(req, res.clone()).then(() => trim(cache)).catch(() => {});
      }).catch(() => {});
      return hit;
    }
    const res = await fetch(req);
    if (res && res.ok) {
      cache.put(req, res.clone()).then(() => trim(cache)).catch(() => {});
    }
    return res;
  })());
});
