const version='maoqiu-shell-134-portrait',files=["css/calm.css","js/calm.js","js/household.js","js/listed.js","js/market.js","js/details.js","js/studio.js","css/studio.css","assets/studio.png","assets/hero-landscape.webp","assets/portal-world.webp","css/obsidian.css","js/optics.js","css/album.css","js/album.js","js/album-art.js","css/jungle.css","js/portal.js","css/portal.css",
  "css/styles.css",
  "js/seed.js",
  "js/store.js",
  "js/nutrition.js",
  "js/charts.js",
  "js/ui.js",
  "js/ai.js",
  "js/views-core.js",
  "js/views-food.js",
  "js/views-extra.js",
  "vendor/catcursor/animals.js",
  "js/room-icons.js",
  "js/room-env.js",
  "js/garden.js",
  "js/pet-link.js",
  "js/yard.js",
  "js/field-pet.js",
  "js/field-walk.js",
  "js/meadow.js",
  "js/avatar-room.js",
  "css/life.css",
  "js/life.js",
  "js/family.js",
  "js/app.js",
  "index.html",

  "assets/crystal-cat.png",
  "assets/crystal-dog.png",
  "assets/room/room_bg_2k.png",
  "assets/room/room_bg.png",
  "vendor/three/build/three.min.js",
  "vendor/anime-meadow/field.js",
  "vendor/anime-meadow/maps.js",
  "assets/paw192.png",
  "garden.webmanifest",
  "健康概览.html"
]
const allowed=new Set(files.map(f=>new URL(f,self.location).pathname))
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(cache=>cache.addAll(files))))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('maoqiu-shell-')&&key!==version)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url)
 if(e.request.method!=='GET'||url.origin!==self.location.origin)return
 if(url.pathname===new URL('./',self.location).pathname)url.pathname+='index.html'
 if(!allowed.has(url.pathname))return
 e.respondWith((async()=>{
 const cache=await caches.open(version)
 try{
 const response=await fetch(e.request)
 if(response.ok)await cache.put(url.pathname,response.clone())
 return response
 }catch{return await cache.match(url.pathname)||Response.error()}
 })())
})

