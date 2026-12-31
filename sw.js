/* Momas POS offline cache.
   Page: network first (so updates arrive on refresh), but if the network has not answered in 2.5 s open the saved copy; the new one is saved for next time.
   Fonts and the QR library: saved copy first, they never change under the same address. */
const C="momas-v1";
const STATIC=["fonts.googleapis.com","fonts.gstatic.com","cdnjs.cloudflare.com"];
self.addEventListener("install",()=>self.skipWaiting());
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
const keep=async(r,res)=>{if(res&&(res.ok||res.type==="opaque")){try{const c=await caches.open(C);await c.put(r,res)}catch(e){}}};
self.addEventListener("fetch",e=>{
  const r=e.request;if(r.method!=="GET")return;
  const u=new URL(r.url);
  if(STATIC.includes(u.hostname)){
    e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{e.waitUntil(keep(r,res.clone()));return res})));return}
  if(u.origin!==location.origin)return;
  const saved=()=>caches.match(r,{ignoreSearch:true}).then(m=>m||(r.mode==="navigate"?caches.match("./"):undefined));
  const net=fetch(r,{cache:"no-cache"}).then(res=>{e.waitUntil(keep(r,res.clone()));return res});
  e.waitUntil(net.catch(()=>{}));
  const slow=new Promise(ok=>setTimeout(()=>saved().then(m=>m&&ok(m)),2500));
  e.respondWith(Promise.race([net.catch(()=>saved().then(m=>m||Response.error())),slow]));
});
