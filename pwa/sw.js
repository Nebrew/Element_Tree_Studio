// Bump revision for every change to the shell or its dependencies.
const prefix='ets-pwa-', cacheName=prefix+'mobile-1.12.1p-1';
const paths=['./index.html','./mobile.css','./mobile.js','./lesson.js','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png','../Element_Tree_Studio_v1_94_1.html'];
const urls=paths.map(p=>new URL(p,self.location.href).href);
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(cacheName);
 await cache.addAll(urls.map(url=>new Request(url,{cache:'reload'})));
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key);
 await clients.claim();
})()));
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET')return;
 const url=new URL(event.request.url);
 url.search='';
 const key=url.href===self.registration.scope?urls[0]:url.href;
 if(!urls.includes(key))return;
 event.respondWith(caches.open(cacheName).then(async c=>(await c.match(key))||fetch(event.request)));
});
