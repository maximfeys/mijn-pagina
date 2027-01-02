"use strict";
// De grote beelden bovenaan Ratio, Inzicht en Hypo's. Enkel tekenen: elk cijfer komt uit app.js of extra.js.
window.Beeld=(function(){
function f(x){return(Math.round(x*10)/10).toString()}
function doek(s){return'<svg viewBox="0 0 390 396" preserveAspectRatio="xMaxYMin meet" aria-hidden="true">'+s+'</svg>'}
function t(x,y,s,a){return'<text x="'+f(x)+'" y="'+f(y)+'" text-anchor="'+(a||"middle")+'">'+s+'</text>'}
// Je laatste keren in deze situatie, oudste eerst: [ratio, goed, datum, ratio als tekst]. Vol is goed, open niet.
function keren(l){var w=l.map(function(k){return k[0]}),lo=Math.min.apply(null,w),hi=Math.max.apply(null,w),n=l.length,X=function(i){return 186+i*170/(n-1)},Y=function(v){return hi===lo?214:276-(v-lo)*124/(hi-lo)};
 return doek('<path d="M'+l.map(function(k,i){return f(X(i))+" "+f(Y(k[0]))}).join("L")+'" class="draad"/>'+l.map(function(k,i){return'<circle cx="'+f(X(i))+'" cy="'+f(Y(k[0]))+'" r="9" class="'+(k[1]?"raak":"mis")+'"/>'+t(X(i),Y(k[0])-17,k[3])+t(X(i),316,k[2])}).join(""))}
// l: percentage per dag, oudste eerst. De gele lijn is de richtlijn.
function dagen(l){var n=l.length,s=208/n,Y=function(p){return 330-(Math.max(25,p)-30)*3.1},u="";l.forEach(function(p,i){u+='<rect x="'+f(168+i*s)+'" y="'+f(Y(p))+'" width="'+f(s*.7)+'" height="'+f(400-Y(p))+'" rx="4" class="'+(p>=70?"vol":"half")+'"/>'});return doek(u+'<path d="M158 '+f(Y(70))+'H390" class="lijn"/>'+t(164,Y(70)-7,"70%","end"))}
// l: aantal per blok van 3 uur, vanaf middernacht. Het drukste blok is donker.
function klok(l){var X=274,Y=222,top=Math.max.apply(null,l),u='<circle cx="'+X+'" cy="'+Y+'" r="88" class="vlak"/>',P=function(h,q){var a=h/24*2*Math.PI-Math.PI/2;return f(X+q*Math.cos(a))+" "+f(Y+q*Math.sin(a))};
 l.forEach(function(n,j){if(!n)return;var q=32+n/top*54,a=j*3+.12,b=j*3+2.88;u+='<path d="M'+P(a,q)+"A"+f(q)+" "+f(q)+" 0 0 1 "+P(b,q)+"L"+P(b,27)+"A27 27 0 0 0 "+P(a,27)+'Z" class="'+(n===top?"vol":"half")+'"/>'});
 [0,6,12,18].forEach(function(h){var p=P(h,101).split(" ");u+=t(+p[0],+p[1]+4,String(h))});return doek(u)}
return{keren:keren,dagen:dagen,klok:klok}})();
