// Garde le jeu sur le téléphone pour qu'il marche sans internet.
// À chaque nouvelle version publiée : augmenter le numéro.
const CACHE = "brickzor-demo-1";
const BASE = ["./", "style.css", "son.js", "jeu.js", "manifest.webmanifest",
  "img/icone-180.png", "img/icone-192.png", "img/icone-512.png", "img/icone-masque-512.png"];
const MUSIQUES = ["menu", "niveau1", "niveau2", "niveau3"].map(n => `musique/${n}.m4a`);

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(async c => {
    await c.addAll(BASE);
    await Promise.allSettled(MUSIQUES.map(m => c.add(m)));   // une musique ratée n'empêche pas d'installer
    await self.skipWaiting();
  }));
});
self.addEventListener("activate", e => {
  // Ne touche qu'à nos propres anciennes versions : le domaine est partagé avec d'autres sites.
  e.waitUntil(caches.keys()
    .then(l => Promise.all(l.filter(k => k.startsWith("brickzor-demo-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const garde = await c.match(e.request, { ignoreSearch: true });
    if (garde) return garde;
    const r = await fetch(e.request);
    if (r.status === 200) c.put(e.request, r.clone());
    return r;
  }));
});
