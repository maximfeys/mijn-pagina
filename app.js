"use strict";
(function(){
var X=null,vraagTijd=0,vraagStand=0,stand=0,rij=[],token=null,gelezen=null,zeker="";
var $=function(i){return document.getElementById(i)},pak=null,sleutel=null,getoond="";
function bytes(s){return Uint8Array.from(atob(s),function(c){return c.charCodeAt(0)})}
function zeg(t){$("melding").textContent=t||"";$("melding").hidden=!t}
// Een melding die vanzelf verdwijnt.
var goedNr=0;
// Geel is voor problemen en vragen; wat gelukt is staat 10 seconden in een groene regel, met Ongedaan als er een invoer bij hoort.
function groen(t,r){var nr=++goedNr;if(!$("melding").hidden)zeg("");$("goedtekst").textContent=t;$("goedweg").hidden=!r;$("goedweg").onclick=function(){groenWeg();weghalen(r)};$("goedprik").hidden=true;$("goed").hidden=false;setTimeout(function(){if(nr===goedNr)groenWeg()},10000)}
function groenWeg(){if(X)$("goedprik").hidden=true;goedNr++;$("goed").hidden=true}
// Na elke invoer: bovenaan staan en zien wat er bewaard is.
// spuit: tijd van een net bewaarde spuit. Dan vraagt de groene regel ook waar je prikte, en blijft ze 2 minuten staan.
function bewaard(r,t,spuit){var los="Bewaard op je iPhone. Vertrekt zodra er verbinding is.";window.scrollTo(0,0);groen(navigator.onLine||r.klaar?t:los,r);if(spuit&&X){goedNr++;X.prik(spuit);var ik=goedNr;setTimeout(function(){if(ik===goedNr)groenWeg()},12e4)}var nr=goedNr;zendt.then(function(){if(nr===goedNr&&!r.klaar)$("goedtekst").textContent=los})}
function zegKort(t){zeg(t);setTimeout(function(){if($("melding").textContent===t)zeg("")},6000)}
// De sleutel wordt niet-uitleesbaar bewaard in de opslag van dit toestel.
function db(mode,f){return new Promise(function(ok,nee){var o=indexedDB.open("mijn-pagina",1);
 o.onupgradeneeded=function(){o.result.createObjectStore("s")};o.onerror=function(){nee(o.error)};
 o.onsuccess=function(){var t=o.result.transaction("s",mode),r=f(t.objectStore("s"));t.oncomplete=function(){ok(r.result);o.result.close()};t.onerror=function(){nee(t.error)}}})}
function bewaar(k,v){return db("readwrite",function(s){return s.put(v,k)}).catch(function(){})}
function lees(k){return db("readonly",function(s){return s.get(k)}).catch(function(){return null})}
async function afleiden(ww){var b=await crypto.subtle.importKey("raw",new TextEncoder().encode(ww.normalize("NFC")),"PBKDF2",false,["deriveKey"]);
 return crypto.subtle.deriveKey({name:"PBKDF2",hash:"SHA-256",salt:bytes(pak.zout),iterations:pak.rondes},b,{name:"AES-GCM",length:256},false,["decrypt"])}
async function open(k,p){p=p||pak;var r=await crypto.subtle.decrypt({name:"AES-GCM",iv:bytes(p.iv)},k,bytes(p.data));
 if(p.pers==="gzip")r=await new Response(new Blob([r]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();return JSON.parse(new TextDecoder().decode(r))}
// Elke rij die open kan, met een naam die in het volgende pakket dezelfde is.
function rijen(){var n={};return Array.prototype.map.call(document.querySelectorAll("#inhoud details"),function(e){var s=e.querySelector("summary"),k=e.dataset.k||(s?s.textContent:"");n[k]=(n[k]||0)+1;return[k+"|"+n[k],e]})}
function toon(d){
 if(getoond!==pak.iv){var aan=Array.prototype.map.call(document.querySelectorAll("#inhoud input:checked"),function(e){return e.id}),op=rijen().filter(function(x){return x[1].open}).map(function(x){return x[0]}),y=window.scrollY;
  $("inhoud").innerHTML=d.html;aan.forEach(function(i){var e=$(i);if(e)e.checked=true});getoond=pak.iv;indelen();rijen().forEach(function(x){x[1].open=op.indexOf(x[0])>=0});stand=d.tijd;if(window.scrollY!==y)window.scrollTo(0,y)}
 tegel();actiefTonen();
 if(!$("slot").hidden)zeg("");$("slot").hidden=true;$("weg").hidden=false;stand=d.tijd;var k=invoerTonen();
 if(formNu()==="invoer"&&!$("eetsug").contains(document.activeElement))eetSug();toestand();return k}
// ---- Blad Ratio: één keuze. Automatisch kijkt naar de laatste trainingen, de rest toont alle ratio's van die keuze. ----
var keuze=null,keuzeTijd=0,VOOR=["tijdens","0–1 u vooraf","1–2 u vooraf","2–3 u vooraf"],NA=["0–1 u erna","1–3 u erna"];
function dagdeel(){var h=new Date().getHours();return h>=4&&h<11?"ontbijt":h>=11&&h<16?"middag":"avond"}
function duurNaam(G,s,min){var l=G.duur[s];if(!l)return"";for(var i=0;i<l.length;i++)if(min<l[i][0])return l[i][1];return l[l.length-1][1]}
function uur(t){var d=new Date(t*1000);return twee(d.getHours())+":"+twee(d.getMinutes())}
function geleden(sec){var m=Math.max(0,Math.round(sec/60));return m<60?m+" min":Math.floor(m/60)+" u "+twee(m%60)}
// De situatie op dit moment, los van je eigen keuze.
function vanzelf(G,nu){var l=G.ses.filter(function(s){return s.min>=10}),b=l.filter(function(s){return s.bezig})[0];
 if(b){var m=(nu-b.start)/60;return{w:"voor",sport:b.sport,ld:"tijdens",dur:duurNaam(G,b.sport,m),kop:"Bezig met "+b.sport.toLowerCase()+" sinds "+uur(b.start)}}
 var na=l.filter(function(s){return nu>=s.eind&&nu-s.eind<=10800}).pop();
 if(na){var v=nu-na.eind;if(l.some(function(s){return s.start<na.start&&s.eind<=na.eind&&na.start-s.eind<=10800}))return{w:"twee",sport:"na twee sporten",ld:"",dur:"",kop:geleden(v)+" na twee sporten"};return{w:"na",sport:na.sport,ld:v<=3600?NA[0]:NA[1],dur:duurNaam(G,na.sport,na.min),kop:geleden(v)+" na "+na.sport.toLowerCase()}}
 var d=dagdeel();return{w:"rust",sport:d,ld:"",dur:"",kop:"Gewoon · "+d}}
function mk(t,k,x){var e=document.createElement(t);if(k)e.className=k;if(x!==undefined)e.textContent=x;return e}
// De keuzes zelf komen van de server: de namen boven de lijsten van "Wat werkte".
function soorten(){return Array.prototype.slice.call(document.querySelectorAll("#inhoud .lms label"))}
// Kiezen begint altijd schoon: alle rijen dicht en de duur van je laatste training.
function ratioKies(k){keuze=k;keuzeTijd=Date.now();
 Array.prototype.forEach.call(document.querySelectorAll("#inhoud .in-ratio details"),function(e){e.open=false});
 Array.prototype.forEach.call(document.querySelectorAll("#inhoud .in-ratio input"),function(e){e.checked=e.defaultChecked});
 soorten().forEach(function(l){if(l.textContent===k)$(l.htmlFor).checked=true});tegel()}
function tegel(){var e=$("gids"),v=$("nu"),G=null,l=soorten();if(!v)return;try{G=JSON.parse(e.dataset.gids)}catch(x){}
 if(keuze&&(Date.now()-keuzeTijd>18e5||!l.some(function(x){return x.textContent===keuze})))return ratioKies(null);
 document.body.dataset.ratio=keuze||!G?"kies":"auto";v.hidden=!G;if(!G)return;v.textContent="";
 var rij=mk("div","soort");rij.setAttribute("role","group");rij.setAttribute("aria-label","Welke ratio");
 [null].concat(l.map(function(x){return x.textContent})).forEach(function(k){var b=mk("button",k===keuze?"aan":"",k||"Automatisch");b.type="button";b.setAttribute("aria-pressed",k===keuze);
  b.addEventListener("click",function(){ratioKies(k)});rij.appendChild(b)});v.appendChild(rij);
 var nu=Date.now()/1000,a=vanzelf(G,nu);
 if(keuze){var bij=a.w==="twee"?"Twee sporten":a.sport;if(a.w!=="rust"&&bij!==keuze&&keuze!=="Twee sporten")v.appendChild(mk("p","recent",a.kop+". Kijk dus ook bij "+bij+"."));return}
 if(bewaardOud()){var bw=mk("div","nublok");bw.appendChild(mk("div","nukop","Nu"));bw.appendChild(mk("div","nugroot","—"));bw.appendChild(mk("div","",eetHoofd(wachttekst())));v.appendChild(bw);return}
 var r=G.g[[a.w,a.sport,a.ld,a.dur].join("|")],b=mk("div","nublok"+(r&&r.aanbevolen?" goed":"")),z=G.ses[G.ses.length-1];
 b.appendChild(mk("div","nukop",(a.w==="rust"?"Nu: gewoon, "+a.sport:"Nu: "+a.kop.charAt(0).toLowerCase()+a.kop.slice(1))+(a.dur?", "+a.dur:"")));
 if(r&&r.aanbevolen){var g=mk("div","nugroot",r.aanbevolen);g.appendChild(mk("small",""," g per E"));b.appendChild(g)}else b.appendChild(mk("div","nuleeg","Nog niet groen"));
 b.appendChild(mk("div","",r?r.tekst:"Nog geen maaltijden in deze situatie"));v.appendChild(b);
 if(r)r.keren.forEach(function(k){v.appendChild(prij(k[2],"",k[0]+" g per E",k[1]==="goed"?"keer goed":"keer",k[1]))});
 v.appendChild(mk("small","nuvoet","Ga je straks sporten? Dat kan de app niet weten: tik hierboven op je sport."+(z?" Laatste training: "+z.sport.toLowerCase()+" "+kort(z.start)+(z.bezig?", nog bezig":" tot "+uur(z.eind))+".":"")+" De ratio houdt geen rekening met je glucose nu of met insuline die nog werkt."))}
// ---- Actieve insuline: hoeveel van je snelle insuline nog moet werken. Dezelfde formule als insuline.py ----
// begin insuline
// LoopKit, ExponentialInsulinModel.swift, preset rapidActingAdult (minuten)
var PIEK=75,DUUR=360,WACHT=10;
function deel(min){var t=min-WACHT;if(t<=0)return 1;if(t>=DUUR)return 0;
 var tau=PIEK*(1-PIEK/DUUR)/(1-2*PIEK/DUUR),a=2*tau/DUUR,S=1/(1-a+(1+a)*Math.exp(-DUUR/tau));
 return 1-S*(1-a)*((t*t/(tau*DUUR*(1-a))-t/tau-1)*Math.exp(-t/tau)+1)}
function geldig(x){return Array.isArray(x)&&x.length===2&&isFinite(x[0])&&typeof x[0]==="number"&&typeof x[1]==="number"&&x[1]>0&&x[1]<=100}
function snelUit(regels){var l=[];regels.split("\n").forEach(function(r){var d=r.split(";");if(d[1]==="Snelle insuline (E)"){var e=Number(d[2].replace(",","."));if(e!==0)l.push([Date.parse(d[0])/1000,e])}});return l}
// Serverdata plus wat net op dit toestel ingevoerd is, zonder dubbels en zonder wat ongedaan gemaakt is.
function spuitlijst(d,rij,weg){
 if(!d||!Array.isArray(d.snel)||!Array.isArray(d.weg)||!d.snel.every(geldig)||!d.weg.every(geldig))return null;
 var k=function(x){return Math.round(x[0])+"|"+x[1]},eigen=[],bij={},uit={},op={},l=[];
 rij.forEach(function(r){eigen=eigen.concat(snelUit(r.regels))});if(!eigen.every(geldig))return null;
 eigen.forEach(function(x){bij[k(x)]=1});weg.forEach(function(x){if(!bij[k(x)])uit[k(x)]=1});
 d.snel.forEach(function(x){if(!uit[k(x)]&&!op[k(x)]){op[k(x)]=1;l.push(x)}});
 d.weg.forEach(function(x){op[k(x)]=1});
 eigen.forEach(function(x){if(!op[k(x)]){op[k(x)]=1;l.push(x)}});
 return l}
function actieveInsuline(l,nu){return l.reduce(function(s,x){return x[0]<=nu?s+x[1]*deel((nu-x[0])/60):s},0)}
// Proef: correctie met actieve insuline. Geeft een reden zonder getal, of de drie getallen.
// x: glucose, factor, streef (null = niet ingevuld, NaN = onleesbaar), actief (E of null), oud, sport (null = onbekend)
function proefsom(x){var niet=function(t){return{reden:t}},tussen=function(v,a,b){return v>=a&&v<=b};
 if(x.glucose===null)return niet("Vul je glucose van nu in.");
 if(!tussen(x.glucose,20,600))return niet("Kijk je glucose na: gebruik mg/dL.");
 if(x.glucose<70)return niet("Behandel eerst je lage waarde.");
 if(x.factor===null||x.streef===null)return niet("Stel eerst je correctiefactor en streefwaarde in.");
 if(!tussen(x.factor,5,300)||!tussen(x.streef,70,200))return niet("Kijk je correctiefactor en streefwaarde na.");
 if(x.glucose<=x.streef)return niet("Geen correctie nodig.");
 if(x.sport===null)return niet("Je laatste trainingen ontbreken.");
 if(x.sport)return niet("Net gesport: correcties zijn dan extra riskant.");
 if(x.oud)return niet("De cijfers op deze pagina zijn te oud. Wacht tot ze ververst zijn.");
 if(x.actief===null)return niet("Je actieve insuline is niet bekend.");
 var c=(x.glucose-x.streef)/x.factor;
 return{correctie:c,actief:x.actief,suggestie:Math.floor(Math.max(0,c-x.actief)*10+1e-9)/10}}
// einde insuline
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
var weg=[],geladen=false;
// ---- Wat GitHub kreeg na de laatste berekening: ook wat je via je horloge of Siri ingaf telt zo meteen mee ----
// begin vers
// j: het antwoord van GitHub op "wat kwam er bij sinds die commit". Geeft de nieuwe invoer, en de namen die nog apart gelezen moeten worden.
function versUit(j){if(!j||!Array.isArray(j.files)||j.files.length>=300)throw new Error("onvolledig");var l=[],haal=[];
 j.files.forEach(function(f){var m=/^invoer\/([^\/]+\.txt)$/.exec(f.filename);if(!m||f.status==="removed")return;
  // GitHub noemt een nieuw bestand soms "renamed" als er tegelijk een gelijkaardig verdween; dan staat niet alles in patch
  if(f.status==="added"&&typeof f.patch==="string")l.push(versRij(m[1],f.patch.split("\n").filter(function(x){return x.charAt(0)==="+"}).map(function(x){return x.slice(1)}).join("\n")));else haal.push(m[1])});
 return{l:l,haal:haal}}
// Enkel volledige regels: tijdstip;soort;waarde
function versRij(naam,tekst){return{naam:naam,regels:tekst.split("\n").map(function(x){return x.trim()}).filter(function(x){return/^[^;]+;[^;]+;[^;]+$/.test(x)}).join("\n")+"\n"}}
// einde vers
var vers=[],versNr=0,versKlaar=0,wegNaam={};
function wolkstatus(){try{return JSON.parse($("wolkstatus").dataset.s)||{}}catch(e){return{}}}
// Om mee te rekenen en te tekenen: de invoer van dit toestel plus wat er intussen bij GitHub bijkwam, elk bestand een keer.
function wegSnel(){return weg.filter(function(x){return!x.k}).map(function(x){return x.s})}
function alle(){var n={};rij.forEach(function(r){n[r.naam]=1});return rij.concat(vers.filter(function(r){return!n[r.naam]&&!wegNaam[r.naam]}))}
async function versHalen(){var c=wolkstatus().commit;if(!token||!sleutel||!c||document.hidden)return;var nr=++versNr,h={headers:kop(token),cache:"no-store"};
 try{var a=await fetch(MAP+"/compare/"+c+"...main",h);if(!a.ok)throw 0;var u=versUit(await a.json());
  var extra=await Promise.all(u.haal.map(async function(n){var r=await fetch(MAP+"/contents/invoer/"+n+"?ref=main",h);if(!r.ok)throw 0;return versRij(n,uitB64((await r.json()).content))}));
  if(nr!==versNr||!sleutel)return;vers=u.l.concat(extra).sort(function(x,y){return x.naam<y.naam?-1:1});versKlaar=Date.now();versOk=true;versFout=false;lijst()}catch(e){if(nr===versNr&&!versOk&&e instanceof TypeError){versFout=true;lijst()}}}
function standdata(k){try{return JSON.parse($("stand").dataset[k])}catch(e){return null}}
// ---- Pauze: periodes die nergens meetellen. Zelfde regels als pauze.py ----
// Serverlijst [[van,tot]] plus wat net op dit toestel ingevoerd is; een regel met dezelfde start vervangt de vorige.
// Je horloge en Siri schrijven "vanavond", "morgen" of "stop" in plaats van een einde.
function pauzelijst(server,rij,soort){var l=(server||[]).map(function(x){return x.slice()}),stop=[];
 rij.forEach(function(r){r.regels.split("\n").forEach(function(x){var d=x.split(";");if(d[1]!==(soort||"Pauze"))return;var a=Math.floor(Date.parse(d[0])/1000),w=d[2].split("|")[0],b=/^(vanavond|morgen)$/.test(w)&&!isNaN(a)?einde(a*1000,w)/1000:Math.floor(Date.parse(w)/1000);
  if(w==="stop"&&!isNaN(a))stop.push(a);if(isNaN(a)||isNaN(b))return;l=l.filter(function(y){return y[0]!==a});if(b>a)l.push([a,b])})});
 return l.map(function(y){return[y[0],stop.reduce(function(m,s){return y[0]<=s&&s<m?s:m},y[1])]}).filter(function(y){return y[1]>y[0]}).sort(function(x,y){return x[0]-y[0]})}
function pauzes(){return pauzelijst(standdata("pauzes"),alle())}
// Periodes waarin de sensor niet klopte, zie sensorfout.py.
function sensorfouten(){return pauzelijst(standdata("sensor"),alle(),"Sensor")}
// Speciale maaltijden, zie speciaal.py: [tijd, naam, oorspronkelijke tijd, samenvatting], nieuwste eerst. Wat net hier ingegeven is, gaat voor.
function specialen(){var l=(standdata("speciaal")||[]).slice();alle().forEach(function(r){r.regels.split("\n").forEach(function(x){var d=x.split(";");if(d[1]!=="Speciaal")return;var t=Math.floor(Date.parse(d[0])/1000),w=d[2].split("|op=")[0].slice(4),oud=l.filter(function(y){return y[2]===t})[0];
  if(oud&&oud[1]===w)return;l=l.filter(function(y){return y[2]!==t});if(w)l.push([oud?oud[0]:t,w,t,""])})});return l.sort(function(a,b){return b[0]-a[0]})}
function spRegel(t,wat){return ivTijd(t)+";Speciaal;wat="+wat.replace(/[;|=\s]+/g," ").trim()+"|op="+ivTijd(Date.now()/1000)}
// De speciale maaltijd van de laatste 5 uur: een spuit zonder eten hoort daar nu bij.
function spNu(){var n=Date.now()/1000;return specialen().filter(function(x){return x[0]<=n+60&&n-x[0]<=18000})[0]||null}
function inPeriode(l,t){return l.some(function(x){return x[0]<=t&&t<=x[1]})}
function einde(d,wat){var e=new Date(d);if(wat==="vanavond"){if(e.getHours()>=3)e.setDate(e.getDate()+1);e.setHours(3,0,0,0)}else{if(e.getHours()>=6)e.setDate(e.getDate()+1);e.setHours(12,0,0,0)}return e}
function spuitdata(){try{return JSON.parse($("spuiten").dataset.spuiten)}catch(e){return null}}
// {e: getal of null, reden}
function actiefNu(){if(!versGereed())return{e:null,reden:"je laatste invoer laden"};var d=spuitdata(),n=Date.now()/1000;if(pauzes().some(function(x){return x[0]<=n&&n<x[1]+22200}))return{e:null,reden:"onbekend door je pauze: misschien niet alles ingegeven"};if(d&&d.nakijken)return{e:null,reden:"controleer je invoer"};
 var l=zetSnel(spuitlijst(d,alle(),wegSnel()));return l?{e:actieveInsuline(l,Date.now()/1000),reden:"schatting"}:{e:null,reden:"gegevens ontbreken"}}
// Verbeterde spuiten: zonder de versie van voor de verbetering.
function zetSnel(l){if(!l)return l;var S=standdata("zet")||[];return ivToepas("snel",l,S,ivZet(S,alle())).filter(function(x){return!wegSnel().some(function(w){return Math.floor(w[0])===x[2]&&w[1]===x[3]})}).map(function(x){return[x[0],x[1]]})}
function een(x){return x.toFixed(1).replace(".",",")}
var proef={factor:null,streef:null},glucoseTijd=0,wijzigen=false;
function invulgetal(i){var s=$(i).value.trim().replace(",",".");return s===""?null:/^\d{1,3}(\.\d+)?$/.test(s)?Number(s):NaN}
// Bezig met sport of minder dan 3 u erna: volgens de trainingen of volgens het vinkje. null = onbekend.
function sportNu(){var G;try{G=JSON.parse($("gids").dataset.gids);if(vanzelf(G,Date.now()/1000).w!=="rust")return true}catch(e){return null}
 return $("psport").checked}
function proefTonen(){var v=$("proef");if(!v||!sleutel||!geladen||!getoond)return;v.hidden=false;
 if(($("pglucose").value||$("psport").checked)&&Date.now()-glucoseTijd>6e5){$("pglucose").value="";$("psport").checked=false}
 var klaar=proef.factor!==null&&proef.streef!==null;$("proefvast").hidden=klaar&&!wijzigen;$("proefwijzig").hidden=!klaar||wijzigen;
 if(klaar)$("proefwijzig").textContent="Correctiefactor "+String(proef.factor).replace(".",",")+" · streefwaarde "+String(proef.streef).replace(".",",")+" · wijzig";
 var r=proefsom({glucose:invulgetal("pglucose"),factor:proef.factor,streef:proef.streef,actief:actiefNu().e,oud:Date.now()/1000-stand>1200,sport:sportNu()}),u=$("proefuit");u.textContent="";
 if(r.reden){u.appendChild(mk("p","proefreden",r.reden));return}
 var t=mk("table");[["Correctie zonder actieve insuline",een(r.correctie)+" E"],["Nog actief",een(r.actief)+" E"]].concat(r.suggestie>0?[["Proefsuggestie",een(r.suggestie)+" E"]]:[]).forEach(function(x){
  var tr=mk("tr");tr.appendChild(mk("td","",x[0]));tr.appendChild(mk("td","",x[1]));t.appendChild(tr)});u.appendChild(t);
 if(!(r.suggestie>0))u.appendChild(mk("p","proefreden","Geen extra correctie: er is al genoeg insuline actief."))}
function prij(naam,onder,waarde,klas,eenheid){var r=mk("div","prij"),n=mk("span","",naam),b=mk("b",klas||"",waarde);if(onder)n.appendChild(mk("small","",onder));if(eenheid)b.appendChild(mk("small",""," "+eenheid));r.appendChild(n);r.appendChild(b);return r}
// Bovenaan Nu: glucose, de automatische ratio en actieve insuline. Een eigen keuze op het blad Ratio verandert hier niets.
function actiefTonen(){proefTonen();hypoNu();if(sleutel&&geladen&&getoond){eetActief();corNu()}var v=$("actief");if(!v||!sleutel||!geladen||!getoond)return;var a=actiefNu(),nu=Date.now()/1000,sf=sensorfouten(),uitgezet=inPeriode(sf,nu),g=standdata24("g").filter(function(p){return!inPeriode(sf,p[0])}),G=null,l=g.length?g[g.length-1]:null;v.textContent="";v.hidden=false;try{G=JSON.parse($("gids").dataset.gids)}catch(e){}
 v.appendChild(bewaardOud()?prij("Glucose",wachttekst(),"—"):uitgezet?prij("Glucose","Je sensor klopt niet. Prik in je vinger.","—"):prij("Glucose",glucoseTekst(l,nu),l&&nu-l[0]<=GLUCOSEOUD?l[1]<40?"LAAG":l[1]>400?"HOOG":String(l[1]):"—"));
 var pr=bewaardOud()||uitgezet?"":pijlVan(g,nu);if(pr)v.lastChild.lastChild.appendChild(pijlTeken(pr));
 if(bewaardOud())v.appendChild(prij("Ratio",wachttekst(),"—"));else if(G){var s=vanzelf(G,nu),r=G.g[[s.w,s.sport,s.ld,s.dur].join("|")],kop=s.kop.replace("Gewoon · ","");v.appendChild(r&&r.aanbevolen?prij("Ratio",kop,r.aanbevolen,"goed","g per E"):prij("Ratio",kop+(r?", "+r.tekst.split(" · ")[0]:", nog geen keren"),"nog niet groen","klein"))}
 var sp=spuitenNu(),eind=sp.filter(function(x){return x[0]<=nu&&nu-x[0]<22200}).reduce(function(m,x){return Math.max(m,x[0]+22200)},0);
 v.appendChild(prij("Actieve insuline",a.e===null?a.reden:zonderHorloge(a.e>0.05&&eind?"werkt nog tot "+uur(eind):""),a.e===null?"—":een(a.e)+" E"));if(X)X.nu(v,s);
 var sm=spNu();if(sm){var se=sp.filter(function(x){return x[0]>=sm[0]-1800&&x[0]<=nu}),r1=mk("div","sprij"),n1=mk("span","",eetHoofd(sm[1])),b1=mk("button","",se.length>1?"Nog een spuit":"Tweede spuit");n1.appendChild(mk("small","",geleden(nu-sm[0])+" geleden"+(se.length?", "+se.map(function(x){return komma(x[1])+" E"}).join(" en "):"")));b1.type="button";b1.addEventListener("click",function(){vormOpen("correctie")});r1.appendChild(n1);r1.appendChild(b1);v.appendChild(r1)}
 if(X)X.vraag();dagTonen(nu)}
// Een meting van uren geleden is geen glucose van nu: dan een streepje, met wanneer de laatste kwam.
var GLUCOSEOUD=7200;
function glucoseTekst(l,nu){return!l?"nog geen meting van vandaag":nu-l[0]<=GLUCOSEOUD?"om "+uur(l[0])+", kijk op je Dexcom":"geen meting sinds "+wanneer(l[0])}
// begin pijl
// Richting uit de laatste drie metingen [tijd, waarde]: enkel als ze binnen 15 minuten vallen, de laatste hoogstens 15 minuten oud is en alles gemeten is (niet LAAG of HOOG).
// Geeft "vlak", "schuinop", "op", "dubbelop", "schuinneer", "neer", "dubbelneer" of "".
function pijlVan(l,nu){var g=(l||[]).slice(-3);if(g.length<3||g[2][0]-g[0][0]>900||g[2][0]<=g[0][0]||nu-g[2][0]>900||g.some(function(p){return p[1]<40||p[1]>400}))return"";
 var v=(g[2][1]-g[0][1])/((g[2][0]-g[0][0])/60),s=Math.abs(v),k=v>0?"op":"neer";return s<1?"vlak":s<2?"schuin"+k:s<3?k:"dubbel"+k}
// einde pijl
function pijlTeken(r){var d={vlak:0,schuinop:-45,schuinneer:45,op:-90,neer:90,dubbelop:-90,dubbelneer:90}[r],b=mk("i","pijl");b.innerHTML='<svg viewBox="0 0 26 26" role="img" aria-label="'+{vlak:"stabiel",schuinop:"stijgt",op:"stijgt snel",dubbelop:"stijgt heel snel",schuinneer:"daalt",neer:"daalt snel",dubbelneer:"daalt heel snel"}[r]+'"><path transform="rotate('+d+' 13 13)" d="'+(r.indexOf("dubbel")===0?"M3 8H21M15 3l6 5-6 5M3 18H21M15 13l6 5-6 5":"M4 13H22M15 6l7 7-7 7")+'"/></svg>';return b}
function standdata24(k){try{var l=JSON.parse($("g24").dataset[k]);return Array.isArray(l)?l:[]}catch(e){return[]}}
// Spuiten van 32 uur: ouder dan 8 uur van de server, de rest zoals bij actieve insuline (met wat net ingegeven is).
function spuitenNu(){var nu=Date.now()/1000,l=spuitlijst(spuitdata(),alle(),wegSnel())||[];return zetSnel(standdata24("snel").filter(function(x){return x[0]<nu-28800}).concat(l.filter(function(x){return x[0]>=nu-28800})))}
// ---- Daggrafiek: een dag per keer, met eten, insuline en sport. Vegen of ‹ › wisselt van dag, vasthouden leest een waarde af. ----
var dagTerug=0,dagBezig=false,dagOpen=false,sensorGezien=0;
// Serverdata plus wat net op dit toestel ingegeven is, zonder dubbels.
function dagData(){var D;try{D=JSON.parse($("dagen").dataset.d)}catch(e){return null}
 var soort={"Koolhydraten (g)":"eet","Snelle insuline (E)":"snel","Trage insuline (E)":"lang"},weg1={};wegSnel().forEach(function(x){weg1[Math.round(x[0])]=1});["eet","lang"].forEach(function(k){D[k]=D[k].filter(function(x){return!weg.some(function(w){return w.k===k&&Math.abs(w.s[0]-x[0])<2&&w.s[1]===x[1]})})});
 D.snel=D.snel.filter(function(x){return!weg1[x[0]]});
 alle().forEach(function(r){r.regels.split("\n").forEach(function(l){var q=l.split(";"),k=soort[q[1]],t=Math.floor(Date.parse(q[0])/1000),v=Number((q[2]||"").replace(",","."));if(k&&t&&v>0&&!D[k].some(function(x){return Math.abs(x[0]-t)<2&&x[1]===v}))D[k].push([t,v])})});
 var S=standdata("zet")||[],Z=ivZet(S,alle());D.eet=ivToepas("kh",D.eet,S,Z);D.snel=ivToepas("snel",D.snel,S,Z);D.lang=ivToepas("lang",D.lang,S,Z);D.gat=sensorGat(D.g);D.speciaal=specialen();
 // per ongeluk gestarte training, net op dit toestel gewist
 var geen=[];alle().forEach(function(r){r.regels.split("\n").forEach(function(l){var q=l.split(";");if(q[1]==="Geensport")geen.push([Date.parse(q[0])/1000-60,Date.parse(q[2].split("|")[0])/1000+60])})});D.sport=D.sport.filter(function(x){return!inPeriode(geen,x[0])});
 var sf=sensorfouten();D.g.forEach(function(q){q[2]=new Date(q[0]+"T00:00:00")/1000;q[1]=q[1].filter(function(p){return!inPeriode(sf,q[2]+p[0]*60)})});D.fout=sf.length?sf:D.fout;return D}
// Laatste stuk van minstens 20 minuten zonder meting, hoogstens een dag oud: dan stak je misschien een nieuwe sensor.
function sensorGat(g){var v=null,uit=null,n=Date.now()/1000;g.slice(-3).forEach(function(q){var b=new Date(q[0]+"T00:00:00")/1000;q[1].forEach(function(p){var t=b+p[0]*60;if(v!==null&&t-v>=1200&&t>n-86400)uit=[v,t];v=t})});
 return uit&&uit[1]>sensorGezien&&!sensorfouten().some(function(x){return x[0]<=uit[1]+10800&&x[1]>=uit[0]})?uit:null}
function minuut(t){var d=new Date(t*1000);return d.getHours()*60+d.getMinutes()}
function opDag(l,q){var b=q[2]+93600;return l.filter(function(x){return x[0]>=q[2]&&x[0]<b&&new Date(x[0]*1000).getDate()===+q[0].slice(8)}).map(function(x){return[minuut(x[0]),x[1],x]}).sort(function(a,b){return a[0]-b[0]})}
// Periodes (sport, foute sensor) geknipt op deze dag, in minuten.
function stukDag(l,q){return l.filter(function(x){return x[1]>q[2]&&x[0]<q[2]+86400}).map(function(x){return[Math.max(0,(x[0]-q[2])/60),Math.min(1440,(x[1]-q[2])/60),x[2],x]})}
function klokm(m){return twee(Math.floor(m/60)%24)+":"+twee(Math.round(m)%60)}
var DX=function(m){return 12+m*366/1440};
// Glucose staat tussen y 24 en 136; de hoogste waarde van de dag past er altijd in.
function dagY(q){var hoog=q[1].reduce(function(m,p){return Math.max(m,p[1]+10)},215);return function(w){return 136-(Math.max(w,40)-40)*112/(hoog-40)}}
// Wat te dicht staat, schuift gelijk naar links en rechts, zodat het midden blijft kloppen. b: breedte per stuk.
function spreid(l,b){var x=l.map(DX),r,j,o;for(r=0;r<80;r++){for(j=1;j<x.length;j++){o=b-(x[j]-x[j-1]);if(o>0.01){x[j]+=o/2;x[j-1]-=o/2}}
  if(x.length){x[0]=Math.max(b/2+2,x[0]);x[x.length-1]=Math.min(388-b/2,x[x.length-1])}}return x}
function dagTekening(D,q,nu){if(!q)return"";var f=function(x){return x.toFixed(1)},t=function(x,y,s,c,a,g){return'<text x="'+f(x)+'" y="'+f(y)+'" fill="'+(c||"var(--z)")+'" text-anchor="'+(a||"middle")+'"'+(g?' font-weight="'+g+'"':"")+'>'+s+'</text>'},
  Y=dagY(q),h='<svg viewBox="0 0 390 260" font-size="13" role="img" aria-label="Glucose, eten, insuline en sport op één dag">',d="",laag="",v=-99,sport=stukDag(D.sport,q),eet=opDag(D.eet,q),snel=opDag(D.snel,q),lang=opDag(D.lang,q);
 h+='<rect y="'+f(Y(180))+'" width="390" height="'+f(Y(70)-Y(180))+'" fill="var(--zone)"/>';
 sport.forEach(function(x){h+='<rect x="'+f(DX(x[0]))+'" width="'+f(Math.max(6,DX(x[1])-DX(x[0])))+'" y="24" height="112" rx="4" fill="var(--sp)"/>'});
 spreid(sport.map(function(x){return(x[0]+x[1])/2}),sport.some(function(x){return x[2].length>6})?66:50).forEach(function(x,i){h+=t(x,15,sport[i][2],"var(--spt)","middle",600)});
 h+=t(386,Y(180)-4,"180","","end")+t(386,Y(70)+12,"70","","end");
 stukDag(D.fout,q).forEach(function(x){if(x[1]-x[0]>300)h+=t(DX((x[0]+x[1])/2),Y(118),"sensor fout")});
 q[1].forEach(function(p){var s=f(DX(p[0]))+" "+f(Y(p[1]));d+=(p[0]-v>20?"M":"L")+s;if(p[1]<70)laag+='<circle cx="'+f(DX(p[0]))+'" cy="'+f(Y(p[1]))+'" r="2.6" fill="var(--no)"/>';v=p[0]});
 h+=(q[1].length?"":t(195,(Y(180)+Y(70))/2+5,"geen glucose"))+'<path d="'+d+'" fill="none" stroke="var(--t)" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>'+laag;
 if(nu&&q[1].length){var e=q[1][q[1].length-1];h+='<circle cx="'+f(DX(e[0]))+'" cy="'+f(Y(e[1]))+'" r="5" fill="var(--t)"/>'}
 var een1=function(p){return p[0]};
 spreid(eet.map(een1),29).forEach(function(x,i){h+='<rect x="'+f(x-13.5)+'" width="27" y="150" height="21" rx="10.5" fill="var(--eet)"/>'+t(x,165,String(Math.round(eet[i][1])),"var(--op)","middle",600)});
 // snelle insuline heeft een eigen schaal: 6 E of je hoogste dosis van die dag is de volle hoogte; langwerkende is altijd vol
 var top=snel.reduce(function(m,p){return Math.max(m,p[1])},6),ins=snel.map(function(p){return[p[0],p[1],"var(--a)",Math.max(12,p[1]/top*46)]}).concat(lang.map(function(p){return[p[0],p[1],"var(--lang)",46]})).sort(function(a,b){return a[0]-b[0]});
 spreid(ins.map(een1),24).forEach(function(x,i){var p=ins[i];h+='<path d="M'+f(x-9)+' 240v'+f(4-p[3])+'q0-4 4-4h10q4 0 4 4v'+f(p[3]-4)+'z" fill="'+p[2]+'"/>'+t(x,235-p[3],komma(p[1]),p[2],"middle",700)});
 h+='<line x2="390" y1="240" y2="240" stroke="var(--r)"/>';[0,6,12,18,24].forEach(function(u){h+=t(DX(u*60),255,u+" u","",u===0?"start":u===24?"end":"middle")});
 return h+'<g class="wijzer"></g></svg>'}
function dagRegels(D,q,nu){var l=[],snel=opDag(D.snel,q),sp=function(x){var s=(D.speciaal||[]).filter(function(y){return y[2]===Math.floor(x[2])})[0];return s?", "+s[1]:""};opDag(D.eet,q).forEach(function(e){var s=snel.filter(function(x){return Math.abs(x[0]-e[0])<=10})[0];if(s)snel=snel.filter(function(x){return x!==s});l.push([e[0],komma(e[1])+" g eten"+(s?" en "+komma(s[1])+" E":"")+(sp(e[2])||(s?sp(s[2]):"")),{kh:e[2],snel:s&&s[2]}])});
 snel.forEach(function(s){l.push([s[0],komma(s[1])+" E snel"+sp(s[2]),{snel:s[2]}])});opDag(D.lang,q).forEach(function(s){l.push([s[0],komma(s[1])+" E langwerkend",{lang:s[2]}])});stukDag(D.sport,q).forEach(function(s){l.push([s[0],s[2]+", "+Math.round(s[1]-s[0])+" min",s[3]&&s[3][3]?{sport:s[3]}:undefined])});return l.sort(function(a,b){return a[0]-b[0]})}
function dagNaam(q,n){var d=new Date(q[2]*1000);return(n===0?"Vandaag":n===1?"Gisteren":["zondag","maandag","dinsdag","woensdag","donderdag","vrijdag","zaterdag"][d.getDay()].replace(/^./,function(c){return c.toUpperCase()}))+", "+d.getDate()+" "+["januari","februari","maart","april","mei","juni","juli","augustus","september","oktober","november","december"][d.getMonth()]}
function dagSom(D,q){var s=function(k){return opDag(D[k],q).reduce(function(a,x){return a+x[1]},0)},r=function(x){return komma(Math.round(x*10)/10)},l=s("lang");return r(s("eet"))+" g eten, "+r(s("snel"))+" E snel"+(l?", "+r(l)+" E lang":"")}
// Verbeteren (x: een regel van dagRegels) of toevoegen (x: null) op dag q.
function dagForm(q,naam,x){var o=x&&x[2],lang=!!(o&&o.lang),f=mk("form","ed"),r=mk("div","edv"),zeker="",uit=mk("p","edf");f.noValidate=true;uit.hidden=true;uit.setAttribute("role","alert");
 function veld(n,t,w){var l=mk("label","",n),i=mk("input");i.type=t;i.value=w;if(t!=="time"){i.inputMode="decimal";i.placeholder="0";i.autocomplete="off"}l.appendChild(i);r.appendChild(l);return i}
 f.appendChild(mk("h3","",x?"Verbeteren":"Toevoegen op "+naam.charAt(0).toLowerCase()+naam.slice(1)));var u=veld("Uur","time",x?klokm(x[0]):""),kh=lang?null:veld("Eten (g)","text",o&&o.kh?komma(o.kh[1]):""),e=veld(lang?"Lang (E)":"Snel (E)","text",o&&(o.snel||o.lang)?komma((o.snel||o.lang)[1]):"");
 f.appendChild(r);
 // Achteraf aanduiden als speciale maaltijd: klein en dicht, want zelden nodig.
 var so=lang?null:specialen().filter(function(y){return o&&[o.kh,o.snel].some(function(z){return z&&Math.floor(z[2])===y[2]})})[0],si=null;
 if(!lang){var sd=mk("details");sd.appendChild(mk("summary","","Speciale maaltijd"));si=mk("input");si.value=so?so[1]:"";si.maxLength=40;si.autocomplete="off";si.placeholder="bv. frieten of pizza";si.setAttribute("aria-label","Welke speciale maaltijd");sd.appendChild(si);sd.appendChild(mk("small","","Telt niet mee in je ratio's. Leeg is een gewone maaltijd."));sd.open=!!so;f.appendChild(sd)}
 f.appendChild(uit);var k=mk("div","edk"),an=mk("button","","Annuleer"),be=mk("button","vol","Bewaren");an.type="button";be.type="submit";k.appendChild(an);k.appendChild(be);f.appendChild(k);
 function klaar(l,t,n){dagOpen=false;if(!l.length){dagTonen(Date.now()/1000);return}voegToe(l,t).then(function(r){bewaard(r,(n?"Bewaard: "+wat(n):"Gewist: "+x[1])+". Je ratio's volgen later.")})}
 function wat(n){return[n.kh?komma(n.kh)+" g eten":"",n.snel?komma(n.snel)+" E snel":"",n.lang?komma(n.lang)+" E langwerkend":""].filter(Boolean).join(" en ")}
 an.addEventListener("click",function(){dagOpen=false;dagTonen(Date.now()/1000)});f.addEventListener("input",function(){zeker="";uit.hidden=true;be.textContent="Bewaren"});
 f.addEventListener("submit",function(ev){ev.preventDefault();var g=function(i){var s=i.value.trim().replace(",",".");return s===""?0:/^\d{1,3}(\.\d{1,2})?$/.test(s)?Number(s):NaN},n={kh:kh?g(kh):0,snel:lang?0:g(e),lang:lang?g(e):0},d=new Date(q[0]+"T"+u.value),
   zelfde=!!x&&u.value===klokm(x[0]),stop=function(t){uit.textContent=t;uit.hidden=false};
  if(isNaN(n.kh)||isNaN(n.snel)||isNaN(n.lang)){stop("Gebruik alleen cijfers, bv. 45 of 12,5.");return}if(n.snel%1||n.lang%1){stop("Geef hele eenheden in, bv. 2.");return}if(isNaN(d)){stop("Kies een uur.");return}if(!n.kh&&!n.snel&&!n.lang){stop(x?"Wil je dit weg? Tik dan op Wis deze invoer.":"Vul minstens één waarde in.");return}
  if(d>Date.now()+6e5){stop("Dit uur ligt in de toekomst.");return}
  var v=(n.kh&&n.snel&&n.kh/n.snel<3?"Weinig koolhydraten voor zoveel insuline: zijn de cijfers omgewisseld? ":"")+(n.snel>=20||n.kh>=250||n.lang>=50?"Dat is ongewoon veel. ":""),nu=JSON.stringify([n,u.value]);if(v&&zeker!==nu){zeker=nu;stop(v+"Je bewaart: "+wat(n)+".");be.textContent="Ja, dit klopt";return}
  var rg=ivRegels(o,n,zelfde?null:d/1000),sw=si?si.value.trim():"",st=so?so[2]:o?Math.floor((o.kh||o.snel)[2]):Math.floor(d/1000);if(si&&sw!==(so?so[1]:""))rg.push(spRegel(st,sw));
  klaar(rg,kort(d/1000)+(x?" verbeterd: ":" · ")+wat(n),n)});
 if(x){var w=mk("button","edw","Wis deze invoer"),z=false;w.type="button";w.addEventListener("click",function(){if(!z){z=true;w.textContent="Zeker? Tik nog eens om te wissen";return}klaar(ivRegels(o,{},null),q[0].slice(8)+"/"+q[0].slice(5,7)+" "+klokm(x[0])+" gewist: "+x[1])});f.appendChild(w)}
 return f}
// Een training die alleen je horloge kent, kan een vergissing zijn.
function sportForm(x){var s=x[2].sport,f=mk("div","ed"),k=mk("div","edk"),an=mk("button","","Annuleer"),w=mk("button","vol","Wissen");f.appendChild(mk("h3","","Niet gesport?"));f.appendChild(mk("p","","Dit komt van je horloge. Na het wissen telt deze "+s[2].toLowerCase()+" nergens mee."));an.type=w.type="button";k.appendChild(an);k.appendChild(w);f.appendChild(k);
 an.addEventListener("click",function(){dagOpen=false;dagTonen(Date.now()/1000)});
 w.addEventListener("click",function(){dagOpen=false;voegToe([ivTijd(s[0])+";Geensport;"+ivTijd(s[1])+"|op="+ivTijd(Date.now()/1000)],kort(s[0])+" gewist: "+s[2].toLowerCase()).then(function(r){bewaard(r,"Gewist: "+s[2].toLowerCase()+". Je ratio's volgen later.")})});return f}
function dagOpenen(na,f){Array.prototype.forEach.call(document.querySelectorAll("#dag .daglijst .ed"),function(x){x.remove()});dagOpen=true;na.parentNode.insertBefore(f,na.nextSibling);f.scrollIntoView({block:"nearest"})}
// Na een gat in de metingen: nieuwe sensor? Dan vul je in van wanneer tot wanneer hij niet klopte.
function sensorVraag(gat){var d=mk("div","ed sens"),nee,ja,k=mk("div","edk");function gezien(t){sensorGezien=gat[1];bewaar("sensorgezien",gat[1]);dagOpen=false;if(t)groen(t);dagTonen(Date.now()/1000)}
 function vraag(){d.textContent="";d.appendChild(mk("h3","","Nieuwe sensor gestoken?"));d.appendChild(mk("p","","Er waren "+(new Date(gat[1]*1000).getDate()===new Date().getDate()?"":"gisteren ")+"geen metingen van "+uur(gat[0])+" tot "+uur(gat[1])+"."));nee=mk("button","","Nee");ja=mk("button","vol","Ja");nee.type=ja.type="button";k.appendChild(nee);k.appendChild(ja);d.appendChild(k);nee.addEventListener("click",function(){gezien("")});ja.addEventListener("click",periode)}
 function periode(){dagOpen=true;d.textContent="";d.appendChild(mk("h3","","Van wanneer tot wanneer klopte hij niet?"));var r=mk("div","edv twee1"),i=["Van","Tot"].map(function(n){var l=mk("label","",n),x=mk("input");x.type="time";l.appendChild(x);r.appendChild(l);return x}),vk=mk("label","vink"),c=mk("input"),f=mk("p","edf"),b=mk("div","edk"),al=mk("button","","Alles klopte"),be=mk("button","vol","Bewaren");
  i[0].value=uur(gat[1]);c.type="checkbox";vk.appendChild(c);vk.appendChild(document.createTextNode("Hij klopt nu nog niet"));f.hidden=true;f.setAttribute("role","alert");al.type=be.type="button";b.appendChild(al);b.appendChild(be);[r,vk,f,b].forEach(function(x){d.appendChild(x)});
  c.addEventListener("change",function(){i[1].disabled=c.checked;if(c.checked)i[1].value="";f.hidden=true});al.addEventListener("click",function(){gezien("Goed. Alle waarden blijven meetellen.")});
  be.addEventListener("click",function(){var t=function(s,na){var q=s.split(":"),x=new Date(na*1000);x.setHours(+q[0],+q[1],0,0);return x/1000},n=Date.now()/1000,a,e,x="";
   if(!i[0].value||!c.checked&&!i[1].value)x="Vul van en tot in, of vink aan dat hij nog niet klopt.";
   else{a=t(i[0].value,gat[1]);if(a-gat[1]>43200)a=t(i[0].value,gat[1]-86400);else if(gat[1]-a>43200)a=t(i[0].value,gat[1]+86400);if(c.checked)e=n+15*86400;else{e=t(i[1].value,a);if(e<=a)e=t(i[1].value,a+86400)}if(a>n||!c.checked&&e>n+60)x="Tot moet na van liggen, en niet in de toekomst."}
   f.textContent=x;f.hidden=!x;if(x)return;sensorGezien=gat[1];bewaar("sensorgezien",gat[1]);dagOpen=false;sensorZet(a,e).then(function(r){bewaard(r,c.checked?"Bewaard. De waarden vanaf "+uur(a)+" tellen niet mee. Tik op Klopt weer zodra hij juist is.":"Bewaard. De waarden van "+uur(a)+" tot "+uur(e)+" tellen niet mee.")})})}
 vraag();return d}
function dagTonen(nu){var v=$("dag");if(dagBezig||dagOpen)return;v.textContent="";var D=dagData();v.hidden=!D;if(!D)return;if(token&&D.gat)v.appendChild(sensorVraag(D.gat));
 var hy=standdata("hypo");if(hy&&nu-hy.t<86400&&nu>=hy.t&&!inPeriode(sensorfouten(),hy.t))v.appendChild(mk("p","recent","Hypo ("+hy.laag+") "+geleden(nu-hy.t).replace(/ u \d+$/," u")+" geleden. Je kan nu gevoeliger zijn, zeker rond sport. De ratio rekent dat niet mee."));
 var n=D.g.length-1;dagTerug=Math.min(n,Math.max(0,dagTerug));var i=n-dagTerug,q=D.g[i],k=mk("div","dagkop"),lk=function(s,x,uit){var b=mk("button","",x);b.type="button";b.disabled=uit;b.setAttribute("aria-label",s<0?"Volgende dag":"Vorige dag");b.addEventListener("click",function(){dagGa(s)});return b},m=mk("div");
 m.appendChild(mk("b","",dagNaam(q,dagTerug)));m.appendChild(mk("small","",dagSom(D,q)));k.appendChild(lk(1,"‹",i===0));k.appendChild(m);k.appendChild(lk(-1,"›",dagTerug===0));v.appendChild(k);
 var g=mk("div","dagveeg"),r=mk("div","dagrail");[i-1,i,i+1].forEach(function(j){var p=mk("div");p.innerHTML=dagTekening(D,D.g[j],j===n);r.appendChild(p)});g.appendChild(r);v.appendChild(g);
 var l=mk("p","dagleg");[["eet","eten (g)"],["snel","snel (E)"],["lang","langwerkend (E)"],["sp","sport"]].forEach(function(x){var s=mk("span","",x[1]);s.insertBefore(mk("i",x[0]),s.firstChild);l.appendChild(s)});v.appendChild(l);var we=X&&dagTerug===0&&X.weer();if(we)v.appendChild(we);
 var R=dagRegels(D,q,nu),u=mk("div","daglijst");R.forEach(function(x){var kan=token&&x[2],p=mk(kan?"button":"div","dagrij");p.appendChild(mk("span","",klokm(x[0])));p.appendChild(mk("b","",x[1]));if(kan){p.type="button";p.appendChild(mk("em","","›"));p.setAttribute("aria-label","Verbeter "+klokm(x[0])+", "+x[1]);p.addEventListener("click",function(){var open=p.nextSibling&&p.nextSibling.classList&&p.nextSibling.classList.contains("ed");if(open){dagOpen=false;dagTonen(Date.now()/1000)}else dagOpenen(p,x[2].sport?sportForm(x):dagForm(q,dagNaam(q,dagTerug),x))})}u.appendChild(p)});if(!R.length)u.appendChild(mk("p","","Niets ingegeven."));
 // de avondmelding begon op 24 december; daarvoor weet de app het niet
 if(q[0]>="2026-12-24"&&(dagTerug>0||new Date(nu*1000).getHours()>=23)&&!opDag(D.lang,q).length)u.appendChild(mk("p","dagmis","Langwerkende niet bevestigd."));
 if(token){var pl=mk("button","dagplus","+ Toevoegen op "+dagNaam(q,dagTerug).replace(/^./,function(c){return c.toLowerCase()}));pl.type="button";pl.addEventListener("click",function(){dagOpenen(pl,dagForm(q,dagNaam(q,dagTerug),null));pl.hidden=true});u.appendChild(pl)}v.appendChild(u)}
function dagGa(s){dagOpen=false;var r=document.querySelector("#dag .dagrail"),D=dagData();if(!r||!D||dagTerug+s<0||dagTerug+s>D.g.length-1){dagVeer();return}
 dagBezig=true;r.style.transition="transform .2s ease-out";r.style.transform="translateX("+(-33.3333+33.3333*s)+"%)";setTimeout(function(){dagBezig=false;dagTerug+=s;dagTonen(Date.now()/1000)},200)}
function dagVeer(){var r=document.querySelector("#dag .dagrail");if(r){r.style.transition="transform .18s";r.style.transform=""}dagBezig=false}
// Zelfde als bij Dexcom: vinger even stilhouden, dan zie je bovenaan de waarde en het uur. Slepen gaat van meting naar meting.
function dagLees(x){var D=dagData();if(!D)return;var q=D.g[D.g.length-1-dagTerug],s=document.querySelectorAll("#dag .dagrail svg"),v=document.querySelector("#dag .dagveeg").getBoundingClientRect(),m=((x-v.left)/v.width*390-12)*1440/366,p=null,e=document.querySelector("#dag .dagrail>div:nth-child(2) .wijzer"),k=document.querySelector("#dag .dagkop>div");if(!e||!q[1].length)return;
 q[1].forEach(function(a){if(!p||Math.abs(a[0]-m)<Math.abs(p[0]-m))p=a});
 var y=dagY(q)(p[1]),X=DX(p[0]).toFixed(1);
 e.innerHTML='<line x1="'+X+'" x2="'+X+'" y1="24" y2="240" stroke="var(--t)"/><circle cx="'+X+'" cy="'+y.toFixed(1)+'" r="6.5" fill="var(--a)" stroke="var(--g)" stroke-width="2"/>';
 var bij=dagRegels(D,q).filter(function(a){return Math.abs(a[0]-p[0])<=12}).sort(function(a,b){return Math.abs(a[0]-p[0])-Math.abs(b[0]-p[0])})[0],sp=stukDag(D.sport,q).filter(function(a){return p[0]>=a[0]&&p[0]<=a[1]})[0];
 k.textContent="";k.appendChild(mk("b","groot"+(p[1]<70?" slecht":""),p[1]<40?"LAAG":p[1]>400?"HOOG":String(p[1])));k.appendChild(mk("small","","om "+klokm(p[0])+(bij?", "+bij[1]:sp?", tijdens "+sp[2].toLowerCase():"")))}
(function(){var v=$("dag");if(!v)return;var x0=null,y0=0,dx=0,wacht=null,leest=false,richting=null,W=1;
 var begin=function(x,y,doel){if(!doel.closest||!doel.closest(".dagveeg")||dagBezig||dagOpen)return;x0=x;y0=y;dx=0;richting=null;W=v.clientWidth;clearTimeout(wacht);wacht=setTimeout(function(){if(x0!==null&&richting===null){leest=dagBezig=true;dagLees(x0)}},280)},
 beweeg=function(x,y,stop){if(x0===null)return;if(leest){stop();dagLees(x);return}dx=x-x0;var dy=y-y0;if(richting===null){if(Math.abs(dx)<8&&Math.abs(dy)<8)return;clearTimeout(wacht);richting=Math.abs(dx)>Math.abs(dy)?"x":"y";if(richting==="y"){x0=null;return}dagBezig=true}
  stop();var r=v.querySelector(".dagrail"),kan=dx>0?!v.querySelector(".dagkop button:first-child").disabled:dagTerug>0;if(r){r.style.transition="";r.style.transform="translateX(calc(-33.3333% + "+(kan?dx:dx/4)+"px))"}},
 einde1=function(){clearTimeout(wacht);if(leest){leest=dagBezig=false;x0=null;dagTonen(Date.now()/1000);return}if(x0===null)return;x0=null;if(richting==="x"){if(Math.abs(dx)>W*.18)dagGa(dx>0?1:-1);else dagVeer()}};
 v.addEventListener("touchstart",function(e){if(e.touches.length===1)begin(e.touches[0].clientX,e.touches[0].clientY,e.target);else einde1()},{passive:true});
 v.addEventListener("touchmove",function(e){beweeg(e.touches[0].clientX,e.touches[0].clientY,function(){if(e.cancelable)e.preventDefault()})},{passive:false});
 v.addEventListener("touchend",einde1);v.addEventListener("touchcancel",einde1);v.addEventListener("contextmenu",function(e){if(e.target.closest(".dagveeg"))e.preventDefault()});
 v.addEventListener("pointerdown",function(e){if(e.pointerType==="mouse")begin(e.clientX,e.clientY,e.target)});addEventListener("pointermove",function(e){if(e.pointerType==="mouse")beweeg(e.clientX,e.clientY,function(){e.preventDefault()})});addEventListener("pointerup",function(e){if(e.pointerType==="mouse")einde1()})})();
// ---- Wat ligt er stil? Klein en grijs wanneer alles bijgewerkt is, een gele regel enkel als er echt iets stilligt. ----
var offline=false,vraagS=null; // vraagS: de eerste aanvraag die GitHub kreeg voor deze cijfers, {stand, tijd}
function wanneer(t){var d=new Date(t*1000),h=d.getHours()+":"+twee(d.getMinutes()),n=new Date(),g=new Date();g.setDate(g.getDate()-1);return d.toDateString()===n.toDateString()?h:d.toDateString()===g.toDateString()?"gisteren "+h:d.getDate()+"/"+(d.getMonth()+1)+" "+h}
function inWacht(){return rij.filter(function(r){return!r.klaar&&(r.fout||!navigator.onLine||Date.now()-r.op>2e4)})}
function onderweg(){return!!ophalen()||rij.some(function(r){return r.klaar&&stand<=r.op/1000+20&&Date.now()-r.op<9e5})}
// begin stil
function datumTekst(t){var d=new Date(t*1000);return d.getDate()+" "+["januari","februari","maart","april","mei","juni","juli","augustus","september","oktober","november","december"][d.getMonth()]}
// x: status van de server, wacht, tokenfout, sensor (klopt nu niet), stand, vraag (tijd van de aanvraag zonder gevolg, of null), nu. Geeft [regel, soort] of null.
function stilRegel(x){var s=x.s,w=x.wacht;
 if(w)return[(w===1?"1 invoer wacht":w+" invoeren wachten")+(x.tokenfout?": je token werkt niet meer. Tik op Eten.":" op verbinding."),"invoer"];
 if(s.dexcom&&s.berekend-s.dexcom>3600&&!x.sensor)return["Dexcom stuurt sinds "+wanneer(s.dexcom)+" niets door. Kijk in je Dexcom-app.","dexcom"];
 if(x.nu-x.stand>5400&&x.vraag&&x.nu-x.vraag>600)return["GitHub rekent sinds "+wanneer(x.stand)+" niet meer. Je invoer blijft bewaard.","github"];
 if(s.trainingen&&s.berekend-s.trainingen>21600)return["Je trainingen komen sinds "+wanneer(s.trainingen)+" niet binnen.","trainingen"];
 // de sleutel werkt tot en met de dag die je invulde
 if(x.sleutel&&x.nu>=x.sleutel)return["Je GitHub-sleutel is vervallen op "+datumTekst(x.sleutel-43200)+". Maak een nieuwe, anders stopt je invoer.","sleutel"];
 if(x.sleutel&&x.sleutel-x.nu<=15*86400)return["Je GitHub-sleutel vervalt op "+datumTekst(x.sleutel-43200)+". Daarna stopt je invoer.","sleutel"];
 if(s.op)return["Je rekentijd bij GitHub is rond "+datumTekst(Math.max(s.op,x.nu))+" op.","rekentijd"];
 return null}
// einde stil
function toestand(){var aan=!!sleutel&&!!getoond,nu=Date.now()/1000,s=wolkstatus(),w=inWacht();$("bij").hidden=!aan;$("verbind").hidden=!aan;if(!aan){$("stil").hidden=true;return}
 var r=stilRegel({s:s,wacht:w.length,tokenfout:w.some(function(x){return x.fout}),sensor:inPeriode(sensorfouten(),nu),stand:stand,vraag:vraagS&&vraagS.stand===stand?vraagS.tijd/1000:null,sleutel:sleutelEinde(),nu:nu});$("stil").hidden=!r;$("stil").textContent=r?r[0]:"";
 $("bij").textContent="Bijgewerkt "+(/^\d+:/.test(wanneer(stand))?"om ":"")+wanneer(stand).replace("gisteren ","gisteren om ")+(offline?" · geen verbinding":onderweg()&&!(r&&r[1]==="github")?" · nieuwe cijfers onderweg":"");
 var v=$("verbinding");v.textContent="";function rijtje(naam,onder,waarde,stil){v.appendChild(prij(naam,onder,waarde,"klok"+(stil?" stil":"")))}
 rijtje("Dexcom","laatste meting",s.dexcom?wanneer(s.dexcom):"—",s.dexcom&&s.berekend-s.dexcom>3600);
 rijtje("Trainingen","opgehaald",s.trainingen?wanneer(s.trainingen):"—",s.trainingen&&s.berekend-s.trainingen>21600);
 rijtje("GitHub","berekend",wanneer(stand),nu-stand>5400);
 if(s.minuten!==undefined){var d=s.sinds&&new Date(s.sinds*1000);rijtje("Rekentijd deze maand","van "+duizend(s.grens)+" minuten"+(d&&(d.getDate()>1||d.getHours())?", geteld sinds "+d.getDate()+"/"+(d.getMonth()+1):""),"± "+duizend(s.minuten),!!s.op)}
 sleutelTonen()}
// Wanneer vervalt je GitHub-sleutel? Dat weet enkel jij: je vult het hier een keer in. Een nieuwe sleutel vraagt een nieuwe datum.
var sleutelTot=null,sleutelVorm=false;
function sleutelEinde(){if(!sleutelTot)return null;var d=new Date(sleutelTot+"T00:00:00");d.setDate(d.getDate()+1);return d/1000}
function sleutelTonen(){var v=$("sleuteldatum");if(!v||sleutelVorm)return;v.textContent="";v.hidden=!token;if(!token)return;var r=prij("GitHub-sleutel",sleutelTot?"vervalt":"wanneer vervalt hij?","","klok"),b=mk("button","los",sleutelTot?datumTekst(sleutelEinde()-43200)+" "+sleutelTot.slice(0,4):"Vul in");b.type="button";b.setAttribute("aria-label","Vervaldatum van je GitHub-sleutel, "+b.textContent);r.replaceChild(b,r.lastChild);v.appendChild(r);
 b.addEventListener("click",function(){sleutelVorm=true;v.textContent="";var f=mk("form","ed"),i=mk("input"),k=mk("div","edk"),an=mk("button","","Annuleer"),be=mk("button","vol","Bewaren"),l=mk("label","","Je sleutel vervalt op");f.noValidate=true;i.type="date";i.value=sleutelTot||"";l.appendChild(i);f.appendChild(l);f.appendChild(mk("p","","Staat bij GitHub: Settings, Developer settings, Personal access tokens, Fine-grained tokens."));an.type="button";k.appendChild(an);k.appendChild(be);f.appendChild(k);v.appendChild(f);
  function dicht1(){sleutelVorm=false;toestand()}an.addEventListener("click",dicht1);
  f.addEventListener("submit",function(e){e.preventDefault();if(i.value&&!/^\d{4}-\d\d-\d\d$/.test(i.value))return;sleutelTot=i.value||null;bewaar("sleuteldatum",sleutelTot);dicht1()})})}
function duizend(n){return String(n).replace(/\B(?=(\d{3})+$)/g,".")}
function ophalen(){return vraagTijd&&stand===vraagStand&&Date.now()-vraagTijd<3e5}
async function vernieuw(){if(!token||!nieuwst||document.hidden||Date.now()/1000-stand<600||Date.now()-vraagTijd<3e5)return;
 vraagTijd=Date.now();vraagStand=stand;toestand();
 try{var u=MAP+"/contents/invoer/ververs.md",g=await fetch(u+"?ref=main",{headers:kop(token),cache:"no-store"}),b={message:"ververs",branch:"main",content:btoa(new Date().toISOString()+"\n")};
  if(g.ok)b.sha=(await g.json()).sha;else if(g.status!==404)throw 0;
  var a=await fetch(u,{method:"PUT",headers:kop(token),body:JSON.stringify(b)});if(!a.ok)throw 0;if(!vraagS||vraagS.stand!==vraagStand){vraagS={stand:vraagStand,tijd:vraagTijd};bewaar("vraag",vraagS)}}
 catch(e){vraagStand=-1;toestand()}}
// Opent eerst wat al op dit toestel staat. nieuwst: het nieuwste pakket is geladen. versOk: ook de invoer van daarna is gelezen.
var haalt=null,nieuwst=false,versOk=false,versFout=false,begonnen=Date.now();
function opnieuw(){nieuwst=versOk=versFout=false;begonnen=Date.now();setTimeout(function(){if(!versOk&&sleutel&&getoond)lijst()},5100)}
async function starten(){opnieuw();haal();var p=await lees("pak"),b=await lees("sleutel");if(!p||!b||b.zout!==p.zout||getoond||!$("slot").hidden)return;
 // lukt dit niet, dan wacht de app gewoon op het nieuwste pakket
 try{var d=await open(b.k,p);if(getoond||!$("slot").hidden)return;pak=p;sleutel=b.k;toon(d)}catch(e){}}
// Een bewaarde versie van meer dan een half uur oud: geen glucose, ratio of suggestie tot het nieuwste pakket er is.
function bewaardOud(){return!nieuwst&&Date.now()/1000-stand>1800}
function wachttekst(){return offline?"geen verbinding":"nieuwste cijfers laden"}
// Actieve insuline pas als ook je laatste invoer gelezen is, er geen verbinding is, of het te lang duurt.
function versGereed(){return versOk||versFout||!token||offline||Date.now()-begonnen>5000}
function zonderHorloge(t){return versOk?t:(t?t+", ":"")+"zonder je horloge"}
function haal(){return haalt=haalt||haal1().then(function(){haalt=null},function(){haalt=null})}
async function haal1(){var p=null,d;
 try{var r=await fetch("data.json?"+Date.now(),{cache:"no-store"});if(!r.ok)throw 0;p=await r.json();offline=false}
 catch(e){offline=true;p=pak||await lees("pak")}
 if(!p){zeg("Geen verbinding.");return}
 if(!sleutel){var b=await lees("sleutel");if(b&&b.zout===p.zout)sleutel=b.k}
 if(sleutel){try{d=await open(sleutel,p)}
  // enkel een sleutel die niet past vraagt je wachtwoord; kan het toestel het pakket niet uitpakken, dan blijft alles staan
  catch(e){if(e&&e.name!=="OperationError"){zeg("De nieuwe cijfers openen lukte niet. Sluit de app volledig en open ze opnieuw.");return}sleutel=null}}
 // GitHub geeft soms nog even een oudere kopie: dan blijft staan wat er staat
 if(sleutel&&getoond&&!offline&&d.tijd<stand){nieuwst=true;toestand();return}
 pak=p;if(sleutel){if(!offline){bewaar("pak",pak);nieuwst=true}await toon(d);if(!offline)vernieuw();return}
 $("inhoud").innerHTML="";getoond="";vers=[];toestand();$("weg").hidden=true;$("invoer").hidden=true;$("invoer").open=false;groenWeg();$("nu").hidden=true;$("nu").textContent="";if($("actief")){$("actief").hidden=true;$("actief").textContent="";$("dag").hidden=true;$("dag").textContent="";dagOpen=false}if($("proef")){$("proef").hidden=true;$("proef").open=false;$("pglucose").value="";$("proefuit").textContent="";$("pfactor").value=$("pstreef").value=""}if($("prod")){$("prod").hidden=true;$("prod").open=false;$("prodlijst").textContent=$("maallijst").textContent="";prodExtra=prodExcel=null}if($("bladen")){blad("nu");["bladen","kop","hypoblad","hyponu","pauze","correctie","sensor","maal"].forEach(function(i){$(i).hidden=true;$(i).open=false});$("pauzelijst").textContent=$("sensorlijst").textContent="";$("hypovorm").reset();$("maalvorm").reset();$("maalrijen").textContent="";vormTonen()}$("slot").hidden=false}
// Is er iets nieuws? Eerst enkel het kleine bestand; het hele pakket pas als dat veranderd is.
async function kijk(){if(!pak||!sleutel||!nieuwst)return haal();
 try{var r=await fetch("iv.json?"+Date.now(),{cache:"no-store"});if(!r.ok||(await r.json()).iv!==pak.iv)throw 0;offline=false}catch(e){return haal()}
 toestand();versturen();vernieuw()}
$("slot").addEventListener("submit",async function(e){e.preventDefault();zeg("Even openen…");
 try{var k=await afleiden($("ww").value),d=await open(k);sleutel=k;$("ww").value="";await bewaar("sleutel",{zout:pak.zout,k:k});bewaar("pak",pak);nieuwst=!offline;await toon(d);vernieuw()}
 catch(x){zeg("Dat wachtwoord klopt niet.")}});
$("weg").addEventListener("click",async function(){if(rij.some(function(r){return!r.klaar})){zeg("Er is nog invoer die niet verstuurd is. Maak eerst verbinding.");return}await db("readwrite",function(s){return s.clear()}).catch(function(){});sleutel=null;location.reload()});
// ---- Invoer: elke invoer is een eigen bestandje in de privemap; zonder verbinding wacht ze op dit toestel ----
var MAP="https://api.github.com/repos/"+location.hostname.split(".")[0]+"/mijn-rekenwerk";
function kop(t){return{Authorization:"Bearer "+t,Accept:"application/vnd.github+json"}}
function getal(i){var s=$(i).value.trim().replace(",",".");if(!s)return 0;return /^\d{1,3}(\.\d{1,2})?$/.test(s)?Number(s):NaN}
function komma(n){return String(n).replace(".",",")}
function twee(n){return String(n).padStart(2,"0")}
function lokaal(d){return d.getFullYear()+"-"+twee(d.getMonth()+1)+"-"+twee(d.getDate())+"T"+twee(d.getHours())+":"+twee(d.getMinutes())}
function metZone(d){var o=-d.getTimezoneOffset(),a=Math.abs(o);return lokaal(d)+":"+twee(d.getSeconds())+(o<0?"-":"+")+twee(Math.floor(a/60))+":"+twee(a%60)}
async function invoerTonen(){await(gelezen=gelezen||(async function(){token=await lees("token")||null;rij=(await lees("rij")||[]).filter(function(r){return!r.klaar||Date.now()-r.op<864e5});weg=(await lees("weg")||[]).filter(function(x){return Date.now()-x.op<864e5});var pv=await lees("proef");if(pv)proef=pv;sensorGezien=await lees("sensorgezien")||0;vraagS=await lees("vraag")||null;sleutelTot=await lees("sleuteldatum")||null;eetVaak=await lees("eetvaak")||{};geladen=true})());
 $("invoer").hidden=false;$("tokenvorm").hidden=!!token;$("eten").hidden=!token;if(!$("wanneer").value)$("wanneer").value=lokaal(new Date());vormTonen();lijst();versturen();versHalen()}
function lijst(){actiefTonen();toestand();if($("prod"))$("prod").hidden=!token||!sleutel;if($("loopapp"))$("loopapp").hidden=!token||!sleutel||!$("loopcode");if($("bladen")){$("bladen").hidden=$("kop").hidden=!sleutel;if(X)X.meer();$("maal").hidden=$("correctie").hidden=$("pauze").hidden=$("sensor").hidden=$("hypoblad").hidden=!token||!sleutel;pauzeTonen();sensorTonen()}var u=$("lijst");u.textContent="";rij.slice().reverse().forEach(function(r){var li=document.createElement("li"),s=document.createElement("span"),k=document.createElement("small");
 s.textContent=r.tekst;k.textContent=" "+(r.fout?r.fout:!r.klaar?"wacht op verbinding":stand>r.op/1000+20?"verwerkt":"verstuurd, even wachten");s.appendChild(document.createElement("br"));s.appendChild(k);li.appendChild(s);
 var b=document.createElement("button");b.type="button";b.textContent="Ongedaan";b.addEventListener("click",function(){weghalen(r)});li.appendChild(b);u.appendChild(li)})}
// Een voor een: wat je intussen ingeeft, vertrekt meteen erna.
var zendt=Promise.resolve();
function versturen(){return zendt=zendt.then(versturen1)}
async function versturen1(){if(!token||!rij.some(function(x){return!x.klaar}))return;
 try{for(var r of rij.filter(function(x){return!x.klaar})){
  var a=await fetch(MAP+"/contents/invoer/"+r.naam,{method:"PUT",headers:kop(token),body:JSON.stringify({message:"invoer",branch:"main",content:naarB64(r.regels)})});
  if(a.ok){r.sha=(await a.json()).content.sha;r.klaar=true;r.op=Date.now();delete r.fout}
  else if(a.status===422){var g=await fetch(MAP+"/contents/invoer/"+r.naam+"?ref=main",{headers:kop(token),cache:"no-store"});if(!g.ok)throw 0;r.sha=(await g.json()).sha;r.klaar=true;r.op=Date.now()}
  else if(a.status===401||a.status===403||a.status===404){r.fout="niet verstuurd: je token werkt niet meer";token=null;await bewaar("token",null);$("tokenvorm").hidden=false;$("eten").hidden=true;break}
  else throw 0}}catch(e){}
 await bewaar("rij",rij);lijst()}
async function weghalen(r){try{if(!r.klaar)await zendt;if(r.klaar){if(!token)throw 0;var a=await fetch(MAP+"/contents/invoer/"+r.naam,{method:"DELETE",headers:kop(token),body:JSON.stringify({message:"ongedaan",branch:"main",sha:r.sha})});if(!a.ok&&a.status!==404)throw 0}
  rij=rij.filter(function(x){return x!==r});wegNaam[r.naam]=1;snelUit(r.regels).forEach(function(x){weg.push({s:x,op:Date.now()})});r.regels.split("\n").forEach(function(x){var d=x.split(";"),k={"Koolhydraten (g)":"eet","Trage insuline (E)":"lang"}[d[1]];if(k)weg.push({k:k,s:[Date.parse(d[0])/1000,Number(d[2].replace(",","."))],op:Date.now()})});await bewaar("weg",weg);await bewaar("rij",rij);lijst();groen("Ongedaan gemaakt."+(r.klaar?" Je ratio's volgen later.":""))}catch(e){zeg("Ongedaan maken lukte niet. Probeer het opnieuw met verbinding.")}}
$("tokenvorm").addEventListener("submit",async function(e){e.preventDefault();var t=$("token").value.trim();
 if(!/^github_pat_\w{20,}$/.test(t)){zeg("Dat is geen token van deze soort.");return}
 try{var a=await fetch(MAP,{headers:kop(t),cache:"no-store"});if(!a.ok){zeg("GitHub aanvaardt dit token niet voor mijn-rekenwerk.");return}}catch(x){zeg("Geen verbinding.");return}
 token=t;$("token").value="";await bewaar("token",t);sleutelTot=null;await bewaar("sleuteldatum",null);zeg("");await invoerTonen();vernieuw()});
// ---- Eten met producten: de koolhydraten worden opgeteld, de namen gaan mee als archief ----
var eetOp=0,eetL=[],eetZelf=false,eetVaak={},eetSport={s:"",w:0,d:0};
function eetProducten(){if(!prodExtra||!prodExcel)return[];return prodExtra.filter(function(p){return p.delen}).map(function(m){var t=maalSom(m.delen);return{naam:m.naam,soort:"stuk",kh:t.g,maal:true,mis:t.mis.length}}).filter(function(m){return!m.mis}).concat(producten().map(function(p){return{naam:p.naam,soort:soort(p.per),kh:Number(String(p.kh).replace(",","."))}}).filter(function(p){return isFinite(p.kh)}))}
function eetGetal(v){v=String(v).trim().replace(",",".");return v===""?0:/^\d{1,4}(\.\d{1,2})?$/.test(v)?Number(v):NaN}
function eetGram(x){var n=eetGetal(x.n);return x.p?n*x.p.kh/(x.p.soort==="stuk"?1:100):n}
function eetHoofd(s){return s.charAt(0).toUpperCase()+s.slice(1)}
function eetKeuzes(){var u=$("eetkz"),z=$("eetzoek").value.trim().toLowerCase().replace(/\s+/g," "),al=eetProducten(),v=function(p){return eetVaak[naamsleutel(p.naam)]||0};u.textContent="";
 function knop(t,f){var b=mk("button","",t);b.type="button";b.addEventListener("click",f);u.appendChild(b)}
 var l=al.filter(function(p){return!eetL.some(function(x){return x.naam===p.naam})&&(!z||naamsleutel(p.naam).indexOf(naamsleutel(z))>=0||zelfde(p.naam,z))});if(!z)l=l.filter(function(p){return v(p)||p.maal||p.soort==="stuk"});
 l.sort(function(a,b){return v(b)-v(a)||(b.maal?1:0)-(a.maal?1:0)||(z?naamsleutel(b.naam).indexOf(naamsleutel(z))===0?1:0:0)-(z?naamsleutel(a.naam).indexOf(naamsleutel(z))===0?1:0:0)}).slice(0,6).forEach(function(p){knop(eetHoofd(p.naam),function(){eetBij({naam:p.naam,p:p,n:p.soort==="stuk"?"1":""})})});
 if(z&&!al.some(function(p){return naamsleutel(p.naam)===naamsleutel(z)}))knop("+ "+eetHoofd(z)+", gram zelf invullen",function(){eetBij({naam:z.replace(/[;|=]/g," ").trim(),p:null,n:""})});if(X)X.mentalist()}
function eetBij(x){eetL.push(x);$("eetzoek").value="";eetZelf=false;eetRijen();var i=$("eetrijen").lastChild.querySelector("input");if(!i.value)i.focus()}
function eetRijen(){var u=$("eetrijen");u.textContent="";eetL.forEach(function(x){var r=mk("div","eetrij"+(x.p?"":" zelf")),i=mk("input"),g=mk("b","",""),w=mk("button","","×"),maat=!x.p?"g koolhydraten":x.p.soort==="g"?"gram":x.p.soort;i.inputMode="decimal";i.autocomplete="off";i.placeholder="0";i.value=x.n;i.setAttribute("aria-label",eetHoofd(x.naam)+", "+maat);w.type="button";w.setAttribute("aria-label",eetHoofd(x.naam)+" weg");
  function toon(){var n=eetGram(x);g.textContent=isNaN(n)?"?":komma(Math.round(n*10)/10)+" g"}i.addEventListener("input",function(){x.n=i.value;eetZelf=false;toon();eetTel()});w.addEventListener("click",function(){eetL.splice(eetL.indexOf(x),1);eetZelf=false;eetRijen()});
  r.appendChild(mk("span","",eetHoofd(x.naam)));r.appendChild(i);r.appendChild(mk("i","",maat));if(x.p){toon();r.appendChild(g)}r.appendChild(w);u.appendChild(r)});eetTel();eetKeuzes()}
function eetTel(){var s=eetL.reduce(function(a,x){return a+eetGram(x)},0);if(eetL.length&&!eetZelf)$("kh").value=s>0?String(Math.round(s)):"";else if(!eetL.length&&!eetZelf)$("kh").value="";
 $("eethulp").textContent=!eetL.length?"Weet je de gram al? Vul die dan gewoon in.":isNaN(s)?"Gebruik alleen cijfers bij je producten.":eetZelf?"Zelf aangepast. Volgens je producten is het "+Math.round(s)+" g.":"Opgeteld uit wat je koos. Je mag het aanpassen.";eetSug()}
// begin suggestie
// Hele eenheden, 0,5 naar boven: dezelfde som als in opdracht.py. ratio is de tekst van de groene tegel, bv. "15,5".
function eetSom(gram,ratio){var r=Math.round(Number(ratio.replace(",","."))*10);return r>0?Math.floor((gram*20+r)/(r*2)):null}
// Zelfde regels als eten.py: enkel een groene ratio van deze situatie, niets tijdens het sporten en niets bij een lage waarde.
// x: gram, sleutel van de situatie, G, laag, oud (cijfers ouder dan 90 minuten), nu (het tijdstip is nu)
function eetAdvies(x){var g=x.G&&x.G.g[x.sleutel.join("|")],r=g&&g.aanbevolen;if(!(x.gram>0)||!x.nu)return null;if(x.laag)return{t:"Behandel eerst je lage waarde."};if(x.oud||!x.G)return{t:"De cijfers zijn te oud voor een suggestie."};if(x.sleutel[2]==="tijdens")return{t:"Tijdens het sporten geeft de app geen suggestie."};if(!r||!/^\d{1,3},\d$/.test(r)||r==="0,0")return{t:"Nog geen groene ratio"};
 var e=eetSom(x.gram,r);return e>=20?{t:"Ongewoon veel. Controleer je hoeveelheden."}:{e:e,r:r}}
// einde suggestie
// Blijft bovenaan in beeld zolang het formulier open is. Kies je een vroeger tijdstip, dan staat er wat toen nog werkte.
function eetActief(){var v=$("eetactief");if(!v||!$("invoer").open)return;var nu=Date.now()/1000,t=new Date($("wanneer").value)/1000,toen=nu-t>900,a=actiefNu(),o="",w="—";v.textContent="";
 if(toen){var i=spuitdata();if(!versGereed()||!i||i.nakijken||nu-t>86400||pauzes().some(function(x){return x[0]<=t&&t<x[1]+22200}))o="om "+kort(t).slice(6)+" niet bekend";else{w=een(actieveInsuline(spuitenNu(),t))+" E";o=zonderHorloge("om "+kort(t).slice(6))}}
 else if(a.e===null)o=a.reden;else{w=een(a.e)+" E";var e=spuitenNu().filter(function(x){return x[0]<=nu&&nu-x[0]<22200}).reduce(function(m,x){return Math.max(m,x[0]+22200)},0);if(a.e>0.05&&e)o="werkt nog tot "+uur(e);o=zonderHorloge(o)}
 var n=mk("span","","Actieve insuline");if(o)n.appendChild(mk("small","",o));v.appendChild(n);v.appendChild(mk("b","",w))}
// Geeft de situatie van dit moment, voor "Momenten zoals nu" eronder; niets bij een speciale maaltijd of een ander tijdstip.
function eetSug(){eetActief();var s=eetSug1();if(X){X.eten(Math.abs(new Date($("wanneer").value)-Date.now())<=9e5?s:null);X.mentalist()}}
function eetSug1(){var v=$("eetsug");if($("spwat").value.trim()){v.hidden=false;v.className="geen";v.textContent="";v.appendChild(mk("p","","Geen suggestie: je ratio's gelden voor gewone maaltijden."));return}var gram=getal("kh"),nu=Date.now()/1000,G=null,d=new Date($("wanneer").value)/1000,sf=sensorfouten(),l=standdata24("g").filter(function(p){return!inPeriode(sf,p[0])}).pop();try{G=JSON.parse($("gids").dataset.gids)}catch(e){}
 var a=G&&vanzelf(G,nu),rust=!!a&&a.w==="rust",s=a?[a.w,a.sport,a.ld,a.dur]:["","","",""],naam=a?a.kop.replace("Gewoon · ","gewoon, ").replace(/^./,function(c){return c.toLowerCase()}):"";
 if(rust&&eetSport.s){var du=G.duur[eetSport.s]||[];s=["voor",eetSport.s,VOOR[eetSport.w+1],du.length?du[Math.min(eetSport.d,du.length-1)][1]:""];naam=VOOR[eetSport.w+1]+" voor "+eetSport.s.toLowerCase()+(s[3]?", "+s[3]:"");naam=naam.replace(" vooraf voor "," voor ")}
 var x=eetAdvies({gram:gram,sleutel:s,G:G,laag:!!l&&l[1]<70&&nu-l[0]<=1200,oud:nu-stand>5400||bewaardOud(),nu:Math.abs(d-nu)<=900});var sit={w:s[0],sport:s[1]};v.hidden=!x;v.textContent="";if(!x)return sit;v.className=x.e===undefined?"geen":"";
 if(x.e===undefined)v.appendChild(mk("p","",x.t==="Nog geen groene ratio"?x.t+" voor "+naam+". Kies zelf.":x.t));
 else{v.appendChild(mk("b","","Suggestie: "+x.e+" E"));v.appendChild(mk("p","",komma(gram)+" g bij "+x.r+" g per E, "+naam));var ac=actiefNu();v.appendChild(mk("p","",ac.e===null?"Hoeveel insuline nog werkt is niet bekend. Hou daar rekening mee.":ac.e>=0.05?"Je actieve insuline is niet afgetrokken.":"Geen correctie voor je glucose van nu."))}
 if(rust&&!x.t||rust&&/^Nog geen/.test(x.t)){var kies=function(n,opt,w,f){var la=mk("label","",n),se=mk("select");opt.forEach(function(o,i){se.appendChild(new Option(o,i))});se.selectedIndex=w;se.addEventListener("change",function(e){e.stopPropagation();f(se.selectedIndex);eetSug()});la.appendChild(se);v.appendChild(la)},sp=["","Gym","Lopen","Fietsen","Padel"];
  kies("Ga je hierna sporten?",["Nee"].concat(sp.slice(1)),sp.indexOf(eetSport.s),function(i){eetSport={s:sp[i],w:0,d:0}});if(eetSport.s){kies("Wanneer?",["Binnen 1 uur","Over 1 tot 2 uur","Over 2 tot 3 uur"],eetSport.w,function(i){eetSport.w=i});var dn=(G.duur[eetSport.s]||[]).map(function(q){return eetHoofd(q[1])});if(dn.length>1)kies("Hoelang?",dn,eetSport.d,function(i){eetSport.d=i})}}
 return sit}
// ---- Speciale maaltijd: een naam volstaat. De vorige keer staat erbij als geheugensteun, niet als voorstel. ----
function spTonen(){var u=$("spkz"),w=$("spwat").value.trim().toLowerCase(),al=specialen(),n=[];al.map(function(x){return x[1].toLowerCase()}).concat(["frieten","kroketten","pizza"]).forEach(function(x){if(n.indexOf(x)<0&&n.length<6)n.push(x)});u.textContent="";
 n.forEach(function(x){var b=mk("button",x===w?"aan":"",eetHoofd(x));b.type="button";b.setAttribute("aria-pressed",x===w);b.addEventListener("click",function(){$("spwat").value=x===w?"":x;spTonen();eetSug()});u.appendChild(b)});
 var v=al.filter(function(x){return x[1].toLowerCase()===w&&x[3]})[0];$("spvorig").hidden=!v;$("spvorig").textContent=v?"Vorige keer, "+v[3]:""}
$("spwat").addEventListener("input",function(){spTonen();eetSug()});$("spvak").addEventListener("toggle",function(e){if(e.target===this&&this.open)spTonen()});
function eetArchief(){return eetL.filter(function(x){return eetGram(x)>=0&&eetGetal(x.n)>0}).map(function(x){return(x.p?komma(eetGetal(x.n))+(x.p.soort==="g"?" gram ":x.p.soort==="ml"?" ml ":" "):"")+x.naam.replace(/[;|=]/g," ").trim()+"="+komma(Math.round(eetGram(x)*10)/10)}).join("|")}
$("eetzoek").addEventListener("input",eetKeuzes);$("eetzoek").addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();var b=$("eetkz").querySelector("button");if($("eetzoek").value.trim()&&b)b.click()}});
$("kh").addEventListener("input",function(){eetZelf=true;eetTel()});$("wanneer").addEventListener("input",eetSug);
$("eten").addEventListener("input",function(){zeker="";formVraag("")});
function eetLeeg(){["kh","snel","traag","spwat"].forEach(function(x){$(x).value=""});Array.prototype.forEach.call(document.querySelectorAll("#eten details"),function(d){d.open=false});$("wanneer").value=lokaal(new Date());eetL=[];eetZelf=false;eetSport={s:"",w:0,d:0};if(X)X.plaatsLeeg();eetRijen();zeker="";formVraag("")}
$("eten").addEventListener("submit",async function(e){e.preventDefault();
 var k=getal("kh"),s=getal("snel"),l=getal("traag"),d=new Date($("wanneer").value),v="";
 function stop(t,ja){formVraag(t,ja)}
 if([k,s,l].some(isNaN)){stop("Gebruik alleen cijfers, bv. 45 of 12,5.");return}if(s%1||l%1){stop("Geef hele eenheden in, bv. 2.");return}
 if(isNaN(d)){stop("Kies een tijdstip.");return}
 if(!k&&!s&&!l){stop("Vul minstens één waarde in.");return}
 if(eetL.some(function(x){return!(eetGetal(x.n)>0)})){stop("Vul bij elk product in hoeveel, of haal het weg met ×.");return}
 var wat=[k?komma(k)+" g koolhydraten":"",s?komma(s)+" E snel":"",l?komma(l)+" E traag, voortaan elke avond":""].filter(Boolean).join(" · ");
 if(d>Date.now()+6e5)v="Dit tijdstip ligt in de toekomst.";
 else if(d<Date.now()-864e5)v="Dit is meer dan een dag geleden.";
 if(k&&s&&k/s<3)v+=" Weinig koolhydraten voor zoveel insuline: zijn de cijfers omgewisseld?";
 if(s>=20||k>=250)v+=" Dat is ongewoon veel.";
 if(l)v+=" Je vaste avonddosis verandert hiermee.";
 var nu=[k,s,l,+d].join();
 if(v&&zeker!==nu){zeker=nu;stop(v.trim()+" Je bewaart: "+wat+".",true);return}
 var i=metZone(d),r=[],spw=$("spwat").value.trim();if(k||s&&!spw)r.push(i+";Koolhydraten (g);"+komma(k));if(k||s)r.push(i+";Snelle insuline (E);"+komma(s));if(spw&&(k||s)){r.push(spRegel(Math.floor(d/1000),spw));var pr=X&&X.plaatsRegel(Math.floor(d/1000));if(pr)r.push(pr)}if(l)r.push(i+";Trage insuline (E);"+komma(l));
 var ar=eetArchief();if(ar&&k)r.push(i+";Producten;"+ar);eetL.forEach(function(x){if(x.p){var q=naamsleutel(x.naam);eetVaak[q]=(eetVaak[q]||0)+1}});bewaar("eetvaak",eetVaak);
 var kortom=[k?komma(k)+" g":"",s?komma(s)+" E":"",l?komma(l)+" E langwerkend, voortaan elke avond":""].filter(Boolean).join(" en ")+(spw?" bij "+spw:"");
 var nieuw=await voegToe(r,kort(d/1000)+" · "+wat);dicht("invoer","Bewaard: "+kortom,nieuw,s?Math.floor(d/1000):0)});
$("invoer").addEventListener("toggle",function(e){if(e.target!==this||!this.open)return;if(!$("kh").value&&!$("snel").value&&!eetL.length){$("wanneer").value=lokaal(eetOp?new Date(eetOp*1000):new Date());eetOp=0;eetSport={s:"",w:0,d:0}}eetRijen2();if(!prodExtra||!prodExcel)prodLaden().then(eetKeuzes)});
// Openen bouwt de lijst opnieuw op zonder een zelf ingevulde gram te wissen.
function eetRijen2(){if(eetL.length){eetSug();eetKeuzes()}else{eetZelf=$("kh").value!=="";eetRijen()}}
// ---- Code voor de loopapp: de sleutel van die app en het token van dit toestel, samen op het klembord ----
if($("loopkopie"))$("loopkopie").addEventListener("click",async function(){try{await navigator.clipboard.writeText($("loopcode").dataset.k+"."+token);groen("Gekopieerd. Open nu de loopapp en plak de code.")}catch(e){zeg("Kopiëren lukte niet. Probeer het opnieuw.")}});
// ---- Producten voor de eetopdrachten: jouw toevoegingen staan in de privemap (invoer/producten.json), de Excel blijft de basis ----
var prodExtra=null,prodExcel=null,prodBezig=false,prodZeker="";
function naamsleutel(s){return String(s).toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g,"")}
// Zelfde regels als vormen() in catalogus.py: enkelvoud en meervoud van het laatste woord.
function vormen(naam){var t=String(naam).toLowerCase().trim(),i=t.lastIndexOf(" "),k=i<0?"":t.slice(0,i),w=t.slice(i+1),u=[w,w+"s",w+"en",w+"n"],m;
 if(/s$/.test(w))u.push(w.slice(0,-1));
 if(/en$/.test(w)){var s=w.slice(0,-2);u.push(s,w.slice(0,-1));m=/([aeou])([^aeiou])$/.exec(s);if(m&&!/[aeiou]{2}[^aeiou]$/.test(s))u.push(s.slice(0,m.index)+m[1]+m[1]+m[2]);if(s.length>2&&s.slice(-1)===s.slice(-2,-1))u.push(s.slice(0,-1))}
 m=/(aa|ee|oo|uu)([^aeiou])$/.exec(w);if(m)u.push(w.slice(0,m.index)+m[1][0]+m[2]+"en");else if(/(^|[^aeiou])[aeiou][^aeiouwx]$/.test(w))u.push(w+w.slice(-1)+"en");
 return u.map(function(x){return naamsleutel(k+" "+x)})}
function zelfde(a,b){return naamsleutel(a)===naamsleutel(b)||vormen(a).indexOf(naamsleutel(b))>=0||vormen(b).indexOf(naamsleutel(a))>=0}
function soort(per){per=String(per||"").toLowerCase();return/^100 ?(g|gr|gram)$/.test(per)?"g":/^100 ?(ml|milliliter)$/.test(per)?"ml":"stuk"}
function perTekst(p){var s=soort(p.per);return s==="g"?"100 gram":s==="ml"?"100 ml":p.per}
function netjes(kh){var n=Number(String(kh).replace(",","."));return isNaN(n)?String(kh):komma(Math.round(n*100)/100)}
function uitB64(s){return new TextDecoder().decode(bytes(s.replace(/\s/g,"")))}
function naarB64(s){return btoa(Array.from(new TextEncoder().encode(s),function(b){return String.fromCharCode(b)}).join(""))}
async function prodHaal(pad,tak){var r=await fetch(MAP+"/contents/"+pad+"?ref="+tak,{headers:kop(token),cache:"no-store"});if(r.status===404)return{l:[],sha:null};if(!r.ok)throw 0;
 var j=await r.json(),l=JSON.parse(uitB64(j.content));if(!Array.isArray(l))throw 0;return{l:l,sha:j.sha}}
async function prodLaden(){if(!token)return;try{var a=await Promise.all([prodHaal("invoer/producten.json","main"),prodHaal("catalogus_excel.json","mac")]);prodExtra=a[0].l;prodExcel=a[1].l.map(function(x){return x[1]}).filter(function(x){return x&&x.naam});prodLijst();maalLijst()}
 catch(e){if(!prodExtra)$("prodlijst").textContent=$("maallijst").textContent="De lijst laden lukte niet. Kijk je verbinding na."}}
function producten(){var e=prodExtra.filter(function(p){return!p.delen});return e.concat(prodExcel.filter(function(x){return!e.some(function(p){return zelfde(x.naam,p.naam)})})).sort(function(a,b){return a.naam.localeCompare(b.naam,"nl")})}
function prodLijst(){var u=$("prodlijst");u.textContent="";
 var los=prodExtra.filter(function(p){return!p.delen}),l=los.map(function(p){return{p:p,eigen:true,ook:prodExcel.some(function(x){return zelfde(x.naam,p.naam)})}}).concat(prodExcel.filter(function(x){return!los.some(function(p){return zelfde(x.naam,p.naam)})}).map(function(p){return{p:p}}));
 l.sort(function(a,b){return a.p.naam.localeCompare(b.p.naam,"nl")}).forEach(function(r){var li=document.createElement("li"),s=document.createElement("span"),n=mk("span","knoppen","");s.appendChild(mk("b","",r.p.naam));s.appendChild(document.createElement("br"));
  s.appendChild(mk("small","",netjes(r.p.kh)+" g per "+perTekst(r.p)+(r.eigen?r.ook?" · hier aangepast":" · hier toegevoegd":"")));li.appendChild(s);
  function knop(t,f){var b=document.createElement("button");b.type="button";b.textContent=t;b.setAttribute("aria-label",t+": "+r.p.naam);b.addEventListener("click",f);n.appendChild(b)}
  knop("Wijzig",function(){$("pnaam").value=r.p.naam;$("pper").value=soort(r.p.per);$("pkh").value=netjes(r.p.kh);$("pkook").checked=/gekookt/i.test(r.p.product||"");prodStil();$("prod").scrollIntoView();$("pkh").focus()});
  if(r.eigen)knop(r.ook?"Terug naar Excel":"Haal weg",function(){prodSchrijf(function(l){return l.filter(function(x){return!zelfde(x.naam,r.p.naam)})},r.ook?r.p.naam+" volgt weer je Excel.":r.p.naam+" is weggehaald.")});
  li.appendChild(n);u.appendChild(li)})}
// Leest eerst de laatste versie en schrijft daarop verder, zodat een wijziging van een ander toestel niet verdwijnt.
async function prodSchrijf(wijzig,klaar,meld){meld=meld||prodMeld;if(prodBezig||!token)return false;prodBezig=true;$("prodknop").disabled=$("maalknop").disabled=true;meld("","");var goed=false;
 try{for(var i=0;i<3&&!goed;i++){var h=await prodHaal("invoer/producten.json","main"),n=wijzig(h.l),b={message:"producten",branch:"main",content:naarB64(JSON.stringify(n,null,1)+"\n")};if(h.sha)b.sha=h.sha;
   var a=await fetch(MAP+"/contents/invoer/producten.json",{method:"PUT",headers:kop(token),body:JSON.stringify(b)});
   if(a.ok){goed=true;prodExtra=n}else if(a.status!==409&&a.status!==422)throw 0}
  if(!goed)throw 0;meld("",klaar+" In de app kan je het meteen kiezen, Siri en je horloge kennen het iets later.");if(prodExcel){prodLijst();maalLijst()}else prodLaden()}
 catch(e){goed=false;meld("Niet bewaard. Kijk je verbinding na en probeer opnieuw.","")}
 prodBezig=false;$("prodknop").disabled=$("maalknop").disabled=false;return goed}
function prodMeld(fout,klaar){$("prodvraag").textContent=fout;$("prodvraag").hidden=!fout;$("prodklaar").textContent=klaar;$("prodklaar").hidden=!klaar}
function prodStil(){prodZeker="";prodMeld("","");$("prodknop").textContent="Bewaren";var s=$("pper").value,k=getal("pkh");$("pkookrij").hidden=s!=="g";
 $("prodvoorbeeld").textContent=$("pkh").value.trim()&&!isNaN(k)?"Bv. "+(s==="stuk"?"2 stuks = "+komma(Math.round(k*20)/10):"150 "+(s==="g"?"gram":"ml")+" = "+komma(Math.round(k*15)/10))+" g koolhydraten":""}
function naamFout(n){if(!naamsleutel(n))return"Geef een naam.";
 if(/[,;\/+]|\s(en|plus|met)\s/.test(" "+n.toLowerCase()+" "))return"Gebruik geen komma, \u201cen\u201d, \u201cmet\u201d of \u201cplus\u201d in de naam: daar splitst Siri op.";
 if(/^\d/.test(n)||/^(een|halve|half|anderhalve|anderhalf|twee|drie|vier|vijf|zes|zeven|acht|negen|tien|g|gram|ml|milliliter|stuk|stuks)(\s|$)/i.test(n))return"Laat de naam niet beginnen met een getal of een maat: dat leest Siri als de hoeveelheid.";
 return""}
if($("prod")){
 $("prod").addEventListener("toggle",function(e){if(e.target!==this)return;if(this.open){prodStil();prodLaden()}else if(X)X.scanStop()});
 $("prodvorm").addEventListener("input",prodStil);
 $("prodvorm").addEventListener("submit",async function(e){e.preventDefault();var n=$("pnaam").value.trim().replace(/\s+/g," "),s=$("pper").value,k=getal("pkh"),f=naamFout(n);
  if(!f&&(!$("pkh").value.trim()||isNaN(k)))f="Vul de koolhydraten in met cijfers, bv. 4,5.";
  if(!f&&k>(s==="stuk"?300:100))f=s==="stuk"?"Dat is te veel voor 1 stuk.":"Meer dan 100 g koolhydraten per 100 kan niet.";
  if(f){prodMeld(f,"");return}
  if(!prodExtra||!prodExcel){await prodLaden();if(!prodExtra||!prodExcel){prodMeld("Niet bewaard. Kijk je verbinding na en probeer opnieuw.","");return}}
  if(prodExtra.some(function(x){return x.delen&&zelfde(x.naam,n)})){prodMeld("Zo heet al een vaste maaltijd. Kies een andere naam.","");return}
  var oud=prodExtra.concat(prodExcel).filter(function(x){return zelfde(x.naam,n)})[0],per=oud&&soort(oud.per)===s?oud.per:s==="stuk"?"1 stuk":"100 "+s,p={naam:oud?oud.naam:n,per:per,kh:komma(k)};
  if(s==="g"&&$("pkook").checked)p.product=p.naam+", gekookt";
  var nu=[n,s,k,$("pkook").checked].join("|");
  if(oud&&prodZeker!==nu){prodZeker=nu;prodMeld(oud.naam+" staat er al met "+netjes(oud.kh)+" g per "+perTekst(oud)+". Je maakt er "+komma(k)+" g per "+perTekst(p)+" van.","");$("prodknop").textContent="Ja, pas aan";return}
  if(await prodSchrijf(function(l){return l.filter(function(x){return!zelfde(x.naam,p.naam)}).concat([p])},"Bewaard: "+p.naam+", "+p.kh+" g per "+perTekst(p)+".")){$("pnaam").value=$("pkh").value="";$("pkook").checked=false;$("prodvoorbeeld").textContent="";$("prodknop").textContent="Bewaren";prodZeker=""}})}
// ---- Vaste maaltijden: een naam met producten; catalogus.py telt ze op tot één stuk ----
var maalOud=null;
function maalMeld(f,k){$("maalvraag").textContent=f;$("maalvraag").hidden=!f;$("maalklaar").textContent=k;$("maalklaar").hidden=!k}
function vind(naam){return producten().filter(function(p){return zelfde(p.naam,naam)})[0]}
function maalSom(delen){var s=0,mis=[];delen.forEach(function(d){var p=vind(d.naam),n=Number(String(d.aantal).replace(",","."));if(!p)mis.push(d.naam);else s+=n*Number(String(p.kh).replace(",","."))/(soort(p.per)==="stuk"?1:100)});return{g:Math.round(s*10)/10,mis:mis}}
function maalRij(naam,aantal){var r=mk("div","maalrij"),s=document.createElement("select"),i=document.createElement("input"),e=mk("small","",""),x=mk("button","","×");x.type="button";x.setAttribute("aria-label","Haal product weg");s.setAttribute("aria-label","Product");i.setAttribute("aria-label","Hoeveel");i.inputMode="decimal";i.autocomplete="off";i.value=aantal||"";
 var l=producten();s.appendChild(new Option("Kies…",""));l.forEach(function(p){s.appendChild(new Option(p.naam,p.naam))});var v=naam&&vind(naam);if(v)s.value=v.naam;
 function maat(){var p=s.value&&vind(s.value),t=p&&soort(p.per);e.textContent=t==="g"?"gram":t==="ml"?"ml":t?"stuks":""}
 s.addEventListener("change",maat);x.addEventListener("click",function(){r.remove();maalTel()});maat();[s,i,e,x].forEach(function(n){r.appendChild(n)});$("maalrijen").appendChild(r)}
function maalDelen(){return Array.prototype.map.call(document.querySelectorAll("#maalrijen .maalrij"),function(r){return{naam:r.querySelector("select").value,aantal:r.querySelector("input").value.trim().replace(".",",")}}).filter(function(d){return d.naam||d.aantal})}
function goedAantal(a){return/^\d{1,4}(,\d{1,2})?$/.test(a)&&Number(a.replace(",","."))>0&&Number(a.replace(",","."))<=2000}
function maalTel(){maalMeld("","");var d=maalDelen().filter(function(x){return x.naam&&goedAantal(x.aantal)});$("maalsom").textContent=d.length?"Samen "+komma(maalSom(d).g)+" g koolhydraten":""}
function maalVorm(m){maalOud=m?m.naam:null;$("mnaam").value=m?m.naam:"";$("maalrijen").textContent="";(m?m.delen:[{},{}]).forEach(function(d){maalRij(d.naam,d.aantal)});maalTel()}
function maalLijst(){var u=$("maallijst");u.textContent="";if(!$("maalrijen").children.length)maalVorm();
 prodExtra.filter(function(p){return p.delen}).forEach(function(m){var li=document.createElement("li"),s=document.createElement("span"),n=mk("span","knoppen",""),t=maalSom(m.delen);s.appendChild(mk("b","",m.naam));s.appendChild(document.createElement("br"));
  s.appendChild(mk("small","",t.mis.length?"Werkt niet: "+t.mis.join(", ")+" staat niet meer bij je producten":komma(t.g)+" g · "+m.delen.map(function(d){var p=vind(d.naam),k=p&&soort(p.per);return d.aantal+(k==="stuk"?" ":" "+(k||"")+" ")+d.naam}).join(", ")));li.appendChild(s);
  [["Wijzig",function(){maalVorm(m);$("maal").scrollIntoView()}],["Haal weg",function(){prodSchrijf(function(l){return l.filter(function(x){return!(x.delen&&zelfde(x.naam,m.naam))})},m.naam+" is weggehaald.",maalMeld)}]].forEach(function(k){var b=mk("button","",k[0]);b.type="button";b.setAttribute("aria-label",k[0]+": "+m.naam);b.addEventListener("click",k[1]);n.appendChild(b)});li.appendChild(n);u.appendChild(li)})}
if($("maal")){
 $("maal").addEventListener("toggle",function(e){if(e.target===this&&this.open){maalMeld("","");prodLaden()}});
 $("maalplus").addEventListener("click",function(){if(prodExtra&&prodExcel)maalRij()});
 $("maalvorm").addEventListener("input",maalTel);
 $("maalvorm").addEventListener("submit",async function(e){e.preventDefault();if(!prodExtra||!prodExcel){maalMeld("Niet bewaard. Kijk je verbinding na en probeer opnieuw.","");prodLaden();return}
  var n=$("mnaam").value.trim().replace(/\s+/g," "),d=maalDelen(),f=naamFout(n);
  if(!f&&vind(n))f="Zo heet al een product. Kies een andere naam, bv. \u201cmijn "+n+"\u201d.";
  if(!f&&!d.length)f="Kies minstens één product.";
  if(!f&&d.some(function(x){return!x.naam||!goedAantal(x.aantal)}))f="Vul bij elk product in hoeveel, met cijfers.";
  var t=f?null:maalSom(d);if(!f&&t.g>300)f="Meer dan 300 g koolhydraten: kijk je hoeveelheden na.";
  if(!f&&prodExtra.some(function(x){return x.delen&&zelfde(x.naam,n)&&!(maalOud&&zelfde(x.naam,maalOud))}))f="Die maaltijd bestaat al. Tik eronder op Wijzig.";
  if(f){maalMeld(f,"");return}
  var vorig=maalOud;
  if(await prodSchrijf(function(l){return l.filter(function(x){return!(x.delen&&(zelfde(x.naam,n)||vorig&&zelfde(x.naam,vorig)))}).concat([{naam:n,delen:d}])},"Bewaard: "+n+", "+komma(t.g)+" g koolhydraten.",maalMeld)){var k=$("maalklaar").textContent;maalVorm();maalMeld("",k)}})}
// ---- Bladen, pauze en hypo's ----
var TITEL={nu:"Nu",ratio:"Ratio",inzicht:"Inzicht",hypo:"Hypo's",meer:"Meer"};
// Zet elk blok van de server op zijn blad, volgens de titel.
function indelen(){var waar=[["Wat werkte","ratio"],["Glucose om","weg"],["Laatste 24 uur","weg"],["Eten en insuline","nu","g-eten"]];
 Array.prototype.forEach.call($("inhoud").children,function(e){if(e.id==="hypopagina"){e.className="in-hypo";return}if(e.tagName!=="DIV")return;var h=e.querySelector("h2"),t=h?h.textContent:"",w=waar.filter(function(x){return t.indexOf(x[0])===0})[0];
  e.className="in-"+(w?w[1]:"inzicht d-"+(/sport|training/i.test(t)?"sport":t==="Deze week"?"week":"glucose"));if(w&&w[2])e.id=w[2]});if($("dagen")&&$("g-eten"))$("g-eten").className="in-weg";if(X)X.indelen()}
function blad(b){if(X){X.subDicht();if(b!=="meer")X.scanStop()}document.body.dataset.blad=b;$("bladtitel").textContent=TITEL[b];if(b==="hypo")hypoNu();if(sleutel&&getoond)ratioKies(null);Array.prototype.forEach.call($("bladen").children,function(k){var aan=k.dataset.blad===b;k.classList.toggle("aan",aan);k.setAttribute("aria-pressed",aan)})}
function invoerNaam(){return metZone(new Date()).replace(/\D/g,"").slice(0,14)+"-"+Array.from(crypto.getRandomValues(new Uint8Array(4)),function(b){return b.toString(16).padStart(2,"0")}).join("")+".txt"}
async function voegToe(regels,tekst){var r={naam:invoerNaam(),regels:regels.join("\n")+"\n",tekst:tekst,op:Date.now(),klaar:false};rij.push(r);await bewaar("rij",rij);lijst();versturen();return r}
function kort(t){var d=new Date(t*1000);return twee(d.getDate())+"/"+twee(d.getMonth()+1)+" "+twee(d.getHours())+":"+twee(d.getMinutes())}
function pauzeRegel(a,b){return metZone(new Date(a*1000))+";Pauze;"+metZone(new Date(b*1000))+"|op="+metZone(new Date())}
// ---- Eten, Correctie en Hypo: enkel het formulier in beeld, met een vaste balk Annuleer en Bewaren ----
var FORM={invoer:["Eten","eten"],correctie:["Correctie","corvorm"],hypoblad:["Hypo of hap","hypovorm"]},formVan="nu";
function formNu(){return document.body.dataset.form||""}
function vormOpen(id){formVan=document.body.dataset.blad||"nu";groenWeg();blad(id==="hypoblad"?"hypo":"nu");["invoer","correctie","hypoblad","pauze"].forEach(function(i){$(i).open=i===id});if(id==="correctie"){$("corw").value=lokaal(new Date());$("core").value="";corStil();corNu()}vormTonen();window.scrollTo(0,0)}
function vormTonen(){var id=Object.keys(FORM).filter(function(i){return $(i).open&&!$(i).hidden})[0],b=$("formbalk");b.hidden=!id;
 if(!id){delete document.body.dataset.form;$("bladtitel").textContent=TITEL[document.body.dataset.blad];balkplek();return}
 var sm=id==="correctie"&&spNu();if(formNu()!==id)formVraag("");document.body.dataset.form=id;$("bladtitel").textContent=sm?"Spuit bij "+sm[1]:FORM[id][0];$("formklaar").setAttribute("form",FORM[id][1]);$("formklaar").hidden=id==="invoer"&&!token;balkplek()}
// ja: een ongewone waarde die je nog eens bevestigt
function formVraag(t,ja){$("formvraag").textContent=t;$("formvraag").hidden=!t;$("formklaar").textContent=ja?"Ja, dit klopt":"Bewaren";balkplek()}
// Sluiten maakt het formulier leeg en brengt je terug naar waar je was.
function vormDicht(){var id=formNu();if(!id)return;if(document.activeElement)document.activeElement.blur();if(id==="invoer")eetLeeg();else if(id==="correctie"){$("core").value="";corStil()}else hypoLeeg();$(id).open=false;vormTonen();blad(formVan);window.scrollTo(0,0)}
// Met het toetsenbord open schuift de balk erboven; onderaan blijft ruimte zodat ze niets bedekt.
function balkplek(){var b=$("formbalk"),v=window.visualViewport,h=document.documentElement.clientHeight,d=0;if(!b.hidden&&v&&Math.abs(v.scale-1)<.05&&h-v.height>120)d=Math.max(0,h-v.height-v.offsetTop);
 b.style.transform=d?"translateY(-"+Math.round(d)+"px)":"";b.classList.toggle("toets",d>0);document.documentElement.style.setProperty("--fb",(b.hidden?0:b.offsetHeight)+"px")}
if(window.visualViewport)["resize","scroll"].forEach(function(n){visualViewport.addEventListener(n,function(){requestAnimationFrame(balkplek)})});
var corZeker="";
function corStil(){corZeker="";formVraag("")}
// Glucose, actieve insuline en wat je best eerst weet, zolang het formulier open is.
function corNu(){var v=$("cornu");if(!v||!$("correctie").open||!sleutel||!getoond)return;v.textContent="";var sm=spNu();var nu=Date.now()/1000,sf=sensorfouten(),uitgezet=inPeriode(sf,nu),l=standdata24("g").filter(function(p){return!inPeriode(sf,p[0])}).pop(),vers=!!l&&!uitgezet&&!bewaardOud()&&nu-l[0]<=1800,a=actiefNu(),G=null,m=[];try{G=JSON.parse($("gids").dataset.gids)}catch(e){}
 v.appendChild(prij("Glucose",bewaardOud()?wachttekst():uitgezet?"je sensor klopt niet, prik in je vinger":glucoseTekst(l,nu),vers?l[1]<40?"LAAG":l[1]>400?"HOOG":String(l[1]):"—"));
 var sp=spuitenNu().filter(function(x){return x[0]<=nu&&nu-x[0]<22200}),laatste=sp.length?sp[sp.length-1]:null;v.appendChild(prij("Actieve insuline",a.e===null?a.reden:zonderHorloge(a.e>0.05&&laatste?"laatste spuit "+geleden(nu-laatste[0])+" geleden":""),a.e===null?"—":een(a.e)+" E"));
 if(vers&&l[1]<70)m.push("Behandel eerst je lage waarde.");else if(vers&&l[1]<=180&&!sm)m.push("Je stond om "+uur(l[0])+" niet boven 180.");
 if(a.e>=0.5)m.push("Er werkt nog "+een(a.e)+" E. Je kan dus nog zakken zonder extra insuline.");if(G&&vanzelf(G,nu).w!=="rust")m.push("Je sportte net of bent bezig: een correctie kan dan sterker werken.");
 if(m.length)v.appendChild(mk("p","recent",m.join(" ")))}
// Na bewaren sluit het formulier, zodat je ziet dat het gelukt is.
function dicht(id,t,r,spuit){if(formNu()===id)vormDicht();else $(id).open=false;bewaard(r,t,spuit)}
function pauzeZet(a,b){a=Math.floor(a);b=Math.floor(b);$("pauzevraag").hidden=true;return voegToe([pauzeRegel(a,b)],b>a?"Pauze "+kort(a)+" tot "+kort(b):"Pauze van "+kort(a)+" weggehaald")}
// Als je nu laag staat: hoeveel insuline werkt er nog, en wat hielp vroeger in dezelfde situatie? Zelfde grenzen als bandnr() in hypo.py.
function bandnr(e){e=Math.round(e*10)/10;return e<0.5?0:e<=2?1:2}
function hypoNu(){var v=$("hyponu");if(!v||!sleutel||!geladen||!getoond)return;v.hidden=false;v.textContent="";var a=actiefNu(),T={},G=null,n=Date.now()/1000;try{T=JSON.parse($("hypotype").dataset.t)}catch(e){}try{G=JSON.parse($("gids").dataset.gids)}catch(e){}
 var sport=!!G&&G.ses.some(function(s){return s.min>=10&&n>=s.start&&(s.bezig||n<=s.eind+21600)}),x=a.e===null?null:T[bandnr(a.e)+"|"+(sport?1:0)];
 v.appendChild(mk("h2","","Als je nu laag staat"));v.appendChild(prij("Actieve insuline",a.e===null?a.reden:zonderHorloge(""),a.e===null?"—":een(a.e)+" E"));
 v.appendChild(prij("Werkte vroeger",a.e===null?"":["weinig actieve insuline","0,5 tot 2 E actief","meer dan 2 E actief"][bandnr(a.e)]+(sport?", rond sport":", zonder sport")+(x?": "+x.goed+" van "+x.n+" keer goed":""),x&&x.groen?x.gram+" g":"nog niet bekend",x&&x.groen?"goed":"klein"));
 if(a.e!==null&&bandnr(a.e)===2)v.appendChild(mk("p","recent","Er werkt nog veel insuline. Je kan dus verder zakken, ook na het eten."));
 v.appendChild(mk("small","","Algemene regel: 15 g snelle suiker, na 15 minuten opnieuw kijken en zo nodig herhalen. Kan je niet goed slikken of word je suf? Dan niets eten en meteen hulp roepen."))}
function pauzeTonen(){var n=Date.now()/1000,l=pauzes(),nu=l.filter(function(x){return x[0]<=n&&n<x[1]})[0],u=$("pauzelijst");
 $("pauzekop").textContent=nu?"Pauze tot "+kort(nu[1]):"Even pauze";$("pauzeknop").textContent=nu?"Pauze aan":"Pauze";$("pauzenu").hidden=!nu;$("pauzenu").textContent=nu?"Pauze aan. Er telt nu niets mee. Geniet ervan.":"";$("pauzeuitleg").hidden=!!nu;
 Array.prototype.forEach.call(document.querySelectorAll("#pauze .kies"),function(b){b.hidden=!!nu});u.textContent="";
 l.slice().reverse().forEach(function(x){var li=document.createElement("li"),b=mk("button","",x===nu?"Stop nu":"Haal weg");b.type="button";li.appendChild(mk("span","",kort(x[0])+" tot "+kort(x[1])));b.setAttribute("aria-label",b.textContent+": pauze van "+kort(x[0]));
  b.addEventListener("click",function(){pauzeZet(x[0],x===nu?Date.now()/1000:x[0]).then(function(r){dicht("pauze",x===nu?"Pauze gestopt.":"Pauze weggehaald.",r)})});li.appendChild(b);u.appendChild(li)})}
// Een open periode loopt 15 dagen, langer gaat geen sensor mee; "Klopt weer" sluit ze.
function sensorZet(a,b){a=Math.floor(a);b=Math.floor(b);$("sensorvraag").hidden=true;return voegToe([metZone(new Date(a*1000))+";Sensor;"+metZone(new Date(b*1000))+"|op="+metZone(new Date())],b<=a?"Sensorperiode van "+kort(a)+" weggehaald":b>Date.now()/1000+60?"Sensor klopt niet vanaf "+kort(a):"Sensor klopte niet "+kort(a)+" tot "+kort(b))}
function sensorTonen(){var n=Date.now()/1000,l=sensorfouten(),nu=l.filter(function(x){return x[0]<=n&&n<x[1]})[0],u=$("sensorlijst");
 $("sensorkop").textContent=nu?"Sensor klopt niet sinds "+kort(nu[0]):"Sensor klopte niet";$("sensornu").hidden=!nu;$("sensornu").textContent=nu?"Klopt hij weer met je vingerprik? Tik dan op Klopt weer.":"";$("sensorvanaf").hidden=!!nu;u.textContent="";
 l.slice().reverse().forEach(function(x){var li=document.createElement("li"),k=mk("span","knoppen");li.appendChild(mk("span","",x===nu?"Sinds "+kort(x[0]):kort(x[0])+" tot "+kort(x[1])));
  (x===nu?[["Klopt weer",true]]:[]).concat([["Haal weg",false]]).forEach(function(q){var b=mk("button","",q[0]);b.type="button";b.setAttribute("aria-label",q[0]+": sensor van "+kort(x[0]));b.addEventListener("click",function(){sensorZet(x[0],q[1]?Date.now()/1000:x[0]).then(function(r){dicht("sensor",q[1]?"Bewaard: je sensor klopt weer.":"Sensorperiode weggehaald.",r)})});k.appendChild(b)});li.appendChild(k);u.appendChild(li)})}
var hypoZeker="";
function hypoLeeg(){$("hypovorm").reset();delete $("hwanneer").dataset.t;$("hwanneer").value=lokaal(new Date());$("haltekst").textContent="Deze koolhydraten gaf ik al in";hypoZeker="";formVraag("")}
// Vegen naar links of rechts gaat naar het volgende of vorige blad. Niet vanaf de rand (dat is teruggaan op iPhone), niet in velden of brede tabellen.
(function(){var x0=null,y0=0,t0=0;function breed(e){for(;e&&e!==document.body;e=e.parentElement){if(/^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName)||e.scrollWidth>e.clientWidth+4&&/auto|scroll/.test(getComputedStyle(e).overflowX))return true}return false}
 document.addEventListener("touchstart",function(e){var t=e.touches[0];x0=e.touches.length===1&&sleutel&&!formNu()&&t.clientX>24&&t.clientX<innerWidth-24&&!breed(e.target)&&!e.target.closest(".dagveeg")?t.clientX:null;y0=t.clientY;t0=Date.now()},{passive:true});
 document.addEventListener("touchend",function(e){if(x0===null)return;var t=e.changedTouches[0],dx=t.clientX-x0,dy=t.clientY-y0;x0=null;if(Math.abs(dx)<60||Math.abs(dy)>Math.abs(dx)*0.6||Date.now()-t0>700)return;
  var l=Object.keys(TITEL),i=l.indexOf(document.body.dataset.blad)+(dx<0?1:-1);if(i>=0&&i<l.length){blad(l[i]);window.scrollTo(0,0)}},{passive:true})})();
function deelKies(d){document.body.dataset.deel=d;Array.prototype.forEach.call($("deelknop").children,function(k){var aan=k.dataset.deel===d;k.classList.toggle("aan",aan);k.setAttribute("aria-pressed",aan)})}
// De extra schermen staan in extra.js; dit is alles wat ze van hier gebruiken.
if(window.Extra)X=window.Extra({$:$,mk:mk,uur:uur,komma:komma,twee:twee,hoofd:eetHoofd,minuut:minuut,actiefNu:actiefNu,zelfde:zelfde,eetProducten:eetProducten,eetGram:eetGram,prodStil:prodStil,
 ivTijd:ivTijd,alle:alle,lees:lees,bewaar:bewaar,voegToe:voegToe,bewaard:bewaard,groenWeg:groenWeg,kort:kort,prij:prij,zeg:zeg,blad:blad,pdf:function(h,v){return window.Overzicht(h,v)},sensorfouten:sensorfouten,
 hypo:function(){return standdata("hypo")},rust:function(){try{return vanzelf(JSON.parse($("gids").dataset.gids),Date.now()/1000).w==="rust"}catch(e){return false}},
 // naar een vakje op het blad Ratio: de juiste sport, de juiste duur en die rij open
 ratioNaar:function(sport,duur,k){ratioKies(sport);var e=Array.prototype.filter.call(document.querySelectorAll("#inhoud .in-ratio details.mt"),function(x){return x.dataset.k===k})[0];
  if(duur)Array.prototype.forEach.call(document.querySelectorAll("#inhoud .in-ratio article article label"),function(l){if(l.textContent===duur&&l.offsetParent)$(l.htmlFor).checked=true});
  if(e){e.open=true;e.scrollIntoView({block:"center"})}else $("nu").scrollIntoView()},sensorZet:sensorZet,
 eten:function(){var D=dagData();return D?D.eet:[]},
 etenOp:function(t){eetOp=t;vormOpen("invoer")},
 klaar:function(){return!!sleutel&&!!getoond&&!!token},
 glucoseNu:function(){if(bewaardOud())return null;var n=Date.now()/1000,sf=sensorfouten();return inPeriode(sf,n)?null:standdata24("g").filter(function(p){return!inPeriode(sf,p[0])}).pop()||null},
 eetBezig:function(){return eetL.length>0||!!$("kh").value||!!$("spwat").value||Math.abs(new Date($("wanneer").value)-Date.now())>9e5},
 netGegeten:function(sec){var D=dagData(),n=Date.now()/1000;return!!D&&D.eet.some(function(x){return n>=x[0]-600&&n-x[0]<sec})},
 eetZet:function(l){eetL=l.map(function(y){return{naam:y.p.naam,p:y.p,n:y.n}});eetZelf=false;eetRijen()}});
if($("bladen")){blad("nu");deelKies("week");$("deelknop").addEventListener("click",function(e){var b=e.target.closest("button");if(b){deelKies(b.dataset.deel);window.scrollTo(0,0)}});
 // de vaste knoppen openen hun formulier bovenaan; nog eens tikken sluit het
 $("snelknop").addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;var w=b.dataset.doe;if(!token&&w!=="invoer"){zegKort("Tik eerst op Eten en zet je invoer aan.");window.scrollTo(0,0);return}
  if(w==="pauze"){$(w).open=!$(w).open;window.scrollTo(0,0)}else vormOpen(w==="hypo"?"hypoblad":w)});
 $("formweg").addEventListener("click",vormDicht);
 $("hypoknopbalk").addEventListener("click",function(){if(!token){zegKort("Zet eerst op Nu, bij Eten, je invoer aan.");window.scrollTo(0,0);return}vormOpen("hypoblad")});
 // ---- Correctie: enkel snelle insuline, zonder eten. De app stelt geen dosis voor. ----
 $("corvorm").addEventListener("input",corStil);
 $("corterug").addEventListener("click",function(){vormDicht();blad("inzicht");deelKies("glucose");var h=$("correcties");if(h)for(var o=h.parentElement;o;o=o.parentElement)if(o.tagName==="DETAILS")o.open=true;if(h)h.scrollIntoView();else window.scrollTo(0,0)});
 $("corvorm").addEventListener("submit",function(e){e.preventDefault();var s=getal("core"),d=new Date($("corw").value),stop=function(t,ja){formVraag(t,ja)};
  if(isNaN(s)||s%1){stop("Geef hele eenheden in, bv. 2.");return}if(!s){stop("Vul in hoeveel eenheden je spoot.");return}if(isNaN(d)){stop("Kies een tijdstip.");return}if(d>Date.now()+6e5){stop("Dit tijdstip ligt in de toekomst.");return}
  var v=(d<Date.now()-864e5?"Dit is meer dan een dag geleden. ":"")+(s>=10?"Dat is ongewoon veel voor een correctie. ":""),nu=[s,+d].join();if(v&&corZeker!==nu){corZeker=nu;stop(v+"Je bewaart: "+komma(s)+" E snel.",true);return}
  voegToe([metZone(d)+";Snelle insuline (E);"+komma(s)],kort(d/1000)+" · "+(spNu()?spNu()[1]:"correctie")+" · "+komma(s)+" E snel").then(function(r){dicht("correctie","Bewaard: "+komma(s)+(spNu()?" E bij "+spNu()[1]+".":" E als correctie.")+(Math.abs(d-Date.now())<12e5?" Kijk over 2 uur opnieuw op je Dexcom.":""),r,Math.floor(d/1000))})});
 $("bladen").addEventListener("click",function(e){var b=e.target.closest("button");if(b){blad(b.dataset.blad);window.scrollTo(0,0)}});
 $("pauze").addEventListener("toggle",function(e){if(e.target===this&&this.open){var d=new Date();$("ptot").value=lokaal(d);d.setHours(d.getHours()-5);$("pvan").value=lokaal(d)}});
 Array.prototype.forEach.call(document.querySelectorAll("#pauze .kies"),function(b){b.addEventListener("click",function(){var d=new Date();var e=einde(d,b.dataset.tot)/1000;pauzeZet(d/1000,e).then(function(r){dicht("pauze","Bewaard: pauze tot "+kort(e)+".",r)})})});
 $("pauzevorm").addEventListener("submit",function(e){e.preventDefault();var a=new Date($("pvan").value),b=new Date($("ptot").value),f=isNaN(a)||isNaN(b)?"Kies een begin en een einde.":b<=a?"Het einde moet na het begin liggen.":b-a>31*864e5?"Een pauze kan hoogstens 31 dagen duren.":"";
  if(f){$("pauzevraag").textContent=f;$("pauzevraag").hidden=false;return}
  pauzeZet(a/1000,b/1000).then(function(r){dicht("pauze","Bewaard: pauze van "+kort(a/1000)+" tot "+kort(b/1000)+".",r)})});
 $("sensor").addEventListener("toggle",function(e){if(e.target===this&&this.open){var d=new Date();$("stot").value=lokaal(d);d.setHours(d.getHours()-3);$("svan").value=lokaal(d)}});
 $("sensorvanaf").addEventListener("click",function(){sensorZet(Date.now()/1000,Date.now()/1000+15*86400).then(function(r){dicht("sensor","Bewaard. Tik op Klopt weer zodra je sensor weer juist is.",r)})});
 $("sensorvorm").addEventListener("submit",function(e){e.preventDefault();var a=new Date($("svan").value),b=new Date($("stot").value),f=isNaN(a)||isNaN(b)?"Kies een begin en een einde.":b<=a?"Het einde moet na het begin liggen.":b-Date.now()>6e4?"Het einde ligt in de toekomst. Gebruik daarvoor Vanaf nu.":b-a>15*864e5?"Hoogstens 15 dagen in één keer.":"";
  if(f){$("sensorvraag").textContent=f;$("sensorvraag").hidden=false;return}
  sensorZet(a/1000,b/1000).then(function(r){dicht("sensor","Bewaard. De waarden van "+kort(a/1000)+" tot "+kort(b/1000)+" tellen niet mee.",r)})});
 $("hypoblad").addEventListener("toggle",function(e){if(e.target===this&&this.open&&!$("hwanneer").dataset.t&&(!$("hwanneer").value||!$("hsnel").value&&!$("htraag").value&&!$("hal").checked))$("hwanneer").value=lokaal(new Date())});
 $("hypovorm").addEventListener("input",function(){hypoZeker="";formVraag("")});
 $("inhoud").addEventListener("click",function(e){var b=e.target.closest("button.hvul");if(!b)return;if(!token){zegKort("Zet eerst op Nu, bij Eten, je invoer aan.");window.scrollTo(0,0);return}
  hypoLeeg();$("hwanneer").value=lokaal(new Date(b.dataset.t*1000));$("hwanneer").dataset.t=b.dataset.t;$("hal").checked=!!b.dataset.kh;
  $("haltekst").textContent="Deze koolhydraten gaf ik al in"+(b.dataset.kh?" ("+b.dataset.kh+" g)":"");vormOpen("hypoblad");$("hsnel").focus({preventScroll:true})});
 $("hypovorm").addEventListener("submit",async function(e){e.preventDefault();var s=getal("hsnel"),t=getal("htraag"),w=$("hwat").value.replace(/[;|=\s]+/g," ").trim(),d=new Date($("hwanneer").value),al=$("hal").checked;
  // zelfde minuut als de knop: gebruik het exacte tijdstip van wat al ingegeven is
  var x=$("hwanneer").dataset.t;if(x&&lokaal(new Date(x*1000))===$("hwanneer").value)d=new Date(x*1000);
  if(isNaN(s)||isNaN(t)){formVraag("Gebruik alleen cijfers, bv. 15 of 12,5.");return}
  if(!s&&!t){formVraag("Vul in hoeveel gram je nam.");return}
  if(isNaN(d)){formVraag("Kies een tijdstip.");return}
  var v=d>Date.now()+6e5?"Dit tijdstip ligt in de toekomst.":s+t>=100?"Dat is ongewoon veel.":"",
   eerder=!al&&alle().some(function(r){return r.regels.split("\n").some(function(q){var k=q.split(";");return k[1]==="Koolhydraten (g)"&&Math.abs(Date.parse(k[0])-d)<27e5&&Number(k[2].replace(",","."))>0})});
  if(eerder)v+=" Je gaf rond die tijd al koolhydraten in. Zijn het dezelfde, vink dan hierboven aan.";
  var nu=[s,t,+d,al].join();if(v&&hypoZeker!==nu){hypoZeker=nu;formVraag(v.trim(),true);return}
  var i=metZone(d),r=al?[]:[i+";Koolhydraten (g);"+komma(Math.round((s+t)*100)/100)];r.push(i+";Hypo;snel="+komma(s)+"|traag="+komma(t)+"|wat="+w+"|op="+metZone(new Date()));
  var wat=[s?komma(s)+" g snel":"",t?komma(t)+" g traag":""].filter(Boolean).join(" + ")+(w?" · "+w:"");
  var nieuw=await voegToe(r,kort(d/1000)+" · hypo · "+wat);dicht("hypoblad","Bewaard: "+wat+"."+(Math.abs(d-Date.now())<12e5?" Kijk over 15 minuten opnieuw op je Dexcom.":""),nieuw)})}
var wegTijd=Date.now();
window.addEventListener("online",function(){versturen();versHalen();if(!nieuwst)haal()});
setInterval(function(){if(!document.hidden){actiefTonen();if(sleutel&&getoond){tegel();versHalen();toestand()}}},60000);
setInterval(function(){if($("proef")&&($("pglucose").value||$("psport").checked)&&Date.now()-glucoseTijd>6e5)proefTonen()},5000);
if($("proef")){
 $("pglucose").addEventListener("input",function(){glucoseTijd=Date.now();proefTonen()});
 $("psport").addEventListener("change",function(){glucoseTijd=Date.now();proefTonen()});
 $("proefwijzig").addEventListener("click",function(){wijzigen=true;$("pfactor").value=String(proef.factor).replace(".",",");$("pstreef").value=String(proef.streef).replace(".",",");proefTonen()});
 $("proefvast").addEventListener("submit",async function(e){e.preventDefault();var f=invulgetal("pfactor"),s=invulgetal("pstreef");
  if(!(f>=5&&f<=300&&s>=70&&s<=200)){$("proeffout").textContent="Kijk beide waarden na: een correctiefactor van 5 tot 300 en een streefwaarde van 70 tot 200 mg/dL.";$("proeffout").hidden=false;return}
  proef={factor:f,streef:s};wijzigen=false;$("proeffout").hidden=true;$("pfactor").value=$("pstreef").value="";await bewaar("proef",proef);proefTonen()})}
setInterval(function(){if(!document.hidden&&sleutel){toestand();if(!nieuwst||ophalen()||rij.some(function(r){return!r.klaar||(stand<=r.op/1000+20&&Date.now()-r.op<9e5)}))kijk()}},15000);
document.addEventListener("visibilitychange",function(){if(document.hidden){wegTijd=Date.now();return}if(sleutel&&getoond){if(Date.now()-wegTijd>3e5)opnieuw();if(Date.now()-wegTijd>6e5){dagTerug=0;dagOpen=false;ratioKies(null)}else tegel()}actiefTonen();versHalen();kijk()});
setInterval(function(){if(!document.hidden&&sleutel)kijk()},300000);
// ---- De app zelf staat bewaard op dit toestel (sw.js). Een nieuwe versie start vanzelf, maar nooit terwijl je iets invult. ----
var swreg=null,wissel=false;
function bezet(){var e=document.activeElement;return!!formNu()||dagOpen||!$("slot").hidden||!$("goed").hidden||["pauze","sensor","prod","maal","proef"].some(function(i){return $(i)&&$(i).open&&!$(i).hidden})||!!e&&/^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName)}
function wisselen(){if(!swreg||!swreg.waiting||!navigator.serviceWorker.controller||bezet())return;wissel=true;try{sessionStorage.setItem("plaats",JSON.stringify([document.body.dataset.blad,window.scrollY]))}catch(e){}swreg.waiting.postMessage("wissel")}
if("serviceWorker"in navigator){navigator.serviceWorker.addEventListener("controllerchange",function(){if(wissel){wissel=false;location.reload()}});
 navigator.serviceWorker.register("sw.js",{updateViaCache:"none"}).then(function(r){swreg=r;wisselen();r.addEventListener("updatefound",function(){var n=r.installing;if(n)n.addEventListener("statechange",wisselen)})}).catch(function(){});
 setInterval(wisselen,5000);document.addEventListener("visibilitychange",function(){if(!document.hidden&&swreg)swreg.update().catch(function(){})})}
var plaats=null;try{plaats=JSON.parse(sessionStorage.getItem("plaats"));sessionStorage.removeItem("plaats")}catch(e){}
if(plaats&&TITEL[plaats[0]])blad(plaats[0]);
starten().then(function(){if(plaats&&getoond)window.scrollTo(0,plaats[1])});
})();
