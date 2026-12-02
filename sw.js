/* Service worker: maakt de app offline bruikbaar. Verhoog VERSIE bij elke wijziging aan de app-bestanden. */
const VERSIE = "app-v1";
const SHELL = [
  "./", "./index.html", "./css/app.css?v=1", "./js/beeld.js?v=1", "./js/app.js?v=1", "./manifest.webmanifest",
  "./fonts/FiraSans-Regular.woff2", "./fonts/FiraSans-Medium.woff2", "./fonts/FiraSans-SemiBold.woff2",
  "./fonts/FiraSans-Bold.woff2", "./fonts/FiraSans-Italic.woff2", "./icons/icon.svg", "./icons/icon-192.png",
];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSIE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSIE && k !== "examens").map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  if (url.pathname.includes("/exams/")) {
    // examens: eerst netwerk (nieuwe reeksen direct zichtbaar), anders uit cache
    e.respondWith(fetch(e.request).then((r) => {
      const kopie = r.clone();
      caches.open("examens").then((c) => c.put(e.request, kopie));
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true })));
    return;
  }
  e.respondWith(caches.match(e.request).then((hit) => {
    const net = fetch(e.request).then((r) => {
      if (r.ok) { const kopie = r.clone(); caches.open(VERSIE).then((c) => c.put(e.request, kopie)); }
      return r;
    }).catch(() => hit);
    return hit || net;
  }));
});
