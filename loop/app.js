"use strict";
(function(){
var P=Plan,$=function(i){return document.getElementById(i)},m=$("m"),k=P.komma,D=null,tijd=0,pak=null,sleutel=null,token=null,rij=[],invoer=[],invoerBezig=false,K={},plan=[],runs=[],tab="Plan",sub=null,klok=null;
var MAP="https://api.github.com/repos/"+location.hostname.split(".")[0]+"/mijn-rekenwerk";
// ---- opslag op dit toestel ----
function db(mode,f){return new Promise(function(ok,nee){var o=indexedDB.open("loopapp",1);o.onupgradeneeded=function(){o.result.createObjectStore("s")};o.onerror=function(){nee(o.error)};
 o.onsuccess=function(){var t=o.result.transaction("s",mode),r=f(t.objectStore("s"));t.oncomplete=function(){ok(r.result);o.result.close()};t.onerror=function(){nee(t.error)}}})}
function bewaar(n,v){return db("readwrite",function(s){return s.put(v,n)}).catch(function(){})}
function lees(n){return db("readonly",function(s){return s.get(n)}).catch(function(){return null})}
function bytes(s){return Uint8Array.from(atob(s),function(c){return c.charCodeAt(0)})}
function b64(s){return btoa(Array.from(new TextEncoder().encode(s),function(b){return String.fromCharCode(b)}).join(""))}
function kop(){return{Authorization:"Bearer "+token,Accept:"application/vnd.github+json"}}
function zeg(t){$("melding").textContent=t||"";$("melding").hidden=!t}
function zegKort(t){zeg(t);setTimeout(function(){if($("melding").textContent===t)zeg("")},5000)}
// ---- kleine bouwstenen ----
function e(t,c,x){var n=document.createElement(t);if(c)n.className=c;for(var i=2;i<arguments.length;i++){var y=arguments[i];if(y!==null&&y!==undefined&&y!==false)n.append(y)}return n}
function knop(c,x,f){var b=e("button",c,x);b.type="button";b.addEventListener("click",f);return b}
function h2(t){return e("h2","",t)}
function rijtje(d,n,s,r,c,f){var a=[e("span","",n,s?e("small","",s):null),r?e("i",c||"",r):e("span")];if(d!==null)a.unshift(e("span","",d));var o=f?knop("dag","",f):e("div","dag");if(d===null)o.classList.add("zonder");a.forEach(function(x){o.append(x)});return o}
function prij(n,s,v,u,c){return e("div","prij",e("span","",n,s?e("small","",s):null),e("b",c||"",v,u?e("small",""," "+u):null))}
function kies(l,aan,f){var d=e("div","kies");l.forEach(function(x,i){var b=knop(i===aan?"aan":"",x,function(){f(i)});b.setAttribute("aria-pressed",i===aan);d.append(b)});return d}
function svg(b,h,s){var d=e("div");d.innerHTML='<svg viewBox="0 0 '+b+' '+h+'" aria-hidden="true">'+s+'</svg>';return d.firstChild}
function tx(x,y,s,c,a){return'<text x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" class="'+(c||"")+'" text-anchor="'+(a||"start")+'">'+s+'</text>'}
function twee(n){return String(n).padStart(2,"0")}
// begin invoer
// Zelfde blok in Website/site/app.js en Website/site/loop/app.js, zodat beide apps invoer op dezelfde manier verbeteren. Zie verbeter.py.
function ivGetal(n){return String(Math.round(n*100)/100).replace(".",",")}
function ivTijd(t){var d=new Date(t*1000),z=function(n){return String(n).padStart(2,"0")},o=-d.getTimezoneOffset(),a=Math.abs(o);return d.getFullYear()+"-"+z(d.getMonth()+1)+"-"+z(d.getDate())+"T"+z(d.getHours())+":"+z(d.getMinutes())+":"+z(d.getSeconds())+(o<0?"-":"+")+z(Math.floor(a/60))+":"+z(a%60)}
var ivSoort={kh:"Koolhydraten (g)",snel:"Snelle insuline (E)",lang:"Trage insuline (E)"};
// Laatste verbetering per oorspronkelijke invoer: van de server [soort, oude tijd, oude waarde, tijd, waarde, op] en van dit toestel.
function ivZet(server,rij){var Z={};
 function doe(x,hier){var i=x[0]+"|"+x[1]+"|"+x[2];if(!Z[i]||Z[i].op<=x[5])Z[i]={k:x[0],o:[x[1],x[2]],t:x[3],v:x[4],op:x[5],hier:hier}}
 (server||[]).forEach(function(x){doe(x,false)});
 rij.forEach(function(r){r.regels.split("\n").forEach(function(l){var d=l.split(";"),q={};if(d[1]!=="Zet")return;d[2].split("|").forEach(function(x){var i=x.indexOf("=");q[x.slice(0,i)]=x.slice(i+1)});
  var k=["kh","snel","lang"].filter(function(x){return q[x]!==undefined})[0],n=function(x){return Number(x.replace(",","."))},s=function(x){return Math.floor(Date.parse(x)/1000)};if(k)doe([k,s(d[0]),n(q[k]),s(q.t),n(q.v),s(q.op)],true)})});return Z}
// l: [[tijd, waarde]] van een soort. Geeft [tijd, waarde, oorspronkelijke tijd, oorspronkelijke waarde], zonder wat gewist is.
function ivToepas(k,l,server,Z){var terug={},had={},uit=[];
 (server||[]).forEach(function(x){if(x[0]===k&&x[4]>0)terug[x[3]+"|"+x[4]]=[x[1],x[2]]});
 l.forEach(function(x){var o=terug[Math.floor(x[0])+"|"+x[1]]||[Math.floor(x[0]),x[1]],i=k+"|"+o[0]+"|"+o[1],z=Z[i];if(had[i])return;had[i]=1;var n=z?[z.t,z.v]:[x[0],x[1]];if(n[1]>0)uit.push([n[0],n[1],o[0],o[1]])});
 // net op dit toestel verzet naar een tijdstip waar de server ze nog niet had
 Object.keys(Z).forEach(function(i){var z=Z[i];if(z.k===k&&z.hier&&z.v>0&&!had[i])uit.push([z.t,z.v,z.o[0],z.o[1]])});
 return uit.sort(function(a,b){return a[0]-b[0]})}
// oud: {kh, snel, lang} met rijen van ivToepas, of null. nieuw: waarden per soort. t: nieuw tijdstip, of null als het gelijk blijft.
function ivRegels(oud,nieuw,t){var r=[],op=ivTijd(Date.now()/1000),basis=null;["kh","snel","lang"].forEach(function(k){if(oud&&oud[k]&&basis===null)basis=oud[k][0]});
 ["kh","snel","lang"].forEach(function(k){var o=oud&&oud[k],v=nieuw[k]||0,n=t===null?(o?o[0]:basis):t;
  if(!o){if(v)r.push(ivTijd(n)+";"+ivSoort[k]+";"+ivGetal(v))}
  else if(v!==o[1]||v&&Math.floor(n)!==Math.floor(o[0]))r.push(ivTijd(o[2])+";Zet;"+k+"="+ivGetal(o[3])+"|t="+ivTijd(v?n:o[0])+"|v="+ivGetal(v)+"|op="+op)});return r}
// einde invoer
function lok(t){return new Date(t*1000)}
function iso(d){return d.getFullYear()+"-"+twee(d.getMonth()+1)+"-"+twee(d.getDate())}
function uur(t){var d=lok(t);return twee(d.getHours())+":"+twee(d.getMinutes())}
function duur(s){var q=Math.round(s/60);return q<60?q+" min":Math.floor(q/60)+"u"+twee(q%60)}
function vandaag(){return iso(new Date())}
var MND=["januari","februari","maart","april","mei","juni","juli","augustus","september","oktober","november","december"],VOL=["Maandag","Dinsdag","Woensdag","Donderdag","Vrijdag","Zaterdag","Zondag"];
function voluit(d){return VOL[P.weekdag(d)]+" "+(+d.slice(8))+" "+MND[+d.slice(5,7)-1]}
function rustig(){var t=D.conditie.deel.tempo;return t?t.nu:385}
// ---- keuzes bewaren: meteen op dit toestel, enkele tellen later naar je privemap ----
var wacht=null,bezig=false;
function zet(l){var op=Date.now();l.forEach(function(x,i){rij.push({k:x.k,w:x.w,op:op+i,klaar:false})});bewaar("rij",rij);reken();teken();clearTimeout(wacht);wacht=setTimeout(stuur,3000)}
async function stuur(){clearTimeout(wacht);var l=rij.filter(function(x){return!x.klaar});if(bezig||!token||!l.length)return;bezig=true;
 try{var nu=new Date(),n=nu.toISOString().replace(/\D/g,"").slice(0,14)+"-"+Array.from(crypto.getRandomValues(new Uint8Array(4)),function(b){return twee(b.toString(16))}).join("");
  var a=await fetch(MAP+"/contents/invoer/loop/"+n+".json",{method:"PUT",headers:kop(),keepalive:true,body:JSON.stringify({message:"loop [skip ci]",branch:"main",content:b64(JSON.stringify(l.map(function(x){return{k:x.k,w:x.w,op:x.op}})))})});
  if(a.ok){l.forEach(function(x){x.klaar=true});bewaar("rij",rij)}else if(a.status===401||a.status===403||a.status===404)codeFout=true;
 }catch(x){}bezig=false;toestand();if(rij.some(function(x){return!x.klaar}))wacht=setTimeout(stuur,20000)}
// Eten en insuline gaan als gewone invoer naar dezelfde map als die van je suikerapp. Zo telt alles een keer en staat het in beide apps.
function stuurInvoer(l){var d=new Date();invoer.push({naam:ivTijd(d/1000).replace(/\D/g,"").slice(0,14)+"-"+Array.from(crypto.getRandomValues(new Uint8Array(4)),function(b){return twee(b.toString(16))}).join("")+".txt",regels:l.join("\n")+"\n",op:Date.now(),klaar:false});bewaar("invoer",invoer);invoerWeg()}
async function invoerWeg(){if(invoerBezig||!token)return;invoerBezig=true;
 try{for(var x of invoer.filter(function(q){return!q.klaar})){var a=await fetch(MAP+"/contents/invoer/"+x.naam,{method:"PUT",headers:kop(),keepalive:true,body:JSON.stringify({message:"invoer",branch:"main",content:b64(x.regels)})});
  // 422: het bestand staat er al, dus een eerdere poging is toch gelukt
  if(a.ok||a.status===422){x.klaar=true;x.op=Date.now()}else{if(a.status===401||a.status===403||a.status===404)codeFout=true;throw 0}}}catch(q){}
 invoerBezig=false;bewaar("invoer",invoer);toestand();if(invoer.some(function(q){return!q.klaar}))setTimeout(invoerWeg,20000)}
document.addEventListener("visibilitychange",function(){if(document.hidden){stuur();invoerWeg()}else if(sleutel)haal()});
function reken(){K=P.keuzes((D.events||[]).concat(rij));runs=P.voorlopig(K,D.lopen.map(function(r){r.dag=iso(lok(r.start));return r}),rustig());D.act.forEach(function(a){a.dag=iso(lok(a.start))});plan=P.maak(K,runs,D.act)}
// Afstand met een golfje zolang alleen het horloge de loop kent.
function kmT(r){return(r.voorlopig?"± ":"")+k(r.km)}
// ---- Wat ligt er stil? Een gele regel, enkel als er echt iets stilligt. Zelfde grenzen en zinnen als in de suikerapp. ----
var codeFout=false,vraagS=null; // vraagS: de eerste aanvraag die GitHub kreeg voor deze cijfers, {stand, tijd}
function sindsUur(t){var d=new Date(t*1000),h=d.getHours()+":"+twee(d.getMinutes()),n=new Date(),g=new Date();g.setDate(g.getDate()-1);return d.toDateString()===n.toDateString()?h:d.toDateString()===g.toDateString()?"gisteren "+h:d.getDate()+"/"+(d.getMonth()+1)+" "+h}
// begin stil
// x: status van de server, wacht, codefout, stand, vraag (tijd van de aanvraag zonder gevolg, of null), nu. Geeft een regel of "".
function stilRegel(x){var s=x.s,w=x.wacht;
 if(w)return(w===1?"1 invoer wacht":w+" invoeren wachten")+(x.codefout?": je code werkt niet meer. Kopieer een nieuwe in je suikerapp.":" op verbinding.");
 if(x.nu-x.stand>5400&&x.vraag&&x.nu-x.vraag>600)return"GitHub rekent sinds "+sindsUur(x.stand)+" niet meer. Je invoer blijft bewaard.";
 if(s.trainingen&&s.berekend-s.trainingen>21600)return"Je trainingen komen sinds "+sindsUur(s.trainingen)+" niet binnen.";
 return""}
// einde stil
function inWacht(l){return l.filter(function(r){return!r.klaar&&(codeFout||!navigator.onLine||Date.now()-r.op>3e4)}).length}
function toestand(){var v=$("stil"),t=!D||!sleutel?"":stilRegel({s:D.status||{},wacht:inWacht(rij)+inWacht(invoer),codefout:codeFout,stand:tijd,vraag:vraagS&&vraagS.stand===tijd?vraagS.tijd/1000:null,nu:Date.now()/1000});v.textContent=t;v.hidden=!t}
setInterval(toestand,15000);
// ---- gegevens ophalen ----
async function open(p,s){var r=await crypto.subtle.decrypt({name:"AES-GCM",iv:bytes(p.iv)},s,bytes(p.data)),j=JSON.parse(new TextDecoder().decode(r));return JSON.parse(j.html)}
function neem(p,d){pak=p;D=d;tijd=D.gemaakt;
 rij=rij.filter(function(x){return!x.klaar||!(D.events||[]).some(function(y){return y.k===x.k&&y.op>=x.op})});invoer=invoer.filter(function(x){return!x.klaar||tijd<=x.op/1000+20&&Date.now()-x.op<864e5});reken()}
function toon(p,d){neem(p,d);$("slot").hidden=true;document.querySelector("nav").hidden=false;toestand();ververst()}
// Je iPhone bewaart de app zelf (sw.js). Neemt een nieuwe versie het over, dan laadt de app zich opnieuw, zodat app en gegevens bij elkaar passen.
var nieuw=false;
if("serviceWorker"in navigator){var had=!!navigator.serviceWorker.controller,sw=null;navigator.serviceWorker.addEventListener("controllerchange",function(){if(had){nieuw=true;herlaad()}had=true});
 navigator.serviceWorker.register("sw.js",{updateViaCache:"none"}).then(function(r){sw=r}).catch(function(){});
 document.addEventListener("visibilitychange",function(){if(!document.hidden&&sw)sw.update().catch(function(){});if(!document.hidden)herlaad()});setInterval(herlaad,30000)}
function herlaad(){if(!nieuw||sub||klok||vorm)return;try{if(Date.now()-(+sessionStorage.getItem("herladen")||0)<60000)return;sessionStorage.setItem("herladen",Date.now());sessionStorage.setItem("tab",tab)}catch(x){return}location.reload()}
var haalt=null,offline=false;
function haal(){return haalt=haalt||haal1().then(function(){haalt=null},function(){haalt=null})}
async function haal1(){var p=null,d;try{var r=await fetch("data.json?"+Date.now(),{cache:"no-store"});if(!r.ok)throw 0;p=await r.json();offline=false}catch(x){offline=true;p=D?null:await lees("pak")}
 if(!p){if(!D)zeg("Geen verbinding.");return}
 if(!sleutel){pak=p;vraagCode();return}if(pak&&D&&p.iv===pak.iv)return;
 try{d=await open(p,sleutel)}catch(x){if(!offline){sleutel=null;D=null;vraagCode("Deze code past niet meer. Kopieer een nieuwe in je suikerapp.")}return}
 // GitHub geeft soms nog even een oudere kopie: dan blijft staan wat er staat
 if(D&&d.gemaakt<tijd)return;if(!offline)bewaar("pak",p);toon(p,d)}
// Eerst wat al op dit toestel staat, intussen het nieuwe. Past de bewaarde versie niet, dan wacht de app gewoon op de nieuwe.
async function starten(){var h=haal(),p=sleutel&&await lees("pak");if(p&&!D)try{var d=await open(p,sleutel);if(!D&&sleutel)toon(p,d)}catch(x){}await h}
function vraagCode(t){zeg(t);$("slot").hidden=false;document.querySelector("nav").hidden=true;m.textContent="";$("titel").textContent="Hannover"}
$("slot").addEventListener("submit",async function(ev){ev.preventDefault();var c=$("code").value.trim().split(".");
 if(c.length!==2||!/^[0-9a-f]{64}$/.test(c[0])||!/^github_pat_\w{20,}$/.test(c[1])){zeg("Dat is niet de code uit je suikerapp.");return}
 var s=await crypto.subtle.importKey("raw",Uint8Array.from(c[0].match(/../g),function(h){return parseInt(h,16)}),"AES-GCM",false,["decrypt"]),d,p=pak;
 try{if(!p){var r=await fetch("data.json?"+Date.now(),{cache:"no-store"});p=await r.json()}}catch(x){zeg("Geen verbinding.");return}
 try{d=await open(p,s)}catch(x){zeg("Deze code past niet bij je gegevens.");return}
 sleutel=s;neem(p,d);bewaar("pak",p);token=c[1];codeFout=false;$("code").value="";await bewaar("sleutel",s);await bewaar("token",token);zeg("");$("slot").hidden=true;document.querySelector("nav").hidden=false;toestand();teken()});
var bijwerk="";
async function vers(){if(bijwerk)return;bijwerk="Bezig, dit duurt 1 à 2 minuten";ververst();var oud=tijd;await stuur();
 try{var u=MAP+"/contents/invoer/ververs.md",g=await fetch(u+"?ref=main",{headers:kop(),cache:"no-store"}),b={message:"ververs",branch:"main",content:btoa(new Date().toISOString()+"\n")};if(g.ok)b.sha=(await g.json()).sha;else if(g.status!==404)throw 0;
  var a=await fetch(u,{method:"PUT",headers:kop(),body:JSON.stringify(b)});if(!a.ok)throw 0;if(!vraagS||vraagS.stand!==oud){vraagS={stand:oud,tijd:Date.now()};bewaar("vraag",vraagS)}
  for(var i=0;i<30&&tijd===oud;i++){await new Promise(function(o){setTimeout(o,8000)});await haal()}
  bijwerk="";if(tijd===oud)zegKort("Het duurt langer dan anders. Kijk straks nog eens.");
 }catch(x){bijwerk="";zegKort("Ophalen lukte niet. Kijk je verbinding na.")}ververst()}
// ---- navigatie ----
try{var vorigeTab=sessionStorage.getItem("tab");sessionStorage.removeItem("tab");if(["Kalender","Loop","Suiker","Conditie"].indexOf(vorigeTab)>=0)tab=vorigeTab}catch(x){}
function ga(t,s){stop();vorm=null;tab=t;sub=s||null;teken();scrollTo(0,0);herlaad()}
$("terug").addEventListener("click",function(){ga(tab)});
document.querySelector("nav").addEventListener("click",function(x){var b=x.target.closest("button");if(b)ga(b.dataset.t)});
var x0=null,y0=0;document.addEventListener("touchstart",function(x){var t=x.touches[0];x0=x.touches.length===1&&D&&!sub&&t.clientX>24&&t.clientX<innerWidth-24&&!/INPUT/.test(x.target.tagName)?t.clientX:null;y0=t.clientY},{passive:true});
document.addEventListener("touchend",function(x){if(x0===null)return;var t=x.changedTouches[0],dx=t.clientX-x0,dy=t.clientY-y0,l=["Plan","Kalender","Loop","Suiker","Conditie"],i=l.indexOf(tab)+(dx<0?1:-1);x0=null;if(Math.abs(dx)>60&&Math.abs(dy)<Math.abs(dx)*.6&&l[i])ga(l[i])},{passive:true});
function teken(){if(!D||!sleutel)return;m.textContent="";$("terug").hidden=!sub;$("titel").textContent=tab;
 Array.prototype.forEach.call(document.querySelectorAll("nav button"),function(b){b.classList.toggle("aan",b.dataset.t===tab)});
 var f=sub?SUB[sub[0]]:TAB[tab];f.apply(null,sub?sub.slice(1):[])}
// Nieuwe gegevens tekenen niet over een lopende timer of een half ingevuld formulier.
function ververst(){if(!klok&&!vorm)teken()}
function titel(t){$("titel").textContent=t}
// ---- Plan ----
function gedaanTekst(r){return kmT(r)+" km, "+duur(r.sec)+(r.hs?", hartslag "+Math.round(r.hs):"")}
function schatting(t){if(t.fiets==="f")return t.rit.min*60;var z=t.soort==="h"||t.soort==="m"?0:t.km*rustig();if(t.fiets)return z+t.rit.min*60;if(t.soort==="l"&&t.x&&t.x.mp)z-=t.x.mp*Math.max(0,rustig()-mt());return t.soort==="t"||t.soort==="d"?z*.94:z}
function mt(){return P.marathontempo(plan)}
function wat(t){var b=t.fiets==="f"&&t.rit.blok;return t.fiets==="f"?(b&&P.HS.fiets[b[2]]?"blokken op hartslag "+P.HS.fiets[b[2]]:"hartslag "+P.HS.fiets.rustig):t.fiets?"zone 2":t.soort==="t"?"hartslag "+P.HS.tempo:t.soort==="d"?"hartslag "+P.HS.drempel:t.soort==="l"&&t.x&&t.x.mp?(t.x.n>1?t.x.n+" x "+k(t.x.mp/t.x.n):"laatste "+k(t.x.mp))+" km op marathontempo":t.soort==="f"?t.x+" keer 1 minuut vlot":t.soort==="h"?"zondag 13:30":t.soort==="m"?"zondag 10:00":"zone 2"}
function trein(t,metDag){var v=vandaag(),s=t.run?gedaanTekst(t.run):t.klaar?"op de fiets, "+duur(t.klaar.min*60):wat(t)+(schatting(t)?", ongeveer "+duur(schatting(t)):"");
 var o=rijtje(metDag?P.kort(t.run?t.run.dag:t.dag):null,t.naam,s,P.gedaan(t)?"Klaar":t.weg?"Vervalt":t.dag<v?(t.fiets==="f"?"Niet gedaan":"Niet gelopen"):t.dag===v?"Start":"Bekijk",P.gedaan(t)?"goed":t.weg||t.dag<v?"grijs":"",function(){t.run?ga("Loop",["run",t.run.id]):ga(tab==="Kalender"?tab:"Plan",["training",t.id])});if(t.weg)o.classList.add("weg");return o}
function rol(r){var af=P.w(K,"rol:"+r.id),oud=P.tussen(r.dag,vandaag())>1;return rijtje(P.kort(r.dag),"Rollen en rekken",af||oud?"":"8 minuten",af?"Klaar":oud?"Vink af":"Start",af?"goed":"",af?null:function(){if(oud)zet([{k:"rol:"+r.id,w:true}]);else ga("Plan",["rollen",r.id])})}
var TAB={},SUB={};
TAB.Plan=function(){var v=vandaag(),dagen=P.tussen(v,P.RACE),w=P.weken(plan,runs,v),nu=w.filter(function(x){return x.nu})[0],km=runs.filter(function(r){return r.dag>=P.START&&r.dag<P.RACE}).reduce(function(s,r){return s+r.km},0),doel=doelKm(w);
 var c=knop("strook","",function(){ga("Plan",["weg"])});c.append(e("span","",e("span","",e("b","",String(Math.max(0,dagen))),dagen===1?" dag tot Hannover":" dagen tot Hannover"),e("small","",k(km)+" van "+Math.round(doel)+" km")),balk(km/doel));m.append(c);
 var laatste=runs[0];
 if(laatste&&laatste.dag===v)m.append(e("div","vol",(plan.filter(function(t){return t.run===laatste})[0]||{naam:"Loop"}).naam+" gedaan",e("small","",gedaanTekst(laatste))));
 plan.filter(function(t){return t.klaar&&t.dag===v}).forEach(function(t){m.append(e("div","vol",t.naam+" gedaan",e("small","",duur(t.klaar.min*60))))});
 m.append(kaart(v));
 if(laatste&&P.tussen(laatste.dag,v)<=1){var o=[];if(!P.w(K,"rol:"+laatste.id))o.push(rol(laatste));if(!P.w(K,"onderweg:"+laatste.id)&&!hapjes(laatste).some(function(x){return x.m>=0&&x.m<=(laatste.eind-laatste.start)/60}))o.push(rijtje(P.kort(laatste.dag),"Wat nam je onderweg?","","Vul in","",function(){ga("Loop");vorm={id:laatste.id,i:-1};teken()}));if(o.length){m.append(h2("Na je loop"));o.forEach(function(x){m.append(x)})}}
 if(nu)week(nu,v);
 m.append(h2("Verder"),rijtje(null,"Weg naar Hannover",w.filter(function(x){return x.klaar}).length+" van 16 weken klaar","Bekijk","",function(){ga("Plan",["weg"])}),rijtje(null,"Hoe staat je plan ervoor?","elke maandag en donderdag","Bekijk","",function(){ga("Plan",["sturen"])}),knop("kn2",bijwerk||"Haal mijn gegevens op",vers),e("small","",bijgewerkt()))};
function bijgewerkt(){var s=D.status||{};return(s.trainingen?"Trainingen "+sindsUur(s.trainingen)+" · ":"")+"GitHub "+sindsUur(tijd)+(offline?" · geen verbinding":"")}
// Je volgende training, een voorstel, de vragen die nog openstaan en je herstel, samen in een kaart. Welke dat zijn, kiest plan.js.
function kaart(v){var x=P.kaart(K,plan,runs,v),t=x.t,d=e("div","kaart"),stuk=function(){var s=e("div");d.append(s);return s},g=P.w(K,"gevoel:"+v),s=P.w(K,"scheen:"+v),H=P.herstel(D.herstel,K,v);
 if(t){var q=stuk(),b=knop("volg","",function(){ga("Plan",["training",t.id])}),z=schatting(t),l=D.herstel&&D.herstel.laag;
  b.append(e("span","",e("small","",x.over===0?"Vandaag":x.over===1?"Morgen":voluit(t.dag)),e("b","",t.naam),e("small","",wat(t)+(z?", ongeveer "+duur(z):""))),x.over===0?"":e("i","","Bekijk"));q.append(b);
  if(x.over===0){q.append(knop("kn","Naar Apple Watch",function(){horloge(t)}));if(l)q.append(e("p","sub","Laag vannacht: "+l[0]+" om "+uur(l[1])))}}
 var vs=P.voorstel(D,K,plan,v);if(vs)stuk().append(voorstel(vs));
 if(x.vragen.length){var u=stuk();x.vragen.forEach(function(y){u.append(e("h3","",y[2]),kies(y[0]==="gevoel"?P.GEVOEL:["Niets","Beetje","Pijn"],-1,function(i){zet([{k:y[0]+":"+y[1],w:i}])}))})}
 var h=knop("prij","",function(){ga("Plan",["herstel"])});h.append(e("span","","Herstel vandaag",e("small","",H.score===null?"nog te weinig gegevens":H.voorlopig?"voorlopig, zonder je gevoel":P.GEVOEL[g].toLowerCase()+(s===undefined?"":", schenen "+["niets","beetje","pijn"][s]))),e("b",H.score===null?"":kleur(H.score),H.score===null?"—":String(H.score)));stuk().append(h);return d}
function ochtend(s,v,aan,uitleg){var g=s==="gevoel";m.append(h2(g?"Hoe hersteld voel je je?":"Je schenen 's ochtends"));if(uitleg)m.append(e("p","sub",uitleg));m.append(kies(g?P.GEVOEL:["Niets","Beetje","Pijn"],aan,function(i){zet([{k:s+":"+v,w:i}])}))}
function naLoop(r,vraag){var x=P.w(K,"scheenloop:"+r.dag),d=e("div","",h2("Je schenen tijdens het lopen"));if(vraag)d.append(e("p","sub",voluit(r.dag)+", "+kmT(r)+" km"));d.append(kies(["Niets","Beetje","Pijn"],x===undefined?-1:x,function(i){zet([{k:"scheenloop:"+r.dag,w:i}])}));return d}
function kleur(s){return s>=80?"goed":s>=60?"matig":"slecht"}
function balk(d){var b=e("div","balk"),i=e("i");i.style.width=Math.max(0,Math.min(100,100*d)).toFixed(1)+"%";b.append(i);return b}
function doelKm(w){return w.reduce(function(s,x){return s+(x.voorbij?x.km:x.ts.filter(function(t){return!t.weg&&t.soort!=="m"}).reduce(function(a,t){return a+(t.run?t.run.km:t.km)},0))},0)}
var MIJL=[[50,"Je bent vertrokken"],[100,"Driecijferig"],[200,"Halverwege"],[237,"Meer dan in de 16 weken voor Gent"],[350,"Bijna klaar"]];
function week(w,v,zonderKop){if(!zonderKop)m.append(h2(w.nu?"Deze week":"Week van "+P.datum(w.ma)));
 var l=w.ts.map(function(t){return{d:t.run?t.run.dag:t.dag,n:trein(t,true),o:0}});
 w.ts.forEach(function(t){if(t.run)l.push({d:t.run.dag,n:rol(t.run),o:1})});
 P.kine(plan,K,w.ma,v).forEach(function(u){l.push({d:u.dag,o:2,n:rijtje(P.kort(u.dag),"Kiné krachtoefeningen","",u.af?"Klaar":"Vink af",u.af?"goed":"",function(){zet([{k:"kine:"+w.ma+":"+u.n,w:u.af?null:(v<P.plus(w.ma,7)&&v>=w.ma?v:u.dag)}])})})});
 Object.keys(P.AGENDA).forEach(function(d){if(d>=w.ma&&d<P.plus(w.ma,7))l.push({d:d,o:-1,n:rijtje(P.kort(d),P.AGENDA[d],"","")})});
 l.sort(function(a,b){return a.d<b.d?-1:a.d>b.d?1:a.o-b.o}).forEach(function(x){m.append(x.n)})}
function voorstel(x){var d=e("div","wijz"+(/^Iets meer/.test(x.kop)?" up":""),e("b","",x.kop),x.oud?e("s","",x.oud):null,e("p","sub",x.uitleg)),b=e("div","",h2("Voorstel"),d,knop("kn","Neem over",function(){zet([{k:"voorstel:"+x.id,w:"over"}].concat(x.ev))}),knop("kn2",x.houd,function(){zet([{k:"voorstel:"+x.id,w:"hou"}])}));return b}
SUB.herstel=function(){var v=vandaag(),H=P.herstel(D.herstel,K,v);titel("Herstel vandaag");m.append(e("div","score",e("b",H.score===null?"":kleur(H.score),H.score===null?"—":String(H.score)),e("span","","van 100")));
 H.deel.forEach(function(d){m.append(rijtje(null,d[1],(d[2]||"nog niet binnen")+", telt "+d[3]+"%",d[4]===null?"—":String(d[4]),d[4]===null?"grijs":kleur(d[4])))});
 ["gevoel","scheen"].forEach(function(s){ochtend(s,v,P.w(K,s+":"+v))})};
SUB.sturen=function(){var v=vandaag(),s=P.sturen(D,K,plan,v);titel("Je plan");var b=P.w(K,"voorstel:"+s.id);
 m.append(e("div","wijz"+(s.wat==="lichter"?"":" up"),e("b","",s.wat==="gelijk"?"Je plan blijft zoals het is":s.wat==="zwaarder"?"Er mag iets bij":"Iets minder"),e("p","sub",b==="over"?"Overgenomen":b==="hou"?"Je hield het zoals het was":"Sinds "+P.kort(s.op))),h2("Waarom"));
 s.seinen.forEach(function(x){m.append(rijtje(null,x[0],x[1],x[2]===null?"—":x[2]>0?"Goed":x[2]<0?"Minder":"Gewoon",x[2]===null?"grijs":x[2]>0?"goed":x[2]<0?"slecht":"grijs"))});
 m.append(h2("Marathontempo"),prij(mt()>299?"Volgens je halve marathon":"Doel 3u30","aankomst rond "+duur(mt()*42.195),P.tempo(mt()),"per km"));
 var a=D.act.filter(function(q){return q.sport!=="Lopen"&&P.tussen(q.dag,v)<7});if(a.length){m.append(h2("Andere sporten, 7 dagen"));a.forEach(function(q){m.append(rijtje(P.kort(q.dag),q.sport,q.min+" min",q.belasting+" punten","grijs"))})}};
SUB.weg=function(){var v=vandaag(),w=P.weken(plan,runs,v),tot=0;titel("Weg naar Hannover");var kl=e("div","klok"),b=["dagen","uur","min","sec"].map(function(n){var x=e("b","","");kl.append(e("div","",x,e("small","",n)));return x});m.append(kl);
 function tik(){var s=Math.max(0,Math.floor((new Date(P.STARTUUR)-Date.now())/1000));[Math.floor(s/86400),Math.floor(s%86400/3600),Math.floor(s%3600/60),s%60].forEach(function(x,i){b[i].textContent=i?twee(x):x})}tik();klok={id:setInterval(tik,1000)};
 var l=w.filter(function(x){return x.klaar}).pop();w.forEach(function(x){if(x.voorbij||x.nu)tot+=x.km});
 if(l)m.append(e("div","vol","Week "+(w.indexOf(l)+1)+" is klaar",e("small","",l.af+" van "+l.moet+" lopen, "+k(l.km)+" km. Al "+k(tot)+" km in totaal.")));
 var max=Math.max.apply(null,w.map(function(x){return x.plan}));
 w.forEach(function(x){var r=knop("wk"+(x.klaar?" ok":"")+(x.nu?" nu":""),"",function(){ga("Plan",["week",x.ma])}),d=e("div"),i=e("i"),q=e("b"),n=x.ma==="2027-04-05"?"Hannover":x.ma==="2027-03-15"?"Halve Gent":x.ma==="2027-02-01"?"":x.lang>=20?k(x.lang)+" km":"";i.style.width=100*x.plan/max+"%";q.style.width=100*x.lang/max+"%";d.append(i,q);if(n)d.append(e("em","",n));
  r.append(e("span","",P.datum(x.ma)),d,e("span","",x.klaar?"Klaar":x.voorbij?x.af+" van "+x.moet:x.nu&&x.af?x.af+" van "+x.moet:Math.round(x.plan)+" km"));m.append(r)});
 m.append(e("small","","Het volle deel is je langste loop"),h2("Mijlpalen"));var km=0,op={};runs.filter(function(r){return r.dag>=P.START&&r.dag<P.RACE}).reverse().forEach(function(r){km+=r.km;MIJL.forEach(function(q){if(km>=q[0]&&!op[q[0]])op[q[0]]=r.dag})});
 var pk=km;plan.forEach(function(t){if(!t.run&&!t.weg&&t.dag>=v&&t.soort!=="m"){pk+=t.km;MIJL.forEach(function(q){if(pk>=q[0]&&!op[q[0]])op[q[0]]="?"+t.dag})}});
 MIJL.forEach(function(q){var o=op[q[0]],af=o&&o[0]!=="?";m.append(rijtje(q[0]+" km",q[1],o?(af?"":"rond ")+(+o.slice(-2))+" "+MND[+o.slice(-5,-3)-1]:"",af?"Gehaald":"","goed"))})};
SUB.week=function(ma){var v=vandaag(),w=P.weken(plan,runs,v).filter(function(x){return x.ma===ma})[0];titel("Week van "+(+ma.slice(8))+" "+MND[+ma.slice(5,7)-1]);
 if(w.klaar)m.append(e("div","vol","Klaar",e("small","",k(w.km)+" km gelopen")));else m.append(e("p","sub",Math.round(w.plan)+" km"));week(w,v,true)};
// ---- Kalender: elke dag met zijn training, per maand ----
var maand=null,gekozen=null;TAB.Kalender=function(){var v=vandaag();if(!maand||maand<"2026-12")maand=v.slice(0,7);if(maand>"2027-04")maand="2027-04";if(!gekozen)gekozen=v;var y=+maand.slice(0,4),mm=+maand.slice(5),een=maand+"-01",n=new Date(Date.UTC(y,mm,0)).getUTCDate();
 function naar(d){var t=y*12+mm-1+d;maand=Math.floor(t/12)+"-"+twee(t%12+1);gekozen=v.slice(0,7)===maand?v:"-";teken()}
 var vor=knop("","‹",function(){naar(-1)}),vol=knop("","›",function(){naar(1)});vor.setAttribute("aria-label","Vorige maand");vol.setAttribute("aria-label","Volgende maand");vor.disabled=maand<="2026-12";vol.disabled=maand>="2027-04";m.append(e("div","mnd",vor,e("span","",hoofd(MND[mm-1])+" "+y),vol));
 var per={};function bij(d,x){(per[d]=per[d]||[]).push(x)}
 plan.forEach(function(t){bij(t.run?t.run.dag:t.dag,{t:t,o:0})});runs.forEach(function(r){if(!plan.some(function(t){return t.run===r}))bij(r.dag,{r:r,o:1})});
 P.W.forEach(function(q){P.kine(plan,K,q[0],v).forEach(function(u){bij(u.dag,{u:u,ma:q[0],o:2})})});D.act.forEach(function(a){if(a.sport!=="Lopen")bij(a.dag,{a:a,o:3})});Object.keys(P.AGENDA).forEach(function(d){bij(d,{x:P.AGENDA[d],o:-1})});
 function rij1(d,x,met){var l=met?P.kort(d):null;if(x.t)return trein(x.t,met);if(x.r)return rijtje(l,"Loop "+k(x.r.km)+" km",gedaanTekst(x.r),"Klaar","goed",function(){ga("Loop",["run",x.r.id])});
  if(x.x)return rijtje(l,x.x,"","");if(x.u)return rijtje(l,"Kiné krachtoefeningen","",x.u.af?"Klaar":"Gepland",x.u.af?"goed":"grijs");return rijtje(l,x.a.sport,x.a.min+" min","Gedaan","grijs")}
 var g=e("div","kal");P.DAG.forEach(function(d){g.append(e("small","",d))});for(var i=0;i<P.weekdag(een);i++)g.append(e("span"));
 for(i=1;i<=n;i++)(function(d,i){var l=(per[d]||[]).sort(function(a,b){return a.o-b.o}),t=l.filter(function(x){return x.t})[0],r=l.filter(function(x){return x.r})[0],c="";t=t&&t.t;var ex=P.AGENDA[d],reis=d>=P.REIS[0]&&d<=P.REIS[1];
  c=t&&P.gedaan(t)||r?"ok":!t?"":t.weg||t.dag<v?"x":t.fiets==="f"?"r":/[lhm]/.test(t.soort)?"l":P.snel(t)?"q":"r";var q=knop(c+(d===v?" nu":"")+(d===gekozen?" kies1":""),String(i),function(){gekozen=d;teken()});q.setAttribute("aria-label",voluit(d)+(ex?", "+ex.toLowerCase():reis?", op reis":"")+(t?", "+t.naam:""));if(ex)q.classList.add("ex");
  if(t&&t.fiets==="f"&&!r)q.append(e("em","","fiets"));else if(t||r)q.append(e("b","",k(t&&(t.run||t.fiets!=="f")?(t.run?t.run.km:t.km):r.r.km)));else if(ex||reis)q.append(e("em","",ex==="Verdediging"?"verded.":ex?"examen":"reis"));if(l.some(function(x){return x.u||x.a}))q.append(e("u"));g.append(q)})(maand+"-"+twee(i),i);
 m.append(g,e("small","","Cijfer = km. Vol blauw is je lange loop, middenblauw is drempel of marathontempo, groen is gedaan, een bolletje is kiné of een andere sport."+(maand==="2027-01"?" Geel is een examen of je verdediging.":"")));
 var ver=maand==="2027-01"?plan.filter(function(t){return!t.run&&t.id>=v&&(P.SCHUIF[t.id]===t.dag||P.VALTWEG[t.id]&&t.weg)}):[];
 if(gekozen!=="-"){m.append(h2(voluit(gekozen)));var l=per[gekozen]||[];if(!l.length)m.append(e("p","sub","Rustdag"));l.forEach(function(x){m.append(rij1(gekozen,x))})}
 if(ver.length){m.append(h2("Verschoven voor je examens"));ver.forEach(function(t){m.append(rijtje(P.kort(t.weg?t.id:t.dag),t.naam,t.weg?"anders 2 dagen na elkaar":"was "+P.kort(t.id),t.weg?"Valt weg":"Bekijk",t.weg?"grijs":"",function(){ga("Kalender",["training",t.id])}))})}
 var al=plan.filter(function(t){return(t.run?t.run.dag:t.dag).slice(0,7)===maand});if(al.length){m.append(h2("Alle lopen in "+MND[mm-1]));al.forEach(function(t){m.append(trein(t,true))})}};
// ---- een training: stappen, naar het horloge, verzetten ----
// begin van een rit in minuten: wat er rustig gereden wordt voor de blokken
function ritBegin(t){var f=t.rit,b=f.blok;return t.soort==="l"?f.min-b[0]*b[1]-5*b[0]:t.soort==="s"?f.min-5*Math.ceil(b[0]*4/15):10}
function ritStappen(t){var f=t.rit,b=f.blok,F=P.HS.fiets,rust="hartslag "+F.rustig;if(!b)return[[duur(f.min*60)+" rustig",rust]];
 var een=[duur(ritBegin(t)*60)+" rustig",rust],uit=["uitfietsen","tot "+duur(f.min*60)];
 if(b[2]==="snel")return[een,[b[0]+" x 20 sec snel trappen","lichte versnelling"],["telkens 1 min rustig",""]];
 if(b[2]==="vlot")return[een,[b[0]+" x 1 min vlot","op gevoel"],["telkens 2 min rustig",""],uit];
 return[een,[b[0]>1?b[0]+" x "+b[1]+" min "+(b[2]==="tempo"?"tempo":"stevig"):b[1]+" min tempo","hartslag "+F[b[2]]]].concat(b[0]>1?[["telkens "+(t.soort==="l"?5:3)+" min rustig",""]]:[],[uit])}
function stappen(t){var x=t.x,rustigHs="hartslag "+P.HS.rustig,tempoHs="hartslag "+P.HS.tempo;
 if(t.fiets==="f")return ritStappen(t);
 if(t.fiets){var b=t.rit.blok;return[["1 km inlopen",""],[k(t.km-1)+" km rustig",rustigHs],["meteen "+duur(t.rit.min*60)+" fietsen","hartslag "+P.HS.fiets.rustig]].concat(b?[["daarin "+(b[0]>1?b[0]+" x ":"")+b[1]+" min tempo","hartslag "+P.HS.fiets.tempo]]:[])}
 if(t.soort==="t"){var in_=1.5,uit=t.km-in_-x[0]*(x[1]+.4);return[[k(in_)+" km inlopen","zone 2"],[x[0]+" x "+k(x[1])+" km",tempoHs],["telkens 400 m rustig",""],[k(uit)+" km uitlopen","rustig"]]}
 if(t.soort==="d")return[["1,5 km inlopen","zone 2"],[t.x[0]+" x "+t.x[1]+" min drempel","hartslag "+P.HS.drempel],["telkens 2 min rustig",""],["uitlopen","tot "+k(t.km)+" km"]];
 if(t.soort==="l"&&t.x&&t.x.mp){var q=t.x;return q.n>1?[[k(t.km-q.mp-q.n)+" km rustig",rustigHs],[q.n+" x "+k(q.mp/q.n)+" km marathontempo",tempoHs],["telkens 1 km rustig",""]]:[[k(t.km-q.mp)+" km rustig",rustigHs],[k(q.mp)+" km marathontempo",tempoHs]]}
 if(t.soort==="s")return[[k(t.km-.2*t.x)+" km rustig",rustigHs],[t.x+" x 20 sec versnellen","ontspannen, geen sprint"],["telkens 1 min rustig",""]];
 if(t.soort==="f")return[["1,5 km inlopen","zone 2"],[t.x+" x 1 min vlot","op gevoel"],["telkens 2 min rustig",""],["uitlopen","tot "+k(t.km)+" km"]];
 if(t.soort==="h"||t.soort==="m")return[[k(t.km)+" km",""]];
 return[["1 km inlopen",""],[k(t.km-1)+" km rustig",rustigHs]]}
function hoofd(s){return s[0].toUpperCase()+s.slice(1)}
// Naar het horloge. De ondergrens ligt lager dan de zone zelf, want je hartslag heeft enkele minuten nodig.
function workout(t){var W=WK,fiets=t.fiets==="f",p=new W.WorkoutPlan({referenceId:crypto.randomUUID()}),c=p.asCustom({activity:fiets?"cycling":"running",location:fiets?"indoor":"outdoor",displayName:hoofd(P.DAG[P.weekdag(t.dag)])+" "+P.datum(t.dag)+" "+t.naam});
 var af=function(x){return new W.DistanceGoal(new W.Distance(Math.round(x*100)/100,"kilometers"))},sec=function(x){return new W.TimeGoal(new W.Duration(x,"seconds"))},tussen=function(a,z){return new W.HeartRateRangeAlert(new W.HeartRate(a),new W.HeartRate(z))},hs=function(){return tussen(110,160)},mta=function(){return tussen(155,176)},b;
 if(fiets){var f=t.rit,o=f.blok,rust=function(){return tussen(90,150)},min=function(x){return new W.TimeGoal(new W.Duration(x,"minutes"))};if(!o)c.addBlock(1).addStep("work",min(f.min),"Rustig",rust());
  else{c.addBlock(1).addStep("work",min(ritBegin(t)),"Rustig",rust());b=c.addBlock(o[0]);
   if(o[2]==="snel"){b.addStep("work",sec(20),"Snel trappen");b.addStep("recovery",sec(60),"Rustig")}
   else if(o[2]==="vlot"){b.addStep("work",min(1),"Vlot");b.addStep("recovery",min(2),"Rustig")}
   else{b.addStep("work",min(o[1]),o[2]==="tempo"?"Tempo":"Stevig",o[2]==="tempo"?tussen(145,170):tussen(155,185));if(o[0]>1)b.addStep("recovery",min(t.soort==="l"?5:3),"Rustig")}
   if(o[2]!=="snel")c.cooldown=new W.Step(new W.OpenGoal())}}
 else if(t.fiets){c.warmup=new W.Step(af(1));c.addBlock(1).addStep("work",af(t.km-1),"Rustig zone 2",hs())}
 else if(t.soort==="t"){c.warmup=new W.Step(af(1.5));b=c.addBlock(t.x[0]);b.addStep("work",af(t.x[1]),"Marathontempo",mta());b.addStep("recovery",af(.4),"Rustig");c.cooldown=new W.Step(new W.OpenGoal())}
 else if(t.soort==="d"){c.warmup=new W.Step(af(1.5));b=c.addBlock(t.x[0]);b.addStep("work",new W.TimeGoal(new W.Duration(t.x[1],"minutes")),"Drempel",tussen(165,187));b.addStep("recovery",sec(120),"Rustig");c.cooldown=new W.Step(new W.OpenGoal())}
 else if(t.soort==="l"&&t.x&&t.x.mp){var n=t.x.n,rs=t.km-1-t.x.mp-(n>1?n:0);c.warmup=new W.Step(af(1));c.addBlock(1).addStep("work",af(rs),"Rustig zone 2",hs());b=c.addBlock(n);b.addStep("work",af(t.x.mp/n),"Marathontempo",mta());if(n>1)b.addStep("recovery",af(1),"Rustig");c.cooldown=new W.Step(new W.OpenGoal())}
 else if(t.soort==="s"){c.warmup=new W.Step(af(1));c.addBlock(1).addStep("work",af(t.km-1-.2*t.x),"Rustig zone 2",hs());b=c.addBlock(t.x);b.addStep("work",sec(20),"Versnellen");b.addStep("recovery",sec(60),"Rustig")}
 else if(t.soort==="f"){c.warmup=new W.Step(af(1.5));b=c.addBlock(t.x);b.addStep("work",sec(60),"Vlot");b.addStep("recovery",sec(120),"Rustig");c.cooldown=new W.Step(new W.OpenGoal())}
 else if(t.soort==="h"||t.soort==="m")c.addBlock(1).addStep("work",af(t.soort==="h"?21.1:42.2),t.naam);
 else{c.warmup=new W.Step(af(1));c.addBlock(1).addStep("work",af(t.km-1),"Rustig zone 2",hs())}
 return W.encode(p)}
async function horloge(t){var n=(hoofd(P.DAG[P.weekdag(t.dag)])+" "+P.datum(t.dag).replace("/","-")+" "+t.naam.replace(/[+]/g,"en")+".workout"),f=new File([workout(t)],n,{type:"application/octet-stream"});
 try{if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f]});return}}catch(x){if(x.name==="AbortError")return}
 var u=URL.createObjectURL(f),a=e("a");a.href=u;a.download=n;document.body.append(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},60000)}
SUB.training=function(id){var t=plan.filter(function(x){return x.id===id})[0],v=vandaag();if(!t)return ga("Plan");if(t.run)return ga("Loop",["run",t.run.id]);titel(t.naam);
 if(t.klaar){m.append(e("div","vol","Gedaan op de fiets",e("small","",voluit(t.dag)+", "+duur(t.klaar.min*60))));if(t.klaar.zelf)m.append(knop("link","Toch niet gedaan",function(){zet([{k:"gedaan:"+t.id,w:null}])}));return}
 m.append(e("p","sub",voluit(t.dag)+(schatting(t)?", ongeveer "+duur(schatting(t)):"")));if(t.eerst&&t.eerst!==t.naam)m.append(e("p","sub","Aangepast, was "+t.eerst));
 // dezelfde training lopen of op de fiets, een lange loop ook half om half
 if(/[rlsfdt]/.test(t.soort)){var kz=t.soort==="l"?[["Lopen",null],["Deels fiets","d"],["Fiets","f"]]:[["Lopen",null],["Fiets","f"]];m.append(kies(kz.map(function(x){return x[0]}),kz.map(function(x){return x[1]}).indexOf(t.fiets||null),function(n){zet([{k:"fiets:"+t.id,w:kz[n][1]}])}))}
 stappen(t).forEach(function(s){m.append(rijtje(null,s[0],"",s[1],"grijs"))});
 if(!t.fiets&&(t.soort==="t"||t.soort==="l"&&t.x&&t.x.mp))m.append(rijtje(null,"Je doel op die hartslag","",P.tempo(mt())+" per km","grijs"));
 if(t.fiets){var ez=e("p","sub","Even zwaar voor je conditie, "+(t.fiets==="f"?"fiets of crosstrainer.":k(t.lopen.km-t.km)+" km minder lopen."));ez.style.marginTop="10px";m.append(ez)}
 m.append(knop("kn","Naar Apple Watch",function(){horloge(t)}),e("small","",(t.fiets==="d"?"Enkel het loopstuk, je rit start je daarna zelf. ":"")+"Kies Work-out, of bewaar in Bestanden en tik daar op het bestand."));
 if(t.fiets==="f"&&t.dag<=v)m.append(knop("kn2","Gedaan",function(){zet([{k:"gedaan:"+t.id,w:true}]);ga(tab)}),e("small","","Een rit die in Intervals komt, telt vanzelf."));
 m.append(h2("Verzetten"));var g=e("div","dagen"),a=v>t.week?v:t.week;for(var i=0;i<8;i++)(function(d){if(d>P.RACE)return;var b=knop(d===t.dag?"aan":"",P.kort(d),function(){zet([{k:"dag:"+t.id,w:d},{k:"weg:"+t.id,w:false}])});b.append(e("small","",P.botst(plan,t,d)?"naast loop":"vrij"));g.append(b)})(P.plus(a,i));m.append(g);
 m.append(t.weg?knop("link",t.fiets==="f"?"Toch doen":"Toch lopen",function(){zet([{k:"weg:"+t.id,w:false}])}):knop("link",t.fiets==="f"?"Deze training overslaan":"Deze loop overslaan",function(){zet([{k:"weg:"+t.id,w:true}]);ga("Plan")}));if(t.eerst)m.append(knop("link","Terug naar "+t.eerst,function(){zet([{k:"pas:"+t.id,w:null}])}));
 if(t.fiets!=="f")m.append(h2("Je horloge instellen"),e("p","sub","Eén keer: Work-out, hardlopen buiten, drie puntjes, Voorkeuren, Work-outweergaven."),e("p","sub","Kies hartslag, huidig tempo, afstand, tijd en gemiddeld tempo. Rustig is een hartslag onder 160."))};
// ---- rollen en rekken ----
var OEF=[["Kuit rollen","naast het bot, nooit erop",90,2,"Zit op de grond, rol traag van je enkel tot onder je knie."],["Kuit rekken, been gestrekt","links en rechts, 2 keer",30,4,"Handen tegen de muur, hiel op de grond, tenen recht vooruit."],["Kuit rekken, knie gebogen","links en rechts, 2 keer",30,4,"Zelfde houding, buig je achterste knie en hou je hiel op de grond."]];
var geluid=null;function piep(hz){try{if(!geluid)return;var o=geluid.createOscillator(),g=geluid.createGain();o.frequency.value=hz;g.gain.value=.25;o.connect(g);g.connect(geluid.destination);o.start();o.stop(geluid.currentTime+.18)}catch(x){}}
function stop(){if(klok){clearInterval(klok.id);if(klok.scherm)klok.scherm.release().catch(function(){});klok=null}}
SUB.rollen=function(rid){titel("Rollen en rekken");var S=[],i=-1,over=0,eind=0,pauze=true,tus=false,ringC=2*Math.PI*92;OEF.forEach(function(o,n){for(var j=0;j<o[3];j++)S.push({o:n,s:o[2],kant:j%2?"rechts":"links"})});
 var tijdB=e("b","","0:00"),ring=e("div","ring"),sv=svg(210,210,'<circle cx="105" cy="105" r="92" fill="none" stroke="var(--lv)" stroke-width="12"/><circle cx="105" cy="105" r="92" fill="none" stroke="var(--a)" stroke-width="12" transform="rotate(-90 105 105)"/>'),boog=sv.lastChild,nm=e("h2","mid",""),uit=e("p","sub mid",""),kn=e("div","kies"),lijst=e("div");ring.append(sv,tijdB);
 function duurNu(){return i<0?OEF[0][2]:tus?6:S[i].s}
 function toon(){var s=S[Math.max(0,i)],r=pauze?over:Math.max(0,(eind-Date.now())/1000),c=Math.ceil(r);tijdB.textContent=Math.floor(c/60)+":"+twee(c%60);boog.setAttribute("stroke-dasharray",(ringC*r/duurNu()).toFixed(1)+" "+ringC);
  nm.textContent=(tus?"Klaar voor: ":"")+OEF[s.o][0]+", "+s.kant;uit.textContent=OEF[s.o][4];start.textContent=i<0?"Start":pauze?"Verder":"Pauze";
  Array.prototype.forEach.call(lijst.children,function(x,n){x.className="oef"+(i>=0&&n<s.o?" ok":n===s.o?" nu":"")})}
 function naar(n,w){if(n>=S.length){stop();zet([{k:"rol:"+rid,w:true}]);piep(1100);ga("Plan");zegKort("Goed gedaan. Rollen en rekken is klaar.");return}i=Math.max(0,n);tus=!!w;over=tus?6:S[i].s;eind=Date.now()+over*1000;piep(tus?520:880);toon()}
 function tik(){if(pauze)return;if(Date.now()>=eind)tus?naar(i):naar(i+1,true);else toon()}
 async function slaap(){try{if(klok&&navigator.wakeLock&&!klok.scherm)klok.scherm=await navigator.wakeLock.request("screen")}catch(x){}}
 var start=knop("aan","Start",function(){if(!geluid)try{geluid=new(window.AudioContext||window.webkitAudioContext)()}catch(x){}if(geluid&&geluid.resume)geluid.resume();if(i<0){pauze=false;naar(0,true);slaap();return}
  if(pauze){eind=Date.now()+over*1000;pauze=false;slaap()}else{over=Math.max(0,(eind-Date.now())/1000);pauze=true}toon()});
 kn.append(knop("","Vorige",function(){if(i>=0){naar(i-1);if(pauze)over=S[i].s;toon()}}),start,knop("","Volgende",function(){naar(i+1);if(klok){if(pauze)over=S[i].s;toon()}}));
 OEF.forEach(function(o){lijst.append(e("div","oef",e("i"),e("span","",o[0],e("small","",o[1])),e("em","",o[3]+" x "+Math.floor(o[2]/60)+":"+twee(o[2]%60))))});
 over=OEF[0][2];klok={id:setInterval(tik,200)};m.append(ring,nm,uit,kn,h2("Je 8 minuten"),lijst,knop("link","Al gedaan zonder timer",function(){zet([{k:"rol:"+rid,w:true}]);ga("Plan")}));toon()};
// ---- wat nam je onderweg ----
var prod=null;async function producten(){if(prod)return prod;async function f(p,t){var r=await fetch(MAP+"/contents/"+p+"?ref="+t,{headers:kop(),cache:"no-store"});if(!r.ok)return[];return JSON.parse(new TextDecoder().decode(bytes((await r.json()).content.replace(/\s/g,""))))}
 var a=await Promise.all([f("invoer/producten.json","main"),f("catalogus_excel.json","mac")]),s=function(x){return String(x).toLowerCase().replace(/[^a-z0-9]/g,"")},u=a[0].filter(function(p){return!p.delen});a[1].forEach(function(x){x=x[1];if(x&&x.naam&&!u.some(function(p){return s(p.naam)===s(x.naam)}))u.push(x)});
 prod=u.map(function(p){return{naam:p.naam,stuk:!/^100 ?(g|gr|gram|ml|milliliter)$/i.test(p.per),ml:/ml|milli/i.test(p.per),kh:Number(String(p.kh).replace(",","."))}}).filter(function(p){return isFinite(p.kh)}).sort(function(a,b){return b.stuk-a.stuk||a.naam.localeCompare(b.naam,"nl")});return prod}
function getal(s){s=String(s).trim().replace(",",".");return s===""?0:/^\d{1,4}(\.\d{1,2})?$/.test(s)?Number(s):NaN}
// ---- Loop ----
// Alles wat je rond een loop at en spoot: van je suikerapp, van dit toestel, en wat bij oude lopen met de hand genoteerd is.
// m: minuten na de start. o: rijen van ivToepas om te verbeteren.
function hapjes(r){var l=[],E=(r.eind-r.start)/60,S=D.zet||[],Z=ivZet(S,invoer),a=r.start-10800,z=r.eind+21600,per={kh:[],snel:[]},naam={};
 (r.rond||[]).forEach(function(x){["kh","snel"].forEach(function(s){if(x[s])per[s].push([x[s][1],x[s][0]])});if(x.kh&&x.wat)naam[x.kh[2]]=x.wat});
 invoer.forEach(function(i){i.regels.split("\n").forEach(function(q){var d=q.split(";"),t=Math.floor(Date.parse(d[0])/1000);if(d[1]==="Wat"){naam[t]=d[2].split("|")[0];return}
  ["kh","snel"].forEach(function(s){var v=d[1]===ivSoort[s]?Number(d[2].replace(",",".")):0;if(v>0&&t>=a&&t<=z)per[s].push([t,v])})})});
 var kh=ivToepas("kh",per.kh,S,Z),sn=ivToepas("snel",per.snel,S,Z);
 kh.forEach(function(x){if(x[0]<a||x[0]>z)return;var s=sn.filter(function(y){return Math.abs(y[0]-x[0])<=600})[0];if(s)sn=sn.filter(function(y){return y!==s});l.push({m:(x[0]-r.start)/60,kh:x[1],snel:s?s[1]:0,wat:naam[x[2]]||"",o:{kh:x,snel:s}})});
 sn.forEach(function(x){if(x[0]>=a&&x[0]<=z)l.push({m:(x[0]-r.start)/60,kh:0,snel:x[1],wat:"",o:{snel:x}})});
 // met de hand genoteerd: enkel wat je suikerapp niet al kent
 var ken=function(m,v){return l.some(function(x){return Math.abs(x.kh-v)<.6&&Math.abs(x.m-m)<=30})};
 if(r.vast)(r.voor||[]).filter(function(x){return x.kh}).forEach(function(x){var s=(r.voor.filter(function(y){return y.snel&&Math.abs(y.min-x.min)<=30})[0]||{}).snel||0;if(!ken(-x.min,x.kh))l.push({m:-x.min,kh:x.kh,snel:s,wat:x.wat||""})});
 var o=P.w(K,"onderweg:"+r.id);if(o)o.eten.forEach(function(x){var m=o.wanneer===3?E/2:[.1,.5,.9][o.wanneer]*E;if(!l.some(function(y){return y.m>=0&&y.m<=E&&Math.abs(y.kh-x.kh)<.6}))l.push({m:m,kh:x.kh,snel:0,wat:x.naam,ongeveer:o.wanneer===3?"verspreid":["in het begin","halfweg","op het einde"][o.wanneer],oud:x})});
 return l.sort(function(p,q){return p.m-q.m})}
function hoeveel(x){return[x.kh?k(x.kh)+" g":"",x.snel?k(x.snel)+" E":""].filter(Boolean).join(" en ")}
function wanneer(x,r){var E=(r.eind-r.start)/60,d=function(n){n=Math.round(n);return n<60?n+" min":Math.floor(n/60)+" u "+twee(n%60)};if(x.ongeveer)return x.ongeveer;if(x.m<0)return d(-x.m)+" ervoor";if(x.m>E)return d(x.m-E)+" erna";return"na "+d(x.m)+(r.voorlopig||!r.km?"":", rond km "+Math.max(1,Math.round(x.m/E*r.km)))}
function perUur(r,l){var E=(r.eind-r.start)/60;return l.filter(function(x){return x.m>=0&&x.m<=E}).reduce(function(s,x){return s+x.kh},0)/(E/60)}
function weetEten(r){return r.bekend||!!P.w(K,"onderweg:"+r.id)||!!r.vast}
// Voor de tab Suiker: wat je vooraf en onderweg nam, in woorden.
function eten(r){var E=(r.eind-r.start)/60;return hapjes(r).filter(function(x){return x.kh&&x.m<=E}).map(function(x){return{m:x.m,t:(x.wat?hoofd(x.wat)+", ":"")+hoeveel(x)+", "+wanneer(x,r)}})}
function glucose(r,l){var B=350,a=-90,z=Math.min(420,Math.max(300,(r.eind-r.start)/60+225)),g=(r.suiker.reeks||[]).filter(function(p){return p[0]>=a&&p[0]<=z}),E=(r.eind-r.start)/60;if(g.length<6)return null;
 var hi=Math.max(200,Math.max.apply(null,g.map(function(p){return p[1]}))+8),lo=Math.min(55,Math.min.apply(null,g.map(function(p){return p[1]}))-8),X=function(q){return(q-a)/(z-a)*B},Y=function(v){return 14+(hi-v)*110/(hi-lo)},s="",o=null;
 g.forEach(function(p){s+=(o===null||p[0]-o>20?"M":"L")+X(p[0]).toFixed(1)+" "+Y(p[1]).toFixed(1);o=p[0]});var bij=function(q){return g.reduce(function(b,p){return Math.abs(p[0]-q)<Math.abs(b[0]-q)?p:b})[1]};
 var u='<rect x="'+X(0)+'" width="'+(X(E)-X(0))+'" y="0" height="136" class="vak"/><rect x="0" width="'+B+'" y="'+Y(180)+'" height="'+(Y(70)-Y(180))+'" class="zone"/>'+tx(0,Y(180)-3,"180")+tx(0,Y(70)+12,"70")+(r.sport||[]).filter(function(q){return q[0]<z}).map(function(q){var x=Math.max(X(q[0]),X(E));return'<rect x="'+x+'" width="'+Math.max(2,Math.min(B,X(q[1]))-x)+'" y="0" height="136" class="vak"/>'+tx(x>B-40?B:Math.max(x+4,X(0)+44),11,q[2].toLowerCase(),"a",x>B-40?"end":"start")}).join("")+tx(X(0)+4,11,"lopen","a")+'<path d="'+s+'" class="gl"/>';
 var e2=r.suiker.erna;if(e2){var q=(e2[1]-r.start)/60;if(q<=z)u+='<circle cx="'+X(q)+'" cy="'+Y(e2[0])+'" r="4.5" class="'+(e2[0]<70?"no":"p")+'"/>'+tx(Math.min(B-14,X(q)),Y(e2[0])+17,e2[0],e2[0]<70?"not":"t","middle")}
 var vorig=-99;l.forEach(function(x,i){if(x.m>z)return;var bx=Math.min(B-9,Math.max(9,X(x.m),vorig+20));vorig=bx;if(x.m>=a)u+='<line x1="'+X(x.m)+'" x2="'+X(x.m)+'" y1="'+Y(bij(x.m))+'" y2="136" class="et"/>';u+='<circle cx="'+bx+'" cy="145" r="9" class="bol"/>'+tx(bx,149,i+1,"wit","middle")});
 u+=tx(X(0)+12,166,uur(r.start),"","middle")+(X(E)-X(0)>60?tx(X(E),166,uur(r.eind),"","middle"):"")+tx(B,166,uur(r.start+z*60),"","end");return svg(B,170,u)}
function lijn(r,i,c,keer){var l=(r.reeks||[]).filter(function(p){return p[i]});if(l.length<4)return null;var B=350,v=l.map(function(p){return p[i]}),s=v.slice().sort(function(a,b){return a-b}),lo=s[Math.floor(s.length*.03)],hi=s[Math.ceil(s.length*.97)-1];if(hi-lo<(i===1?60:20)){var md=(hi+lo)/2,h=i===1?30:10;lo=md-h;hi=md+h}
 var E=l[l.length-1][0]||1,Y=function(q){q=Math.max(lo,Math.min(hi,q));return 8+(keer?q-lo:hi-q)*56/(hi-lo)},o=null,d="",st=l.length>1?Math.max(1.6,2.6*(l[1][0]-l[0][0])):2;l.forEach(function(p){d+=(o===null||p[0]-o>st?"M":"L")+(p[0]/E*(B-34)+34).toFixed(1)+" "+Y(p[i]).toFixed(1);o=p[0]});
 var f=i===1?P.tempo:Math.round;return svg(B,72,tx(0,Y(lo)+4,f(lo))+tx(0,Y(hi)+4,f(hi))+'<path d="'+d+'" class="'+c+'"/>')}
SUB.run=function(id){loop(runs.map(function(r){return r.id}).indexOf(id))};TAB.Loop=function(){loop(0)};
var vorm=null; // {id van de loop, x: hapje of null}
function hapVorm(r,x){var f=e("form","ed",e("h3","",x?"Verbeteren":"Toevoegen")),kz=e("div","kz"),wat=x?x.wat:"",zelf=e("input","zelf"),hint=e("small","",""),fout=e("p","slecht",""),b=knop("vol","Bewaren",function(){}),raak=!!x,zeker="",alles=[];
 f.noValidate=true;b.type="submit";zelf.placeholder="Wat was het?";zelf.maxLength=60;zelf.autocomplete="off";zelf.hidden=true;fout.hidden=true;fout.setAttribute("role","alert");
 function veld(n,t,v){var i=e("input");i.type=t;i.value=v;if(t!=="time"){i.inputMode="decimal";i.placeholder="0";i.autocomplete="off"}var l=e("label","",n,i);l.i=i;return l}
 var u=veld("Uur","time",x&&!x.ongeveer?uur(r.start+x.m*60):""),kh=veld("Eten (g)","text",x&&x.kh?k(x.kh):""),sn=veld("Snel (E)","text",x&&x.snel?k(x.snel):"");
 var vaak={};runs.forEach(function(q){hapjes(q).forEach(function(y){if(y.wat&&y.kh&&!/^\d/.test(y.wat))vaak[y.wat.toLowerCase()]=(vaak[y.wat.toLowerCase()]||0)+1})});
 var top=Object.keys(vaak).sort(function(a,c){return vaak[c]-vaak[a]}).slice(0,5);
 function tik(n){wat=n;zelf.hidden=true;var p=alles.filter(function(q){return q.naam.toLowerCase()===n.toLowerCase()})[0];hint.textContent=p?hoofd(p.naam)+": "+k(p.kh)+" g per "+(p.stuk?"stuk":p.ml?"100 ml":"100 g"):"";if(p&&p.stuk&&!raak)kh.i.value=k(p.kh);chips()}
 function chips(){kz.textContent="";var l=top.slice(),z=zelf.hidden?"":zelf.value.trim().toLowerCase();alles.forEach(function(p){var n=p.naam.toLowerCase();if(l.indexOf(n)<0&&(z?n.indexOf(z)>=0:p.stuk&&l.length<5))l.push(n)});if(z)l=l.filter(function(n){return n.indexOf(z)>=0}).slice(0,6);if(wat&&zelf.hidden&&l.indexOf(wat.toLowerCase())<0)l.unshift(wat);
  l.forEach(function(n){var c=knop(zelf.hidden&&wat&&n.toLowerCase()===wat.toLowerCase()?"aan":"",hoofd(n),function(){tik(n)});kz.append(c)});kz.append(knop(zelf.hidden?"":"aan","Iets anders",function(){zelf.hidden=false;hint.textContent="";wat=zelf.value.trim();chips();zelf.focus()}))}
 zelf.addEventListener("input",function(){wat=zelf.value.trim();chips()});kh.i.addEventListener("input",function(){raak=kh.i.value!==""});f.addEventListener("input",function(){fout.hidden=true;zeker="";b.textContent="Bewaren"});chips();producten().then(function(p){alles=p;chips()}).catch(function(){});
 function dicht(){vorm=null;teken()}
 f.append(kz,zelf,hint,e("div","edv",u,kh,sn),fout,e("div","twk",knop("","Annuleer",dicht),b));
 function legUit(x2){ // wat vroeger zonder uur genoteerd was, verdwijnt uit die oude notitie
  var o=P.w(K,"onderweg:"+r.id);if(x&&x.oud&&o)zet([{k:"onderweg:"+r.id,w:{eten:o.eten.filter(function(q){return!(q.naam===x.oud.naam&&q.kh===x.oud.kh)}),wanneer:o.wanneer,zwaar:o.zwaar}}]);return x2}
 f.addEventListener("submit",function(ev){ev.preventDefault();var g=getal(kh.i.value),s=getal(sn.i.value),stop=function(t){fout.textContent=t;fout.hidden=false},t=null;
  if(isNaN(g)||isNaN(s)){stop("Gebruik alleen cijfers, bv. 22 of 12,5.");return}if(s%1){stop("Geef hele eenheden in, bv. 2.");return}if(!g&&!s){stop("Vul minstens één waarde in.");return}if(!u.i.value){stop("Kies een uur.");return}
  if(!(x&&!x.ongeveer&&u.i.value===uur(r.start+x.m*60))){[-1,0,1].forEach(function(d){var q=new Date(P.plus(r.dag,d)+"T"+u.i.value)/1000;if(q>=r.start-10800&&q<=r.eind+21600)t=q});if(t===null){stop("Kies een uur van 3 uur voor tot 6 uur na je loop.");return}if(t>Date.now()/1000+600){stop("Dit uur ligt in de toekomst.");return}}
  var v=(g&&s&&g/s<3?"Weinig koolhydraten voor zoveel insuline: zijn de cijfers omgewisseld? ":"")+(s>=20||g>=250?"Dat is ongewoon veel. ":""),nu=[g,s,u.i.value].join();if(v&&zeker!==nu){zeker=nu;stop(v+"Je bewaart: "+hoeveel({kh:g,snel:s})+".");b.textContent="Ja, dit klopt";return}
  var o=x&&x.o||null,l=ivRegels(o,{kh:g,snel:s},t),n=wat.replace(/[;|=\s]+/g," ").trim().toLowerCase(),bij=o&&o.kh?o.kh[2]:t===null?Math.floor(o.snel[0]):t;if(g&&n&&n!==(x?x.wat.toLowerCase():""))l.push(ivTijd(bij)+";Wat;"+n+"|op="+ivTijd(Date.now()/1000));
  vorm=null;legUit();if(l.length)stuurInvoer(l);teken();zegKort("Bewaard. Het staat ook in je suikerapp.")});
 if(x){var w=knop("edw","Wis deze invoer",function(){if(!w.z){w.z=1;w.textContent="Zeker? Tik nog eens om te wissen";return}vorm=null;legUit();if(x.o)stuurInvoer(ivRegels(x.o,{},null));teken();zegKort("Gewist, ook in je suikerapp.")});f.append(w)}
 return f}
function fasen(r,l){var E=(r.eind-r.start)/60,weet=weetEten(r);[["Ervoor",function(x){return x.m<0}],["Tijdens",function(x){return x.m>=0&&x.m<=E}],["Erna",function(x){return x.m>E}]].forEach(function(q,n){var z=l.filter(q[1]),kh=z.reduce(function(s,x){return s+x.kh},0),sn=z.reduce(function(s,x){return s+x.snel},0);
  m.append(e("div","fase",e("h3","",q[0]),e("span","",z.length?hoeveel({kh:kh,snel:sn})+(n===1&&kh?", "+Math.round(perUur(r,l))+" g per uur":""):n===2&&Date.now()/1000<r.eind+3600?"":(n===2?r.bekend:weet)?"niets":"niet ingegeven")));
  z.forEach(function(x){var i=l.indexOf(x),kan=!!(x.o||x.oud),c=[e("i","",String(i+1)),e("span","",x.wat?hoofd(x.wat):x.kh?"Eten":"Insuline",e("small","",wanneer(x,r))),e("b","",hoeveel(x))],o=kan?knop("tl","",function(){vorm=vorm&&vorm.i===i?null:{id:r.id,i:i};teken()}):e("div","tl");c.forEach(function(y){o.append(y)});m.append(o);if(kan&&vorm&&vorm.id===r.id&&vorm.i===i)m.append(hapVorm(r,x))})});
 if(vorm&&vorm.id===r.id&&vorm.i===-1)m.append(hapVorm(r,null));else m.append(knop("link","+ Toevoegen",function(){vorm={id:r.id,i:-1};teken()}))
 if(r===runs[0]&&!l.some(function(x){return x.m>=0&&x.m<=E})&&!P.w(K,"onderweg:"+r.id)&&!vorm)m.append(knop("link","Niets genomen onderweg",function(){zet([{k:"onderweg:"+r.id,w:{eten:[],wanneer:1,zwaar:1}}])}))}
function loop(n){n=Math.max(0,n);var r=runs[n];$("terug").hidden=n<=0&&!sub;if(!r){m.append(e("p","","Nog geen loop."));return}titel(n>0?"Loop":"Laatste loop");var s=r.suiker||{},l=hapjes(r);
 function naar(i){vorm=null;ga("Loop",i>0?["run",runs[i].id]:null)}var vo=knop("","‹",function(){naar(n+1)}),na=knop("","›",function(){naar(n-1)});vo.disabled=n>=runs.length-1;na.disabled=n<=0;vo.setAttribute("aria-label","Vorige loop");na.setAttribute("aria-label","Volgende loop");
 m.append(e("div","mnd",vo,e("span","",voluit(r.dag),e("small","blok",uur(r.start)+" tot "+uur(r.eind))),na),e("div","drie",e("div","",e("b","",r.voorlopig?"—":k(r.km)),e("small","","km")),e("div","",e("b","",duur(r.sec).replace("u",":").replace(" min","")),e("small","",r.sec<3570?"min":"uur")),e("div","",e("b","",r.voorlopig?"—":P.tempo(r.sec/r.km)),e("small","","per km"))));
 if(r.voorlopig)m.append(e("p","sub","Rechtstreeks van je horloge. Afstand, tempo en hartslag volgen via Intervals."));
 var g=glucose(r,l);if(g)m.append(g);fasen(r,l);
 if(s.start||s.tijdens||s.erna)m.append(h2("Je suiker"));
 if(s.start)m.append(prij("Bij de start",r.actief?k(r.actief)+" E nog actief":"",String(s.start)));
 if(s.tijdens)m.append(prij("Tijdens","laagste tot hoogste",s.tijdens[0]+"–"+s.tijdens[1],"",s.tijdens[0]<70?"slecht":s.tijdens[1]<=180?"goed":""));
 if(s.erna)m.append(prij("Laagste erna","om "+uur(s.erna[1])+", "+duur(s.erna[1]-r.eind)+" later"+(s.tot?", gemeten tot je "+(s.tot[1]==="insuline"?"insuline":s.tot[1]):""),String(s.erna[0]),"",s.erna[0]<70?"slecht":"goed"));
 if(r.dag>=P.START)m.append(naLoop(r));
 var a=lijn(r,1,"gl",true),b=lijn(r,2,"hl");if(a)m.append(h2("Tempo"),a);if(b)m.append(h2("Hartslag"),b);
 if(r.z2)m.append(prij("Tempo in zone 2",Math.round(r.z2.min)+" min in zone 2",P.tempo(r.z2.tempo),"per km"));
 if(r.mt)m.append(prij("Tempo op marathonhartslag",Math.round(r.mt.min)+" min op "+P.HS.tempo,P.tempo(r.mt.tempo),"per km"));
 if(r.helft)m.append(prij("Tweede helft",P.tempo(r.helft[0].tempo)+" bij "+r.helft[0].hs+", daarna "+P.tempo(r.helft[1].tempo)+" bij "+r.helft[1].hs,k(Math.abs(r.verschil))+"%",r.verschil>=0?"trager":"sneller"));
 // oefenen: hoeveel je at op je lange lopen en wat je suiker deed
 var lang=runs.filter(function(x){return!x.voorlopig&&x.km>=10&&weetEten(x)}).slice(0,6);if(lang.length){m.append(h2("Oefenen voor Hannover"),e("small","","Je lange lopen: koolhydraten per uur en je laagste suiker."));lang.forEach(function(x){var q=x.suiker||{},w=[q.tijdens&&q.tijdens[0],q.erna&&q.erna[0]].filter(Boolean),la=w.length?Math.min.apply(null,w):null;
  m.append(rijtje(kmT(x)+" km",Math.round(perUur(x,hapjes(x)))+" g per uur",(+x.dag.slice(8))+" "+MND[+x.dag.slice(5,7)-1],la===null?"—":"laagst "+la,la===null?"grijs":la<70?"slecht":"goed",x===r?null:function(){naar(runs.indexOf(x))}))})}
 if(runs.length>1){m.append(h2("Andere lopen"));runs.forEach(function(x,i){if(x!==r)m.append(rijtje(P.datum(x.dag),kmT(x)+" km",x.voorlopig?duur(x.sec):P.tempo(x.sec/x.km)+" per km"+(x.hs?", hartslag "+Math.round(x.hs):""),"Bekijk","",function(){naar(i)}))})}}
// ---- Suiker ----
var filter=0;TAB.Suiker=function(){var l=runs.filter(function(r){var q=(r.eind-r.start)/60;return r.suiker.erna&&(filter===0||(filter===1?q<=45:q>45))}),laag=l.filter(function(r){return r.suiker.erna[0]<70}).length,td=l.filter(function(r){return r.suiker.tijdens&&r.suiker.tijdens[0]<70}).length;
 m.append(kies(["Alle","Tot 45 min","Langer"],filter,function(i){filter=i;teken()}));if(!l.length){m.append(e("p","sub","Nog geen loop."));return}
 m.append(e("div","score",e("b","",laag+" van "+l.length)),e("p","","zakte je daarna onder 70"),e("p","sub",td?"Tijdens het lopen: "+td+" keer onder 70":"Tijdens het lopen: nooit onder 70"));
 m.append(e("div","tab kop",e("span","","Loop"),e("span","","Start"),e("span","","Laagst tijdens"),e("span","","Laagst erna")));
 l.forEach(function(r){var s=r.suiker,q=eten(r),b=knop("tab","",function(){ga("Loop",["run",r.id])});b.append(e("span","",P.datum(r.dag)+" ",e("small","",kmT(r)+" km")),e("span","",String(s.start||"—")),e("span",s.tijdens&&s.tijdens[0]<70?"slecht":"",s.tijdens?String(s.tijdens[0]):"—"),e("span",s.erna[0]<70?"slecht":"",String(s.erna[0])),e("small","eet",q.length?q.map(function(x){return x.t}).join(". "):r.voor?"niets vooraf":"niet ingegeven"));m.append(b)});
 // wat werkte: enkel lopen waarvan het eten bekend is, per duur en vanaf 3 keer
 m.append(h2("Wat werkte voor de start"));[["Tot 45 min",0,45],["Langer dan 45 min",45,1e4]].forEach(function(c){var z=runs.filter(function(r){var q=(r.eind-r.start)/60;return r.voor&&r.suiker.erna&&r.suiker.tijdens&&q>c[1]&&q<=c[2]});if(filter===1&&c[1]||filter===2&&!c[1])return;
  if(z.length<3){m.append(rijtje(null,c[0],"nog "+(3-z.length)+" "+(3-z.length===1?"loop":"lopen")+" nodig","","grijs"));return}
  var ok=z.filter(function(r){return r.suiker.tijdens[0]>=70&&r.suiker.erna[0]>=70});m.append(rijtje(null,c[0],ok.length+" van "+z.length+" zonder laag","",""));ok.slice(0,4).forEach(function(r){var g=0,s=0;r.voor.forEach(function(x){g+=x.kh||0;s+=x.snel||0});m.append(rijtje(P.datum(r.dag),k(g)+" g, "+k(s)+" E","start "+r.suiker.start+", laagst "+Math.min(r.suiker.tijdens[0],r.suiker.erna[0]),k(r.km)+" km","goed"))})})};
// ---- Conditie ----
// Tempo op marathonhartslag: dit seizoen tegenover vorig jaar, met de lijn naar het doel. x is weken voor de marathon.
function doelgrafiek(M){var B=350,H=180,nu=M.punten,l=nu[nu.length-1],al=M.vorig.concat(nu),y1=Math.min(290,Math.min.apply(null,al.map(function(p){return p[1]}))-8),y2=Math.max.apply(null,al.map(function(p){return p[1]}))+12,X=function(q){return 34+(21.5-q)*(B-48)/21.5},Y=function(s){return 20+(s-y1)*136/(y2-y1)};
 var pad=function(l){return l.map(function(p,i){return(i?"L":"M")+X(p[0]).toFixed(1)+" "+Y(p[1]).toFixed(1)}).join("")},u="",s=Math.ceil(y1/15)*15;for(;s<=y2;s+=15)u+='<line x1="34" x2="'+(B-14)+'" y1="'+Y(s)+'" y2="'+Y(s)+'" class="ln"/>'+tx(0,Y(s)+4,P.tempo(s));
 u+='<path d="'+pad(M.vorig)+'" class="vj"/>'+M.vorig.map(function(p){return'<circle cx="'+X(p[0])+'" cy="'+Y(p[1])+'" r="3" class="vjp"/>'}).join("")+'<path d="'+pad([l,[0,299]])+'" class="dl"/><path d="'+pad(nu)+'" class="gl"/>'+nu.map(function(p,i){return'<circle cx="'+X(p[0])+'" cy="'+Y(p[1])+'" r="'+(i===nu.length-1?6:3.5)+'" class="p"/>'}).join("")+'<circle cx="'+X(0)+'" cy="'+Y(299)+'" r="6" class="dp"/>';
 var laag=M.vorig.reduce(function(a,b){return b[1]>a[1]?b:a});u+=tx(Math.min(X(l[0])-2,B-54),Y(l[1])+21,"nu "+P.tempo(l[1]),"t","start")+tx(X(0)+4,Y(299)-11,"doel 4:59","t","end")+tx(X(laag[0]),Y(laag[1])+19,"vorig jaar","","middle")+[20,15,10,5].map(function(q){return tx(X(q),H-4,q+" weken","","middle")}).join("")+tx(X(0)+8,H-4,"start","","end");return svg(B,H,u)}
function gent(){var h=plan.filter(function(t){return t.soort==="h"})[0];if(!h||h.weg)return;m.append(h2("Halve van Gent, 21 maart"));if(h.run){m.append(prij(duur(h.run.sec),mt()>299?"goed voor "+duur(mt()*42.195)+" in Hannover":"3u30 blijft het doel",P.tempo(mt()),"per km",mt()>299?"":"goed"));return}
 m.append(rijtje(null,"1u38 of sneller","","3u30 blijft het doel","goed"),rijtje(null,"rond 1u41","","mik op 3u37","grijs"),rijtje(null,"rond 1u45","","mik op 3u45","grijs"))}
TAB.Conditie=function(){var c=D.conditie,d=c.deel,M=c.marathon;
 if(M&&M.punten.length){var l=M.punten[M.punten.length-1];m.append(e("div","groot",e("b","",P.tempo(l[1])),e("span","","per km op marathonhartslag")),e("p","sub","Doel 4:59 bij hartslag "+P.HS.tempo+(P.tussen(l[2],vandaag())>14?", laatst gemeten op "+P.datum(l[2]):"")),doelgrafiek(M))}
 gent();m.append(h2("Conditiescore"));m.append(e("div","score",e("b","",String(c.score)),e("span","","van 100")),e("p","sub","100 = klaar voor 3u30 in Hannover"),balk(c.score/100));
 var pt=(c.verloop||[]).concat([[vandaag(),c.score]]);if(pt.length>2){var B=350,n=pt.length,X=function(i){return 14+i*(B-28)/Math.max(1,n-1)},lo=Math.min.apply(null,pt.map(function(p){return p[1]}))-5,hi=Math.max.apply(null,pt.map(function(p){return p[1]}))+5,Y=function(v){return 16+(hi-v)*70/(hi-lo)};
  m.append(svg(B,112,'<path class="gl" d="M'+pt.map(function(p,i){return X(i).toFixed(1)+" "+Y(p[1]).toFixed(1)}).join("L")+'"/>'+pt.map(function(p,i){return i===0||i===n-1?'<circle class="p" r="5" cx="'+X(i)+'" cy="'+Y(p[1])+'"/>'+tx(X(i),Y(p[1])-9,p[1],"t",i?"end":"start")+tx(X(i),108,P.datum(p[0]),"",i?"end":"start"):""}).join("")))}
 [["tempo","Tempo in zone 2",function(x){return"nu "+P.tempo(x.nu)+" per km, doel 5:35"}],["basis","Basisconditie",function(x){return"lopen, fietsen en padel samen, nu "+x.nu+", doel 40"}],["lang","Langste loop",function(x){return"nu "+k(x.nu)+" km, doel 26 km"}],["uithouding","Uithouding",function(x){return"tweede helft "+k(Math.max(0,x.nu))+"% trager, doel 5%"}]].forEach(function(q){var x=d[q[0]];m.append(x?e("div","deel",e("div","",e("span","",q[1]),e("b","",String(x.score))),balk(x.score/100),e("small","",q[2](x))):e("div","deel",e("div","",e("span","",q[1]),e("b","","—")),e("small","","nog geen meting")))});
 var v=vandaag(),w=[],ma=P.maandag(v);for(var i=4;i>=0;i--){var a=P.plus(ma,-7*i),b=P.plus(a,7);w.push([a,runs.filter(function(r){return r.dag>=a&&r.dag<b}).reduce(function(s,r){return s+r.km},0)])}var mx=Math.max(10,Math.max.apply(null,w.map(function(x){return x[1]})));
 m.append(h2("Kilometer per week"),svg(350,108,w.map(function(x,i){var h=70*x[1]/mx;return'<rect x="'+(i*70+10)+'" width="50" y="'+(88-h)+'" height="'+h+'" class="bar'+(i===4?" nu":"")+'"/>'+tx(i*70+35,82-h,k(x[1]),"t","middle")+tx(i*70+35,103,P.datum(x[0]),"","middle")}).join("")));
 var l=D.act.filter(function(a){return P.tussen(a.dag,v)<7});if(l.length){m.append(h2("Wat telde mee, 7 dagen"));l.forEach(function(a){m.append(rijtje(P.kort(a.dag),a.sport,a.min+" min",a.belasting+" punten",a.sport==="Gym"?"grijs":"goed"))})}
 m.append(h2("Je zones"),rijtje(null,"Rustig en lange loop","zone 2","onder 160","grijs"),rijtje(null,"Marathontempo","",P.HS.tempo,"grijs"),rijtje(null,"Drempel","",P.HS.drempel,"grijs"),rijtje(null,"Intervallen","op tempo lopen, je hartslag loopt achter","vanaf 188","grijs"))};
// ---- start ----
(async function(){sleutel=await lees("sleutel")||null;token=await lees("token")||null;rij=(await lees("rij")||[]);invoer=(await lees("invoer")||[]);vraagS=await lees("vraag")||null;await starten();stuur();invoerWeg()})();
setInterval(function(){if(!document.hidden&&sleutel&&!bijwerk)haal()},3e5);
})();
