// Keeps the page working with no signal. Bump VERSION whenever any file changes.
const VERSION = 'wj-2';
const PICS = 'sq lu hi bp dip ohp ra pu row kb fp c gb ls scap'.split(' ').flatMap((k) => [`${k}-s`, `${k}-f`])
  .concat('pp-s wgs door-s couch-s quad-s hip-s ham-s lat-s tri-s circ-s circ-hip cat cow hs-b tr-a tr-b'.split(' '))
  .concat('lp cp gb cr db hh pd su sp bd gs sr ht ip sit hip'.split(' ').flatMap((k) => [`w-${k}-s`, `w-${k}-f`]))
  .concat('w-bike w-march w-shoulder w-cat w-cow w-ankle w-sc w-pl'.split(' '))
  .map((k) => `img/${k}.webp`);
const FILES = ['./', 'style.css', 'plan.js', 'app.js', 'manifest.webmanifest', 'icons/192.png', 'icons/512.png', 'img/hs-a.svg', ...PICS];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION)
    .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith('wj-') && k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return; // never touches GitHub calls
  e.respondWith(caches.open(VERSION).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
