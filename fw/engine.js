// Fireworks Simulation Engine · simulation core + lifecycle (Weather Station Premium, Claude)
// Sim: headless, deterministic (pool, effects, wind field, timeline, fixed step) – used by node tests and the browser.
// Engine: one central requestAnimationFrame loop, fixed-step accumulator with limited catch-up, renderer selection with
// WebGL2 → Canvas2D fallback (also on context loss), adaptive quality with hysteresis, metrics, clean destroy.
import {Pool,KIND,step} from './physics.js';
import {Effects,PROFILES,VLIST,PLIST} from './effects.js';
import {WindField,windInput} from './wind.js';
import {Stream} from './rng.js';
import {planProgramme,planCalendarChunk,PROGRAMMES} from './director.js';
import {camera,pageCamera,build,DrawList} from './render-common.js';

export const VERSION='0.1.0-labs';
export const DEFAULTS={quality:3,size:1,speed:1,trail:1,density:1,smoke:1,sparks:1,glow:1,bloom:.55,exposure:1.05,vibrance:1.3,flash:.7,strobe:true,ambient:[.004,.005,.008],reducedMotion:false};

export class Sim{
 constructor({seed=2027,cap=26000,opts={},h=1/120}={}){
  this.seed=String(seed);this.h=h;this.opts=Object.assign({},DEFAULTS,opts);this.opts._sparkR=new Stream(this.seed,'sparks');
  this.P=new Pool(cap);this.fx=new Effects(this.P,this.seed,this.opts);this.wind=new WindField();this.t=0;this.events=[];this.cursor=0;this.fired=[];
  const fx=this.fx;this.hooks={onBreak:i=>fx.onBreak(i),onSecondary:i=>fx.onSecondary(i),onDeath:i=>fx.onDeath(i),emitSpark:(i,dt)=>fx.emitSpark(i,dt),emitSmoke:(i,dt)=>fx.emitSmoke(i,dt)};}
 setWind(input,viewAz=0){this.wind.set(input,viewAz);}
 load(events){this.events=events.slice();this.cursor=0;}
 programme(name){this.load(planProgramme(name,this.seed));this.name=name;return this.events;}
 // one isolated effect at the current sim time (preview: "Einzeleffekt")
 single(profile,variant=0,x=0){const eid=900000+this.events.length;const pr=PROFILES[profile];
  const ev={t:this.t+.05,profile,eid,x,z:0,h:pr.comet?170:[95,150,200][pr.tier],riseT:pr.comet?2.4:2.6,variant,lean:0,hidden:false};
  this.events.splice(this.cursor,0,ev);this.events.sort((a,b)=>a.t-b.t);return ev;}
 stepOnce(){
  const h=this.h,t=this.t;this.fx.t=t;
  while(this.cursor<this.events.length&&this.events[this.cursor].t<=t){const ev=this.events[this.cursor++];if(this.place)this.place(ev);this.fx.launch(t,ev);this.fired.push(ev.eid);}
  step(this.P,h,t,this.wind.at(t),this.hooks);
  const L=this.fx.lights;while(L.length&&L[0].i*Math.exp(-(t-L[0].t0)/L[0].tau)<.01&&t-L[0].t0>L[0].tau)L.shift();
  this.t=t+h;}
 advance(sec){const n=Math.round(sec/this.h);for(let i=0;i<n;i++)this.stepOnce();}
 get done(){return this.cursor>=this.events.length&&this.P.alive===0;}
 reset(){this.P.reset();this.fx.lights.length=0;this.t=0;this.cursor=0;this.fired.length=0;this.opts._sparkR=new Stream(this.seed,'sparks');}
}

export class Engine{
 constructor(host,{seed=2027,opts={},onStats}={}){
  this.host=host;this.sim=new Sim({seed,opts});this.opts=this.sim.opts;this.onStats=onStats;this.running=false;this.paused=false;this.raf=0;this.acc=0;this.last=0;
  this.list=new DrawList();this.frameTimes=[];this.q={level:this.opts.quality,bad:0,good:0,auto:true,changes:0};this.timeScale=1;
  this.mount();this._vis=()=>{if(document.hidden)this.last=0;};document.addEventListener('visibilitychange',this._vis);
  this._ro=new ResizeObserver(()=>this.resize());this._ro.observe(host);this.resize();}
 mount(force2d=false){
  if(this.canvas)this.canvas.remove();if(this.r)this.r.destroy();
  const c=document.createElement('canvas');c.className='fw-canvas';c.setAttribute('aria-hidden','true');Object.assign(c.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none',display:'block'});
  this.host.appendChild(c);this.canvas=c;
  let r=null;if(!force2d){try{const m=this._glMod;r=m?m.GLRenderer.create(c):null;}catch(e){console.warn('[fireworks] WebGL2 init failed',e);r=null;}}
  if(!r){if(!force2d){c.remove();const c2=c.cloneNode();this.host.appendChild(c2);this.canvas=c2;}r=this._2dMod.Canvas2DRenderer.create(this.canvas);}
  this.r=r;
  if(r.kind==='webgl2'){this.canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();console.warn('[fireworks] context lost → Canvas2D');this.lost=(this.lost||0)+1;this.mount(true);this.resize(true);},{once:true});}
  this.resize(true);}
 static async create(host,cfg){const [gl,c2]=await Promise.all([import('./render-gl.js'),import('./render-2d.js')]);Engine.prototype._glMod=cfg&&cfg.force2d?null:gl;Engine.prototype._2dMod=c2;return new Engine(host,cfg);}
 resize(force){const b=this.host.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1)*[.55,.7,.85,1][this.q.level];
  const w=Math.max(2,Math.round(b.width*dpr)),h=Math.max(2,Math.round(b.height*dpr));this.dpr=dpr;this.cssW=b.width;this.cssH=b.height;if(this.r)this.r.resize(w,h);}
 start(){if(this.running)return;this.running=true;this.paused=false;this.last=0;const loop=now=>{if(!this.running)return;this.raf=requestAnimationFrame(loop);this.frame(now);};this.raf=requestAnimationFrame(loop);}
 pause(){this.paused=true;this.last=0;}
 resume(){this.paused=false;this.last=0;}   // no catch-up burst: the accumulator restarts from zero
 stop(){this.running=false;cancelAnimationFrame(this.raf);this.raf=0;}
 destroy(){this.stop();this._ro.disconnect();document.removeEventListener('visibilitychange',this._vis);if(this.r)this.r.destroy();if(this.canvas)this.canvas.remove();this.r=null;this.canvas=null;}
 frame(now){
  const t0=performance.now();if(this.beforeFrame)this.beforeFrame(now);
  if(!this.paused&&!document.hidden){
   if(this.last){let dt=(now-this.last)/1000*this.timeScale;dt=Math.min(dt,.1);this.acc+=dt;}       // limited catch-up (≤ 100 ms)
   this.last=now;let n=0;while(this.acc>=this.sim.h&&n<16){this.sim.stepOnce();this.acc-=this.sim.h;n++;}if(n>=16)this.acc=0;}
  this.render();
  const ft=performance.now()-t0;this.frameTimes.push(ft);if(this.frameTimes.length>240)this.frameTimes.shift();this.adapt(now);
  if(this.onStats&&(!this._st||now-this._st>250)){this._st=now;this.onStats(this.stats());}}
 render(){if(!this.r)return;const cam=this.page?pageCamera(this.r.w,this.r.h,this.page(this.dpr)):camera(this.r.w,this.r.h);this.opts.pxScale=1;build(this.sim.P,this.sim.t,cam,this.opts,this.sim.fx.lights,this.list);this.r.draw(this.list,this.opts,this.sim.t);}
 // adaptive quality with hysteresis: reduce sparks, smoke resolution, glow layers, glitter density first – primary forms stay
 adapt(now){const q=this.q;if(!q.auto||this.frameTimes.length<60)return;const s=[...this.frameTimes].sort((a,b)=>a-b),p95=s[Math.floor(s.length*.95)];
  if(p95>14){q.bad++;q.good=0;}else if(p95<7){q.good++;q.bad=0;}else{q.bad=Math.max(0,q.bad-1);q.good=Math.max(0,q.good-1);}
  if(q.bad>90&&q.level>0){this.setQuality(q.level-1,true);}else if(q.good>600&&q.level<this.opts.quality){this.setQuality(q.level+1,true);}}
 setQuality(l,auto=false){const q=this.q;q.level=Math.max(0,Math.min(3,l));q.bad=q.good=0;q.changes++;this.sim.opts.quality=q.level;if(!auto)this.opts.quality=q.level;this.frameTimes.length=0;this.resize(true);}
 stats(){const s=[...this.frameTimes].sort((a,b)=>a-b),p=x=>s.length?s[Math.min(s.length-1,Math.floor(s.length*x))]:0;const P=this.sim.P;
  return {renderer:this.r?this.r.kind:'none',t:this.sim.t,alive:P.alive,peak:P.peak,dropped:P.dropped,stars:P.counts[KIND.STAR],sparks:P.counts[KIND.SPARK],smoke:P.counts[KIND.SMOKE],segs:this.list.ns,quality:this.q.level,qChanges:this.q.changes,p50:p(.5),p95:p(.95),p99:p(.99),w:this.r?this.r.w:0,h:this.r?this.r.h:0,lost:this.lost||0,next:this.sim.events[this.sim.cursor],cursor:this.sim.cursor,total:this.sim.events.length};}
}
export {PROGRAMMES,PROFILES,VLIST,PLIST,windInput,planCalendarChunk};
