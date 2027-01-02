"use strict";
// Maakt van het overzicht voor je diabetesteam een pdf, volledig op dit toestel. Enkel tekst, tabellen en de tekening van de gemiddelde dag.
(function(){
// begin pdf
// Breedte per teken van Helvetica (32 tot 126), in duizendsten.
var BR=[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
var EXTRA={"€":128,"…":133,"‘":145,"’":146,"“":147,"”":148,"•":149,"–":150,"—":151};
function codes(s){return Array.from(String(s).replace(/≥/g,">=").replace(/≤/g,"<=").replace(/−/g,"-").replace(/\u00a0/g," ").replace(/\u00ad/g,"")).map(function(c){var n=c.codePointAt(0);return EXTRA[c]||(n>=32&&n<127||n>=160&&n<256?n:63)})}
function breed(s,g,vet){return codes(s).reduce(function(a,c){return a+(c<127?BR[c-32]:c===151?1000:556)},0)*g/1000*(vet?1.07:1)}
function regels(s,g,w,vet){var uit=[],r="";String(s).split(/\s+/).filter(Boolean).forEach(function(x){var t=r?r+" "+x:x;if(r&&breed(t,g,vet)>w){uit.push(r);r=x}else r=t});if(r)uit.push(r);return uit.length?uit:[""]}
function kl(h){var m=/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(h||"");return m?[1,2,3].map(function(i){return parseInt(m[i],16)/255}):[.08,.16,.25]}
function licht(k,o){return k.map(function(x){return 1-(1-x)*o})}
var n2=function(x){return(Math.round(x*100)/100).toString()};
// blokken: {s:"h1"|"h2"|"p"|"klein"|"tabel"|"beeld", ...}. Geeft de bytes van de pdf.
function pdfMaak(blokken){var B=595,H=842,M=42,W=B-2*M,blad=[],c=[],y=M;
 function nieuw(){c=[];blad.push(c);y=M}
 function past(h){if(y+h>H-M)nieuw()}
 function tekst(x,yy,s,g,vet,k,anker){var w=anker?breed(s,g,vet):0,q=k||[.08,.16,.25];c.push("BT /"+(vet?"F2":"F1")+" "+n2(g)+" Tf "+q.map(n2).join(" ")+" rg "+n2(x-(anker==="end"?w:anker==="middle"?w/2:0))+" "+n2(H-yy)+" Td <"+codes(s).map(function(a){return a.toString(16).padStart(2,"0")}).join("")+"> Tj ET")}
 function alinea(s,g,vet,k,na){regels(s,g,W,vet).forEach(function(r){past(g*1.4);y+=g*1.1;tekst(M,y,r,g,vet,k);y+=g*.3});y+=na}
 function lijn(yy,k){c.push(k.map(n2).join(" ")+" RG .6 w "+M+" "+n2(H-yy)+" m "+(B-M)+" "+n2(H-yy)+" l S")}
 function tabel(l){var n=Math.max.apply(null,l.map(function(r){return r.length})),g=9.5,nodig=[],i;
  for(i=0;i<n;i++)nodig.push(Math.min(230,Math.max.apply(null,l.map(function(r){return(r[i]||[]).reduce(function(m,t){return Math.max(m,breed(t,g,true))},0)}))+12));
  var som=nodig.reduce(function(a,b){return a+b},0),f=som>W?W/som:1,X=[M];nodig.forEach(function(w,j){X.push(X[j]+w*f+(som<W?(W-som)/n:0))});
  l.forEach(function(r,ri){var cel=r.map(function(t,j){return t.reduce(function(a,z){return a.concat(regels(z,g,X[j+1]-X[j]-8,!ri))},[])}),h=Math.max.apply(null,cel.map(function(q){return q.length}))*g*1.35+7;past(h);
   cel.forEach(function(q,j){q.forEach(function(t,k){tekst(X[j],y+g+3+k*g*1.35,t,g,!ri,ri?null:[.36,.44,.52])})});y+=h;lijn(y,[.87,.9,.94])});y+=6}
 function beeld(b){var f=W/b.w,h=b.h*f;past(h+6);var X=function(x){return n2(M+x*f)},Y=function(v){return n2(H-(y+v*f))};
  b.l.forEach(function(e){var k=e.vul&&licht(kl(e.vul),e.dekking||1),s=e.lijn&&kl(e.lijn),v=(k?k.map(n2).join(" ")+" rg ":"")+(s?s.map(n2).join(" ")+" RG "+n2((e.dikte||1)*f)+" w ":"");
   if(e.t==="tekst")tekst(M+e.x*f,y+e.y*f,e.s,Math.max(7,11*f),false,[.27,.38,.48],e.anker);
   else c.push(v+e.p.map(function(q,i){return X(q[0])+" "+Y(q[1])+(i?" l":" m")}).join(" ")+(k?" h f":" S"))});y+=h+6}
 nieuw();blokken.forEach(function(b){if(b.s==="h1")alinea(b.t,20,true,null,2);else if(b.s==="h2"){past(60);y+=12;alinea(b.t,13,true,null,3)}else if(b.s==="p")alinea(b.t,10.5,false,null,4);else if(b.s==="klein")alinea(b.t,8.5,false,[.36,.44,.52],4);else if(b.s==="tabel")tabel(b.l);else if(b.s==="beeld")beeld(b)});
 var o=["<</Type/Catalog/Pages 2 0 R>>","<</Type/Pages/Count "+blad.length+"/Kids["+blad.map(function(_,i){return(5+2*i)+" 0 R"}).join(" ")+"]>>"];["Helvetica","Helvetica-Bold"].forEach(function(f){o.push("<</Type/Font/Subtype/Type1/BaseFont/"+f+"/Encoding/WinAnsiEncoding>>")});
 blad.forEach(function(p,i){c=p;tekst(B-M,H-22,(i+1)+" van "+blad.length,8,false,[.5,.56,.62],"end");var s=p.join("\n");o.push("<</Type/Page/Parent 2 0 R/MediaBox[0 0 "+B+" "+H+"]/Resources<</Font<</F1 3 0 R/F2 4 0 R>>>>/Contents "+(6+2*i)+" 0 R>>");o.push("<</Length "+s.length+">>\nstream\n"+s+"\nendstream")});
 var u="%PDF-1.4\n",plek=[];o.forEach(function(x,i){plek.push(u.length);u+=(i+1)+" 0 obj\n"+x+"\nendobj\n"});var x0=u.length;u+="xref\n0 "+(o.length+1)+"\n0000000000 65535 f \n"+plek.map(function(p){return String(p).padStart(10,"0")+" 00000 n \n"}).join("")+"trailer\n<</Size "+(o.length+1)+"/Root 1 0 R>>\nstartxref\n"+x0+"\n%%EOF\n";
 return Uint8Array.from(u,function(ch){return ch.charCodeAt(0)})}
// einde pdf
function tekstVan(e){return e.textContent.replace(/\s+/g," ").trim()}
// Een cel: elke <br> of <small> is een nieuwe regel.
function cel(e){var h=e.cloneNode(true);Array.prototype.forEach.call(h.querySelectorAll("br"),function(b){b.replaceWith("\n")});return h.textContent.split("\n").map(function(t){return t.trim()}).filter(Boolean)}
function tekening(s){var v=s.getAttribute("viewBox").split(" ").map(Number),g=function(e,a){return Number(e.getAttribute(a))},l=[];Array.prototype.forEach.call(s.children,function(e){var n=e.tagName.toLowerCase(),vul=e.getAttribute("fill"),k={vul:vul&&vul!=="none"?vul:null,lijn:e.getAttribute("stroke"),dikte:Number(e.getAttribute("stroke-width"))||1,dekking:Number(e.getAttribute("fill-opacity"))||1};
  if(n==="rect"){var x=g(e,"x"),y=g(e,"y"),b=g(e,"width"),h=g(e,"height");l.push(Object.assign(k,{p:[[x,y],[x+b,y],[x+b,y+h],[x,y+h]]}))}else if(n==="line")l.push(Object.assign(k,{vul:null,p:[[g(e,"x1"),g(e,"y1")],[g(e,"x2"),g(e,"y2")]]}));
  else if(n==="text")l.push({t:"tekst",x:g(e,"x"),y:g(e,"y"),s:e.textContent,anker:e.getAttribute("text-anchor")});else if(n==="path")l.push(Object.assign(k,{p:e.getAttribute("d").replace(/[MLZ]/g," ").trim().split(/\s+/).map(Number).reduce(function(a,z,i){if(i%2)a[a.length-1].push(z);else a.push([z]);return a},[])}))});return{s:"beeld",w:v[2],h:v[3],l:l}}
function lees(e,uit){Array.prototype.forEach.call(e.children,function(k){var n=k.tagName.toLowerCase();if(n==="h1"||n==="h2"||n==="h3")uit.push({s:n==="h1"?"h1":"h2",t:tekstVan(k)});else if(n==="table")uit.push({s:"tabel",l:Array.prototype.map.call(k.rows,function(r){return Array.prototype.map.call(r.cells,cel)})});else if(n==="svg")uit.push(tekening(k));
  else if(n==="small")uit.push({s:"klein",t:tekstVan(k)});else if(n==="p"){if(k.children.length===1&&k.firstElementChild.tagName==="SMALL"&&tekstVan(k)===tekstVan(k.firstElementChild))uit.push({s:"klein",t:tekstVan(k)});else uit.push({s:"p",t:tekstVan(k)})}else if(n!=="details"&&n!=="style"&&n!=="button"&&n!=="br")lees(k,uit)});return uit}
if(typeof window!=="undefined")window.Overzicht=function(html,vragen){var b=lees(new DOMParser().parseFromString(html,"text/html").body,[]);if(vragen.length){var i=b.findIndex(function(x){return x.s==="h2"});b.splice.apply(b,[i<0?b.length:i,0,{s:"h2",t:"Mijn vragen"}].concat(vragen.map(function(v){return{s:"p",t:"•  "+v}})))}return pdfMaak(b)};
})();
