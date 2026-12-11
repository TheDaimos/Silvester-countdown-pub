// Fireworks Simulation Engine · Show Director (Weather Station Premium, Claude)
// Pre-plans a deterministic timeline of launch events from (programme, seed). The plan never depends on frame rate or
// quality, so P06/P08 hold: same seed → same events. Three image heights: low (comet fans, small glitter accents),
// middle (peony, dahlia, crossette, palm, bouquet), high (monumental chrysanthemum, brocade, willow, kamuro, pistil, saturn).
import {Stream} from './rng.js';
import {VLIST,PROFILES} from './effects.js';
import {intensity} from './calendar.js';

export const PROGRAMMES={
 grand:{label:'Professional Grand Show',dur:90},
 classic:{label:"Classic New Year's Eve",dur:90},
 golden:{label:'Golden Elegance',dur:80},
 japanese:{label:'Japanese Style',dur:80},
 silver:{label:'Silver & Ice',dur:70},
 bombardment:{label:'Grand Bombardement',dur:75},
 mega:{label:'Mega-Bombardement mit Glitzerregen',dur:60},
 ambient:{label:'Ambient New Year',dur:120},
};
const H={low:[70,110],mid:[125,170],high:[175,230]};
const tierOf=p=>['low','mid','high'][PROFILES[p].tier];
const V=n=>Math.max(0,VLIST.indexOf(n));

export class Plan{
 constructor(seed){this.R=new Stream(seed,'show');this.ev=[];this.eid=1;}
 add(t,profile,{x,z,h,riseT,variant,lean=0,hidden,tier}={}){
  const R=this.R,tr=tier||tierOf(profile),hh=h??R.range(...H[tr]);
  const pr=PROFILES[profile];
  this.ev.push({t,profile,eid:this.eid++,x:x??R.range(-250,250),z:z??R.range(-120,120),h:pr.comet?R.range(120,190):hh,
   riseT:riseT??(pr.comet?R.range(2.2,2.8):R.range(2.3,3.1)+hh/900),variant:variant??R.int(0,VLIST.length-1),lean,hidden:hidden??(!pr.comet&&R.chance(.35))});
  return this;}
 // mirrored pair, groups of 3/5, diagonal waves, outside-in / inside-out
 group(t,profile,n,pattern='line',{dt=.18,spread=420,variant,tier,h}={}){
  const R=this.R,v=variant??R.int(0,VLIST.length-1),hh=h??R.range(...H[tier||tierOf(profile)]);
  for(let i=0;i<n;i++){
   const u=n===1?0:i/(n-1)-.5;let x=u*spread,tt=t+i*dt,hi=hh;
   if(pattern==='mirror'){x=(i%2?1:-1)*(spread/2)*(1-Math.floor(i/2)/Math.max(1,n/2));tt=t+Math.floor(i/2)*dt;}
   if(pattern==='outside-in'){const k=Math.floor(i/2);x=(i%2?1:-1)*(spread/2-k*spread/(n+1));tt=t+k*dt;}
   if(pattern==='inside-out'){const k=Math.ceil(i/2);x=(i%2?1:-1)*k*spread/(n+1);tt=t+k*dt;}
   if(pattern==='wave'){hi=hh+Math.sin(u*Math.PI)*25;}
   if(pattern==='diagonal'){hi=hh-40+i*80/Math.max(1,n-1);}
   const vi=variant!=null||pattern==='mirror'?v:(v+i*3+R.int(0,2))%VLIST.length;
   this.add(tt,profile,{x,z:R.range(-30,30),h:hi,variant:vi,tier});}
  return this;}
 // mixed salvo: different figures, palettes, heights and places in an irregular rhythm (no left-to-right rows)
 mixed(t,n,pool,{dur=1.6,spread=520,tiers=['low','mid','high']}={}){
  const R=this.R,slots=[];for(let i=0;i<n;i++)slots.push((i+.5)/n-.5);
  for(let i=slots.length-1;i>0;i--){const j=R.int(0,i);[slots[i],slots[j]]=[slots[j],slots[i]];}
  let lastP=null,lastV=-1;
  for(let i=0;i<n;i++){let pr=pickW(R,pool);if(pr===lastP)pr=pickW(R,pool);let v=R.int(0,VLIST.length-1);if(v===lastV)v=(v+3)%VLIST.length;lastP=pr;lastV=v;
   const tr=PROFILES[pr].tier===2&&R.chance(.5)?'high':R.pick(tiers);
   this.add(t+R.range(0,dur)*Math.pow(R.next(),.7),pr,{x:slots[i]*spread+R.range(-35,35),z:R.range(-90,90),variant:v,tier:tr});}
  return this;}
 // comet fan: several visible ascent paths, symmetric or offset (an image formation, no real firing control)
 fan(t,n,{profile='risingComet',spread=1.1,x=0,dt=.06,variant}={}){
  for(let i=0;i<n;i++){const u=n===1?0:i/(n-1)-.5;this.add(t+Math.abs(u)*dt*n,profile,{x:x+u*60,z:0,lean:u*spread*70,variant:variant??0,hidden:false});}
  return this;}
 done(){this.ev.sort((a,b)=>a.t-b.t||a.eid-b.eid);return this.ev;}
}

const pickW=(R,list)=>{let s=0;for(const [,w] of list)s+=w;let r=R.range(0,s);for(const [k,w] of list){if((r-=w)<=0)return k;}return list[0][0];};

export function planProgramme(name,seed){
 const p=new Plan(seed),R=p.R;
 if(name==='grand'){
  // 0–10 opening: gold comets, blue/gold
  p.fan(.2,5,{profile:'risingComet'});p.add(3,'peony',{x:-140,variant:V('blue-gold')}).add(3.3,'peony',{x:140,variant:V('blue-gold')});
  p.fan(5.2,7,{profile:'glitterComet',spread:1.4});p.add(7.5,'chrysanthemum',{x:0,variant:V('blue-gold'),tier:'high'});
  // 10–25 colour play: ruby, green, pistil, crossette
  p.group(10.5,'chrysanthemum',3,'line',{variant:V('ruby-gold'),dt:.35});p.add(13.4,'pistil',{x:-90,variant:V('emerald-silver')}).add(14.1,'pistil',{x:90,variant:V('ruby-gold')});
  p.group(16.2,'crossette',2,'mirror',{spread:360,variant:V('purple-gold')});p.add(17.4,'kugelblitz',{x:0,tier:'high'});p.add(18.6,'pistil3',{x:0,variant:V('blue-silver')});
  p.group(20.5,'peony',5,'wave',{variant:V('red-white-gold'),dt:.22});p.add(22.2,'heart',{x:-150}).add(22.9,'star',{x:150,variant:V('blue-gold')});p.add(23.2,'dahlia',{x:-60,variant:V('emerald-silver')}).add(23.6,'dahlia',{x:70,variant:V('ruby-gold')});
  // 25–40 symmetric fans, palms, saturn, silver
  p.fan(25.4,9,{profile:'coloredComet',spread:1.6});p.group(27.8,'palm',2,'mirror',{spread:320});p.add(30.2,'saturn',{x:0,variant:V('ice-silver')});
  p.group(32.4,'glitter',3,'diagonal',{spread:380});p.group(35,'coconut',2,'mirror',{spread:240});p.add(36.4,'saturn',{x:-120,variant:V('purple-gold')}).add(37.3,'ring',{x:130,variant:V('blue-silver')});
  // 40–55 calm: golden willows and kamuro with blue accents
  p.add(40.5,'willow',{x:-80});p.add(43.5,'willow',{x:90});p.add(45.2,'peony',{x:0,variant:V('blue-silver'),tier:'low'});p.add(47,'kamuro',{x:0});
  p.add(51.5,'nishiki',{x:-110});p.add(52.4,'fallingLeaves',{x:120,tier:'mid'});
  // 55–70 densification and multi-stage figures
  p.add(55.5,'multibreak',{x:-100,variant:V('ruby-gold')});p.add(56.4,'bouquet',{x:110,variant:V('emerald-silver')});p.group(58.5,'brocade',2,'mirror',{spread:300});
  p.add(60.5,'dragonEggs',{x:0});p.group(61.8,'spider',3,'inside-out',{spread:420});p.add(63.4,'dahliaCrackle',{x:-60,variant:V('purple-gold')}).add(63.8,'dahliaCrackle',{x:70,variant:V('blue-gold')});
  p.fan(65.2,7,{profile:'glitterComet'});p.group(66.4,'chrysanthemum',5,'outside-in',{variant:V('gold-tips'),spread:460});p.add(68.8,'timeRain',{x:0});
  // 70–84 grand finale: several brocade crowns, coloured chrysanthemums, gold curtains, silver glitter
  // colourful and mixed: every salvo blends crowns, chrysanthemums, peonies, pistils, glitter and crackle in different
  // palettes; only one deliberate symmetric moment (k=3) remains, as in professional shows now and then
  const fin=[['kugelblitz',1.4],['brocade',2.2],['chrysanthemum',3],['peony',2.6],['pistil',1.4],['dahlia',1.2],['glitter',1.2],['crackling',.8],['dahliaCrackle',.9],['crossette',.8],['saturn',.5],['ring',.4],['palm',.6],['strobe',.5]];
  for(let k=0;k<6;k++){const t=70+k*2.1;p.mixed(t,k<2?5:k<4?7:9,fin,{dur:1.8+k*.1});if(k===3)p.group(t+1.2,'brocade',2,'mirror',{spread:420});if(k%2)p.mixed(t+1.3,3,[['glitterComet',1],['coloredComet',1],['risingComet',1]],{dur:.6,tiers:['low']});}
  p.mixed(80.4,6,[['kamuro',2],['nishiki',1.5],['brocade',1],['horsetail',1],['chrysanthemum',1.2],['willow',1]],{dur:1.6,spread:560});
  p.mixed(82,5,[['kamuro',1],['nishiki',.8],['goldRain',1.2],['silverRain',1],['silverWillow',.8]],{dur:1,tiers:['high','mid']});
  // 84–90: nothing new – natural afterglow until dark (no white flash end)
  return p.done();}
 if(name==='mega'){
  // build-up → huge mixed bombardment → the falling stars dissolve into shimmering gold and silver rain → silent afterglow
  const all=[['kugelblitz',1.8],['peony',3],['chrysanthemum',3],['brocade',2],['pistil',1.2],['dahlia',1],['crossette',1],['glitter',1.2],['crackling',1],['dahliaCrackle',1],['spider',.8],['saturn',.6],['strobe',.6],['palm',.8]];
  p.fan(.3,7,{profile:'glitterComet',spread:1.5});p.add(3,'silverWillow',{x:0});
  for(let t=6;t<20;t+=R.range(2,3))p.mixed(t,R.int(3,5),all,{dur:1.6});
  p.add(20.5,'silverWillow',{x:-160}).add(21.3,'silverWillow',{x:170});
  for(let k=0;k<7;k++)p.mixed(25+k*1.9,9+k,all,{dur:1.9,spread:580});            // the mega bombardment
  p.fan(31,9,{profile:'coloredComet',spread:1.8});p.fan(36,9,{profile:'glitterComet',spread:1.8});
  p.mixed(39.4,8,[['goldRain',1.2],['silverRain',1],['silverWillow',.9]],{dur:2,spread:600,tiers:['high','mid']});   // shimmering rain
  p.mixed(42.2,6,[['goldRain',1],['silverRain',1.2],['kamuro',.6],['nishiki',.5]],{dur:1.6,spread:560,tiers:['high']});
  p.add(45.5,'silverWillow',{x:0,tier:'high'});
  return p.done();}
 const until=(PROGRAMMES[name]||PROGRAMMES.classic).dur-8;
 const mix={
  classic:[['kugelblitz',1],['yinyang',.3],['heart',.5],['star',.5],['smiley',.25],['peony',3],['chrysanthemum',3],['dahlia',1.5],['willow',1],['palm',1.2],['crossette',1],['ring',.6],['glitter',1],['risingComet',1],['crackling',.8],['strobe',.6],['bouquet',.6],['pistil',1]],
  golden:[['willow',3],['brocade',3],['kamuro',2.4],['nishiki',1.6],['palm',1.4],['horsetail',1],['timeRain',1],['peony',.6],['glitter',.8],['glitterComet',.8]],
  japanese:[['chrysanthemum',3],['peony',2.5],['pistil',2.2],['pistil3',1.6],['ring',.7],['saturn',.8],['dahlia',1],['kamuro',.8],['willow',.6]],
  silver:[['glitter',2.5],['strobe',1.4],['horsetail',1.2],['flyingFish',1.2],['spider',1.2],['peony',1],['chrysanthemum',1],['tourbillon',.8],['ring',.7]],
  bombardment:[['kugelblitz',1.5],['peony',3],['chrysanthemum',3],['brocade',2],['crackling',1.5],['dahliaCrackle',1.2],['crossette',1.2],['glitter',1.2],['spider',1],['palm',1],['strobe',.8],['multibreak',.8]],
  ambient:[['heart',.4],['star',.4],['peony',2],['chrysanthemum',1.2],['glitter',1],['willow',.8],['risingComet',1],['fallingLeaves',.6]]}[name]||[];
 const vfor={golden:['gold-tips','blue-gold','purple-gold','ice-silver'],silver:['ice-silver','blue-silver','emerald-silver'],japanese:VLIST}[name]||VLIST;
 let t=.4;
 while(t<until){
  if(name==='bombardment'){ // salvos of 5–9 shells every 1.5–3 s, 3–5 s dark pauses; distinguishable centres/levels/palettes
   const n=R.int(5,9),centre=R.range(-180,180);for(let i=0;i<n;i++){const pr=pickW(R,mix),tier=['low','mid','high'][i%3];p.add(t+i*R.range(.08,.25),pr,{x:centre+R.range(-170,170),tier,variant:V(vfor[(i+Math.floor(t))%vfor.length])});}
   t+=R.chance(.3)?R.range(3,5):R.range(1.5,3);continue;}
  const pr=pickW(R,mix),v=V(R.pick(vfor));
  if(name==='classic'&&R.chance(.28))p.group(t,pr,R.pick([2,3,5]),R.pick(['mirror','line','wave','diagonal']),{variant:v});else p.add(t,pr,{variant:v});
  t+=name==='ambient'?R.range(7,18):name==='japanese'?R.range(3.5,6.5):name==='golden'?R.range(2.4,4.2):R.range(1.2,3.4);
  if(name!=='ambient'&&R.chance(.12))t+=R.range(3,5);   // calm pauses: no endless salvo
 }
 if(name==='bombardment'){p.mixed(until-1,6,[['goldRain',1],['silverRain',1],['silverWillow',.8]],{dur:1.4,tiers:['high','mid']});p.group(until+.6,'kamuro',5,'line',{spread:520,dt:.12});}  // shimmer rain + Kamuro finale, natural fade
 if(name==='golden')p.group(until,'nishiki',3,'line',{spread:420,dt:.2});
 return p.done();}

// Calendar mode: rate and mix follow the New Year's Eve intensity curve (CALENDAR.md). Planned in deterministic chunks
// keyed by the wall-clock minute, so a reload at the same minute yields the same picture and no second finale.
export function planCalendarChunk(seed,startDate,seconds=60,opts={}){
 const p=new Plan(seed+'|'+Math.floor(startDate.getTime()/60000)),R=p.R;let t=0;
 const low=[['peony',2],['chrysanthemum',1.5],['risingComet',1.5],['glitter',1],['crackling',.8]],
  high=[['goldRain',.8],['silverRain',.8],['silverWillow',.6],['brocade',2],['chrysanthemum',2],['kamuro',1.5],['peony',2],['pistil',1],['willow',1],['crossette',1],['dahliaCrackle',1],['palm',1],['glitter',1]];
 while(t<seconds){
  const I=intensity(new Date(startDate.getTime()+t*1000),opts).value;if(I<=0.001){t+=5;continue;}
  const rate=.012+2.4*Math.pow(I,1.6);           // launches per second: rare by day, rising to a dense peak at midnight
  t+=-Math.log(1-R.next()*.999)/rate;if(t>=seconds)break;
  const pr=pickW(R,I>.45?high:low);
  if(I>.7&&R.chance(.35))p.group(t,pr,R.pick([3,5]),R.pick(['line','mirror','wave','outside-in']),{dt:.12});else p.add(t,pr);}
 return p.done();}
