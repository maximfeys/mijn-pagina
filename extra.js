"use strict";
// Extra schermen van de suikerapp. app.js roept deze functies op en geeft zijn eigen hulpfuncties mee (A).
// Alles hier kijkt terug op wat gebeurde. Er komt nooit een dosis of ratio uit.
window.Extra=function(A){
var $=A.$,mk=A.mk,uur=A.uur,komma=A.komma,twee=A.twee,HOOFD=A.hoofd;
// Eenmaal lezen per pakket: elk nieuw pakket maakt een nieuw element.
var gelezen=null,uitEl=null;
function data(){var e=$("extra");if(!e)return{};if(e!==uitEl){try{gelezen=JSON.parse(e.dataset.x)||{}}catch(f){gelezen={}}uitEl=e}return gelezen}
function nu(){return Date.now()/1000}
function knop(t,k,f){var b=mk("button",k||"",t);b.type="button";b.addEventListener("click",f);return b}
function dm(t){var d=new Date(t*1000);return d.getDate()+"/"+(d.getMonth()+1)}
// Een rij die open en dicht kan. Wat open staat blijft open als het scherm ververst.
var OPEN={};
function uitklap(id,kop,onder,vul){var d=mk("details","uitklap"),s=mk("summary"),n=mk("span","",kop);if(onder)n.appendChild(mk("small","",onder));s.appendChild(n);d.appendChild(s);d.open=!!OPEN[id];var klaar=false;
 function in1(){if(d.open&&!klaar){klaar=true;vul(d)}}d.addEventListener("toggle",function(){OPEN[id]=d.open;in1()});in1();return d}
// ---- Momenten zoals nu ----
// begin momenten
// l: rijen van extra.py. x: {w, sport} van vanzelf(), min (minuut van de dag), g (glucose nu), a (actieve insuline). Geeft {n, l: de drie dichtste}.
function momentenBij(l,x,minuut){var uit=[];(l||[]).forEach(function(m){if(m[6]!==x.w||(x.w==="voor"||x.w==="na")&&m[7]!==x.sport)return;
  var u=Math.abs(minuut(m[0])-x.min);u=Math.min(u,1440-u);var g=Math.abs(m[3]-x.g),a=Math.abs(m[5]-x.a);if(u>180||g>40||a>1.0001)return;uit.push([u/180+g/40+a,m])});
 uit.sort(function(p,q){return p[0]-q[0]||q[1][0]-p[1][0]});return{n:uit.length,l:uit.slice(0,3).map(function(p){return p[1]})}}
// einde momenten
var UIT={goed:["goed","goedtekst"],laag:["te laag","slechttekst"],bijgestuurd:["te laag, bijgestuurd","slechttekst"],gecorrigeerd:["te hoog, gecorrigeerd","hoogtekst"],hoog:["te hoog","hoogtekst"]};
function lijntje(l){var Y=function(v){return(46-Math.min(1,Math.max(0,(v-40)/260))*44).toFixed(1)},d="",v=false;l.forEach(function(x,i){if(x===null){v=false;return}d+=(v?"L":"M")+(2+i*7.5).toFixed(1)+" "+Y(x);v=true});
 var s=mk("div");s.innerHTML='<svg viewBox="0 0 124 48" aria-hidden="true"><rect width="124" y="'+Y(180)+'" height="'+(Y(70)-Y(180)).toFixed(1)+'" fill="var(--zone)"/><path d="'+d+'" fill="none" stroke="var(--t)" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg>';return s}
// s: situatie {w, sport}. Zonder verse glucose, actieve insuline of bij een lage waarde komt er geen rij.
function momenten(id,s){var g=A.glucoseNu(),a=A.actiefNu().e;if(!s||!s.w||!g||nu()-g[0]>1800||g[1]<70||a===null)return null;
 var l=data().momenten,d=new Date(),r=momentenBij(l,{w:s.w,sport:s.sport,min:d.getHours()*60+d.getMinutes(),g:g[1],a:a},A.minuut);if(!l)return null;
 if(!r.n){var p=mk("div","uitklap leeg"),n=mk("span","","Momenten zoals nu");n.appendChild(mk("small","","nog te weinig keren"));p.appendChild(n);return p}
 return uitklap(id,"Momenten zoals nu",r.n+" keer gevonden"+(r.n>3?", de 3 dichtste":""),function(v){r.l.forEach(function(m){var b=mk("div","mom"),t=mk("div"),u=UIT[m[4]],o=mk("small","","start "+m[3]+", ");t.appendChild(mk("small","",dm(m[0])+" om "+uur(m[0])));t.appendChild(mk("b","",komma(m[1])+" g, "+komma(m[2])+" E"));o.appendChild(mk("span",u[1],u[0]));t.appendChild(o);b.appendChild(t);b.appendChild(lijntje(m[8]));v.appendChild(b)});
  v.appendChild(mk("small","uitvoet","Wat je toen deed, geen advies."))})}
function zet(v,e){if(!v)return;v.textContent="";v.hidden=!e;if(e)v.appendChild(e)}
// ---- De Mentalist: een voorstel bij het openen van Eten. Hij vult enkel de producten in. ----
function maat(p,n){return n+(p.soort==="g"?" gram ":p.soort==="ml"?" ml ":" ")+p.naam}
function mentalist(){var v=$("mentalist"),m=data().mentalist,n=nu();if(!v)return;zet(v,null);if(!m||m.stil||A.eetBezig()||A.netGegeten(3600))return;
 var x=m.v.filter(function(y){return y[0]<=n&&n<y[1]})[0],al=A.eetProducten();if(!x)return;
 var l=x[2].map(function(y){return{p:al.filter(function(p){return A.zelfde(p.naam,y[0])})[0],n:y[1]}});if(l.some(function(y){return!y.p}))return;
 var som=l.reduce(function(s,y){return s+A.eetGram(y)},0);l.sort(function(a,b){return A.eetGram(b)-A.eetGram(a)});var namen=l.map(function(y){return y.p.naam}),t=HOOFD(namen.length>1?namen[0]+" met "+namen.slice(1).join(" en "):namen[0])+"?";
 var d=mk("div","ment"),s=mk("span");s.appendChild(mk("b","",t));s.appendChild(mk("small","",l.map(function(y){return maat(y.p,y.n)}).join(", ")+", "+Math.round(som)+" g"+(m.keer?", "+m.juist+" van "+m.keer+" juist geraden":"")));d.appendChild(s);
 d.appendChild(knop("Klopt","",function(){A.eetZet(l);zet(v,null)}));zet(v,d)}
function mentalistMeer(v){var m=data().mentalist;v.appendChild(mk("p","",!m||!m.keer?"Nog te weinig keren.":m.juist+" van "+m.keer+" juist geraden."));
 v.appendChild(mk("p","",m&&m.stil?"Hij zat minder dan de helft van de tijd juist en zwijgt tot het patroon weer klopt.":"Hij stelt enkel iets voor dat je de laatste 4 weken minstens 4 keer at rond hetzelfde uur."))}
// ---- Scan een pak: de camera leest het nummer, Open Food Facts kent de naam en de koolhydraten ----
var scan=null;
function scanStop(){if(!scan)return;clearTimeout(scan.klok);if(scan.stroom)scan.stroom.getTracks().forEach(function(t){t.stop()});scan=null;$("scanvak").hidden=true;$("scanvak").textContent="";$("prodvorm").hidden=false;$("scanknop").hidden=false}
// Grote stukken code komen pas als je ze nodig hebt, zodat de app even snel opent.
function laad(f,naam){return window[naam]?Promise.resolve():new Promise(function(ok,nee){var s=mk("script");s.src=f;s.onload=ok;s.onerror=nee;document.head.appendChild(s)})}
// begin scan
// Een leesbaar nummer: 8 of 13 cijfers met een juist controlecijfer. 12 cijfers is hetzelfde met een nul ervoor.
function pakNummer(t){t=String(t||"").replace(/\D/g,"");if(t.length===12)t="0"+t;if(t.length!==8&&t.length!==13)return null;
 for(var s=0,i=0;i<t.length-1;i++)s+=Number(t[t.length-2-i])*(i%2?1:3);return(10-s%10)%10===Number(t.slice(-1))?t:null}
// Het antwoord van Open Food Facts. Geeft {naam, merk, kh} of null als het pak niet gekend is; kh is null als er geen koolhydraten bij staan.
function pakLees(j){var p=j&&j.product;if(!p||j.status===0)return null;var n=String(p.product_name_nl||p.product_name||"").trim(),k=p.nutriments&&p.nutriments.carbohydrates_100g,m=String(p.brands||"").split(",")[0].trim();if(!n)return null;
 k=typeof k==="string"&&k.trim()!==""?Number(k):k;return{naam:n.slice(0,80),merk:m.slice(0,40),kh:typeof k==="number"&&k>=0&&k<=100?Math.round(k*10)/10:null}}
// Een naam die Siri aankan: geen komma's, en geen "en", "met" of "plus".
function pakNaam(n){return n.toLowerCase().replace(/[,;|=\/+()\[\]"%]/g," ").replace(/\s(en|met|plus)(?=\s)/g," ").replace(/^[\d.\s]+/,"").replace(/\s+/g," ").trim().slice(0,40).trim()}
// einde scan
var OFF="https://world.openfoodfacts.org/api/v2/product/";
async function zoek(nr){var r=null,fout=false;scanStop();scanMeld("Even opzoeken…");
 try{var a=await fetch(OFF+nr+".json?fields=product_name,product_name_nl,brands,nutriments",{credentials:"omit",referrerPolicy:"no-referrer"});if(a.ok||a.status===404)r=pakLees(await a.json());else fout=true}catch(e){fout=true}
 if(!r){scanMeld(fout?"Opzoeken lukte niet. Vul het zelf in.":"Dit pak is niet gekend. Vul het zelf in.");return}
 $("pnaam").value=pakNaam(r.naam);$("pper").value="g";$("pkh").value=r.kh===null?"":komma(r.kh);A.prodStil();scanMeld("",r.naam+(r.merk?", "+r.merk:"")+(r.kh===null?". De koolhydraten staan er niet bij.":""))}
function scanMeld(t,pak){var v=$("scanmeld");v.textContent="";v.hidden=!t&&!pak;if(t)v.appendChild(mk("span","",t));if(pak){v.appendChild(mk("b","","Kijk na op het pak"));v.appendChild(mk("span","",pak))}}
async function scanStart(){if(scan)return;scan={vorig:null};var ik=scan,v=$("scanvak"),c=mk("div","cam"),f=mk("video"),doek=mk("canvas");scanMeld("");v.textContent="";v.hidden=false;$("prodvorm").hidden=true;$("scanknop").hidden=true;f.playsInline=true;f.muted=true;f.setAttribute("playsinline","");
 c.appendChild(f);v.appendChild(c);v.appendChild(mk("p","","Hou de streepjescode in het kader."));v.appendChild(knop("Annuleer","tweede",scanStop));
 try{var l=laad("streepjescode.js","Streepjescode"),s=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:"environment",width:{ideal:1280}}});if(scan!==ik){s.getTracks().forEach(function(t){t.stop()});return}ik.stroom=s;await l;f.srcObject=s;await f.play()}
 catch(e){if(scan!==ik)return;scanStop();scanMeld(e&&e.name==="NotAllowedError"?"De app mag je camera niet gebruiken. Je kan het zelf invullen.":"De camera openen lukte niet. Vul het zelf in.");return}
 (function kijk(){if(scan!==ik)return;var b=f.videoWidth,h=f.videoHeight;if(b){var w=Math.round(b*.9),x=(b-w)/2,k=Math.round(Math.min(h*.6,w*.6)),y=(h-k)/2,B=Math.min(800,w),K=Math.round(k*B/w),g=doek.getContext("2d",{willReadFrequently:true});doek.width=B;doek.height=K;g.drawImage(f,x,y,w,k,0,0,B,K);
   for(var p=g.getImageData(0,0,B,K).data,G=new Uint8ClampedArray(B*K),i=0;i<G.length;i++)G[i]=(p[i*4]*77+p[i*4+1]*150+p[i*4+2]*29)>>8;
   var nr=pakNummer(window.Streepjescode.lees(G,B,K));if(nr&&nr===ik.vorig){zoek(nr);return}if(nr)ik.vorig=nr}ik.klok=setTimeout(kijk,120)})()}
if($("scanknop"))$("scanknop").addEventListener("click",scanStart);
document.addEventListener("visibilitychange",function(){if(document.hidden)scanStop()});
// ---- Nieuwe regels: tijdstip;Soort;waarde|op=tijdstip van ingeven. Geen enkele berekening van eten, insuline, ratio's of hypo's kijkt ernaar. ----
function schoon(s){return String(s).replace(/[;|=\r\n]+/g," ").replace(/\s+/g," ").trim()}
function regel(t,soort,waarde){return A.ivTijd(t)+";"+soort+";"+waarde+"|op="+A.ivTijd(nu())}
// Wat net op dit toestel (of via GitHub) ingegeven is, nog voor de server het kent: [tijd, waarde].
function net(soort){var l=[];A.alle().forEach(function(r){r.regels.split("\n").forEach(function(x){var q=x.split(";");if(q[1]===soort)l.push([Math.floor(Date.parse(q[0])/1000),q[2].split("|op=")[0]])})});return l}
// ---- Een plek op Nu voor hoogstens een vraag tegelijk: eerst de drukhypo, dan het gat, dan je proef. Sta je laag, dan staat er niets. ----
function kaart(t,onder,knoppen){var v=mk("section","vraagk");v.appendChild(mk("b","",t));if(onder)v.appendChild(mk("small","",onder));var k=mk("div","k3");knoppen.forEach(function(x){k.appendChild(knop(x[0],x[2]||"",x[1]))});v.appendChild(k);return v}
function antwoord(t,soort,w,tekst){return A.voegToe([regel(t,soort,w)],tekst).then(function(r){A.bewaard(r,"Bewaard.")})}
function gisteren(t){var x=new Date(t*1000),n=new Date();return x.getDate()===n.getDate()?"":"gisteren "}
function vraagDruk(){var S=A.sensorfouten(),w=net("Druk"),x=(data().druk||[]).filter(function(y){return nu()-y[0]<86400&&!S.some(function(s){return s[0]<=y[0]&&y[0]<=s[1]})&&!w.some(function(z){return z[0]>=y[2]-1&&z[0]<=y[3]+1})})[0];if(!x)return null;
 return kaart("Lag je op je sensor om "+uur(x[0])+"?","Een dip tot "+x[1]+" die vanzelf weer weg was. Bij ja telt hij niet mee.",[["Ja",function(){A.sensorZet(x[2],x[3]).then(function(r){A.bewaard(r,"Bewaard. De waarden van "+uur(x[2])+" tot "+uur(x[3])+" tellen niet mee.")})}],["Nee",function(){antwoord(x[0],"Druk","nee","Drukhypo "+A.kort(x[0])+": nee")}]])}
function vraagGat(){var E=A.eten(),w=net("Gat"),x=(data().gaten||[]).filter(function(y){return nu()-y[0]<86400&&!E.some(function(e){return e[0]>=y[0]-3600&&e[0]<=y[0]+y[3]*60})&&!w.some(function(z){return Math.abs(z[0]-y[0])<=2700})})[0];if(!x)return null;
 return kaart("Je steeg "+gisteren(x[0])+"om "+uur(x[0])+". At je iets?","van "+x[1]+" naar "+x[2],[["Vul aan",function(){A.etenOp(x[0])},"vol breed"],["Niets gegeten",function(){antwoord(x[0],"Gat","niets","Stijging "+A.kort(x[0])+": niets gegeten")}],["Weet ik niet",function(){antwoord(x[0],"Gat","weet niet","Stijging "+A.kort(x[0])+": weet ik niet")}]])}
function vraag(){var v=$("vraagplek");if(!v)return;var g=A.glucoseNu();if(!A.klaar()||g&&g[1]<70){zet(v,null);return}zet(v,vraagDruk()||vraagGat()||proefVraag())}
// ---- Prikkaart: waar prikte je? Mag altijd overgeslagen worden. ----
var PLEK=["buik","been","arm","bil"],LR=["links","rechts"];
// begin prik
// per: {plek: laatste keer}. Geeft de plek die het langst rust kreeg; nog nooit gebruikt gaat voor. Zonder gegevens niets.
function meestRust(per,alle){if(!alle.some(function(p){return per[p]}))return null;return alle.slice().sort(function(a,b){return(per[a]||0)-(per[b]||0)})[0]}
// einde prik
function prikLaatst(){var p=data().prik||{},uit={};Object.keys(p).forEach(function(k){uit[k]=p[k][1]});net("Prik").forEach(function(x){uit[x[1]]=Math.max(uit[x[1]]||0,x[0])});return uit}
// t: tijd van de spuit. Komt in de groene regel, onder wat bewaard is.
function prik(t){var v=$("goedprik");if(!v)return;v.textContent="";var alles=[];LR.forEach(function(r){PLEK.forEach(function(p){alles.push(p+" "+r)})});var L=prikLaatst(),m=meestRust(L,alles),g=mk("div","plek"),d=mk("div");
 d.appendChild(mk("b","","Waar prikte je?"));alles.forEach(function(p){var q=p.split(" "),b=knop(HOOFD(q[0]),p===m?"rust":"",function(){A.voegToe([regel(t,"Prik",p)],"Prikplek: "+p).then(function(r){A.bewaard(r,"Prikplek bewaard: "+p+".")})});b.appendChild(mk("small","",q[1]));g.appendChild(b)});d.appendChild(g);
 if(m){var n=L[m]?Math.floor((nu()-L[m])/86400):null;d.appendChild(mk("small","",HOOFD(m)+(n===null?" gebruikte je nog niet.":" kreeg het langst rust: "+(n===0?"minder dan een dag":n+(n===1?" dag":" dagen"))+".")))}
 d.appendChild(knop("Overslaan","over",A.groenWeg));zet(v,d)}
function prikInzicht(v){var p=data().prik||{},l=[];LR.forEach(function(r){PLEK.forEach(function(k){var x=p[k+" "+r];if(x)l.push([k+" "+r].concat(x))})});l.sort(function(a,b){return b[1]-a[1]});if(!l.length){v.appendChild(mk("p","","Nog te weinig keren. Tik na een spuit aan waar je prikte."));return}
 var som=l.reduce(function(s,x){return s+x[1]},0);v.appendChild(mk("p","zin","Je prikte het vaakst in je "+l[0][0].replace(" ",", ")+": "+l[0][1]+" van "+som+" keer."));
 v.appendChild(staven(l.map(function(x){var q=x[0].split(" ");return[q[0]+" "+q[1][0],x[1],"var(--b2)",x[1]]})));
 var t=mk("table"),r=function(a,k){var tr=mk("tr");a.forEach(function(x){tr.appendChild(mk(k||"td","",String(x)))});t.appendChild(tr)};r(["Plek","Gewone maaltijden","Hoogste glucose"],"th");l.forEach(function(x){r([HOOFD(x[0]),x[3],x[4]===null?"nog te weinig keren":x[4]])});v.appendChild(t);
 v.appendChild(mk("small","","Hoogste: middelste waarde van het hoogste punt in de 4 uur na het eten, vanaf 10 gewone maaltijden per plek. Een verschil kan ook door iets anders komen."))}
// l: [naam, hoogte, kleur, tekst boven de staaf]
function staven(l,max){var n=l.length,w=350/n,m=max||Math.max.apply(null,l.map(function(x){return x[1]}))||1,h='<svg viewBox="0 0 350 142" role="img" aria-label="'+l.map(function(x){return x[0]+" "+(x[3]===undefined?x[1]:x[3])}).join(", ")+'" font-size="12">';
 l.forEach(function(x,i){var k=Math.max(x[1]>0?2:0,x[1]/m*100),c=(i*w+w/2).toFixed(1);h+='<rect x="'+(i*w+w*.14).toFixed(1)+'" width="'+(w*.72).toFixed(1)+'" y="'+(120-k).toFixed(1)+'" height="'+k.toFixed(1)+'" fill="'+x[2]+'"/>'+(x[3]===undefined?"":'<text x="'+c+'" y="'+(115-k).toFixed(1)+'" text-anchor="middle" fill="var(--t)">'+x[3]+'</text>')+'<text x="'+c+'" y="137" text-anchor="middle" fill="var(--z)">'+x[0]+'</text>'});var d=mk("div");d.innerHTML=h+'</svg>';return d}
// ---- Restaurantgeheugen: de locatie blijft in de opslag van dit toestel, enkel de naam gaat mee in de invoer. ----
var hier=null,bekend=[];
// begin plaats
function afstand(a,b){var r=Math.PI/180,x=(b[1]-a[1])*r*Math.cos((a[0]+b[0])/2*r),y=(b[0]-a[0])*r;return Math.sqrt(x*x+y*y)*6371000}
// l: [{naam, plek: [breedte, lengte]}]. De dichtste binnen 150 meter, of null.
function dichtbij(l,p){var b=null;l.forEach(function(x){var a=afstand(x.plek,p);if(a<=150&&(!b||a<b.a))b={x:x,a:a}});return b&&b.x}
// einde plaats
A.lees("plaatsen").then(function(l){if(Array.isArray(l))bekend=l});
function plaatsNamen(){var n=Object.keys(data().plaatsen||{}).sort(function(a,b){return data().plaatsen[b][0]-data().plaatsen[a][0]});bekend.forEach(function(x){if(n.indexOf(x.naam)<0)n.push(x.naam)});return n.slice(0,6)}
function plaatsToon(t){var w=schoon($("spwaar").value).toLowerCase(),u=$("spwaarkz"),v=$("spwaarvorig"),p=data().plaatsen||{};u.textContent="";plaatsNamen().forEach(function(n){var b=knop(HOOFD(n),n.toLowerCase()===w?"aan":"",function(){$("spwaar").value=n.toLowerCase()===w?"":n;plaatsToon()});b.setAttribute("aria-pressed",n.toLowerCase()===w);u.appendChild(b)});
 var k=Object.keys(p).filter(function(n){return n.toLowerCase()===w})[0];v.textContent="";v.hidden=!k&&!t;if(k){v.appendChild(mk("b","",HOOFD(k)+", vorige keer"));v.appendChild(mk("span","",HOOFD(p[k][1])+", "+p[k][2]))}else if(t)v.appendChild(mk("span","",t))}
if($("spwaar")){$("spwaar").addEventListener("input",function(){plaatsToon()});
 $("spwaar").closest("details").addEventListener("toggle",function(e){if(e.target===this&&this.open)plaatsToon()});
 $("sphier").addEventListener("click",function(){if(!navigator.geolocation){plaatsToon("Je locatie is niet beschikbaar. Kies uit de lijst.");return}plaatsToon("Even kijken waar je bent…");
  navigator.geolocation.getCurrentPosition(function(q){var c=q.coords;if(c.accuracy>300){hier=null;plaatsToon("Je locatie is te onnauwkeurig. Kies uit de lijst.");return}hier=[c.latitude,c.longitude];var x=dichtbij(bekend,hier);if(x)$("spwaar").value=x.naam;plaatsToon(x?"Je bent bij "+x.naam+".":"Nieuwe plaats. Geef ze een naam, dan herken ik ze volgende keer.")},
   function(){hier=null;plaatsToon("Geen locatie gekregen. Kies uit de lijst.")},{enableHighAccuracy:true,timeout:12000,maximumAge:60000})})}
// De regel bij het bewaren van een speciale maaltijd, of null.
function plaatsRegel(t){var n=$("spwaar")?schoon($("spwaar").value).slice(0,40):"";if(!n)return null;if(hier){bekend=bekend.filter(function(x){return x.naam.toLowerCase()!==n.toLowerCase()}).concat([{naam:n,plek:hier}]);A.bewaar("plaatsen",bekend)}return regel(t,"Plaats","naam "+n)}
function plaatsLeeg(){hier=null;if($("spwaar")){$("spwaar").value="";plaatsToon()}}
// ---- Een eigen blad onder Inzicht of Meer, met een weg terug ----
var sub=null;
function subOpen(titel,van,vul,vast){sub={titel:titel,van:van,vul:vul,vast:vast,y:window.scrollY};document.body.dataset.sub="1";$("bladtitel").textContent=titel;var t=$("terug");t.textContent="‹ "+van;t.hidden=false;subVul();window.scrollTo(0,0)}
function subVul(){if(!sub)return;var v=$("subblad");v.textContent="";v.hidden=false;sub.vul(v)}
function subDicht(){if(!sub)return;sub=null;delete document.body.dataset.sub;$("terug").hidden=true;$("subblad").hidden=true;$("subblad").textContent=""}
function subTerug(){if(!sub)return;var y=sub.y;A.blad(document.body.dataset.blad);window.scrollTo(0,y)}
$("terug").addEventListener("click",subTerug);
// Nieuwe cijfers tekenen niet over iets wat je aan het intikken bent.
function subVernieuw(){if(sub&&!sub.vast&&!$("subblad").contains(document.activeElement))subVul()}
function rijNaar(kop,onder,f){var b=knop("","naar",f),s=mk("span","",kop);if(onder)s.appendChild(mk("small","",onder));b.appendChild(s);b.appendChild(mk("i","","›"));return b}
// ---- Eerst het antwoord: een zin en een grafiek. Alle tabellen staan eronder, dicht achter "Toon cijfers". ----
function antwoordBlok(w){var a=(data().antwoord||{})[w],v=mk("div");if(!a)return null;v.appendChild(mk("p","zin",a.zin));if(a.onder)v.appendChild(mk("small","zinonder",a.onder));
 if(a.svg){var s=mk("div");s.innerHTML=a.svg;v.appendChild(s);v.appendChild(mk("small","","Lijn: middelste waarde per uur. Donker: de helft van je waarden. Licht: 80%."))}
 else if(a.staven&&a.staven.length){var hy=w==="hypo";v.appendChild(w==="week"?staven(a.staven.map(function(x){return[x[0],x[1],x[1]>70?"var(--gr)":"var(--ge)"]}),100):staven(a.staven.map(function(x){return[x[0],x[1],x[0]==="Zonder sport"?"var(--b2)":"var(--ro)",hy?x[1]||undefined:x[2]]}),hy?0:Math.max(50,Math.max.apply(null,a.staven.map(function(x){return x[1]})))));
  v.appendChild(mk("small","",w==="week"?"Percentage tussen 70 en 180, per dag. De richtlijn is meer dan 70%.":hy?"Laatste 30 dagen, per blok van 3 uur.":""))}
 return v}
function vouwDicht(naam,l){var d=mk("details","uitklap cijfers"),s=mk("summary");d.dataset.k="cijfers-"+naam;s.appendChild(mk("span","","Toon cijfers"));d.appendChild(s);l.forEach(function(e){d.appendChild(e)});return d}
// Na elk nieuw pakket: de blokken van de server blijven zoals ze zijn, enkel verhuisd.
function indelen(){var h=$("inhoud");[["week","d-week"],["glucose","d-glucose"],["sport","d-sport"]].forEach(function(w){var a=antwoordBlok(w[0]),l=Array.prototype.filter.call(h.children,function(e){return e.classList.contains(w[1])});if(!a||!l.length)return;
   var v=mk("div","in-inzicht "+w[1]+" antw"),d;v.appendChild(a);h.insertBefore(v,l[0]);l.forEach(function(e){e.className="cblok"});d=vouwDicht(w[0],l);v.appendChild(d);
   if(w[0]==="sport")v.appendChild(mk("p","lopen","Suiker rond het lopen staat in je loopapp, onder Suiker. Hier vind je wat daar niet staat: de nacht erna, je startglucose en je hypo's rond sport."))});
 var p=$("hypopagina"),b=p&&p.querySelectorAll(".hblok"),a=antwoordBlok("hypo");if(!p||!a||b.length<2)return;var v=mk("div","hblok antw");v.appendChild(a);p.insertBefore(v,b[1]);v.appendChild(vouwDicht("hypo",Array.prototype.slice.call(b,1).map(function(e){e.className="cblok";return e})))}
// ---- Verover de kaart ----
function kaartTonen(){var v=$("kaart"),l=data().kaart;if(!v)return;v.hidden=!l||!A.klaar();if(v.hidden)return;v.textContent="";var n=l.filter(function(x){return x[3]==="groen"}).length;
 v.appendChild(uitklap("kaart",n+" van "+l.length+" veroverd","",function(d){var g={},orde=[];l.forEach(function(x){var k=x[0]+"|"+x[1];if(!g[k]){g[k]=[];orde.push(k)}g[k].push(x)});var vorig="";
  orde.forEach(function(k){var q=k.split("|"),r=mk("div","bordr"),s=mk("span","",q[0]===vorig?"":q[0]),w=mk("div","vakjes"+(q[0]==="Gewoon"||q[0]==="Twee sporten"?" ruim":""));vorig=q[0];if(q[1])s.appendChild(mk("small","",q[1]));r.appendChild(s);
   g[k].forEach(function(x){var c=x[2].split("|"),b=knop("",x[3],function(){A.ratioNaar(x[0],x[1],x[2])});b.setAttribute("aria-label",[q[0],q[1],c[2]||c[1]].filter(Boolean).join(", ")+": "+{leeg:"nog leeg",bezig:"1 of 2 keer",oranje:"nog niet goed genoeg",groen:"groen"}[x[3]]);w.appendChild(b)});r.appendChild(w);d.appendChild(r)});
  var u=mk("p","vleg");[["leeg","leeg"],["bezig","1 of 2 keer"],["oranje","wisselend"],["groen","groen"]].forEach(function(x){var s=mk("span","",x[1]);s.insertBefore(mk("i",x[0]),s.firstChild);u.appendChild(s)});d.appendChild(u);d.appendChild(mk("small","uitvoet","Bij een sport: vier vakjes voor of tijdens het sporten, twee erna."))}))}
// ---- Suikerweerbericht: 's ochtends en 's avonds een grijze zin onder de daggrafiek van vandaag ----
function weer(){var u=new Date().getHours(),w=data().weer||{},t=u>=5&&u<11?w.ochtend:u>=18?w.avond:"";return t?mk("p","weer",t):null}
// ---- Proefkonijn ----
function proefNu(){var p=data().proef||null,l=net("Proef").sort(function(a,b){return a[0]-b[0]});l.forEach(function(x){if(x[1].indexOf("start ")===0){var q=x[1].slice(6).split("~");if(q.length===4&&(!p||x[0]>p.t))p={t:x[0],vraag:q[0],opties:[q[1],q[2]],moment:q[3],geldig:[0,0],stop:false,dagen:[]}}
   else if(p&&x[0]>p.t){p=Object.assign({},p,{dagen:p.dagen.concat([x])});if(x[1]==="stop")p.stop=true}});return p}
// begin loting
// Elke dag dezelfde uitkomst. De optie met minder keren gaat voor, zodat beide even vaak aan bod komen; bij gelijke stand beslist het lot.
function loting(p,dag){if(p.geldig[0]!==p.geldig[1])return p.geldig[0]<p.geldig[1]?0:1;var s=p.t+"|"+dag,h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}h^=h>>>15;h=Math.imul(h,2246822507);h^=h>>>13;return(h>>>0)%2}
// Loten mag enkel vanaf 100, zonder hypo in de laatste 6 uur, en niet rond sport.
function magLoten(x){return x.g!==null&&x.g>=100&&!x.hypo&&x.rust}
// einde loting
var MOMENT={ontbijt:[4,11],middageten:[11,16],avondeten:[16,24]};
function proefVraag(){var p=proefNu(),u=new Date().getHours(),g=A.glucoseNu(),n=nu();if(!p||p.stop||p.antwoord)return null;var m=MOMENT[p.moment];if(!m||u<m[0]||u>=m[1])return null;
 var dag=new Date().toDateString();if(p.dagen.some(function(x){return new Date(x[0]*1000).toDateString()===dag}))return null;var h=A.hypo();
 if(!magLoten({g:g&&n-g[0]<=1800?g[1]:null,hypo:!!h&&n-h.t<21600,rust:A.rust()}))return null;var o=loting(p,dag);
 var doe=function(w,t){return function(){antwoord(Math.floor(n),"Proef",w,"Proef: "+t)}};
 return kaart("Proef: vandaag "+p.opties[o],p.vraag+" Tik na het spuiten aan wat je echt deed.",[[p.opties[0],doe("deed 1",p.opties[0])],[p.opties[1],doe("deed 2",p.opties[1])],["Overslaan",doe("overgeslagen","overgeslagen"),"los"]])}
function proefOnder(p){if(!p)return"stel jezelf één vraag";if(p.antwoord)return"je antwoord is klaar";if(p.stop)return"gestopt";return(p.geldig[0]+p.geldig[1])+" van 10 keer"}
function proefBlad(){var p=proefNu();if(p&&!p.stop)subOpen("Proefkonijn","Meer",proefStand);else subOpen("Proefkonijn","Meer",proefMaak,true)}
function veld(n,w,max,plek){var l=mk("label","",n),i=mk("input");i.maxLength=max;i.value=w||"";i.placeholder=plek||"";i.autocomplete="off";l.appendChild(i);return{l:l,i:i}}
function proefMaak(v){var f=mk("form"),q=veld("Wat wil je weten?","",60,"bv. wanneer spuit ik?"),a=veld("Optie 1","",24,"bv. 10 min ervoor"),b=veld("Optie 2","",24,"bv. 20 min ervoor"),r=mk("div","twee klein"),l=mk("label","","Bij welke maaltijd?"),s=mk("select"),k=mk("button","","Start de proef"),e=mk("p","fout");f.noValidate=true;e.hidden=true;e.setAttribute("role","alert");["Ontbijt","Middageten","Avondeten"].forEach(function(o){s.appendChild(new Option(o,o.toLowerCase()))});l.appendChild(s);r.appendChild(a.l);r.appendChild(b.l);k.type="submit";
 [q.l,r,l,mk("p","recent","Spreek de opties af met je diabetesteam."),e,k,mk("small","","De app loot elke dag een optie. Jij bevestigt wat je echt deed, en dat telt. Na 10 geldige keren krijg je het antwoord. Een keer telt niet als je onder 100 startte, een hypo had in de 6 uur ervoor, of rond sport.")].forEach(function(x){f.appendChild(x)});v.appendChild(f);
 f.addEventListener("submit",function(ev){ev.preventDefault();var w=[q.i,a.i,b.i].map(function(i){return schoon(i.value).replace(/~/g," ")}),t=!w[0]?"Vul je vraag in.":!w[1]||!w[2]?"Vul beide opties in.":w[1].toLowerCase()===w[2].toLowerCase()?"Kies twee verschillende opties.":"";e.textContent=t;e.hidden=!t;if(t)return;
  if(!/[?.!]$/.test(w[0]))w[0]+="?";A.voegToe([regel(Math.floor(nu()),"Proef","start "+w.join("~")+"~"+s.value)],"Proef gestart: "+w[0]).then(function(r){subTerug();A.bewaard(r,"Proef gestart.")})})}
function proefStand(v){var p=proefNu();if(!p){proefMaak(v);return}var a=p.antwoord,n=p.geldig[0]+p.geldig[1],st=function(t,f){return knop(t,"tweede",f)};
 if(!a){v.appendChild(mk("p","zin",p.vraag));v.appendChild(mk("p","",n+" van 10 geldige keren: "+p.geldig[0]+" keer "+p.opties[0]+", "+p.geldig[1]+" keer "+p.opties[1]+"."+(n>=10?" Van elke optie zijn er minstens 4 nodig.":"")));v.appendChild(mk("small","","Het antwoord komt pas na 10 keer, anders beslist het toeval."));
  var z=false,b=st("Stop de proef",function(){if(!z){z=true;b.textContent="Zeker? Tik nog eens om te stoppen";return}antwoord(Math.floor(nu()),"Proef","stop","Proef gestopt").then(subTerug)});v.appendChild(b);return}
 v.appendChild(mk("p","zin",a.duidelijk?HOOFD(p.opties[2-a.hoger])+" gaf een lagere piek: gemiddeld "+a.verschil+" lager.":"Geen duidelijk verschil."));v.appendChild(mk("small","zinonder",p.vraag+" "+n+" geldige keren."));
 var lo=Math.min(a.spreiding[0][0],a.spreiding[1][0]),hi=Math.max(a.spreiding[0][1],a.spreiding[1][1]),X=function(w){return(12+(w-lo)/Math.max(1,hi-lo)*326).toFixed(1)},h='<svg viewBox="0 0 350 122" font-size="13" role="img" aria-label="Hoogste glucose per keer">';
 [0,1].forEach(function(i){var y=34+i*50;h+='<line x1="'+X(a.spreiding[i][0])+'" x2="'+X(a.spreiding[i][1])+'" y1="'+y+'" y2="'+y+'" stroke="var(--b2)" stroke-width="3"/>'+a.waarden[i].map(function(w){return'<circle cx="'+X(w)+'" cy="'+y+'" r="6" fill="var(--a)"/>'}).join("")});var g=mk("div");g.innerHTML=h+'<text x="12" y="118" fill="var(--z)">'+lo+'</text><text x="338" y="118" text-anchor="end" fill="var(--z)">'+hi+'</text></svg>';
 // namen van opties zijn vrije tekst: nooit als opmaak invoegen
 [0,1].forEach(function(i){var t=document.createElementNS("http://www.w3.org/2000/svg","text");t.setAttribute("x",0);t.setAttribute("y",16+i*50);t.setAttribute("fill","var(--t)");t.textContent=p.opties[i];g.firstChild.appendChild(t)});v.appendChild(g);
 var t=mk("table"),r=function(l,k){var tr=mk("tr");l.forEach(function(c){tr.appendChild(mk(k||"td","",String(c)))});t.appendChild(tr)};r(["",p.opties[0],p.opties[1]],"th");r(["Hoogste, midden",a.midden[0],a.midden[1]]);r(["Van laag tot hoog",a.spreiding[0].join("–"),a.spreiding[1].join("–")]);r(["Onder 70",a.laag[0]+" van "+p.geldig[0],a.laag[1]+" van "+p.geldig[1]]);v.appendChild(t);
 v.appendChild(mk("small","","Bespreek het met je diabetesteam voor je iets verandert."));v.appendChild(knop("Nieuwe proef","breedk",function(){subOpen("Proefkonijn","Meer",proefMaak,true)}))}
// ---- Vraag het je data: alles wordt hier op je iPhone geteld ----
var VR={wat:"laag",wanneer:"nacht",sport:"",start:"gelijk"};
// begin vraag
// l: rijen van extra.py. Geeft {n, ja, l: [[begin, startglucose, waarde, telt mee]]}, nieuwste eerst.
function telVraag(l,q){var i={tijdens:3,na:4,nacht:5}[q.wanneer],B={onder:[0,119],midden:[120,180],boven:[181,999]}[q.start],uit=[];
 l.forEach(function(r){var v=r[i];if(r[0]!==q.sport||!v||B&&(r[2]===null||r[2]<B[0]||r[2]>B[1]))return;var ja=q.wat==="laag"?v[0]<70:q.wat==="hoog"?v[1]>180:v[0]>=70&&v[1]<=180;uit.push([r[1],r[2],q.wat==="laag"?v[0]:q.wat==="hoog"?v[1]:v[0]<70?v[0]:v[1],ja])});
 return{n:uit.length,ja:uit.filter(function(x){return x[3]}).length,l:uit}}
// einde vraag
function vraagBlad(v){var l=data().rijen||[],S=[];l.forEach(function(r){if(S.indexOf(r[0])<0&&r[0]!=="Zonder sport")S.push(r[0])});S.sort();S.push("Zonder sport");if(S.indexOf(VR.sport)<0)VR.sport=S[0];var zonder=VR.sport==="Zonder sport";if(zonder)VR.wanneer="nacht";
 var p=mk("p","zinkeuze"),kies=function(naam,opt,label){var s=mk("select");s.setAttribute("aria-label",label);opt.forEach(function(o){s.appendChild(new Option(o[1],o[0]))});s.value=VR[naam];s.addEventListener("change",function(){VR[naam]=s.value;s.blur();subVul()});p.appendChild(s)},t=function(x){p.appendChild(document.createTextNode(x))};
 t("Hoe vaak ging ik ");kies("wat",[["laag","laag"],["hoog","hoog"],["bereik","niet uit bereik"]],"Laag, hoog of in bereik");t(" ");kies("wanneer",zonder?[["nacht","in de nacht"]]:[["tijdens","tijdens"],["na","tot 6 uur na"],["nacht","in de nacht na"]],"Wanneer");t(" ");kies("sport",S.map(function(s){return[s,s==="Zonder sport"?"zonder sport":s.toLowerCase()]}),"Welke sport");t(", als ik startte ");kies("start",[["gelijk","om het even waar"],["onder","onder 120"],["midden","tussen 120 en 180"],["boven","boven 180"]],"Startglucose");t("?");v.appendChild(p);
 var r=telVraag(l,VR);if(!r.n){v.appendChild(mk("p","groot2","0 keer"));v.appendChild(mk("small","","Dit gebeurde nog niet, of er waren te weinig metingen."));return}
 v.appendChild(mk("p","groot2",r.ja+" van "+r.n+" keer"));v.appendChild(mk("small","",r.n<5?"Nog te weinig keren voor een percentage.":Math.round(100*r.ja/r.n)+"%"));
 var m=r.l.slice(0,30).reverse(),h='<svg viewBox="0 0 350 130" role="img" aria-label="Elke keer als een punt" font-size="12">',Y=function(w){return 112-(Math.min(300,Math.max(40,w))-40)/260*100};h+='<rect width="326" y="'+Y(180).toFixed(1)+'" height="'+(Y(70)-Y(180)).toFixed(1)+'" fill="var(--zone)"/><text x="350" y="'+(Y(70)+4).toFixed(1)+'" text-anchor="end" fill="var(--z)">70</text><text x="350" y="'+(Y(180)+4).toFixed(1)+'" text-anchor="end" fill="var(--z)">180</text>';
 m.forEach(function(x,i){h+='<circle cx="'+(m.length<2?163:12+i*302/(m.length-1)).toFixed(1)+'" cy="'+Y(x[2]).toFixed(1)+'" r="5" fill="'+(x[2]<70?"var(--ro)":x[2]>180?"var(--ge)":"var(--gr)")+'"/>'});var g=mk("div","vgraf");g.innerHTML=h+"</svg>";v.appendChild(g);
 r.l.slice(0,60).forEach(function(x){v.appendChild(A.prij(dm(x[0]),"start "+(x[1]===null?"onbekend":x[1])+", "+(VR.wat==="laag"?"laagste":VR.wat==="hoog"?"hoogste":"verste punt"),String(x[2]),"mid"+(x[2]<70?" laag":"")))});
 v.appendChild(mk("small","uitvoet","Alles wordt op je iPhone geteld. Wat samen voorkomt, is daarom nog geen oorzaak."+(zonder?" Start is hier je glucose om middernacht.":"")))}
// ---- Consult: je overzicht, als pdf te delen, en je vragen ----
function mijnVragen(){var l=(data().vragen||[]).slice();net("Vraag").forEach(function(x){l=l.filter(function(y){return y[0]!==x[0]});var w=x[1];if(w.indexOf("open ")===0||w.indexOf("af ")===0)l.push([x[0],w.slice(w.indexOf(" ")+1),w.indexOf("af ")===0])});return l.sort(function(a,b){return a[2]-b[2]||a[0]-b[0]})}
function consultBlad(v){var c=data().consult;if(!c){v.appendChild(mk("p","","Je overzicht is nog niet beschikbaar."));return}var z=c.cijfers;
 if(z){v.appendChild(A.prij("In bereik","laatste 14 dagen, richtlijn meer dan 70%",z[0]+"%"));v.appendChild(A.prij("Onder 70","richtlijn minder dan 4%",komma(z[1])+"%"));v.appendChild(A.prij("Gemiddelde","GMI "+komma(z[3])+"%",String(z[2])))}
 v.appendChild(uitklap("verslag","Toon het hele overzicht","",function(d){var o=mk("div","verslag");o.innerHTML=c.html;d.appendChild(o)}));
 var b=knop("Deel als pdf","breedk",async function(){b.disabled=true;try{await laad("pdf.js","Overzicht");var B=A.pdf(c.html,mijnVragen().filter(function(q){return!q[2]}).map(function(q){return q[1]})),f=new File([B],"Overzicht diabetesteam.pdf",{type:"application/pdf"});
   if(navigator.canShare&&navigator.canShare({files:[f]}))await navigator.share({files:[f]});else{var a=mk("a");a.href=URL.createObjectURL(f);a.download=f.name;a.click();setTimeout(function(){URL.revokeObjectURL(a.href)},6e4)}}catch(e){if(!e||e.name!=="AbortError")A.zeg("De pdf delen lukte niet.")}b.disabled=false});v.appendChild(b);
 v.appendChild(mk("h2","","Vragen voor mijn diabetesteam"));var u=mk("div");mijnVragen().forEach(function(q){var r=mk("label","vink vr"),i=mk("input"),s=mk("span",q[2]?"af":"",q[1]),w=knop("×","weg",function(e){e.preventDefault();zetVraag(q,"weg","Vraag gewist")});i.type="checkbox";i.checked=q[2];i.addEventListener("change",function(){zetVraag(q,(i.checked?"af ":"open ")+q[1],i.checked?"Vraag afgevinkt":"Vraag weer open")});w.setAttribute("aria-label","Wis: "+q[1]);r.appendChild(i);r.appendChild(s);r.appendChild(w);u.appendChild(r)});v.appendChild(u);
 var f=mk("form"),n=mk("input");n.placeholder="Typ of spreek een vraag in";n.maxLength=200;n.setAttribute("aria-label","Nieuwe vraag");f.className="nieuwv";f.appendChild(n);f.appendChild(mk("button","","Voeg toe"));f.addEventListener("submit",function(e){e.preventDefault();var t=schoon(n.value);if(!t)return;n.value="";n.blur();A.voegToe([regel(Math.floor(nu()),"Vraag","open "+t)],"Vraag: "+t).then(subVul)});v.appendChild(f)}
function zetVraag(q,w,t){A.voegToe([regel(q[0],"Vraag",w)],t).then(subVul)}
// ---- Suiker Wrapped: kaarten om door te vegen ----
var KL=["#1f5fae","#1d7a3c","#6a3f9c","#a8461f","#17706f","#8c2f5c","#3a4fa3","#5b6b1e"];
function wrapped(){var w=data().wrapped;if(!w)return;var o=mk("div","wrap"),r=mk("div","wrail"),s=mk("div","wst"),x=knop("Sluit","wsluit",function(){o.remove();document.body.style.overflow=""});o.setAttribute("role","dialog");o.setAttribute("aria-label","Suiker Wrapped, "+w.maand);
 w.kaarten.forEach(function(k,i){s.appendChild(mk("i",i?"":"a"));var c=mk("section");c.style.background=KL[i%KL.length];c.appendChild(mk("p","",k[0]));c.appendChild(mk("b",k[1].length>6?"lang":"",k[1]));c.appendChild(mk("p","",k[2]));var e=k[3];
  if(e&&e.staven){var n=e.staven.length,h='<svg viewBox="0 0 338 130" aria-hidden="true">',d=mk("div","wg");e.staven.forEach(function(y,j){h+='<rect x="'+(j*338/n+1.5).toFixed(1)+'" width="'+(338/n-3).toFixed(1)+'" y="'+(130-y[1]*1.3).toFixed(1)+'" height="'+(y[1]*1.3).toFixed(1)+'" fill="'+(e.wit.indexOf(y[0])>=0?"#fff":"#ffffff66")+'"/>'});d.innerHTML=h+"</svg>";c.appendChild(d)}
  if(e&&e.rijen){var t=mk("div","wr");e.rijen.forEach(function(y){var q=mk("div");y.forEach(function(z){q.appendChild(mk("span","",z))});t.appendChild(q)});c.appendChild(t)}r.appendChild(c)});
 r.addEventListener("scroll",function(){var n=Math.round(r.scrollLeft/r.clientWidth);Array.prototype.forEach.call(s.children,function(e,i){e.className=i<=n?"a":""})},{passive:true});
 r.addEventListener("click",function(e){r.scrollBy({left:(e.clientX<innerWidth/3?-1:1)*r.clientWidth,behavior:"smooth"})});o.appendChild(r);o.appendChild(s);o.appendChild(x);document.body.appendChild(o);document.body.style.overflow="hidden";x.focus()}
// ---- Onder Inzicht ----
function inzicht(){var v=$("extrainzicht");if(!v)return;v.textContent="";v.hidden=!A.klaar();if(v.hidden)return;var w=data().wrapped;
 v.appendChild(rijNaar("Vraag het je data","",function(){subOpen("Vraag het je data","Inzicht",vraagBlad)}));if(w)v.appendChild(rijNaar("Suiker Wrapped",w.maand+" staat klaar",wrapped));v.appendChild(rijNaar("Prikplekken","",function(){subOpen("Prikplekken","Inzicht",prikInzicht)}))}
// ---- Onder Meer ----
function rijMeer(){var v=$("extrameer");if(!v)return;v.hidden=!A.klaar();if(v.hidden)return;v.textContent="";var m=data().mentalist,q=mijnVragen().filter(function(x){return!x[2]}).length;
 v.appendChild(rijNaar("Diabetesteam",q?q+(q===1?" open vraag":" open vragen"):"",function(){subOpen("Diabetesteam","Meer",consultBlad)}));
 v.appendChild(rijNaar("Proefkonijn",proefOnder(proefNu()),proefBlad));
 v.appendChild(rijNaar("De Mentalist",m&&m.keer?m.juist+" van "+m.keer+" juist geraden":"nog te weinig keren",function(){subOpen("De Mentalist","Meer",mentalistMeer)}))}
return{
 // onderaan de tegels op Nu
 nu:function(v,s){var e=momenten("nu",s);if(e)v.appendChild(e)},
 eten:function(s){zet($("eetmom"),momenten("eten",s))},
 mentalist:mentalist,vraag:vraag,prik:prik,plaatsRegel:plaatsRegel,plaatsLeeg:plaatsLeeg,indelen:indelen,weer:weer,subDicht:subDicht,meer:function(){rijMeer();inzicht();kaartTonen();subVernieuw()},scanStop:scanStop}};
