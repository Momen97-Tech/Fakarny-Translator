const CACHE = "fakarny-v2";
const BASE = "/Fakarny-Translator/";
const FILES = [BASE, BASE + "index.html", BASE + "about.html", BASE + "privacy-policy.html",
               BASE + "icon.png", BASE + "icon-192.png", BASE + "icon-512.png", BASE + "click.mp3"];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => Promise.all(FILES.map((f) => c.add(f).catch(() => {}))))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  // لا نتدخل في طلبات الترجمة والنطق والإعلانات (مواقع خارجية)
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  // طلبات الصوت/الفيديو على أجزاء (Range) لا يمكن تخزينها، نتركها للمتصفح
  if (e.request.headers.has("range")) return;
  // شبكة أولاً ثم الكاش، حتى تصل التحديثات للمستخدم
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        // نخزن الاستجابات الكاملة الناجحة فقط (وليس 206)
        if (res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match(BASE + "index.html")))
  );
});
