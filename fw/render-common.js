// Fireworks Simulation Engine · camera + draw-list builder shared by WebGL2 and Canvas2D (Weather Station Premium, Claude)
// The CPU turns the particle pool into two flat instance lists in screen pixels:
//   segs : x0 y0 x1 y1 | r g b | a0 a1 | radius     (capsules: trail pieces and star heads, linear-light colour)
//   smoke: x y | radius | r g b | density | seed     (soft procedural puffs, colour = light received, not emitted)
// Both renderers draw exactly these lists, so WebGL and the fallback show the same figures.
import {KIND,F,CURVE,TS,TST,lum} from './physics.js';
import {journeyColor} from './color.js';
import {JLIST} from './effects.js';

export const SEG=10,SMK=8;
// stable framing: a fixed world window at the z=0 plane is fitted into the viewport (contain), no distortion on resize
export const VIEW={D:760,W:640,H:345,cy:168};
export function camera(w,h,view=VIEW){const f=Math.min(w/view.W,h/view.H)*view.D;return {w,h,f,D:view.D,cy:view.cy};}
export function project(c,x,y,z,out){if(c.page){const k=c.D/(c.D+z);if(k<=0)return false;out[0]=x*c.s-c.offX;out[1]=c.cardH-y*c.s-c.offY;out[2]=c.s*k;return true;}const d=c.D+z;if(d<40)return false;const s=c.f/d;out[0]=c.w/2+x*s;out[1]=c.h/2-(y-c.cy)*s;out[2]=s;return true;}
// page camera (live card): the world is pinned to the whole card (s device px per image metre, y up from the card's bottom
// edge); the canvas shows only the visible slice [offY, offY+h] – shells keep their place on the card while it scrolls.
export function pageCamera(w,h,{s,offX=0,offY=0,cardH}){return {page:true,w,h,s,offX,offY,cardH,D:VIEW.D};}

// journey colour lookup tables (64 steps per journey, linear RGB)
const LUT_N=64;export const LUT=new Float32Array(JLIST.length*LUT_N*3);
JLIST.forEach((n,j)=>{for(let k=0;k<LUT_N;k++){const c=journeyColor(n,k/(LUT_N-1));LUT.set(c,(j*LUT_N+k)*3);}});
let VIB=1;
// colour intensity: pushes each colour away from its own luminance (more luminous colours, gold stays gold, white stays white)
function col(j,u,o,arr){const k=Math.min(LUT_N-1,Math.max(0,Math.round(u*(LUT_N-1)))),b=(j*LUT_N+k)*3;let r=LUT[b],g=LUT[b+1],bl=LUT[b+2];
 if(VIB!==1){const y=.2126*r+.7152*g+.0722*bl,v=r>=g&&g>=bl&&g>.35*r?1+(VIB-1)*.3:VIB;  // gold/amber barely: gold must not turn flat yellow
  r=Math.max(0,y+(r-y)*v);g=Math.max(0,y+(g-y)*v);bl=Math.max(0,y+(bl-y)*v);}arr[o]=r;arr[o+1]=g;arr[o+2]=bl;}

export class DrawList{
 constructor(maxSeg=160000,maxSmoke=6000){this.segs=new Float32Array(maxSeg*SEG);this.smoke=new Float32Array(maxSmoke*SMK);this.ns=0;this.nm=0;this.maxSeg=maxSeg;this.maxSmoke=maxSmoke;}
}
const A=new Float32Array(3),B=new Float32Array(3),C3=new Float32Array(3);
// u of the colour journey at a given age
function cu(P,i,age){const jd=P.jdelay[i],span=Math.max(.15,(P.life[i]-jd)*.6/Math.max(.2,P.jrate[i]));return Math.min(1,Math.max(0,(age-jd)/span));}
function brightness(P,i,t,opts){
 const u=P.age[i]/P.life[i];let b=P.bright[i]*lum(P.curve[i],u);const fl=P.flags[i];
 if(fl&F.HIDDEN)return 0;
 if(fl&F.STROBE){const ph=P.phase[i];b*=((t*9.5+ph)%1)<.38?1.15:.06;}
 // shimmer: every glitter flake scintillates on its own phase (calmer twinkle when strobe/flash reduction is on)
 if(fl&F.SHIMMER){const ph=P.phase[i];if(opts.strobe){const s=Math.max(0,Math.sin(t*(26+ph%9)+ph*13));b*=.12+1.5*s*s*s;}else b*=.55+.35*Math.sin(t*5+ph*7);}
 if(fl&F.TWINKLE){const ph=P.phase[i];b*=.58+.42*Math.sin(t*23+ph*7)*Math.sin(t*11.3+ph*3.1);}
 if(P.kind[i]===KIND.SHELL&&u>.86&&!(fl&F.COMET))b*=Math.max(0,(1-u)/.14);   // decelerating approach, short dark pause before the break
 return b;}

export function build(P,t,cam,opts,lights,list){
 const segs=list.segs,smoke=list.smoke;let ns=0,nm=0;const maxS=list.maxSeg,maxM=list.maxSmoke;
 const glow=opts.glow,sizeK=opts.pxScale||1;let load=0;VIB=opts.vibrance??1;
 // trail sampling budget: quality sets the base stride, a frame-to-frame hysteresis protects dense finales
 const q=opts.quality??3,budget=[26000,42000,65000,90000][q];let dyn=list.dyn||1;
 if((list.ns||0)>budget)dyn=Math.min(4,dyn+1);else if((list.ns||0)<budget*.55&&dyn>1)dyn--;list.dyn=dyn;
 const stride=Math.max([3,2,1,1][q],dyn);
 for(let i=0;i<P.cap;i++){
  const kd=P.kind[i];if(!kd)continue;
  if(kd===KIND.SMOKE){
   if(nm>=maxM||!project(cam,P.px[i],P.py[i],P.pz[i],A))continue;
   const u=P.age[i]/P.life[i],dens=P.dens[i]*lum(CURVE.SMOKE,u);if(dens<.004)continue;
   // light received from nearby (recent) light sources, with temporal decay – smoke is never self-luminous
   let r=opts.ambient[0],g=opts.ambient[1],b=opts.ambient[2];
   for(const L of lights){const I=L.i*Math.exp(-(t-L.t0)/L.tau);if(I<.01)continue;const dx=P.px[i]-L.x,dy=P.py[i]-L.y,dz=P.pz[i]-L.z,q=(dx*dx+dy*dy+dz*dz)/(L.radius*L.radius);const s=I/(1+q*q*2);r+=L.r*s;g+=L.g*s;b+=L.b*s;}
   const o=nm*SMK,rad=(P.size[i]+P.grow[i]*P.age[i])*A[2];
   // received light saturates softly (many bursts must not turn the smoke into a white wall)
   const sl=Math.max(r,g,b),sk=1/(1+sl*.9);
   smoke[o]=A[0];smoke[o+1]=A[1];smoke[o+2]=rad;smoke[o+3]=r*sk;smoke[o+4]=g*sk;smoke[o+5]=b*sk;smoke[o+6]=dens;smoke[o+7]=P.phase[i];nm++;continue;}
  if(ns>=maxS-TS-2)continue;
  const b=brightness(P,i,t,opts);if(b<.004&&!(P.flags[i]&F.TRAIL&&P.tn[i]))continue;
  if(!project(cam,P.px[i],P.py[i],P.pz[i],A))continue;
  const depth=Math.min(1.35,Math.max(.6,cam.D/(cam.D+P.pz[i])));     // foreground slightly larger/brighter, distant softer
  const rad=Math.max(.55,P.size[i]*A[2]*sizeK)*(kd===KIND.FLASH?1:1);
  const age=P.age[i];
  // colour now (with a short white-hot core at birth – the white-gold light core)
  let o=ns*SEG;col(P.jr[i],cu(P,i,age),o+4,segs);
  const hot=kd===KIND.STAR?Math.exp(-age/.14)*.55:kd===KIND.SHELL?.35:0;
  if(hot>0){segs[o+4]+= (1-segs[o+4])*hot;segs[o+5]+=(1-segs[o+5])*hot;segs[o+6]+=(1-segs[o+6])*hot;}
  // head
  const hb=b*depth*(kd===KIND.FLASH?1:glow);if(kd!==KIND.FLASH)load+=hb*rad*rad;
  segs[o]=A[0];segs[o+1]=A[1];segs[o+2]=A[0];segs[o+3]=A[1];segs[o+7]=hb;segs[o+8]=hb;segs[o+9]=kd===KIND.FLASH?rad:rad*1.15;ns++;
  // trail: time-stamped samples stay where they were recorded; age-dependent fade; faster stars draw longer streaks
  if((P.flags[i]&F.TRAIL)&&P.tn[i]>0&&P.tlen[i]>0){
   const tl=P.tlen[i];let px=A[0],py=A[1],pa=1,pb=b*depth*.62*glow;const n=P.tn[i];let h=P.thead[i];
   for(let k=0;k<n;k++){
    h=(h+TS-1)%TS;if(stride>1&&k%stride!==stride-1&&k!==n-1)continue;const off=(i*TS+h)*TST,ts=P.trail[off+3],ag=(t-ts)/tl;if(ag>=1)break;
    if(!project(cam,P.trail[off],P.trail[off+1],P.trail[off+2],B))break;
    const fa=Math.pow(1-ag,1.7);o=ns*SEG;
    segs[o]=B[0];segs[o+1]=B[1];segs[o+2]=px;segs[o+3]=py;
    col(P.jr[i],cu(P,i,age-(t-ts)),o+4,segs);
    // the tail ages on its own: brightness emitted at sample time × age fade (not tied to the head's current light)
    const tb=P.trail[off+4]*depth*(P.flags[i]&F.COMET?.95:.62)*glow;if(tb*fa<.006&&pb*pa<.006){px=B[0];py=B[1];pa=fa;pb=tb;continue;}segs[o+7]=tb*fa;segs[o+8]=Math.max(tb,pb)*pa;segs[o+9]=rad*(P.flags[i]&F.COMET?.55+.35*pa:.34+.4*pa);pb=tb;
    ns++;px=B[0];py=B[1];pa=fa;if(ns>=maxS)break;}
  }
 }
 // exposure budget: the more light on screen, the lower the effective exposure (smoothed, no pumping per frame)
 const L=load/(cam.w*cam.h)*1e3,target=1/(1+Math.max(0,L-4)*.25);list.load=L;
 const dt=Math.min(.1,Math.max(0,t-(list.lastT??t)));list.lastT=t;list.expK=(list.expK??1)+(target-(list.expK??1))*(1-Math.exp(-dt/.6));
 list.ns=ns;list.nm=nm;return list;}
