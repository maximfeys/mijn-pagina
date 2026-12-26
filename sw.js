// Bewaart de suikerapp zelf op de iPhone, zodat ze meteen opent, ook zonder internet.
// wolk.py vult de versie en de vingerafdrukken in bij het publiceren. Je cijfers (data.json) en alles van de loopapp (loop/) gaan hier gewoon voorbij.
const VERSIE="7e2b326af201",HASH={"index.html": "12c8020e965966171b8978c2be07f887ccb54147f48a058016719a4d3c2aef62", "app.js": "38ca1b5ad42fc436650db791468ab02591eec852b5cfa13162b22d1cf8f9118b", "extra.js": "2551d7a96f2c14febcd4f4c887c46ef50702acd324c8fe17053c39de65429b65", "pdf.js": "24d7e7aaddac1d693a35ad9450a6bd152a9e532bd43dc64995aacee7ce9baf50", "manifest.json": "88f4b3c257a820c025611ccae172fce3433347cfc4d7ef3fb5c80b264c4392a6", "icon.png": "fbd7a1104bc924cccddb98bd381f6bc00b34e1399f1dcf4ef07cfc7dc77b40db"},NAAM="suiker-"+VERSIE;
const adres=function(n){return new URL(n,self.registration.scope).href};
async function haal(n){const r=await fetch(adres(n)+"?v="+VERSIE,{cache:"reload"});if(!r.ok)throw new Error(n);const b=await r.arrayBuffer(),
 h=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",b)),function(x){return x.toString(16).padStart(2,"0")}).join("");
 if(h!==HASH[n])throw new Error("oude kopie van "+n);return new Response(b,{headers:{"Content-Type":r.headers.get("Content-Type")||""}})}
// Alles of niets: lukt een bestand niet, dan blijft de vorige versie werken.
self.addEventListener("install",function(e){e.waitUntil((async function(){const n=Object.keys(HASH),l=await Promise.all(n.map(haal)),c=await caches.open(NAAM);await Promise.all(n.map(function(x,i){return c.put(adres(x),l[i])}))})())});
self.addEventListener("activate",function(e){e.waitUntil((async function(){for(const k of await caches.keys())if(k.indexOf("suiker-")===0&&k!==NAAM)await caches.delete(k);await self.clients.claim()})())});
self.addEventListener("message",function(e){if(e.data==="wissel")self.skipWaiting()});
self.addEventListener("fetch",function(e){const u=new URL(e.request.url),s=self.registration.scope;if(e.request.method!=="GET"||(u.origin+u.pathname).indexOf(s)!==0)return;
 const n=(u.origin+u.pathname).slice(s.length)||"index.html";if(!Object.prototype.hasOwnProperty.call(HASH,n))return;
 e.respondWith(caches.open(NAAM).then(function(c){return c.match(adres(n))}).then(function(r){return r||fetch(e.request)}))});
