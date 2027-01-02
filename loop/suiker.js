"use strict";
// Je glucose en actieve insuline van nu. Deze functies zijn letterlijk die van de suikerapp (Website/site/app.js).
// test_loop.js weigert elk verschil, en vergelijkt het resultaat van beide apps. Verander ze dus altijd in beide bestanden.
var Suiker=(function(){
// begin zelfde
var PIEK=75,DUUR=360,WACHT=10;
function deel(min){var t=min-WACHT;if(t<=0)return 1;if(t>=DUUR)return 0;
 var tau=PIEK*(1-PIEK/DUUR)/(1-2*PIEK/DUUR),a=2*tau/DUUR,S=1/(1-a+(1+a)*Math.exp(-DUUR/tau));
 return 1-S*(1-a)*((t*t/(tau*DUUR*(1-a))-t/tau-1)*Math.exp(-t/tau)+1)}
function geldig(x){return Array.isArray(x)&&x.length===2&&isFinite(x[0])&&typeof x[0]==="number"&&typeof x[1]==="number"&&x[1]>0&&x[1]<=100}
function snelUit(regels){var l=[];regels.split("\n").forEach(function(r){var d=r.split(";");if(d[1]==="Snelle insuline (E)"){var e=Number(d[2].replace(",","."));if(e!==0)l.push([Date.parse(d[0])/1000,e])}});return l}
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
function versUit(j){if(!j||!Array.isArray(j.files)||j.files.length>=300)throw new Error("onvolledig");var l=[],haal=[];
 j.files.forEach(function(f){var m=/^invoer\/([^\/]+\.txt)$/.exec(f.filename);if(!m||f.status==="removed")return;
  // GitHub noemt een nieuw bestand soms "renamed" als er tegelijk een gelijkaardig verdween; dan staat niet alles in patch
  if(f.status==="added"&&typeof f.patch==="string")l.push(versRij(m[1],f.patch.split("\n").filter(function(x){return x.charAt(0)==="+"}).map(function(x){return x.slice(1)}).join("\n")));else haal.push(m[1])});
 return{l:l,haal:haal}}
function versRij(naam,tekst){return{naam:naam,regels:tekst.split("\n").map(function(x){return x.trim()}).filter(function(x){return/^[^;]+;[^;]+;[^;]+$/.test(x)}).join("\n")+"\n"}}
function pauzelijst(server,rij,soort){var l=(server||[]).map(function(x){return x.slice()}),stop=[];
 rij.forEach(function(r){r.regels.split("\n").forEach(function(x){var d=x.split(";");if(d[1]!==(soort||"Pauze"))return;var a=Math.floor(Date.parse(d[0])/1000),w=d[2].split("|")[0],b=/^(vanavond|morgen)$/.test(w)&&!isNaN(a)?einde(a*1000,w)/1000:Math.floor(Date.parse(w)/1000);
  if(w==="stop"&&!isNaN(a))stop.push(a);if(isNaN(a)||isNaN(b))return;l=l.filter(function(y){return y[0]!==a});if(b>a)l.push([a,b])})});
 return l.map(function(y){return[y[0],stop.reduce(function(m,s){return y[0]<=s&&s<m?s:m},y[1])]}).filter(function(y){return y[1]>y[0]}).sort(function(x,y){return x[0]-y[0]})}
function inPeriode(l,t){return l.some(function(x){return x[0]<=t&&t<=x[1]})}
function einde(d,wat){var e=new Date(d);if(wat==="vanavond"){if(e.getHours()>=3)e.setDate(e.getDate()+1);e.setHours(3,0,0,0)}else{if(e.getHours()>=6)e.setDate(e.getDate()+1);e.setHours(12,0,0,0)}return e}
// einde zelfde
// Alle invoer: van dit toestel plus wat er sinds de laatste berekening bij GitHub bijkwam, elk bestand een keer.
function alle(rij,vers){var n={};rij.forEach(function(r){n[r.naam]=1});return rij.concat(vers.filter(function(r){return!n[r.naam]}))}
// d: deel "nu" van het pakket. zet: verbeteringen van de server. gelezen: is alles gelezen wat er na het pakket bijkwam? iv: {zet, toepas}, zie app.js.
// Geeft {g: [tijd, waarde] of null, gred, e: getal of null, ered}. Weet de app iets niet zeker, dan is er geen getal.
function nu(d,zet,rij,vers,gelezen,t,iv){var u={g:null,gred:"",e:null,ered:""};
 if(!d){u.gred=u.ered="geen gegevens";return u}if(!gelezen){u.gred=u.ered="nieuwe invoer lezen";return u}
 var l=alle(rij,vers),sf=pauzelijst(d.sensor,l,"Sensor"),g=(d.g||[]).filter(function(p){return!inPeriode(sf,p[0])}).pop();
 if(inPeriode(sf,t))u.gred="sensor klopt niet";else if(!g||t-g[0]>1800)u.gred="geen recente meting";else u.g=g;
 if(pauzelijst(d.pauzes,l).some(function(x){return x[0]<=t&&t<x[1]+22200})){u.ered="onbekend door je pauze";return u}
 var s=d.spuiten;if(s&&s.nakijken){u.ered="controleer je invoer";return u}
 var q=spuitlijst(s,l,[]);if(!q){u.ered="gegevens ontbreken";return u}
 u.e=actieveInsuline(iv.toepas("snel",q,zet||[],iv.zet(zet||[],l)),t);return u}
return{nu:nu,versUit:versUit,versRij:versRij}})();
if(typeof module!=="undefined")module.exports=Suiker;
