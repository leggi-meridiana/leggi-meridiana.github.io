/* Guscio salvato alla prima apertura; dati sempre dalla rete se risponde in fretta, altrimenti l'ultima copia. */
const V='8c9758da1db7',GUSCIO='guscio-'+V,DATI='dati-chiuso',FILE=["./", "index.html", "app.js", "caratteri/instrument-sans.woff2", "caratteri/newsreader.woff2", "chat.js", "colloquio.js", "icone/180.png", "icone/192.png", "icone/512-piena.png", "icone/512.png", "manifest.webmanifest", "sito.js", "stile.css"];
self.addEventListener('install',e=>e.waitUntil(caches.open(GUSCIO).then(c=>c.addAll(FILE.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('guscio-')&&x!==GUSCIO||x.startsWith('dati-')&&x!==DATI).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
async function dati(r){const c=await caches.open(DATI),k=new URL(r.url).pathname,vecchio=await c.match(k);
  const rete=fetch(r).then(async x=>{if(x.ok)await c.put(k,x.clone());return x});
  if(!vecchio)return rete;
  return Promise.race([rete.then(x=>x.ok?x:vecchio).catch(()=>vecchio),new Promise(ok=>setTimeout(()=>ok(vecchio),3500))])}
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return;
  if(u.pathname.includes('/dati/'))return e.respondWith(dati(r));
  if(r.mode==='navigate')return e.respondWith(caches.match('index.html',{cacheName:GUSCIO}).then(x=>x||fetch(r)));
  e.respondWith(caches.match(r,{cacheName:GUSCIO,ignoreSearch:true}).then(x=>x||fetch(r)))});
