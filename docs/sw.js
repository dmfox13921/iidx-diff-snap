const CACHE='iidx-diff-snap-web-1.8-20270102';
const STABLE=['charts.json','digit-shapes.tsv','manifest.webmanifest','icon-192.png','icon-512.png','tesseract.min.js','worker.min.js','eng.traineddata.gz','jpn.traineddata.gz'];
const UNIQUE=['index.html','web-v18.html','style-v18.css','app-v18.js','matcher-v18.js','vision-v18.js'];
// Same WebAssembly feature probes as Tesseract's shipped worker: choose exactly its compatible core.
const validate=a=>{try{return WebAssembly.validate(new Uint8Array(a))}catch{return false}};
const core=()=>validate([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,15,1,13,0,65,1,253,15,65,2,253,15,253,128,2,11])?'tesseract-core-relaxedsimd-lstm.wasm.js':validate([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,10,1,8,0,65,0,253,15,253,98,11])?'tesseract-core-simd-lstm.wasm.js':'tesseract-core-lstm.wasm.js';
const url=a=>new URL(a,self.registration.scope).href;
const isCurrent=html=>Number(html.match(/app-v(\d+)\.js/)?.[1]||0)>=18;
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(CACHE);
 // Reuse only immutable, byte-identical assets from v1.7 or v0.5; fresh clients download them once.
 const knownCaches=await caches.keys(),prior=['iidx-diff-snap-web-1.7-20270102','iidx-diff-snap-web-0.5-20270102'].find(k=>knownCaches.includes(k));
 const old=prior?await caches.open(prior):null;
 const missing=[];
 for(const a of [...STABLE,core()]){const r=old&&await old.match(url(a));if(r)await c.put(url(a),r);else missing.push(a)}
 await c.addAll(missing.map(a=>new Request(url(a),{cache:'default'})));
 await c.addAll(UNIQUE.map(a=>new Request(url(a),{cache:'reload'})));
 const page=await c.match(url('index.html'));if(!page||!isCurrent(await page.clone().text()))throw Error('HTML deployment incomplete');
 await c.put(url('./'),page.clone());await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('iidx-diff-snap-web-')&&k!==CACHE)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;let u=new URL(e.request.url);if(!u.href.startsWith(self.registration.scope))return;e.respondWith((async()=>{let c=await caches.open(CACHE);if(e.request.mode==='navigate'){try{let r=await fetch(e.request,{cache:'no-cache'});if(r.ok&&isCurrent(await r.clone().text()))return r}catch{}const page=await c.match(url('index.html'));if(page)return page}let v=await c.match(e.request);if(v)return v;return fetch(e.request)})())});
