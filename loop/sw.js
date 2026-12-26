// Bewaart de loopapp zelf op de iPhone, zodat ze meteen opent, ook zonder internet. Zelfde aanpak als sw.js van de suikerapp.
// wolk.py vult de versie en de vingerafdrukken in bij het publiceren. Je cijfers (data.json) gaan hier gewoon voorbij.
const VERSIE="28a27bde2b0c",HASH={"index.html": "48475e4010fd25a6f91c62a9008f6af244f4b713aee3dff11a67d599f2e9a0ad", "app.js": "460abf071987305428f27115b975136b8a7dc8faef2d0e15ecafb93a443f155d", "plan.js": "2e97d371949bf936e57b543de7dbcca07d31e13031c86ed9d02890b19cf2a2c1", "wk.js": "0feb23bb8e78410f538bb773cd5e8fb69fbbaaca9aebc119dcb975f9306b1370", "manifest.json": "8071c43444f4683afaccb6a1b4edcc72b8605f7ae454c638f26ab6c2cae134de", "icon.png": "4c08a1b281747d7a9cb9aad201cb00fd166d7c138816a6dba450f22d6752bea7"},NAAM="loop-"+VERSIE;
const adres=function(n){return new URL(n,self.registration.scope).href};
async function haal(n){const r=await fetch(adres(n)+"?v="+VERSIE,{cache:"reload"});if(!r.ok)throw new Error(n);const b=await r.arrayBuffer(),
 h=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",b)),function(x){return x.toString(16).padStart(2,"0")}).join("");
 if(h!==HASH[n])throw new Error("oude kopie van "+n);return new Response(b,{headers:{"Content-Type":r.headers.get("Content-Type")||""}})}
// Alles of niets: lukt een bestand niet, dan blijft de vorige versie werken. Daarna neemt ze over; de app herlaadt pas als niets openstaat.
self.addEventListener("install",function(e){e.waitUntil((async function(){const n=Object.keys(HASH),l=await Promise.all(n.map(haal)),c=await caches.open(NAAM);await Promise.all(n.map(function(x,i){return c.put(adres(x),l[i])}));await self.skipWaiting()})())});
self.addEventListener("activate",function(e){e.waitUntil((async function(){for(const k of await caches.keys())if(k.indexOf("loop-")===0&&k!==NAAM)await caches.delete(k);await self.clients.claim()})())});
self.addEventListener("fetch",function(e){const u=new URL(e.request.url),s=self.registration.scope;if(e.request.method!=="GET"||(u.origin+u.pathname).indexOf(s)!==0)return;
 const n=(u.origin+u.pathname).slice(s.length)||"index.html";if(!Object.prototype.hasOwnProperty.call(HASH,n))return;
 e.respondWith(caches.open(NAAM).then(function(c){return c.match(adres(n))}).then(function(r){return r||fetch(e.request)}))});
