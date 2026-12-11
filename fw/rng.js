// Fireworks Simulation Engine · deterministic random streams (Weather Station Premium, Claude)
// Separate streams for show, primary stars, secondary sparks, smoke and quality decisions: a quality change never
// shifts the show timeline, and identical seeds/inputs reproduce identical shows (QA P08).
export function hash32(str){let h=2166136261>>>0;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
export function mulberry32(seed){let a=seed>>>0;return function(){a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
export class Stream{
 constructor(seed,name){this.r=mulberry32(hash32(String(seed)+'|'+name));}
 next(){return this.r();}
 range(a,b){return a+(b-a)*this.r();}
 int(a,b){return Math.floor(this.range(a,b+1));}
 pick(list){return list[Math.floor(this.r()*list.length)%list.length];}
 chance(p){return this.r()<p;}
 gauss(){let u=0,v=0;while(u===0)u=this.r();while(v===0)v=this.r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}
 // a child stream for one event: deterministic per (parent seed, event id), independent of how many draws happened before
 child(id){return new Stream(Math.floor(this.r()*4294967296)+'|'+id,'child');}
}
export function streams(seed){return {show:new Stream(seed,'show'),stars:new Stream(seed,'stars'),sparks:new Stream(seed,'sparks'),smoke:new Stream(seed,'smoke'),quality:new Stream(seed,'quality')};}
// one deterministic stream per event id (independent of quality and frame rate)
export function eventStream(seed,id,name='ev'){return new Stream(seed+'|'+id,name);}
