// Fireworks Simulation Engine · wind adapter (Weather Station Premium, Claude)
// Meteorological direction D (degrees, the direction the wind COMES FROM) → world vector the air moves TO:
//   east = −sin(D)·speed, north = −cos(D)·speed   (spec: "Weltvektor Ost=−sin(D), Nord=−cos(D)")
// The view looks towards azimuth V (clockwise from north). Screen-right = (cos V, −sin V) in (east, north);
// towards the viewer = −(sin V, cos V). Ground wind is an artistic approximation, not a height profile.
const DEG=Math.PI/180;
export const UNIT={'km/h':1/3.6,'m/s':1,mph:0.44704,kn:0.514444,kt:0.514444,knots:0.514444,'ft/s':0.3048};
export function toMS(v,unit='km/h'){const f=UNIT[String(unit||'').toLowerCase()]??UNIT[String(unit||'')];return Number.isFinite(v)&&f?v*f:NaN;}
export function worldWind(dirDeg,speedMS){if(!Number.isFinite(dirDeg)||!Number.isFinite(speedMS))return {east:0,north:0};return {east:-Math.sin(dirDeg*DEG)*speedMS,north:-Math.cos(dirDeg*DEG)*speedMS};}
export function projectWind(w,viewAz=0){const c=Math.cos(viewAz*DEG),s=Math.sin(viewAz*DEG);return {x:w.east*c-w.north*s,z:-(w.east*s+w.north*c)};}
// Validated input from WS90/AIE (or the simulator). Missing, stale or unavailable values are reported as such and
// fall back to calm (neutral, nothing invented).
export function windInput({direction,speed,gust,unit='km/h',ageSec=0,maxAgeSec=900,source='sim'}={}){
 const sp=toMS(+speed,unit),gu=toMS(+gust,unit),dir=+direction;
 const issues=[];if(!Number.isFinite(sp)||sp<0)issues.push('speed');if(!Number.isFinite(dir)||dir<0||dir>360)issues.push('direction');if(Number.isFinite(ageSec)&&ageSec>maxAgeSec)issues.push('stale');
 if(issues.length)return {ok:false,issues,source,dir:0,speed:0,gust:0,label:'Wind: keine gültigen Daten ('+issues.join(', ')+') – neutral'};
 return {ok:true,issues,source,dir,speed:sp,gust:Number.isFinite(gu)&&gu>=sp?gu:sp,label:'Wind '+Math.round(sp*3.6)+' km/h aus '+Math.round(dir)+'°'};}
// Smoothly varying wind field: mean + coherent gust envelope (no jumps). Deterministic in simulation time.
export class WindField{
 constructor(){this.set({ok:false});this.viewAz=0;this.cur={x:0,z:0};}
 set(input,viewAz=this.viewAz){this.input=input;this.viewAz=viewAz;const w=projectWind(worldWind(input.dir,input.speed),viewAz),g=projectWind(worldWind(input.dir,input.gust),viewAz);this.mean=w;this.gustV=g;}
 // gust factor 0..1: sum of slow sines (coherent), so gusts swell and fade over seconds
 at(t){const m=this.mean,g=this.gustV,f=Math.max(0,.5*Math.sin(t*.37)+.3*Math.sin(t*.91+1.3)+.2*Math.sin(t*1.73+2.1));return {x:m.x+(g.x-m.x)*f,z:m.z+(g.z-m.z)*f};}
}
