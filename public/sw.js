// The Chris Daily 的 service worker：讓網站可以安裝成 App、看過的文章可以離線讀。
//
// 快取原則：
// - 頁面（HTML）一律先上網拿最新版，網路不通或太慢才用快取，所以新文章、週報不會被舊快取卡住。
// - /_astro/ 底下的 CSS、JS 檔名帶雜湊，內容不會變，先用快取。
// - JSON、RSS 這類會變的資料先上網。
// - 圖片等其他站內檔案先用快取顯示，同時在背景更新。
// - Google 字型可快取；其他外部請求（GoatCounter 統計、聊天 AI、Tailwind CDN）完全不經手。
const VERSION = 'v1';
const BASE = '/life/';
const PRECACHE = `chris-daily-precache-${VERSION}`;
const PAGES = `chris-daily-pages-${VERSION}`;
const ASSETS = `chris-daily-assets-${VERSION}`;
const FONTS = `chris-daily-fonts-${VERSION}`;
const KEEP = [PRECACHE, PAGES, ASSETS, FONTS];
const OFFLINE_URL = `${BASE}offline/`;
const NETWORK_TIMEOUT = 5000;

const PRECACHE_URLS = [
  BASE,
  OFFLINE_URL,
  `${BASE}favicon.svg`,
  `${BASE}manifest.webmanifest`,
  `${BASE}icons/icon-192.png`,
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(PRECACHE);
    await cache.addAll(PRECACHE_URLS);
    // 把首頁和離線頁用到的 CSS／JS 一起存起來，離線時版面才不會跑掉
    const assets = new Set();
    for (const page of [BASE, OFFLINE_URL]) {
      const res = await cache.match(page);
      const html = res ? await res.text() : '';
      for (const m of html.matchAll(/(?:href|src)="(\/life\/_astro\/[^"]+)"/g)) assets.add(m[1]);
    }
    if (assets.size) await (await caches.open(ASSETS)).addAll([...assets]);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('chris-daily-') && !KEEP.includes(key)) await caches.delete(key);
    }
    if (self.registration.navigationPreload) await self.registration.navigationPreload.enable();
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const url = new URL(req.url);

  if (url.origin === self.location.origin) {
    if (!url.pathname.startsWith(BASE) || url.pathname === `${BASE}sw.js`) return;
    if (req.mode === 'navigate') return event.respondWith(page(event));
    if (url.pathname.startsWith(`${BASE}_astro/`)) return event.respondWith(cacheFirst(req, ASSETS));
    if (/\.(json|xml|webmanifest)$/.test(url.pathname)) return event.respondWith(networkFirst(req, ASSETS));
    return event.respondWith(staleWhileRevalidate(event, req, ASSETS));
  }

  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    return event.respondWith(staleWhileRevalidate(event, req, FONTS));
  }
  // 其他外部請求不處理，交給瀏覽器照常連線
});

// 頁面：先上網（最多等 5 秒），拿到就順手存一份；不通就用存過的版本，再不行給離線頁
async function page(event) {
  const req = event.request;
  const fromNetwork = (async () => {
    const res = (await event.preloadResponse) || (await fetch(req));
    // 例如 /life/read 被轉到 /life/read/：讓瀏覽器自己轉址（Safari 不接受 service worker 回傳轉址過的頁面）
    if (res.redirected) return Response.redirect(res.url, 302);
    if (res.ok) await put(PAGES, req, res.clone());
    return res;
  })();
  event.waitUntil(fromNetwork.catch(() => {}));
  try {
    return await timeout(fromNetwork, NETWORK_TIMEOUT);
  } catch {
    // 先找最近存的那份，沒有才用安裝時預存的
    const cached = (await (await caches.open(PAGES)).match(req, { ignoreSearch: true })) || (await caches.match(req, { ignoreSearch: true }));
    if (cached) return cached;
    try { return await fromNetwork; } catch {}
    return (await caches.match(OFFLINE_URL)) || new Response('目前離線', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
}

async function cacheFirst(req, name) {
  const cached = await caches.match(req);
  if (cached) return cached;
  const res = await fetch(req);
  if (res.ok) await put(name, req, res.clone());
  return res;
}

async function networkFirst(req, name) {
  try {
    const res = await fetch(req);
    if (res.ok) await put(name, req, res.clone());
    return res;
  } catch (err) {
    const cached = await caches.match(req);
    if (cached) return cached;
    throw err;
  }
}

async function staleWhileRevalidate(event, req, name) {
  const cached = await caches.match(req);
  const update = fetch(req).then(async (res) => {
    if (res.ok || res.type === 'opaque') await put(name, req, res.clone());
    return res;
  });
  if (cached) {
    event.waitUntil(update.catch(() => {}));
    return cached;
  }
  return update;
}

// 存進快取，超過上限就把最舊的刪掉，避免越積越多
const LIMITS = { [PAGES]: 200, [ASSETS]: 300, [FONTS]: 150 };
async function put(name, req, res) {
  const cache = await caches.open(name);
  await cache.put(req, res);
  const limit = LIMITS[name];
  if (!limit) return;
  const keys = await cache.keys();
  for (const old of keys.slice(0, Math.max(0, keys.length - limit))) await cache.delete(old);
}

function timeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), ms);
    promise.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
  });
}
