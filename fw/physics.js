// Fireworks Simulation Engine · particle system and physics (Weather Station Premium, Claude)
// Virtual image dynamics, no real flight data:  dv/dt = g·gs + k·(wind·ramp − v) + turbulence ;  dx/dt = v
// Fixed step (default 1/120 s) driven by the engine's accumulator — never a frame-dependent v*=0.98.
// Struct-of-arrays pool, no allocations per frame, hard capacity; trails are timestamped ring buffers that stay where
// they were recorded (never attached rigidly to the head).
export const KIND={NONE:0,SHELL:1,STAR:2,SPARK:3,SMOKE:4,FLASH:5};
export const F={TRAIL:1,GLITTER:2,CRACKLE:4,STROBE:8,TWINKLE:16,LIGHT:32,COMET:64,SMOKE:128,FISH:256,SPIN:512,LEAF:1024,SPARKTRAIL:2048,HIDDEN:4096,SHIMMER:8192,RAIN:16384};
export const CURVE={STAR:0,EMBER:1,SPARK:2,FLASH:3,LATE:4,COMET:5,SMOKE:6,BURST:7};
export const TS=32;                     // trail slots per particle
export const TST=5;                     // x,y,z,t,emitted brightness
export const G=-9.81;                   // m/s² in the virtual world (metres are image metres)

// luminosity curves u=age/life → 0..1. Soft rise, individual plateau, no common abrupt cut-off.
export function lum(c,u){
 if(u<0||u>1)return 0;
 switch(c){
  case CURVE.STAR:return (u<.035?u/.035:1)*Math.pow(1-u,.55)*(1-.25*u);
  case CURVE.EMBER:return (u<.05?u/.05:1)*(.72+.28*Math.exp(-u*7))*Math.pow(1-u,.9);
  case CURVE.SPARK:return (1-u)*(1-u);
  case CURVE.FLASH:return Math.exp(-u*6)*(u<.08?u/.08:1);
  case CURVE.LATE:return u<.55?.04:Math.min(1,(u-.55)/.06)*Math.pow((1-u)/.45,.7);
  case CURVE.COMET:return (u<.02?u/.02:1)*Math.pow(1-u,.35);
  case CURVE.SMOKE:return Math.min(1,u/.08)*Math.pow(1-u,1.6);
  case CURVE.BURST:return (u<.01?u/.01:1)*Math.exp(-u*2.2)*(1-u);
 }return 1-u;}

// coherent turbulence (smooth in space and time, no random jitter); returns into out[0..2]
export function turb(x,y,z,t,out){
 out[0]=Math.sin(.031*y+.62*t+1.7)+.6*Math.sin(.053*z-.41*t)+.35*Math.sin(.11*y+1.31*t);
 out[1]=.6*Math.sin(.027*x+.37*t+.4)+.3*Math.sin(.071*z+.93*t+2.2);
 out[2]=Math.sin(.029*x-.55*t+2.9)+.5*Math.sin(.047*y+.83*t);
 return out;}

const FIELDS=['px','py','pz','vx','vy','vz','age','life','k','gs','ramp','tb','size','bright','jrate','jdelay','sr','sec','tlen','tlast','phase','grow','dens','lx','ly','lz','lt'];
export class Pool{
 constructor(cap=24000){
  this.cap=cap;for(const f of FIELDS)this[f]=new Float32Array(cap);
  this.kind=new Uint8Array(cap);this.curve=new Uint8Array(cap);this.jr=new Uint8Array(cap);this.sjr=new Uint8Array(cap);
  this.flags=new Uint16Array(cap);this.secType=new Uint8Array(cap);this.thead=new Uint8Array(cap);this.tn=new Uint8Array(cap);
  this.eid=new Uint32Array(cap);this.prof=new Uint8Array(cap);this.var=new Uint8Array(cap);         // event id of the figure the particle belongs to (secondary bookkeeping)
  this.trail=new Float32Array(cap*TS*TST); // x,y,z,t,b – each sample keeps the light it was emitted with
  this.free=new Int32Array(cap);for(let i=0;i<cap;i++)this.free[i]=cap-1-i;this.nfree=cap;
  this.alive=0;this.peak=0;this.dropped=0;this.counts=new Uint32Array(8);
 }
 reset(){this.kind.fill(0);this.nfree=this.cap;for(let i=0;i<this.cap;i++)this.free[i]=this.cap-1-i;this.alive=0;this.counts.fill(0);}
 // priority: SHELL/STAR always (if any slot), SPARK and SMOKE only below their budget share
 spawn(kind,budget=1){
  if(this.nfree===0||(kind===KIND.SPARK||kind===KIND.SMOKE)&&this.alive>this.cap*budget){this.dropped++;return -1;}
  const i=this.free[--this.nfree];this.kind[i]=kind;this.alive++;this.counts[kind]++;if(this.alive>this.peak)this.peak=this.alive;
  this.age[i]=0;this.flags[i]=0;this.tn[i]=0;this.thead[i]=0;this.tlast[i]=-1;this.sec[i]=-1;this.secType[i]=0;
  this.k[i]=0;this.gs[i]=1;this.ramp[i]=0;this.tb[i]=0;this.sr[i]=0;this.jdelay[i]=0;this.jrate[i]=1;this.grow[i]=0;this.dens[i]=1;this.phase[i]=0;this.tlen[i]=0;this.lt[i]=-1;
  return i;}
 kill(i){if(!this.kind[i])return;this.counts[this.kind[i]]--;this.kind[i]=0;this.free[this.nfree++]=i;this.alive--;}
 set(i,x,y,z,vx,vy,vz){this.px[i]=x;this.py[i]=y;this.pz[i]=z;this.vx[i]=vx;this.vy[i]=vy;this.vz[i]=vz;}
 // copy the particle's current position into its trail ring (time-stamped)
 sample(i,t){const h=this.thead[i],o=(i*TS+h)*TST;this.trail[o]=this.px[i];this.trail[o+1]=this.py[i];this.trail[o+2]=this.pz[i];this.trail[o+3]=t;
  const u=this.age[i]/this.life[i];this.trail[o+4]=this.flags[i]&F.HIDDEN?0:this.bright[i]*Math.max(lum(this.curve[i],u),this.kind[i]===KIND.SHELL?.6:0);this.thead[i]=(h+1)%TS;if(this.tn[i]<TS)this.tn[i]++;this.tlast[i]=t;}
}

// One fixed step. hooks: {onBreak(i), onSecondary(i), onDeath(i), emitSpark(i,dt), emitSmoke(i,dt)} – the effect
// layer decides what a break/secondary spawns, physics only guarantees "exactly once, at the parent's current place".
const tv=new Float32Array(3);
export function step(P,dt,t,wind,hooks){
 const n=P.cap,kind=P.kind,px=P.px,py=P.py,pz=P.pz,vx=P.vx,vy=P.vy,vz=P.vz;
 const wx=wind.x,wz=wind.z;
 for(let i=0;i<n;i++){
  const kd=kind[i];if(!kd)continue;
  const a=P.age[i]+dt;P.age[i]=a;
  if(a>=P.life[i]){
   if(kd===KIND.SHELL){hooks.onBreak(i);P.kill(i);continue;}
   if(P.flags[i]&F.CRACKLE)hooks.onDeath(i);
   P.kill(i);continue;}
  const k=P.k[i],r=P.ramp[i]>0?Math.min(1,a/P.ramp[i]):1;
  let ax=k*(wx*r-vx[i]),ay=G*P.gs[i]-k*vy[i],az=k*(wz*r-vz[i]);
  const tb=P.tb[i];
  if(tb>0){turb(px[i],py[i],pz[i],t+P.phase[i],tv);ax+=tb*tv[0];ay+=tb*tv[1];az+=tb*tv[2];}
  const fl=P.flags[i];
  if(fl&F.FISH){const s=P.phase[i],w=7+3*Math.sin(s*3.1);ax+=Math.cos(t*w+s*9)*38;ay+=Math.sin(t*w*1.3+s*5)*30;az+=Math.sin(t*w*.8+s)*20;}
  // spinner: the velocity rotates about the vertical axis (a = ω × v) while a fading thrust lifts it → spatial helix
  if(fl&F.SPIN){const w=2.6+(P.phase[i]%1.6);ax+=-w*vz[i];az+=w*vx[i];ay+=16*Math.max(0,1-a/P.life[i]);}
  if(fl&F.LEAF){const s=P.phase[i];ax+=Math.sin(t*1.5+s*7)*20;az+=Math.cos(t*1.1+s*5)*12;}
  // semi-implicit Euler: velocity first, then position (stable for the drag model at 1/120 s)
  vx[i]+=ax*dt;vy[i]+=ay*dt;vz[i]+=az*dt;
  px[i]+=vx[i]*dt;py[i]+=vy[i]*dt;pz[i]+=vz[i]*dt;
  // trail resampling by time AND distance (not by FPS): fast early motion gets dense samples, slow fall sparse ones
  if(fl&F.TRAIL){const dtS=t-P.tlast[i];if(dtS>=P.tlen[i]/(TS-1))P.sample(i,t);else if(dtS>=1/60){const o=(i*TS+(P.thead[i]+TS-1)%TS)*TST,dx=px[i]-P.trail[o],dy=py[i]-P.trail[o+1],dz=pz[i]-P.trail[o+2];const dm=2+1.2*P.tlen[i];if(dx*dx+dy*dy+dz*dz>dm*dm)P.sample(i,t);}}
  if(P.sec[i]>=0&&a>=P.sec[i]){P.sec[i]=-1;hooks.onSecondary(i);if(!P.kind[i])continue;}  // exactly once (sec cleared before the hook)
  if(P.sr[i]>0)hooks.emitSpark(i,dt);
  if(fl&F.SMOKE)hooks.emitSmoke(i,dt);
 }}
