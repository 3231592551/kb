/* 人生系统 · 知识殿堂 PWA Service Worker
   策略：stale-while-revalidate（先读缓存，后台更新）
   - 首次访问：全部走网络并写入缓存
   - 后续访问：立刻从缓存返回，同时后台拉新版本更新缓存
   - 断网时：从缓存返回，页面仍完整可用
*/
const CACHE='kb-v13-v1';
const ASSETS=['./','./index.html','./manifest.json','./icon.svg'];

self.addEventListener('install',e=>{
  e.waitUntil(
    caches.open(CACHE).then(c=>Promise.all(ASSETS.map(a=>c.add(a).catch(e=>console.warn('[SW] 缓存失败',a,e)))))
      .then(()=>self.skipWaiting())
  );
});

self.addEventListener('activate',e=>{
  e.waitUntil(
    caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k))))
      .then(()=>self.clients.claim())
  );
});

self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.origin!==location.origin)return;

  e.respondWith(
    caches.match(req).then(cached=>{
      const fetchP=caches.open(CACHE).then(c=>{
        return fetch(req).then(resp=>{
          if(resp&&resp.status===200&&!resp.bodyUsed){c.put(req,resp.clone()).catch(()=>{})}
          return resp;
        }).catch(()=>cached);
      });
      return cached||fetchP;
    })
  );
});
