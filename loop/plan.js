"use strict";
// Het trainingsplan en de regels waarmee het zich aanpast. Geen scherm en geen netwerk: zo is alles te testen.
var Plan=(function(Z){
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
// Hartslag per soort training, uit zones.js. De nummers zijn die van je Apple Watch.
function van(x){return x[0]+"–"+x[1]}
function grens(s,n){return Z[s].zones[n-1].slice(1,3)}
var HS={rustig:"hoogstens "+grens("lopen",2)[1],tempo:van(Z.lopen.doel),drempel:van(grens("lopen",4)),fiets:{rustig:van(grens("fietsen",2)),tempo:van(grens("fietsen",3)),drempel:van(grens("fietsen",4))}};
// Alarm op je horloge: [onder, boven]. De ondergrens ligt lager dan de zone, want je hartslag heeft enkele minuten nodig.
function alarm(s,wat){var z=Z[s],g=wat==="tempo"?z.doel:grens(s,wat==="drempel"?4:2);return[g[0]-z.speling[wat],g[1]]}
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
var TYPE={};W.forEach(function(q){TYPE[q[0]]=q[2]||""});
// Het plan met jouw verplaatsingen en aanpassingen, en welke loop bij welke training hoort.
// act: andere sporten, om een training op de fiets te herkennen.
function maak(m,runs,act){var l=[];
 W.forEach(function(q){q[1].forEach(function(t){var id=plus(q[0],t[0]),p=w(m,"pas:"+id)||null;
  var o={id:id,week:q[0],soort:t[1],km:t[2],x:t[3],type:q[2]||"",dag:w(m,"dag:"+id)||SCHUIF[id]||id,weg:w(m,"weg:"+id)===undefined?!!VALTWEG[id]:!!w(m,"weg:"+id),run:null};
  // verzet naar een andere week: dan telt ze daar mee
  o.week=maandag(o.dag);o.type=TYPE[o.week]||"";
  if(p){o.eerst=naam(o);o.km=p.km;if(p.soort)o.soort=p.soort;if(p.x!==undefined)o.x=p.x}
  o.naam=naam(o);var f=w(m,"fiets:"+id);
  if(f&&!/[hm]/.test(o.soort)&&(f!=="d"||o.soort==="l")){o.lopen={km:o.km,naam:o.naam};o.rit=fietsen(o,f);o.naam=naamFiets(o,f);o.fiets=f;o.km=o.rit.loop}
  l.push(o)})});
 l.sort(function(a,b){return a.dag<b.dag?-1:a.dag>b.dag?1:0});
 runs.filter(function(r){return r.dag>=START}).slice().sort(function(a,b){return a.start-b.start}).forEach(function(r){
  // stond de training op de fiets en liep je toch, dan telt ze die dag als loop
  var k=l.filter(function(t){return!t.run&&(t.fiets!=="f"||t.dag===r.dag)&&r.km>=.6*(t.fiets==="f"?t.lopen.km:t.km)&&(t.dag===r.dag||maandag(r.dag)===t.week)});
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
// Kiné, zoveel als verantwoord: elke dag dat je niet loopt. Soorten: "los" rollen en rekken, "r" met de rustige kracht, "v" ook met de snelle oefeningen.
// Snel: hoogstens twee keer per week, met een dag ertussen, nooit de dag voor een lange of snelle loop of vlak voor een wedstrijd. Voor vandaag tellen ook je schenen en je padel.
// "kine:dag" is gedaan, "kinezet:dag" is zelf gekozen of versleept ("uit": niet op die dag). Geeft [{dag, soort, af, reden}].
var KINE={los:"Kiné los",r:"Kiné rustig",v:"Kiné volledig"};
function kine(plan,m,ma,vandaag,act){var ld={},uit={},snel_=0;plan.forEach(function(t){if(!t.weg&&(t.fiets!=="f"||t.run))ld[t.run?t.run.dag:t.dag]=t});
 function af(d){var x=w(m,"kine:"+d);if(x)return x;var o=maandag(d);return[0,1].some(function(n){return w(m,"kine:"+o+":"+n)===d})?"v":null}
 function race(d,n){for(var i=0;i<=n;i++){var t=ld[plus(d,i)];if(t&&/[hm]/.test(t.soort))return true}return false}
 function zwaar(t){return!!t&&(t.soort==="l"||snel(t))}
 var sch=w(m,"scheen:"+vandaag),sl=w(m,"scheenloop:"+vandaag)===2||w(m,"scheenloop:"+plus(vandaag,-1))===2,pd=(act||[]).some(function(a){return a.sport==="Padel"&&(a.dag===vandaag||a.dag===plus(vandaag,-1))}),
  reden=sch===2?"Je schenen deden vanochtend pijn. Vandaag enkel rollen en rekken.":sch===1?"Je voelt je schenen een beetje. Vandaag zonder de snelle oefeningen.":sl?"Je schenen deden pijn bij je laatste loop. Vandaag zonder de snelle oefeningen.":pd?"Na je padel vandaag zonder de snelle oefeningen.":"";
 for(var i=0;i<7;i++){var d=plus(ma,i),k=af(d),z=w(m,"kinezet:"+d);
  if(k)uit[d]={dag:d,soort:k,af:true,reden:""};
  else if(d<vandaag||d<START||d>=RACE||z==="uit")continue;
  else if(z)uit[d]={dag:d,soort:z,af:false,reden:"",zelf:true};
  else if(!ld[d]&&!AGENDA[d])uit[d]={dag:d,soort:race(d,1)||d===vandaag&&sch===2?"los":"r",af:false,reden:d===vandaag?reden:""};
  if(uit[d]&&uit[d].soort==="v")snel_++}
 function straf(d){var na=ld[plus(d,1)],voor=ld[plus(d,-1)];return(na?2:0)+(zwaar(voor)?2:voor?1:0)}
 function buur(d){return[-1,1].some(function(n){var q=plus(d,n);return uit[q]?uit[q].soort==="v":af(q)==="v"})}
 var kan=Object.keys(uit).filter(function(d){return!uit[d].af&&!uit[d].zelf&&uit[d].soort==="r"&&!zwaar(ld[plus(d,1)])&&!race(d,3)&&!(d===vandaag&&reden)}).sort(function(a,b){return straf(a)-straf(b)||(a<b?-1:1)});
 kan.forEach(function(d){if(snel_<2&&!buur(d)){uit[d].soort="v";snel_++}});
 return Object.keys(uit).sort().map(function(d){return uit[d]})}
// Kiné van dag a naar dag b. l: de kiné rond die dagen. Staat er al een andere soort, dan wisselen ze.
function kineVerzet(l,u,d,vandaag){if(d===u.dag)return{fout:"",zelf:true};if(d<vandaag)return{fout:"Die dag is voorbij"};if(d>=RACE)return{fout:"Na Hannover"};
 var o=l.filter(function(x){return x.dag===d})[0];if(o&&(o.af||o.soort===u.soort))return{fout:"Daar staat al kiné"};
 return{met:o||null,ev:[{k:"kinezet:"+u.dag,w:o?o.soort:"uit"},{k:"kinezet:"+d,w:u.soort}]}}
// ---- Gym: drie keer per week, om de beurt een trekdag en een duwdag, telkens drie sets, bij het zware rugwerk vier ----
// 1, 2 en 3 zijn de beurten van een week. Wat je doet, trek of duw, volgt uit je vorige keer: zie gymAlles.
// oefening: [naam, begin in kg of null, van, tot] herhalingen per set
var GYMOEF={lat:["Lat pull down",45,8,12],press:["Shoulder press",32,8,12],row:["Seated row",39,8,12],zij:["Lateral raises",4.5,12,20],curl:["Cable biceps curl",null,10,15],
 incline:["Incline chest press",25,8,12],pec:["Pec deck",null,10,15],push:["Pushdown met troezels",14,10,15],hamer:["Cable hammer curl",null,10,15],
 div:["Diverging lat pulldown",45,8,12],achter:["Reverse pec fly",39,12,15],recht:["Straight arm pull down",40,10,15],boven:["Overhead triceps",6.8,10,15],chest:["Chest press",null,8,12],chestdb:["Dumbbell bench press",null,8,12],kick:["Dumbbell triceps kickback",null,10,15],
 // Deze twee voegde je op 28 december zelf toe. De sleutel blijft wat je toen typte, zo telt die keer mee in je progressie.
 "+Seated row cable (naar navel)":["Seated row cable (naar navel)",39,8,12],"+Converging schoulder press":["Converging shoulder press",23,8,12],
 pressdb:["Dumbbell shoulder press",null,8,12],rowdb:["Dumbbell row",null,8,12],zijk:["Cable lateral raise",null,12,20],curldb:["Dumbbell biceps curl",null,10,15],inclinedb:["Incline dumbbell press",null,8,12],
 pecf:["Cable fly",null,10,15],tricepsdb:["Dumbbell overhead triceps",null,10,15],hamerdb:["Dumbbell hammer curl",null,10,15],achterdb:["Dumbbell reverse fly",null,12,15],rechtdb:["Dumbbell pullover",null,10,15]},
 // Is een toestel bezet? Dan deze: dezelfde spieren op een andere plek in de zaal.
 GYMALT={lat:"div",div:"lat","+Converging schoulder press":"press","+Seated row cable (naar navel)":"row",zij:"zijk",curl:"curldb",incline:"inclinedb",chest:"chestdb",pec:"pecf",push:"kick",boven:"tricepsdb",hamer:"hamerdb",achter:"achterdb",recht:"rechtdb"},
 GYM={trek:["Rug en biceps",["lat","+Seated row cable (naar navel)","zij","curl","achter","hamer"]],
  duw:["Borst, schouders en triceps",["incline","+Converging schoulder press","chest","boven","zij","push"]]};
// Drie sessies per week, liefst met een dag ertussen en weg van examens, wedstrijden en je lange loop. "gym:maandag:n" is gedaan {dag, s: {oefening: [kg, [herhalingen]]}}, "gymdag:maandag:n" is versleept of "uit".
function gym(plan,m,ma,vandaag){var ld={},uit=[],over=[];plan.forEach(function(t){if(!t.weg&&t.fiets!=="f")ld[t.run?t.run.dag:t.dag]=t});
 [1,2,3].forEach(function(n){var id=ma+":"+n,g=w(m,"gym:"+id),z=w(m,"gymdag:"+id);if(g)uit.push({id:id,n:n,dag:g.dag,af:true,s:g.s});else if(z==="uit"||z&&z<vandaag&&vandaag>=plus(ma,7))return;else if(z&&z>=vandaag)uit.push({id:id,n:n,dag:z,af:false});else over.push(n)});
 function straf(d){var t=ld[d],a=ld[plus(d,1)];for(var i=0;i<=2;i++){var r=ld[plus(d,i)];if(r&&/[hm]/.test(r.soort))return 99}if(AGENDA[d]||d>=REIS[0]&&d<=REIS[1]||d<"2026-12-28")return 99;return(t?t.soort==="l"?4:2:0)+(a&&a.soort==="l"?1:0)}
 var vrij=[],best=null;for(var i=0;i<7;i++){var d=plus(ma,i);if(d>=vandaag&&straf(d)<99&&!uit.some(function(u){return u.dag===d}))vrij.push(d)}
 function kiezen(k,l,vanaf){if(l.length===k){var alle=uit.map(function(u){return u.dag}).concat(l).sort(),s=l.reduce(function(a,d){return a+straf(d)},0);for(var i=1;i<alle.length;i++)if(tussen(alle[i-1],alle[i])<2)s+=5;if(!best||s<best[0])best=[s,l];return}
  for(var j=vanaf;j<vrij.length;j++)kiezen(k,l.concat(vrij[j]),j+1)}
 kiezen(Math.min(over.length,vrij.length),[],0);best[1].forEach(function(d,i){uit.push({id:ma+":"+over[i],n:over[i],dag:d,af:false})});
 return uit.sort(function(a,b){return a.dag<b.dag?-1:a.dag>b.dag?1:a.n-b.n})}
// t: "trek" of "duw". Om de beurt, ook als je er een oversloeg. "gymsoort:maandag:n" is zelf gekozen of gewisseld. De eerste keer, 28 december, telt als trek.
function gymAlles(plan,m,vandaag){var v="duw";return[].concat.apply([],W.map(function(q){return gym(plan,m,q[0],vandaag)})).sort(function(a,b){return a.dag<b.dag?-1:a.dag>b.dag?1:a.n-b.n}).map(function(g){g.t=v=g.af?w(m,"gym:"+g.id).t||"trek":w(m,"gymsoort:"+g.id)||(v==="trek"?"duw":"trek");return g})}
// Een oefening die je zelf toevoegt, heet "+Naam" in je sessie. Ze staat enkel in de sessie waar je ze toevoegt, maar je vindt ze later wel terug als je zoekt.
function gymOef(o){return GYMOEF[o]||[o.slice(1),null,8,12]}
// Het zware rugwerk van de trekdag, en wat het vervangt als het bezet is, krijgt een vierde set.
function gymSets(o){return["lat","div","+Seated row cable (naar navel)","row","rowdb"].indexOf(o)<0?3:4}
function gymSleutels(m){var l=Object.keys(GYMOEF);Object.keys(m).forEach(function(s){if(/^gym:/.test(s)&&m[s].w)Object.keys(m[s].w.s).forEach(function(o){if(l.indexOf(o)<0)l.push(o)})});return l}
function gymPlat(t){return String(t).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim()}
// Zoeken op de eerste letters van een woord. al: wat al in je sessie staat. Geeft {lijst: sleutels, nieuw: sleutel of null, al: staat er al}.
function gymZoek(m,t,al){var q=gymPlat(t),naam=String(t).replace(/\s+/g," ").trim().slice(0,40);if(!q)return{lijst:[],nieuw:null,al:false};
 var l=gymSleutels(m).map(function(o){var n=gymPlat(gymOef(o)[0]);return[o,n.indexOf(q)===0?0:(" "+n).indexOf(" "+q)>=0?1:9,n]}).filter(function(x){return x[1]<9}).sort(function(a,b){return a[1]-b[1]||(a[2]<b[2]?-1:1)}),
  zelfde=function(o){return gymPlat(gymOef(o)[0])===q};
 return{lijst:l.map(function(x){return x[0]}).filter(function(o){return al.indexOf(o)<0}).slice(0,6),nieuw:l.some(function(x){return x[2]===q})||al.some(zelfde)?null:"+"+naam.charAt(0).toUpperCase()+naam.slice(1),al:al.some(zelfde)}}
// Alles wat je van een oefening deed, oudste eerst: [dag, kg, [herhalingen]], en [kg per set] erbij als die verschilden. Dan is kg het gewicht waarmee je eindigde.
function eindkg(x){if(!x[2])return x[0];var n=x[1].length-1;while(n>0&&!x[1][n])n--;return x[2][n]}
// Hoe een oefening bewaard wordt: het gewicht per set enkel als je sets echt verschilden.
function gymBewaar(q){if(!q[2])return[q[0],q[1]];var l=q[2].filter(function(x,n){return q[1][n]});return l.every(function(x){return x===l[0]})?[l[0],q[1]]:[q[2][0],q[1],q[2]]}
function gymReeks(m,o,behalve){return Object.keys(m).filter(function(s){return/^gym:/.test(s)&&s!=="gym:"+behalve&&m[s].w&&m[s].w.s[o]}).map(function(s){var g=m[s].w;var x=g.s[o];return[g.dag,eindkg(x),x[1]].concat(x[2]?[x[2]]:[])}).sort(function(a,b){return a[0]<b[0]?-1:1})}
// Het volgende of vorige gewicht op de stapel: jouw gewichten zijn stappen van 5 pond, in kg geschreven.
function stap(kg,n){var x=Math.max(5,(Math.round(kg*2.20462/5)+n)*5)/2.20462;return x>=20?Math.round(x):Math.round(x*10)/10}
// Gewicht voor vandaag: eerste set aan het maximum en laatste set boven het minimum is een stap zwaarder, eerste set onder het minimum een stap lichter.
// Verlaagde je tijdens je sets, dan telt enkel wat je met je laatste gewicht deed, en gaat het niet nog eens omlaag.
function gymGewicht(m,o,behalve){var r=gymReeks(m,o,behalve).pop(),q=gymOef(o);if(!r)return{kg:q[1],wat:"",vorige:null};if(!r[1])return{kg:0,wat:"",vorige:r};var h=r[2].filter(function(x,n){return x>0&&(!r[3]||r[3][n]===r[1])}),op=h.length>1&&h[0]>=q[3]&&h[h.length-1]>=q[2],neer=!r[3]&&h[0]<q[2];return{kg:op?stap(r[1],1):neer?stap(r[1],-1):r[1],wat:op?"zwaarder":neer?"lichter":"",vorige:r}}
// Hoe sterk was je beste set? Gewicht en herhalingen samen, zodat 45 x 8 en 41 x 11 te vergelijken zijn.
function kracht(r){return Math.max.apply(null,r[2].map(function(h,n){return h?((r[3]?r[3][n]:r[1])||1)*(1+h/30):0}))}
// De andere sessies van die week blijven staan waar ze stonden.
function gymVerzet(l,g,d,vandaag){if(d===g.dag)return{fout:"",zelf:true};if(d<vandaag)return{fout:"Die dag is voorbij"};if(d>=RACE)return{fout:"Na Hannover"};var o=l.filter(function(x){return x.dag===d&&x.id!==g.id})[0];if(o&&o.af)return{fout:"Daar deed je al gym"};
 return{met:o||null,ev:[{k:"gymdag:"+g.id,w:d}].concat(o?[{k:"gymdag:"+o.id,w:g.dag},{k:"gymsoort:"+g.id,w:g.t},{k:"gymsoort:"+o.id,w:o.t}]:[],l.filter(function(x){return!x.af&&x!==o&&x.id!==g.id&&x.id.slice(0,10)===g.id.slice(0,10)}).map(function(x){return{k:"gymdag:"+x.id,w:x.dag}}))}}
// ---- Korte sessie: rollen en rekken wanneer je wilt. "kort:dag" is hoeveel keer. Staat los van je geplande kiné en van het rollen na een loop. ----
function kort_(m,d){return w(m,"kort:"+d)||0}
function kortZet(m,d,n){return{k:"kort:"+d,w:Math.max(0,kort_(m,d)+n)||null}}
function kortDagen(m){return Object.keys(m).filter(function(s){return/^kort:/.test(s)&&m[s].w>0}).map(function(s){return{dag:s.slice(5),n:m[s].w}})}
var GEVOEL=["Leeg","Moe","Gaat","Goed","Top"];
// Herstelscore: een gemiddelde met een rem. Wat nog niet binnen is, valt weg; zonder je gevoel is er geen score.
// deel: [sleutel, naam, tekst, gewicht, score op 100]. som: het gemiddelde. rem: [hoogstens, reden], enkel als ze de score echt omlaag haalt.
function herstel(h,m,vandaag){var g=w(m,"gevoel:"+vandaag),d=[],z=h&&h.dag===vandaag?h:null,t=h&&tussen(h.dag,vandaag)<=1?h:null,hv=t&&t.hrv,po=t&&t.pols,sl=z&&z.slaap,la=z&&z.last,sa=w(m,"slaap:"+vandaag);if(sa===null)sa=undefined;
 d.push(["gevoel","Gevoel",g===undefined?null:GEVOEL[g],40,g===undefined?null:g*25]);
 d.push(["hart","Hart in rust",[hv?"HRV "+hv.week+" ms, gewoonlijk "+hv.basis:"",po?"rustpols "+po.week+", gewoonlijk "+po.basis:""].filter(Boolean).join(" · ")||null,25,hv||po?gem([hv,po].filter(Boolean).map(function(x){return x.score})):null]);
 // Je slaap telt pas mee met je score van Apple, die je zelf invult. Het aantal uren alleen geeft geen score.
 d.push(["slaap","Slaap",[sa===undefined?"score van Apple nog niet ingevuld":"score van Apple",sl?Math.floor(sl.sec/3600)+" u "+String(Math.floor(sl.sec%3600/60)).padStart(2,"0")+" geslapen":""].filter(Boolean).join(", "),20,sa===undefined?null:sa]);
 d.push(["last","Belasting",la?la.nu+" punten in 2 dagen":null,15,la?la.score:null]);
 var b=d.filter(function(x){return x[4]!==null}),n=b.reduce(function(s,x){return s+x[3]},0),som=n?Math.round(b.reduce(function(s,x){return s+x[3]*x[4]},0)/n):null,
  rem=[g===0?[30,"Je voelt je leeg"]:g===1?[55,"Je voelt je moe"]:null,sl&&sl.sec<18000?[70,"Je sliep minder dan 5 uur"]:null].filter(function(x){return x&&x[0]<som}).sort(function(a,b){return a[0]-b[0]})[0]||null,
  score=g===undefined||n<55?null:rem?rem[0]:som;
 return{deel:d,som:som,rem:score===null?null:rem,score:score,zin:g===undefined?"Vul je gevoel in.":score===null?"Nog te weinig gegevens.":rem?rem[1]+". Dat houdt je score op hoogstens "+rem[0]+".":score>=80?"Je bent goed hersteld.":score>=60?"Je bent redelijk hersteld.":"Je bent nog niet hersteld."}}
// Per dag een waarde, nieuwste eerst. Bij je schenen telt het slechtste van 's ochtends en na het lopen.
function reeks(m,soort,vandaag,n){var u=[];for(var i=0;i<n;i++){var d=plus(vandaag,-i),v=w(m,soort+":"+d),na=soort==="scheen"?w(m,"scheenloop:"+d):undefined;if(na!==undefined)v=v===undefined?na:Math.max(v,na);if(v!==undefined)u.push(v)}return u}
// Welke vragen staan nog open? 's Ochtends, elke dag: gevoel en schenen. Na een loop, hoogstens 3 dagen: je schenen tijdens het lopen.
function vragen(m,lopen,vandaag){var r=lopen[0];return{ochtend:["gevoel","slaap","scheen"].filter(function(s){var x=w(m,s+":"+vandaag);return x===undefined||x===null}),gelopen:!!r&&r.dag===vandaag,loop:r&&tussen(r.dag,vandaag)<=3&&w(m,"scheenloop:"+r.dag)===undefined?r:null}}
// Welke eerste pagina? "voor": er staat vandaag een training die nog moet. "na": je liep vandaag. "rust": andere dagen.
// t: de training van vandaag die nog moet (bij "na": wat er straks nog volgt). r: je loop van vandaag. volgende: de eerste training na vandaag.
// vragen: [soort, dag, titel], enkel wat nog openstaat.
function eerste(m,plan,lopen,vandaag){var o=plan.filter(function(x){return!gedaan(x)&&!x.weg&&x.dag>=vandaag}).sort(function(a,b){return a.dag<b.dag?-1:1}),t=o[0]&&o[0].dag===vandaag?o[0]:null,r=lopen.filter(function(x){return x.dag===vandaag})[0]||null,V=vragen(m,lopen,vandaag),l=[];
 if(V.ochtend.indexOf("gevoel")>=0)l.push(["gevoel",vandaag,"Hoe hersteld voel je je?"]);
 if(V.ochtend.indexOf("slaap")>=0)l.push(["slaap",vandaag,"Je slaapscore van Apple"]);
 if(V.ochtend.indexOf("scheen")>=0)l.push(["scheen",vandaag,"Je schenen 's ochtends"]);
 if(V.loop&&V.loop.dag!==vandaag)l.push(["scheenloop",V.loop.dag,"Je schenen tijdens je loop van "+["maandag","dinsdag","woensdag","donderdag","vrijdag","zaterdag","zondag"][weekdag(V.loop.dag)]]);
 return{soort:r?"na":t?"voor":"rust",t:t,r:r,volgende:o.filter(function(x){return x.dag>vandaag})[0]||null,vragen:l}}
// Wat moet er na je loop van vandaag nog? eten: je gaf al iets in dat je onderweg nam.
function nog(m,r,eten){return[["schenen",w(m,"scheenloop:"+r.dag)!==undefined],["onderweg",eten||!!w(m,"onderweg:"+r.id)],["rollen",!!w(m,"rol:"+r.id)]].filter(function(x){return!x[1]}).map(function(x){return x[0]})}
// De laatste twee lopen van dezelfde soort lengte, nieuwste eerst.
function zoals(lopen,min,behalve){return lopen.filter(function(r){return!r.voorlopig&&r!==behalve&&lang(duurmin(r))===lang(min)}).slice(0,2)}
// Wanneer stond je na die lopen het laagst? Pas vanaf twee lopen.
function laagstna(l,min){var z=l.filter(function(r){return r.suiker&&r.suiker.erna}),t=function(r){return uurmin(Math.round((r.suiker.erna[1]-r.eind)/60))};return z.length<2?"":"Na je 2 vorige "+(lang(min)?"lange":"korte")+" lopen stond je het laagst na "+t(z[0])+" en na "+t(z[1])+": "+z[0].suiker.erna[0]+" en "+z[1].suiker.erna[0]+"."}
function gem(l){return l.length?l.reduce(function(a,b){return a+b},0)/l.length:null}
// Hoeveel van je rustige en lange lopen van 14 dagen liep je te snel? Blokken, versnellingen en wedstrijden tellen niet mee.
function rustigloop(lopen,plan,vandaag){var l=lopen.filter(function(r){if(!kan(r)||r.voorlopig||r.dag<=plus(vandaag,-14)||r.dag>vandaag)return false;var t=plan.filter(function(t){return t.run===r})[0];return!t||t.soort==="r"||t.soort==="l"&&!(t.x&&t.x.mp)}),R=grens("lopen",2)[1];
 return l.length<2?null:{n:l.length,boven:Math.round(l.reduce(function(s,r){return s+minuten(r.hist,R+1,999)},0)),tot:Math.round(l.reduce(function(s,r){return s+minuten(r.hist,0,999)},0))}}
// Springt je lange loop te ver? Meer dan een kwart langer dan je langste loop van vier weken. Geeft de langste loop en een tussenstap, of null.
function sprong(lopen,t,vandaag){var max=lopen.reduce(function(m,r){return r.dag>plus(vandaag,-28)&&r.dag<=vandaag?Math.max(m,r.km):m},0);return max>=8&&t.km>=14&&t.km>1.25*max?{max:max,km:half(max*1.2)}:null}
// Maandag en donderdag: zwaarder, gelijk of lichter. Zwaarder alleen als alles goed zit.
function sturen(data,m,plan,vandaag){var wd=weekdag(vandaag),op=plus(vandaag,wd>=3?3-wd:-wd),tot=plus(op,wd>=3?4:3),s=[],h=data.herstel||{},
 // gemiddeld tempo, gewogen naar de tijd in zone 2; minder dan een kwartier zegt te weinig
 z=function(a,b){var t=0,d=0;data.lopen.forEach(function(r){if(r.z2&&r.dag>plus(vandaag,-b)&&r.dag<=plus(vandaag,-a)){t+=r.z2.min;d+=r.z2.min/r.z2.tempo}});return t>=15?t/d:null},hr=rustigloop(data.lopen,plan,vandaag),
 nu=z(0,14),vroeger=z(14,49),g=reeks(m,"gevoel",vandaag,7),sc=reeks(m,"scheen",vandaag,14),pijn=reeks(m,"scheen",vandaag,4).indexOf(2)>=0,u=data.lopen.filter(function(r){return r.verschil!==undefined&&r.km>=10&&r.dag>plus(vandaag,-14)})[0];
 // oordeel: 1 goed, 0 gewoon, -1 slecht, null te weinig gegevens
 s.push(["Tempo in zone 2",nu?tempo(nu)+" per km"+(vroeger?", was "+tempo(vroeger):""):"nog te kort gelopen",nu&&vroeger?(nu<=vroeger-4?1:nu>=vroeger+8?-1:0):null]);
 s.push(["Rustig gelopen",hr?hr.boven+" van "+hr.tot+" minuten boven "+grens("lopen",2)[1]:"nog geen 2 rustige lopen",hr?(hr.boven<=.25*hr.tot?1:hr.boven>.5*hr.tot?-1:0):null]);
 s.push(["HRV en rustpols",h.hrv&&h.pols?"7 dagen tegenover 4 weken":"te weinig nachten gemeten",h.hrv&&h.pols?(h.hrv.z<-.5||h.pols.z>.5?-1:1):null]);
 s.push(["Gevoel",g.length>=3?"gemiddeld "+GEVOEL[Math.round(gem(g))].toLowerCase():g.length+" van 3 dagen ingevuld",g.length>=3?(gem(g)>=2.5?1:gem(g)<1.5?-1:0):null]);
 s.push(["Schenen",pijn?"pijn":sc.length>=4?(sc.some(Boolean)?"beetje gevoel":"niets"):sc.length+" van 4 dagen ingevuld",pijn?-1:sc.length>=4?(sc.some(Boolean)?0:1):null]);
 s.push(["Einde lange loop",u?komma(Math.max(0,u.verschil))+"% trager dan het begin":"geen rustige lange loop in 2 weken",u?(u.verschil<=6?1:u.verschil>12?-1:0):null]);
 var slecht=s.filter(function(x){return x[2]===-1}).length,r={op:op,id:"stuur:"+op,seinen:s,wat:"gelijk",doe:[]},
  open=plan.filter(function(t){return!t.run&&!t.weg&&!t.eerst&&!t.fiets&&t.dag>=vandaag&&t.dag<tot&&/[rlsfdt]/.test(t.soort)});
 if(op<"2026-12-28")return r;
 if(pijn||slecht>=2){r.doe=open.map(function(t){return[t,licht(t)]});if(r.doe.length)r.wat="lichter"}
 else if(s.every(function(x){return x[2]===1})){var l=open.filter(function(t){return t.soort==="l"&&!t.type})[0];if(l){r.doe=[[l,{km:l.km+Math.max(.5,Math.min(1,half(l.km*.05)))}]];r.wat="zwaarder"}}
 return r}
// ---- Suiker rond je lopen ----
function duurmin(r){return(r.eind-r.start)/60}
// Doel voor je sensor tijdens lopen of fietsen, EASD/ISPAD 2020: 90 tot 180, en 126 tot 180 bij lange duurinspanning. Zelfde grens als target() in diabetes.py.
function suikerdoel(min){return min>=45?126:90}
function lang(min){return min>45} // tot 45 minuten of langer: twee soorten lengte
// Je laagste waarde van de start tot zes uur erna: [waarde, tijd of null], of null als er te weinig metingen zijn.
function laagste(r){var s=r.suiker||{},l=[];if(s.tijdens)l.push([s.tijdens[0],null]);if(s.erna)l.push(s.erna);return s.erna||s.tijdens&&s.tijdens[0]<70?l.sort(function(a,b){return a[0]-b[0]})[0]:null}
function middelste(l){if(!l.length)return null;l=l.slice().sort(function(a,b){return a-b});var h=l.length>>1;return Math.round(l.length%2?l[h]:(l[h-1]+l[h])/2)}
function suikerkop(l){var z=l.filter(laagste),laag=z.filter(function(r){return laagste(r)[0]<70}),st=function(q){return middelste(q.map(function(r){return r.suiker.start}).filter(Boolean))};return{n:z.length,laag:laag.length,start:st(z),zonder:laag.length?st(z.filter(function(r){return laagste(r)[0]>=70})):null}}
// ---- Een score per loop, op 100, voor alles vanaf het begin van het plan ----
// hist: [[hartslag, seconden]]. Tot en met r telt een seconde voor 1, daarboven zakt ze in een rechte lijn naar 0 bij r + breed.
function rustigdeel(hist,r,breed){var t=0,s=0;hist.forEach(function(x){t+=x[1];s+=x[1]*Math.max(0,Math.min(1,1-(x[0]-r)/breed))});return t?s/t:null}
function rustigpunten(hist,r,breed,max){var g=rustigdeel(hist,r,breed);return g===null?0:max*Math.max(0,Math.min(1,(g-.6)/.4))}
function minuten(hist,van,tot){return hist.reduce(function(s,x){return s+(x[0]>=van&&x[0]<=tot?x[1]:0)},0)/60}
// Minuten in de zone, met 3 slagen speling, tegenover de geplande minuten in de blokken. Vanaf 80% alle punten.
function zonepunten(hist,z,plan,max){return max*Math.min(1,minuten(hist,z[0]-3,z[1]+3)/plan/.8)}
// Wat overblijft als je de blokken wegneemt: hoogstens de geplande tijd in de zone.
function zonder(hist,z,plan){var in_=minuten(hist,z[0]-3,z[1]+3),f=in_?Math.max(0,1-plan/in_):1;return hist.map(function(x){return x[0]>=z[0]-3&&x[0]<=z[1]+3?[x[0],x[1]*f]:x})}
// 90 tot 110% van het plan is goed, 0 bij 50 en bij 150%.
function volgens(echt,plan,max){var q=echt/plan;return max*Math.max(0,Math.min(1,q<1?(q-.5)/.4:(1.5-q)/.4))}
function kan(x){return x.hist&&x.hist.length&&!(x.mis>10)}
function optellen(deel){var b=deel.filter(function(d){return d[1]!==null});return Math.round(100*b.reduce(function(s,d){return s+d[1]},0)/b.reduce(function(s,d){return s+d[2]},0))}
function uiteen(hist){var t=0,s=0;hist.forEach(function(x){t+=x[1];s+=x[0]*x[1]});return{gem:Math.round(s/t),min:t/60,max:hist[hist.length-1][0]}}
// r: de loop, t: haar training zoals ze na een voorstel was, of null als ze niet in het plan staat (dan telt ze als rustig).
// deel: [naam, punten of null, maximum, tekst]. Geeft null als er geen score is.
function loopscore(r,t,mt){if(r.voorlopig||r.dag<START||!kan(r)||t&&/[hm]/.test(t.soort))return null;
 var s=t?t.soort:"r",x=t&&!t.fiets?t.x:null,R=grens("lopen",2)[1],u=uiteen(r.hist),boven=minuten(r.hist,R+1,999),blok=null,z,p,hs;
 if(s==="d"&&x)blok=[4,x[0]*x[1]];else if(s==="t"&&x)blok=[3,x[0]*x[1]*mt/60];else if(s==="l"&&x&&x.mp)blok=[3,x.mp*mt/60];
 if(blok){z=grens("lopen",blok[0]);p=blok[1];hs=s==="l"?zonepunten(r.hist,z,p,25)+rustigpunten(zonder(r.hist,z,p),R,15,25):zonepunten(r.hist,z,p,50)}
 else hs=rustigpunten(r.hist,R,s==="s"||s==="f"?25:15,50);
 var los=blok||s==="s"||s==="f",v=r.verschil===undefined||los?null:r.verschil,in_=blok?minuten(r.hist,z[0]-3,z[1]+3):0,
 d=[["Juiste hartslag",hs,50,"gemiddeld "+u.gem+", hoogstens "+u.max+", doel "+(blok?"zone "+blok[0]+", "+van(z):HS.rustig)],
  ["Gelijkmatig",v===null?null:25*Math.max(0,Math.min(1,(15-v)/10)),25,v===null?(los?"telt niet mee bij blokken":"te weinig rustige minuten om te vergelijken"):v>0?"tweede helft "+komma(v)+"% trager bij dezelfde hartslag, doel 5%":"tweede helft niet trager, doel 5%"],
  ["Volgens plan",t?volgens(r.km,t.km,25):null,25,t?komma(r.km)+" km gelopen, "+komma(t.km)+" gepland":"stond niet in je plan"]];
 return{score:optellen(d),deel:d,boven:Math.round(boven),zin:blok?"Je liep "+Math.round(in_)+" van de "+Math.round(p)+" geplande minuten in zone "+blok[0]+".":
  (hs>=40?"Mooi rustig gelopen. ":hs>=25?"Iets te snel. ":"Te snel. ")+(Math.round(boven)?"Je liep "+Math.round(boven)+" van de "+Math.round(u.min)+" minuten boven hartslag "+R+".":"Je hartslag bleef de hele tijd hoogstens "+R+".")}}
// Boven deze hartslag kleurt een kilometer oranje: de bovenkant van zone 2, of van de zone van je blokken.
function bovengrens(t){var x=t&&!t.fiets?t.x:null;return grens("lopen",t&&t.soort==="d"?4:t&&(t.soort==="t"||/[hm]/.test(t.soort)||t.soort==="l"&&x&&x.mp)?3:2)[1]}
// Een training uit het plan op de fiets: 60 punten hartslag met je fietszones, 40 punten duur. a: de rit.
function ritscore(a,t){if(!a||a.zelf||!t.rit||!kan(a))return null;var b=t.rit.blok,R=grens("fietsen",2)[1],u=uiteen(a.hist),n=b&&b[2]==="tempo"?3:b&&b[2]==="drempel"?4:0,z,p,hs;
 if(n){z=grens("fietsen",n);p=b[0]*b[1];hs=t.soort==="l"?zonepunten(a.hist,z,p,30)+rustigpunten(zonder(a.hist,z,p),R,15,30):zonepunten(a.hist,z,p,60)}else hs=rustigpunten(a.hist,R,b?25:15,60);
 var d=[["Juiste hartslag",hs,60,"gemiddeld "+u.gem+", doel "+(n?"zone "+n+", "+van(z):"hoogstens "+R)],["Duur",volgens(a.min,t.rit.min,40),40,uurmin(Math.round(a.min))+" gefietst, "+uurmin(t.rit.min)+" gepland"]];return{score:optellen(d),deel:d}}
// Elke rit krijgt een score, ook buiten het plan: dan telt ze als een rustige rit. r: de rit, t: haar training of null.
function fietsgrens(t){var b=t&&t.rit&&t.rit.blok;return grens("fietsen",b&&b[2]==="drempel"?4:b&&b[2]==="tempo"?3:2)[1]}
function fietsscore(r,t){if(r.voorlopig||r.dag<START||!kan(r))return null;var R=grens("fietsen",2)[1],boven=Math.round(minuten(r.hist,R+1,999)),u=uiteen(r.hist),zin=boven?"Je reed "+boven+" van de "+Math.round(u.min)+" minuten boven hartslag "+R+".":"Je hartslag bleef de hele rit hoogstens "+R+".";
 if(t){var s=ritscore({hist:r.hist,mis:r.mis,min:duurmin(r)},t);return s&&Object.assign(s,{zin:t.rit.blok?"Een rit met blokken uit je plan.":zin})}
 var hs=rustigpunten(r.hist,R,15,50),v=r.verschil===undefined?null:r.verschil,d=[["Juiste hartslag",hs,50,"gemiddeld "+u.gem+", hoogstens "+u.max+", doel hoogstens "+R],["Gelijkmatig",v===null?null:25*Math.max(0,Math.min(1,(15-v)/10)),25,v===null?"te weinig rustige minuten om te vergelijken":v>0?"tweede helft "+komma(v)+"% trager bij dezelfde hartslag, doel 5%":"tweede helft niet trager, doel 5%"]];
 return{score:optellen(d),deel:d,zin:(hs>=40?"Mooi rustig gereden. ":hs>=25?"Iets te hard voor een rustige rit. ":"Stevige rit. ")+zin}}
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
 var h=herstel(data.herstel,m,vandaag).score; // zonder je gevoel past de app niets aan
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
 var lg=open.filter(function(t){return t.soort==="l"&&t.fiets!=="f"&&!t.eerst})[0],sp=lg&&tussen(vandaag,lg.dag)<=6?sprong(data.lopen,lg,vandaag):null;
 if(sp)zet("sprong:"+lg.id,"Lange loop "+komma(sp.km)+" km",lg.naam,"Je langste loop van de laatste 4 weken was "+komma(sp.max)+" km.",[pas(lg,{km:sp.km})]);
 var s=sturen(data,m,plan,vandaag);
 if(s.doe.length)zet(s.id,s.wat==="zwaarder"?"Iets meer: "+pasNaam(s.doe[0][0],s.doe[0][1]):"Iets minder tot "+kort(plus(s.op,weekdag(s.op)===3?4:3)),s.wat==="zwaarder"?s.doe[0][0].naam:"",s.wat==="zwaarder"?"Alles zit goed.":s.doe.map(function(x){return kort(x[0].dag)+": "+pasNaam(x[0],x[1])}).join(", "),s.doe.map(function(x){return pas(x[0],x[1])}));
 return l[0]||null}
// Een training naar dag d. Staat daar al een training, dan wisselen ze. Geeft {ev, met} of {fout}. Wat gedaan is en je wedstrijden blijven staan.
function verzet(plan,t,d,vandaag){function vast(o){return/[hm]/.test(o.soort)}
 if(gedaan(t))return{fout:"Al gedaan"};if(vast(t))return{fout:"Je wedstrijd staat vast"};if(d<vandaag)return{fout:"Die dag is voorbij"};if(d>RACE)return{fout:"Na Hannover"};if(d===t.dag&&!t.weg)return{fout:"",zelf:true};
 var o=plan.filter(function(x){return x!==t&&!x.weg&&!gedaan(x)&&x.dag===d});if(o.some(vast))return{fout:"Je wedstrijd staat vast"};if(o.length&&t.dag<vandaag)return{fout:"Daar staat al een training"};
 return{met:o[0]||null,ev:[{k:"dag:"+t.id,w:d},{k:"weg:"+t.id,w:false}].concat(o.map(function(x){return{k:"dag:"+x.id,w:t.dag}}))}}
// Geplande km per week voor en na, enkel de weken die veranderen: [maandag, voor, na].
function verschil(plan,nieuw,runs,vandaag){var n=weken(nieuw,runs,vandaag);return weken(plan,runs,vandaag).map(function(q,i){return[q.ma,q.plan,n[i].plan]}).filter(function(x){return Math.abs(x[1]-x[2])>.05})}
// Mag een training op deze dag? Geeft een korte opmerking of niets.
function botst(plan,t,d){return plan.some(function(o){return o!==t&&!o.weg&&o.fiets!=="f"&&Math.abs(tussen(o.run?o.run.dag:o.dag,d))<=1})}
// ---- Eten: richtgetal koolhydraten en calorieën voor een dag. De suikerapp gebruikt deze functies ook. ----
// Uit het onderzoek van 28-12-2026: een basis van 3 g per kg, plus wat elke training verbruikt. Bij een loop hangt dat af van hoe hard je loopt.
var KG=72,KH={rustig:.14,mix:.16,mt:.18,drempel:.21};
// Gram per kg per km, gemiddeld over de hele training: blokken tellen zwaarder dan het rustige deel ervoor en erna.
function khPerKm(t){var x=t.x,km=t.fiets?t.lopen.km:t.km,h=t.soort==="d"?Math.min(km,x[0]*x[1]/4.8):t.soort==="t"?Math.min(km,x[0]*x[1]):t.soort==="l"&&x&&x.mp?Math.min(km,x.mp):0,z=t.soort==="d"?KH.drempel:KH.mt;
 return t.soort==="h"||t.soort==="m"?KH.mt:t.soort==="f"?KH.mix:km?(h*z+(km-h)*KH.rustig)/km:KH.rustig}
// Je gewicht: het gemiddelde van de laatste zeven dagen, anders je laatste meting, anders 72 kg.
function gewicht(l,dag){l=(l||[]).filter(function(x){return x[0]<=dag});var w=l.filter(function(x){return tussen(x[0],dag)<7});if(!l.length)return null;if(!w.length)w=l.slice(-1);return Math.round(w.reduce(function(s,x){return s+x[1]},0)/w.length*10)/10}
function zetGewicht(l,dag){KG=gewicht(l,dag)||72}
function dagdoel(plan,m,runs,act,dag){var kh=3*KG,kcal=2600+(KG-72)*17,wat=[],klm=0,lang_=false,A=(act||[]).filter(function(a){return a.dag===dag}),lm=function(d){return plan.reduce(function(s,t){return Math.max(s,!t.weg&&!t.run&&t.dag===d&&t.fiets!=="f"?t.km:0)},runs.reduce(function(s,r){return r.dag===d?Math.max(s,r.km):s},0))};
 function loop(km,f){kh+=km*KG*f;kcal+=km*KG*.9;klm+=km;if(km>=10.5)lang_=true}
 function fiets(min,vlot){kh+=min*1+vlot*.8;kcal+=min*7+vlot*3;wat.push("fietsen")}
 runs.forEach(function(r){if(r.dag!==dag)return;var t=plan.filter(function(t){return t.run===r})[0],hs=r.hs||0;var f=hs>grens("lopen",3)[1]?KH.drempel:hs>grens("lopen",2)[1]+5?KH.mt:KH.rustig;loop(r.km,!t?f:/[rl]/.test(t.soort)?Math.max(f,khPerKm(t)):khPerKm(t))});
 plan.forEach(function(t){if(t.weg||gedaan(t)||t.dag!==dag)return;if(t.fiets!=="f")loop(t.km,khPerKm(t));if(t.rit)fiets(t.rit.min,t.rit.blok&&t.rit.blok[2]!=="snel"?t.rit.blok[0]*t.rit.blok[1]:0)});
 // je lopen zitten al in runs, een valse start telt niet
 A.filter(function(a){return a.sport!=="Lopen"||a.min>=10&&!runs.some(function(r){return r.dag===dag})}).forEach(function(a){if(/^(Fietsen|Crosstrainer)$/.test(a.sport))fiets(a.min,(a.hs||0)>=grens("fietsen",3)[0]?a.min:0);else if(a.sport==="Gym"){kh+=a.min*.6;kcal+=a.min*4.5;wat.push("gym")}else if(a.sport==="Wandelen"){kh+=a.min*.4;kcal+=a.min*3}else{var hard=(a.hs||0)>155;kh+=a.min*(hard?1.15:1);kcal+=a.min*(hard?7.5:6.5);wat.push(a.sport.toLowerCase())}});
 // gym van vandaag die nog niet van je horloge binnen is
 if(!A.some(function(a){return a.sport==="Gym"})&&gymAlles(plan,m,dag).some(function(g){return g.dag===dag})){kh+=24;kcal+=180;wat.push("gym")}
 if(klm)wat.unshift(lang_?"lange loop":"loop");wat=wat.filter(function(x,i){return wat.indexOf(x)===i});
 // de dag voor een lange loop vul je je voorraad aan, de dag na een heel lange ook een beetje
 var na=tussen(dag,RACE),stapel=na>=0&&na<=2,extra=0;if(stapel)extra=Math.max(0,8*KG-kh);else if(lm(plus(dag,1))>=16){extra=KG;wat.push("morgen lange loop")}else if(lm(plus(dag,-1))>=25){extra=KG/2;wat.push("gisteren lange loop")}
 kh+=extra;kcal+=extra*4;kh=Math.min((stapel?10:8)*KG,kh);if(tussen(dag,RACE)>56)kcal*=1.05; // tot 8 weken voor Hannover iets extra om spier op te bouwen
 return{kh:Math.round(kh/10)*10,kcal:Math.round(kcal/100)*100,wat:(na===0?"marathon":stapel?"voorraad voor Hannover":wat.length>1&&!/lange loop$/.test(wat[wat.length-1])?wat.slice(0,-1).join(", ")+" en "+wat[wat.length-1]:wat.join(", "))||"rustdag"}}
// Kleur van de balk. Koolhydraten komen in pieken, dus pas na de middag (30%) en na 18 uur (60%) telt achterstand mee. Na 20 uur wordt ze nooit meer oranje of rood: laat bijeten voor een balk hoort niet.
function eetkleur(g,doel,uur){var v=uur<13?0:uur<18?.3:uur<20?.6:0,q=g/doel;return q>=(v?v*.75:.75)?"goed":!v?"":q>=v*.5?"matig":"slecht"}
return{dagdoel:dagdoel,gewicht:gewicht,zetGewicht:zetGewicht,eetkleur:eetkleur,W:W,AGENDA:AGENDA,REIS:REIS,SCHUIF:SCHUIF,VALTWEG:VALTWEG,START:START,RACE:RACE,STARTUUR:STARTUUR,DAG:DAG,GEVOEL:GEVOEL,plus:plus,tussen:tussen,weekdag:weekdag,maandag:maandag,kort:kort,datum:datum,komma:komma,tempo:tempo,naam:naam,keuzes:keuzes,w:w,maak:maak,voorlopig:voorlopig,weken:weken,kine:kine,KINE:KINE,GYM:GYM,GYMOEF:GYMOEF,GYMALT:GYMALT,gymOef:gymOef,gymSleutels:gymSleutels,gymSets:gymSets,gymZoek:gymZoek,gym:gym,gymAlles:gymAlles,gymReeks:gymReeks,gymGewicht:gymGewicht,gymBewaar:gymBewaar,gymVerzet:gymVerzet,stap:stap,kracht:kracht,kineVerzet:kineVerzet,korteSessies:kort_,kortZet:kortZet,kortDagen:kortDagen,herstel:herstel,vragen:vragen,eerste:eerste,nog:nog,zoals:zoals,laagstna:laagstna,sturen:sturen,rustigloop:rustigloop,sprong:sprong,voorstel:voorstel,botst:botst,verzet:verzet,verschil:verschil,snel:snel,marathontempo:marathontempo,HS:HS,ZONES:Z,grens:grens,alarm:alarm,loopscore:loopscore,duurmin:duurmin,suikerdoel:suikerdoel,lang:lang,laagste:laagste,suikerkop:suikerkop,bovengrens:bovengrens,ritscore:ritscore,fietsscore:fietsscore,fietsgrens:fietsgrens,fietsen:fietsen,naamFiets:naamFiets,uurmin:uurmin,gedaan:gedaan}})(typeof module!=="undefined"?require("./zones.js"):Zones);
if(typeof module!=="undefined")module.exports=Plan;
