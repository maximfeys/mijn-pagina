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
function reken(){K=P.keuzes((D.events||[]).concat(rij));runs=P.voorlopig(K,D.lopen.map(function(r){r.dag=iso(lok(r.start));return r}),rustig());fietsen=(D.ritten||[]).map(function(r){r.fiets=true;r.dag=iso(lok(r.start));return r});D.act.forEach(function(a){a.dag=iso(lok(a.start))});plan=P.maak(K,runs,D.act)}
// Afstand met een golfje zolang alleen het horloge de loop kent.
var fietsen=[],sport=null; // sport: 0 lopen, 1 fietsen; null is wat je laatst deed
function snelheid(s){return s?k(Math.round(36000/s)/10):"—"} // van seconden per km naar km per uur
function gang(r,s){return r.fiets?snelheid(s):P.tempo(s)}
function kmT(r){return r.fiets&&!r.km?duur(r.sec):(r.voorlopig?"± ":"")+k(r.km)}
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
function neem(p,d){if(!D||(d.status||{}).commit!==(D.status||{}).commit){gelezen=false;nieuwe=[]}pak=p;D=d;tijd=D.gemaakt;
 rij=rij.filter(function(x){return!x.klaar||!(D.events||[]).some(function(y){return y.k===x.k&&y.op>=x.op})});invoer=invoer.filter(function(x){return!x.klaar||tijd<=x.op/1000+20&&Date.now()-x.op<864e5});reken()}
function toon(p,d){neem(p,d);$("slot").hidden=true;document.querySelector("nav").hidden=false;toestand();ververst();nieuweHalen()}
// Je iPhone bewaart de app zelf (sw.js). Neemt een nieuwe versie het over, dan laadt de app zich opnieuw, zodat app en gegevens bij elkaar passen.
var nieuw=false;
if("serviceWorker"in navigator){var had=!!navigator.serviceWorker.controller,sw=null;navigator.serviceWorker.addEventListener("controllerchange",function(){if(had){nieuw=true;herlaad()}had=true});
 navigator.serviceWorker.register("sw.js",{updateViaCache:"none"}).then(function(r){sw=r}).catch(function(){});
 document.addEventListener("visibilitychange",function(){if(!document.hidden&&sw)sw.update().catch(function(){});if(!document.hidden)herlaad()});setInterval(herlaad,30000)}
function herlaad(){if(!nieuw||sub||klok||vorm||sleep)return;try{if(Date.now()-(+sessionStorage.getItem("herladen")||0)<60000)return;sessionStorage.setItem("herladen",Date.now());sessionStorage.setItem("tab",tab)}catch(x){return}location.reload()}
// Wat er na de laatste berekening bijkwam: ook van je horloge, Siri of je suikerapp. Zolang dat niet gelezen is, toont de app geen glucose of actieve insuline.
var nieuwe=[],nieuweNr=0,gelezen=false,weg0=0;
async function nieuweHalen(){var c=D&&D.status&&D.status.commit;if(!token||!sleutel||!c||document.hidden)return;var nr=++nieuweNr,h={headers:kop(),cache:"no-store"},l=[],ok=false;
 try{var a=await fetch(MAP+"/compare/"+c+"...main",h);if(!a.ok)throw 0;var j=await a.json(),u=Suiker.versUit(j);
  l=u.l.concat(await Promise.all(u.haal.map(async function(n){var r=await fetch(MAP+"/contents/invoer/"+n+"?ref=main",h);if(!r.ok)throw 0;return Suiker.versRij(n,new TextDecoder().decode(bytes((await r.json()).content.replace(/\s/g,""))))})));
  // iets ongedaan gemaakt in je suikerapp: het pakket telt het nog mee, dus wachten op de volgende berekening
  ok=!j.files.some(function(f){return/^invoer\/[^\/]+\.txt$/.test(f.filename)&&f.status==="removed"})}catch(x){}
 if(nr!==nieuweNr)return;nieuwe=l;gelezen=ok;nuTonen()}
document.addEventListener("visibilitychange",function(){if(document.hidden){weg0=Date.now();return}if(Date.now()-weg0>3e4){gelezen=false;nuTonen()}nieuweHalen()});
setInterval(function(){nuTonen();if(document.hidden||!sleutel||tab!=="Plan"||sub||bijwerk)return;haal();nieuweHalen()},60000);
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
function vraagCode(t){zeg(t);$("slot").hidden=false;document.querySelector("nav").hidden=true;m.textContent="";held({});$("aftel").hidden=true;$("terug").hidden=true;$("titel").textContent="Hannover"}
$("slot").addEventListener("submit",async function(ev){ev.preventDefault();var c=$("code").value.trim().split(".");
 if(c.length!==2||!/^[0-9a-f]{64}$/.test(c[0])||!/^github_pat_\w{20,}$/.test(c[1])){zeg("Dat is niet de code uit je suikerapp.");return}
 var s=await crypto.subtle.importKey("raw",Uint8Array.from(c[0].match(/../g),function(h){return parseInt(h,16)}),"AES-GCM",false,["decrypt"]),d,p=pak;
 try{if(!p){var r=await fetch("data.json?"+Date.now(),{cache:"no-store"});p=await r.json()}}catch(x){zeg("Geen verbinding.");return}
 try{d=await open(p,s)}catch(x){zeg("Deze code past niet bij je gegevens.");return}
 sleutel=s;neem(p,d);bewaar("pak",p);token=c[1];codeFout=false;$("code").value="";await bewaar("sleutel",s);await bewaar("token",token);zeg("");$("slot").hidden=true;document.querySelector("nav").hidden=false;toestand();teken();nieuweHalen()});
var bijwerk="";
// Kent de app van je laatste training enkel het begin en einde? Dan vraagt ze zelf nieuwe cijfers aan zolang je kijkt: om de vijf minuten, hoogstens vijf keer per training.
var gevolgd={};function volgOp(){var r=[runs[0],fietsen[0]].filter(function(x){return x&&x.voorlopig&&Date.now()/1000-x.eind<10800})[0],g=r&&(gevolgd[r.id]=gevolgd[r.id]||{n:0,op:0});if(!r||bijwerk||document.hidden||!token||!navigator.onLine||g.n>=5||Date.now()-g.op<3e5||Date.now()/1000-tijd<240)return;g.n++;g.op=Date.now();vers("stil")}
setInterval(function(){if(D&&sleutel)volgOp()},20000);
async function vers(hoe){if(bijwerk)return;var stil=hoe==="stil";bijwerk="Bezig, dit duurt 1 à 2 minuten";ververst();var oud=tijd;await stuur();
 try{var u=MAP+"/contents/invoer/ververs.md",g=await fetch(u+"?ref=main",{headers:kop(),cache:"no-store"}),b={message:"ververs",branch:"main",content:btoa(new Date().toISOString()+"\n")};if(g.ok)b.sha=(await g.json()).sha;else if(g.status!==404)throw 0;
  var a=await fetch(u,{method:"PUT",headers:kop(),body:JSON.stringify(b)});if(!a.ok)throw 0;if(!vraagS||vraagS.stand!==oud){vraagS={stand:oud,tijd:Date.now()};bewaar("vraag",vraagS)}
  for(var i=0;i<30&&tijd===oud;i++){await new Promise(function(o){setTimeout(o,8000)});await haal()}
  bijwerk="";if(tijd===oud&&!stil)zegKort("Het duurt langer dan anders. Kijk straks nog eens.");
 }catch(x){bijwerk="";if(!stil)zegKort("Ophalen lukte niet. Kijk je verbinding na.")}ververst()}
// ---- Het grote beeld bovenaan ----
// q: {kl: kleur van je training, beeld: tekening, half: laag beeld, groot, klein, tweede, onder, zij: cijfers onder elkaar, knop: [label, functie] voor het hele beeld}
function held(q){var h=$("held"),c=$("cijf");if(q.kl)document.body.dataset.kl=q.kl;else delete document.body.dataset.kl;h.className=q.beeld?q.half?"half":"beeld":"";$("tek").innerHTML=q.beeld||"";c.textContent="";$("naast").textContent="";$("tekk").hidden=!q.knop;if(q.knop){$("tekk").setAttribute("aria-label",q.knop[0]);$("tekk").onclick=q.knop[1]}
 if(q.groot!==undefined){var z=e("div",q.zij?"zij":"",e("div","hg0"+(String(q.groot).length>4?" kl":""),String(q.groot),q.zij?null:regels("small",q.klein)));if(q.score)z.firstChild.replaceChild(e("span","sc "+q.score,String(q.groot)),z.firstChild.firstChild);if(q.zij)z.append(regels("small",q.klein));if(q.tweede)z.append(e("b","",q.tweede),regels("i",q.onder||""));c.append(z)}kleurBalk()}
function regels(t,x){var n=e(t);String(x).split("|").forEach(function(y,i){if(i)n.append(e("br"));n.append(y)});return n}
// De balk met het uur bovenaan je iPhone krijgt de kleur van het beeld.
function kleurBalk(){var k=getComputedStyle($("held")).backgroundColor;Array.prototype.forEach.call(document.querySelectorAll("meta[name=theme-color]"),function(x){x.content=k})}
matchMedia("(prefers-color-scheme:dark)").addEventListener("change",kleurBalk);
// Alles wat een pagina onder elkaar zet, komt per titel samen in een kaart.
function kaarten(){var c=null;Array.from(m.children).forEach(function(n){var t=n.tagName,l=n.classList;
 if(l.contains("k")||l.contains("blok2")||l.contains("vol")||l.contains("gymoef")){c=null;return}
 var kop_=t==="H2"&&!l.contains("mid")||l.contains("kop2")||l.contains("mnd")||l.contains("ringen")||l.contains("ring")||t==="DIV"&&n.firstElementChild&&n.firstElementChild.tagName==="H2";
 if(!kop_&&!c){if(l.contains("kies"))return;if(/^(P|SMALL|BUTTON)$/.test(t)&&!l.contains("dag")&&!l.contains("baan")){n.classList.add("los");return}}
 if(kop_||!c){c=e("section","k");m.insertBefore(c,n)}c.append(n)})}
// Welk beeld hoort bij een training?
function soortKleur(t){return!t?"rustig":t.soort==="l"||/[hm]/.test(t.soort)?"lang":/[dtf]/.test(t.soort)?"drempel":"rustig"}
function soortNaam(t){return t.soort==="h"?"halve van Gent":t.soort==="m"?"marathon":t.fiets==="f"?"op de fiets":t.soort==="l"?"lange loop":t.soort==="d"?"drempel":t.soort==="t"?"tempo":t.soort==="f"?"speelse loop":"rustige loop"}
function heldTraining(t){var q=soortKleur(t),tot="hartslag tot "+P.grens("lopen",2)[1],x=t.x,b=t.fiets==="f"?t.rit.blok:null,n=b?b[0]:t.soort==="d"||t.soort==="t"?x[0]:t.soort==="f"?x:0;
 var g=t.fiets==="f"?[P.uurmin(t.rit.min),wat(t)]:t.soort==="d"?[x[0]+" x "+x[1],"minuten|"+P.HS.drempel]:t.soort==="t"?[x[0]+" x "+k(x[1]),"kilometer|"+P.HS.tempo]:t.soort==="f"?[x+" x 1","minuut vlot|op gevoel"]:t.soort==="l"?[k(t.km),"kilometer|"+(x&&x.mp?wat(t):"rustig in zone 2")]:[k(t.km),"kilometer|"+(/[hm]/.test(t.soort)?"":tot)];
 held({kl:q,beeld:q==="lang"?Beeld.weg():q==="drempel"?Beeld.blokken(n||4):Beeld.golf(),groot:g[0],klein:g[1]})}
// ---- navigatie ----
try{var vorigeTab=sessionStorage.getItem("tab");sessionStorage.removeItem("tab");if(["Kalender","Loop","Suiker","Conditie"].indexOf(vorigeTab)>=0)tab=vorigeTab}catch(x){}
function ga(t,s){stop();vorm=null;eetOpen=false;verzetten=null;tab=t;sub=s||null;teken();scrollTo(0,0);herlaad()}
$("aftel").addEventListener("click",function(){ga("Plan",["weg"])});
$("terug").addEventListener("click",function(){ga(tab)});
document.querySelector("nav").addEventListener("click",function(x){var b=x.target.closest("button");if(b)ga(b.dataset.t)});
var x0=null,y0=0;document.addEventListener("touchstart",function(x){var t=x.touches[0];x0=x.touches.length===1&&D&&!sub&&t.clientX>24&&t.clientX<innerWidth-24&&!/INPUT/.test(x.target.tagName)&&!x.target.closest(".graf")?t.clientX:null;y0=t.clientY},{passive:true});
document.addEventListener("touchend",function(x){if(x0===null)return;var t=x.changedTouches[0],dx=t.clientX-x0,dy=t.clientY-y0,l=["Plan","Kalender","Loop","Suiker","Conditie"],i=l.indexOf(tab)+(dx<0?1:-1);x0=null;if(Math.abs(dx)>60&&Math.abs(dy)<Math.abs(dx)*.6&&l[i])ga(l[i])},{passive:true});
function teken(){if(!D||!sleutel)return;m.textContent="";$("terug").hidden=!sub;$("aftel").hidden=true;$("titel").textContent=tab;held({});
 Array.prototype.forEach.call(document.querySelectorAll("nav button"),function(b){b.classList.toggle("aan",b.dataset.t===tab)});
 var f=sub?SUB[sub[0]]:TAB[tab];f.apply(null,sub?sub.slice(1):[]);kaarten()}
// Nieuwe gegevens tekenen niet over een lopende timer of een half ingevuld formulier.
function gymOpen(){return!!sub&&sub[0]==="gym"}
function ververst(){if(!klok&&!vorm&&!sleep&&!gymOpen())teken()}
function titel(t){$("titel").textContent=t}
// ---- Plan ----
function gedaanTekst(r){return kmT(r)+" km, "+duur(r.sec)+(r.hs?", hartslag "+Math.round(r.hs):"")}
function schatting(t){if(t.fiets==="f")return t.rit.min*60;var z=t.soort==="h"||t.soort==="m"?0:t.km*rustig();if(t.fiets)return z+t.rit.min*60;if(t.soort==="l"&&t.x&&t.x.mp)z-=t.x.mp*Math.max(0,rustig()-mt());return t.soort==="t"||t.soort==="d"?z*.94:z}
function mt(){return P.marathontempo(plan)}
function wat(t){var b=t.fiets==="f"&&t.rit.blok;return t.fiets==="f"?(b&&P.HS.fiets[b[2]]?"blokken op hartslag "+P.HS.fiets[b[2]]:"hartslag "+P.HS.fiets.rustig):t.fiets?"zone 2":t.soort==="t"?"zone 3, hartslag "+P.HS.tempo:t.soort==="d"?"zone 4, hartslag "+P.HS.drempel:t.soort==="l"&&t.x&&t.x.mp?(t.x.n>1?t.x.n+" x "+k(t.x.mp/t.x.n):"laatste "+k(t.x.mp))+" km op marathontempo":t.soort==="f"?t.x+" keer 1 minuut vlot":t.soort==="h"?"zondag 13:30":t.soort==="m"?"zondag 10:00":"zone 2"}
function trein(t,metDag){var v=vandaag(),s=t.run?gedaanTekst(t.run):t.klaar?"op de fiets, "+duur(t.klaar.min*60)+(P.ritscore(t.klaar,t)?", score "+P.ritscore(t.klaar,t).score:""):wat(t)+(schatting(t)?", ongeveer "+duur(schatting(t)):"");
 var o=rijtje(metDag?P.kort(t.run?t.run.dag:t.dag):null,t.naam,s,P.gedaan(t)?"Klaar":t.weg?"Vervalt":t.dag<v?(t.fiets==="f"?"Niet gedaan":"Niet gelopen"):t.dag===v?"Start":"Bekijk",P.gedaan(t)?"goed":t.weg||t.dag<v?"grijs":"",function(){t.run?ga("Loop",["run",t.run.id]):ga(tab==="Kalender"?tab:"Plan",["training",t.id])});if(t.weg)o.classList.add("weg");return o}
function rol(r){var af=P.w(K,"rol:"+r.id),oud=P.tussen(r.dag,vandaag())>1;return rijtje(P.kort(r.dag),"Rollen en rekken",af||oud?"":"8 minuten",af?"Klaar":oud?"Vink af":"Start",af?"goed":"",af?null:function(){if(oud)zet([{k:"rol:"+r.id,w:true}]);else ga("Plan",["rollen",r.id])})}
var TAB={},SUB={};
// De eerste pagina verandert mee met je dag. Welke van de drie het is, kiest plan.js.
TAB.Plan=function(){var v=vandaag(),dagen=P.tussen(v,P.RACE),x=P.eerste(K,plan,runs,v),G=P.gymAlles(plan,K,v).filter(function(g){return g.dag===v&&!g.af})[0],w=P.weken(plan,runs,v),nu=w.filter(function(q){return q.nu})[0];
 var ritten=plan.filter(function(t){return t.klaar&&t.dag===v}),vs=P.voorstel(D,K,plan,v),dag=VOL[P.weekdag(v)],af=$("aftel");
 if(x.soort==="voor"){heldTraining(x.t);titel(dag+", "+soortNaam(x.t))}
 else if(G&&x.soort==="rust"){held({kl:"gym",beeld:Beeld.schijf(),groot:gymSoort(G.t),klein:gymKlein(G.t,P.GYM[G.t][1].length+" oefeningen")});titel(dag+", gym")}
 else{heldHannover(w,dagen);titel(voluit(v))}
 if(document.body.dataset.kl&&dagen>=0){af.hidden=false;af.textContent=dagen===1?"nog 1 dag":dagen?"nog "+dagen+" dagen":"Hannover"}
 ringen(w,v);eetVak(v);if(x.soort==="voor")m.append(trainblok(x.t));if(x.soort==="na")m.append(naBlok(x.r));
 ritten.forEach(function(t){var s=P.ritscore(t.klaar,t);m.append(e("div","vol",t.naam+" gedaan",e("small","",duur(t.klaar.min*60)+(s?", score "+s.score:""))))});
 gymVak(v);kineVak(v);kortVak(v);
 if(x.soort!=="na"&&x.vragen.length){m.append(h2("Even invullen"));if(x.soort==="rust")m.append(e("p","sub","Elke ochtend, ook als je niet loopt. Zo weet de app of je plan nog past."));vraagTonen(x.vragen)}
 if(vs)m.append(voorstel(vs));
 if(x.soort==="voor")voorVertrek(x);
 if(x.soort==="na"){nuNog(x.r);m.append(h2("Je suiker"),nuVak());var min=P.duurmin(x.r),z=P.laagstna(P.zoals(runs,min,x.r),min);if(z)m.append(e("p","sub onder",z));if(x.t)m.append(h2("Straks nog"),trein(x.t,false))}
 if(nu)weekVak(nu,v,x.volgende);
 var R=runs.filter(function(r){return scoreVan(r)})[0],S=R&&scoreVan(R),RT=fietsen[0]&&P.tussen(fietsen[0].dag,v)<=14?fietsen[0]:null,SR=RT&&scoreVan(RT);
 m.append(h2("Verder"),R?rijtje(null,"Laatste loop",kmT(R)+" km, "+P.kort(R.dag),String(S.score),"cijf "+kleur(S.score),function(){ga("Loop",["run",R.id])}):"",RT?rijtje(null,"Laatste rit",(RT.km?k(RT.km)+" km, ":duur(RT.sec)+", ")+P.kort(RT.dag),SR?String(SR.score):"Bekijk",SR?"cijf "+kleur(SR.score):"",function(){ga("Loop",["rit",RT.id])}):"",kineOp(v)?"":rijtje(null,"Kiné-oefeningen","vandaag niet gepland","Bekijk","",function(){ga("Plan",["kine",v])}),rijtje(null,"Hoe staat je plan ervoor?","elke maandag en donderdag","Bekijk","",function(){ga("Plan",["sturen"])}),rijtje(null,"Je gymprogressie","per oefening","Bekijk","",function(){ga("Plan",["gymvooruit"])}),rijtje(null,"Weg naar Hannover","alle weken en mijlpalen","Bekijk","",function(){ga("Plan",["weg"])}),knop("kn2",bijwerk||"Haal mijn gegevens op",vers),e("small","",bijgewerkt()))};
// Het parcours kleurt mee: zoveel van je trainingskilometers, zover sta je in Hannover.
function gelopen(){return runs.filter(function(r){return r.dag>=P.START&&r.dag<P.RACE}).reduce(function(s,r){return s+r.km},0)}
function heldHannover(w,dagen){var km=gelopen(),d=Math.max(1,doelKm(w)),deel=Math.min(1,km/d);held({beeld:Beeld.parcours(deel),zij:true,groot:Math.max(0,dagen),klein:(dagen===1?"dag":"dagen")+" tot|Hannover",tweede:"km "+Math.floor(deel*42.195),onder:"zo ver sta je|met "+Math.round(km)+" van|"+Math.round(d)+" km training",knop:["Weg naar Hannover",function(){ga("Plan",["weg"])}]})}
function ring(deel,getal,naam,f,kl){var c=2*Math.PI*31,b=knop("rng"+(kl?" "+kl:""),"",f);b.append(svg(76,76,'<circle cx="38" cy="38" r="31"/>'+(deel>0?'<circle cx="38" cy="38" r="31" class="rv" stroke-dasharray="'+(c*Math.min(1,deel)).toFixed(1)+" "+c.toFixed(1)+'" transform="rotate(-90 38 38)"/>':"")),e("b","",getal),e("small","",naam));return b}
// Koolhydraten van vandaag tegenover je richtgetal, dat meeverandert met je plan.
function gegetenOp(v){var S=D.zet||[],l=D.eet.slice();invoer.concat(nieuwe.filter(function(r){return!invoer.some(function(i){return i.naam===r.naam})})).forEach(function(i){i.regels.split("\n").forEach(function(q){var d=q.split(";"),t=Math.floor(Date.parse(d[0])/1000),n=d[1]===ivSoort.kh?Number(d[2].replace(",",".")):0;if(n>0&&!l.some(function(x){return Math.abs(x[0]-t)<2&&x[1]===n}))l.push([t,n])})});
 return ivToepas("kh",l,S,ivZet(S,invoer.concat(nieuwe))).reduce(function(s,x){return iso(lok(x[0]))===v?s+x[1]:s},0)}
function eetVak(v){if(!D.eet)return;P.zetGewicht(D.gewicht,v);var q=P.dagdoel(plan,K,runs,D.act,v),g=Math.round(gegetenOp(v)),u=e("u",P.eetkleur(g,q.kh,new Date().getHours())),b=e("i","",u);u.style.width=Math.min(100,g/q.kh*100)+"%";m.append(e("section","blok2 richt",e("p","",e("span","","Eten vandaag"),e("b","",g+" van ± "+q.kh+" g")),b,e("small","",q.wat+", in totaal ongeveer "+q.kcal+" kcal")))}
function ringen(w,v){var H=P.herstel(D.herstel,K,v),s=P.w(K,"scheen:"+v),d=e("div","ringen"),km=gelopen(),doel_=doelKm(w),her=function(){ga("Plan",["herstel"])};
 d.append(ring((H.score||0)/100,H.score===null?"—":String(H.score),"Herstel",her,H.score===null?"":kleur(H.score)),ring(D.conditie.score/100,String(D.conditie.score),"Conditie",function(){ga("Conditie")},kleurC(D.conditie.score)),ring(km/doel_,String(Math.round(km)),"van "+Math.round(doel_)+" km",function(){ga("Plan",["weg"])}));m.append(d);
 if(s>0)m.append(rijtje(null,"Schenen","vanochtend",["Niets","Beetje","Pijn"][s],["goed","matig","slecht"][s],her));laagVannacht()}
function bijgewerkt(){var s=D.status||{};return(s.trainingen?"Trainingen "+sindsUur(s.trainingen)+" · ":"")+"GitHub "+sindsUur(tijd)+(offline?" · geen verbinding":"")}
function trainblok(t){var z=schatting(t),w=t.fiets==="f"?wat(t):t.soort==="d"||t.soort==="t"?stappen(t)[0][0]+", dan je blokken":wat(t),b=knop("volg","",function(){ga("Plan",["training",t.id])});
 b.append(e("b","",t.naam),e("small","",w+(z?", ongeveer "+duur(z):"")));var h=knop("kn","Horloge",function(){horloge(t)});h.setAttribute("aria-label","Naar Apple Watch");return e("section","blok2",e("div","rijk",b,h))}
function vraagTonen(l){l.forEach(function(y){if(y[0]==="slaap")m.append(e("h3","vraag",y[2]),slaapveld(y[1]));else m.append(e("h3","vraag",y[2]),kies(y[0]==="gevoel"?P.GEVOEL:["Niets","Beetje","Pijn"],-1,function(i){zet([{k:y[0]+":"+y[1],w:i}])}))})}
function laagVannacht(){var h=D.herstel,l=h&&h.dag===vandaag()&&h.laag;if(l)m.append(rijtje(null,"Laag vannacht","om "+uur(l[1]),String(l[0]),"cijf slecht"))}
function tegel(n,w,c,onder,f){var q=[e("small","",n),e("b",c||"",w),onder?e("small","",onder):null],d=f?knop("","",f):e("div","");q.forEach(function(x){if(x)d.append(x)});return d}
// Glucose en actieve insuline van dit moment, berekend zoals in de suikerapp.
function nuVak(){var d=e("div","twee"),q=Suiker.nu(D.nu,D.zet,invoer,nieuwe,gelezen,Date.now()/1000,{zet:ivZet,toepas:ivToepas});d.id="nuvak";
 d.append(tegel("Glucose"+(q.g?" om "+uur(q.g[0]):""),q.g?q.g[1]<40?"LAAG":q.g[1]>400?"HOOG":String(q.g[1]):"—","",q.gred),tegel("Actieve insuline",q.e===null?"—":q.e.toFixed(1).replace(".",",")+" E","",q.ered));return d}
function nuTonen(){var o=$("nuvak");if(!o||!D||!sleutel)return;o.replaceWith(nuVak())}
function voorVertrek(x){m.append(h2("Voor je vertrekt"),nuVak());var z=schatting(x.t)/60;
 var l=P.zoals(runs,z);if(!l.length)return;m.append(e("h3","tus","Vorige "+(P.lang(z)?"lange":"korte")+" lopen"));var g=e("div","vorige");["Loop","Start","Gegeten","Laagst"].forEach(function(n){g.append(e("small","",n))});
 l.forEach(function(r){var q=gegeten(r),n=P.laagste(r);g.append(e("span","",P.datum(r.dag)+", "+k(r.km)+" km"),e("span","",r.suiker.start?String(r.suiker.start):"—"),e("span","",q.weet?k(q.voor)+" + "+k(q.onder)+" g":"—"),e("b",n?n[0]<70?"slecht":"goed":"",n?String(n[0]):"—"))});m.append(g,e("small","","Gegeten: ervoor + onderweg"))}
function naBlok(r){var S=scoreVan(r),t=training(r),b=e("section","blok2 na",e("div","",e("b","",(t?t.naam:"Loop")+" gedaan"),e("small","",r.voorlopig?duur(r.sec)+", rechtstreeks van je horloge":k(r.km)+" km in "+duur(r.sec)+", "+P.tempo(r.sec/r.km)+" per km")),
  S?e("div","cijfer",e("b",kleur(S.score),String(S.score)),e("small","","van 100")):r.voorlopig?e("small","","score volgt"):null);
 b.append(e("p","",S?S.zin+" ":"",knop("","Bekijk je loop",function(){ga("Loop",["run",r.id])})));return b}
function nuNog(r){var E=P.duurmin(r),l=P.nog(K,r,hapjes(r).some(function(x){return x.m>=0&&x.m<=E}));if(!l.length)return;m.append(h2("Nu nog"));
 if(l.indexOf("schenen")>=0)vraagTonen([["scheenloop",r.dag,"Je schenen tijdens het lopen"]]);
 if(l.indexOf("onderweg")>=0)m.append(rijtje(null,"Wat nam je onderweg?","","Vul in","",function(){sport=0;ga("Loop");vorm={id:r.id,i:-1};teken()}));
 if(l.indexOf("rollen")>=0)m.append(rijtje(null,"Rollen en rekken","8 minuten","Start","",function(){ga("Plan",["rollen",r.id])}))}
// Deze week: elke dag een zuiltje met je loop, gym en kiné. Een vinkje is gedaan. Daaronder wat nog moet.
function weekVak(w,v,volgende){m.append(e("div","kop2",h2("Deze week"),e("small","",k(w.km)+" van "+k(w.plan)+" km")));var g=e("div","wbal"),Ki=kineWeek(v),Gy=P.gymAlles(plan,K,v).filter(function(x){return x.dag>=w.ma&&x.dag<P.plus(w.ma,7)}),top=12;
 var L=[0,1,2,3,4,5,6].map(function(i){var d=P.plus(w.ma,i),r=runs.filter(function(x){return x.dag===d}).reduce(function(s,x){return s+x.km},0),t=w.ts.concat(plan).filter(function(x){return(x.run?x.run.dag:x.dag)===d&&!x.weg})[0],km=r||(t?t.fiets==="f"?t.lopen?t.lopen.km:6:t.km:0);top=Math.max(top,km);return{d:d,km:km,af:!!r||!!(t&&t.klaar)}});
 function blok(c,h,af,d){var u=e("u",c+(!af&&d<v?" mis":""),af?"✓":"");u.style.height=h+"px";return u}
 L.forEach(function(q){var i=e("i"),gy=Gy.filter(function(x){return x.dag===q.d})[0],ki=Ki.filter(function(x){return x.dag===q.d})[0];if(gy)i.append(blok("g",14,gy.af,q.d));if(ki)i.append(blok("",14,ki.af,q.d));if(q.km)i.append(blok("l",Math.max(14,Math.round(q.km/top*58)),q.af,q.d));g.append(e("span",q.d===v?"nu":"",i,P.DAG[P.weekdag(q.d)]))});m.append(g);
 function tel(l){return l.filter(function(x){return x.af}).length+" van "+l.length}
 var lg=e("div","leg");[["a","lopen "+w.af+" van "+w.moet],["gym","gym "+tel(Gy)],["r","kiné "+tel(Ki)]].forEach(function(q){var u=e("u");u.style.background="var(--"+q[0]+")";lg.append(e("span","",u,q[1]))});m.append(lg);
 week(w,v,true,true);if(volgende&&volgende.week>w.ma)m.append(trein(volgende,true))}
// ---- Kiné: vandaag in één blok, en de week in zeven vakjes ----
function kineWeek(d){return P.kine(plan,K,P.maandag(d),vandaag(),D.act)}
function kineOp(d){return kineWeek(d).filter(function(u){return u.dag===d})[0]||null}
function kineRij(u,dag){return rijtje(dag,P.KINE[u.soort],kineMin(u.soort)+" minuten",u.af?"Klaar":u.dag===vandaag()?"Start":"Bekijk",u.af?"goed":"",function(){ga(tab==="Kalender"?tab:"Plan",["kine",u.dag])})}
function kineKeer(l){var n=l.filter(function(u){return u.af}).length;return n+" van "+l.length}
function kineVak(v){var u=kineOp(v);if(!u)return;if(u.af){m.append(e("div","vol","Kiné gedaan",e("small","",kineKeer(kineWeek(v))+" deze week")));return}
 var b=knop("volg","",function(){ga("Plan",["kine",v])});b.append(e("b","",P.KINE[u.soort]),e("small","",kineMin(u.soort)+" minuten"+(u.reden?". "+u.reden:"")));m.append(e("section","blok2",e("div","rijk",b,knop("kn","Start",function(){ga("Plan",["kine",v])}))))}
function kineStrook(v){var l=kineWeek(v),ma=P.maandag(v),g=e("div","week7");if(!l.length)return;m.append(e("div","kop2",h2("Kiné deze week"),e("small","",kineKeer(l))));
 for(var i=0;i<7;i++)(function(d){var u=l.filter(function(x){return x.dag===d})[0],i=e("i",u?u.af?"ok":"moet":"",u?u.af?"✓":u.soort==="v"?"snel":u.soort==="los"?"los":"•":"");g.append(e("div",d===v?"nu":"",e("small","",P.DAG[P.weekdag(d)]),i))})(P.plus(ma,i));m.append(g)}
// ---- Korte sessie: altijd te starten, ook naast een loop, gym of geplande kiné ----
function kortVak(v){var open=function(){ga("Plan",["kort"])},b=knop("volg","",open),n=P.korteSessies(K,v);b.append(e("b","","Korte sessie"),e("small","","kuiten rollen en rekken, "+kineMin("kort")+" minuten"+(n?". Vandaag al "+n+" keer":"")));m.append(e("section","blok2",e("div","rijk",b,knop("kn","Start",open))))}
// ---- Gym ----
var klad={}; // wat je invult voor je op Klaar tikt, per sessie. Blijft op dit toestel staan als je de app sluit.
function gymSoort(t){return t==="trek"?"Trek":"Duw"}
function gymKlein(t,x){return t==="trek"?"rug en biceps|"+x:"borst, schouders|en triceps"}
function gymNaam(g){return"Gym "+gymSoort(g.t).toLowerCase()}
function gymRij(g,dag){return rijtje(dag,gymNaam(g),P.GYM[g.t][0],g.af?"Klaar":g.dag===vandaag()?"Start":"Bekijk",g.af?"goed":"",function(){ga(tab==="Kalender"?tab:"Plan",["gym",g.id])})}
function gymVak(v){P.gymAlles(plan,K,v).filter(function(g){return g.dag===v}).forEach(function(g){if(g.af){m.append(e("div","vol",gymNaam(g)+" gedaan",e("small","",P.GYM[g.t][0])));return}
 var open=function(){ga("Plan",["gym",g.id])},b=knop("volg","",open);b.append(e("b","",gymNaam(g)),e("small","",P.GYM[g.t][0]));m.append(e("section","blok2",e("div","rijk",b,knop("kn",klad[g.id]?"Verder":"Start",open))))})}
function getalveld(v,ph,naam,f){var i=e("input");i.type="text";i.inputMode="decimal";i.autocomplete="off";i.maxLength=5;i.value=v===null||v===undefined?"":k(v);i.placeholder=ph;i.setAttribute("aria-label",naam);i.addEventListener("input",function(){f(i.value)});i.addEventListener("focus",function(){setTimeout(function(){i.select()},0)});return i}
function sets(r){if(r[3]){var l=[];r[2].forEach(function(x,n){if(!x)return;var v=l[l.length-1];if(v&&v[0]===r[3][n])v[1].push(x);else l.push([r[3][n],[x]])});return l.map(function(x){return k(x[0])+" kg × "+x[1].join(" · ")}).join(", ")}
 return(r[1]?k(r[1])+" kg":"zonder gewicht")+", "+r[2].map(function(x){return x||"—"}).join(" · ")}
SUB.gym=function(id){var v=vandaag(),g=P.gymAlles(plan,K,v).filter(function(x){return x.id===id})[0];if(!g)return ga("Plan");var G=P.GYM[g.t],Q=klad[id]=klad[id]||(g.af?JSON.parse(JSON.stringify(g.s)):{}),fout=e("p","slecht","");held({kl:"gym",beeld:Beeld.schijf(),groot:gymSoort(g.t),klein:gymKlein(g.t,G[1].length+" oefeningen")});titel((g.dag===v?"Vandaag":P.kort(g.dag))+", gym");fout.hidden=true;fout.setAttribute("role","alert");
 if(g.af)m.append(e("div","vol","Gedaan",e("small","",voluit(g.dag))));
 var erbij=null,kaarten_=[],W=klad[id+"|w"]=klad[id+"|w"]||{};
 function weg(){delete klad[id];delete klad[id+"|w"];bewaar("gymklad",klad)}
 function vol(o){return!!Q[o]&&Q[o][1].some(function(x){return x!==0})}
 // Bewaard: enkel wat je deed. Anders je schema, met het alternatief op de plaats van wat bezet was, en wat je zelf toevoegde.
 function lijst(){if(g.af)return Object.keys(Q);var l=[];G[1].forEach(function(o){if(!W[o]||vol(o))l.push(o);if(W[o])l.push(W[o])});return l.concat(Object.keys(Q).filter(function(o){return l.indexOf(o)<0}))}
 function wissel(o,alt){if(alt){W[o]=alt;if(!vol(o))delete Q[o]}else{var a=W[o];delete W[o];if(!vol(a))delete Q[a]}fout.hidden=true;bewaar("gymklad",klad);kaarten_.forEach(function(c){c.remove()});kaarten_=[];lijst().forEach(kaart)}
 function kaart(o){var i=P.gymOef(o),s=P.gymGewicht(K,o,id),q=Q[o],c=e("section","gymoef"),L=s.vorige,vak=e("div","gymrij"),kg;
  var N=P.gymSets(o),nul=[0,0,0,0].slice(0,N);function set(){var x=Q[o]=Q[o]||[s.kg,nul.slice()];while(x[1].length<N)x[1].push(0);return x}
  function klaar(){c.classList.toggle("ok",!!Q[o]&&Q[o][1].every(function(x){return x>0}))}
  function bew(){fout.hidden=true;klaar();bewaar("gymklad",klad)}
  function weeg(n){var x=set();if(x[0]===null||isNaN(x[0]))x[0]=20;else x[0]=P.stap(x[0],n);kg.value=k(x[0]);bew()}
  kg=getalveld(q?q[0]:s.kg,"kg",i[0]+", gewicht in kg",function(t){var n=getal(t);set()[0]=t.trim()===""?null:n;bew()});
  function herteken(){fout.hidden=true;bewaar("gymklad",klad);kaarten_.splice(kaarten_.indexOf(c),1);c.replaceWith(kaart(o))}
  function herhaal(n){var f=getalveld(q&&q[1][n]?q[1][n]:null,L&&L[2][n]?String(L[2][n]):"","Set "+(n+1)+" van "+i[0]+", herhalingen",function(t){set()[1][n]=t.trim()===""?0:getal(t);bew()});f.inputMode="numeric";return f}
  // Een gewicht per set. Pas je een set aan, dan volgen de sets erna die je nog niet deed.
  function perSet(){var x=set(),velden=[];vak=e("div","perset",e("small"),e("small","","Gewicht (kg)"),e("small","","Keer"));
   function zetKg(n,v){x[2][n]=v;for(var j=n+1;j<N&&!x[1][j];j++){x[2][j]=v;velden[j].value=v===null||isNaN(v)?"":k(v)}x[0]=x[2][0];bew()}
   nul.forEach(function(_,n){var f=velden[n]=getalveld(x[2][n],"kg","Set "+(n+1)+" van "+i[0]+", gewicht in kg",function(t){zetKg(n,t.trim()===""?null:getal(t))}),st=function(d){return knop("",d<0?"−":"+",function(){var v=x[2][n];v=v===null||isNaN(v)?20:P.stap(v,d);f.value=k(v);zetKg(n,v)})},a=st(-1),b=st(1);
    a.setAttribute("aria-label","Set "+(n+1)+" lichter");b.setAttribute("aria-label","Set "+(n+1)+" zwaarder");vak.append(e("b","","Set "+(n+1)),e("div","gymkg",e("div","",a,f,b)),herhaal(n))})}
  if(q&&q[2])perSet();else{
  var min=knop("","−",function(){weeg(-1)}),plus=knop("","+",function(){weeg(1)});min.setAttribute("aria-label","Lichter");plus.setAttribute("aria-label","Zwaarder");
  vak.append(e("div","gymkg",e("small","","Gewicht (kg)"),e("div","",min,kg,plus)));
  if(N>3)vak.classList.add("vier");nul.forEach(function(_,n){vak.append(e("label","",e("small","","Set "+(n+1)),herhaal(n)))})}
  c.append(e("div","kop2",e("h3","",i[0]),e("small","",i[2]+" tot "+i[3]+" keer")),e("p","sub",L?"Vorige keer "+sets(L)+(s.wat?". Probeer "+k(s.kg)+" kg.":"")  :s.kg?"Begin met "+k(s.kg)+" kg.":"Zoek een gewicht waarmee je "+i[2]+" tot "+i[3]+" keer haalt."+(P.GYMOEF[o]?"":" Zonder gewicht? Vul 0 in.")),vak);
  var van=g.af?null:Object.keys(W).filter(function(x){return W[x]===o})[0],alt=!g.af&&G[1].indexOf(o)>=0&&!W[o]?P.GYMALT[o]:null;
  c.append(knop("link",q&&q[2]?"Toch overal hetzelfde gewicht":"Ander gewicht per set",function(){var x=set();if(x[2]){x[0]=x[2][0];x.length=2}else x[2]=nul.map(function(){return x[0]});herteken()}));
  if(alt&&lijst().indexOf(alt)<0)c.append(knop("link","Bezet? Doe "+P.gymOef(alt)[0],function(){wissel(o,alt)}));if(van)c.append(knop("link","Toch "+P.gymOef(van)[0],function(){wissel(van)}));
  if(g.af||!van&&G[1].indexOf(o)<0)c.append(knop("link","Weghalen",function(){delete Q[o];bewaar("gymklad",klad);c.remove()}));klaar();if(erbij)erbij.before(c);else m.append(c);kaarten_.push(c);return c}
 lijst().forEach(kaart);erbij=oefErbij(lijst,function(o){Q[o]=[P.gymGewicht(K,o,id).kg,[0,0,0,0].slice(0,P.gymSets(o))];bewaar("gymklad",klad);fout.hidden=true;var c=kaart(o);c.scrollIntoView({block:"center"})});m.append(erbij);
 m.append(fout,knop("kn",g.af?"Bewaar":"Klaar",function(){var s={},mis="";lijst().forEach(function(o){var q=Q[o],n=P.gymOef(o)[0];if(!q||!q[1].some(function(x){return x!==0}))return;
   if((q[2]?q[2].filter(function(_,n){return q[1][n]}):[q[0]]).some(function(x){return x===null||isNaN(x)||x<0||x===0&&P.GYMOEF[o]||x>400}))mis=mis||"Vul het gewicht in bij "+n+".";else if(q[1].some(function(x){return isNaN(x)||x<0||x>100||x%1}))mis=mis||"Kijk je herhalingen na bij "+n+".";if(!mis)s[o]=P.gymBewaar(q)});
  if(!mis&&!Object.keys(s).length)mis="Vul minstens één oefening in.";if(mis){fout.textContent=mis;fout.hidden=false;return}
  weg();sub=null;zet([{k:"gym:"+id,w:{dag:g.af?g.dag:v,t:g.t,s:s}}]);var op=Object.keys(s).filter(function(o){var l=P.gymReeks(K,o);return l.length>1&&P.kracht(l[l.length-1])>Math.max.apply(null,l.slice(0,-1).map(P.kracht))}).length;ga("Plan");zegKort(op?"Bewaard. Bij "+op+(op>1?" oefeningen":" oefening")+" sterker dan ooit.":"Bewaard.")}));
 if(g.af)m.append(knop("link","Toch niet gedaan",function(){weg();sub=null;zet([{k:"gym:"+id,w:null}]);ga(tab)}));else m.append(knop("link","Liever "+gymSoort(g.t==="trek"?"duw":"trek").toLowerCase()+" doen",function(){zet([{k:"gymsoort:"+id,w:g.t==="trek"?"duw":"trek"}])}),knop("link","Deze keer overslaan",function(){weg();sub=null;zet([{k:"gymdag:"+id,w:"uit"}]);ga(tab)}));
 m.append(knop("link","Bekijk je progressie",function(){ga("Plan",["gymvooruit"])}))};
// Zelf een oefening toevoegen: typ de eerste letters, kies er een uit de lijst of voeg een nieuwe toe.
function oefErbij(lijst,kies_){var vak=e("section","gymoef erbij"),open=knop("kn2","+ Oefening toevoegen",function(){open.hidden=true;zoek.hidden=false;i.focus()}),i=e("input"),uit=e("div",""),dicht=knop("link","Annuleer",sluit),zoek=e("div","",i,uit,dicht);
 i.type="text";i.autocomplete="off";i.setAttribute("autocorrect","off");i.maxLength=40;i.placeholder="Zoek of typ een oefening";i.setAttribute("aria-label","Zoek of typ een oefening");i.enterKeyHint="done";zoek.hidden=true;
 function sluit(){i.value="";uit.replaceChildren();zoek.hidden=true;open.hidden=false}
 function neem(o){i.blur();sluit();kies_(o)}
 function rijen(){var z=P.gymZoek(K,i.value,lijst());uit.replaceChildren();z.lijst.forEach(function(o){var r=P.gymReeks(K,o).pop();uit.append(rijtje(null,P.gymOef(o)[0],r?"vorige keer "+sets(r):"","+","",function(){neem(o)}))});if(z.nieuw&&z.nieuw.length>3)uit.append(rijtje(null,z.nieuw.slice(1),"nieuwe oefening","+","",function(){neem(z.nieuw)}));if(z.al)uit.append(e("p","sub","Deze staat al in je sessie."));return z}
 i.addEventListener("input",rijen);i.addEventListener("keydown",function(x){if(x.key!=="Enter")return;x.preventDefault();var z=rijen(),o=z.nieuw&&!z.lijst.length?z.nieuw:z.lijst.length===1&&!z.nieuw?z.lijst[0]:null;if(o)neem(o)});vak.append(open,zoek);return vak}
// Per oefening je beste set door de tijd. Omhoog is sterker, ook als je gewicht of je aantal keer verandert.
SUB.gymvooruit=function(){var b=P.gymSleutels(K).map(function(o){return[o,P.gymReeks(K,o)]}).sort(function(a,c){return c[1].length-a[1].length})[0],kg=b[1].map(function(x){return x[1]}),wn=kg.length?Math.round((kg[kg.length-1]-kg[0])*10)/10:0;
 held(kg.length?{kl:"gym",beeld:Beeld.trap(kg.slice(-4)),zij:true,groot:k(kg[kg.length-1]),klein:"kg|"+P.gymOef(b[0])[0].toLowerCase(),tweede:kg.length>1?(wn>0?"+":wn<0?"−":"")+k(Math.abs(wn))+" kg":"",onder:"sinds je|eerste keer"}:{kl:"gym"});titel("Gymprogressie");if(kg.length)m.append(h2("Per oefening"));var n=0;P.gymSleutels(K).forEach(function(o){var l=P.gymReeks(K,o);if(!l.length)return;n++;var a=l.map(P.kracht),r=l[l.length-1],p=Math.round(100*(a[a.length-1]/a[0]-1)),u="",hi=Math.max.apply(null,a),lo=Math.min.apply(null,a),X=function(i){return a.length<2?80:4+i*156/(a.length-1)},Y=function(x){return hi===lo?22:38-(x-lo)*32/(hi-lo)};
  if(a.length>1)u='<path class="gl" d="'+a.map(function(x,i){return(i?"L":"M")+X(i).toFixed(1)+" "+Y(x).toFixed(1)}).join("")+'"/>';u+='<circle class="p" r="4" cx="'+X(a.length-1).toFixed(1)+'" cy="'+Y(a[a.length-1]).toFixed(1)+'"/>';
  m.append(e("div","gymv",e("div","",e("b","",P.gymOef(o)[0]),e("small","",sets(r)+", "+P.kort(r[0]))),svg(166,44,u),e("b",p>0?"goed":p<0?"slecht":"",l.length<2||!l[0][1]!==!r[1]?"—":(p>0?"+":"")+p+"%")))});
 m.append(n?e("small","","Je beste set tegenover je eerste keer, met gewicht en aantal keer samen."):e("p","sub","Hier zie je per oefening hoe je vooruitgaat, vanaf je eerste gymsessie."))};
// Je slaapscore lees je af in Gezondheid op je iPhone. Je typt ze hier over, van 0 tot 100.
function slaapveld(v){var oud=P.w(K,"slaap:"+v),fout=e("p","slecht",""),i=getalveld(oud,"0 tot 100","Je slaapscore van Apple",function(){fout.hidden=true});i.inputMode="numeric";i.maxLength=3;fout.hidden=true;fout.setAttribute("role","alert");
 function klaar(){var n=getal(i.value);if(i.value.trim()===""||isNaN(n)||n>100||n%1){fout.textContent="Vul een getal in van 0 tot 100.";fout.hidden=false;return}zet([{k:"slaap:"+v,w:n}])}
 i.addEventListener("keydown",function(x){if(x.key==="Enter")klaar()});return e("div","slaapv",e("div","",i,knop("kn","Bewaar",klaar)),fout)}
function ochtend(s,v,aan){var g=s==="gevoel";m.append(h2(g?"Hoe hersteld voel je je?":"Je schenen 's ochtends"));m.append(kies(g?P.GEVOEL:["Niets","Beetje","Pijn"],aan,function(i){zet([{k:s+":"+v,w:i}])}))}
function naLoop(r,vraag){var x=P.w(K,"scheenloop:"+r.dag),d=e("div","",h2("Je schenen tijdens het lopen"));if(vraag)d.append(e("p","sub",voluit(r.dag)+", "+kmT(r)+" km"));d.append(kies(["Niets","Beetje","Pijn"],x===undefined?-1:x,function(i){zet([{k:"scheenloop:"+r.dag,w:i}])}));return d}
function kleur(s){return s>=80?"goed":s>=60?"matig":"slecht"}
// Conditie groeit traag naar 100 op de dag van Hannover, daarom ligt de grens naar rood lager.
function kleurC(s){return s>=80?"goed":s>=40?"matig":"slecht"}
function balk(d,kl){var b=e("div","balk"+(kl?" "+kl:"")),i=e("i");i.style.width=Math.max(0,Math.min(100,100*d)).toFixed(1)+"%";b.append(i);return b}
function doelKm(w){return w.reduce(function(s,x){return s+(x.voorbij?x.km:x.ts.filter(function(t){return!t.weg&&t.soort!=="m"}).reduce(function(a,t){return a+(t.run?t.run.km:t.km)},0))},0)}
var MIJL=[[50,"Je bent vertrokken"],[100,"Driecijferig"],[200,"Halverwege"],[237,"Meer dan in de 16 weken voor Gent"],[350,"Bijna klaar"]];
// open: enkel wat nog moet
function week(w,v,zonderKop,open){if(!zonderKop)m.append(h2(w.nu?"Deze week":"Week van "+P.datum(w.ma)));
 var l=w.ts.filter(function(t){return!open||!P.gedaan(t)&&!t.weg}).map(function(t){return{d:t.run?t.run.dag:t.dag,n:trein(t,true),o:0}});
 if(!open)w.ts.forEach(function(t){if(t.run)l.push({d:t.run.dag,n:rol(t.run),o:1})});
 if(!open)P.kine(plan,K,w.ma,v,D.act).forEach(function(u){l.push({d:u.dag,o:2,n:kineRij(u,P.kort(u.dag))})});
 P.gymAlles(plan,K,v).forEach(function(g){if(g.dag>=w.ma&&g.dag<P.plus(w.ma,7)&&!(open&&(g.af||g.dag===v)))l.push({d:g.dag,o:3,n:gymRij(g,P.kort(g.dag))})});
 Object.keys(P.AGENDA).forEach(function(d){if(d>=(open?v:w.ma)&&d<P.plus(w.ma,7))l.push({d:d,o:-1,n:rijtje(P.kort(d),P.AGENDA[d],"","")})});
 l.sort(function(a,b){return a.d<b.d?-1:a.d>b.d?1:a.o-b.o}).forEach(function(x){m.append(x.n)})}
function voorstel(x){var d=e("div","wijz"+(/^Iets meer/.test(x.kop)?" up":""),e("b","",x.kop),x.oud?e("s","",x.oud):null,e("p","sub",x.uitleg)),b=e("div","",h2("Voorstel"),d,knop("kn","Neem over",function(){zet([{k:"voorstel:"+x.id,w:"over"}].concat(x.ev))}),knop("kn2",x.houd,function(){zet([{k:"voorstel:"+x.id,w:"hou"}])}));return b}
// Een onderdeel van een score: naam, punten van het maximum, balk en een woordje uitleg. punten null: niet gekend.
function onderdeel(naam,punten,max,tekst){var q=punten===null?0:punten/max,b=e("b","",punten===null?"—":String(Math.round(punten)),punten===null?null:e("small",""," van "+max)),l=balk(q);l.className="balk "+kleur(100*q);return e("div","deel vlak",e("div","",e("span","",naam),b),l,e("small","",tekst))}
function scorekop(s,zin,naam){return e("div","kop",h2(s===null?naam||"Je score":"Waarom "+s),e("p","",zin))}
SUB.herstel=function(){var v=vandaag(),H=P.herstel(D.herstel,K,v),s=P.w(K,"scheen:"+v),l=D.herstel&&D.herstel.dag===v?D.herstel.laag:undefined;held({groot:H.score===null?"—":H.score,klein:"van 100",score:H.score===null?"":kleur(H.score)});titel("Herstel vandaag");m.append(scorekop(H.score,H.zin,"Je herstel"));
 if(P.w(K,"gevoel:"+v)===undefined)ochtend("gevoel",v,-1);
 H.deel.forEach(function(d){m.append(onderdeel(d[1],d[4]===null?null:d[3]*d[4]/100,d[3],d[2]||"nog niet binnen"))});
 if(H.rem)m.append(e("p","blok1","Opgeteld is dit "+H.som+"."));
 m.append(rijtje(null,"Schenen","apart, telt niet in je score",s===undefined?"—":["Niets","Beetje","Pijn"][s],s===undefined?"grijs":["goed","matig","slecht"][s]),rijtje(null,"Laag vannacht","apart, telt niet in je score",l===undefined?"—":l?l[0]+" om "+uur(l[1]):"Nee",l===undefined?"grijs":l?"slecht":"goed"));
 if(P.w(K,"gevoel:"+v)!==undefined)ochtend("gevoel",v,P.w(K,"gevoel:"+v));m.append(h2("Je slaapscore van Apple"),slaapveld(v));ochtend("scheen",v,s)};
SUB.sturen=function(){var v=vandaag(),s=P.sturen(D,K,plan,v);titel("Je plan");var b=P.w(K,"voorstel:"+s.id);
 m.append(e("div","wijz"+(s.wat==="lichter"?"":" up"),e("b","",s.wat==="gelijk"?"Je plan blijft zoals het is":s.wat==="zwaarder"?"Er mag iets bij":"Iets minder"),e("p","sub",b==="over"?"Overgenomen":b==="hou"?"Je hield het zoals het was":"Sinds "+P.kort(s.op))),h2("Waarom"));
 s.seinen.forEach(function(x){m.append(rijtje(null,x[0],x[1],x[2]===null?"—":x[2]>0?"Goed":x[2]<0?"Minder":"Gewoon",x[2]===null?"grijs":x[2]>0?"goed":x[2]<0?"slecht":"grijs"))});
 m.append(h2("Marathontempo"),prij(mt()>299?"Volgens je halve marathon":"Doel 3u30","aankomst rond "+duur(mt()*42.195),P.tempo(mt()),"per km"));
 var a=D.act.filter(function(q){return q.sport!=="Lopen"&&P.tussen(q.dag,v)<7});if(a.length){m.append(h2("Andere sporten, 7 dagen"));a.forEach(function(q){m.append(rijtje(P.kort(q.dag),q.sport,q.min+" min",q.belasting+" punten","grijs"))})}};
SUB.weg=function(){var v=vandaag(),w=P.weken(plan,runs,v),tot=0;heldHannover(w,P.tussen(v,P.RACE));$("tekk").hidden=true;titel("Weg naar Hannover");m.append(h2("Nog even"));var kl=e("div","klok"),b=["dagen","uur","min","sec"].map(function(n){var x=e("b","","");kl.append(e("div","",x,e("small","",n)));return x});m.append(kl);
 function tik(){var s=Math.max(0,Math.floor((new Date(P.STARTUUR)-Date.now())/1000));[Math.floor(s/86400),Math.floor(s%86400/3600),Math.floor(s%3600/60),s%60].forEach(function(x,i){b[i].textContent=i?twee(x):x})}tik();klok={id:setInterval(tik,1000)};
 var l=w.filter(function(x){return x.klaar}).pop();w.forEach(function(x){if(x.voorbij||x.nu)tot+=x.km});
 if(l)m.append(e("div","vol","Week "+(w.indexOf(l)+1)+" is klaar",e("small","",l.af+" van "+l.moet+" lopen, "+k(l.km)+" km. Al "+k(tot)+" km in totaal.")));
 var max=Math.max.apply(null,w.map(function(x){return x.plan}));m.append(h2("Je weken"));
 w.forEach(function(x){var r=knop("wk"+(x.klaar?" ok":"")+(x.nu?" nu":""),"",function(){ga("Plan",["week",x.ma])}),d=e("div"),i=e("i"),q=e("b"),n=x.ma==="2027-04-05"?"Hannover":x.ma==="2027-03-15"?"Halve Gent":x.ma==="2027-02-01"?"":x.lang>=20?k(x.lang)+" km":"";i.style.width=100*x.plan/max+"%";q.style.width=100*x.lang/max+"%";d.append(i,q);if(n)d.append(e("em","",n));
  r.append(e("span","",P.datum(x.ma)),d,e("span","",x.klaar?"Klaar":x.voorbij?x.af+" van "+x.moet:x.nu&&x.af?x.af+" van "+x.moet:Math.round(x.plan)+" km"));m.append(r)});
 m.append(e("small","","Het volle deel is je langste loop"),h2("Mijlpalen"));var km=0,op={};runs.filter(function(r){return r.dag>=P.START&&r.dag<P.RACE}).reverse().forEach(function(r){km+=r.km;MIJL.forEach(function(q){if(km>=q[0]&&!op[q[0]])op[q[0]]=r.dag})});
 var pk=km;plan.forEach(function(t){if(!t.run&&!t.weg&&t.dag>=v&&t.soort!=="m"){pk+=t.km;MIJL.forEach(function(q){if(pk>=q[0]&&!op[q[0]])op[q[0]]="?"+t.dag})}});
 MIJL.forEach(function(q){var o=op[q[0]],af=o&&o[0]!=="?";m.append(rijtje(q[0]+" km",q[1],o?(af?"":"rond ")+(+o.slice(-2))+" "+MND[+o.slice(-5,-3)-1]:"",af?"Gehaald":"","goed"))})};
SUB.week=function(ma){var v=vandaag(),w=P.weken(plan,runs,v).filter(function(x){return x.ma===ma})[0];titel("Week van "+(+ma.slice(8))+" "+MND[+ma.slice(5,7)-1]);
 if(w.klaar)m.append(e("div","vol","Klaar",e("small","",k(w.km)+" km gelopen")));else m.append(e("p","sub",Math.round(w.plan)+" km"));week(w,v,true)};
// ---- Slepen: lang drukken op een training of kiné, en loslaten op een andere dag ----
// sleep: {x: {t} of {u, ma}, geest, doel, kan}. verzetten: wat je laatst versleepte, om terug te zetten.
var sleep=null,verzetten=null;
function sleepnaam(x){return x.t?x.t.naam:x.g?gymNaam(x.g):P.KINE[x.u.soort]}
function sleepdag(x){return(x.t||x.g||x.u).dag}
// Wat gebeurt er als je hier loslaat? {ev, zin, km} of {fout}
function proef(x,d){var v=vandaag();
 if(x.g){var gv=P.gymVerzet(P.gymAlles(plan,K,v),x.g,d,v);return gv.ev?{ev:gv.ev,zin:gv.met?"wisselt met "+gymNaam(gv.met):"",km:""}:gv}
 if(x.u){var kv=P.kineVerzet(kineWeek(d),x.u,d,v);return kv.ev?{ev:kv.ev,zin:kv.met?"wisselt met "+P.KINE[kv.met.soort].toLowerCase():plan.some(function(t){return!t.weg&&t.fiets!=="f"&&(t.run?t.run.dag:t.dag)===d})?"op een loopdag":"",km:""}:kv}
 var q=P.verzet(plan,x.t,d,v);if(!q.ev)return q;
 var op=Date.now()+1e6,n=P.maak(P.keuzes((D.events||[]).concat(rij,q.ev.map(function(y){return{k:y.k,w:y.w,op:op}}))),runs,D.act),t=n.filter(function(y){return y.id===x.t.id})[0];
 return{ev:q.ev,zin:(q.met?"wisselt met "+q.met.naam:"")+(P.botst(n,t,d)?(q.met?", ":"")+"naast een andere loop":""),km:P.verschil(plan,n,runs,v).map(function(y){return"Week van "+P.datum(y[0])+": "+k(y[1])+" → "+k(y[2])+" km"}).join("\n")}}
function sleepStart(x,b,X,Y){x0=null; // geen veeg naar een andere tab
 var g=e("div","geest",sleepnaam(x)),i=e("div","sleepinfo");document.body.append(g,i);b.classList.add("bron");sleep={x:x,geest:g,info:i,doel:null,kan:null,X:X,Y:Y,pijl:0};sleep.tik=setInterval(sleepTik,50);sleepNaar(X,Y)}
function sleepNaar(X,Y){var s=sleep;if(!s)return;s.X=X;s.Y=Y;s.geest.style.transform="translate("+Math.max(4,Math.min(innerWidth-s.geest.offsetWidth-4,X-s.geest.offsetWidth/2))+"px,"+(Y-s.geest.offsetHeight-22)+"px)";
 var o=document.elementFromPoint(X,Y),c=o&&o.closest("[data-d]"),d=c?c.dataset.d:null;if(d===s.doel&&(!c||c.classList.contains("doel")||c.classList.contains("niet")))return;s.doel=d;s.kan=d?proef(s.x,d):null;
 Array.prototype.forEach.call(document.querySelectorAll(".doel,.niet"),function(q){q.classList.remove("doel","niet")});if(c)c.classList.add(s.kan.ev||s.kan.zelf?"doel":"niet");
 s.info.textContent="";s.info.append(e("b","",!d||s.kan.zelf?"Sleep naar een andere dag":s.kan.fout||P.kort(d)+(s.kan.zin?", "+s.kan.zin:"")));if(s.kan&&s.kan.km)s.info.append(e("small","",s.kan.km))}
// Blijf boven de pijl van een andere maand: de kalender bladert mee. Aan de rand schuift de pagina.
function sleepTik(){var s=sleep,o=document.elementFromPoint(s.X,s.Y),b=o&&o.closest(".mnd button");if(b&&!b.disabled){if(++s.pijl===12){s.pijl=-8;b.click();s.doel=null}}else s.pijl=0;
 var y=s.Y<50?-9:s.Y>innerHeight-90?9:0;if(y)scrollBy(0,y);if(y||b)sleepNaar(s.X,s.Y)}
function sleepEinde(los){var s=sleep;if(!s)return;clearInterval(s.tik);s.geest.remove();s.info.remove();sleep=null;var q=s.kan;if(!los||!q||!q.ev){teken();return}
 var terug=q.ev.map(function(y){var i=y.k.split(":"),t=plan.filter(function(p){return p.id===i[1]})[0];return{k:y.k,w:i[0]==="dag"?t.dag:i[0]==="weg"?t.weg:P.w(K,y.k)||null}});
 verzetten={zin:sleepnaam(s.x)+" staat op "+P.kort(s.doel)+(q.zin?", "+q.zin:""),km:q.km,terug:terug};gekozen=s.doel;zet(q.ev)}
function sleepbaar(b,x){b.classList.add("pak");b.addEventListener("contextmenu",function(ev){ev.preventDefault()});
 b.addEventListener("touchstart",function(ev){if(ev.touches.length>1||sleep)return;var q=ev.touches[0],X=q.clientX,Y=q.clientY,aan=false,wek=setTimeout(function(){aan=true;sleepStart(x,b,X,Y)},350);
  function af(){clearTimeout(wek);b.removeEventListener("touchmove",mv);b.removeEventListener("touchend",op);b.removeEventListener("touchcancel",op)}
  function mv(ev){var q=ev.touches[0];if(aan){ev.preventDefault();sleepNaar(q.clientX,q.clientY)}else if(Math.abs(q.clientX-X)+Math.abs(q.clientY-Y)>10)af()}
  function op(ev){af();if(aan){if(ev.cancelable)ev.preventDefault();sleepEinde(ev.type==="touchend")}}
  // op het element zelf: zo blijft het slepen werken als de kalender intussen een andere maand tekent
  b.addEventListener("touchmove",mv,{passive:false});b.addEventListener("touchend",op);b.addEventListener("touchcancel",op)},{passive:true});
 b.addEventListener("mousedown",function(ev){if(ev.button||sleep)return;var X=ev.clientX,Y=ev.clientY,aan=false;ev.preventDefault();
  function mv(ev){if(!aan&&Math.abs(ev.clientX-X)+Math.abs(ev.clientY-Y)>8){aan=true;sleepStart(x,b,X,Y)}if(aan)sleepNaar(ev.clientX,ev.clientY)}
  function op(){document.removeEventListener("mousemove",mv);document.removeEventListener("mouseup",op);if(!aan)return;function stil(c){c.stopPropagation();c.preventDefault()}document.addEventListener("click",stil,true);setTimeout(function(){document.removeEventListener("click",stil,true)},0);sleepEinde(true)}
  document.addEventListener("mousemove",mv);document.addEventListener("mouseup",op)});return b}
// Wat op deze dag kun je verslepen?
function sleepding(l,v){var t=l.filter(function(x){return x.t&&!P.gedaan(x.t)&&!/[hm]/.test(x.t.soort)}).sort(function(a,b){return a.t.weg-b.t.weg})[0],g=l.filter(function(x){return x.g&&!x.g.af})[0],u=l.filter(function(x){return x.u&&!x.u.af})[0];return t&&!t.t.weg?t:g||u||t||null}
// ---- Kalender: elke dag met zijn training, per maand ----
var maand=null,gekozen=null;TAB.Kalender=function(){var v=vandaag();if(!maand||maand<"2026-12")maand=v.slice(0,7);if(maand>"2027-04")maand="2027-04";if(!gekozen)gekozen=v;var y=+maand.slice(0,4),mm=+maand.slice(5),een=maand+"-01",n=new Date(Date.UTC(y,mm,0)).getUTCDate();
 function naar(d){var t=y*12+mm-1+d;maand=Math.floor(t/12)+"-"+twee(t%12+1);gekozen=v.slice(0,7)===maand?v:"-";teken()}
 var mk_=runs.filter(function(r){return r.dag.slice(0,7)===maand}).reduce(function(s,r){return s+r.km},0),ww=P.weken(plan,runs,v);held({beeld:Beeld.weken(ww.map(function(x){return[Math.max(x.plan,x.voorbij?x.km:0),x.ma===P.maandag(P.RACE)?"race":x.voorbij||x.nu?"af":"open"]})),half:true,zij:true,groot:k(mk_),klein:"km in "+MND[mm-1]});
 var vor=knop("","‹",function(){naar(-1)}),vol=knop("","›",function(){naar(1)});vor.setAttribute("aria-label","Vorige maand");vol.setAttribute("aria-label","Volgende maand");vor.disabled=maand<="2026-12";vol.disabled=maand>="2027-04";m.append(e("div","mnd",vor,e("span","",hoofd(MND[mm-1])+" "+y),vol));
 var per={};function bij(d,x){(per[d]=per[d]||[]).push(x)}
 plan.forEach(function(t){bij(t.run?t.run.dag:t.dag,{t:t,o:0})});runs.forEach(function(r){if(!plan.some(function(t){return t.run===r}))bij(r.dag,{r:r,o:1})});
 P.W.forEach(function(q){P.kine(plan,K,q[0],v,D.act).forEach(function(u){bij(u.dag,{u:u,o:2})})});P.gymAlles(plan,K,v).forEach(function(g){bij(g.dag,{g:g,o:2})});D.act.forEach(function(a){if(a.sport!=="Lopen")bij(a.dag,{a:a,o:3})});P.kortDagen(K).forEach(function(x){bij(x.dag,{k:x.n,o:4})});Object.keys(P.AGENDA).forEach(function(d){bij(d,{x:P.AGENDA[d],o:-1})});
 function rij1(d,x,met){var l=met?P.kort(d):null;if(x.k)return rijtje(l,"Korte sessie",x.k>1?x.k+" keer":"","Klaar","goed");if(x.t)return trein(x.t,met);if(x.r)return rijtje(l,"Loop "+k(x.r.km)+" km",gedaanTekst(x.r),"Klaar","goed",function(){ga("Loop",["run",x.r.id])});
  if(x.x)return rijtje(l,x.x,"","");if(x.g)return gymRij(x.g,l);if(x.u)return kineRij(x.u,l);var rt=x.a.sport==="Fietsen"&&fietsen.filter(function(r){return r.id===x.a.id})[0];if(rt)return rijtje(l,"Rit "+(rt.km?k(rt.km)+" km":""),gedaanTekst(rt).replace(/^[^,]*km, /,""),"Klaar","goed",function(){ga("Loop",["rit",rt.id])});return rijtje(l,x.a.sport,x.a.min+" min","Gedaan","grijs")}
 var g=e("div","kal"),eerst=P.maandag(een),laatst=P.plus(P.maandag(maand+"-"+twee(n)),6);P.DAG.forEach(function(d){g.append(e("small","",d))});
 // volle weken: de dagen van de maand ervoor en erna staan er lichter bij, dan kun je er ook naartoe slepen
 for(var i=0;i<=P.tussen(eerst,laatst);i++)(function(d){var i=+d.slice(8);var l=(per[d]||[]).sort(function(a,b){return a.o-b.o}),t=l.filter(function(x){return x.t})[0],r=l.filter(function(x){return x.r})[0],c="";t=t&&t.t;var ex=P.AGENDA[d],reis=d>=P.REIS[0]&&d<=P.REIS[1];
  c=t&&P.gedaan(t)||r?"ok":!t?"":t.weg||t.dag<v?"x":"r";var q=knop(c+(d===v?" nu":"")+(d===gekozen?" kies1":""),String(i),function(){gekozen=d;teken()});q.setAttribute("aria-label",voluit(d)+(ex?", "+ex.toLowerCase():reis?", op reis":"")+(t?", "+t.naam:""));if(ex)q.classList.add("ex");var koers=t&&!r&&!P.gedaan(t)&&!t.weg&&/[hm]/.test(t.soort);if(koers)q.classList.add("koers");
  if(koers&&t.soort==="h")q.append(e("em","","Gent"));else if(t&&t.fiets==="f"&&!r)q.append(e("em","","fiets"));else if(t||r)q.append(e("b","",k(t&&(t.run||t.fiets!=="f")?(t.run?t.run.km:t.km):r.r.km)));else if(ex||reis)q.append(e("em","",ex==="Verdediging"?"verded.":ex?"examen":"reis"));var st=e("span","st");l.forEach(function(x){if(x.g)st.append(e("u","g"+(x.g.af?" af":"")));if(x.u)st.append(e("u",x.u.af?"af":""));if(x.k)st.append(e("u","kortm"));if(x.a&&!(x.a.sport==="Gym"&&l.some(function(y){return y.g&&y.g.af})))st.append(e("u","a"))});if(st.firstChild)q.append(st);q.dataset.d=d;if(d.slice(0,7)!==maand)q.classList.add("ander");var sd=sleepding(l,v);if(sd)sleepbaar(q,sd);if(sleep&&sleepdag(sleep.x)===d)q.classList.add("bron");g.append(q)})(P.plus(eerst,i));
 m.append(g);if(verzetten){var vz=e("div","blok1 terugzet",e("span","",e("b","",verzetten.zin),e("small","",verzetten.km)),knop("","Zet terug",function(){var q=verzetten.terug;verzetten=null;zet(q)}));m.append(vz)}
 var lg=e("div","leg");[["ok","gelopen",""],["b","gepland",""],["z","kiné","rond"],["z","gym",""],["z","andere sport","plat"]].concat(P.kortDagen(K).some(function(x){return x.dag.slice(0,7)===maand})?[["","korte sessie","kortm"]]:[]).concat(maand==="2027-01"?[["w","examen",""]]:[]).concat(plan.some(function(t){return/[hm]/.test(t.soort)&&!t.weg&&!P.gedaan(t)&&t.dag.slice(0,7)===maand})?[["y","wedstrijd",""]]:[]).forEach(function(q){var u=e("u",q[2]);if(q[0])u.style.background="var(--"+q[0]+")";lg.append(e("span","",u,q[1]))});m.append(lg,e("small","","Lang drukken en slepen om te verzetten of te wisselen."));
 var ver=maand==="2027-01"?plan.filter(function(t){return!t.run&&t.id>=v&&(P.SCHUIF[t.id]===t.dag||P.VALTWEG[t.id]&&t.weg)}):[];
 if(gekozen!=="-"){m.append(h2(voluit(gekozen)));var l=per[gekozen]||[];if(!l.length)m.append(e("p","sub","Rustdag"));l.forEach(function(x){var b=rij1(gekozen,x);m.append(sleepding([x],v)?sleepbaar(b,x):b);if(x.k)m.append(knop("link",x.k>1?"Eén korte sessie weghalen":"Korte sessie weghalen",function(){zet([P.kortZet(K,gekozen,-1)])}))})}
 if(ver.length){m.append(h2("Verschoven voor je examens"));ver.forEach(function(t){m.append(rijtje(P.kort(t.weg?t.id:t.dag),t.naam,t.weg?"anders 2 dagen na elkaar":"was "+P.kort(t.id),t.weg?"Valt weg":"Bekijk",t.weg?"grijs":"",function(){ga("Kalender",["training",t.id])}))})}
 var al=plan.filter(function(t){return(t.run?t.run.dag:t.dag).slice(0,7)===maand});if(al.length){m.append(h2("Alle lopen in "+MND[mm-1]));al.forEach(function(t){m.append(trein(t,true))})}};
// ---- een training: stappen, naar het horloge, verzetten ----
// begin van een rit in minuten: wat er rustig gereden wordt voor de blokken
function ritBegin(t){var f=t.rit,b=f.blok;return t.soort==="l"?f.min-b[0]*b[1]-5*b[0]:t.soort==="s"?f.min-5*Math.ceil(b[0]*4/15):10}
function ritStappen(t){var f=t.rit,b=f.blok,F=P.HS.fiets,rust="hartslag "+F.rustig;if(!b)return[[duur(f.min*60)+" rustig",rust]];
 var een=[duur(ritBegin(t)*60)+" rustig",rust],uit=["uitfietsen","tot "+duur(f.min*60)];
 if(b[2]==="snel")return[een,[b[0]+" x 20 sec snel trappen","lichte versnelling"],["telkens 1 min rustig",""]];
 if(b[2]==="vlot")return[een,[b[0]+" x 1 min vlot","op gevoel"],["telkens 2 min rustig",""],uit];
 return[een,[b[0]>1?b[0]+" x "+b[1]+" min "+(b[2]==="tempo"?"tempo":"drempel"):b[1]+" min tempo","hartslag "+F[b[2]]]].concat(b[0]>1?[["telkens "+(t.soort==="l"?5:3)+" min rustig",""]]:[],[uit])}
function stappen(t){var x=t.x,rustigHs="hartslag "+P.HS.rustig,tempoHs="hartslag "+P.HS.tempo;
 if(t.fiets==="f")return ritStappen(t);
 if(t.fiets){var b=t.rit.blok;return[["1 km inlopen",""],[k(t.km-1)+" km rustig",rustigHs],["meteen "+duur(t.rit.min*60)+" fietsen","hartslag "+P.HS.fiets.rustig]].concat(b?[["daarin "+(b[0]>1?b[0]+" x ":"")+b[1]+" min tempo","hartslag "+P.HS.fiets.tempo]]:[])}
 if(t.soort==="t"){var in_=1.5,uit=t.km-in_-x[0]*(x[1]+.4);return[[k(in_)+" km inlopen","zone 1 of 2"],[x[0]+" x "+k(x[1])+" km",tempoHs],["telkens 400 m rustig",""],[k(uit)+" km uitlopen","rustig"]]}
 if(t.soort==="d")return[["1,5 km inlopen","zone 1 of 2"],[t.x[0]+" x "+t.x[1]+" min drempel","hartslag "+P.HS.drempel],["telkens 2 min rustig",""],["uitlopen","tot "+k(t.km)+" km"]];
 if(t.soort==="l"&&t.x&&t.x.mp){var q=t.x;return q.n>1?[[k(t.km-q.mp-q.n)+" km rustig",rustigHs],[q.n+" x "+k(q.mp/q.n)+" km marathontempo",tempoHs],["telkens 1 km rustig",""]]:[[k(t.km-q.mp)+" km rustig",rustigHs],[k(q.mp)+" km marathontempo",tempoHs]]}
 if(t.soort==="s")return[[k(t.km-.2*t.x)+" km rustig",rustigHs],[t.x+" x 20 sec versnellen","ontspannen, geen sprint"],["telkens 1 min rustig",""]];
 if(t.soort==="f")return[["1,5 km inlopen","zone 1 of 2"],[t.x+" x 1 min vlot","op gevoel"],["telkens 2 min rustig",""],["uitlopen","tot "+k(t.km)+" km"]];
 if(t.soort==="h"||t.soort==="m")return[[k(t.km)+" km",""]];
 return[["1 km inlopen",""],[k(t.km-1)+" km rustig",rustigHs]]}
function hoofd(s){return s[0].toUpperCase()+s.slice(1)}
// Naar het horloge. De ondergrens ligt lager dan de zone zelf, want je hartslag heeft enkele minuten nodig.
function workout(t){var W=WK,fiets=t.fiets==="f",p=new W.WorkoutPlan({referenceId:crypto.randomUUID()}),c=p.asCustom({activity:fiets?"cycling":"running",location:fiets?"indoor":"outdoor",displayName:hoofd(P.DAG[P.weekdag(t.dag)])+" "+P.datum(t.dag)+" "+t.naam});
 var af=function(x){return new W.DistanceGoal(new W.Distance(Math.round(x*100)/100,"kilometers"))},sec=function(x){return new W.TimeGoal(new W.Duration(x,"seconds"))},tussen=function(a,z){return new W.HeartRateRangeAlert(new W.HeartRate(a),new W.HeartRate(z))},al=function(s,w){return tussen.apply(null,P.alarm(s,w))},hs=function(){return al("lopen","rustig")},mta=function(){return al("lopen","tempo")},b;
 if(fiets){var f=t.rit,o=f.blok,rust=function(){return al("fietsen","rustig")},min=function(x){return new W.TimeGoal(new W.Duration(x,"minutes"))};if(!o)c.addBlock(1).addStep("work",min(f.min),"Rustig",rust());
  else{c.addBlock(1).addStep("work",min(ritBegin(t)),"Rustig",rust());b=c.addBlock(o[0]);
   if(o[2]==="snel"){b.addStep("work",sec(20),"Snel trappen");b.addStep("recovery",sec(60),"Rustig")}
   else if(o[2]==="vlot"){b.addStep("work",min(1),"Vlot");b.addStep("recovery",min(2),"Rustig")}
   else{b.addStep("work",min(o[1]),o[2]==="tempo"?"Tempo":"Drempel",al("fietsen",o[2]));if(o[0]>1)b.addStep("recovery",min(t.soort==="l"?5:3),"Rustig")}
   if(o[2]!=="snel")c.cooldown=new W.Step(new W.OpenGoal())}}
 else if(t.fiets){c.warmup=new W.Step(af(1));c.addBlock(1).addStep("work",af(t.km-1),"Rustig zone 2",hs())}
 else if(t.soort==="t"){c.warmup=new W.Step(af(1.5));b=c.addBlock(t.x[0]);b.addStep("work",af(t.x[1]),"Marathontempo",mta());b.addStep("recovery",af(.4),"Rustig");c.cooldown=new W.Step(new W.OpenGoal())}
 else if(t.soort==="d"){c.warmup=new W.Step(af(1.5));b=c.addBlock(t.x[0]);b.addStep("work",new W.TimeGoal(new W.Duration(t.x[1],"minutes")),"Drempel",al("lopen","drempel"));b.addStep("recovery",sec(120),"Rustig");c.cooldown=new W.Step(new W.OpenGoal())}
 else if(t.soort==="l"&&t.x&&t.x.mp){var n=t.x.n,rs=t.km-1-t.x.mp-(n>1?n:0);c.warmup=new W.Step(af(1));c.addBlock(1).addStep("work",af(rs),"Rustig zone 2",hs());b=c.addBlock(n);b.addStep("work",af(t.x.mp/n),"Marathontempo",mta());if(n>1)b.addStep("recovery",af(1),"Rustig");c.cooldown=new W.Step(new W.OpenGoal())}
 else if(t.soort==="s"){c.warmup=new W.Step(af(1));c.addBlock(1).addStep("work",af(t.km-1-.2*t.x),"Rustig zone 2",hs());b=c.addBlock(t.x);b.addStep("work",sec(20),"Versnellen");b.addStep("recovery",sec(60),"Rustig")}
 else if(t.soort==="f"){c.warmup=new W.Step(af(1.5));b=c.addBlock(t.x);b.addStep("work",sec(60),"Vlot");b.addStep("recovery",sec(120),"Rustig");c.cooldown=new W.Step(new W.OpenGoal())}
 else if(t.soort==="h"||t.soort==="m")c.addBlock(1).addStep("work",af(t.soort==="h"?21.1:42.2),t.naam);
 else{c.warmup=new W.Step(af(1));c.addBlock(1).addStep("work",af(t.km-1),"Rustig zone 2",hs())}
 return W.encode(p)}
async function horloge(t){var n=(hoofd(P.DAG[P.weekdag(t.dag)])+" "+P.datum(t.dag).replace("/","-")+" "+t.naam.replace(/[+]/g,"en")+".workout"),f=new File([workout(t)],n,{type:"application/octet-stream"});
 try{if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f]});return}}catch(x){if(x.name==="AbortError")return}
 var u=URL.createObjectURL(f),a=e("a");a.href=u;a.download=n;document.body.append(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},60000)}
SUB.training=function(id){var t=plan.filter(function(x){return x.id===id})[0],v=vandaag();if(!t)return ga("Plan");if(t.run)return ga("Loop",["run",t.run.id]);heldTraining(t);titel(voluit(t.run?t.run.dag:t.dag)+", "+soortNaam(t));
 if(t.klaar){m.append(e("div","vol","Gedaan op de fiets",e("small","",voluit(t.dag)+", "+duur(t.klaar.min*60))));var rs=P.ritscore(t.klaar,t);if(rs){m.append(scorekop(rs.score,t.naam));rs.deel.forEach(function(d){m.append(onderdeel(d[0],d[1],d[2],d[3]))})}if(t.klaar.zelf)m.append(knop("link","Toch niet gedaan",function(){zet([{k:"gedaan:"+t.id,w:null}])}));return}
 m.append(h2(t.naam),e("p","sub",schatting(t)?"Ongeveer "+duur(schatting(t)):""));if(t.eerst&&t.eerst!==t.naam)m.append(e("p","sub","Aangepast, was "+t.eerst));
 // dezelfde training lopen of op de fiets, een lange loop ook half om half
 if(/[rlsfdt]/.test(t.soort)){var kz=t.soort==="l"?[["Lopen",null],["Deels fiets","d"],["Fiets","f"]]:[["Lopen",null],["Fiets","f"]];m.append(kies(kz.map(function(x){return x[0]}),kz.map(function(x){return x[1]}).indexOf(t.fiets||null),function(n){zet([{k:"fiets:"+t.id,w:kz[n][1]}])}))}
 stappen(t).forEach(function(s){m.append(rijtje(null,s[0],"",s[1],"grijs"))});
 if(!t.fiets&&(t.soort==="t"||t.soort==="l"&&t.x&&t.x.mp))m.append(rijtje(null,"Je doel op die hartslag","",P.tempo(mt())+" per km","grijs"));
 if(t.fiets){var ez=e("p","sub","Even zwaar voor je conditie, "+(t.fiets==="f"?"fiets of crosstrainer.":k(t.lopen.km-t.km)+" km minder lopen."));ez.style.marginTop="10px";m.append(ez)}
 m.append(knop("kn","Naar Apple Watch",function(){horloge(t)}),e("small","",(t.fiets==="d"?"Enkel het loopstuk, je rit start je daarna zelf. ":"")+"Kies Work-out, of bewaar in Bestanden en tik daar op het bestand."));
 if(t.fiets==="f"&&t.dag<=v)m.append(knop("kn2","Gedaan",function(){zet([{k:"gedaan:"+t.id,w:true}]);ga(tab)}),e("small","","Een rit die in Intervals komt, telt vanzelf."));
 m.append(h2("Verzetten"));var g=e("div","dagen"),a=P.tussen(v,t.week)<=7?v:t.week;for(var i=0;i<12;i++)(function(d){var q=P.verzet(plan,t,d,v);if(!q.ev&&!q.zelf)return;var b=knop(q.zelf?"aan":"",P.kort(d),function(){if(q.ev)zet(q.ev)});b.append(e("small","",q.zelf?"nu":q.met?"wissel":P.botst(plan,t,d)?"naast loop":"vrij"));g.append(b)})(P.plus(a,i));m.append(g);
 m.append(t.weg?knop("link",t.fiets==="f"?"Toch doen":"Toch lopen",function(){zet([{k:"weg:"+t.id,w:false}])}):knop("link",t.fiets==="f"?"Deze training overslaan":"Deze loop overslaan",function(){zet([{k:"weg:"+t.id,w:true}]);ga("Plan")}));if(t.eerst)m.append(knop("link","Terug naar "+t.eerst,function(){zet([{k:"pas:"+t.id,w:null}])}));
 if(t.fiets!=="f")m.append(h2("Je horloge instellen"),e("p","sub","Eén keer: Work-out, hardlopen buiten, drie puntjes, Voorkeuren, Work-outweergaven."),e("p","sub","Kies hartslag, huidig tempo, afstand, tijd en gemiddeld tempo. Rustig is een hartslag van "+P.HS.rustig+"."))};
// ---- oefeningen met een timer ----
// [naam, kort, seconden, kanten of aantal rondes, uitleg, rust ertussen, aantal keer]. Elke kant is een beurt.
// Met een aantal keer loopt er geen timer: je tikt zelf op Klaar. De seconden zijn dan enkel om de duur te schatten.
var LR=["links","rechts"],LR2=LR.concat(LR),
 OEF=[["Kuit rollen","naast het bot, nooit erop",90,LR,"Zit op de grond, rol traag van je enkel tot onder je knie.",6],["Kuit rekken, been gestrekt","links en rechts, 2 keer",30,LR2,"Handen tegen de muur, hiel op de grond, tenen recht vooruit.",6],["Kuit rekken, knie gebogen","links en rechts, 2 keer",30,LR2,"Zelfde houding, buig je achterste knie en hou je hiel op de grond.",6]],
 KO={binnen:["Binnenkant kuit rollen","naast het bot, nooit erop",60,LR,"Tenen licht naar binnen, andere been erover. Pijnlijk plekje? Blijf liggen en beweeg je voet op en neer.",10],
  bil:["Bil losmaken met een bal","harde bal onder je bil",60,LR,"Ga op je zij liggen met de bal onder je bil. Rol zacht, zoek een gevoelig plekje en blijf daar liggen.",10],
  muur:["Knie naar de muur","vuist tussen je tenen en de muur",30,["links, over je derde teen","rechts, over je derde teen","links, over je laatste teen","rechts, over je laatste teen"],"Zit op één knie en duw je voorste knie naar voren, hiel op de grond.",6],
  tenen:["Tenen optrekken","rug tegen de muur",40,2,"Benen schuin voor je, hielen op de grond. Trek je tenen op en laat traag zakken.",20,12],
  tippen:["Op je tippen met tennisbal","handen tegen de muur",40,2,"Klem de bal tussen je enkels. Ga op je tippen staan en zak traag terug.",20,12],
  knie:["Knie snel optrekken","met gewicht",30,["rechterbeen","linkerbeen","rechterbeen","linkerbeen"],"Eén been naar achter, gewicht aan die kant. Trek dat been snel op en breng het gewicht naar het midden.",15,12],
  kruis:["Snel wisselen in het kruis","op je tenen, met gewicht",20,3,"Voeten diagonaal in het kruis. Linkervoet voor is gewicht rechts, en omgekeerd. Wissel heel snel, je voeten blijven laag.",20,12],
  crunch:["Crunch met gewicht","rug op de grond, buik",40,3,"Knieën gebogen, gewicht op je borst. Rol je schouders traag van de grond en terug.",20],
  omgekeerd:["Omgekeerde crunch","rug op de grond, buik",40,3,"Trek je knieën naar je borst tot je billen loskomen. Zak traag terug.",20],
  boek:["Tikjes naar het boek","boek achter je hielen",20,3,"Sta op je tenen, je hielen net niet tegen het boek. Geef snelle tikjes naar achter.",20]},
 KS={kort:[KO.binnen,OEF[0],OEF[1]],los:[KO.binnen,OEF[0],KO.bil,KO.muur,OEF[1]],r:[KO.binnen,OEF[0],KO.bil,KO.muur,KO.tenen,KO.tippen,OEF[1]],v:[KO.binnen,OEF[0],KO.bil,KO.muur,KO.knie,KO.kruis,KO.boek,KO.tenen,KO.tippen,KO.crunch,KO.omgekeerd,OEF[1]]};
function beurten(L){var S=[];L.forEach(function(o,n){var r=typeof o[3]==="number"?Array.from({length:o[3]},function(_,j){return"ronde "+(j+1)+" van "+o[3]}):o[3];r.forEach(function(q,j){S.push({o:n,s:o[2],x:o[6]||0,kant:q,r:!S.length?6:j?o[5]:Math.max(10,o[5])})})});return S}
function kineMin(s){return Math.round(beurten(KS[s]).reduce(function(t,x){return t+x.s+x.r},0)/60)}
var geluid=null;function piep(hz){try{if(!geluid)return;var o=geluid.createOscillator(),g=geluid.createGain();o.frequency.value=hz;g.gain.value=.25;o.connect(g);g.connect(geluid.destination);o.start();o.stop(geluid.currentTime+.18)}catch(x){}}
function stop(){if(klok){clearInterval(klok.id);if(klok.scherm)klok.scherm.release().catch(function(){});klok=null}}
// klaar: wat er gebeurt als de laatste beurt voorbij is, of als je zegt dat het al gedaan is.
function oefenen(L,kop_,klaar){stop();var S=beurten(L),i=-1,over=0,eind=0,pauze=true,tus=false,ringC=2*Math.PI*92;
 var tijdB=e("b","","0:00"),ring=e("div","ring"),sv=svg(210,210,'<circle cx="105" cy="105" r="92" fill="none" stroke="var(--lv)" stroke-width="12"/><circle cx="105" cy="105" r="92" fill="none" stroke="var(--a)" stroke-width="12" transform="rotate(-90 105 105)"/>'),boog=sv.lastChild,nm=e("h2","mid",""),uit=e("p","sub mid",""),kn=e("div","kies"),lijst=e("div");ring.append(sv,tijdB);
 function tel(){return i>=0&&!tus?S[i].x:0}
 function duurNu(){return i<0?S[0].s:tus?S[i].r:S[i].s}
 function toon(){var s=S[Math.max(0,i)],r=pauze?over:Math.max(0,(eind-Date.now())/1000),c=Math.ceil(r);tijdB.textContent=Math.floor(c/60)+":"+twee(c%60);boog.setAttribute("stroke-dasharray",(ringC*r/duurNu()).toFixed(1)+" "+ringC);if(tel()){tijdB.textContent=tel()+"×";boog.setAttribute("stroke-dasharray",ringC+" "+ringC)}
  nm.textContent=(tus?"Klaar voor: ":"")+L[s.o][0]+", "+s.kant;uit.textContent=L[s.o][4];start.textContent=i<0?"Start":tel()?"Klaar":pauze?"Verder":"Pauze";
  Array.prototype.forEach.call(lijst.children,function(x,n){x.className="oef"+(i>=0&&n<s.o?" ok":n===s.o?" nu":"")})}
 function naar(n,w){if(n>=S.length){stop();piep(1100);klaar();return}i=Math.max(0,n);tus=!!w;over=tus?S[i].r:S[i].s;eind=Date.now()+over*1000;piep(tus?520:880);toon()}
 function tik(){if(pauze||tel())return;if(Date.now()>=eind)tus?naar(i):naar(i+1,true);else toon()}
 async function slaap(){try{if(klok&&navigator.wakeLock&&!klok.scherm)klok.scherm=await navigator.wakeLock.request("screen")}catch(x){}}
 var start=knop("aan","Start",function(){if(!geluid)try{geluid=new(window.AudioContext||window.webkitAudioContext)()}catch(x){}if(geluid&&geluid.resume)geluid.resume();if(i<0){pauze=false;naar(0,true);slaap();return}
  if(tel()){pauze=false;naar(i+1,true);slaap();return}
  if(pauze){eind=Date.now()+over*1000;pauze=false;slaap()}else{over=Math.max(0,(eind-Date.now())/1000);pauze=true}toon()});
 kn.append(knop("","Vorige",function(){if(i>=0){naar(i-1);if(pauze)over=S[i].s;toon()}}),start,knop("","Volgende",function(){naar(i+1);if(klok){if(pauze)over=S[i].s;toon()}}));
 L.forEach(function(o){lijst.append(e("div","oef",e("i"),e("span","",o[0],e("small","",o[1])),e("em","",(o[3].length||o[3])+" x "+(o[6]?o[6]+" keer":Math.floor(o[2]/60)+":"+twee(o[2]%60)))))});
 over=S[0].s;klok={id:setInterval(tik,200)};m.append(ring,nm,uit,kn,h2(kop_),lijst,knop("link","Al gedaan zonder timer",function(){stop();klaar()}));toon()}
SUB.rollen=function(rid){titel("Rollen en rekken");oefenen(OEF,"Je 8 minuten",function(){zet([{k:"rol:"+rid,w:true}]);ga("Plan");zegKort("Goed gedaan. Rollen en rekken is klaar.")})};
// d: de dag uit je schema. Afgevinkt wordt altijd vandaag, de dag dat je ze doet.
SUB.kine=function(d){var v=vandaag(),u=kineOp(d),s=u?u.soort:"r",l=["los","r","v"];titel(P.KINE[s]);
 if(u&&u.af){m.append(e("div","vol","Gedaan",e("small","",voluit(d))));kineStrook(d);KS[s].forEach(function(o){m.append(e("div","oef ok",e("i"),e("span","",o[0],e("small","",o[1])),e("em","","")))});
  m.append(knop("link","Toch niet gedaan",function(){var ma=P.maandag(d);zet([{k:"kine:"+d,w:null}].concat([0,1].filter(function(n){return P.w(K,"kine:"+ma+":"+n)===d}).map(function(n){return{k:"kine:"+ma+":"+n,w:null}})))}));return}
 m.append(e("p","sub",d===v?u&&u.reden||(u?"Vandaag":"Vandaag niet gepland"):voluit(d)),kies(["Los","Rustig","Volledig"],l.indexOf(s),function(n){zet([{k:"kinezet:"+d,w:l[n]}])}));
 oefenen(KS[s],"Je "+kineMin(s)+" minuten",function(){zet([{k:"kine:"+v,w:s}].concat(d!==v?[{k:"kinezet:"+d,w:"uit"}]:[]));var k=kineWeek(v).filter(function(x){return x.af}).length;ga("Plan");zegKort(k>1?"Goed gedaan. Al "+k+" keer kiné deze week.":"Goed gedaan. Je kiné is klaar.")});
 if(u&&d>=v)m.append(knop("link","Deze keer overslaan",function(){zet([{k:"kinezet:"+d,w:"uit"}]);ga(tab)}))};
// Bewaard wordt pas als de laatste oefening voorbij is, op de dag van dat moment.
SUB.kort=function(){titel("Korte sessie");oefenen(KS.kort,"Je "+kineMin("kort")+" minuten",function(){zet([P.kortZet(K,vandaag(),1)]);ga("Plan");zegKort("Goed gedaan. Je korte sessie is bewaard.")})};
// ---- wat nam je onderweg ----
var prod=null;async function producten(){if(prod)return prod;async function f(p,t){var r=await fetch(MAP+"/contents/"+p+"?ref="+t,{headers:kop(),cache:"no-store"});if(!r.ok)return[];return JSON.parse(new TextDecoder().decode(bytes((await r.json()).content.replace(/\s/g,""))))}
 var a=await Promise.all([f("invoer/producten.json","main"),f("catalogus_excel.json","mac")]),s=function(x){return String(x).toLowerCase().replace(/[^a-z0-9]/g,"")},u=a[0].filter(function(p){return!p.delen});a[1].forEach(function(x){x=x[1];if(x&&x.naam&&!u.some(function(p){return s(p.naam)===s(x.naam)}))u.push(x)});
 prod=u.map(function(p){return{naam:p.naam,stuk:!/^100 ?(g|gr|gram|ml|milliliter)$/i.test(p.per),ml:/ml|milli/i.test(p.per),kh:Number(String(p.kh).replace(",","."))}}).filter(function(p){return p.kh>0}).sort(function(a,b){return b.stuk-a.stuk||a.naam.localeCompare(b.naam,"nl")});return prod}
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
 var V=verspreid();l.forEach(function(x){var q=x.o&&x.o.kh,v=q&&V[q[2]];if(v&&q[0]>=v[0]-60&&q[0]<=v[1]+60)x.over=[(v[0]-r.start)/60,(v[1]-r.start)/60]});
 // met de hand genoteerd: enkel wat je suikerapp niet al kent
 var ken=function(m,v){return l.some(function(x){return Math.abs(x.kh-v)<.6&&Math.abs(x.m-m)<=30})};
 if(r.vast)(r.voor||[]).filter(function(x){return x.kh}).forEach(function(x){var s=(r.voor.filter(function(y){return y.snel&&Math.abs(y.min-x.min)<=30})[0]||{}).snel||0;if(!ken(-x.min,x.kh))l.push({m:-x.min,kh:x.kh,snel:s,wat:x.wat||""})});
 var o=P.w(K,"onderweg:"+r.id);if(o)o.eten.forEach(function(x){var m=o.wanneer===3?E/2:[.1,.5,.9][o.wanneer]*E;if(!l.some(function(y){return y.m>=0&&y.m<=E&&Math.abs(y.kh-x.kh)<.6}))l.push({m:m,kh:x.kh,snel:0,wat:x.naam,over:o.wanneer===3?[0,E]:null,ongeveer:o.wanneer===3?"verspreid":["in het begin","halfweg","op het einde"][o.wanneer],oud:x})});
 return l.sort(function(p,q){return p.m-q.m})}
// {oorspronkelijke tijd: [van, tot]}: eten dat je over je hele training verdeeld nam
function verspreid(){var V={},op={};(D.verspreid||[]).forEach(function(x){V[x[0]]=[x[1],x[2]]});invoer.concat(nieuwe).forEach(function(i){i.regels.split("\n").forEach(function(q){var d=q.split(";"),z={};if(d[1]!=="Verspreid")return;d[2].split("|").forEach(function(y){var j=y.indexOf("=");z[y.slice(0,j)]=Math.floor(Date.parse(y.slice(j+1))/1000)});var t=Math.floor(Date.parse(d[0])/1000);if(op[t]>z.op)return;op[t]=z.op;if(z.tot>z.van)V[t]=[z.van,z.tot];else delete V[t]})});return V}
function hoeveel(x){return[x.kh?k(x.kh)+" g":"",x.snel?k(x.snel)+" E":""].filter(Boolean).join(" en ")}
function wanneer(x,r){var E=(r.eind-r.start)/60,d=function(n){n=Math.round(n);return n<60?n+" min":Math.floor(n/60)+" u "+twee(n%60)};if(x.over)return"verspreid over je "+(r.fiets?"rit":"loop");if(x.ongeveer)return x.ongeveer;if(x.m<0)return d(-x.m)+" ervoor";if(x.m>E)return d(x.m-E)+" erna";return"na "+d(x.m)+(r.voorlopig||!r.km?"":", rond km "+Math.max(1,Math.round(x.m/E*r.km)))}
function perUur(r,l){var E=(r.eind-r.start)/60;return l.filter(function(x){return x.m>=0&&x.m<=E}).reduce(function(s,x){return s+x.kh},0)/(E/60)}
function weetEten(r){return r.bekend||!!P.w(K,"onderweg:"+r.id)||!!r.vast}
// Eén grafiek met alles op dezelfde tijdlijn. Je kiest zelf wat je ziet; hou je vinger stil om de waarden af te lezen, zoals in je suikerapp.
// Je suiker uitzetten geldt tot je de app opnieuw opent: een tik per ongeluk mag die lijn niet voorgoed verbergen.
var laag={suiker:true,hs:true,tempo:false,cad:false,eten:true},ruim=false;
function loopgrafiek(r,R,l){var E=(r.eind-r.start)/60,reeks=r.reeks||[],gl=(r.suiker&&r.suiker.reeks)||[],nuM=(Date.now()/1000-r.start)/60;if(!reeks.length&&gl.length<2&&!l.length)return null;
 var doos=e("div"),ks=e("div","lagen"),op=e("p","grafop",""),gr=e("div","graf"),G,gem=function(i){var q=reeks.map(function(p){return p[i]}).filter(Boolean);return q.length?q.reduce(function(a,b){return a+b},0)/q.length:null};
 function bouw(){var w={van:ruim?-90:0,tot:ruim?Math.max(E,Math.min(E+180,nuM)):E,E:E,R:R,laag:P.suikerdoel(E),aan:laag,uur:function(m){return uur(r.start+m*60)},reeks:reeks,g:gl,eten:l.filter(function(x){return x.kh}).map(function(x){return[x.m,x.kh,x.over||null,x.wat]}),fiets:r.fiets,marge:r.fiets?8:25,snel:l.filter(function(x){return x.snel}).map(function(x){return[x.m,x.snel]})};return w}
 var heeft={suiker:gl.length>1,hs:!!gem(2),tempo:!!gem(1),cad:!!gem(3),eten:true};
 function rust(){var t=gl.filter(function(p){return p[0]>=0&&p[0]<=E}).map(function(p){return p[1]}),kh=l.filter(function(x){return x.m>=0&&x.m<=E}).reduce(function(s,x){return s+x.kh},0);return{suiker:t.length?String(Math.min.apply(null,t)):"—",hs:heeft.hs?String(Math.round(r.hs||gem(2))):"—",tempo:heeft.tempo?r.voorlopig||!r.km?gang(r,gem(1)):gang(r,r.sec/r.km):"—",cad:heeft.cad?String(Math.round(gem(3))):"—",eten:k(kh)+" g"}}
 function cijfers(w){Array.prototype.forEach.call(ks.children,function(b){b.querySelector("b").textContent=w[b.dataset.l]})}
 function leeg(){cijfers(rust());op.textContent=heeft.suiker&&!laag.suiker?"Je suiker staat uit. Tik op Suiker om de lijn terug te zien.":"Laagste suiker, gemiddelden en wat je onderweg at. Je suiker tijdens het "+(r.fiets?"fietsen":"lopen")+": doel "+P.suikerdoel(E)+" tot 180, eronder rood. Hou je vinger op de grafiek voor een moment."}
 function teken_(){G=bouw();gr.innerHTML=Beeld.grafiek(G).svg;leeg()}
 function toonOp(x){var b=gr.getBoundingClientRect(),q=Beeld.lees(G,Beeld.minuut(G,(x-b.left)/b.width)),w=q.w;gr.querySelector(".wijzer").innerHTML=q.svg;
  cijfers({suiker:w.suiker?w.suiker<40?"LAAG":w.suiker>400?"HOOG":String(w.suiker):"—",hs:w.hs?String(w.hs):"—",tempo:w.tempo?gang(r,w.tempo):"—",cad:w.cad?String(w.cad):"—",eten:w.eten?k(w.eten)+" g":w.snel?k(w.snel)+" E":"—"});
  var mi=Math.round(q.m),hap=l.filter(function(y){return!y.over&&Math.abs(y.m-q.m)<=Math.max(2,(G.tot-G.van)/30)}).sort(function(a,b){return Math.abs(a.m-q.m)-Math.abs(b.m-q.m)})[0]||l.filter(function(y){return y.over&&q.m>=y.over[0]&&q.m<=y.over[1]})[0];op.textContent="Om "+uur(r.start+q.m*60)+(mi<0?", "+(-mi)+" min voor je start":mi>E?", "+Math.round(mi-E)+" min na je "+(r.fiets?"rit":"loop"):", na "+mi+" min")+(hap?": "+(hap.wat?hap.wat+", ":"")+hoeveel(hap)+(hap.over?" verspreid":""):"")}
 Beeld.LAGEN.forEach(function(q){var b=knop(laag[q[0]]&&heeft[q[0]]?"aan":"","",function(){laag[q[0]]=!laag[q[0]];b.classList.toggle("aan",laag[q[0]]);b.setAttribute("aria-pressed",laag[q[0]]);bewaar("grafiek",{laag:laag,ruim:ruim});teken_()});b.append(e("b","",""),r.fiets&&q[0]==="tempo"?"Snelheid":q[1]);b.dataset.l=q[0];b.disabled=!heeft[q[0]];b.setAttribute("aria-pressed",laag[q[0]]);b.style.setProperty("--kl",{suiker:"var(--a0)",hs:"var(--no)",tempo:"var(--lt)",cad:"var(--lc)",eten:"var(--eet)"}[q[0]]);ks.append(b)});
 // vinger even stilhouden of opzij slepen leest af; op en neer schuift gewoon de pagina
 var X0=null,Y0=0,leest=false,wek=null;function los(){clearTimeout(wek);X0=null;if(leest){leest=false;gr.querySelector(".wijzer").textContent="";leeg()}}
 function begin(x,y){X0=x;Y0=y;clearTimeout(wek);wek=setTimeout(function(){if(X0!==null){leest=true;toonOp(X0)}},220)}
 function schuif(x,y,houd){if(X0===null)return;if(!leest){var dx=Math.abs(x-X0),dy=Math.abs(y-Y0);if(dx<8&&dy<8)return;clearTimeout(wek);if(dy>dx){X0=null;return}leest=true}houd();toonOp(x)}
 gr.addEventListener("touchstart",function(v){if(v.touches.length===1)begin(v.touches[0].clientX,v.touches[0].clientY);else los()},{passive:true});gr.addEventListener("touchmove",function(v){schuif(v.touches[0].clientX,v.touches[0].clientY,function(){if(v.cancelable)v.preventDefault()})},{passive:false});gr.addEventListener("touchend",los);gr.addEventListener("touchcancel",los);gr.addEventListener("contextmenu",function(v){v.preventDefault()});
 gr.addEventListener("pointermove",function(v){if(v.pointerType==="mouse"){leest=true;toonOp(v.clientX)}});gr.addEventListener("pointerleave",function(v){if(v.pointerType==="mouse")los()});
 teken_();doos.append(h2(r.fiets?"Je rit":"Je loop"),kies(["Tijdens","Ervoor en erna"],ruim?1:0,function(i){ruim=!!i;bewaar("grafiek",{laag:laag,ruim:ruim});Array.prototype.forEach.call(doos.querySelectorAll(".kies button"),function(b,n){b.classList.toggle("aan",n===i);b.setAttribute("aria-pressed",n===i)});teken_()}),ks,op,gr);return doos}
SUB.rit=function(id){sport=1;loop(fietsen.map(function(r){return r.id}).indexOf(id))};SUB.run=function(id){sport=0;loop(runs.map(function(r){return r.id}).indexOf(id))};TAB.Loop=function(){if(sport===null)sport=fietsen[0]&&(!runs[0]||fietsen[0].start>runs[0].start)?1:0;loop(0)};
var vorm=null; // {id van de loop, x: hapje of null}
function hapVorm(r,x){var f=e("form","ed",e("h3","",x?"Verbeteren":"Toevoegen")),kz=e("div","kz"),wat=x?x.wat:"",zelf=e("input","zelf"),hint=e("small","",""),fout=e("p","slecht",""),b=knop("vol","Bewaren",function(){}),raak=!!x,zeker="",alles=[];
 f.noValidate=true;b.type="submit";zelf.placeholder="Wat was het?";zelf.maxLength=60;zelf.autocomplete="off";zelf.hidden=true;fout.hidden=true;fout.setAttribute("role","alert");
 function veld(n,t,v){var i=e("input");i.type=t;i.value=v;if(t!=="time"){i.inputMode="decimal";i.placeholder="0";i.autocomplete="off"}var l=e("label","",n,i);l.i=i;return l}
 var u=veld("Uur","time",x&&!x.ongeveer?uur(r.start+x.m*60):""),kh=veld("Eten (g)","text",x&&x.kh?k(x.kh):""),sn=veld("Snel (E)","text",x&&x.snel?k(x.snel):"");
 var vaak={};runs.concat(fietsen.slice(0,12)).forEach(function(q){hapjes(q).forEach(function(y){if(y.wat&&y.kh&&!/^\d/.test(y.wat))vaak[y.wat.toLowerCase()]=(vaak[y.wat.toLowerCase()]||0)+1})});
 var top=Object.keys(vaak).sort(function(a,c){return vaak[c]-vaak[a]}).slice(0,5);
 var over=!!(x&&x.over),wis_=x&&x.over,ov=knop("overal","",function(){zetOver(!over)});
 function zetOver(w){over=w;ov.classList.toggle("aan",w);ov.setAttribute("aria-pressed",w);u.hidden=w;sn.hidden=w;fout.hidden=true;ov.textContent=(w?"✓ ":"")+"Verspreid over je hele "+(r.fiets?"rit":"loop")}
 function tik(n){wat=n;if(!x&&/sportdrank|isoto|bidon/i.test(n))zetOver(true);zelf.hidden=true;var p=alles.filter(function(q){return q.naam.toLowerCase()===n.toLowerCase()})[0];hint.textContent=p?hoofd(p.naam)+": "+k(p.kh)+" g per "+(p.stuk?"stuk":p.ml?"100 ml":"100 g"):"";if(p&&p.stuk&&!raak)kh.i.value=k(p.kh);chips()}
 function chips(){kz.textContent="";var l=top.slice(),z=zelf.hidden?"":zelf.value.trim().toLowerCase();alles.forEach(function(p){var n=p.naam.toLowerCase();if(l.indexOf(n)<0&&(z?n.indexOf(z)>=0:p.stuk&&l.length<5))l.push(n)});if(z)l=l.filter(function(n){return n.indexOf(z)>=0}).slice(0,6);if(wat&&zelf.hidden&&l.indexOf(wat.toLowerCase())<0)l.unshift(wat);
  l.forEach(function(n){var c=knop(zelf.hidden&&wat&&n.toLowerCase()===wat.toLowerCase()?"aan":"",hoofd(n),function(){tik(n)});kz.append(c)});kz.append(knop(zelf.hidden?"":"aan","Iets anders",function(){zelf.hidden=false;hint.textContent="";wat=zelf.value.trim();chips();zelf.focus()}))}
 zelf.addEventListener("input",function(){wat=zelf.value.trim();chips()});kh.i.addEventListener("input",function(){raak=kh.i.value!==""});f.addEventListener("input",function(){fout.hidden=true;zeker="";b.textContent="Bewaren"});chips();producten().then(function(p){alles=p;chips()}).catch(function(){});
 function dicht(){vorm=null;teken()}
 zetOver(over);f.append(kz,zelf,hint,ov,e("div","edv",u,kh,sn),fout,e("div","twk",knop("","Annuleer",dicht),b));
 function legUit(x2){ // wat vroeger zonder uur genoteerd was, verdwijnt uit die oude notitie
  var o=P.w(K,"onderweg:"+r.id);if(x&&x.oud&&o)zet([{k:"onderweg:"+r.id,w:{eten:o.eten.filter(function(q){return!(q.naam===x.oud.naam&&q.kh===x.oud.kh)}),wanneer:o.wanneer,zwaar:o.zwaar}}]);return x2}
 f.addEventListener("submit",function(ev){ev.preventDefault();var g=getal(kh.i.value),s=getal(sn.i.value),stop=function(t){fout.textContent=t;fout.hidden=false},t=null;
  if(isNaN(g)||isNaN(s)){stop("Gebruik alleen cijfers, bv. 22 of 12,5.");return}if(s%1){stop("Geef hele eenheden in, bv. 2.");return}if(over)s=0;if(!g&&!s){stop("Vul minstens één waarde in.");return}if(!over&&!u.i.value){stop("Kies een uur.");return}
  // verspreid: voor de berekeningen telt het halfweg, op een minuut waar nog niets staat
  if(over){if(!(x&&x.over&&x.o)){t=Math.round((r.start+r.eind)/2);var bezet=hapjes(r);while(t<r.eind-60&&bezet.some(function(y){return y!==x&&Math.abs(r.start+y.m*60-t)<60}))t+=60}}
  else if(!(x&&!x.ongeveer&&!x.over&&u.i.value===uur(r.start+x.m*60))){[-1,0,1].forEach(function(d){var q=new Date(P.plus(r.dag,d)+"T"+u.i.value)/1000;if(q>=r.start-10800&&q<=r.eind+21600)t=q});if(t===null){stop("Kies een uur van 3 uur voor tot 6 uur na je "+(r.fiets?"rit":"loop")+".");return}if(t>Date.now()/1000+600){stop("Dit uur ligt in de toekomst.");return}}
  var v=(g&&s&&g/s<3?"Weinig koolhydraten voor zoveel insuline: zijn de cijfers omgewisseld? ":"")+(s>=20||g>=250?"Dat is ongewoon veel. ":""),nu=[g,s,u.i.value].join();if(v&&zeker!==nu){zeker=nu;stop(v+"Je bewaart: "+hoeveel({kh:g,snel:s})+".");b.textContent="Ja, dit klopt";return}
  var o=x&&x.o||null,l=ivRegels(o,{kh:g,snel:over&&o&&o.snel?o.snel[1]:s},t),n=wat.replace(/[;|=\s]+/g," ").trim().toLowerCase(),bij=o&&o.kh?o.kh[2]:t===null?Math.floor(o.snel[0]):t;if(g&&n&&n!==(x?x.wat.toLowerCase():""))l.push(ivTijd(bij)+";Wat;"+n+"|op="+ivTijd(Date.now()/1000));
  // een product per stuk ook met zijn aantal bewaren, voor je calorieën en om terug te vinden wat je at
  var pr=alles.filter(function(q){return q.stuk&&q.naam.toLowerCase()===n})[0],st=pr?Math.round(g/pr.kh*100)/100:0;if(!(o&&o.kh)&&st>=.1)l.push(ivTijd(bij)+";Producten;"+ivGetal(st)+" "+pr.naam+"="+ivGetal(g));
  if(over!==!!wis_||over&&!(x&&x.o))l.push(ivTijd(bij)+";Verspreid;van="+ivTijd(r.start)+"|tot="+ivTijd(over?r.eind:r.start)+"|op="+ivTijd(Date.now()/1000));
  vorm=null;legUit();if(l.length)stuurInvoer(l);teken();zegKort("Bewaard. Het staat ook in je suikerapp.")});
 if(x){var w=knop("edw","Wis deze invoer",function(){if(!w.z){w.z=1;w.textContent="Zeker? Tik nog eens om te wissen";return}vorm=null;legUit();if(x.o)stuurInvoer(ivRegels(x.o,{},null));teken();zegKort("Gewist, ook in je suikerapp.")});f.append(w)}
 return f}
function fasen(r,l){var E=(r.eind-r.start)/60,weet=weetEten(r);[["Ervoor",function(x){return x.m<0}],["Tijdens",function(x){return x.m>=0&&x.m<=E}],["Erna",function(x){return x.m>E}]].forEach(function(q,n){var z=l.filter(q[1]),kh=z.reduce(function(s,x){return s+x.kh},0),sn=z.reduce(function(s,x){return s+x.snel},0);
  m.append(e("div","fase",e("h3","",q[0]),e("span","",z.length?hoeveel({kh:kh,snel:sn})+(n===1&&kh?", "+Math.round(perUur(r,l))+" g per uur":""):n===2&&Date.now()/1000<r.eind+3600?"":(n===2?r.bekend:weet)?"niets":"niet ingegeven")));
  z.forEach(function(x){var i=l.indexOf(x),kan=!!(x.o||x.oud),c=[e("span","",x.wat?hoofd(x.wat):x.kh?"Eten":"Insuline",e("small","",wanneer(x,r))),e("b","",hoeveel(x))],o=kan?knop("tl","",function(){vorm=vorm&&vorm.i===i?null:{id:r.id,i:i};teken()}):e("div","tl");c.forEach(function(y){o.append(y)});m.append(o);if(kan&&vorm&&vorm.id===r.id&&vorm.i===i)m.append(hapVorm(r,x))})});
 if(vorm&&vorm.id===r.id&&vorm.i===-1)m.append(hapVorm(r,null));else m.append(knop("link","+ Toevoegen",function(){vorm={id:r.id,i:-1};teken()}))
 if(r===(r.fiets?fietsen:runs)[0]&&!l.some(function(x){return x.m>=0&&x.m<=E})&&!P.w(K,"onderweg:"+r.id)&&!vorm)m.append(knop("link","Niets genomen onderweg",function(){zet([{k:"onderweg:"+r.id,w:{eten:[],wanneer:1,zwaar:1}}])}))}
function training(r){return plan.filter(function(t){return t.run===r})[0]||null}
function rittraining(r){return plan.filter(function(t){return t.klaar&&t.klaar.id===r.id})[0]||null}
function scoreVan(r){return r.fiets?P.fietsscore(r,rittraining(r)):P.loopscore(r,training(r),mt())}
var eetOpen=false; // staat de lijst onder "Eten en suiker" open?
function loop(n){n=Math.max(0,n);var F=sport===1,lijst=F?fietsen:runs,r=lijst[n];$("terug").hidden=n<=0&&!sub;if(!sub)m.append(kies(["Lopen","Fietsen"],F?1:0,function(i){sport=i;ga("Loop")}));if(!r){m.append(e("p","sub",F?"Nog geen rit.":"Nog geen loop."));return}var s=r.suiker||{},l=hapjes(r);
 function naar(i){vorm=null;ga("Loop",i>0?[F?"rit":"run",lijst[i].id]:null)}var vo=knop("","‹",function(){naar(n+1)}),na=knop("","›",function(){naar(n-1)});vo.disabled=n>=lijst.length-1;na.disabled=n<=0;vo.setAttribute("aria-label",F?"Vorige rit":"Vorige loop");na.setAttribute("aria-label",F?"Volgende rit":"Volgende loop");
 var t=F?rittraining(r):training(r),S=scoreVan(r),R=F?P.fietsgrens(t):P.bovengrens(t),E=(r.eind-r.start)/60;
 var hl=(r.reeks||[]).filter(function(p){return p[2]}).map(function(p){return[p[0],p[2]]}),soort=F?"rit":t?soortNaam(t):"loop";
 held({kl:soortKleur(t),beeld:hl.length>3?Beeld.hartlijn(hl,R):Beeld.golf(),score:S?kleur(S.score):"",groot:S?S.score:r.voorlopig?duur(r.sec).replace(" min",""):k(r.km),klein:(S?"van 100":r.voorlopig?r.sec<3570?"minuten":"onderweg":"kilometer")+"|"+soort});titel(voluit(r.dag));$("naast").append(vo,na);
 if(r.voorlopig)m.append(e("p","sub","Je "+(F?"rit":"loop")+" komt binnen. Afstand, "+(F?"snelheid":"tempo")+", hartslag en score verschijnen hier vanzelf."));
 m.append(e("section","k vier",e("div","",e("b","",r.voorlopig?"—":k(r.km)),e("small","","km")),e("div","",e("b","",duur(r.sec).replace("u",":").replace(" min","")),e("small","",r.sec<3570?"min":"uur")),e("div","",e("b","",r.voorlopig?"—":gang(r,r.sec/r.km)),e("small","",F?"km per uur":"per km")),e("div","",e("b","",r.hs?String(Math.round(r.hs)):"—"),e("small","","hartslag"))));
 var g=loopgrafiek(r,R,l);if(g)m.append(g);
 if(S){m.append(scorekop(S.score,S.zin));S.deel.forEach(function(d){m.append(onderdeel(d[0],d[1],d[2],d[3]))})}
 if((r.perkm||[]).length){var af=0;m.append(e("div","kop2",h2(F?"Per 5 km":"Per kilometer"),e("small","",(F?"km/u, ":"")+"hartslag, "+(R===P.grens(F?"fietsen":"lopen",2)[1]?"doel ":"")+"hoogstens "+R)));r.perkm.forEach(function(x){af+=x[0];var te=x[2]>R,b=e("div","balk"),i=e("i");i.style.width=Math.max(4,Math.min(100,2*(x[2]-R)+82))+"%";b.append(i);m.append(e("div","km"+(te?" te":""),e("span","",x[0]<(F?4.75:.95)?k(af):String(Math.round(af))),e("span","",gang(r,x[1])),b,e("b","",x[2]?String(x[2]):"—")))})}
 // eten en suiker: ervoor, onderweg en erna. Een tik toont alles, om te verbeteren of toe te voegen.
 var weet=weetEten(r),som=function(f){return l.filter(f).reduce(function(s,x){return s+x.kh},0)},open=eetOpen||!!vorm,vak=function(n,kh,ken,tekst,laag){return e("span","",e("small","",n),e("b","",kh||ken?k(kh)+" g":"—"),e("small",laag?laag<70?"slecht":"goed":"",tekst))};
 var ek=knop("vier eet","",function(){eetOpen=!open;vorm=null;teken()});ek.setAttribute("aria-expanded",open);
 ek.append(vak("Ervoor",som(function(x){return x.m<0}),weet,s.start?"start "+s.start:""),vak("Onderweg",som(function(x){return x.m>=0&&x.m<=E}),weet,s.tijdens?"laagst "+s.tijdens[0]:"",s.tijdens&&s.tijdens[0]),vak("Erna",som(function(x){return x.m>E}),r.bekend,s.erna?"laagst "+s.erna[0]:"",s.erna&&s.erna[0]));
 m.append(h2("Eten en suiker"),ek);if(open)fasen(r,l);else m.append(knop("link","Bekijk of verbeter",function(){eetOpen=true;teken()}));
 if(!F&&r.dag>=P.START)m.append(naLoop(r));
 // oefenen: hoeveel je at op je lange lopen en wat je suiker deed
 var lang=runs.filter(function(x){return!x.voorlopig&&x.km>=10&&weetEten(x)}).slice(0,6);if(!F&&lang.length){m.append(h2("Oefenen voor Hannover"),e("small","","Je lange lopen: gram per uur en je laagste suiker tijdens het lopen."));lang.forEach(function(x){var q=x.suiker||{},la=q.tijdens?q.tijdens[0]:null; // enkel onderweg: wat erna gebeurt, zegt niets over je gram per uur
  m.append(rijtje(kmT(x)+" km",Math.round(perUur(x,hapjes(x)))+" g per uur",(+x.dag.slice(8))+" "+MND[+x.dag.slice(5,7)-1],la===null?"—":"laagst "+la,la===null?"grijs":la<70?"slecht":"goed",x===r?null:function(){naar(runs.indexOf(x))}))})}
 if(lijst.length>1){m.append(h2(F?"Andere ritten":"Andere lopen"));lijst.forEach(function(x,i){var q=scoreVan(x);if(x!==r)m.append(rijtje(P.datum(x.dag),kmT(x)+(F&&!x.km?"":" km"),x.voorlopig?duur(x.sec):gang(x,x.sec/x.km)+(F?" km per uur":" per km")+(x.hs?", hartslag "+Math.round(x.hs):""),q?String(q.score):x.voorlopig&&x.dag>=P.START?"score volgt":"Bekijk",q?"cijf "+kleur(q.score):"",function(){naar(i)}))})}}
// ---- Suiker ----
function baan(r){var B=190,X=function(v){return 6+(Math.max(45,Math.min(235,v))-45)*(B-12)/190},s=r.suiker.start,l=P.laagste(r)[0],u='<rect x="'+X(70)+'" width="'+(X(180)-X(70))+'" y="0" height="26" class="zone"/>';
 if(s)u+='<line x1="'+X(l)+'" x2="'+X(s)+'" y1="13" y2="13" class="bl"/><circle cx="'+X(s)+'" cy="13" r="5" class="bs"/>';u+='<circle cx="'+X(l)+'" cy="13" r="6" class="'+(l<70?"no":"okv")+'"/>';return svg(B,26,u)}
function gegeten(r){var E=P.duurmin(r),l=hapjes(r),g=function(f){return l.filter(f).reduce(function(s,x){return s+x.kh},0)};return{weet:weetEten(r)||l.some(function(x){return x.kh}),voor:g(function(x){return x.m<0}),onder:g(function(x){return x.m>=0&&x.m<=E})}}
var filter=0;TAB.Suiker=function(){var l=runs.filter(function(r){return P.laagste(r)&&(filter===0||P.lang(P.duurmin(r))===(filter===2))}),S=P.suikerkop(l);
 if(l.length){var la=P.laagste(l[0]);held({beeld:Beeld.halters(l.slice(0,7).reverse().map(function(r){return[r.suiker.start||null,P.laagste(r)[0]]})),zij:true,groot:S.n-S.laag,klein:"van "+S.n+" lopen|zonder laag",tweede:S.start?String(S.start):"—",onder:"je gewone start,|gezakt tot "+la[0]+"|bij je laatste loop"});titel("Suiker rond je lopen")}
 m.append(kies(["Alle","Tot 45 min","Langer"],filter,function(i){filter=i;teken()}));if(!l.length){m.append(e("p","sub","Nog geen loop."));return}
 if(S.zonder)m.append(h2("Je start"),rijtje(null,"Als het goed ging","zonder laag tijdens of erna",String(S.zonder),"cijf"));
 m.append(e("div","kop2",h2("Van start naar laagst"),e("small","","laagst")));
 l.forEach(function(r){var v=P.laagste(r)[0],q=gegeten(r),b=knop("baan","",function(){ga("Loop",["run",r.id])});
  b.append(e("span","",kmT(r)+" km",e("small","",P.datum(r.dag))),baan(r),e("b",v<70?"slecht":"",String(v)),e("small","",(r.suiker.start?"start "+r.suiker.start+", ":"")+(!q.weet?"eten niet ingegeven":[q.voor?k(q.voor)+" g ervoor":"",q.onder?k(q.onder)+" g onderweg":""].filter(Boolean).join(", ")||"niets gegeten")));m.append(b)});
 m.append(e("p","sub onder","Open bolletje: je start. Vol bolletje: je laagste tot 6 uur na de loop. Vlak: 70 tot 180."));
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
 var l=M&&M.punten.length?M.punten[M.punten.length-1]:null;held(l?{beeld:Beeld.doel(M.punten,M.vorig,299,P.tempo),zij:true,groot:c.score,klein:"van 100|klaar voor 3u30",score:kleurC(c.score),tweede:P.tempo(l[1]),onder:"per km op je|marathonhartslag,|doel 4:59"}:{groot:c.score,klein:"van 100|klaar voor 3u30",score:kleurC(c.score)});
 m.append(h2("Waar je staat"));
 [["basis","Basisconditie",function(x){return"al je sporten uit Intervals samen, nu "+x.nu+", doel 40"}],["tempo","Tempo bij rustige hartslag",function(x){return(x.n?x.n+" lopen samen, ":"")+"nu "+P.tempo(x.nu)+" per km, doel 5:35"}],["lang","Lange lopen",function(x){return"je 3 langste gemiddeld "+k(x.nu)+" km, doel 23 km"}],["uithouding","Uithouding",function(x){return"tweede helft gemiddeld "+k(Math.max(0,x.nu))+"% trager, doel 5%"}]].forEach(function(q){var x=d[q[0]];m.append(x?e("div","deel",e("div","",e("span","",q[1]),e("b",kleurC(x.score),String(x.score))),balk(x.score/100,kleurC(x.score)),e("small","",q[2](x))):e("div","deel",e("div","",e("span","",q[1]),e("b","","—")),e("small","",q[0]==="uithouding"?"vanaf 2 lange rustige lopen":"nog te weinig metingen")))});
 var pt=(c.verloop||[]).concat([[vandaag(),c.score]]);if(pt.length>2){var B=350,n=pt.length,X=function(i){return 14+i*(B-28)/Math.max(1,n-1)},lo=Math.min.apply(null,pt.map(function(p){return p[1]}))-5,hi=Math.max.apply(null,pt.map(function(p){return p[1]}))+5,Y=function(v){return 24+(hi-v)*62/(hi-lo)};
  m.append(h2("Je conditie per week"),svg(B,112,'<path class="gl" d="M'+pt.map(function(p,i){return X(i).toFixed(1)+" "+Y(p[1]).toFixed(1)}).join("L")+'"/>'+pt.map(function(p,i){return i===0||i===n-1?'<circle class="p" r="5" cx="'+X(i)+'" cy="'+Y(p[1])+'"/>'+tx(X(i),Y(p[1])-9,p[1],"t",i?"end":"start")+tx(X(i),108,P.datum(p[0]),"",i?"end":"start"):""}).join("")))}
 if(l)m.append(h2("Je tempo op marathonhartslag"),e("p","sub","Doel 4:59 bij hartslag "+P.HS.tempo+(P.tussen(l[2],vandaag())>14?", laatst gemeten op "+P.datum(l[2]):"")),doelgrafiek(M));
 gent();
 var v=vandaag(),w=[],ma=P.maandag(v);for(var i=4;i>=0;i--){var a=P.plus(ma,-7*i),b=P.plus(a,7);w.push([a,runs.filter(function(r){return r.dag>=a&&r.dag<b}).reduce(function(s,r){return s+r.km},0)])}var mx=Math.max(10,Math.max.apply(null,w.map(function(x){return x[1]})));
 m.append(h2("Kilometer per week"),svg(350,108,w.map(function(x,i){var h=70*x[1]/mx;return'<rect x="'+(i*70+10)+'" width="50" rx="6" y="'+(88-Math.max(3,h))+'" height="'+Math.max(3,h)+'" class="bar"/>'+tx(i*70+35,82-h,k(x[1]),"t","middle")+tx(i*70+35,103,P.datum(x[0]),"","middle")}).join("")));
 var l=D.act.filter(function(a){return P.tussen(a.dag,v)<7});if(l.length){m.append(h2("Wat telde mee, 7 dagen"));l.forEach(function(a){m.append(rijtje(P.kort(a.dag),a.sport,a.min+" min",a.belasting+" punten",a.sport==="Gym"?"grijs":"goed"))})}
 m.append(h2("Zones"),rijtje(null,"Lopen en fietsen","je zones voor je Apple Watch","Bekijk","",function(){ga("Conditie",["zones"])}))};
SUB.zones=function(){titel("Je zones");m.append(e("p","sub","Je horloge heeft één stel zones voor alle sporten: neem die van lopen."));
 [["Lopen","lopen"],["Fietsen","fietsen"]].forEach(function(s){m.append(h2(s[0]));P.ZONES[s[1]].zones.forEach(function(z,i){m.append(rijtje(null,"Zone "+(i+1)+", "+z[0].toLowerCase(),z[3]+(s[1]==="lopen"&&i===2?", mik op "+P.HS.tempo:""),z[1]===null?"tot "+z[2]:z[2]===null?"vanaf "+z[1]:z[1]+"–"+z[2],"cijf"))})})};
// ---- start ----
(async function(){sleutel=await lees("sleutel")||null;token=await lees("token")||null;rij=(await lees("rij")||[]);invoer=(await lees("invoer")||[]);klad=await lees("gymklad")||{};var gk=await lees("grafiek");if(gk&&gk.laag){laag=gk.laag;laag.suiker=true;ruim=!!gk.ruim}vraagS=await lees("vraag")||null;await starten();stuur();invoerWeg()})();
setInterval(function(){if(!document.hidden&&sleutel&&!bijwerk)haal()},3e5);
})();
