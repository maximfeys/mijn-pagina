"use strict";
// De enige plaats met hartslaggrenzen, voor lopen en fietsen. plan.js, app.js en loop.py lezen ze hier.
// zones: [naam, van, tot, waarvoor], zoals op je Apple Watch. doel: waar je tijdens een marathonblok op mikt, binnen zone 3.
// speling: zoveel slagen onder de zone mag je hartslag aan het begin van een stuk nog zitten, want ze moet eerst stijgen.
// Tussen de accolades staat gewone JSON: loop.py leest hetzelfde stuk.
var Zones={
 "lopen":{"zones":[["Herstel",null,142,"inlopen, uitlopen, pauzes"],["Rustig",143,160,"rustige en lange lopen"],["Marathontempo",161,177,"marathonblokken"],["Drempel",178,187,"drempelblokken"],["Interval",188,null,"korte, snelle stukken"]],
  "doel":[165,176],"speling":{"rustig":33,"tempo":10,"drempel":13}},
 "fietsen":{"zones":[["Herstel",null,134,"losrijden"],["Rustig",135,151,"rustige en lange ritten"],["Tempo",152,169,"tempoblokken"],["Drempel",170,179,"drempelblokken"],["Interval",180,null,"korte, harde stukken"]],
  "doel":[152,169],"speling":{"rustig":45,"tempo":7,"drempel":15}}
};
if(typeof module!=="undefined")module.exports=Zones;
