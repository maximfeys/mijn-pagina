"use strict";
// Alle tekeningen van de loopapp: de grote beelden bovenaan en de grafiek van je loop. Enkel tekenen, geen gegevens ophalen.
var Beeld=(function(){
function f(x){return(Math.round(x*10)/10).toString()}
function t(x,y,s,c,a){return'<text x="'+f(x)+'" y="'+f(y)+'" class="'+(c||"")+'" text-anchor="'+(a||"middle")+'">'+s+'</text>'}
// Een vloeiende lijn door alle punten.
function glad(P){if(!P.length)return"";var d="M"+f(P[0][0])+" "+f(P[0][1]);for(var i=0;i<P.length-1;i++){var a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],e=P[Math.min(P.length-1,i+2)];d+="C"+f(b[0]+(c[0]-a[0])/6)+" "+f(b[1]+(c[1]-a[1])/6)+" "+f(c[0]-(e[0]-b[0])/6)+" "+f(c[1]-(e[1]-b[1])/6)+" "+f(c[0])+" "+f(c[1])}return d}
function punten(l){return"M"+l.map(function(p){return f(p[0])+" "+f(p[1])}).join("L")}
// modus rek: over de volle breedte. Anders blijft de tekening rechts staan in haar juiste verhouding.
function doek(s,rek){return'<svg viewBox="0 0 390 396" preserveAspectRatio="'+(rek?"none":"xMaxYMin meet")+'" aria-hidden="true">'+s+'</svg>'}
// ---- het parcours van de marathon van Hannover: [x, y, afstand in 10 m] ----
// Parcours 2026: LH Hannover, Geoinformation, CC BY 4.0. Vereenvoudigd.
var WEG=[[218.2,215.6,0],[210.7,213.5,25],[207.1,213.9,38],[202.8,216.6,54],[197.8,223.9,84],[202.9,228.0,105],[208.8,227.7,125],[210.5,236.8,155],[222.6,232.9,197],[223.7,234.1,203],[247.9,282.6,380],[251.6,285.3,396],[256.8,296.5,436],[259.2,302.9,459],[260.4,316.8,504],[266.2,327.3,544],[271.7,325.8,563],[278.7,334.6,601],[285.7,339.1,628],[293.2,335.3,655],[264.5,281.3,858],[237.0,221.4,1074],[232.2,215.7,1098],[232.0,213.0,1107],[223.1,194.8,1174],[226.0,190.8,1191],[229.6,190.7,1204],[237.5,180.1,1247],[242.6,182.3,1266],[248.8,191.2,1303],[279.6,169.9,1426],[308.4,147.7,1545],[316.5,144.8,1573],[319.3,141.3,1588],[317.9,138.8,1599],[321.6,131.0,1627],[330.9,122.2,1669],[331.9,120.0,1677],[354.6,114.2,1754],[360.8,110.7,1778],[365.3,110.9,1792],[375.2,105.9,1829],[369.9,96.2,1865],[369.6,92.1,1879],[365.5,89.2,1896],[360.4,82.0,1926],[335.9,97.5,2020],[308.8,109.9,2119],[310.3,114.8,2136],[285.3,127.7,2228],[275.1,131.1,2263],[267.1,136.7,2295],[262.6,138.0,2311],[255.7,144.6,2343],[268.0,149.4,2387],[277.4,163.8,2443],[279.6,169.7,2464],[253.0,187.8,2570],[251.9,185.8,2577],[254.7,179.6,2600],[253.1,169.0,2635],[237.1,173.3,2689],[233.1,178.1,2710],[227.0,174.5,2733],[222.1,169.8,2756],[228.8,163.3,2787],[236.2,158.5,2815],[243.5,146.3,2862],[234.1,141.2,2897],[236.7,135.9,2917],[240.1,133.8,2930],[250.0,133.9,2963],[251.6,126.2,2989],[237.2,125.1,3037],[228.1,128.2,3068],[220.3,150.4,3146],[218.1,152.8,3157],[213.4,152.1,3173],[217.0,115.7,3293],[215.6,97.7,3352],[212.4,97.2,3362],[210.4,95.7,3371],[208.9,92.0,3384],[197.0,96.6,3426],[201.5,111.7,3478],[195.6,114.0,3499],[195.7,116.1,3506],[200.9,125.2,3540],[205.8,138.4,3587],[195.5,150.2,3638],[188.6,152.6,3662],[183.7,149.8,3681],[160.4,142.5,3761],[158.0,145.1,3773],[172.3,164.5,3852],[188.0,181.0,3927],[179.3,177.2,3959],[175.8,182.8,3981],[179.9,191.3,4013],[184.0,192.9,4027],[191.2,183.8,4066],[199.2,192.8,4105],[208.8,210.7,4172],[210.9,212.5,4182],[219.1,215.0,4209]],MEER="M226.1 234.4L230.1 229.8L235.3 233.5L245.3 254.5L259.4 284.4L256.6 288.4L251.4 282.0L238.3 256.0Z";
function plek(m){var i=1;while(i<WEG.length-1&&WEG[i][2]<m)i++;var a=WEG[i-1],b=WEG[i],u=Math.max(0,Math.min(1,(m-a[2])/(b[2]-a[2])));return[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,i]}
// deel: 0 is de start, 1 de finish
function parcours(deel){var eind=WEG[WEG.length-1][2],q=plek(Math.max(12,Math.min(1,deel)*eind)),af=WEG.slice(0,q[2]).concat([q]),d=punten(WEG)+"Z";
 return doek('<path d="'+MEER+'" class="hm"/><path d="'+d+'" class="hr"/><path d="'+d+'" class="hw"/><path d="'+punten(af)+'" class="ha"/>'+[1000,2000,3000].map(function(m){var p=plek(m);return'<circle cx="'+f(p[0])+'" cy="'+f(p[1])+'" r="8.5" class="hk"/>'+t(p[0],p[1]+3.6,m/100,"hkt")}).join("")+'<circle cx="'+f(q[0])+'" cy="'+f(q[1])+'" r="7" class="hp"/>')}
// ---- een beeld per soort training ----
function golf(){var d="M-20 262C70 214 130 304 220 262S350 222 420 252";return doek('<path d="'+d+'V400H-20Z" class="d2"/><path d="'+d+'" class="w9"/>'+[[58,250],[148,275],[238,254],[330,239]].map(function(p){return'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="9" class="wp"/>'}).join(""),true)}
function blokken(n){n=Math.max(2,Math.min(10,n));var u="",x=20,b=Math.min(30,(200-6*n)/n+8),r=Math.min(18,b*.7),tot=n*b+(n-1)*r+12*n,kant=(350-tot)/2;
 function zuil(w,h,c){u+='<rect x="'+f(x)+'" y="'+(338-h)+'" width="'+f(w)+'" height="'+(h+62)+'" rx="5" class="'+c+'"/>';x+=w+6}
 zuil(kant,44,"d2");for(var i=0;i<n;i++){zuil(b,132,"wv");if(i<n-1)zuil(r,30,"d2")}zuil(Math.max(10,370-x),44,"d2");return doek(u,true)}
function weg(){return doek('<path d="M0 226H390V396H0Z" class="d2"/><path d="M187 226H203L427 396H-37Z" class="d3"/><path d="M187 226L-37 396M203 226L427 396" class="w3"/>'+[[236,243,2,2.8],[251,262,3.6,5],[275,293,6.6,9],[314,350,12,17]].map(function(q){return'<path d="M'+f(195-q[2]/2)+" "+q[0]+"H"+f(195+q[2]/2)+"L"+f(195+q[3]/2)+" "+q[1]+"H"+f(195-q[3]/2)+'Z" class="wv"/>'}).join(""),true)}
function schijf(){return doek('<g fill="none"><circle cx="310" cy="300" r="118" class="d2"/><circle cx="310" cy="300" r="118" class="w3"/><circle cx="310" cy="300" r="86" stroke="#fff" stroke-opacity=".35" stroke-width="16"/><circle cx="310" cy="300" r="36" class="w3"/><circle cx="310" cy="300" r="17" class="wv"/></g>')}
// ---- kalender: al je weken, de marathon in het geel ----
// l: [km, soort] met soort af, open of race
function weken(l){var top=Math.max.apply(null,l.map(function(x){return x[0]})),n=l.length,s=214/n;return doek(l.map(function(x,i){var h=Math.max(8,x[0]/top*150);return'<rect x="'+f(162+i*s)+'" y="'+f(262-h)+'" width="'+f(s*.71)+'" height="'+f(h+60)+'" rx="3" class="b-'+x[1]+'"/>'}).join(""))}
// ---- loop: je hartslag over de volle breedte, geel boven de grens ----
function hartlijn(l,R){var hi=Math.max(R+10,Math.max.apply(null,l.map(function(p){return p[1]}))),lo=Math.min(R-30,Math.min.apply(null,l.map(function(p){return p[1]}))),n=l[l.length-1][0]||1,Y=function(v){return 224+(hi-v)*106/(hi-lo)},g=glad(l.map(function(p){return[-6+p[0]/n*402,Y(p[1])]})),y=Y(R);
 return doek('<clipPath id="boven"><rect width="390" height="'+f(y)+'"/></clipPath><path d="'+g+'V400H-6Z" class="d2"/><path d="'+g+'V400H-6Z" class="gv" clip-path="url(#boven)"/><path d="M0 '+f(y)+'H390" class="wg"/><path d="'+g+'" class="w5"/>',true)+'<span class="hgrens" style="top:'+f(y+3)+'px">'+R+'</span>'}
// ---- suiker: per loop van start naar laagst. l: [start of null, laagst], oudste eerst ----
function halters(l){var Y=function(v){return 318-(Math.max(45,Math.min(235,v))-50)*1.62},s=Math.min(28,200/l.length);
 return doek('<rect x="160" y="'+f(Y(180))+'" width="230" height="'+f(Y(70)-Y(180))+'" class="hz2"/>'+t(384,Y(180)+14,"180","hb","end")+t(384,Y(70)-5,"70","hb","end")+l.map(function(p,i){var x=178+i*s,c=p[1]<70?"no":"ja";return(p[0]?'<path d="M'+f(x)+" "+f(Y(p[0]))+"V"+f(Y(p[1]))+'" class="hl '+c+'"/><circle cx="'+f(x)+'" cy="'+f(Y(p[0]))+'" r="5.5" class="ho '+c+'"/>':"")+'<circle cx="'+f(x)+'" cy="'+f(Y(p[1]))+'" r="7.5" class="hv '+c+'"/>'}).join(""))}
// ---- conditie: je tempo nu, vorig jaar en de lijn naar je doel. Punten: [weken voor de marathon, sec per km] ----
function doel(nu,vorig,D,tempo){var al=nu.concat(vorig,[[0,D]]).map(function(p){return p[1]}),hi=Math.max.apply(null,al),lo=Math.min.apply(null,al),X=function(w){return 366-Math.min(21.5,w)*204/21.5},Y=function(s){return 108+(s-lo)*200/Math.max(1,hi-lo)},l=nu[nu.length-1],u="";
 for(var s=Math.ceil((lo+12)/30)*30;s<=hi;s+=30)u+='<path d="M160 '+f(Y(s))+'H390" class="hln"/>'+t(384,Y(s)-5,tempo(s),"hb","end");
 var laag=vorig.length&&vorig.reduce(function(a,b){return b[1]>a[1]?b:a});
 return doek(u+(vorig.length?'<path d="'+glad(vorig.map(function(p){return[X(p[0]),Y(p[1])]}))+'" class="hw"/>'+t(X(laag[0]),Y(laag[1])+20,"vorig jaar","hb"):"")+'<path d="M'+f(X(l[0]))+" "+f(Y(l[1]))+"L"+X(0)+" "+f(Y(D))+'" class="hst"/>'+(nu.length>1?'<path d="'+punten(nu.map(function(p){return[X(p[0]),Y(p[1])]}))+'" class="ha"/>':"")+'<circle cx="'+f(X(l[0]))+'" cy="'+f(Y(l[1]))+'" r="8" class="hp"/><circle cx="'+X(0)+'" cy="'+f(Y(D))+'" r="8" class="hd"/>'+t(X(0),Y(D)-15,tempo(D),"hg"))}
// ---- gymprogressie: je laatste keren als trap ----
function trap(l){var hi=Math.max.apply(null,l),lo=Math.min.apply(null,l),n=l.length;return doek(l.map(function(v,i){var h=hi===lo?130:60+(v-lo)*130/(hi-lo),x=380-(n-i)*52;return'<rect x="'+x+'" y="'+f(352-h)+'" width="44" height="'+f(h)+'" rx="6" class="'+(i===n-1?"wv":"d2")+'"/>'+t(x+22,343-h,f(v).replace(".",","),"wt")}).join(""))}
// ---- De grafiek van je loop: suiker, hartslag, tempo, cadans en eten op dezelfde tijdlijn ----
// Eten en insuline zien er precies uit als in de suikerapp: groene bolletjes met de gram, blauwe staven met de eenheden.
var B=350,LINKS=8;
var LAGEN=[["suiker","Suiker"],["hs","Hartslag"],["tempo","Tempo"],["cad","Cadans"],["eten","Eten"]];
function spreid(x,b){for(var r=0;r<80;r++){for(var j=1;j<x.length;j++){var o=b-(x[j]-x[j-1]);if(o>.01){x[j]+=o/2;x[j-1]-=o/2}}if(x.length){x[0]=Math.max(b/2,x[0]);x[x.length-1]=Math.min(B-b/2,x[x.length-1])}}return x}
// g: {van, tot, E (einde van de loop, in minuten), reeks [[min, tempo, hartslag, cadans]], g [[min, glucose]], eten [[min, gram]], snel [[min, eenheden]], R, aan {}, uur (min -> tekst), nu}
function as(g){return function(m){return LINKS+(m-g.van)*(B-2*LINKS)/(g.tot-g.van)}}
function schaal(g){var S={},sk=(g.g||[]).filter(function(p){return p[0]>=g.van&&p[0]<=g.tot}),hoog=sk.reduce(function(m,p){return Math.max(m,p[1]+10)},215);S.suiker=function(v){return 140-(Math.max(v,40)-40)*128/(hoog-40)};
 function rek(i,marge,om,erbij){var l=g.reeks.map(function(p){return p[i]}).filter(Boolean).sort(function(a,b){return a-b});if(!l.length)return null;var lo=l[Math.floor(l.length*.03)],hi=l[Math.ceil(l.length*.97)-1];if(erbij){lo=Math.min(lo,erbij);hi=Math.max(hi,erbij)}lo-=marge;hi+=marge;return function(v){var q=Math.max(0,Math.min(1,(v-lo)/(hi-lo)));return om?16+q*118:134-q*118}}
 S.hs=rek(2,8,false,g.R);S.tempo=rek(1,g.marge||25,true);S.cad=rek(3,12,false);return S}
// Onder deze waarde kleurt je suiker rood: tijdens de training de ondergrens van het doel, ervoor en erna 70.
function grens(g,m){return m>=0&&m<=g.E?g.laag||70:70}
function lijn(l,X,Y,gat,c){var d="",v=null;l.forEach(function(p){d+=(v===null||p[0]-v>gat?"M":"L")+f(X(p[0]))+" "+f(Y(p[1]));v=p[0]});return d?'<path d="'+d+'" class="lg '+c+'"/>':""}
function grafiek(g){var X=as(g),S=schaal(g),u="",aan=g.aan,ruim=g.van<0||g.tot>g.E+.5,stap=g.reeks.length>1?Math.max(1.6,2.6*(g.reeks[1][0]-g.reeks[0][0])):2,y=150;
 if(ruim)u+='<rect x="'+f(X(Math.max(0,g.van)))+'" y="0" width="'+f(X(Math.min(g.E,g.tot))-X(Math.max(0,g.van)))+'" height="146" rx="4" class="vak"/>';
 // het doel: tijdens de training g.laag tot 180, ervoor en erna 70 tot 180
 if(aan.suiker){var a_=ruim?X(Math.max(0,g.van)):0,z_=ruim?X(Math.min(g.E,g.tot)):B,y18=f(S.suiker(180)),yl=f(S.suiker(g.laag||70)),y7=f(S.suiker(70));
  u+='<path d="'+(ruim?"M0 "+y18+"H"+B+"V"+y7+"H"+f(z_)+"V"+yl+"H"+f(a_)+"V"+y7+"H0Z":"M0 "+y18+"H"+B+"V"+yl+"H0Z")+'" class="zone"/>'+t(B,S.suiker(180)+12,"180","","end")+t(ruim?Math.max(26,a_-4):B,S.suiker(g.laag||70)+(ruim?11:-4),g.laag||70,"","end");if(ruim&&B-z_>24)u+=t(B,S.suiker(70)-4,"70","","end")}
 if(aan.hs&&S.hs)u+='<path d="M0 '+f(S.hs(g.R))+"H"+B+'" class="gr"/>'+t(2,S.hs(g.R)-4,g.R,"rood","start");
 [["tempo",1],["cad",3],["hs",2]].forEach(function(q){if(aan[q[0]]&&S[q[0]])u+=lijn(g.reeks.filter(function(p){return p[q[1]]}).map(function(p){return[p[0],p[q[1]]]}),X,S[q[0]],stap,"l-"+q[0])});
 var sk=(g.g||[]).filter(function(p){return p[0]>=g.van&&p[0]<=g.tot});if(aan.suiker){u+=lijn(sk,X,S.suiker,20,"l-suiker");sk.forEach(function(p){if(p[1]<grens(g,p[0]))u+='<circle cx="'+f(X(p[0]))+'" cy="'+f(S.suiker(p[1]))+'" r="3" class="no"/>'});if(sk.length<2)u+=t(B/2,S.suiker(110),"geen suiker gemeten")}
 if(aan.eten){var in_=function(p){return p[0]>=g.van&&p[0]<=g.tot},uitgesmeerd=g.eten.filter(function(p){return p[2]&&p[2][1]>g.van&&p[2][0]<g.tot}),et=g.eten.filter(function(p){return!p[2]&&in_(p)}),sn=g.snel.filter(in_);
  spreid(et.map(function(p){return X(p[0])}),30).forEach(function(x,i){u+='<path d="M'+f(X(et[i][0]))+' 142V158" class="hapl"/><rect x="'+f(x-14)+'" width="28" y="156" height="21" rx="10.5" class="hap"/>'+t(x,171,Math.round(et[i][1]),"hapt")});if(et.length)y=182;
  // over je hele training verdeeld: een lange balk in plaats van een bolletje
  uitgesmeerd.forEach(function(p){var a=X(Math.max(g.van,p[2][0])),z=X(Math.min(g.tot,p[2][1])),br=Math.max(28,z-a),yy=y===150?156:y,s=Math.round(p[1])+(br>150?" g"+(p[3]?" "+String(p[3]).replace(/[&<>"]/g,""):"")+", verspreid":"");a=Math.max(0,Math.min(B-br,(a+z-br)/2));u+='<rect x="'+f(a)+'" width="'+f(br)+'" y="'+yy+'" height="21" rx="10.5" class="hap"/>'+t(a+br/2,yy+15,s,"hapt");y=yy+26});
  if(sn.length){var top=sn.reduce(function(m,p){return Math.max(m,p[1])},6),voet=y+58;spreid(sn.map(function(p){return X(p[0])}),24).forEach(function(x,i){var h=Math.max(12,sn[i][1]/top*40);u+='<path d="M'+f(x-9)+" "+voet+"v"+f(4-h)+"q0-4 4-4h10q4 0 4 4v"+f(h-4)+'z" class="staaf"/>'+t(x,voet-h-5,String(sn[i][1]).replace(".",","),"staaft")});y=voet+2}
  if(!et.length&&!sn.length&&!uitgesmeerd.length){u+=t(B/2,170,ruim?"niets gegeten of gespoten":"niets gegeten tijdens het "+(g.fiets?"fietsen":"lopen"));y=182}}
 u+='<path d="M0 '+y+"H"+B+'" class="ln"/>';var m=[g.van,g.tot];if(ruim)m.splice(1,0,0,g.E);else m.splice(1,0,g.E/2);
 var vorig=-99;m.forEach(function(q,i){var x=X(q),a=i===0?"start":i===m.length-1?"end":"middle",xx=i===0?0:i===m.length-1?B:x;if(i>0&&i<m.length-1&&(x-vorig<44||B-x<62))return;vorig=xx;u+=t(xx,y+16,g.uur(q),"",a)});
 return{svg:'<svg viewBox="0 0 '+B+" "+(y+20)+'" role="img" aria-label="'+(g.fiets?"Je rit":"Je loop")+' op één tijdlijn">'+u+'<g class="wijzer"></g></svg>',voet:y}}
// Waarden op minuut m, en de wijzer die ze aanduidt.
function lees(g,m){m=Math.max(g.van,Math.min(g.tot,m));var S=schaal(g),X=as(g),bij=function(l,max){return l.reduce(function(a,p){var d=Math.abs(p[0]-m);return d<=max&&(!a||d<Math.abs(a[0]-m))?p:a},null)},r=bij(g.reeks,2),s=bij(g.g||[],6),marge=Math.max(2,(g.tot-g.van)/30),h=bij(g.eten.filter(function(p){return!p[2]}),marge)||g.eten.filter(function(p){return p[2]&&m>=p[2][0]&&m<=p[2][1]})[0]||null,i=bij(g.snel,marge),u="",w={suiker:s&&s[1],tempo:r&&r[1],hs:r&&r[2],cad:r&&r[3]||null,eten:h&&h[1],snel:i&&i[1]};
 u='<path d="M'+f(X(m))+' 2V146" class="wijs"/>';["tempo","cad","hs","suiker"].forEach(function(n){if(g.aan[n]&&w[n]&&S[n])u+='<circle cx="'+f(X(m))+'" cy="'+f(S[n](w[n]))+'" r="5.5" class="stip l-'+n+'"/>'});return{m:m,w:w,svg:u}}
function minuut(g,deel){return g.van+(deel*B-LINKS)*(g.tot-g.van)/(B-2*LINKS)}
return{parcours:parcours,golf:golf,blokken:blokken,weg:weg,schijf:schijf,weken:weken,hartlijn:hartlijn,halters:halters,doel:doel,trap:trap,LAGEN:LAGEN,grafiek:grafiek,lees:lees,minuut:minuut}})();
if(typeof module!=="undefined")module.exports=Beeld;
