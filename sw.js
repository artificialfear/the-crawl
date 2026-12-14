// The app page opens from the stored copy straight away and refreshes that copy in the background (v3.27.0); the
// in-app update pop-up says when a newer version has arrived, and its Refresh button loads ./?v=<build>, which goes
// to the network first. With nothing stored yet (first visit) it's the network, of course. Saves sync through
// Firestore's own offline cache.
// Other files (scripts, icons, manifest) are network first with a 4 s fallback to the stored copy.
// version.json is never stored (it's polled with ?t= and would pile up). Pages are stored under their bare path,
// so ?open=, ?go= and share links don't each keep their own 1.5 MB copy.
// Sounds and voice clips (sfx/, vo/) are served from the cache once stored, so they play instantly and offline;
// each one is re-checked in the background once per service-worker lifetime, so a replaced sound still arrives.
const CACHE="crawl-shell-v2",MEDIA="crawl-media-v1";
self.addEventListener("install",e=>self.skipWaiting());
// Drop old caches (crawl-shell-v1 had a copy per query string) and keep the sounds.
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&k!==MEDIA).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
const store=(key,res)=>{if(res&&res.status===200){const c=res.clone();caches.open(CACHE).then(k=>k.put(key,c)).catch(()=>{});}return res;};
const timeout=(p,ms)=>new Promise((ok,no)=>{const t=setTimeout(()=>no(new Error("slow")),ms);p.then(v=>{clearTimeout(t);ok(v);},e=>{clearTimeout(t);no(e);});});
const fresh=new Set();
// Audio elements ask for byte ranges; answer from the stored whole file so iPhone and Android both accept it.
function ranged(req,res){
  const h=req.headers.get("range");if(!h||!res||res.status!==200)return res;
  return res.arrayBuffer().then(buf=>{
    const m=/bytes=(\d*)-(\d*)/.exec(h),n=buf.byteLength;
    let s=m&&m[1]?+m[1]:0,e=m&&m[2]?+m[2]:n-1;if(m&&!m[1]&&m[2]){s=Math.max(0,n-+m[2]);e=n-1;}
    e=Math.min(e,n-1);
    return new Response(buf.slice(s,e+1),{status:206,statusText:"Partial Content",headers:{"Content-Type":res.headers.get("Content-Type")||"audio/mpeg",
      "Content-Range":`bytes ${s}-${e}/${n}`,"Content-Length":String(e-s+1),"Accept-Ranges":"bytes"}});
  });
}
function media(req,url){
  return caches.open(MEDIA).then(c=>c.match(url).then(hit=>{
    const net=()=>fetch(url).then(r=>{if(r.status===200)c.put(url,r.clone()).catch(()=>{});return r;});
    if(hit){if(!fresh.has(url)){fresh.add(url);net().catch(()=>{});}return ranged(req,hit);}
    fresh.add(url);return net().then(r=>ranged(req,r));
  })).catch(()=>fetch(req));
}
self.addEventListener("fetch",e=>{
  const r=e.request;if(r.method!=="GET")return;
  const u=new URL(r.url);if(u.origin!==location.origin)return;
  if(/\/(sfx|vo)\/[^/]+\.mp3$/.test(u.pathname)){e.respondWith(media(r,u.origin+u.pathname));return;}
  if(/\/version\.json$/.test(u.pathname))return; // straight to the network, never stored
  if(r.mode==="navigate"){
    const key=new URL("./",self.registration.scope).href; // one stored copy of the app page
    const net=fetch(r).then(res=>store(key,res));
    if(u.searchParams.has("v")){e.respondWith(net.catch(()=>caches.match(key).then(m=>m||Response.error())));return;} // Refresh: newest first
    e.respondWith(caches.match(key).then(m=>{if(m){e.waitUntil(net.catch(()=>{}));return m;}return net.catch(()=>caches.match("index.html"));}));
    return;
  }
  const net=fetch(r).then(res=>store(u.origin+u.pathname,res));
  e.respondWith(timeout(net,4000).catch(()=>caches.match(u.origin+u.pathname).then(m=>m||net)));
});
// The app sends the sound list once per version: store any that aren't cached yet, a few at a time.
self.addEventListener("message",e=>{
  const d=e.data;if(!d||!Array.isArray(d.precache))return;
  const base=self.registration.scope;
  e.waitUntil(caches.open(MEDIA).then(async c=>{
    const list=d.precache.map(p=>new URL(p,base).href);
    for(let i=0;i<list.length;i+=4)await Promise.all(list.slice(i,i+4).map(u=>c.match(u).then(m=>m||fetch(u).then(r=>{if(r.status===200)return c.put(u,r);}).catch(()=>{}))));
  }));
});
// A push from tools/push/send.mjs (evening reminder or party ping), shown even with The Crawl closed.
self.addEventListener("push",e=>{
  let d={};try{d=e.data?e.data.json():{};}catch(x){d={body:e.data&&e.data.text()};}
  e.waitUntil(self.registration.showNotification(d.title||"The Crawl",{body:d.body||"",icon:"icon-192.png",badge:"icon-192.png",tag:d.tag||"crawl",renotify:true,data:{open:d.open||"quests"}}));
});
// Tapping a notification brings The Crawl forward on the right screen (or opens it if it was closed).
self.addEventListener("notificationclick",e=>{
  e.notification.close();const open=(e.notification.data&&e.notification.data.open)||"party";
  e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(list=>{
    for(const c of list){if("focus" in c){c.postMessage({open});return c.focus();}}
    return self.clients.openWindow("./?open="+open);
  }));
});
