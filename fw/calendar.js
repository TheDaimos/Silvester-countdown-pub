// Fireworks Simulation Engine · New Year's Eve dramaturgy (operator brief 10.12.2026, see docs CALENDAR.md)
// Returns the show intensity 0..1 for a local date/time. Pure and deterministic; the director turns it into density,
// programme and pauses. Hour peaks greet every time zone that is just reaching midnight.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
// darkness: minutes relative to local sunset (negative = before). Fallback 16:00 if no sun data (northern winter).
// plain alias for the card (the standalone demo bundles modules without import aliases)
export const fireworksIntensity=(d,o)=>intensity(d,o);
export function intensity(date,{sunsetMinutes=16*60}={}){
 const d=new Date(date),M=d.getMonth()+1,D=d.getDate(),m=d.getHours()*60+d.getMinutes()+d.getSeconds()/60;
 const hourPeak=x=>{const into=x%60;return into<6?Math.exp(-into/2.2):0;};   // short swell after every full hour
 if(M===12&&D===31){
  let base=0.03;                                                              // whole day: now and then a little
  base+=0.10*smooth(sunsetMinutes-180,sunsetMinutes+30,m);                    // afternoon → darkness: more and more
  if(m>=21*60)base=Math.max(base,0.34+0.08*smooth(21*60,23.5*60,m));         // from 21:00: continuous, clearly more
  if(m>=23.5*60)base=Math.max(base,0.45+0.15*smooth(23.5*60,23*60+55,m));    // last half hour: real effects
  if(m>=23*60+55)base=0.60+0.40*Math.pow(smooth(23*60+55,24*60,m),1.6);      // last 5 minutes: rising to the peak
  return {value:clamp(base+0.08*hourPeak(m)*(m<23*60?1:0)),phase:m>=23*60+55?'countdown':m>=23.5*60?'last-half-hour':m>=21*60?'evening':m>=sunsetMinutes-180?'afternoon':'day'};}
 if(M===1&&D===1){
  if(m<1)return {value:1,phase:'midnight'};                                  // absolute peak at midnight
  const fade=1-smooth(1,6*60,m);                                              // ebbs away into the early morning
  return {value:clamp(0.62*Math.pow(fade,1.4)+(m<20?0.38*(1-m/20):0)),phase:m<20?'finale':fade>0?'afterglow':'off'};}
 return {value:0,phase:'off'};}
// idempotent key: one main show per year and time zone; a dashboard reload never starts a second finale
export function showKey(date,tz=Intl.DateTimeFormat().resolvedOptions().timeZone){const d=new Date(date);const y=d.getMonth()===0?d.getFullYear()-1:d.getFullYear();return 'wsp-fireworks-'+y+'-'+tz;}
