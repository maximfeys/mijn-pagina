"use strict";
// Het trainingsplan en de regels waarmee het zich aanpast. Geen scherm en geen netwerk: zo is alles te testen.
var Plan=(function(){
// soort: r rustig, l lang, s rustig met versnellingen, f speelse loop, d drempel [aantal, minuten], t marathontempo [aantal, km], h halve marathon, m marathon
// een lange loop kan een stuk op marathontempo hebben: {mp: km, n: blokken}
var W=[
["2026-12-21",[[2,"r",5],[6,"l",11]]],
["2026-12-28",[[1,"r",4],[3,"r",4],[6,"l",11]]],
["2027-01-04",[[1,"r",4],[3,"s",5,4],[6,"l",12.5]]],
["2027-01-11",[[1,"r",5],[3,"f",6,6],[6,"l",14]]],
["2027-01-18",[[1,"r",5],[3,"s",5,6],[6,"l",10]],"rust"],
["2027-01-25",[[1,"r",5],[3,"d",7,[4,4]],[6,"l",16]]],
["2027-02-01",[[1,"r",5],[4,"r",5]],"reis"],
["2027-02-08",[[1,"r",6],[3,"d",8,[4,5]],[6,"l",18]]],
["2027-02-15",[[1,"r",6],[3,"t",10,[4,1.5]],[6,"l",20.5,{mp:5,n:1}]]],
["2027-02-22",[[1,"r",6],[6,"l",23]]],
["2027-03-01",[[1,"r",7],[3,"s",7,6],[6,"l",26]],"piek"],
["2027-03-08",[[1,"r",7],[3,"d",9,[4,6]],[6,"l",17,{mp:8,n:2}]],"rust"],
["2027-03-15",[[1,"r",6],[3,"s",4,4],[6,"h",21.1]],"race"],
["2027-03-22",[[1,"r",5],[3,"r",6],[6,"l",21,{mp:10,n:2}]],"rust"],
["2027-03-29",[[1,"r",5],[3,"d",6,[3,5]],[6,"l",12,{mp:4,n:1}]],"rust"],
["2027-04-05",[[1,"r",5],[3,"s",4,3],[6,"m",42.2]],"race"]];
// Hartslag per soort training. Op de fiets liggen de grenzen iets lager.
var HS={rustig:"onder 160",tempo:"165–176",drempel:"178–187",fiets:{rustig:"130–150",tempo:"155–170",drempel:"170–185"}};
// Examens, verdediging en reis. Lopen die daar te dicht bij staan, schuiven vanzelf op, tot je ze zelf verzet.
var AGENDA={"2027-01-04":"Examen","2027-01-09":"Examen","2027-01-13":"Examen","2027-01-19":"Examen","2027-01-25":"Examen","2027-01-28":"Verdediging"},REIS=["2027-02-01","2027-02-07"],
 SCHUIF={"2027-01-03":"2027-01-02","2027-01-19":"2027-01-20","2027-01-24":"2027-01-23","2027-01-28":"2027-01-29"},VALTWEG={"2027-01-21":true};
var START="2026-12-21",RACE="2027-04-11",STARTUUR="2027-04-11T10:00:00+02:00";
var DAG=["ma","di","wo","do","vr","za","zo"];
function dt(d){return new Date(d+"T12:00:00Z")}
function plus(d,n){var x=dt(d);x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)}
function tussen(a,b){return Math.round((dt(b)-dt(a))/864e5)}
function weekdag(d){return(dt(d).getUTCDay()+6)%7}
function maandag(d){return plus(d,-weekdag(d))}
function kort(d){return DAG[weekdag(d)]+" "+(+d.slice(8))}
function datum(d){return(+d.slice(8))+"/"+(+d.slice(5,7))}
function komma(x){return String(Math.round(x*10)/10).replace(".",",")}
function half(x){return Math.round(x*2)/2}
function naam(t){var k=komma(t.km)+" km";return t.soort==="l"?"Lange loop "+k+(t.x&&t.x.mp?" met "+komma(t.x.mp)+" km tempo":""):t.soort==="d"?"Drempel "+t.x[0]+" x "+t.x[1]+" min":t.soort==="s"?"Rustig "+k+" + "+t.x+" versnellingen":t.soort==="f"?"Speelse loop "+k:
 t.soort==="t"?"Marathontempo "+t.x[0]+" x "+komma(t.x[1])+" km":t.soort==="h"?"Halve marathon Gent":t.soort==="m"?"Marathon Hannover":"Rustig "+k}
// Dezelfde training op de fiets, even zwaar voor je conditie: 8 minuten per kilometer rustig lopen, en blokken die wat langer duren omdat je hartslag op de fiets lager blijft.
// hoe: "f" alles op de fiets, "d" een lange loop die je korter loopt en op de fiets afmaakt. blok: [aantal, minuten, soort]
function vijf(x){return Math.max(5,Math.round(x/5)*5)}
function fietsen(t,hoe){var x=t.x,b=null,min,loop=0;
 if(t.soort==="l"){loop=hoe==="d"?Math.round(t.km*.6):0;min=vijf(8*(t.km-loop));
  if(x&&x.mp){var m=Math.round(6*x.mp/x.n),past=Math.floor((min-15)/x.n/5)*5;b=[x.n,loop?Math.min(m,past):m,"tempo"]}}
 else if(t.soort==="d"){b=[x[0],x[1]+1,"drempel"];min=5*Math.ceil((15+b[0]*b[1]+3*(b[0]-1))/5)}
 else if(t.soort==="t"){b=[x[0],Math.round(6*x[1]),"tempo"];min=5*Math.ceil((20+b[0]*b[1]+3*(b[0]-1))/5)}
 else{min=vijf(8*t.km);if(t.soort==="f")b=[x,1,"vlot"];if(t.soort==="s")b=[x,0,"snel"]}
 return{min:min,loop:loop,blok:b}}
function uurmin(q){return q<60?q+" min":Math.floor(q/60)+"u"+("0"+q%60).slice(-2)}
function naamFiets(t,hoe){var f=fietsen(t,hoe),b=f.blok;return t.soort==="l"?(f.loop?"Lange loop "+f.loop+" km + "+uurmin(f.min)+" fiets":"Lange rit "+uurmin(f.min)+(b?" met tempo":"")):
 t.soort==="d"?"Drempel op de fiets "+b[0]+" x "+b[1]+" min":t.soort==="t"?"Marathontempo op de fiets "+b[0]+" x "+b[1]+" min":(t.soort==="f"?"Speelse rit ":"Rustige rit ")+uurmin(f.min)}
// Laatste keuze per onderwerp, uit de server en van dit toestel samen.
function keuzes(lijst){var m={};lijst.forEach(function(e){if(!m[e.k]||m[e.k].op<=e.op)m[e.k]=e});return m}
function w(m,k){return m[k]?m[k].w:undefined}
function runDag(r){return r.dag}
// Het plan met jouw verplaatsingen en aanpassingen, en welke loop bij welke training hoort.
// act: andere sporten, om een training op de fiets te herkennen.
function maak(m,runs,act){var l=[];
 W.forEach(function(q){q[1].forEach(function(t){var id=plus(q[0],t[0]),p=w(m,"pas:"+id)||null;
  var o={id:id,week:q[0],soort:t[1],km:t[2],x:t[3],type:q[2]||"",dag:w(m,"dag:"+id)||SCHUIF[id]||id,weg:w(m,"weg:"+id)===undefined?!!VALTWEG[id]:!!w(m,"weg:"+id),run:null};
  if(p){o.eerst=naam(o);o.km=p.km;if(p.soort)o.soort=p.soort;if(p.x!==undefined)o.x=p.x}
  o.naam=naam(o);var f=w(m,"fiets:"+id);
  if(f&&!/[hm]/.test(o.soort)&&(f!=="d"||o.soort==="l")){o.lopen={km:o.km,naam:o.naam};o.rit=fietsen(o,f);o.naam=naamFiets(o,f);o.fiets=f;o.km=o.rit.loop}
  l.push(o)})});
 l.sort(function(a,b){return a.dag<b.dag?-1:a.dag>b.dag?1:0});
 runs.filter(function(r){return r.dag>=START}).slice().sort(function(a,b){return a.start-b.start}).forEach(function(r){
  // stond de training op de fiets en liep je toch, dan telt ze die dag als loop
  var k=l.filter(function(t){return!t.run&&(t.fiets!=="f"||t.dag===r.dag)&&r.km>=.6*(t.fiets==="f"?t.lopen.km:t.km)&&(t.dag===r.dag||maandag(r.dag)===t.week||maandag(r.dag)===maandag(t.dag))});
  k.sort(function(a,b){var s=function(t){return(t.dag===r.dag?-100:0)+(t.weg?50:0)+Math.abs(t.km-r.km)+Math.abs(tussen(t.dag,r.dag))};return s(a)-s(b)});
  if(k[0]){k[0].run=r;k[0].weg=false;if(k[0].fiets==="f"){k[0].km=k[0].lopen.km;k[0].naam=k[0].lopen.naam;k[0].fiets=null}}});
 // op de fiets gedaan: een rit van die dag die lang genoeg was, of zelf afgevinkt
 l.forEach(function(t){if(t.fiets!=="f"||t.run)return;var a=(act||[]).filter(function(a){return/^(Fietsen|Crosstrainer)$/.test(a.sport)&&a.dag===t.dag&&a.min>=.6*t.rit.min})[0];
  t.klaar=a||(w(m,"gedaan:"+t.id)?{dag:t.dag,min:t.rit.min,zelf:true}:null)});
 return l}
function gedaan(t){return!!(t.run||t.klaar)}
// Een loop die alleen het horloge kent, krijgt voorlopig de afstand van de training van die dag, anders een schatting uit de duur.
// Komt dezelfde loop later uit Intervals, dan blijft wat je bij de voorlopige invulde staan.
function voorlopig(m,runs,perKm){
 Object.keys(m).forEach(function(s){var x=/^(rol|onderweg):horloge-(\d+)$/.exec(s);if(!x)return;var r=runs.filter(function(q){return!q.voorlopig&&Math.abs(q.start-x[2])<1800})[0];if(r&&!m[x[1]+":"+r.id])m[x[1]+":"+r.id]=m[s]});
 if(!runs.some(function(r){return r.voorlopig}))return runs;
 var p=maak(m,runs.filter(function(r){return!r.voorlopig}));
 return runs.map(function(r){if(!r.voorlopig)return r;var s=Math.round(10*r.sec/perKm)/10,t=p.filter(function(t){return!t.run&&t.dag===r.dag&&s>=.6*t.km&&s<=1.6*t.km})[0];r.km=t?t.km:s;return r})}
function weken(plan,runs,vandaag){return W.map(function(q){var ts=plan.filter(function(t){return t.week===q[0]}),tel=ts.filter(function(t){return!t.weg}),af=tel.filter(gedaan).length,
  eind=plus(q[0],7),km=runs.filter(function(r){return r.dag>=q[0]&&r.dag<eind}).reduce(function(s,r){return s+r.km},0),voorbij=vandaag>=eind;
  return{ma:q[0],type:q[2]||"",ts:ts,af:af,moet:tel.length,km:km,plan:tel.reduce(function(s,t){return s+t.km},0),lang:tel.reduce(function(s,t){return Math.max(s,t.km)},0),
   voorbij:voorbij,nu:vandaag>=q[0]&&!voorbij,klaar:tel.length?af===tel.length||voorbij&&q[2]==="reis":voorbij}})}
// Twee keer per week kracht, zo ver mogelijk van je lopen: niet de dag voor een loop en nooit op een loopdag.
function kine(plan,m,ma,vandaag){var ld={};plan.forEach(function(t){if(!t.weg)ld[t.run?t.run.dag:t.dag]=t});
 var af=[0,1].map(function(n){return w(m,"kine:"+ma+":"+n)||null}),vrij=[];
 function straf(d){var a=ld[plus(d,1)],s=AGENDA[d]?9:0;if(ld[d])s+=9;if(a)s+=/[ldthm]/.test(a.soort)?4:2;if(ld[plus(d,-1)])s+=1;return s}
 for(var i=0;i<7;i++){var d=plus(ma,i);if(d>=vandaag)vrij.push(d)}
 var uit=af.map(function(d,n){return{n:n,dag:d,af:!!d}});
 uit.forEach(function(u){if(u.af)return;var bezet=uit.filter(function(x){return x.dag}).map(function(x){return x.dag});
  var k=vrij.filter(function(d){return straf(d)<9&&bezet.every(function(b){return Math.abs(tussen(b,d))>=2})}).sort(function(a,b){return straf(a)-straf(b)||(a<b?-1:1)});
  u.dag=k[0]||null});
 return uit.filter(function(u){return u.dag}).sort(function(a,b){return a.dag<b.dag?-1:1})}
var GEVOEL=["Leeg","Moe","Gaat","Goed","Top"];
// Herstelscore: gevoel weegt het zwaarst; wat nog niet binnen is, valt weg.
function herstel(h,m,vandaag){var g=w(m,"gevoel:"+vandaag),d=[],z=h&&h.dag===vandaag?h:null;
 d.push(["gevoel","Gevoel",g===undefined?null:GEVOEL[g],40,g===undefined?null:g*25]);
 var t=h&&tussen(h.dag,vandaag)<=1?h:null;
 d.push(["hrv","HRV",t&&t.hrv?t.hrv.week+" ms, gewoonlijk "+t.hrv.basis:null,20,t&&t.hrv?t.hrv.score:null]);
 d.push(["pols","Rustpols",t&&t.pols?t.pols.week+", gewoonlijk "+t.pols.basis:null,15,t&&t.pols?t.pols.score:null]);
 d.push(["slaap","Slaap",z&&z.slaap?Math.floor(z.slaap.sec/3600)+" u "+String(Math.floor(z.slaap.sec%3600/60)).padStart(2,"0"):null,15,z&&z.slaap?z.slaap.score:null]);
 d.push(["last","Belasting",z&&z.last?z.last.nu+" punten in 2 dagen":null,10,z&&z.last?z.last.score:null]);
 var b=d.filter(function(x){return x[4]!==null}),g2=b.reduce(function(s,x){return s+x[3]},0);
 return{deel:d,voorlopig:g===undefined,score:g2<(g===undefined?35:55)?null:Math.round(b.reduce(function(s,x){return s+x[3]*x[4]},0)/g2)}}
// Per dag een waarde, nieuwste eerst. Bij je schenen telt het slechtste van 's ochtends en na het lopen.
function reeks(m,soort,vandaag,n){var u=[];for(var i=0;i<n;i++){var d=plus(vandaag,-i),v=w(m,soort+":"+d),na=soort==="scheen"?w(m,"scheenloop:"+d):undefined;if(na!==undefined)v=v===undefined?na:Math.max(v,na);if(v!==undefined)u.push(v)}return u}
// Welke vragen staan nog open? 's Ochtends, elke dag: gevoel en schenen. Na een loop, hoogstens 3 dagen: je schenen tijdens het lopen.
function vragen(m,lopen,vandaag){var r=lopen[0];return{ochtend:["gevoel","scheen"].filter(function(s){return w(m,s+":"+vandaag)===undefined}),gelopen:!!r&&r.dag===vandaag,loop:r&&tussen(r.dag,vandaag)<=3&&w(m,"scheenloop:"+r.dag)===undefined?r:null}}
// Wat staat er op de kaart bovenaan Plan? t: de eerste training die nog moet, of null. vragen: [soort, dag, titel], enkel wat nog openstaat.
function kaart(m,plan,lopen,vandaag){var t=plan.filter(function(x){return!gedaan(x)&&!x.weg&&x.dag>=vandaag}).sort(function(a,b){return a.dag<b.dag?-1:1})[0]||null,V=vragen(m,lopen,vandaag),l=[];
 if(V.ochtend.indexOf("gevoel")>=0)l.push(["gevoel",vandaag,"Hoe voel je je?"]);
 if(V.loop)l.push(["scheenloop",V.loop.dag,"Je schenen bij je loop van "+(V.loop.dag===vandaag?"vandaag":["maandag","dinsdag","woensdag","donderdag","vrijdag","zaterdag","zondag"][weekdag(V.loop.dag)])]);
 if(V.ochtend.indexOf("scheen")>=0)l.push(["scheen",vandaag,V.loop?"Je schenen nu":"Je schenen"]);
 return{t:t,over:t?tussen(vandaag,t.dag):null,vragen:l}}
function gem(l){return l.length?l.reduce(function(a,b){return a+b},0)/l.length:null}
// Maandag en donderdag: zwaarder, gelijk of lichter. Zwaarder alleen als alles goed zit.
function sturen(data,m,plan,vandaag){var wd=weekdag(vandaag),op=plus(vandaag,wd>=3?3-wd:-wd),tot=plus(op,wd>=3?4:3),s=[],h=data.herstel||{},
 // gemiddeld tempo, gewogen naar de tijd in zone 2; minder dan een kwartier zegt te weinig
 z=function(a,b){var t=0,d=0;data.lopen.forEach(function(r){if(r.z2&&r.dag>plus(vandaag,-b)&&r.dag<=plus(vandaag,-a)){t+=r.z2.min;d+=r.z2.min/r.z2.tempo}});return t>=15?t/d:null},
 nu=z(0,14),vroeger=z(14,49),g=reeks(m,"gevoel",vandaag,7),sc=reeks(m,"scheen",vandaag,14),pijn=reeks(m,"scheen",vandaag,4).indexOf(2)>=0,u=data.lopen.filter(function(r){return r.verschil!==undefined&&r.km>=10&&r.dag>plus(vandaag,-14)})[0];
 // oordeel: 1 goed, 0 gewoon, -1 slecht, null te weinig gegevens
 s.push(["Tempo in zone 2",nu?tempo(nu)+" per km"+(vroeger?", was "+tempo(vroeger):""):"nog te kort gelopen",nu&&vroeger?(nu<=vroeger-4?1:nu>=vroeger+8?-1:0):null]);
 s.push(["HRV en rustpols",h.hrv&&h.pols?"7 dagen tegenover 4 weken":"te weinig nachten gemeten",h.hrv&&h.pols?(h.hrv.z<-.5||h.pols.z>.5?-1:1):null]);
 s.push(["Gevoel",g.length>=3?"gemiddeld "+GEVOEL[Math.round(gem(g))].toLowerCase():g.length+" van 3 dagen ingevuld",g.length>=3?(gem(g)>=2.5?1:gem(g)<1.5?-1:0):null]);
 s.push(["Schenen",pijn?"pijn":sc.length>=4?(sc.some(Boolean)?"beetje gevoel":"niets"):sc.length+" van 4 dagen ingevuld",pijn?-1:sc.length>=4?(sc.some(Boolean)?0:1):null]);
 s.push(["Einde lange loop",u?komma(Math.max(0,u.verschil))+"% trager dan het begin":"nog geen lange loop",u?(u.verschil<=6?1:u.verschil>12?-1:0):null]);
 var slecht=s.filter(function(x){return x[2]===-1}).length,r={op:op,id:"stuur:"+op,seinen:s,wat:"gelijk",doe:[]},
  open=plan.filter(function(t){return!t.run&&!t.weg&&!t.eerst&&!t.fiets&&t.dag>=vandaag&&t.dag<tot&&/[rlsfdt]/.test(t.soort)});
 if(op<"2026-12-28")return r;
 if(pijn||slecht>=2){r.doe=open.map(function(t){return[t,licht(t)]});if(r.doe.length)r.wat="lichter"}
 else if(s.every(function(x){return x[2]===1})){var l=open.filter(function(t){return t.soort==="l"&&!t.type})[0];if(l){r.doe=[[l,{km:l.km+Math.max(.5,Math.min(1,half(l.km*.05)))}]];r.wat="zwaarder"}}
 return r}
function snel(t){return t.soort==="d"||t.soort==="t"||t.soort==="l"&&!!(t.x&&t.x.mp)}
// Lichtere versie: een kwart korter en zonder snel stuk.
function licht(t,alles){var p={km:Math.max(3,half(t.km*.75))};if(t.soort==="l")p.x=null;else if(alles||snel(t))p.soort="r";return p}
// Marathontempo in sec per km: 3u30, tot je halve marathon zegt dat het rustiger moet.
function marathontempo(plan){var h=plan.filter(function(t){return t.soort==="h"&&t.run&&t.run.km>=20.5&&t.run.km<=22})[0];return h?Math.max(299,Math.round(h.run.sec/h.run.km*21.0975*2.145/42.195)):299}
function tempo(s){s=Math.round(s);return Math.floor(s/60)+":"+String(s%60).padStart(2,"0")}
function pasNaam(t,p){return naam({soort:p.soort||t.soort,km:p.km,x:p.x!==undefined?p.x:t.x})}
// Hoogstens een voorstel tegelijk, het belangrijkste eerst. Jij beslist altijd.
function voorstel(data,m,plan,vandaag){var l=[],open=plan.filter(function(t){return!gedaan(t)&&!t.weg&&t.dag>=vandaag}),eerst=open[0],klaar=function(id){return w(m,"voorstel:"+id)!==undefined};
 function zet(id,kop,oud,uitleg,ev,houd){if(!klaar(id))l.push({id:id,kop:kop,oud:oud,uitleg:uitleg,ev:ev,houd:houd||"Hou het zoals het was"})}
 function pas(t,p){return{k:"pas:"+t.id,w:p}}
 function opFiets(id,t,hoe,uitleg){zet(id,naamFiets(t,hoe),t.naam,uitleg,[{k:"fiets:"+t.id,w:hoe}],"Toch lopen")}
 if(!eerst)return null;
 var dagen=tussen(vandaag,eerst.dag),pijn=reeks(m,"scheen",vandaag,2)[0]===2,keer=reeks(m,"scheen",vandaag,7).filter(function(x){return x===2}).length;
 if(pijn&&dagen<=2&&eerst.fiets!=="f"){var hulp=keer>=3?"Al "+keer+" keer pijn deze week. Bel je kiné.":"Je schenen deden pijn. Doet fietsen ook pijn, rust dan.";
  if(/[hm]/.test(eerst.soort))zet("pijn:"+eerst.id,"Niet lopen",eerst.naam,hulp,[{k:"weg:"+eerst.id,w:true}],"Toch lopen");else opFiets("pijn:"+eerst.id,eerst.fiets?Object.assign({},eerst,eerst.lopen):eerst,"f",hulp)}
 var hs=herstel(data.herstel,m,vandaag),h=hs.voorlopig?null:hs.score; // zonder je gevoel past de app niets aan
 if(h!==null&&h<60&&dagen===0&&/[rlsfdt]/.test(eerst.soort)&&!pijn&&!eerst.fiets){
  if(h<35)zet("herstel:"+eerst.id,"Rust",eerst.naam,"Je herstel is "+h+". Inhalen hoeft niet.",[{k:"weg:"+eerst.id,w:true}],"Toch lopen");
  else{var p=licht(eerst,true);zet("herstel:"+eerst.id,pasNaam(eerst,p),eerst.naam,"Je herstel is "+h+". Inhalen hoeft niet.",[pas(eerst,p)])}}
 if(snel(eerst)&&!eerst.fiets&&dagen<=1&&!pijn&&reeks(m,"scheen",vandaag,7).indexOf(2)>=0){var z={km:eerst.km,x:null},zin="Je had deze week pijn aan je schenen.";if(eerst.soort==="l")zet("snel:"+eerst.id,pasNaam(eerst,z),eerst.naam,zin,[pas(eerst,z)]);else opFiets("snel:"+eerst.id,eerst,"f",zin)}
 var padel=(data.act||[]).filter(function(a){return a.sport==="Padel"&&tussen(a.dag,vandaag)<=1&&tussen(a.dag,vandaag)>=0}),min=padel.reduce(function(s,a){return s+a.min},0),hd=padel.length?padel[0].dag:null;
 if(min>=75&&tussen(hd,eerst.dag)<=1&&/[ldt]/.test(eerst.soort)&&!eerst.eerst&&!eerst.fiets){var mor=plus(eerst.dag,1),volg=open[1],kan=!volg||tussen(mor,volg.dag)>=2;
  if(eerst.soort!=="l")opFiets("padel:"+eerst.id,eerst,"f",min+" min padel "+(hd===vandaag?"vandaag":"gisteren")+".");
  else if(kan)zet("padel:"+eerst.id,eerst.naam+" op "+kort(mor),kort(eerst.dag),min+" min padel "+(hd===vandaag?"vandaag":"gisteren")+". Je schenen krijgen een dag extra.",[{k:"dag:"+eerst.id,w:mor}]);
  else opFiets("padel:"+eerst.id,eerst,"d",min+" min padel "+(hd===vandaag?"vandaag":"gisteren")+".")}
 var piek=open.filter(function(t){return t.km>=25&&t.soort==="l"&&!t.fiets})[0];
 if(piek&&tussen(vandaag,piek.dag)<=4){var v=plan.filter(function(t){return t.dag<vandaag||gedaan(t)}).slice(-9),af=v.filter(gedaan).length,sch=reeks(m,"scheen",vandaag,14).indexOf(2)>=0;
  if(sch||af<7)zet("piek:"+piek.id,"Lange loop 20 km",piek.naam,sch?"Je had pijn in de laatste 2 weken.":af+" van je laatste "+v.length+" lopen gedaan.",[pas(piek,{km:20})])}
 var s=sturen(data,m,plan,vandaag);
 if(s.doe.length)zet(s.id,s.wat==="zwaarder"?"Iets meer: "+pasNaam(s.doe[0][0],s.doe[0][1]):"Iets minder tot "+kort(plus(s.op,weekdag(s.op)===3?4:3)),s.wat==="zwaarder"?s.doe[0][0].naam:"",s.wat==="zwaarder"?"Alles zit goed.":s.doe.map(function(x){return kort(x[0].dag)+": "+pasNaam(x[0],x[1])}).join(", "),s.doe.map(function(x){return pas(x[0],x[1])}));
 return l[0]||null}
// Mag een training op deze dag? Geeft een korte opmerking of niets.
function botst(plan,t,d){return plan.some(function(o){return o!==t&&!o.weg&&o.fiets!=="f"&&Math.abs(tussen(o.run?o.run.dag:o.dag,d))<=1})}
return{W:W,AGENDA:AGENDA,REIS:REIS,SCHUIF:SCHUIF,VALTWEG:VALTWEG,START:START,RACE:RACE,STARTUUR:STARTUUR,DAG:DAG,GEVOEL:GEVOEL,plus:plus,tussen:tussen,weekdag:weekdag,maandag:maandag,kort:kort,datum:datum,komma:komma,tempo:tempo,naam:naam,keuzes:keuzes,w:w,maak:maak,voorlopig:voorlopig,weken:weken,kine:kine,herstel:herstel,vragen:vragen,kaart:kaart,sturen:sturen,voorstel:voorstel,botst:botst,snel:snel,marathontempo:marathontempo,HS:HS,fietsen:fietsen,naamFiets:naamFiets,uurmin:uurmin,gedaan:gedaan}})();
if(typeof module!=="undefined")module.exports=Plan;
