/* 安徽单招信息查询 —— Service Worker
 * 目的：国内访问 github.io 单资源 1-4 秒，二次访问靠本地缓存秒开，弱网/断网仍可用。
 * 策略：
 *   - 页面导航（HTML）：网络优先，3 秒拿不到就用缓存（避免永远看到旧数据）
 *   - 同源静态资源（js/css/图片/字体）：缓存优先（HTML 里的 ?v= 版本号负责失效）
 *   - 跨域（院校官网外链等）：不拦截，直接走网络
 */
'use strict';

const CACHE = 'adz-20261225f';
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
        const res = await Promise.race([net, timeout]).catch(async () => {
          const cached = await cache.match(req, { ignoreSearch: true });
          return cached || net;
        });
        if (res && res.ok) {
          cache.put(req, res.clone()).catch(() => {});
          return res;
        }
        return res;
      } catch (err) {
        const hit = await cache.match(req, { ignoreSearch: true });
        if (hit) return hit;
        return new Response('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>页面暂时无法加载</title><main style="padding:2rem;font:16px/1.7 sans-serif"><h2>页面暂时无法加载</h2><p>网络连接较慢或已断开，本页尚未缓存。请检查网络后重试。</p><a href="">重新加载</a>　<a href="./index.html">返回首页</a></main></html>', {status:503, headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'}});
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
