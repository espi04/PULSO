/* Increment CACHE on each published release so all assets update together. */
const PREFIX = 'pulso-' + self.registration.scope + '-';
const CACHE = PREFIX + 'v5.1.0';
const ASSETS = ['./','./index.html','./styles.css','./manifest.webmanifest','./icons/icon.svg','./icons/icon-192.png','./icons/icon-512.png','./icons/apple-touch-icon.png','./src/app.js','./src/progress.js','./src/parents.js','./src/editor-grid.js','./src/patterns.js','./src/backing.js','./src/wake-lock.js','./src/focus.js','./src/presets.js','./src/sticking.js','./src/midi.js','./src/timeline.js','./src/audio.js','./src/kit.js','./src/storage.js','./exercises/01-primer-pulso.mid','./exercises/02-rock.mid','./exercises/03-octavos.mid','./songs/we-will-rock-you.mid','./songs/we-will-rock-you.mp3','./songs/billie-jean.mid','./songs/billie-jean.mp3','./songs/believer.mid','./songs/believer.mp3','./songs/golden.mid','./songs/golden.mp3'];
const ownURLs = new Set(ASSETS.map(path=>new URL(path,self.registration.scope).href));
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET'||!ownURLs.has(event.request.url))return;
  event.respondWith(caches.open(CACHE).then(async cache=>(await cache.match(event.request))||fetch(event.request)));
});
