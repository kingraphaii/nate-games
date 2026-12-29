/**
 * sw.js — Service worker for Little Games (PWA).
 *
 * Strategy:
 *   - Precache the full static shell on install so the app works offline and is
 *     installable. Every game/theme module is statically imported at boot, so the
 *     list below is the entire app — no lazy chunks to miss.
 *   - Serve with stale-while-revalidate: respond from cache instantly, then refresh
 *     the cache from the network in the background. Fast loads, eventual updates,
 *     full offline. Navigations fall back to the cached shell when offline.
 *
 * Paths are relative to this script's location, so the same worker works locally
 * and under the `/nate-games/` GitHub Pages base path. Bump CACHE to ship updates.
 */
const CACHE = 'little-games-v13';

const ASSETS = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/style.css',
  'css/racing.css',
  'css/picnic.css',
  'css/picnic-toys.css',
  'assets/icon-192.png',
  'assets/icon-512.png',
  'assets/maskable-512.png',
  'assets/apple-touch-icon.png',
  'assets/sounds/manifest.json',
  // Menu art and fonts
  'assets/book.svg',
  'assets/sparks.svg',
  'assets/meadow.webp',
  'assets/meadow-small.webp',
  'assets/portraits.webp',
  'assets/fonts/fredoka.woff2',
  'assets/fonts/lilita-one.woff2',
  'assets/games/animals.webp',
  'assets/games/balloons.webp',
  'assets/games/bubbles.webp',
  'assets/games/fruit.webp',
  'assets/games/letters.webp',
  'assets/games/match.webp',
  'assets/games/music.webp',
  'assets/games/numbers.webp',
  'assets/games/peekaboo.webp',
  'assets/games/trace.webp',
  'assets/games/memory.webp',
  'assets/games/racing.webp',
  'assets/games/picnic.webp',
  'assets/picnic/valley.webp',
  'assets/picnic/beach.webp',
  'assets/picnic/snow.webp',
  'assets/picnic/candy.webp',
  'assets/picnic/stars.webp',
  'assets/picnic/0.webp',
  'assets/picnic/1.webp',
  'assets/picnic/2.webp',
  'assets/picnic/3.webp',
  'assets/picnic/4.webp',
  'assets/picnic/5.webp',
  'assets/picnic/6.webp',
  'assets/picnic/7.webp',
  'assets/picnic/8.webp',
  // Cars, scenery and rewards
  'assets/racing/shark-front.webp',
  'assets/racing/shark.webp',
  'assets/racing/bee-front.webp',
  'assets/racing/bee.webp',
  'assets/racing/dragon-front.webp',
  'assets/racing/dragon.webp',
  'assets/racing/buggy-front.webp',
  'assets/racing/buggy.webp',
  'assets/racing/candy.webp',
  'assets/racing/dino-front.webp',
  'assets/racing/dino.webp',
  'assets/racing/jungle.webp',
  'assets/racing/rocket-front.webp',
  'assets/racing/rocket.webp',
  'assets/racing/space.webp',
  'assets/racing/apple.webp',
  'assets/racing/bay.webp',
  'assets/racing/blue-front.webp',
  'assets/racing/blue.webp',
  'assets/racing/cup.webp',
  'assets/racing/flag.webp',
  'assets/racing/flowers.webp',
  'assets/racing/gold-front.webp',
  'assets/racing/gold.webp',
  'assets/racing/hills.webp',
  'assets/racing/palm.webp',
  'assets/racing/parasol.webp',
  'assets/racing/pine.webp',
  'assets/racing/red-front.webp',
  'assets/racing/red.webp',
  'assets/racing/snow.webp',
  'assets/racing/snowman.webp',
  'assets/racing/star.webp',
  // Core shell
  'src/core/app.js',
  'src/core/audio.js',
  'src/core/background.js',
  'src/core/confetti.js',
  'src/core/edge-scroll.js',
  'src/core/activatable.js',
  'src/core/game-api.js',
  'src/core/juice.js',
  'src/core/round.js',
  'src/core/stickers.js',
  'src/core/store.js',
  // Themes
  'src/themes/index.js',
  'src/themes/bat-racers.js',
  'src/themes/blue-pup.js',
  'src/themes/night-heroes.js',
  'src/themes/rainbow.js',
  'src/themes/web-hero.js',
  'src/themes/ocean.js',
  'src/themes/space.js',
  'src/themes/dino.js',
  'src/themes/farm.js',
  // Games
  'src/games/animals/portraits.js',
  'src/games/memory/game.js',
  'src/vendor/three/three.core.min.js',
  'src/vendor/three/three.module.min.js',
  'src/games/racing/cups.js',
  'src/games/racing/models.js',
  'src/games/racing/scene.js',
  'src/games/racing/objects.js',
  'src/games/racing/road.js',
  'src/games/racing/scenery.js',
  'src/games/racing/showroom.js',
  'src/games/racing/sky.js',
  'src/games/racing/toys.js',
  'src/games/racing/game.js',
  'src/games/racing/race.js',
  'src/games/racing/track.js',
  'src/games/index.js',
  'src/games/animals/game.js',
  'src/games/balloons/game.js',
  'src/games/bubbles/game.js',
  'src/games/fruit/game.js',
  'src/games/letters/game.js',
  'src/games/match/game.js',
  'src/games/music/game.js',
  'src/games/numbers/game.js',
  'src/games/peekaboo/game.js',
  'src/games/picnic/game.js',
  'src/games/picnic/dinos.js',
  'src/games/picnic/picnic.js',
  'src/games/picnic/art.js',
  'src/games/picnic/book.js',
  'src/games/picnic/toys.js',
  'src/games/stickers/game.js',
  'src/games/trace/game.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  if (new URL(req.url).origin !== self.location.origin) return; // ignore cross-origin
  event.respondWith(staleWhileRevalidate(req));
});

async function staleWhileRevalidate(req) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(req);
  const network = fetch(req)
    .then((res) => {
      if (res && res.ok && res.type === 'basic') cache.put(req, res.clone());
      return res;
    })
    .catch(() => null);
  // Cache first for speed/offline; fall back to network, then to the app shell.
  return cached || (await network) || (await cache.match('index.html'));
}
