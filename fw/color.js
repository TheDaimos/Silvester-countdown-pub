// Fireworks Simulation Engine · curated palettes in linear light (Weather Station Premium, Claude)
// Spec palettes (sRGB hex) are converted once to linear RGB; all mixing happens in linear light, tonemapping last.
export const srgbToLinear=c=>c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4);
export function hexLin(hex){const h=hex.replace('#','');const v=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255);return v.map(srgbToLinear);}
const P=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,v.map(hexLin)]));
export const PALETTES=P({
 gold:['#fff5cf','#efca78','#dba344','#b87b2c','#81421d'],
 platinum:['#ffffff','#edf3ff','#c8d8ec','#9eaec8'],
 sapphire:['#2447e8','#477bff','#81b9ff','#f1cf82'],
 ruby:['#a50930','#ef2049','#ff6f80','#fff0cb'],
 purple:['#5523af','#8c44e6','#c15bf2','#f1c1ff'],
 emerald:['#08784d','#16d988','#7cf7c8','#a0eaff'],
 copper:['#ffefd0','#ffce7a','#eea13c','#cc6627']});
// Named star colours (the bright "lit" colour of a burning star, linear) – picked from the palettes so gold never reads
// flat yellow and silver never a uniform grey.
export const STAR={
 gold:PALETTES.gold[1],whitegold:PALETTES.gold[0],amber:PALETTES.copper[2],ember:PALETTES.gold[4],
 silver:PALETTES.platinum[1],white:PALETTES.platinum[0],ice:PALETTES.emerald[3],
 red:PALETTES.ruby[1],rose:PALETTES.ruby[2],blue:PALETTES.sapphire[1],sky:PALETTES.sapphire[2],
 green:PALETTES.emerald[1],mint:PALETTES.emerald[2],purple:PALETTES.purple[1],violet:PALETTES.purple[2],lilac:PALETTES.purple[3],
 champagne:PALETTES.ruby[3],copper:PALETTES.copper[3]};
// colour journeys of one star (spec: Rot→Gold, Blau→Silber, Violett→Weiß, Gold→Blau, Rot→Grün, Weiß→Amber→Rotglut)
export const JOURNEYS={
 'red-gold':['red','gold'],'blue-silver':['blue','silver'],'violet-white':['violet','white'],'gold-blue':['gold','blue'],'red-green':['red','green'],
 'white-amber-ember':['white','amber','ember'],whitegold:['whitegold','gold','amber'],'ember-red':['amber','copper','red','rose'],sparkle:['white','silver','champagne'],platinum:['white','silver','silver'],gold:['gold','amber','ember'],silver:['white','silver','ice'],
 red:['red','rose'],blue:['blue','sky'],green:['green','mint'],purple:['purple','violet'],champagne:['champagne','gold','amber','ember']};
export const VARIANTS={
 'ruby-gold':['red-gold','gold'],'blue-silver':['blue-silver','silver'],'blue-gold':['blue','gold'],'emerald-silver':['green','silver'],
 'purple-gold':['purple','gold'],'gold-tips':['gold','red-gold'],'red-white-gold':['red','white-amber-ember','gold'],'ice-silver':['silver','blue-silver']};
export const lerp3=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
// colour of a journey at progress u (0..1); smooth between stops
export function journeyColor(name,u){const stops=(JOURNEYS[name]||[name]).map(k=>STAR[k]||STAR.gold);if(stops.length===1)return stops[0];const x=Math.min(.9999,Math.max(0,u))*(stops.length-1),i=Math.floor(x),f=x-i;const s=f*f*(3-2*f);return lerp3(stops[i],stops[i+1],s);}
