const C='quran-shell-v46';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['./','index.html','styles.css','script.js','salat.js','compus.js','find.js','uthmani.otf','manifest.json','icon-192.png','icon-512.png']).then(()=>Promise.all(['css/all.min.css','webfonts/fa-solid-900.woff2','webfonts/fa-regular-400.woff2'].map(p=>c.add('https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/'+p).catch(()=>{}))))));self.skipWaiting()});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||!(u.origin===location.origin||u.host.startsWith('fonts.')||u.host==='cdnjs.cloudflare.com'||u.host==='static-cdn.tarteel.ai'))return;
  e.respondWith(caches.open(C).then(async c=>{
    const hit=await c.match(e.request);
    const net=fetch(e.request,u.origin===location.origin?{cache:'no-cache'}:undefined).then(r=>{if(r.ok||r.type==='opaque')c.put(e.request,r.clone());return r});
    // নেট ধীর বা আটকে গেলে ৩ সেকেন্ড পরে সেভ করা কপি দেখাবে
    if(u.origin===location.origin){if(!hit)return net;return Promise.race([net.then(r=>r.ok?r:hit,()=>hit),new Promise(res=>setTimeout(res,3000,hit))])}
    if(hit){net.catch(()=>{});return hit}
    return net;
  }));
});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n==='voice-lib'||n==='transformers-cache'||n.startsWith('quran-shell')&&n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
