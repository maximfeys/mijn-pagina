"use strict";
(function(){
var X=null,vraagTijd=0,vraagStand=0,stand=0,rij=[],token=null,gelezen=null,zeker="";
var $=function(i){return document.getElementById(i)},pak=null,sleutel=null,getoond="";
function bytes(s){return Uint8Array.from(atob(s),function(c){return c.charCodeAt(0)})}
function zeg(t){$("melding").textContent=t||"";$("melding").hidden=!t}
// Een melding die vanzelf verdwijnt.
var goedNr=0;
// Geel is voor problemen en vragen; wat gelukt is staat 10 seconden in een groene regel, met Ongedaan als er een invoer bij hoort.
function groen(t,r){var nr=++goedNr;if(!$("melding").hidden)zeg("");$("goedtekst").textContent=t;$("goedweg").hidden=!r;$("goedweg").onclick=function(){groenWeg();weghalen(r)};$("goed").hidden=false;setTimeout(function(){if(nr===goedNr)groenWeg()},10000)}
function groenWeg(){goedNr++;$("goed").hidden=true}
// Na elke invoer: bovenaan staan en zien wat er bewaard is.
function bewaard(r,t){var los="Bewaard op je iPhone. Vertrekt zodra er verbinding is.";window.scrollTo(0,0);groen(navigator.onLine||r.klaar?t:los,r);var nr=goedNr;zendt.then(function(){if(nr===goedNr&&!r.klaar)$("goedtekst").textContent=los})}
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
 if(!$("slot").hidden)zeg("");$("slot").hidden=true;$("weg").hidden=false;stand=d.tijd;var k=invoerTonen();k.then(weegKijk);
 if(formNu()==="invoer"&&!$("eetsug").contains(document.activeElement))eetSug();toestand();return k}
// ---- Blad Ratio: één keuze. Automatisch kijkt naar de laatste trainingen, de rest toont alle ratio's van die keuze. ----
var keuze=null,keuzeTijd=0,VOOR=["tijdens","0–1 u vooraf","1–2 u vooraf","2–3 u vooraf"],NA=["0–1 u erna","1–3 u erna"],LATER="3–5 u na sport";
function dagdeel(){var h=new Date().getHours();return h>=4&&h<11?"ontbijt":h>=11&&h<16?"middag":"avond"}
function duurNaam(G,s,min){var l=G.duur[s];if(!l)return"";for(var i=0;i<l.length;i++)if(min<l[i][0])return l[i][1];return l[l.length-1][1]}
function uur(t){var d=new Date(t*1000);return twee(d.getHours())+":"+twee(d.getMinutes())}
function geleden(sec){var m=Math.max(0,Math.round(sec/60));return m<60?m+" min":Math.floor(m/60)+" u "+twee(m%60)}
// De situatie op dit moment, los van je eigen keuze.
function vanzelf(G,nu){var l=G.ses.filter(function(s){return s.min>=10}),b=l.filter(function(s){return s.bezig})[0];
 if(b){var m=(nu-b.start)/60;return{w:"voor",sport:b.sport,ld:"tijdens",dur:duurNaam(G,b.sport,m),kop:"Bezig met "+b.sport.toLowerCase()+" sinds "+uur(b.start)}}
 var na=l.filter(function(s){return nu>=s.eind&&nu-s.eind<=10800}).pop();
 if(na){var v=nu-na.eind;if(l.some(function(s){return s.start<na.start&&s.eind<=na.eind&&na.start-s.eind<=10800}))return{w:"twee",sport:"na twee sporten",ld:"",dur:"",kop:geleden(v)+" na twee sporten"};return{w:"na",sport:na.sport,ld:v<=3600?NA[0]:NA[1],dur:duurNaam(G,na.sport,na.min),kop:geleden(v)+" na "+na.sport.toLowerCase()}}
 var la=l.filter(function(s){return nu-s.eind>10800&&nu-s.eind<=18000}).pop();if(la)return{w:"rust",sport:LATER,ld:"",dur:"",kop:geleden(nu-la.eind)+" na "+la.sport.toLowerCase()};
 var d=dagdeel();return{w:"rust",sport:d,ld:"",dur:"",kop:"Gewoon · "+d}}
function mk(t,k,x){var e=document.createElement(t);if(k)e.className=k;if(x!==undefined)e.textContent=x;return e}
// De keuzes zelf komen van de server: de namen boven de lijsten van "Wat werkte".
function soorten(){return Array.prototype.slice.call(document.querySelectorAll("#inhoud .lms label"))}
// Kiezen begint altijd schoon: alle rijen dicht en de duur van je laatste training.
function ratioKies(k){keuze=k;keuzeTijd=Date.now();keerOpen="";keerAlles={};keerDicht();
 Array.prototype.forEach.call(document.querySelectorAll("#inhoud .in-ratio details"),function(e){e.open=false});
 Array.prototype.forEach.call(document.querySelectorAll("#inhoud .in-ratio input"),function(e){e.checked=e.defaultChecked});
 soorten().forEach(function(l){if(l.textContent===k)$(l.htmlFor).checked=true});tegel()}
// ---- Zelf een ratio goedkeuren voor ze groen is. Enkel het cijfer dat de app al uit je maaltijden haalde. ----
// Wat je net koos telt meteen; de server past dezelfde regels toe in goedkeuring.py.
var keurOpen="";
function keurLijst(l){var n={};l.forEach(function(r){r.regels.split("\n").forEach(function(x){var d=x.split(";");if(d[1]!=="Ratio goed")return;var q=(d[2]||"").split("|op="),i=q[0].lastIndexOf("="),k=q[0].slice(0,i),op=Date.parse(q[1])/1000;if(i>0&&op&&(!n[k]||op>=n[k].op))n[k]={r:q[0].slice(i+1),op:op}})});return n}
function keurToepas(G,n){Object.keys(G.g).forEach(function(k){var x=G.g[k],e=n[k.replace(/\|/g,"/")];if(!e||x.groen||x.zelf&&e.op<x.zelf)return;if(e.r==="weg"){x.aanbevolen=x.zelf=null}else if(e.r===x.voorstel&&e.op>=x.mis){x.aanbevolen=e.r;x.zelf=e.op;x.vervallen=null}});return G}
function gidsNu(){return keurToepas(JSON.parse($("gids").dataset.gids),keurLijst(alle()))}
function keurZet(k,r){keurOpen="";var t=r?"Ratio "+r+" goedgekeurd":"Goedkeuring ingetrokken";voegToe([metZone(new Date())+";Ratio goed;"+k.replace(/\|/g,"/")+"="+(r||"weg")+"|op="+metZone(new Date())],t).then(function(q){tegel();actiefTonen();eetSug();groen(t+".",q)})}
function keurVak(k,x){if(!x||!token||bewaardOud()||x.groen||!x.zelf&&!x.voorstel)return null;var v=mk("div","keur"),knop=function(t,f,c){var b=mk("button",c||"",t);b.type="button";b.addEventListener("click",f);return b};
 if(x.zelf){v.appendChild(mk("p","","Zelf goedgekeurd op "+kort(x.zelf)+", tot ze groen wordt of je te laag gaat."));v.appendChild(knop("Goedkeuring intrekken",function(){keurZet(k,null)}));return v}
 if(x.vervallen)v.appendChild(mk("p","","Je goedkeuring is vervallen: je ging te laag op "+kort(x.vervallen)+"."));
 if(keurOpen!==k){v.appendChild(knop("Keur "+x.voorstel+" goed",function(){keurOpen=k;tegel()}));return v}
 v.appendChild(mk("p","",x.tekst.split(" · ")[0]+(x.laag?", "+x.laag+" keer te laag":"")+". De app en je horloge stellen je insuline dan voor met "+x.voorstel+" g per E. Ga je daarna te laag, dan vervalt dit vanzelf."));
 var r=mk("div","edk");r.appendChild(knop("Annuleer",function(){keurOpen="";tegel()}));r.appendChild(knop("Goedkeuren",function(){keurZet(k,x.voorstel)},"vol"));v.appendChild(r);return v}
// In de lijst "Wat werkte": groen als je ze zelf goedkeurde, met de knop onder de opengeklapte rij.
function keurRijen(G){Array.prototype.forEach.call(document.querySelectorAll("#inhoud .in-ratio details.mt"),function(d){var x=G.g[d.dataset.k],o=d.querySelector(".keur"),s=d.querySelector(".ms"),b=d.querySelector("summary b");if(o)o.remove();if(!x||x.groen)return;
 if(d.dataset.ms===undefined){d.dataset.ms=s.textContent;d.dataset.b=b.innerHTML;d.dataset.kl=d.classList.contains("goed")?"":Array.prototype.filter.call(d.classList,function(c){return/^(voorlopig|slecht|bezig)$/.test(c)})[0]||""}
 d.classList.toggle("goed",!!x.zelf);if(d.dataset.kl)d.classList.toggle(d.dataset.kl,!x.zelf);s.textContent=(x.zelf?"zelf goedgekeurd · ":"")+d.dataset.ms;b.innerHTML=d.dataset.b;if(x.zelf)b.firstChild.nodeValue=x.aanbevolen+" ";
 var v=keurVak(d.dataset.k,x);if(v)d.insertBefore(v,d.children[1]||null)})}
function tegel(){var v=$("nu"),G=null,l=soorten();if(!v)return;try{G=gidsNu();keurRijen(G)}catch(x){}keerHerstel();
 if(keuze&&(Date.now()-keuzeTijd>18e5||!l.some(function(x){return x.textContent===keuze})))return ratioKies(null);
 document.body.dataset.ratio=keuze||!G?"kies":"auto";v.hidden=!G;if(!G)return;v.textContent="";
 var rij=mk("div","soort");rij.setAttribute("role","group");rij.setAttribute("aria-label","Welke ratio");
 [null].concat(l.map(function(x){return x.textContent})).forEach(function(k){var b=mk("button",k===keuze?"aan":"",k||"Automatisch");b.type="button";b.setAttribute("aria-pressed",k===keuze);
  b.addEventListener("click",function(){ratioKies(k)});rij.appendChild(b)});v.appendChild(rij);
 var nu=Date.now()/1000,a=vanzelf(G,nu);
 if(keuze){var bij=a.w==="twee"?"Twee sporten":a.sport;if(a.w!=="rust"&&bij!==keuze&&keuze!=="Twee sporten")v.appendChild(mk("p","recent",a.kop+". Kijk dus ook bij "+bij+"."));return}
 if(bewaardOud()){var bw=mk("div","nublok");bw.appendChild(mk("div","nukop","Nu"));bw.appendChild(mk("div","nugroot","—"));bw.appendChild(mk("div","",eetHoofd(wachttekst())));v.appendChild(bw);return}
 var ag=agToon(),r=G.g[[a.w,a.sport,a.ld,a.dur,ag].join("|")],b=mk("div","nublok"+(r&&r.aanbevolen?" goed":"")),z=G.ses[G.ses.length-1];
 b.appendChild(mk("div","nukop",(a.w==="rust"&&a.sport!==LATER?"Nu: gewoon, "+a.sport:"Nu: "+a.kop.charAt(0).toLowerCase()+a.kop.slice(1))+(a.dur?", "+a.dur:"")+", "+ag+" actief"));
 b.appendChild(mk("div","nuleeg",r&&r.aanbevolen?r.aanbevolen+" g per E":"Nog niet groen"));
 b.appendChild(mk("div","",r?(r.zelf?"zelf goedgekeurd · ":"")+r.tekst:"Nog geen maaltijden in deze situatie"));var kv=keurVak([a.w,a.sport,a.ld,a.dur,ag].join("|"),r);if(kv)b.appendChild(kv);v.appendChild(b);
 if(r)r.keren.forEach(function(k){v.appendChild(prij(k[2],"",k[0]+" g per E",k[1]==="goed"?"keer goed":"keer",k[1]))});
 v.appendChild(mk("small","nuvoet","Ga je straks sporten? Dat kan de app niet weten: tik hierboven op je sport."+(z?" Laatste training: "+z.sport.toLowerCase()+" "+kort(z.start)+(z.bezig?", nog bezig":" tot "+uur(z.eind))+".":"")+" De ratio houdt geen rekening met je glucose nu."))}
// ---- Ratio's per groep van actieve insuline. Automatisch die van nu; zelf kiezen kan om te kijken. ----
var agKeuze=null,agTijd=0,agLaatst="";
function agAuto(){var a=actiefNu();return bewaardOud()||a.e===null?null:actiefGroep(a.e)}
function agToon(){return agKeuze!==null?agKeuze:agAuto()||ACTIEF[0]}
function agKies(g){agKeuze=g;agTijd=Date.now();agTonen()}
function agTonen(){var v=$("actiefkies");if(!v)return;if(agKeuze!==null&&Date.now()-agTijd>18e5)agKeuze=null;v.hidden=!sleutel||!getoond||!geladen;if(v.hidden)return;
 var a=actiefNu(),auto=agAuto(),g=agToon(),k=mk("div","drie");document.body.dataset.actief=ACTIEF.indexOf(g);v.textContent="";
 v.appendChild(prij("Actieve insuline",auto===null?(a.e===null?eetHoofd(a.reden):eetHoofd(wachttekst()))+". Kies zelf.":agKeuze===null?"De ratio's hieronder passen hierbij.":"Je kijkt nu naar "+g+".",a.e===null?"—":een(a.e)+" E"));
 k.setAttribute("role","group");k.setAttribute("aria-label","Ratio's volgens actieve insuline");ACTIEF.forEach(function(x){var b=mk("button",x===g?"aan":"",eetHoofd(x));b.type="button";b.setAttribute("aria-pressed",x===g);b.addEventListener("click",function(){agKies(x===auto?null:x)});k.appendChild(b)});v.appendChild(k);
 if(agLaatst!==g){agLaatst=g;tegel()}if(document.body.dataset.blad!=="nu")held()}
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
// Dezelfde groepen als ratiogids.actiefgroep, op het cijfer zoals het in beeld staat.
var ACTIEF=["onder 1 E","1–3 E","boven 3 E"];
function actiefGroep(e){var x=Number(e.toFixed(1));return ACTIEF[x<1?0:x<=3?1:2]}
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
function sportNu(){var G;try{G=gidsNu();if(vanzelf(G,Date.now()/1000).w!=="rust")return true}catch(e){return null}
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
// ---- Het grote beeld bovenaan elk blad: een cijfer links, een tekening rechts ----
var heldNu=null;
function held(){var k=$("kop"),c=$("cijf"),t=$("tek"),b=document.body.dataset.blad,q=null;if(!c)return;if(sleutel&&getoond&&geladen&&!formNu()&&!document.body.dataset.sub)q=b==="nu"?heldNu&&{groot:heldNu.glucose,pijl:heldNu.pijl,klein:heldNu.onder,twee:heldNu.actief,onder:heldNu.reden,naast:true}:b==="ratio"?heldRatio():X&&X.held?X.held(b):null;
 c.textContent="";c.className=q&&q.naast?"naast":"";t.innerHTML=q&&q.beeld||"";k.className=q?"groot"+(q.beeld?" beeld":""):"";if(!q)return;
 var d=mk("div"),g=mk("div","hg0"+(String(q.groot).length>4||q.klein0?" kl":""),q.groot);if(q.pijl)g.appendChild(pijlTeken(q.pijl));d.appendChild(g);d.appendChild(regels("small",q.klein));c.appendChild(d);
 if(q.twee){var e=mk("div","hg2");e.appendChild(mk("b","",q.twee));e.appendChild(regels("p",q.onder||""));c.appendChild(e)}}
function regels(t,x){var n=mk(t);String(x).split("|").forEach(function(y,i){if(i)n.appendChild(mk("br"));n.appendChild(document.createTextNode(y))});return n}
// Dezelfde ratio als "Automatisch" eronder: enkel wat groen of zelf goedgekeurd is, anders een streepje. Rechts je laatste keren in deze situatie.
function heldRatio(){var G=null,r,a,ag=agToon();try{G=gidsNu()}catch(e){}if(!G)return null;a=vanzelf(G,Date.now()/1000);r=bewaardOud()?null:G.g[[a.w,a.sport,a.ld,a.dur,ag].join("|")];var ja=r&&r.aanbevolen,l=(r&&r.keren||[]).slice().reverse().map(function(k){return[Number(k[0].replace(",",".")),k[1]==="goed",k[2],k[0]]}).filter(function(k){return isFinite(k[0])}),t=r?r.tekst.split(" · ")[0]:"";
 return{groot:ja?r.aanbevolen:"—",klein0:true,klein:ja?"gram per|eenheid":bewaardOud()?wachttekst():"nog niet|groen",twee:t.replace(" goed",""),onder:t?"keer goed|met "+ag+" actief":"",beeld:l.length>1?window.Beeld.keren(l):""}}
function actiefTonen(){agTonen();proefTonen();hypoNu();if(sleutel&&geladen&&getoond){eetActief();corNu()}var v=$("actief");if(!v||!sleutel||!geladen||!getoond)return;var a=actiefNu(),nu=Date.now()/1000,sf=sensorfouten(),uitgezet=inPeriode(sf,nu),g=standdata24("g").filter(function(p){return!inPeriode(sf,p[0])}),G=null,l=g.length?g[g.length-1]:null;v.textContent="";v.hidden=false;try{G=gidsNu()}catch(e){}
 var pr=bewaardOud()||uitgezet?"":pijlVan(g,nu,wolkstatus().pijl),H={glucose:bewaardOud()||uitgezet||!l||nu-l[0]>GLUCOSEOUD?"—":l[1]<40?"LAAG":l[1]>400?"HOOG":String(l[1]),onder:bewaardOud()?eetHoofd(wachttekst()):uitgezet?"Je sensor klopt niet. Prik in je vinger.":glucoseTekst(l,nu),pijl:pr};
 if(bewaardOud())v.appendChild(prij("Ratio",wachttekst(),"—"));else if(G){var s=vanzelf(G,nu),ag=agAuto(),r=ag&&G.g[[s.w,s.sport,s.ld,s.dur,ag].join("|")],kop=s.kop.replace("Gewoon · ","");v.appendChild(!ag?prij("Ratio","actieve insuline niet bekend","—"):r&&r.aanbevolen?prij("Ratio",kop+", "+ag+" actief"+(r.zelf?", zelf goedgekeurd":""),r.aanbevolen,"goed","g per E"):prij("Ratio",kop+", "+ag+" actief, "+(r?r.tekst.split(" · ")[0]:"nog geen keren"),"nog niet groen","klein"))}
 var sp=spuitenNu(),eind=sp.filter(function(x){return x[0]<=nu&&nu-x[0]<22200}).reduce(function(m,x){return Math.max(m,x[0]+22200)},0);
 H.actief=a.e===null?"—":een(a.e)+" E";H.reden=a.e===null?a.reden:"actieve insuline"+zonderHorloge(a.e>0.05&&eind?", nog tot "+uur(eind):"").replace(/^zonder/,", zonder");heldNu=H;held();if(X)X.nu(v,s);
 var sm=spNu();if(sm){var se=sp.filter(function(x){return x[0]>=sm[0]-1800&&x[0]<=nu}),r1=mk("div","sprij"),n1=mk("span","",eetHoofd(sm[1])),b1=mk("button","",se.length>1?"Nog een spuit":"Tweede spuit");n1.appendChild(mk("small","",geleden(nu-sm[0])+" geleden"+(se.length?", "+se.map(function(x){return komma(x[1])+" E"}).join(" en "):"")));b1.type="button";b1.addEventListener("click",function(){vormOpen("correctie")});r1.appendChild(n1);r1.appendChild(b1);v.appendChild(r1)}
 if(X)X.vraag();v.hidden=!v.firstChild;dagTonen(nu)}
// Een meting van uren geleden is geen glucose van nu: dan een streepje, met wanneer de laatste kwam.
var GLUCOSEOUD=7200;
function glucoseTekst(l,nu){return!l?"nog geen meting van vandaag":nu-l[0]<=GLUCOSEOUD?"om "+uur(l[0])+", kijk op je Dexcom":"geen meting sinds "+wanneer(l[0])}
// begin pijl
// De pijl komt van Dexcom zelf, de app rekent er geen uit. dex: [tijd, richting] van de laatste meting.
// Enkel zolang die meting hoogstens 7 minuten oud is: daarna is er al een nieuwe, en die kan anders gaan.
function pijlVan(l,nu,dex){var g=(l||[]).slice(-1)[0];if(!g||!Array.isArray(dex)||Math.abs(dex[0]-g[0])>=150||nu-g[0]>420||g[1]<40||g[1]>400)return"";
 return["","dubbelop","op","schuinop","vlak","schuinneer","neer","dubbelneer"][dex[1]]||""}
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
 var S=standdata("zet")||[],Z=ivZet(S,alle());D.eet=ivToepas("kh",D.eet,S,Z);D.snel=ivToepas("snel",D.snel,S,Z);D.lang=ivToepas("lang",D.lang,S,Z);D.gat=sensorGat(D.g);D.speciaal=specialen();D.voed=voedingen();var over=verspreid();D.eet.forEach(function(x){var v=over[x[2]===undefined?x[0]:x[2]];if(v&&x[0]>=v[0]-60&&x[0]<=v[1]+60)x.over=v});
 // per ongeluk gestarte training, net op dit toestel gewist
 var geen=[];alle().forEach(function(r){r.regels.split("\n").forEach(function(l){var q=l.split(";");if(q[1]==="Geensport")geen.push([Date.parse(q[0])/1000-60,Date.parse(q[2].split("|")[0])/1000+60])})});D.sport=D.sport.filter(function(x){return!inPeriode(geen,x[0])});
 var sf=sensorfouten();D.g.forEach(function(q){q[2]=new Date(q[0]+"T00:00:00")/1000;q[1]=q[1].filter(function(p){return!inPeriode(sf,q[2]+p[0]*60)})});D.fout=sf.length?sf:D.fout;return D}
// Laatste stuk van minstens 20 minuten zonder meting, hoogstens een dag oud: dan stak je misschien een nieuwe sensor.
function sensorGat(g){var v=null,uit=null,n=Date.now()/1000;g.slice(-3).forEach(function(q){var b=new Date(q[0]+"T00:00:00")/1000;q[1].forEach(function(p){var t=b+p[0]*60;if(v!==null&&t-v>=1200&&t>n-86400)uit=[v,t];v=t})});
 return uit&&uit[1]>sensorGezien&&!sensorfouten().some(function(x){return x[0]<=uit[1]+10800&&x[1]>=uit[0]})?uit:null}
// ---- Calorieën, eiwit en gewicht. Zelfde regels als voeding.py; telt nooit mee in ratio's of insuline. ----
function voedRegel(t,kcal,ew){return ivTijd(t)+";Voeding;kcal="+kcal+"|ew="+ew+"|op="+ivTijd(Date.now()/1000)}
// [[tijd nu, kcal, eiwit, oorspronkelijke tijd, ingegeven op]]. Twee keer in dezelfde minuut telt samen; kcal=0 haalt alles van dat tijdstip weg.
function voedingen(){var l=(standdata("voeding")||[]).slice(),nul=[];
 alle().forEach(function(r){r.regels.split("\n").forEach(function(x){var d=x.split(";"),q={};if(d[1]!=="Voeding")return;d[2].split("|").forEach(function(y){var i=y.indexOf("=");q[y.slice(0,i)]=y.slice(i+1)});var t=Math.floor(Date.parse(d[0])/1000),o=Math.floor(Date.parse(q.op)/1000);if(!(Number(q.kcal)>0))nul.push([t,o]);else if(!l.some(function(y){return y[3]===t&&y[4]===o}))l.push([t,Number(q.kcal),Number(q.ew),t,o])})});
 l=l.filter(function(x){return!nul.some(function(n){return n[0]===x[3]&&n[1]>=x[4]})&&!weg.some(function(w){return w.k==="voed"&&w.s[0]===x[3]&&w.s[1]===x[4]})});
 var Z=ivZet(standdata("zet")||[],alle());return l.map(function(x){var z=Object.keys(Z).map(function(k){return Z[k]}).filter(function(y){return y.k==="kh"&&y.o[0]===x[3]})[0];return!z?x:z.v>0?[z.t,x[1],x[2],x[3],x[4]]:null}).filter(Boolean)}
// [[dag, kg]], per dag de laatste meting
function gewichten(){var per={};(standdata("gewicht")||[]).forEach(function(x){if(!weg.some(function(w){return w.k==="kg"&&w.s[0]===x[0]&&w.s[1]===x[1]}))per[x[0]]=[0,x[1]]});
 alle().forEach(function(r){r.regels.split("\n").forEach(function(x){var d=x.split(";"),t;if(d[1]!=="Gewicht")return;t=Date.parse(d[0]);var k=d[0].slice(0,10);if(!per[k]||per[k][0]<=t)per[k]=[t,Number(d[2].replace(",","."))]})});
 return Object.keys(per).sort().map(function(k){return[k,per[k][1]]})}
function dagVan(t){return lokaal(new Date(t)).slice(0,10)}
function kgTekst(n){return n.toFixed(1).replace(".",",")+" kg"}
// Vraagt op maandag, woensdag, vrijdag en zondag. Oversla je een keer, dan komt de vraag de volgende ochtend terug.
function weegNodig(l,nu,overgeslagen){var d=new Date(nu),v=dagVan(nu),u=d.getHours();if(u<4||u>=12||overgeslagen===v)return false;while([0,1,3,5].indexOf(d.getDay())<0)d.setDate(d.getDate()-1);var w=dagVan(d);return!l.length||l[l.length-1][0]<w}
var weegWeg=null,weegLeest=false;
async function weegKijk(){if(weegLeest||$("weeg")||!token||!sleutel||!getoond||!geladen||document.hidden||formNu()||dagOpen||!$("goed").hidden||bewaardOud())return;weegLeest=true;try{if(weegWeg===null)weegWeg=await lees("weegweg")||"";var D=dagData(),q=D&&D.g[D.g.length-1],p=q&&q[1].length?q[1][q[1].length-1][1]:null;
 // bij een lage waarde komt de vraag later
 if((p===null||p>=80)&&weegNodig(gewichten(),Date.now(),weegWeg))weegToon(true)}finally{weegLeest=false}}
function weegToon(ochtend){if($("weeg"))return;var v=dagVan(Date.now()),g=Plan.gewicht(gewichten(),v),d=mk("div"),f=mk("form"),i=mk("input"),r=mk("div"),fout=mk("p"),be=mk("button","","Bewaren"),nee=mk("button","",ochtend?"Nu niet":"Annuleer"),zeker=null;
 d.id="weeg";d.setAttribute("role","dialog");d.setAttribute("aria-label","Gewicht");f.noValidate=true;f.appendChild(mk("h2","",ochtend?"Wat weeg je vanochtend?":"Wat weeg je?"));f.appendChild(mk("p","","Na het toilet, voor je ontbijt"));
 i.inputMode="decimal";i.autocomplete="off";i.maxLength=5;i.placeholder="0,0";i.setAttribute("aria-label","Gewicht in kg");r.appendChild(i);r.appendChild(mk("span","","kg"));f.appendChild(r);f.appendChild(mk("p","gem",g?"Gemiddeld de laatste week "+kgTekst(g):""));fout.setAttribute("role","alert");fout.hidden=true;f.appendChild(fout);be.type="submit";nee.type="button";f.appendChild(be);f.appendChild(nee);d.appendChild(f);
 function zegf(t){fout.textContent=t;fout.hidden=false}
 nee.addEventListener("click",function(){d.remove();if(ochtend){weegWeg=v;bewaar("weegweg",v)}});i.addEventListener("input",function(){fout.hidden=true;zeker=null;be.textContent="Bewaren"});
 f.addEventListener("submit",function(e){e.preventDefault();var s=i.value.trim().replace(",","."),n=/^\d{2,3}(\.\d)?$/.test(s)?Number(s):NaN;if(!(n>=40&&n<=150)){zegf("Vul je gewicht in, bv. 72,4.");return}if(g&&Math.abs(n-g)>4&&zeker!==n){zeker=n;zegf("Dat is veel anders dan "+kgTekst(g)+".");be.textContent="Ja, dit klopt";return}
  if(document.activeElement)document.activeElement.blur();d.remove();voegToe([ivTijd(Date.now()/1000)+";Gewicht;"+komma(n)],kort(Date.now()/1000)+" · "+kgTekst(n)).then(function(r){bewaard(r,"Bewaard: "+kgTekst(n)+". Gemiddeld "+kgTekst(Plan.gewicht(gewichten(),v))+".");dagTonen(Date.now()/1000);gewTonen()})});
 document.body.appendChild(d)}
// Bij Meer: je gemiddelde per week, met je laatste meting.
function gewTonen(){var v=$("gewlijst");if(!v)return;$("gewicht").hidden=!token||!sleutel;v.textContent="";var l=gewichten(),w={};if(!l.length){v.appendChild(mk("p","","Nog geen gewicht ingegeven."));return}
 l.forEach(function(x){var d=new Date(x[0]+"T12:00:00");d.setDate(d.getDate()-(d.getDay()+6)%7);var k=dagVan(d);(w[k]=w[k]||[]).push(x[1])});var nu=new Date();nu.setDate(nu.getDate()-(nu.getDay()+6)%7);
 Object.keys(w).sort().reverse().slice(0,8).forEach(function(k){var r=mk("p","gewrij"),s=w[k];r.appendChild(mk("span","",k===dagVan(nu)?"Deze week":"Week van "+Number(k.slice(8))+"/"+Number(k.slice(5,7))));r.appendChild(mk("b","",kgTekst(s.reduce(function(a,b){return a+b},0)/s.length)));v.appendChild(r)});
 var x=l[l.length-1];v.appendChild(mk("small","","Gemiddelde per week. Laatst gewogen op "+Number(x[0].slice(8))+"/"+Number(x[0].slice(5,7))+": "+kgTekst(x[1])+"."))}
if($("gewknop"))$("gewknop").addEventListener("click",function(){weegToon(false)});
// Eten dat je over een hele training verdeeld nam, zoals een bidon sportdrank: {tijd van ingeven: [van, tot]}. Zelfde regels als verspreid.py.
function verspreid(){var V={},op={};(standdata("verspreid")||[]).forEach(function(x){V[x[0]]=[x[1],x[2]]});alle().forEach(function(i){i.regels.split("\n").forEach(function(q){var d=q.split(";"),z={};if(d[1]!=="Verspreid")return;d[2].split("|").forEach(function(y){var j=y.indexOf("=");z[y.slice(0,j)]=Math.floor(Date.parse(y.slice(j+1))/1000)});var t=Math.floor(Date.parse(d[0])/1000);if(op[t]>z.op)return;op[t]=z.op;if(z.tot>z.van)V[t]=[z.van,z.tot];else delete V[t]})});return V}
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
  Y=dagY(q),h='<svg viewBox="0 0 390 260" font-size="13" role="img" aria-label="Glucose, eten, insuline en sport op één dag">',d="",laag="",v=-99,sport=stukDag(D.sport,q),eet=opDag(D.eet,q).filter(function(x){return!x[2].over}),lui=opDag(D.eet,q).filter(function(x){return x[2].over}),snel=opDag(D.snel,q),lang=opDag(D.lang,q);
 h+='<rect y="'+f(Y(180))+'" width="390" height="'+f(Y(70)-Y(180))+'" fill="var(--zone)"/>';
 sport.forEach(function(x){h+='<rect x="'+f(DX(x[0]))+'" width="'+f(Math.max(6,DX(x[1])-DX(x[0])))+'" y="24" height="112" rx="4" fill="var(--sp)"/>'});
 spreid(sport.map(function(x){return(x[0]+x[1])/2}),sport.some(function(x){return x[2].length>6})?66:50).forEach(function(x,i){h+=t(x,15,sport[i][2],"var(--spt)","middle",600)});
 h+=t(386,Y(180)-4,"180","","end")+t(386,Y(70)+12,"70","","end");
 stukDag(D.fout,q).forEach(function(x){if(x[1]-x[0]>300)h+=t(DX((x[0]+x[1])/2),Y(118),"sensor fout")});
 q[1].forEach(function(p){var s=f(DX(p[0]))+" "+f(Y(p[1]));d+=(p[0]-v>20?"M":"L")+s;if(p[1]<70)laag+='<circle cx="'+f(DX(p[0]))+'" cy="'+f(Y(p[1]))+'" r="2.6" fill="var(--no)"/>';v=p[0]});
 h+=(q[1].length?"":t(195,(Y(180)+Y(70))/2+5,"geen glucose"))+'<path d="'+d+'" fill="none" stroke="var(--ha)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>'+laag;
 if(nu&&q[1].length){var e=q[1][q[1].length-1];h+='<circle cx="'+f(DX(e[0]))+'" cy="'+f(Y(e[1]))+'" r="6.5" fill="var(--y)" stroke="var(--ha)" stroke-width="3.4"/>'}
 var een1=function(p){return p[0]};
 // over je hele training verdeeld: een balk zo lang als de training
 var plaats=spreid(eet.map(een1),29);lui.forEach(function(p){var x=DX((p[2].over[0]-q[2])/60),z=DX((p[2].over[1]-q[2])/60),b=Math.max(27,z-x),l=Math.max(0,Math.min(390-b,(x+z-b)/2)),druk=plaats.some(function(u){return u+15>l&&u-15<l+b});h+='<rect x="'+f(l)+'" width="'+f(b)+'" y="'+(druk?174:150)+'" height="21" rx="10.5" fill="var(--eet)"/>'+t(l+b/2,druk?189:165,String(Math.round(p[1])),"var(--op)","middle",600)});
 plaats.forEach(function(x,i){h+='<rect x="'+f(x-13.5)+'" width="27" y="150" height="21" rx="10.5" fill="var(--eet)"/>'+t(x,165,String(Math.round(eet[i][1])),"var(--op)","middle",600)});
 // snelle insuline heeft een eigen schaal: 6 E of je hoogste dosis van die dag is de volle hoogte; langwerkende is altijd vol
 var top=snel.reduce(function(m,p){return Math.max(m,p[1])},6),ins=snel.map(function(p){return[p[0],p[1],"var(--a)",Math.max(12,p[1]/top*46)]}).concat(lang.map(function(p){return[p[0],p[1],"var(--lang)",46]})).sort(function(a,b){return a[0]-b[0]});
 spreid(ins.map(een1),24).forEach(function(x,i){var p=ins[i];h+='<path d="M'+f(x-9)+' 240v'+f(4-p[3])+'q0-4 4-4h10q4 0 4 4v'+f(p[3]-4)+'z" fill="'+p[2]+'"/>'+t(x,235-p[3],komma(p[1]),p[2],"middle",700)});
 h+='<line x2="390" y1="240" y2="240" stroke="var(--r)"/>';[0,6,12,18,24].forEach(function(u){h+=t(DX(u*60),255,u+" u","",u===0?"start":u===24?"end":"middle")});
 return h+'<g class="wijzer"></g></svg>'}
// ---- Ratio: tik op een maaltijd en je ziet de grafiek van die uren. Lang drukken leest een waarde af, zoals op Nu. ----
var keerOpen="",keerLeest=false,keerAlles={};
function keerTekening(M){var t0=M[0],w=M[2],A=-30,B=M[7],X=function(m){return 8+(m-A)*334/(B-A)},f=function(x){return x.toFixed(1)},hoog=w.reduce(function(a,b){return Math.max(a,b+10)},215),Y=function(v){return 136-(Math.max(v,40)-40)*112/(hoog-40)},
  t=function(x,y,s,c,a,g){return'<text x="'+f(x)+'" y="'+f(y)+'" fill="'+(c||"var(--z)")+'" text-anchor="'+(a||"middle")+'"'+(g?' font-weight="'+g+'"':"")+">"+s+"</text>"},
  uit1=function(l,b){var x=l.map(function(p){return X(p[0])}),r,j,o;for(r=0;r<80;r++){for(j=1;j<x.length;j++){o=b-(x[j]-x[j-1]);if(o>.01){x[j]+=o/2;x[j-1]-=o/2}}if(x.length){x[0]=Math.max(b/2,x[0]);x[x.length-1]=Math.min(350-b/2,x[x.length-1])}}return x},
  h='<svg viewBox="0 0 350 260" font-size="13" role="img" aria-label="Glucose, eten en insuline rond deze maaltijd"><rect y="'+f(Y(180))+'" width="350" height="'+f(Y(70)-Y(180))+'" fill="var(--zone)"/>',p="",laag="",vorig=false;
 M[5].forEach(function(s){h+='<rect x="'+f(X(s[0]))+'" width="'+f(Math.max(6,X(s[1])-X(s[0])))+'" y="24" height="112" rx="4" fill="var(--sp)"/>'+t(Math.min(318,Math.max(32,X((s[0]+s[1])/2))),15,schoon(s[2]),"var(--spt)","middle",600)});
 h+=t(347,Y(180)-4,"180","","end")+t(347,Y(70)+12,"70","","end");
 if(M[6]>0&&M[6]<B-5)h+='<line x1="'+f(X(M[6]))+'" x2="'+f(X(M[6]))+'" y1="24" y2="136" stroke="var(--z)" stroke-dasharray="3 4"/>'+t(X(M[6])+(X(M[6])>200?-4:4),33,"einde","",X(M[6])>200?"end":"start");
 w.forEach(function(v,i){if(!v){vorig=false;return}var x=f(X(M[1]+i*5)),y=f(Y(v));p+=(vorig?"L":"M")+x+" "+y;vorig=true;if(v<70)laag+='<circle cx="'+x+'" cy="'+y+'" r="2.8" fill="var(--no)"/>'});
 h+=w.length?'<path d="'+p+'" fill="none" stroke="var(--ha)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>'+laag:t(175,(Y(180)+Y(70))/2+5,"geen glucose");
 uit1(M[3],29).forEach(function(x,i){h+='<rect x="'+f(x-13.5)+'" width="27" y="150" height="21" rx="10.5" fill="var(--eet)"/>'+t(x,165,String(Math.round(M[3][i][1])),"var(--op)","middle",600)});
 var top=M[4].reduce(function(a,b){return Math.max(a,b[1])},6);uit1(M[4],24).forEach(function(x,i){var e=M[4][i][1],q=Math.max(12,e/top*46);h+='<path d="M'+f(x-9)+" 240v"+f(4-q)+"q0-4 4-4h10q4 0 4 4v"+f(q-4)+'z" fill="var(--a)"/>'+t(x,235-q,komma(e),"var(--a)","middle",700)});
 h+='<line x2="350" y1="240" y2="240" stroke="var(--r)"/>';var stap=B>390?120:60,d=new Date((t0+A*60)*1000),m=A+(60-d.getMinutes())%60;for(;m<=B;m+=60){d=new Date((t0+m*60)*1000);if(d.getHours()%(stap/60)===0&&X(m)>10&&X(m)<340)h+=t(X(m),255,d.getHours()+" u")}
 return{h:h+'<g class="wijzer"></g></svg>',X:X,Y:Y,A:A,B:B}}
function schoon(s){return String(s).replace(/[&<>"]/g,"")}
function keerGraf(r){var M=JSON.parse(r.dataset.m),T=keerTekening(M),v=mk("div","kgraf dagveeg"),k=mk("div","dagkop"),g=mk("div"),wacht=null,x0=null,y0=0;g.innerHTML=T.h;v.appendChild(k);v.appendChild(g);
 function rust(){k.textContent="";k.appendChild(mk("b","groot",M[8]===null?"—":komma(M[8])+" E"));k.appendChild(mk("small","","actief bij de start"))}
 function leesAf(x){var b=g.getBoundingClientRect(),m=T.A+((x-b.left)/b.width*350-8)*(T.B-T.A)/334,n=null;M[2].forEach(function(w,i){if(w&&(n===null||Math.abs(M[1]+i*5-m)<Math.abs(M[1]+n*5-m)))n=i});if(n===null)return;
  var w=M[2][n],u=M[1]+n*5,X1=T.X(u).toFixed(1);g.querySelector(".wijzer").innerHTML='<line x1="'+X1+'" x2="'+X1+'" y1="24" y2="240" stroke="var(--t)"/><circle cx="'+X1+'" cy="'+T.Y(w).toFixed(1)+'" r="6.5" fill="var(--a)" stroke="var(--g)" stroke-width="2"/>';
  k.textContent="";k.appendChild(mk("b","groot"+(w<70?" slecht":""),w<40?"LAAG":w>400?"HOOG":String(w)));k.appendChild(mk("small","","om "+uur(M[0]+u*60)))}
 function begin(x,y){x0=x;y0=y;clearTimeout(wacht);wacht=setTimeout(function(){keerLeest=true;leesAf(x0)},280)}
 function verder(x,y,stop){if(x0===null)return;if(keerLeest){stop();leesAf(x)}else if(Math.abs(x-x0)>8||Math.abs(y-y0)>8){clearTimeout(wacht);x0=null}}
 function einde(){clearTimeout(wacht);x0=null;if(keerLeest){keerLeest=false;g.querySelector(".wijzer").innerHTML="";rust()}}
 v.addEventListener("touchstart",function(e){if(e.touches.length===1)begin(e.touches[0].clientX,e.touches[0].clientY);else einde()},{passive:true});
 v.addEventListener("touchmove",function(e){verder(e.touches[0].clientX,e.touches[0].clientY,function(){if(e.cancelable)e.preventDefault()})},{passive:false});
 v.addEventListener("touchend",einde);v.addEventListener("touchcancel",einde);v.addEventListener("contextmenu",function(e){e.preventDefault()});
 v.addEventListener("pointerdown",function(e){if(e.pointerType==="mouse")begin(e.clientX,e.clientY)});v.addEventListener("pointermove",function(e){if(e.pointerType==="mouse")verder(e.clientX,e.clientY,function(){e.preventDefault()})});["pointerup","pointerleave"].forEach(function(n){v.addEventListener(n,function(e){if(e.pointerType==="mouse")einde()})});
 rust();return v}
function keerDicht(){Array.prototype.forEach.call(document.querySelectorAll(".kgraf"),function(x){x.previousElementSibling.setAttribute("aria-expanded","false");x.remove()})}
function keerToon(r){keerDicht();r.setAttribute("aria-expanded","true");r.after(keerGraf(r))}
function keerNaam(r){return r.closest(".mt").dataset.k+"|"+JSON.parse(r.dataset.m)[0]}
// Na verversen staat dezelfde maaltijd weer open.
function keerHerstel(){Array.prototype.forEach.call(document.querySelectorAll("#inhoud .keren"),function(v){if(keerAlles[v.closest(".mt").dataset.k])v.classList.add("alles")});if(!keerOpen||document.querySelector(".kgraf"))return;
 var k=keerOpen.slice(0,keerOpen.lastIndexOf("|")),d=Array.prototype.filter.call(document.querySelectorAll("#inhoud .mt"),function(x){return x.dataset.k===k})[0],r=d&&Array.prototype.filter.call(d.querySelectorAll(".kr"),function(x){return keerNaam(x)===keerOpen})[0];if(r)keerToon(r)}
document.addEventListener("click",function(e){var r=e.target.closest&&e.target.closest(".kr,.kmeer");if(!r)return;if(r.className==="kmeer"){keerAlles[r.closest(".mt").dataset.k]=1;r.parentNode.classList.add("alles");r.remove();return}
 var n=keerNaam(r);if(keerOpen===n&&r.getAttribute("aria-expanded")==="true"){keerOpen="";keerDicht()}else{keerOpen=n;keerToon(r)}});
function dagRegels(D,q,nu){var l=[],snel=opDag(D.snel,q),sp=function(x){var s=(D.speciaal||[]).filter(function(y){return y[2]===Math.floor(x[2])})[0];return s?", "+s[1]:""};opDag(D.eet,q).forEach(function(e){var s=snel.filter(function(x){return Math.abs(x[0]-e[0])<=10})[0];if(s)snel=snel.filter(function(x){return x!==s});l.push([e[0],komma(e[1])+" g eten"+(e[2].over?", verspreid":"")+(s?" en "+komma(s[1])+" E":"")+(sp(e[2])||(s?sp(s[2]):"")),{kh:e[2],snel:s&&s[2]}])});
 snel.forEach(function(s){l.push([s[0],komma(s[1])+" E snel"+sp(s[2]),{snel:s[2]}])});opDag(D.lang,q).forEach(function(s){l.push([s[0],komma(s[1])+" E langwerkend",{lang:s[2]}])});stukDag(D.sport,q).forEach(function(s){l.push([s[0],s[2]+", "+Math.round(s[1]-s[0])+" min",{sport:s[3]}])});// eten zonder koolhydraten staat er met zijn calorieën
 opDag(D.voed,q).forEach(function(x){if(!D.eet.some(function(y){return y[2]===x[2][3]||Math.abs(y[0]-x[2][0])<2}))l.push([x[0],x[1]+" kcal, "+x[2][2]+" g eiwit",{voed:x[2]}])});return l.sort(function(a,b){return a[0]-b[0]})}
function dagNaam(q,n){var d=new Date(q[2]*1000);return(n===0?"Vandaag":n===1?"Gisteren":["zondag","maandag","dinsdag","woensdag","donderdag","vrijdag","zaterdag"][d.getDay()].replace(/^./,function(c){return c.toUpperCase()}))+", "+d.getDate()+" "+["januari","februari","maart","april","mei","juni","juli","augustus","september","oktober","november","december"][d.getMonth()]}
function dagSom(D,q){var s=function(k){return opDag(D[k],q).reduce(function(a,x){return a+x[1]},0)},r=function(x){return komma(Math.round(x*10)/10)},l=s("lang");return r(s("eet"))+" g eten, "+r(s("snel"))+" E snel"+(l?", "+r(l)+" E lang":"")}
// Verbeteren (x: een regel van dagRegels) of toevoegen (x: null) op dag q.
function dagForm(q,naam,x){var o=x&&x[2],me=null,lang=!!(o&&o.lang),f=mk("form","ed"),r=mk("div","edv"),zeker="",uit=mk("p","edf");f.noValidate=true;uit.hidden=true;uit.setAttribute("role","alert");
 function veld(n,t,w){var l=mk("label","",n),i=mk("input");i.type=t;i.value=w;if(t!=="time"){i.inputMode="decimal";i.placeholder="0";i.autocomplete="off"}l.appendChild(i);r.appendChild(l);return i}
 f.appendChild(mk("h3","",x?"Aanpassen":"Toevoegen op "+naam.charAt(0).toLowerCase()+naam.slice(1)));var u=veld("Uur","time",x?klokm(x[0]):""),kh=lang?null:veld("Eten (g)","text",o&&o.kh?komma(o.kh[1]):""),e=veld(lang?"Lang (E)":"Snel (E)","text",o&&(o.snel||o.lang)?komma((o.snel||o.lang)[1]):"");
 if(x&&!lang&&prodExtra&&prodExcel){me=maaltijdLijst(o,Math.floor((o.kh||o.snel||o.voed)[0]),kh);f.appendChild(me.vak)}
 f.appendChild(r);
 // Achteraf aanduiden als speciale maaltijd: klein en dicht, want zelden nodig.
 var so=lang?null:specialen().filter(function(y){return o&&[o.kh,o.snel].some(function(z){return z&&Math.floor(z[2])===y[2]})})[0],si=null;
 if(!lang){var sd=mk("details");sd.appendChild(mk("summary","","Speciale maaltijd"));si=mk("input");si.value=so?so[1]:"";si.maxLength=40;si.autocomplete="off";si.placeholder="bv. frieten of pizza";si.setAttribute("aria-label","Welke speciale maaltijd");sd.appendChild(si);sd.appendChild(mk("small","","Telt niet mee in je ratio's. Leeg is een gewone maaltijd."));sd.open=!!so;f.appendChild(sd)}
 f.appendChild(uit);var k=mk("div","edk"),an=mk("button","","Annuleer"),be=mk("button","vol","Bewaren");an.type="button";be.type="submit";k.appendChild(an);k.appendChild(be);f.appendChild(k);
 function klaar(l,t,n){dagOpen=false;if(!l.length){dagTonen(Date.now()/1000);return}voegToe(l,t).then(function(r){bewaard(r,(n?"Bewaard: "+wat(n):"Gewist: "+x[1])+". Je ratio's volgen later.")})}
 function wat(n){return[n.kh?komma(n.kh)+" g eten":me&&me.som().kcal?Math.round(me.som().kcal)+" kcal":"",n.snel?komma(n.snel)+" E snel":"",n.lang?komma(n.lang)+" E langwerkend":""].filter(Boolean).join(" en ")}
 an.addEventListener("click",function(){dagOpen=false;dagTonen(Date.now()/1000)});f.addEventListener("input",function(){zeker="";uit.hidden=true;be.textContent="Bewaren"});
 f.addEventListener("submit",function(ev){ev.preventDefault();var g=function(i){var s=i.value.trim().replace(",",".");return s===""?0:/^\d{1,3}(\.\d{1,2})?$/.test(s)?Number(s):NaN},n={kh:kh?g(kh):0,snel:lang?0:g(e),lang:lang?g(e):0},d=new Date(q[0]+"T"+u.value),
   zelfde=!!x&&u.value===klokm(x[0]),stop=function(t){uit.textContent=t;uit.hidden=false};
  if(isNaN(n.kh)||isNaN(n.snel)||isNaN(n.lang)){stop("Gebruik alleen cijfers, bv. 45 of 12,5.");return}if(n.snel%1||n.lang%1){stop("Geef hele eenheden in, bv. 2.");return}if(isNaN(d)){stop("Kies een uur.");return}if(me&&me.fout()){stop(me.fout());return}if(!n.kh&&!n.snel&&!n.lang&&!(me&&me.som().kcal)){stop(x?"Wil je dit weg? Tik dan op Wis deze invoer.":"Vul minstens één waarde in.");return}
  if(d>Date.now()+6e5){stop("Dit uur ligt in de toekomst.");return}
  var v=(n.kh&&n.snel&&n.kh/n.snel<3?"Weinig koolhydraten voor zoveel insuline: zijn de cijfers omgewisseld? ":"")+(n.snel>=20||n.kh>=250||n.lang>=50?"Dat is ongewoon veel. ":""),nu=JSON.stringify([n,u.value]);if(v&&zeker!==nu){zeker=nu;stop(v+"Je bewaart: "+wat(n)+".");be.textContent="Ja, dit klopt";return}
  var rg=ivRegels(o,n,zelfde?null:d/1000),sw=si?si.value.trim():"",st=so?so[2]:o&&(o.kh||o.snel)?Math.floor((o.kh||o.snel)[2]):me?me.basis(zelfde?null:d/1000):Math.floor(d/1000);if(o&&!o.kh&&!o.snel&&!lang)rg=ivRegels(null,n,st);if(me)rg=rg.concat(me.regels(n,zelfde?null:d/1000));if(si&&sw!==(so?so[1]:""))rg.push(spRegel(st,sw));
  klaar(rg,kort(d/1000)+(x?" verbeterd: ":" · ")+wat(n),n)});
 if(x){var w=mk("button","edw","Wis deze invoer"),z=false;w.type="button";w.addEventListener("click",function(){if(!z){z=true;w.textContent="Zeker? Tik nog eens om te wissen";return}klaar(ivRegels(o,{},null).concat(o.voed?[voedRegel(o.voed[3],0,0)]:[]),q[0].slice(8)+"/"+q[0].slice(5,7)+" "+klokm(x[0])+" gewist: "+x[1])});f.appendChild(w)}
 return f}
// Elke training kan je hier wissen, bv. een testje of een vergissing. In Intervals en Strava blijft ze staan: dit telt enkel voor deze app.
function sportForm(x){var s=x[2].sport,f=mk("div","ed"),k=mk("div","edk"),an=mk("button","","Annuleer"),w=mk("button","vol","Wissen");f.appendChild(mk("h3","","Training wissen?"));f.appendChild(mk("p","",s[2]+" van "+uur(s[0])+" tot "+uur(s[1])+" telt dan nergens meer mee in deze app."));an.type=w.type="button";k.style.marginTop="12px";k.appendChild(an);k.appendChild(w);f.appendChild(k);
 an.addEventListener("click",function(){dagOpen=false;dagTonen(Date.now()/1000)});
 w.addEventListener("click",function(){dagOpen=false;voegToe([ivTijd(s[0])+";Geensport;"+ivTijd(s[1])+"|op="+ivTijd(Date.now()/1000)],kort(s[0])+" gewist: "+s[2].toLowerCase()).then(function(r){bewaard(r,"Gewist: "+s[2].toLowerCase()+". Je ratio's volgen later.")})});return f}
// Wat je at bij een regel van je dag: [{naam, n, soort, g, p}], met p het product van nu. Zoals bewaard door de app, Siri en je horloge.
// Een regel met op= komt van Aanpassen en vervangt alles van dat tijdstip.
function maaltijdTekst(t,server,rij){var l=[],n=null;function bij(s,op){if(op){if(!n||op>=n[1])n=[s,op]}else if(s&&l.indexOf(s)<0)l.push(s)}(server||[]).forEach(function(x){if(x[0]===t)bij(x[1],x[2]||0)});
 rij.forEach(function(r){r.regels.split("\n").forEach(function(x){var i=x.indexOf(";Producten;"),d=x.slice(i+11).split("|op=");if(i>0&&Math.floor(Date.parse(x.slice(0,i))/1000)===t)bij(d[0].replace(/^[ |]+|[ |]+$/g,""),d[1]?Math.floor(Date.parse(d[1])/1000):0)})});return n?n[0]:l.join("|")}
function maaltijdDelen(t){var al=eetProducten();return maaltijdTekst(t,standdata("maaltijden"),alle()).split("|").map(function(s){var m=/^\s*(?:(\d+(?:,\d+)?) +(?:(gram|g|milliliter|ml|stuks?) +)?)?(.+?)=(\d+(?:,\d+)?)\s*$/.exec(s);if(!m)return null;var naam=m[3].trim(),ms=!m[1]?"":/^g/.test(m[2]||"")?"g":/^m/.test(m[2]||"")?"ml":"stuk",p=m[1]?zinProduct(naam.toLowerCase(),al):null;if(p&&p.soort!==ms)p=null;return{naam:p?p.naam:naam,n:m[1]||"",soort:ms,g:Number(m[4].replace(",",".")),p:p,ruw:s.trim()}}).filter(Boolean)}
// Eerst wat je at, met de knoppen Aanpassen en Opnieuw eten. Zonder producten opent meteen het formulier.
function maaltijdForm(x,verder){var o=x[2],t=Math.floor(o.voed?o.voed[3]:(o.kh||[])[2]),l=t?maaltijdDelen(t):[];if(!l.some(function(d){return d.naam.toLowerCase()!=="enkel gram"}))return null;
 var f=mk("div","ed"),k=mk("div","edk"),b=mk("button","","Aanpassen"),w=mk("button","vol","Opnieuw eten"),som=0,kc=0,ew=0;f.appendChild(mk("h3","","Wat je at"));
 l.forEach(function(d){var r=mk("div","deel"),s=mk("span","",eetHoofd(d.naam)),c=eetKc({naam:d.naam,p:d.p,n:d.p?d.n:komma(d.g)}),m=d.n?d.n+(d.soort==="g"?" gram":d.soort==="ml"?" ml":Number(d.n.replace(",","."))===1?" stuk":" stuks"):"";som+=d.g;if(c){kc+=c.kcal;ew+=c.ew}
  s.appendChild(mk("small","",[m,c?Math.round(c.kcal)+" kcal":"",c?Math.round(c.ew)+" g eiwit":""].filter(Boolean).join(" · ")));r.appendChild(s);r.appendChild(mk("b","",komma(d.g)+" g"));f.appendChild(r)});
 if(kc)f.appendChild(mk("p","","Samen "+Math.round(kc)+" kcal · "+Math.round(ew)+" g eiwit"));if(o.kh&&Math.abs(som-o.kh[1])>1)f.appendChild(mk("p","","Volgens je producten "+Math.round(som)+" g koolhydraten, je bewaarde "+komma(o.kh[1])+" g."));
 b.type=w.type="button";b.addEventListener("click",verder);w.addEventListener("click",function(){dagOpen=false;dagTonen(Date.now()/1000);eetLeeg();vormOpen("invoer");l.forEach(function(d){eetL.push({naam:d.naam,p:d.p,n:d.p?d.n:komma(d.g)})});eetRijen()});k.appendChild(b);k.appendChild(w);f.appendChild(k);return f}
// De producten van een maaltijd in het formulier Aanpassen. De insuline blijft wat je ingaf.
function maaltijdLijst(o,nu,kh){var T=o.voed?o.voed[3]:o.kh?Math.floor(o.kh[2]):null,oud=T===null?[]:maaltijdDelen(T),D=dagData(),had={kcal:0,ew:0,n:0},vak=mk("div","mlijst"),u=mk("div"),z=mk("input"),kz=mk("div","eetkz"),tel=mk("p"),anders=false;
 if(!oud.some(function(d){return d.naam.toLowerCase()!=="enkel gram"}))oud=[];
 var L=oud.map(function(d){return{naam:d.naam,p:d.p,n:d.p?d.n:komma(d.g),ruw:d.ruw,g:d.g,n0:d.p?d.n:komma(d.g)}});((D&&D.voed)||[]).forEach(function(y){if(y[3]===T){had.kcal+=y[1];had.ew+=y[2];had.n++}});
 function gram(x){return x.ruw&&x.n===x.n0?x.g:eetGram(x)}
 function op(l){return l.reduce(function(s,x){var c=eetKc(x);if(c){s.kcal+=c.kcal;s.ew+=c.ew}return s},{kcal:0,ew:0})}
 // Wat je al bewaarde blijft de basis; enkel het verschil met je producten van toen komt erbij of gaat eraf.
 var begin=op(L);function som(){if(!anders)return had;if(!L.length)return{kcal:0,ew:0};var s=op(L);return had.n?{kcal:Math.max(0,had.kcal+s.kcal-begin.kcal),ew:Math.max(0,had.ew+s.ew-begin.ew)}:s}
 function telop(){var s=som();if(anders){var g=L.reduce(function(a,x){return a+gram(x)},0);kh.value=g>0?String(Math.round(g)):""}tel.textContent=s.kcal?"Samen "+Math.round(s.kcal)+" kcal · "+Math.round(s.ew)+" g eiwit":"";tel.hidden=!s.kcal}
 // Gaf je enkel gram in, dan blijven die staan als er een product bij komt.
 function erbij(l){var g=eetGetal(kh.value);if(!L.length&&!anders&&g>0)L.push({naam:"enkel gram",p:null,n:komma(g)});l.forEach(function(x){L.push(x)});anders=true;z.value="";teken();var i=Array.prototype.filter.call(u.querySelectorAll("input"),function(i){return!i.value})[0];if(i)i.focus()}
 function kies(){eetKeuzes({u:kz,z:z,L:L,bij:function(x){erbij([x])},zin:function(r){erbij(r.l.map(function(x){return{naam:x.p.naam,p:x.p,n:x.n}}));z.value=r.mis.join(", ");kies()}})}
 function teken(){u.textContent="";L.forEach(function(x){u.appendChild(eetRij(x,function(){anders=true;telop()},function(){L.splice(L.indexOf(x),1);anders=true;teken()}))});telop();kies()}
 z.type="search";z.className="mzoek";z.placeholder="Iets toevoegen";z.autocomplete="off";z.setAttribute("aria-label","Iets toevoegen");z.addEventListener("input",kies);z.addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();var b=kz.querySelector("button");if(z.value.trim()&&b)b.click()}});
 [u,z,kz,tel].forEach(function(x){vak.appendChild(x)});teken();
 function basis(t){return t!==null&&!o.kh&&!o.snel?Math.floor(t):T!==null?T:t!==null?Math.floor(t):Math.floor(o.snel[0])}
 return{vak:vak,som:som,basis:basis,fout:function(){return z.value.trim()?"\u201c"+z.value.trim().slice(0,80)+"\u201d staat nog in de zoekbalk en telt niet mee. Kies het of wis het.":L.some(function(x){return!(x.ruw&&x.n===x.n0)&&!(eetGetal(x.n)>0)})?"Vul bij elk product in hoeveel, of haal het weg met ×.":""},
  regels:function(n,t){var b=basis(t),r=[],s=som(),weg=!!o.kh&&!n.kh,verzet=T!==null&&b!==T;if(!anders&&!verzet&&!weg)return r;
   var nu1=Date.now()/1000,leeg=function(i){r.push(ivTijd(i)+";Voeding;kcal=0|ew=0|op="+ivTijd(nu1-1));r.push(ivTijd(i)+";Producten;|op="+ivTijd(nu1))};
   // Vallen de koolhydraten weg, dan krijgt wat overblijft een eigen plaats, twee seconden verder.
   if(weg){if(!L.length&&!anders||!s.kcal)return r;b=(t===null?nu:Math.floor(t))+2}else if(verzet)leeg(T);else if(had.n)r.push(ivTijd(b)+";Voeding;kcal=0|ew=0|op="+ivTijd(nu1-1));
   if(s.kcal>=1)r.push(voedRegel(b,Math.round(s.kcal),Math.round(s.ew)));
   var a=L.filter(function(x){return x.ruw&&x.n===x.n0||eetGetal(x.n)>0}).map(function(x){return x.ruw&&x.n===x.n0?x.ruw:eetArchief([x])}).join("|");r.push(ivTijd(b)+";Producten;"+a+"|op="+ivTijd(nu1));return r}}}
function voedForm(x){var s=x[2].voed,f=mk("div","ed"),k=mk("div","edk"),an=mk("button","","Annuleer"),w=mk("button","vol","Wissen");f.appendChild(mk("h3","","Eten wissen?"));f.appendChild(mk("p","",x[1]+", zonder koolhydraten."));an.type=w.type="button";k.appendChild(an);k.appendChild(w);f.appendChild(k);
 an.addEventListener("click",function(){dagOpen=false;dagTonen(Date.now()/1000)});w.addEventListener("click",function(){dagOpen=false;voegToe([voedRegel(s[3],0,0)],kort(s[0])+" gewist: "+x[1]).then(function(r){bewaard(r,"Gewist: "+x[1]+".")})});return f}
function dagOpenen(na,f){Array.prototype.forEach.call(document.querySelectorAll("#daglijstvak .ed"),function(x){x.remove()});dagOpen=true;na.parentNode.insertBefore(f,na.nextSibling);f.style.scrollMarginBottom="110px";/* boven de balk onderaan */f.scrollIntoView({block:"nearest"})}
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
// Koolhydraten van vandaag tegenover je richtgetal. Dat komt uit je plan in de loopapp (loop/plan.js) en zegt niets over insuline.
function eetRicht(D,q,nu){try{var L=JSON.parse($("loopplan").dataset.d),dag=function(t){var d=new Date(t*1000);return d.getFullYear()+"-"+twee(d.getMonth()+1)+"-"+twee(d.getDate())},v=dag(nu);if(q[0]!==v)return null;
 L.lopen.concat(L.act).forEach(function(x){x.dag=dag(x.start)});Plan.zetGewicht(gewichten(),v);var K=Plan.keuzes(L.events),runs=Plan.voorlopig(K,L.lopen,L.rustig||385),x=Plan.dagdoel(Plan.maak(K,runs,L.act),K,runs,L.act,v),g=Math.round(opDag(D.eet,q).reduce(function(s,y){return s+y[1]},0)),r=mk("div","richt"),p=mk("p"),b=mk("i"),u=mk("u",Plan.eetkleur(g,x.kh,new Date(nu*1000).getHours()));
 p.appendChild(mk("span","","Eten vandaag"));p.appendChild(mk("b","",g+" van ± "+x.kh+" g"));u.style.width=Math.min(100,g/x.kh*100)+"%";b.appendChild(u);r.appendChild(p);r.appendChild(b);var vo=opDag(D.voed,q),kc=vo.reduce(function(s,y){return s+y[1]},0),ew=vo.reduce(function(s,y){return s+y[2][2]},0),zonder=opDag(D.eet,q).filter(function(y){return!D.voed.some(function(z){return z[3]===y[2][2]||Math.abs(z[0]-y[2][0])<2})}).length;
 r.appendChild(mk("small","",x.wat+(kc?", "+kc+" van ± "+x.kcal+" kcal · "+ew+" g eiwit":", in totaal ongeveer "+x.kcal+" kcal")));if(kc&&zonder)r.appendChild(mk("small","",zonder+" keer eten zonder calorieën"));return r}catch(e){return null}}
function dagTonen(nu){var v=$("dag"),vr=$("dagvraag"),li=$("daglijstvak");if(dagBezig||dagOpen)return;v.textContent=vr.textContent=li.textContent="";var D=dagData();v.hidden=li.hidden=!D;vr.hidden=true;if(!D)return;if(token&&D.gat)vr.appendChild(sensorVraag(D.gat));
 var hy=standdata("hypo");if(hy&&nu-hy.t<86400&&nu>=hy.t&&!inPeriode(sensorfouten(),hy.t))vr.appendChild(mk("p","recent","Hypo ("+hy.laag+") "+geleden(nu-hy.t).replace(/ u \d+$/," u")+" geleden. Je kan nu gevoeliger zijn, zeker rond sport. De ratio rekent dat niet mee."));
 vr.hidden=!vr.firstChild;var n=D.g.length-1;dagTerug=Math.min(n,Math.max(0,dagTerug));var i=n-dagTerug,q=D.g[i],k=mk("div","dagkop"),lk=function(s,x,uit){var b=mk("button","",x);b.type="button";b.disabled=uit;b.setAttribute("aria-label",s<0?"Volgende dag":"Vorige dag");b.addEventListener("click",function(){dagGa(s)});return b},m=mk("div");
 m.appendChild(mk("b","",dagNaam(q,dagTerug)));m.appendChild(mk("small","",dagSom(D,q)));k.appendChild(lk(1,"‹",i===0));k.appendChild(m);k.appendChild(lk(-1,"›",dagTerug===0));v.appendChild(k);
 var g=mk("div","dagveeg"),r=mk("div","dagrail");[i-1,i,i+1].forEach(function(j){var p=mk("div");p.innerHTML=dagTekening(D,D.g[j],j===n);r.appendChild(p)});g.appendChild(r);v.appendChild(g);
 var l=mk("p","dagleg");[["eet","eten (g)"],["snel","snel (E)"],["lang","langwerkend (E)"],["sp","sport"]].forEach(function(x){var s=mk("span","",x[1]);s.insertBefore(mk("i",x[0]),s.firstChild);l.appendChild(s)});v.appendChild(l);var ri=dagTerug===0&&eetRicht(D,q,nu);if(ri)v.appendChild(ri);var kk=mk("div","kaartkop");kk.appendChild(mk("h2","",dagTerug===0?"Vandaag":dagNaam(q,dagTerug)));li.appendChild(kk);var we=X&&dagTerug===0&&X.weer();if(we)li.appendChild(we);
 var R=dagRegels(D,q,nu),u=mk("div","daglijst");R.forEach(function(x){var kan=token&&x[2],p=mk(kan?"button":"div","dagrij");if(x[2]&&x[2].sport)p.dataset.sport=x[2].sport[0];p.appendChild(mk("span","",klokm(x[0])));p.appendChild(mk("b","",x[1]));if(kan){p.type="button";p.appendChild(mk("em","","›"));p.setAttribute("aria-label","Bekijk "+klokm(x[0])+", "+x[1]);p.addEventListener("click",function(){var open=p.nextSibling&&p.nextSibling.classList&&p.nextSibling.classList.contains("ed");if(open){dagOpen=false;dagTonen(Date.now()/1000)}else{var vb=function(){return x[2].voed&&!(prodExtra&&prodExcel)?voedForm(x):dagForm(q,dagNaam(q,dagTerug),x)},toonM=function(){var m=(x[2].voed||x[2].kh)&&maaltijdForm(x,function(){dagOpenen(p,vb())});dagOpenen(p,x[2].sport?sportForm(x):m||vb());return m};var mf=toonM();/* producten nog niet opgehaald: toon eerst wat er is */if((mf||!x[2].sport&&!x[2].lang)&&(!prodExtra||!prodExcel)){var eerst=p.nextSibling;prodLaden().then(function(){if(eerst.isConnected&&prodExtra&&prodExcel&&!eerst.contains(document.activeElement))toonM()})}}})}u.appendChild(p)});if(!R.length)u.appendChild(mk("p","","Niets ingegeven."));
 // de avondmelding begon op 24 december; daarvoor weet de app het niet
 if(q[0]>="2026-12-24"&&(dagTerug>0||new Date(nu*1000).getHours()>=23)&&!opDag(D.lang,q).length)u.appendChild(mk("p","dagmis","Langwerkende niet bevestigd."));
 if(token){var pl=mk("button","dagplus","+ Toevoegen op "+dagNaam(q,dagTerug).replace(/^./,function(c){return c.toLowerCase()}));pl.type="button";pl.addEventListener("click",function(){dagOpenen(pl,dagForm(q,dagNaam(q,dagTerug),null));pl.hidden=true});u.appendChild(pl)}li.appendChild(u)}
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
// Nog langer stilhouden op de balk van een training: dan kan je ze wissen.
function dagBalk(x,y){var D=dagData(),s=token&&D&&document.querySelector("#dag .dagrail>div:nth-child(2) svg");if(!s)return null;var b=s.getBoundingClientRect(),m=((x-b.left)/b.width*390-12)*1440/366,h=(y-b.top)/b.height*260;if(h<0||h>140)return null;
 return stukDag(D.sport,D.g[D.g.length-1-dagTerug]).map(function(a){return[Math.max(0,a[0]-m,m-Math.max(a[1],a[0]+24)),a[3]]}).filter(function(a){return a[0]<=12}).sort(function(a,b){return a[0]-b[0]}).map(function(a){return a[1]})[0]||null}
(function(){var v=$("dag");if(!v)return;var x0=null,y0=0,dx=0,wacht=null,wis=null,leest=false,richting=null,W=1;
 var begin=function(x,y,doel){if(!doel.closest||!doel.closest(".dagveeg")||dagBezig||dagOpen)return;x0=x;y0=y;dx=0;richting=null;W=v.clientWidth;clearTimeout(wacht);wacht=setTimeout(function(){if(x0!==null&&richting===null){leest=dagBezig=true;dagLees(x0);var s=dagBalk(x0,y0);if(s)wis=setTimeout(function(){if(!leest)return;leest=dagBezig=false;x0=null;dagTonen(Date.now()/1000);var p=document.querySelector('#daglijstvak .dagrij[data-sport="'+s[0]+'"]');if(p)p.click()},620)}},280)},
 beweeg=function(x,y,stop){if(x0===null)return;if(leest){stop();if(Math.abs(x-x0)>8||Math.abs(y-y0)>8)clearTimeout(wis);dagLees(x);return}dx=x-x0;var dy=y-y0;if(richting===null){if(Math.abs(dx)<8&&Math.abs(dy)<8)return;clearTimeout(wacht);richting=Math.abs(dx)>Math.abs(dy)?"x":"y";if(richting==="y"){x0=null;return}dagBezig=true}
  stop();var r=v.querySelector(".dagrail"),kan=dx>0?!v.querySelector(".dagkop button:first-child").disabled:dagTerug>0;if(r){r.style.transition="";r.style.transform="translateX(calc(-33.3333% + "+(kan?dx:dx/4)+"px))"}},
 einde1=function(){clearTimeout(wacht);clearTimeout(wis);if(leest){leest=dagBezig=false;x0=null;dagTonen(Date.now()/1000);return}if(x0===null)return;x0=null;if(richting==="x"){if(Math.abs(dx)>W*.18)dagGa(dx>0?1:-1);else dagVeer()}};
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
 if($("weeg"))$("weeg").remove();$("inhoud").innerHTML="";getoond="";vers=[];toestand();$("weg").hidden=true;$("invoer").hidden=true;$("invoer").open=false;groenWeg();$("nu").hidden=true;$("nu").textContent="";if($("actief")){$("actief").hidden=true;$("actief").textContent="";["dag","dagvraag","daglijstvak"].forEach(function(i){$(i).hidden=true;$(i).textContent=""});heldNu=null;held();dagOpen=false}if($("proef")){$("proef").hidden=true;$("proef").open=false;$("pglucose").value="";$("proefuit").textContent="";$("pfactor").value=$("pstreef").value=""}if($("prod")){$("prod").hidden=true;$("prod").open=false;$("prodlijst").textContent=$("maallijst").textContent="";prodExtra=prodExcel=null}if($("bladen")){blad("nu");["bladen","kop","hypoblad","hyponu","pauze","correctie","sensor","maal"].forEach(function(i){$(i).hidden=true;$(i).open=false});$("pauzelijst").textContent=$("sensorlijst").textContent="";$("hypovorm").reset();$("maalvorm").reset();$("maalrijen").textContent="";vormTonen()}$("slot").hidden=false}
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
function lijst(){actiefTonen();toestand();if($("prod"))$("prod").hidden=!token||!sleutel;if($("loopapp"))$("loopapp").hidden=!token||!sleutel||!$("loopcode");if($("bladen")){$("bladen").hidden=$("kop").hidden=!sleutel;if(X)X.meer();$("maal").hidden=$("correctie").hidden=$("pauze").hidden=$("sensor").hidden=$("hypoblad").hidden=!token||!sleutel;pauzeTonen();sensorTonen();gewTonen()}var u=$("lijst");u.textContent="";rij.slice().reverse().forEach(function(r){var li=document.createElement("li"),s=document.createElement("span"),k=document.createElement("small");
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
  rij=rij.filter(function(x){return x!==r});wegNaam[r.naam]=1;snelUit(r.regels).forEach(function(x){weg.push({s:x,op:Date.now()})});r.regels.split("\n").forEach(function(x){var d=x.split(";"),k={"Koolhydraten (g)":"eet","Trage insuline (E)":"lang"}[d[1]];if(d[1]==="Voeding")weg.push({k:"voed",s:[Math.floor(Date.parse(d[0])/1000),Math.floor(Date.parse(d[2].split("op=")[1])/1000)],op:Date.now()});if(d[1]==="Gewicht")weg.push({k:"kg",s:[d[0].slice(0,10),Number(d[2].replace(",","."))],op:Date.now()});if(k)weg.push({k:k,s:[Date.parse(d[0])/1000,Number(d[2].replace(",","."))],op:Date.now()})});await bewaar("weg",weg);await bewaar("rij",rij);lijst();groen("Ongedaan gemaakt."+(r.klaar?" Je ratio's volgen later.":""))}catch(e){zeg("Ongedaan maken lukte niet. Probeer het opnieuw met verbinding.")}}
$("tokenvorm").addEventListener("submit",async function(e){e.preventDefault();var t=$("token").value.trim();
 if(!/^github_pat_\w{20,}$/.test(t)){zeg("Dat is geen token van deze soort.");return}
 try{var a=await fetch(MAP,{headers:kop(t),cache:"no-store"});if(!a.ok){zeg("GitHub aanvaardt dit token niet voor mijn-rekenwerk.");return}}catch(x){zeg("Geen verbinding.");return}
 token=t;$("token").value="";await bewaar("token",t);sleutelTot=null;await bewaar("sleuteldatum",null);zeg("");await invoerTonen();vernieuw()});
// ---- Eten met producten: de koolhydraten worden opgeteld, de namen gaan mee als archief ----
var eetOp=0,eetL=[],eetZelf=false,eetVaak={},eetSport={s:"",w:0,d:0};
function eetProducten(){if(!prodExtra||!prodExcel)return[];return prodExtra.filter(function(p){return p.delen}).map(function(m){var t=maalSom(m.delen);return{naam:m.naam,soort:"stuk",kh:t.g,kcal:t.kcal,ew:t.ew,maal:true,mis:t.mis.length}}).filter(function(m){return!m.mis}).concat(producten().map(function(p){return{naam:p.naam,ook:p.ook||"",soort:soort(p.per),kh:Number(String(p.kh).replace(",",".")),kcal:p.kcal,ew:p.ew}}).filter(function(p){return isFinite(p.kh)}))}
function eetGetal(v){v=String(v).trim().replace(",",".");return v===""?0:/^\d{1,4}(\.\d{1,2})?$/.test(v)?Number(v):NaN}
function eetGram(x){var n=eetGetal(x.n);return x.p?n*x.p.kh/(x.p.soort==="stuk"?1:100):n}
// begin zin
var ZINGETAL={een:1,"één":1,"een halve":.5,"een half":.5,halve:.5,half:.5,anderhalve:1.5,anderhalf:1.5,twee:2,drie:3,vier:4,vijf:5,zes:6,zeven:7,acht:8,negen:9,tien:10};
// Een gesproken zin: "200 gram zoete aardappel, 150 gram kip en een ei". Geeft per product {p, n}, met wat niet herkend is in mis. Splitst zoals de eetopdracht.
function zinUit(t,al){var g="één|een halve|een half|anderhalve|anderhalf|halve|half|een|twee|drie|vier|vijf|zes|zeven|acht|negen|tien",uit={l:[],mis:[],delen:0,maat:false};
 t=" "+String(t).toLowerCase().replace(/[.!?]+(?=\s|$)/g,", ").replace(/\s+/g," ").trim();
 t=t.replace(/ (?:en|plus|met|én) (?:ook |dan )?/g,", ").replace(new RegExp("([a-zé]{3}) (?=\\d|(?:"+g+") [a-z])","g"),function(m,a,i,s){var w=s.slice(0,i+3).split(/[ ,]+/).pop();return new RegExp("^(?:"+g+"|gram|stuks?|milliliter)$").test(w)?m:a+", "});
 t.split(/,(?!\d)|;/).forEach(function(d){d=d.trim();if(!d)return;uit.delen++;var m=new RegExp("^(?:(\\d+(?:[.,]\\d{1,2})?)|("+g+")(?=\\s))?\\s*(?:(milliliter|gram|stuks|stuk|ml|gr|g)(?=\\s|$))?\\s*(?:van |de |het )?(.*)$").exec(d),n=m[1]?Number(m[1].replace(",",".")):m[2]?ZINGETAL[m[2]]:null,maat=m[3]?/^(ml|milli)/.test(m[3])?"ml":/^st/.test(m[3])?"stuk":"g":"",naam=m[4].trim(),p=naam&&zinProduct(naam,al);if(n!==null)uit.maat=true;
  if(!p||maat&&maat!==p.soort){uit.mis.push(d);return}
  // zonder "gram" is een klein getal bij iets dat je weegt niet te vertrouwen
  if(p.soort==="stuk")n=n===null?1:n;else if(!maat&&n!==null&&n<20)n=null;
  uit.l.push({p:p,n:n===null?"":komma(n)})});return uit}
function zinProduct(naam,al){var kort=naam.replace(/^(gekookte|gebakken|gegrilde|schel|schellen|schelletje|schelletjes|sneetje|sneetjes|driehoekje|driehoekjes|handje|handjes|handvol) /,""),v=null;
 [naam,kort].some(function(w){var z=naamsleutel(w),namen=function(p){return[p.naam].concat((p.ook||"").split(",")).filter(function(x){return x.trim()})},r;if(!z)return false;
  r=al.filter(function(p){return namen(p).some(function(x){return naamsleutel(x)===z})});if(!r.length)r=al.filter(function(p){return namen(p).some(function(x){return zelfde(x,w)})});
  if(r.length===1)v=r[0];return!!v});return v}
// einde zin
// Calorieën en eiwit van een rij, of null als het product ze niet kent.
function eetKc(x){if(!x.p){var gr=eetGetal(x.n);return gr>0?gemiddeld(x.naam,"stuk",gr):null}var n=eetGetal(x.n),f=x.p&&(x.p.soort==="stuk"?1:100);return!x.p||!(x.p.kcal>=0)||x.p.kcal===null||isNaN(n)?null:{kcal:n*x.p.kcal/f,ew:n*(x.p.ew||0)/f}}
function eetSomKc(){var s={kcal:0,ew:0,n:0};eetL.forEach(function(x){var k=eetKc(x);if(k){s.kcal+=k.kcal;s.ew+=k.ew;s.n++}});s.kcal=Math.round(s.kcal);s.ew=Math.round(s.ew);return s}
// Na het sporten iets ingeven dat je de hele training door nam. sessie: [van, tot, sport]
var eetOver=null,eetOverNee=false;
function eetSessie(){var D=dagData(),nu=Date.now()/1000;return D&&D.sport.filter(function(s){return s[1]<=nu&&s[1]>nu-43200&&s[1]-s[0]>=600}).sort(function(a,b){return b[1]-a[1]})[0]||null}
function eetOverZet(s){eetOver=s;if(s){var t=Math.round((s[0]+s[1])/120)*60,D=dagData();while(t<s[1]-60&&D&&D.eet.some(function(x){return Math.abs(x[0]-t)<60}))t+=60;$("wanneer").value=lokaal(new Date(t*1000))}else $("wanneer").value=lokaal(new Date());eetOverTonen();eetSug()}
function eetOverTonen(){var b=$("eetover"),s=eetOver||eetSessie();b.hidden=!s;if(!s)return;b.textContent=(eetOver?"✓ ":"")+"Verspreid over je "+({Lopen:"loop",Fietsen:"rit"}[s[2]]||s[2].toLowerCase())+", "+uur(s[0])+" tot "+uur(s[1]);b.classList.toggle("aan",!!eetOver);b.setAttribute("aria-pressed",!!eetOver)}
function eetHoofd(s){return s.charAt(0).toUpperCase()+s.slice(1)}
function eetKeuzes(K){K=K||{u:$("eetkz"),z:$("eetzoek"),L:eetL,bij:eetBij,zin:eetZin};var u=K.u,z=K.z.value.trim().toLowerCase().replace(/\s+/g," "),al=eetProducten(),v=function(p){return eetVaak[naamsleutel(p.naam)]||0};u.textContent="";
 function knop(t,f){var b=mk("button","",t);b.type="button";b.addEventListener("click",f);u.appendChild(b)}
 var zin=z?zinUit(K.z.value,al):null;if(zin&&(zin.maat||zin.delen>1)){
  if(zin.l.length){knop("Zet in je lijst: "+zin.l.map(function(x){return(x.n?x.n+(x.p.soort==="stuk"?" × ":" "+(x.p.soort==="g"?"gram":"ml")+" "):"")+x.p.naam.toLowerCase()}).join(", "),function(){K.zin(zin)});u.lastChild.className="zin"}
  if(zin.mis.length)u.appendChild(mk("p","zinmis","Niet herkend: "+zin.mis.join(", ")));if(zin.l.length)return}
 var l=al.filter(function(p){return!K.L.some(function(x){return x.naam===p.naam})&&(!z||naamsleutel(p.naam).indexOf(naamsleutel(z))>=0||zelfde(p.naam,z)||(p.ook||"").split(",").some(function(o){return naamsleutel(o).indexOf(naamsleutel(z))===0}))});if(!z)l=l.filter(function(p){return v(p)||p.maal||p.soort==="stuk"});
 l.sort(function(a,b){return v(b)-v(a)||(b.maal?1:0)-(a.maal?1:0)||(z?naamsleutel(b.naam).indexOf(naamsleutel(z))===0?1:0:0)-(z?naamsleutel(a.naam).indexOf(naamsleutel(z))===0?1:0:0)}).slice(0,6).forEach(function(p){knop(eetHoofd(p.naam),function(){K.bij({naam:p.naam,p:p,n:p.soort==="stuk"?"1":""})})});
 if(z&&!al.some(function(p){return naamsleutel(p.naam)===naamsleutel(z)}))knop("+ "+eetHoofd(z)+", gram zelf invullen",function(){K.bij({naam:z.replace(/[;|=]/g," ").trim().slice(0,40),p:null,n:""})})}
function eetBij(x){eetL.push(x);$("eetzoek").value="";eetZelf=false;eetRijen();var i=$("eetrijen").lastChild.querySelector("input");if(!i.value)i.focus()}
// Alles tegelijk in de lijst; wat niet herkend is, blijft in de zoekbalk staan.
function eetZin(zin){zin.l.forEach(function(x){eetL.push({naam:x.p.naam,p:x.p,n:x.n})});eetZelf=false;$("eetzoek").value=zin.mis.join(", ");eetRijen();var leeg=Array.prototype.filter.call($("eetrijen").querySelectorAll("input"),function(i){return!i.value})[0];if(leeg)leeg.focus();else if(!zin.mis.length)$("eetzoek").blur()}
// Een product met zijn hoeveelheid; bij() na het typen, weg() bij het kruisje.
function eetRij(x,bij,weg){var r=mk("div","eetrij"+(x.p?"":" zelf")),i=mk("input"),g=mk("b","",""),kc=mk("small"),nm=mk("span","",eetHoofd(x.naam)),w=mk("button","","×"),maat=!x.p?"g koolhydraten":x.p.soort==="g"?"gram":x.p.soort;i.inputMode="decimal";i.autocomplete="off";i.placeholder="0";i.value=x.n;i.setAttribute("aria-label",eetHoofd(x.naam)+", "+maat);w.type="button";w.setAttribute("aria-label",eetHoofd(x.naam)+" weg");
  function toon(){var n=x.ruw&&x.n===x.n0?x.g:eetGram(x),c=eetKc(x);kc.textContent=c?Math.round(c.kcal)+" kcal":"";g.textContent=isNaN(n)?"?":komma(Math.round(n*10)/10)+" g"}if(!x.p){var tz=toon;toon=function(){tz();if(kc.textContent)kc.textContent="± "+kc.textContent}}i.addEventListener("input",function(){x.n=i.value;toon();bij()});w.addEventListener("click",weg);
  nm.appendChild(kc);r.appendChild(nm);r.appendChild(i);r.appendChild(mk("i","",maat));toon();if(x.p)r.appendChild(g);r.appendChild(w);return r}
function eetRijen(){var u=$("eetrijen");u.textContent="";eetL.forEach(function(x){u.appendChild(eetRij(x,function(){eetZelf=false;eetTel()},function(){eetL.splice(eetL.indexOf(x),1);eetZelf=false;eetRijen()}))});eetTel();eetKeuzes();if(!eetOver&&!eetOverNee&&eetL.length&&eetL.every(function(x){return/sportdrank|isoto|bidon/i.test(x.naam)})){var se=eetSessie();if(se&&Date.now()/1000-se[1]<10800)eetOverZet(se)}eetOverTonen()}
function eetTel(){var s=eetL.reduce(function(a,x){return a+eetGram(x)},0);if(eetL.length&&!eetZelf)$("kh").value=s>0?String(Math.round(s)):"";else if(!eetL.length&&!eetZelf)$("kh").value="";
 var kc=eetSomKc();$("eetkc").hidden=!kc.kcal;$("eetkc").textContent=kc.kcal?kc.kcal+" kcal · "+kc.ew+" g eiwit":"";
 $("eethulp").textContent=!eetL.length?"Weet je de gram al? Vul die dan gewoon in.":isNaN(s)?"Gebruik alleen cijfers bij je producten.":eetZelf?"Zelf aangepast. Volgens je producten is het "+Math.round(s)+" g.":"Opgeteld uit wat je koos. Je mag het aanpassen.";eetSug()}
// begin suggestie
// Hele eenheden, 0,5 naar boven: dezelfde som als in opdracht.py. ratio is de tekst van de groene tegel, bv. "15,5".
function eetSom(gram,ratio){var r=Math.round(Number(ratio.replace(",","."))*10);return r>0?Math.floor((gram*20+r)/(r*2)):null}
// Zelfde regels als eten.py: enkel een groene of zelf goedgekeurde ratio van deze situatie, niets tijdens het sporten en niets bij een lage waarde.
// x: gram, sleutel van de situatie, G, laag, oud (cijfers ouder dan 90 minuten), nu (het tijdstip is nu)
function eetAdvies(x){var g=x.G&&x.G.g[x.sleutel.join("|")],r=g&&g.aanbevolen;if(!(x.gram>0)||!x.nu)return null;if(x.laag)return{t:"Behandel eerst je lage waarde."};if(x.oud||!x.G)return{t:"De cijfers zijn te oud voor een suggestie."};if(x.sleutel[2]==="tijdens")return{t:"Tijdens het sporten geeft de app geen suggestie."};if(!x.sleutel[4])return{t:"Je actieve insuline is niet bekend, dus geen suggestie."};if(!r||!/^\d{1,3},\d$/.test(r)||r==="0,0")return{t:"Nog geen groene ratio"};
 var e=eetSom(x.gram,r);return e>=20?{t:"Ongewoon veel. Controleer je hoeveelheden."}:{e:e,r:r}}
// einde suggestie
// Blijft bovenaan in beeld zolang het formulier open is. Kies je een vroeger tijdstip, dan staat er wat toen nog werkte.
function eetActief(){var v=$("eetactief");if(!v||!$("invoer").open)return;var nu=Date.now()/1000,t=new Date($("wanneer").value)/1000,toen=nu-t>900,a=actiefNu(),o="",w="—";v.textContent="";
 if(toen){var i=spuitdata();if(!versGereed()||!i||i.nakijken||nu-t>86400||pauzes().some(function(x){return x[0]<=t&&t<x[1]+22200}))o="om "+kort(t).slice(6)+" niet bekend";else{w=een(actieveInsuline(spuitenNu(),t))+" E";o=zonderHorloge("om "+kort(t).slice(6))}}
 else if(a.e===null)o=a.reden;else{w=een(a.e)+" E";var e=spuitenNu().filter(function(x){return x[0]<=nu&&nu-x[0]<22200}).reduce(function(m,x){return Math.max(m,x[0]+22200)},0);if(a.e>0.05&&e)o="werkt nog tot "+uur(e);o=zonderHorloge(o)}
 var n=mk("span","","Actieve insuline");if(o)n.appendChild(mk("small","",o));v.appendChild(n);v.appendChild(mk("b","",w))}
// Van 5 tot 8 uur na sport geldt de gewone ratio, met een melding erbij: insuline kan dan nog sterker werken.
function sportEerder(G,nu){var s=G.ses.filter(function(x){return x.min>=10&&nu-x.eind>18000&&nu-x.eind<=28800}).pop();return s?"Je sportte "+(new Date(s.eind*1000).getDate()===new Date(nu*1000).getDate()?"vandaag":"gisteren")+": "+s.sport.toLowerCase()+" tot "+uur(s.eind)+". Insuline kan nog sterker werken.":""}
// Geeft de situatie van dit moment, voor "Momenten zoals nu" eronder; niets bij een speciale maaltijd of een ander tijdstip.
function eetSug(){eetActief();var s=eetSug1();if(X)X.eten(Math.abs(new Date($("wanneer").value)-Date.now())<=9e5?s:null)}
function eetSug1(){var v=$("eetsug");if($("spwat").value.trim()){v.hidden=false;v.className="geen";v.textContent="";v.appendChild(mk("p","","Geen suggestie: je ratio's gelden voor gewone maaltijden."));return}var gram=getal("kh"),nu=Date.now()/1000,G=null,d=new Date($("wanneer").value)/1000,sf=sensorfouten(),l=standdata24("g").filter(function(p){return!inPeriode(sf,p[0])}).pop();try{G=gidsNu()}catch(e){}
 var a=G&&vanzelf(G,nu),rust=!!a&&a.w==="rust",s=a?[a.w,a.sport,a.ld,a.dur]:["","","",""],naam=a?a.kop.replace("Gewoon · ","gewoon, ").replace(/^./,function(c){return c.toLowerCase()}):"";
 if(rust&&eetSport.s){var du=G.duur[eetSport.s]||[];s=["voor",eetSport.s,VOOR[eetSport.w+1],du.length?du[Math.min(eetSport.d,du.length-1)][1]:""];naam=VOOR[eetSport.w+1]+" voor "+eetSport.s.toLowerCase()+(s[3]?", "+s[3]:"");naam=naam.replace(" vooraf voor "," voor ")}
 var ac=actiefNu(),ag=ac.e===null?"":actiefGroep(ac.e);s=s.concat(ag);naam+=ag?", "+ag+" actief":"";var x=eetAdvies({gram:gram,sleutel:s,G:G,laag:!!l&&l[1]<70&&nu-l[0]<=1200,oud:nu-stand>5400||bewaardOud(),nu:Math.abs(d-nu)<=900});var sit={w:s[0],sport:s[1]};v.hidden=!x;v.textContent="";if(!x)return sit;v.className=x.e===undefined?"geen":"";
 if(x.e===undefined)v.appendChild(mk("p","",x.t==="Nog geen groene ratio"?x.t+" voor "+naam+". Kies zelf.":x.t));
 else{v.appendChild(mk("b","","Suggestie: "+x.e+" E"));v.appendChild(mk("p","",komma(gram)+" g bij "+x.r+" g per E"+(G.g[s.join("|")].zelf?" (zelf goedgekeurd)":"")+", "+naam));v.appendChild(mk("p","",ac.e>=0.05?"Je actieve insuline is niet afgetrokken.":"Geen correctie voor je glucose van nu."))}
 var se=rust&&!eetSport.s&&a.sport!==LATER&&(!x.t||/^Nog geen/.test(x.t))?sportEerder(G,nu):"";if(se)v.appendChild(mk("p","vet",se));
 if(rust&&!x.t||rust&&/^Nog geen/.test(x.t)){var kies=function(n,opt,w,f){var la=mk("label","",n),se=mk("select");opt.forEach(function(o,i){se.appendChild(new Option(o,i))});se.selectedIndex=w;se.addEventListener("change",function(e){e.stopPropagation();f(se.selectedIndex);eetSug()});la.appendChild(se);v.appendChild(la)},sp=["","Gym","Lopen","Fietsen","Padel"];
  kies("Ga je hierna sporten?",["Nee"].concat(sp.slice(1)),sp.indexOf(eetSport.s),function(i){eetSport={s:sp[i],w:0,d:0}});if(eetSport.s){kies("Wanneer?",["Binnen 1 uur","Over 1 tot 2 uur","Over 2 tot 3 uur"],eetSport.w,function(i){eetSport.w=i});var dn=(G.duur[eetSport.s]||[]).map(function(q){return eetHoofd(q[1])});if(dn.length>1)kies("Hoelang?",dn,eetSport.d,function(i){eetSport.d=i})}}
 return sit}
// ---- Speciale maaltijd: een naam volstaat. De vorige keer staat erbij als geheugensteun, niet als voorstel. ----
function spTonen(){var u=$("spkz"),w=$("spwat").value.trim().toLowerCase(),al=specialen(),n=[];al.map(function(x){return x[1].toLowerCase()}).concat(["frieten","kroketten","pizza"]).forEach(function(x){if(n.indexOf(x)<0&&n.length<6)n.push(x)});u.textContent="";
 n.forEach(function(x){var b=mk("button",x===w?"aan":"",eetHoofd(x));b.type="button";b.setAttribute("aria-pressed",x===w);b.addEventListener("click",function(){$("spwat").value=x===w?"":x;spTonen();eetSug()});u.appendChild(b)});
 var v=al.filter(function(x){return x[1].toLowerCase()===w&&x[3]})[0];$("spvorig").hidden=!v;$("spvorig").textContent=v?"Vorige keer, "+v[3]:""}
$("spwat").addEventListener("input",function(){spTonen();eetSug()});$("spvak").addEventListener("toggle",function(e){if(e.target===this&&this.open)spTonen()});
function eetArchief(l){return(l||eetL).filter(function(x){return eetGram(x)>=0&&eetGetal(x.n)>0}).map(function(x){return(x.p?komma(eetGetal(x.n))+(x.p.soort==="g"?" gram ":x.p.soort==="ml"?" ml ":" "):"")+x.naam.replace(/[;|=]/g," ").trim()+"="+komma(Math.round(eetGram(x)*10)/10)}).join("|")}
$("eetzoek").addEventListener("input",function(){eetKeuzes()});$("eetzoek").addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();var b=$("eetkz").querySelector("button");if($("eetzoek").value.trim()&&b)b.click()}});
$("kh").addEventListener("input",function(){eetZelf=true;eetTel()});$("wanneer").addEventListener("input",function(){if(eetOver){eetOver=null;eetOverTonen()}eetSug()});$("eetover").addEventListener("click",function(){eetOverNee=!!eetOver;eetOverZet(eetOver?null:eetSessie())});
$("eten").addEventListener("input",function(){zeker="";formVraag("")});
function eetLeeg(){["kh","snel","traag","spwat"].forEach(function(x){$(x).value=""});Array.prototype.forEach.call(document.querySelectorAll("#eten details"),function(d){d.open=false});$("wanneer").value=lokaal(new Date());eetL=[];eetZelf=false;eetSport={s:"",w:0,d:0};eetOver=null;eetOverNee=false;eetRijen();zeker="";formVraag("")}
$("eten").addEventListener("submit",async function(e){e.preventDefault();
 var k=getal("kh"),s=getal("snel"),l=getal("traag"),d=new Date($("wanneer").value),v="";
 function stop(t,ja){formVraag(t,ja)}
 if([k,s,l].some(isNaN)){stop("Gebruik alleen cijfers, bv. 45 of 12,5.");return}if(s%1||l%1){stop("Geef hele eenheden in, bv. 2.");return}
 if(isNaN(d)){stop("Kies een tijdstip.");return}
 var over=$("eetzoek").value.trim();if(over){stop("\u201c"+over.slice(0,80)+"\u201d staat nog in de zoekbalk en telt niet mee. Zet het in je lijst of wis het.");return}
 if(eetOver&&(s||l)){stop("Geef insuline apart in, met het uur waarop je spoot.");return}if(eetOver&&!k){stop("Vul de koolhydraten in.");return}
 var kc=eetSomKc();if(!k&&!s&&!l&&!kc.kcal){stop("Vul minstens één waarde in.");return}
 if(eetL.some(function(x){return!(eetGetal(x.n)>0)})){stop("Vul bij elk product in hoeveel, of haal het weg met ×.");return}
 var wat=[k?komma(k)+" g koolhydraten":"",s?komma(s)+" E snel":"",l?komma(l)+" E traag, voortaan elke avond":"",!k&&kc.kcal?kc.kcal+" kcal":""].filter(Boolean).join(" · ");
 if(d>Date.now()+6e5)v="Dit tijdstip ligt in de toekomst.";
 else if(d<Date.now()-864e5)v="Dit is meer dan een dag geleden.";
 if(k&&s&&k/s<3)v+=" Weinig koolhydraten voor zoveel insuline: zijn de cijfers omgewisseld?";
 if(s>=20||k>=250)v+=" Dat is ongewoon veel.";
 if(l)v+=" Je vaste avonddosis verandert hiermee.";
 var nu=[k,s,l,+d].join();
 if(v&&zeker!==nu){zeker=nu;stop(v.trim()+" Je bewaart: "+wat+".",true);return}
 var i=metZone(d),r=[],spw=$("spwat").value.trim();if(k||s&&!spw)r.push(i+";Koolhydraten (g);"+komma(k));if(k||s)r.push(i+";Snelle insuline (E);"+komma(s));if(spw&&(k||s))r.push(spRegel(Math.floor(d/1000),spw));if(l)r.push(i+";Trage insuline (E);"+komma(l));
 if(eetOver)r.push(i+";Verspreid;van="+ivTijd(eetOver[0])+"|tot="+ivTijd(eetOver[1])+"|op="+ivTijd(Date.now()/1000));
 if(kc.kcal)r.push(voedRegel(Math.floor(d/1000),kc.kcal,kc.ew));
 var ar=eetArchief();if(ar&&(k||kc.kcal))r.push(i+";Producten;"+ar);eetL.forEach(function(x){if(x.p){var q=naamsleutel(x.naam);eetVaak[q]=(eetVaak[q]||0)+1}});bewaar("eetvaak",eetVaak);
 var kortom=[k?komma(k)+" g":"",s?komma(s)+" E":"",l?komma(l)+" E langwerkend, voortaan elke avond":"",!k&&kc.kcal?kc.kcal+" kcal":""].filter(Boolean).join(" en ")+(spw?" bij "+spw:"");
 var nieuw=await voegToe(r,kort(d/1000)+" · "+wat);dicht("invoer","Bewaard: "+kortom,nieuw)});
$("invoer").addEventListener("toggle",function(e){if(e.target!==this||!this.open)return;if(!$("kh").value&&!$("snel").value&&!eetL.length){$("wanneer").value=lokaal(eetOp?new Date(eetOp*1000):new Date());eetOp=0;eetSport={s:"",w:0,d:0}}eetRijen2();if(!prodExtra||!prodExcel)prodLaden().then(function(){eetKeuzes()})});
// Openen bouwt de lijst opnieuw op zonder een zelf ingevulde gram te wissen.
function eetRijen2(){if(eetL.length){eetSug();eetKeuzes()}else{eetZelf=$("kh").value!=="";eetRijen()}}
// ---- Code voor de loopapp: de sleutel van die app en het token van dit toestel, samen op het klembord ----
if($("loopkopie"))$("loopkopie").addEventListener("click",async function(){try{await navigator.clipboard.writeText($("loopcode").dataset.k+"."+token);groen("Gekopieerd. Open nu de loopapp en plak de code.")}catch(e){zeg("Kopiëren lukte niet. Probeer het opnieuw.")}});
// begin gemiddelden
// Gemiddelde voeding per 100 g: namen|koolhydraten|calorieën|eiwit|gewicht van een stuk. Enkel voor calorieën en eiwit; de koolhydraten komen altijd van jou.
var GEMIDDELD=null,GEMTEKST="mandarijn,clementijn|9|47|.8|65;appel|12|54|.3|135;banaan|21|92|1.1|120;peer|12|55|.4|140;sinaasappel|9|47|.9|140;kiwi|11|60|1.1|75;druif,druiven|16|69|.7|;aardbei,aardbeien|6|33|.7|15;framboos,frambozen|5|45|1.2|;blauwe bes,blauwe bessen,bosbes,bosbessen|11|52|.7|;ananas|12|52|.5|;mango|14|62|.8|200;meloen|8|35|.8|;watermeloen|7|32|.6|;perzik|9|41|.9|130;nectarine|9|44|1.1|130;pruim|10|46|.7|40;abrikoos|9|46|1.4|40;kers,kersen|13|60|1|;dadel,dadels|65|290|2.3|10;vijg,vijgen|16|74|.8|50;rozijn,rozijnen|69|305|3|;pompelmoes|7|38|.7|230;appelmoes|16|70|.3|;boterham,brood,bruin brood,sneetje brood|43|245|9|35;wit brood|48|255|8.5|35;volkoren brood|40|240|10|35;pistolet|54|275|9|50;sandwich|50|300|9|50;stokbrood,baguette|54|270|9|;ciabatta|50|265|9|;pita,pitabrood|52|265|9|60;toast,beschuit|73|395|12|10;croissant|45|410|8|45;chocoladekoek,koffiekoek,chocoladebroodje|47|415|7|70;cracker,crackers,cracotte|72|400|10|8;knackebrod|64|360|10|10;wrap,tortilla|49|300|8|60;bagel|50|265|10|85;naan|49|300|9|90;suikerbrood|52|300|8|40;rozijnenbrood|51|275|8|40;peperkoek|72|315|3|25;pannenkoek|27|205|6|70;wafel|50|440|6|60;frieten,friet|38|290|3.8|;aardappel|15|75|1.9|;puree,aardappelpuree|13|100|2|;kroket,aardappelkroket|24|195|3|25;gnocchi|32|155|4|;rijst,witte rijst,basmati|28|130|2.6|;zilvervliesrijst|25|125|2.9|;pasta,spaghetti,macaroni,penne,tagliatelle,noedels,fusilli|27|150|5.3|;tortellini,ravioli|30|190|8|;couscous|23|120|4|;quinoa|19|120|4.4|;bulgur|16|90|3|;chips|52|535|6|;popcorn|60|480|9|;pizza|30|245|11|350;lasagne|12|140|7.5|400;risotto|20|130|3.5|;sushi|28|145|5|25;havermout,havervlokken|59|370|13|;muesli|62|380|10|;granola|60|450|9|;cornflakes|84|375|7.5|;speculoos,speculaas|72|480|5|8;koek,koekje,koekjes|66|480|6|12;mueslireep,granenreep|65|420|6|25;eiwitreep,proteinereep|35|360|33|50;taart|38|300|4|110;cake|48|400|5.5|40;brownie|50|430|5.5|50;muffin|50|390|5.5|80;donut|47|400|6|55;ijs,roomijs|24|205|3.6|60;chocolade,melkchocolade|56|540|7|;pure chocolade|40|560|8|;praline|50|530|6|12;snoep,snoepje,gommetjes|78|340|4|5;confituur,jam|60|250|.5|15;honing|81|325|.4|10;choco,chocopasta,nutella|57|540|6|15;suiker|100|400|0|4;hagelslag|68|450|6|15;melk,halfvolle melk|4.8|47|3.4|;volle melk|4.7|64|3.3|;magere melk|4.9|35|3.5|;chocomelk,chocolademelk|10|70|3.4|;havermelk,haverdrank|6.6|45|.8|;sojamelk,sojadrank|2.5|40|3.2|;amandelmelk|2|22|.5|;yoghurt|5|60|4|125;fruityoghurt,vruchtenyoghurt|13|90|3.5|125;griekse yoghurt|4|120|5|;platte kaas,kwark,plattekaas|4|60|9|;pudding,vla|15|100|3|;chocomousse|22|190|4.5|70;rijstpap|19|115|3.3|;cola,frisdrank,limonade,fanta,ice tea|10|42|0|;fruitsap,appelsap,sinaasappelsap,appelsiensap|10|44|.5|;sportdrank|6|26|0|;smoothie|12|55|.6|;bier,pintje|3.5|43|.4|;wijn|1|80|.1|;gel,energiegel|65|260|0|40;kaas,jonge kaas,gouda|0|360|24|25;mozzarella|1.5|250|18|;feta|1|265|15|;brie,camembert|.5|330|19|;smeerkaas,philadelphia|4|230|6|15;hesp,ham|1|110|20|25;salami|1|400|21|10;kipfilet,kippenwit|1|110|22|15;kalkoen,kalkoenfilet|0|150|30|;spek,bacon|.5|400|18|15;worst,braadworst|2|290|16|100;frikandel|7|260|13|85;kipnugget,kipnuggets,nuggets|17|250|15|20;tonijn|0|115|25|;garnaal,garnalen|0|90|19|;tofu|1.5|125|13|;falafel|24|270|11|20;steak,rundvlees|0|185|29|;varkensvlees,kotelet|0|215|28|;kip|0|165|31|;vis|0|120|22|;ei|.6|145|12.7|52;pindakaas|13|620|25|15;noten,notenmix,cashewnoten,amandelen|12|620|20|;pinda,pindanoten|12|600|25|;avocado|2|165|2|140;hummus|11|290|7|;olijven,olijf|1|150|1|4;olie,olijfolie|0|890|0|10;boter,margarine|.5|720|.5|10;mayonaise|2|700|1|15;ketchup|24|105|1.2|15;erwten,erwt|10|80|5.5|;mais|18|95|3|;linzen|16|115|9|;kikkererwten|17|130|7.5|;witte bonen,bonen,bruine bonen,kidneybonen|15|105|7.5|;wortel,wortelen|7|35|.7|60;tomaat,tomaten|3|20|.9|90;paprika|5|28|1|150;soep|6|45|1.7|;broccoli|3|33|2.8|;ui,uien|7|38|1.2|80;quiche|18|270|9|150;lasagna|12|140|7.5|400;curryrijst,nasi|22|150|5|;bami|18|140|6|";
// {kcal, ew} per 100 g, 100 ml of stuk, geschat uit de naam en de koolhydraten die jij gaf; null als de naam onbekend is.
function gemiddeld(naam,srt,kh){if(!GEMIDDELD)GEMIDDELD=GEMTEKST.split(";").map(function(r){var d=r.split("|");return{n:d[0].split(","),kh:+d[1],kcal:+d[2],ew:+d[3],stuk:+d[4]||0}});
 var heel=naam,w=String(naam).toLowerCase().split(/[^a-zà-ÿ]+/).filter(Boolean),b=null,lengte=0;GEMIDDELD.forEach(function(r){r.n.forEach(function(x){var k=x.split(" ").length;if(zelfde(x,heel)){if(lengte<99){b=r;lengte=99}return}if(k<lengte)return;for(var i=0;i+k<=w.length;i++)if(zelfde(w.slice(i,i+k).join(" "),x)&&k>=lengte){b=r;lengte=k}})});
 if(!b||!(kh>=0))return null;var f;if(srt!=="stuk"){f=b.kh>=5&&kh/b.kh>.6&&kh/b.kh<1.6?kh/b.kh:1}else if(b.kh>=5&&kh>0)f=kh/b.kh;else if(b.kh<5&&b.stuk)f=b.stuk/100;else return null;
 var u={kcal:Math.round(b.kcal*f),ew:Math.round(b.ew*f*10)/10};return u.kcal>2000?null:u}
// einde gemiddelden
// Een product zonder calorieën krijgt het gemiddelde.
function metGemiddeld(p){if(p.kcal!==undefined||p.delen)return p;var g=gemiddeld(p.naam,soort(p.per),Number(String(p.kh).replace(",",".")));return g?Object.assign({},p,{kcal:g.kcal,ew:g.ew}):p}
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
function producten(){var e=prodExtra.filter(function(p){return!p.delen});e=e.map(function(p){if(p.kcal!==undefined)return p;var o=prodExcel.filter(function(x){return zelfde(x.naam,p.naam)&&soort(x.per)===soort(p.per)})[0];return o&&o.kcal!==undefined?Object.assign({},p,{kcal:o.kcal,ew:o.ew,ook:o.ook}):metGemiddeld(p)});return e.concat(prodExcel.filter(function(x){return!e.some(function(p){return zelfde(x.naam,p.naam)})})).sort(function(a,b){return a.naam.localeCompare(b.naam,"nl")})}
function prodLijst(){var u=$("prodlijst");u.textContent="";
 var los=prodExtra.filter(function(p){return!p.delen}),l=los.map(function(p){return{p:p,eigen:true,ook:prodExcel.some(function(x){return zelfde(x.naam,p.naam)})}}).concat(prodExcel.filter(function(x){return!los.some(function(p){return zelfde(x.naam,p.naam)})}).map(function(p){return{p:p}}));
 l.sort(function(a,b){return a.p.naam.localeCompare(b.p.naam,"nl")}).forEach(function(r){var li=document.createElement("li"),s=document.createElement("span"),n=mk("span","knoppen","");s.appendChild(mk("b","",r.p.naam));s.appendChild(document.createElement("br"));
  s.appendChild(mk("small","",netjes(r.p.kh)+" g per "+perTekst(r.p)+(r.p.kcal>=0?" · "+Math.round(r.p.kcal)+" kcal":"")+(r.eigen?r.ook?" · hier aangepast":" · hier toegevoegd":"")));li.appendChild(s);
  function knop(t,f){var b=document.createElement("button");b.type="button";b.textContent=t;b.setAttribute("aria-label",t+": "+r.p.naam);b.addEventListener("click",f);n.appendChild(b)}
  knop("Wijzig",function(){$("pnaam").value=r.p.naam;$("pper").value=soort(r.p.per);$("pkh").value=netjes(r.p.kh);$("pkc").value=r.p.kcal>=0?komma(r.p.kcal):"";$("pew").value=r.p.ew>=0?komma(r.p.ew):"";$("pkook").checked=/gekookt/i.test(r.p.product||"");prodStil();$("prod").scrollIntoView();$("pkh").focus()});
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
 var gm=$("pnaam").value.trim()&&$("pkh").value.trim()&&!isNaN(k)?gemiddeld($("pnaam").value,s,k):null;$("pkc").placeholder=gm?"± "+gm.kcal:"mag leeg";$("pew").placeholder=gm?"± "+komma(gm.ew):"mag leeg";
 $("prodvoorbeeld").textContent=$("pkh").value.trim()&&!isNaN(k)?"Bv. "+(s==="stuk"?"2 stuks = "+komma(Math.round(k*20)/10):"150 "+(s==="g"?"gram":"ml")+" = "+komma(Math.round(k*15)/10))+" g koolhydraten":""}
function naamFout(n){if(!naamsleutel(n))return"Geef een naam.";
 if(/[,;\/+]|\s(en|plus|met)\s/.test(" "+n.toLowerCase()+" "))return"Gebruik geen komma, \u201cen\u201d, \u201cmet\u201d of \u201cplus\u201d in de naam: daar splitst Siri op.";
 if(/^\d/.test(n)||/^(een|halve|half|anderhalve|anderhalf|twee|drie|vier|vijf|zes|zeven|acht|negen|tien|g|gram|ml|milliliter|stuk|stuks)(\s|$)/i.test(n))return"Laat de naam niet beginnen met een getal of een maat: dat leest Siri als de hoeveelheid.";
 return""}
if($("prod")){
 $("prod").addEventListener("toggle",function(e){if(e.target!==this)return;if(this.open){prodStil();prodLaden()}});
 $("prodvorm").addEventListener("input",prodStil);
 $("prodvorm").addEventListener("submit",async function(e){e.preventDefault();var n=$("pnaam").value.trim().replace(/\s+/g," "),s=$("pper").value,k=getal("pkh"),f=naamFout(n);
  if(!f&&(!$("pkh").value.trim()||isNaN(k)))f="Vul de koolhydraten in met cijfers, bv. 4,5.";
  if(!f&&k>(s==="stuk"?300:100))f=s==="stuk"?"Dat is te veel voor 1 stuk.":"Meer dan 100 g koolhydraten per 100 kan niet.";
  var kcv=eetGetal($("pkc").value),ewv=eetGetal($("pew").value);if(!f&&(isNaN(kcv)||isNaN(ewv)||kcv>(s==="stuk"?2000:900)||ewv>(s==="stuk"?200:100)))f="Kijk de calorieën en het eiwit na, of laat ze leeg.";
  if(f){prodMeld(f,"");return}
  if(!prodExtra||!prodExcel){await prodLaden();if(!prodExtra||!prodExcel){prodMeld("Niet bewaard. Kijk je verbinding na en probeer opnieuw.","");return}}
  if(prodExtra.some(function(x){return x.delen&&zelfde(x.naam,n)})){prodMeld("Zo heet al een vaste maaltijd. Kies een andere naam.","");return}
  var oud=prodExtra.concat(prodExcel).filter(function(x){return zelfde(x.naam,n)})[0],per=oud&&soort(oud.per)===s?oud.per:s==="stuk"?"1 stuk":"100 "+s,p={naam:oud?oud.naam:n,per:per,kh:komma(k)};if($("pkc").value.trim()){p.kcal=kcv;p.ew=ewv}else if(!(oud&&oud.kcal!==undefined&&soort(oud.per)===s))p=metGemiddeld(p);
  if(s==="g"&&$("pkook").checked)p.product=p.naam+", gekookt";
  var nu=[n,s,k,$("pkook").checked,kcv,ewv].join("|");
  if(oud&&prodZeker!==nu){prodZeker=nu;prodMeld(oud.naam+" staat er al met "+netjes(oud.kh)+" g per "+perTekst(oud)+". Je maakt er "+komma(k)+" g per "+perTekst(p)+" van.","");$("prodknop").textContent="Ja, pas aan";return}
  if(await prodSchrijf(function(l){return l.filter(function(x){return!zelfde(x.naam,p.naam)}).concat([p]).map(function(x){return prodExcel.some(function(y){return zelfde(x.naam,y.naam)&&y.kcal!==undefined})?x:metGemiddeld(x)})},"Bewaard: "+p.naam+", "+p.kh+" g per "+perTekst(p)+(p.kcal>=0?", ± "+p.kcal+" kcal en "+komma(p.ew)+" g eiwit":"")+".")){$("pnaam").value=$("pkh").value=$("pkc").value=$("pew").value="";$("pkook").checked=false;$("prodvoorbeeld").textContent="";$("prodknop").textContent="Bewaren";prodZeker=""}})}
// ---- Vaste maaltijden: een naam met producten; catalogus.py telt ze op tot één stuk ----
var maalOud=null;
function maalMeld(f,k){$("maalvraag").textContent=f;$("maalvraag").hidden=!f;$("maalklaar").textContent=k;$("maalklaar").hidden=!k}
function vind(naam){return producten().filter(function(p){return zelfde(p.naam,naam)})[0]}
function maalSom(delen){var s=0,mis=[],kc=0,ew=0;delen.forEach(function(d){var p=vind(d.naam),n=Number(String(d.aantal).replace(",","."));if(!p)mis.push(d.naam);else{var f=soort(p.per)==="stuk"?1:100;s+=n*Number(String(p.kh).replace(",","."))/f;if(p.kcal>=0){kc+=n*p.kcal/f;ew+=n*(p.ew||0)/f}}});return{kcal:kc,ew:ew,g:Math.round(s*10)/10,mis:mis}}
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
function blad(b){if(X)X.subDicht();document.body.dataset.blad=b;$("bladtitel").textContent=TITEL[b];if(b==="hypo")hypoNu();held();if(sleutel&&getoond){agKeuze=null;agTonen();ratioKies(null)}Array.prototype.forEach.call($("bladen").children,function(k){var aan=k.dataset.blad===b;k.classList.toggle("aan",aan);k.setAttribute("aria-pressed",aan)})}
function invoerNaam(){return metZone(new Date()).replace(/\D/g,"").slice(0,14)+"-"+Array.from(crypto.getRandomValues(new Uint8Array(4)),function(b){return b.toString(16).padStart(2,"0")}).join("")+".txt"}
async function voegToe(regels,tekst){var r={naam:invoerNaam(),regels:regels.join("\n")+"\n",tekst:tekst,op:Date.now(),klaar:false};rij.push(r);await bewaar("rij",rij);lijst();versturen();return r}
function kort(t){var d=new Date(t*1000);return twee(d.getDate())+"/"+twee(d.getMonth()+1)+" "+twee(d.getHours())+":"+twee(d.getMinutes())}
function pauzeRegel(a,b){return metZone(new Date(a*1000))+";Pauze;"+metZone(new Date(b*1000))+"|op="+metZone(new Date())}
// ---- Eten, Correctie en Hypo: enkel het formulier in beeld, met een vaste balk Annuleer en Bewaren ----
var FORM={invoer:["Eten","eten"],correctie:["Correctie","corvorm"],hypoblad:["Hypo of hap","hypovorm"]},formVan="nu";
function formNu(){return document.body.dataset.form||""}
function vormOpen(id){formVan=document.body.dataset.blad||"nu";groenWeg();blad(id==="hypoblad"?"hypo":"nu");["invoer","correctie","hypoblad","pauze"].forEach(function(i){$(i).open=i===id});if(id==="correctie"){$("corw").value=lokaal(new Date());$("core").value="";corStil();corNu()}vormTonen();window.scrollTo(0,0)}
function vormTonen(){var id=Object.keys(FORM).filter(function(i){return $(i).open&&!$(i).hidden})[0],b=$("formbalk");b.hidden=!id;
 if(!id){delete document.body.dataset.form;$("bladtitel").textContent=TITEL[document.body.dataset.blad];held();balkplek();return}
 var sm=id==="correctie"&&spNu();if(formNu()!==id)formVraag("");document.body.dataset.form=id;$("bladtitel").textContent=sm?"Spuit bij "+sm[1]:FORM[id][0];$("formklaar").setAttribute("form",FORM[id][1]);$("formklaar").hidden=id==="invoer"&&!token;held();balkplek()}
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
function corNu(){var v=$("cornu");if(!v||!$("correctie").open||!sleutel||!getoond)return;v.textContent="";var sm=spNu();var nu=Date.now()/1000,sf=sensorfouten(),uitgezet=inPeriode(sf,nu),l=standdata24("g").filter(function(p){return!inPeriode(sf,p[0])}).pop(),vers=!!l&&!uitgezet&&!bewaardOud()&&nu-l[0]<=1800,a=actiefNu(),G=null,m=[];try{G=gidsNu()}catch(e){}
 v.appendChild(prij("Glucose",bewaardOud()?wachttekst():uitgezet?"je sensor klopt niet, prik in je vinger":glucoseTekst(l,nu),vers?l[1]<40?"LAAG":l[1]>400?"HOOG":String(l[1]):"—"));
 var sp=spuitenNu().filter(function(x){return x[0]<=nu&&nu-x[0]<22200}),laatste=sp.length?sp[sp.length-1]:null;v.appendChild(prij("Actieve insuline",a.e===null?a.reden:zonderHorloge(a.e>0.05&&laatste?"laatste spuit "+geleden(nu-laatste[0])+" geleden":""),a.e===null?"—":een(a.e)+" E"));
 if(vers&&l[1]<70)m.push("Behandel eerst je lage waarde.");else if(vers&&l[1]<=180&&!sm)m.push("Je stond om "+uur(l[0])+" niet boven 180.");
 if(a.e>=0.5)m.push("Er werkt nog "+een(a.e)+" E. Je kan dus nog zakken zonder extra insuline.");if(G&&vanzelf(G,nu).w!=="rust")m.push("Je sportte net of bent bezig: een correctie kan dan sterker werken.");
 if(m.length)v.appendChild(mk("p","recent",m.join(" ")))}
// Na bewaren sluit het formulier, zodat je ziet dat het gelukt is.
function dicht(id,t,r){if(formNu()===id)vormDicht();else $(id).open=false;bewaard(r,t)}
function pauzeZet(a,b){a=Math.floor(a);b=Math.floor(b);$("pauzevraag").hidden=true;return voegToe([pauzeRegel(a,b)],b>a?"Pauze "+kort(a)+" tot "+kort(b):"Pauze van "+kort(a)+" weggehaald")}
// Als je nu laag staat: hoeveel insuline werkt er nog, en wat hielp vroeger in dezelfde situatie? Zelfde grenzen als bandnr() in hypo.py.
function bandnr(e){e=Math.round(e*10)/10;return e<0.5?0:e<=2?1:2}
function hypoNu(){var v=$("hyponu");if(!v||!sleutel||!geladen||!getoond)return;v.hidden=false;v.textContent="";var a=actiefNu(),T={},G=null,n=Date.now()/1000;try{T=JSON.parse($("hypotype").dataset.t)}catch(e){}try{G=gidsNu()}catch(e){}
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
if(window.Extra)X=window.Extra({$:$,mk:mk,uur:uur,komma:komma,twee:twee,hoofd:eetHoofd,minuut:minuut,actiefNu:actiefNu,
 ivTijd:ivTijd,alle:alle,lees:lees,bewaar:bewaar,voegToe:voegToe,bewaard:bewaard,held:held,kort:kort,prij:prij,zeg:zeg,blad:blad,pdf:function(h,v){return window.Overzicht(h,v)},sensorfouten:sensorfouten,
 hypo:function(){return standdata("hypo")},rust:function(){try{return vanzelf(gidsNu(),Date.now()/1000).w==="rust"}catch(e){return false}},
sensorZet:sensorZet,
 eten:function(){var D=dagData();return D?D.eet:[]},
 etenOp:function(t){eetOp=t;vormOpen("invoer")},
 klaar:function(){return!!sleutel&&!!getoond&&!!token},
 glucoseNu:function(){if(bewaardOud())return null;var n=Date.now()/1000,sf=sensorfouten();return inPeriode(sf,n)?null:standdata24("g").filter(function(p){return!inPeriode(sf,p[0])}).pop()||null}});
if($("bladen")){blad("nu");deelKies("week");$("deelknop").addEventListener("click",function(e){var b=e.target.closest("button");if(b){deelKies(b.dataset.deel);window.scrollTo(0,0)}});
 // de vaste knoppen openen hun formulier bovenaan; nog eens tikken sluit het
 $("snelknop").addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;var w=b.dataset.doe;if(!token&&w!=="invoer"){zegKort("Tik eerst op Eten en zet je invoer aan.");window.scrollTo(0,0);return}
  if(w==="pauze"){$(w).open=!$(w).open;if($(w).open)$(w).scrollIntoView({block:"center"})}else vormOpen(w==="hypo"?"hypoblad":w)});
 $("formweg").addEventListener("click",vormDicht);
 $("hypoknopbalk").addEventListener("click",function(){if(!token){zegKort("Zet eerst op Nu, bij Eten, je invoer aan.");window.scrollTo(0,0);return}vormOpen("hypoblad")});
 // ---- Correctie: enkel snelle insuline, zonder eten. De app stelt geen dosis voor. ----
 $("corvorm").addEventListener("input",corStil);
 $("corterug").addEventListener("click",function(){vormDicht();blad("inzicht");deelKies("glucose");var h=$("correcties");if(h)for(var o=h.parentElement;o;o=o.parentElement)if(o.tagName==="DETAILS")o.open=true;if(h)h.scrollIntoView();else window.scrollTo(0,0)});
 $("corvorm").addEventListener("submit",function(e){e.preventDefault();var s=getal("core"),d=new Date($("corw").value),stop=function(t,ja){formVraag(t,ja)};
  if(isNaN(s)||s%1){stop("Geef hele eenheden in, bv. 2.");return}if(!s){stop("Vul in hoeveel eenheden je spoot.");return}if(isNaN(d)){stop("Kies een tijdstip.");return}if(d>Date.now()+6e5){stop("Dit tijdstip ligt in de toekomst.");return}
  var v=(d<Date.now()-864e5?"Dit is meer dan een dag geleden. ":"")+(s>=10?"Dat is ongewoon veel voor een correctie. ":""),nu=[s,+d].join();if(v&&corZeker!==nu){corZeker=nu;stop(v+"Je bewaart: "+komma(s)+" E snel.",true);return}
  voegToe([metZone(d)+";Snelle insuline (E);"+komma(s)],kort(d/1000)+" · "+(spNu()?spNu()[1]:"correctie")+" · "+komma(s)+" E snel").then(function(r){dicht("correctie","Bewaard: "+komma(s)+(spNu()?" E bij "+spNu()[1]+".":" E als correctie.")+(Math.abs(d-Date.now())<12e5?" Kijk over 2 uur opnieuw op je Dexcom.":""),r)})});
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
document.addEventListener("visibilitychange",function(){if(document.hidden){wegTijd=Date.now();return}if(sleutel&&getoond){if(Date.now()-wegTijd>3e5)opnieuw();if(Date.now()-wegTijd>6e5){dagTerug=0;dagOpen=false;ratioKies(null)}else tegel();weegKijk()}actiefTonen();versHalen();kijk()});
setInterval(function(){if(!document.hidden&&sleutel)kijk()},300000);
// ---- De app zelf staat bewaard op dit toestel (sw.js). Een nieuwe versie start vanzelf, maar nooit terwijl je iets invult. ----
var swreg=null,wissel=false;
function bezet(){var e=document.activeElement;return!!formNu()||dagOpen||keerLeest||!$("slot").hidden||!$("goed").hidden||["pauze","sensor","prod","maal","proef"].some(function(i){return $(i)&&$(i).open&&!$(i).hidden})||!!e&&/^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName)}
function wisselen(){if(!swreg||!swreg.waiting||!navigator.serviceWorker.controller||bezet())return;wissel=true;try{sessionStorage.setItem("plaats",JSON.stringify([document.body.dataset.blad,window.scrollY]))}catch(e){}swreg.waiting.postMessage("wissel")}
if("serviceWorker"in navigator){navigator.serviceWorker.addEventListener("controllerchange",function(){if(wissel){wissel=false;location.reload()}});
 navigator.serviceWorker.register("sw.js",{updateViaCache:"none"}).then(function(r){swreg=r;wisselen();r.addEventListener("updatefound",function(){var n=r.installing;if(n)n.addEventListener("statechange",wisselen)})}).catch(function(){});
 setInterval(wisselen,5000);document.addEventListener("visibilitychange",function(){if(!document.hidden&&swreg)swreg.update().catch(function(){})})}
var plaats=null;try{plaats=JSON.parse(sessionStorage.getItem("plaats"));sessionStorage.removeItem("plaats")}catch(e){}
if(plaats&&TITEL[plaats[0]])blad(plaats[0]);
starten().then(function(){if(plaats&&getoond)window.scrollTo(0,plaats[1])});
})();
