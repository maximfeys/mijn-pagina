// Bewaart de suikerapp zelf op de iPhone, zodat ze meteen opent, ook zonder internet.
// wolk.py vult de versie en de vingerafdrukken in bij het publiceren. Je cijfers (data.json) en alles van de loopapp (loop/) gaan hier gewoon voorbij.
const VERSIE="1205065948d0",HASH={"index.html": "851fc588a01bf0e95adb9fe1dbfb5417989cdfce081ce62edce8a9120761c6bd", "app.js": "54ec63736c971ce39e44abbbd5e76da7c42606f09e3d2df1ed926f3eea4c44de", "extra.js": "5257e4753b081eba10cd8168890ca200cedeaae64a8493687799e7a201884586", "beeld.js": "6321206658f9b14d4f5babe9d57680d2d27c228aaa8b0c87413da949054b6ac9", "pdf.js": "24d7e7aaddac1d693a35ad9450a6bd152a9e532bd43dc64995aacee7ce9baf50", "loop/zones.js": "f495356ef432d7aae3aa7e5ebdf02eb5213e7f7b9fd4b227233cd5364eaa6202", "loop/plan.js": "48e76c94ba4ac206137c98bccd4ba42f3d6b4ebcbde6be0ed22cc0529bed7ca5", "archivo.woff2": "1a7df6a098d6428e76920dede64e06d096b66a3dd4b64c78b3baf6d8d5744bb5", "manifest.json": "88f4b3c257a820c025611ccae172fce3433347cfc4d7ef3fb5c80b264c4392a6", "icon.png": "fbd7a1104bc924cccddb98bd381f6bc00b34e1399f1dcf4ef07cfc7dc77b40db"},NAAM="suiker-"+VERSIE;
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
