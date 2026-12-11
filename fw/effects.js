// Fireworks Simulation Engine · effect registry (Weather Station Premium, Claude)
// Data-driven profiles. Every family has its own primary shape, inertia, fall, trail time/density, luminosity curve,
// colour journey, smoke and secondary behaviour – not one emitter recoloured (EFFECTS.md "Profile und Varianten").
// Units are image metres/seconds in the virtual world (see physics.js). All randomness comes from seeded streams.
import {KIND,F,CURVE,TS} from './physics.js';
import {JOURNEYS,VARIANTS,STAR} from './color.js';
import {eventStream} from './rng.js';

export const JLIST=Object.keys(JOURNEYS);
const J=n=>{const i=JLIST.indexOf(n);return i<0?0:i;};
export const VLIST=Object.keys(VARIANTS);

// ---- direction distributions (unit vectors) -------------------------------------------------------------------------
const GA=Math.PI*(3-Math.sqrt(5));
// Fibonacci sphere with controlled jitter: uniform solid angle, no visible lattice
function sphere(n,R,jit=.35){const out=[];for(let i=0;i<n;i++){const y=1-2*(i+.5)/n,r=Math.sqrt(1-y*y),th=i*GA+R.range(-jit,jit)*GA;let x=Math.cos(th)*r,z=Math.sin(th)*r,yy=y+R.range(-jit,jit)*.6/Math.sqrt(n);const l=Math.hypot(x,yy,z);out.push([x/l,yy/l,z/l]);}return out;}
// ring on a plane with fixed spatial orientation (tilt about x, yaw about y) – projected ellipse, no rotated bitmap
function ring(n,R,tilt,yaw,jit=.02){const out=[],ct=Math.cos(tilt),st=Math.sin(tilt),cy=Math.cos(yaw),sy=Math.sin(yaw);for(let i=0;i<n;i++){const a=i/n*2*Math.PI+R.range(-jit,jit);let x=Math.cos(a),y=0,z=Math.sin(a);const y2=y*ct-z*st,z2=y*st+z*ct;out.push([x*cy+z2*sy,y2,-x*sy+z2*cy]);}return out;}
// pattern shells: points along a planar outline (heart, five-point star, smiley), plane mostly facing the viewer.
// Speed ∝ outline radius, so with linear drag the figure grows and falls without distortion.
function outline(kind,n){const pts=[];
 if(kind==='heart'){for(let i=0;i<n;i++){const t=i/n*2*Math.PI,x=16*Math.pow(Math.sin(t),3),y=13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t);pts.push([x/17,(y+2)/17]);}}
 else if(kind==='star'){const V=[];for(let k=0;k<10;k++){const a=Math.PI/2+k*Math.PI/5,r=k%2?.42:1;V.push([Math.cos(a)*r,Math.sin(a)*r]);}
  for(let i=0;i<n;i++){const u=i/n*10,k=Math.floor(u),f=u-k,a=V[k],b=V[(k+1)%10];pts.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]);}}
 else if(kind==='smiley'){const m=Math.round(n*.6);for(let i=0;i<m;i++){const a=i/m*2*Math.PI;pts.push([Math.cos(a),Math.sin(a)]);}
  const e=Math.round(n*.08);for(let i=0;i<e;i++){pts.push([-.35+.06*Math.cos(i/e*6.28),.3+.06*Math.sin(i/e*6.28)]);pts.push([.35+.06*Math.cos(i/e*6.28),.3+.06*Math.sin(i/e*6.28)]);}
  const r=n-pts.length;for(let i=0;i<r;i++){const a=Math.PI*(1.15+.7*i/Math.max(1,r-1));pts.push([.55*Math.cos(a),.55*Math.sin(a)-.02]);}}
 else if(kind==='yinyang'){ // circle (gold half / silver half), S-line of two half circles, two opposite dots
  const m=Math.round(n*.5),q=Math.round(n*.14),d=Math.round(n*.09);
  for(let i=0;i<m;i++){const a=i/m*2*Math.PI,x=Math.cos(a),y=Math.sin(a);pts.push([x,y,x<0?'gold':'silver']);}
  for(let i=0;i<q;i++){const a=Math.PI/2-i/(q-1)*Math.PI;pts.push([.5*Math.cos(a)*-1,.5+.5*Math.sin(a),'gold']);}
  for(let i=0;i<q;i++){const a=Math.PI/2-i/(q-1)*Math.PI;pts.push([.5*Math.cos(a),-.5+.5*Math.sin(a),'silver']);}
  for(let i=0;i<d;i++){const a=i/d*2*Math.PI;pts.push([.13*Math.cos(a),.5+.13*Math.sin(a),'silver']);pts.push([.13*Math.cos(a),-.5+.13*Math.sin(a),'gold']);}}
 return pts;}
function rot(v,ax,ay){const [x,y,z]=v,c=Math.cos(ax),s=Math.sin(ax),y2=y*c-z*s,z2=y*s+z*c,c2=Math.cos(ay),s2=Math.sin(ay);return [x*c2+z2*s2,y2,-x*s2+z2*c2];}

// ---- profile table ---------------------------------------------------------------------------------------------------
// n stars · v speed m/s (±vj) · k drag 1/s · gs gravity scale · life [a,b] s · tlen trail seconds · curve · size m · b brightness
// sr glitter spark rate /s · flags · shape · smoke puffs · sec {t:[a,b], type} · tier image height (0 low,1 mid,2 high)
// GS: geometric scale of the virtual world (burst radius ≈ GS·v/k)
export const GS=1.75;
const P=(o)=>Object.assign({n:120,v:95,vj:.08,k:1.7,gs:1,life:[2.6,3.4],tlen:.25,curve:CURVE.STAR,size:1.5,b:1,sr:0,fl:F.TRAIL|F.LIGHT,shape:'sphere',smoke:10,ramp:1.2,tb:0,jd:[.35,.65],jr:1,tier:1,R:[70,90],family:'core'},o);
export const PROFILES={
 peony:P({label:'Peony',n:170,v:105,k:1.9,life:[2.4,3.2],tlen:.12,size:1.7,b:1.15,R:[60,80]}),
 chrysanthemum:P({label:'Chrysanthemum',n:150,v:110,k:1.75,life:[2.6,3.4],tlen:.55,size:1.35,sr:2.5,fl:F.TRAIL|F.LIGHT|F.SPARKTRAIL,tier:2,R:[70,95]}),
 dahlia:P({label:'Dahlia',n:64,v:100,vj:.05,k:1.6,life:[2.8,3.6],tlen:.35,size:2.6,b:1.35,R:[70,90]}),
 willow:P({jd:[.08,.3],label:'Willow',family:'gold',n:130,v:78,vj:.12,k:1.05,gs:.62,life:[6.5,9.5],tlen:5.5,curve:CURVE.EMBER,size:1.05,b:.95,sr:1.4,fl:F.TRAIL|F.LIGHT|F.GLITTER,ramp:2.2,tb:1.6,tier:2,smoke:14,R:[80,110],fixed:'gold'}),
 brocade:P({jd:[.08,.3],label:'Brocade Crown',family:'gold',n:210,v:96,k:1.35,gs:.55,life:[4.6,6.2],tlen:2.6,curve:CURVE.EMBER,size:1.25,b:1.15,sr:3.2,fl:F.TRAIL|F.LIGHT|F.GLITTER|F.TWINKLE,ramp:1.8,tb:1,tier:2,smoke:16,R:[80,105],fixed:'gold',tip:true}),
 kamuro:P({jd:[.08,.3],label:'Kamuro',family:'gold',n:270,v:92,vj:.1,k:1.4,gs:.48,life:[7,10.5],tlen:6,curve:CURVE.EMBER,size:.95,b:.9,sr:2.2,fl:F.TRAIL|F.LIGHT|F.GLITTER|F.TWINKLE,ramp:2.6,tb:1.8,tier:2,smoke:18,R:[95,130],fixed:'gold'}),
 nishiki:P({jd:[.08,.3],label:'Nishiki Kamuro',family:'gold',n:300,v:88,vj:.1,k:1.45,gs:.42,life:[7.5,11],tlen:7,curve:CURVE.EMBER,size:.75,b:.78,sr:2.4,fl:F.TRAIL|F.LIGHT|F.GLITTER|F.TWINKLE,ramp:2.8,tb:2,tier:2,smoke:18,R:[95,130],fixed:'champagne'}),
 palm:P({jd:[.08,.3],label:'Palm',family:'gold',n:9,v:92,vj:.06,k:.95,gs:.75,life:[3.4,4.4],tlen:2.4,curve:CURVE.EMBER,size:3.2,b:1.5,sr:32,fl:F.TRAIL|F.LIGHT|F.GLITTER,shape:'palm',tier:1,R:[55,75],fixed:'gold',trunk:true}),
 coconut:P({jd:[.08,.3],label:'Coconut',family:'gold',n:6,v:78,vj:.05,k:1.05,gs:.85,life:[2.6,3.2],tlen:1.1,curve:CURVE.EMBER,size:3.4,b:1.5,sr:26,fl:F.TRAIL|F.LIGHT|F.GLITTER,shape:'palm',tier:1,R:[45,60],fixed:'gold',core:true}),
 horsetail:P({label:'Horsetail',family:'gold',n:80,v:36,vj:.3,k:.85,gs:1,life:[4.5,6],tlen:4,curve:CURVE.EMBER,size:1.1,b:1,sr:5,fl:F.TRAIL|F.LIGHT|F.GLITTER,shape:'horsetail',tier:2,R:[40,60],fixed:'silver'}),
 pistil:P({label:'Pistil',n:150,v:108,k:1.85,life:[2.8,3.5],tlen:.18,size:1.55,b:1.1,shape:'pistil',tier:2,R:[70,90]}),
 pistil3:P({label:'Double Pistil',n:170,v:112,k:1.85,life:[2.9,3.6],tlen:.18,size:1.5,b:1.1,shape:'pistil3',tier:2,R:[75,95]}),
 ring:P({label:'Ring',n:72,v:100,vj:.015,k:1.7,life:[2.4,3],tlen:.3,size:1.8,b:1.2,shape:'ring',tier:1,R:[60,80]}),
 saturn:P({label:'Saturn',n:110,v:85,k:1.8,life:[2.6,3.2],tlen:.2,size:1.5,b:1.1,shape:'saturn',tier:2,R:[65,85]}),
 crossette:P({label:'Crossette',n:22,v:95,vj:.05,k:1.25,life:[1.1,1.3],tlen:.7,size:2.3,b:1.3,sr:8,fl:F.TRAIL|F.LIGHT|F.GLITTER,sec:{t:[.75,1.05],type:'cross'},tier:1,R:[55,75]}),
 spider:P({label:'Spider',n:46,v:165,vj:.04,k:1.25,gs:.5,life:[1.6,2.1],tlen:.9,size:1.2,b:1.25,curve:CURVE.COMET,fl:F.TRAIL|F.LIGHT,tier:2,R:[80,110],fixed:'whitegold'}),
 dahliaCrackle:P({label:'Dahlia to Crackling',n:56,v:96,k:1.55,life:[2.3,2.9],tlen:.4,size:2.4,b:1.25,fl:F.TRAIL|F.LIGHT|F.CRACKLE,crackle:7,tier:1,R:[65,85]}),
 dragonEggs:P({jd:[.08,.3],label:'Dragon Eggs',family:'gold',n:60,v:70,k:1.9,gs:.7,life:[1.5,2],tlen:.25,curve:CURVE.SPARK,size:1.3,b:.9,fl:F.TRAIL|F.LIGHT|F.CRACKLE,crackle:5,eggs:true,tier:1,R:[45,60],fixed:'gold'}),
 crackling:P({jd:[.08,.3],label:'Crackling',family:'gold',n:110,v:85,k:2,gs:.7,life:[1.2,1.8],tlen:.3,curve:CURVE.SPARK,size:1,b:.8,fl:F.TRAIL|F.LIGHT|F.CRACKLE,crackle:4,tier:1,R:[45,60],fixed:'gold'}),
 strobe:P({label:'Strobe',n:95,v:80,k:1.9,gs:.8,life:[3.2,4.4],tlen:.05,size:1.5,b:1.05,fl:F.LIGHT|F.STROBE,tier:1,R:[50,65],fixed:'silver'}),
 glitter:P({label:'Glitter',n:120,v:95,k:1.6,gs:.6,life:[3.2,4.2],tlen:.6,curve:CURVE.EMBER,size:1.1,b:.95,sr:7,fl:F.TRAIL|F.LIGHT|F.GLITTER|F.TWINKLE,tier:1,R:[60,80],fixed:'silver'}),
 timeRain:P({jd:[.08,.3],label:'Time Rain',family:'gold',n:90,v:84,k:1.5,gs:.55,life:[3.4,4.4],tlen:1.6,curve:CURVE.EMBER,size:1.15,b:.9,sr:6,fl:F.TRAIL|F.LIGHT|F.GLITTER,rain:true,tier:2,R:[60,80],fixed:'gold'}),
 fallingLeaves:P({label:'Falling Leaves',n:22,v:78,k:1.7,gs:.3,life:[6,8.5],tlen:.9,curve:CURVE.EMBER,size:3,b:1.1,sr:4,fl:F.TRAIL|F.LIGHT|F.LEAF|F.GLITTER,tier:1,R:[25,40],fixed:'gold-blue'}),
 flyingFish:P({label:'Flying Fish',n:60,v:52,vj:.3,k:1.8,gs:.25,life:[1.6,2.3],tlen:.4,curve:CURVE.COMET,size:1.3,b:1.6,fl:F.TRAIL|F.LIGHT|F.FISH,tier:1,R:[40,55],fixed:'silver'}),
 tourbillon:P({label:'Tourbillon / Silver Spinner',n:7,v:26,vj:.2,k:.35,gs:.4,life:[2.6,3.4],tlen:1.4,curve:CURVE.COMET,size:1.7,b:1.25,sr:40,fl:F.TRAIL|F.LIGHT|F.SPIN|F.GLITTER,tier:0,R:[25,40],fixed:'silver'}),
 silverWillow:P({label:'Silberweide (Glitzer)',family:'silver',n:170,v:84,vj:.1,k:1.25,gs:.45,life:[7.5,10.5],tlen:4.5,curve:CURVE.EMBER,size:.95,b:1,sr:3.5,fl:F.TRAIL|F.LIGHT|F.GLITTER|F.TWINKLE,ramp:2.4,tb:1.6,tier:2,smoke:12,R:[90,120],fixed:'silver',shimmer:true,shower:{t:[3.2,4.6],col:'silver',rate:6}}),
 goldRain:P({label:'Goldregen (Glitzerregen)',family:'gold',jd:[.08,.3],n:150,v:96,k:1.6,gs:.55,life:[5.5,7],tlen:1.4,curve:CURVE.EMBER,size:1.2,b:1.1,sr:1.5,fl:F.TRAIL|F.LIGHT|F.GLITTER,tier:2,smoke:12,R:[75,95],fixed:'gold',shower:{t:[1.6,2.4],col:'gold',rate:9}}),
 silverRain:P({label:'Silberregen (Glitzerregen)',n:150,v:96,k:1.6,gs:.55,life:[5.5,7],tlen:1.2,curve:CURVE.STAR,size:1.2,b:1.1,tier:2,smoke:12,R:[75,95],shower:{t:[1.6,2.4],col:'silver',rate:9}}),
 kugelblitz:P({label:'Kugelblitz (Crackling-Chrysantheme)',n:100,v:108,vj:.06,k:1.45,gs:.55,life:[1.35,1.65],tlen:1.35,curve:CURVE.COMET,size:1.15,b:1.45,sr:5,fl:F.TRAIL|F.LIGHT|F.GLITTER,tier:2,smoke:12,R:[70,90],fixed:'ember-red',jd:[.05,.15],jr:1.4,cluster:{t:[.95,1.3],n:[10,15]}}),
 heart:P({label:'Herz (Musterbombe)',n:72,v:118,vj:0,k:1.7,gs:.7,life:[2.8,3.4],tlen:.22,size:1.7,b:1.3,shape:'heart',tier:1,R:[55,75],fixed:'red',jd:[.6,.8]}),
 star:P({label:'Stern (Musterbombe)',n:84,v:122,vj:0,k:1.7,gs:.7,life:[2.8,3.4],tlen:.22,size:1.6,b:1.25,shape:'star',tier:1,R:[55,75],jd:[.6,.8]}),
 smiley:P({label:'Smiley (Musterbombe)',n:78,v:114,vj:0,k:1.7,gs:.7,life:[2.6,3.2],tlen:.2,size:1.6,b:1.25,shape:'smiley',tier:1,R:[55,75],fixed:'gold',jd:[.6,.8]}),
 yinyang:P({label:'Yin und Yang (Musterbombe)',n:120,v:122,vj:0,k:1.7,gs:.65,life:[3,3.6],tlen:.2,size:1.5,b:1.3,shape:'yinyang',tier:1,R:[60,80],jd:[.75,.9]}),
 yinyangGlitter:P({label:'Yin und Yang · Glitzer',n:110,v:122,vj:0,k:1.7,gs:.65,life:[1.9,2.2],tlen:.45,curve:CURVE.COMET,size:1.4,b:1.25,sr:5,fl:F.TRAIL|F.LIGHT|F.GLITTER|F.SHIMMER,shape:'yinyang',tier:1,R:[60,80],jd:[.9,.95],cluster:{t:[1.35,1.75],n:[9,13],inherit:true}}),
 bouquet:P({label:'Bouquet',n:5,shape:'bouquet',tier:1,R:[70,90],sub:'mini'}),
 multibreak:P({label:'Multibreak',n:3,shape:'multibreak',tier:2,R:[60,80],sub:'peony'}),
 mini:P({label:'mini',n:55,v:62,k:1.9,life:[1.8,2.4],tlen:.12,size:1.25,b:1.1,smoke:3,R:[30,40]}),
 risingComet:P({label:'Rising Comet',comet:'plain',tier:0}),
 glitterComet:P({label:'Glitter Comet',comet:'glitter',tier:0}),
 coloredComet:P({label:'Colored Comet',comet:'color',tier:0}),
};
export const FAMILY_ORDER=['peony','chrysanthemum','dahlia','willow','brocade','kamuro','nishiki','kugelblitz','silverWillow','goldRain','silverRain','heart','star','smiley','yinyang','yinyangGlitter','palm','coconut','horsetail','pistil','pistil3','ring','saturn','crossette','spider','dahliaCrackle','dragonEggs','crackling','strobe','glitter','timeRain','fallingLeaves','flyingFish','tourbillon','bouquet','multibreak','risingComet','glitterComet','coloredComet'];
export const PLIST=Object.keys(PROFILES);

// ---- the effect layer: knows how breaks, secondaries and sparks look --------------------------------------------------
export class Effects{
 constructor(pool,seed,opts){this.P=pool;this.seed=seed;this.o=opts;this.lights=[];this.secCount=0;this.eidSeq=1;}
 // opts read live: quality (0..3), size, speed, trail, density, smoke, strobe, flash, sparks (budget)
 q(){return this.o.quality;}
 sparkScale(){return [.25,.5,.8,1][this.q()]*this.o.sparks;}
 light(x,y,z,col,i,tau,radius){this.lights.push({x,y,z,r:col[0],g:col[1],b:col[2],i,t0:this.t,tau,radius});if(this.lights.length>24)this.lights.shift();}
 // launch a shell (or a comet) from the ground. riseT: rise duration; h: break height; dark pause when hidden ascent
 launch(t,{x,z,h,riseT,profile,variant=0,eid,lean=0,hidden=false,rocket=true}){
  const P=this.P,pr=PROFILES[profile],i=P.spawn(KIND.SHELL);if(i<0)return -1;
  // apex exactly at riseT: vy0 = g'·T, h = ½ g' T²  → g' = 2h/T²  (image dynamics, decelerating ascent)
  const y0=arguments[1].y0||0,rh=Math.max(10,h-y0),g2=2*rh/(riseT*riseT);P.set(i,x,y0,z,lean,g2*riseT,0);  // y0: start height (live card: launches from lower on the page)P.gs[i]=g2/9.81;P.k[i]=0;P.life[i]=riseT;P.ramp[i]=0;
  P.prof[i]=PLIST.indexOf(profile);P.var[i]=variant;P.eid[i]=eid;P.tlen[i]=pr.comet?1.1:.75;P.phase[i]=eid*.37;
  const trunk=!!pr.trunk;if(trunk)hidden=false;   // palm: the visible stem is the rising shell itself
  P.flags[i]=F.TRAIL|(hidden?F.HIDDEN:0)|(pr.comet||trunk?F.COMET:0)|F.SMOKE;P.curve[i]=CURVE.COMET;P.size[i]=pr.comet?2.4:trunk?2.8:1.5;P.bright[i]=pr.comet?1.6:trunk?1.5:(hidden?.0:.9);if(trunk)P.tlen[i]=1.6;
  P.jr[i]=J(pr.comet==='color'?(['red-gold','blue-silver','green','purple'][eid%4]):pr.comet?'gold':'white-amber-ember');P.jdelay[i]=0;P.jrate[i]=pr.comet?1.6:1;
  P.sr[i]=pr.comet==='glitter'?70:pr.comet?18:trunk?40:(hidden?0:16);P.sjr[i]=J(pr.comet==='color'?'silver':'gold');
  P.dens[i]=0;return i;}
 // ---- break: local flash, lit smoke, primary stars ----
 onBreak(i){
  const P=this.P,pr=PROFILES[PLIST[P.prof[i]]],x=P.px[i],y=P.py[i],z=P.pz[i],vx=P.vx[i]*.4,vy=P.vy[i]*.4,vz=P.vz[i]*.4,eid=P.eid[i];
  const R=eventStream(this.seed,eid,'stars');
  if(pr.comet){this.burst('mini',x,y,z,vx,vy,vz,eid,P.var[i],R,.5);return;}
  if(pr.shape==='bouquet'||pr.shape==='multibreak'){this.subShells(pr,x,y,z,eid,P.var[i],R);return;}
  this.burst(PLIST[P.prof[i]],x,y,z,vx,vy,vz,eid,P.var[i],R,1);}
 subShells(pr,x,y,z,eid,variant,R){
  const P=this.P,n=pr.shape==='bouquet'?5:3;
  for(let s=0;s<n;s++){const j=P.spawn(KIND.SHELL);if(j<0)break;
   const a=s/n*Math.PI*2+R.range(0,.6),mb=pr.shape==='multibreak';
   const off=mb?[R.range(-50,50),R.range(-15,40),R.range(-30,30)]:[Math.cos(a)*80,R.range(-20,40),Math.sin(a)*50];
   const T=mb?.25+s*.9:R.range(.18,.32);
   P.set(j,x,y,z,off[0]/T,off[1]/T,off[2]/T);P.k[j]=0;P.gs[j]=0;P.life[j]=T;P.flags[j]=F.HIDDEN;P.bright[j]=0;P.size[j]=0;P.dens[j]=0;
   P.prof[j]=PLIST.indexOf(mb?(['peony','chrysanthemum','glitter'][s]):'mini');P.var[j]=(variant+s)%VLIST.length;P.eid[j]=eid*16+s+1;}}
 burst(name,x,y,z,vx,vy,vz,eid,variant,R,scale=1){
  const P=this.P,pr=PROFILES[name],o=this.o,q=this.q();
  const vr=VARIANTS[VLIST[variant%VLIST.length]];
  const jA=J(pr.fixed||vr[0]),jB=J(pr.fixed?(pr.tip?'red-gold':pr.fixed):vr[1]||vr[0]),jC=J(vr[2]||vr[0]);
  const flashCol=pr.family==='gold'?STAR.whitegold:STAR.white;
  // 1) local short white-gold or coloured light impulse (no full-screen flash; intensity limited by flash reduction)
  const f=P.spawn(KIND.FLASH);if(f>=0){P.set(f,x,y,z,0,0,0);P.life[f]=.16;P.size[f]=pr.R[1]*.2*GS*scale;P.bright[f]=1.3*o.flash*scale;P.curve[f]=CURVE.FLASH;P.jr[f]=J(pr.family==='gold'?'gold':'white-amber-ember');P.jrate[f]=50;}
  const sc=this.o.size*scale,sp=this.o.speed;
  // light for re-lighting smoke: the burst's star cloud keeps glowing for a while
  const lc=PROFILES[name].fixed?JOURNEYS[pr.fixed]?STAR[JOURNEYS[pr.fixed][0]]:flashCol:STAR[JOURNEYS[vr[0]]?JOURNEYS[vr[0]][0]:'gold'];
  this.light(x,y,z,flashCol,1.3*o.flash*scale,.2,pr.R[1]*1.4*GS*sc);this.light(x,y,z,lc,.3*scale,pr.life[1]*.5,pr.R[1]*1.6*GS*sc);
  // 2) primary star directions per shape
  let dirs=[],layer=[];const N=Math.max(4,Math.round(pr.n*o.density*(q===0?.7:1)));
  const tilt=R.range(-.9,.9),yaw=R.range(0,Math.PI);
  switch(pr.shape){
   case 'ring':dirs=ring(N,R,R.range(.35,1.25)*(R.chance(.5)?1:-1),yaw);break;
   case 'saturn':{const a=sphere(Math.round(N*.55),R),b=ring(Math.round(N*.45),R,R.range(.9,1.3),yaw);dirs=a.concat(b);layer=a.map(()=>0).concat(b.map(()=>2));break;}
   case 'pistil':{const a=sphere(Math.round(N*.3),R),b=sphere(Math.round(N*.7),R);dirs=a.concat(b);layer=a.map(()=>1).concat(b.map(()=>0));break;}
   case 'pistil3':{const a=sphere(Math.round(N*.18),R),b=sphere(Math.round(N*.3),R),c=sphere(Math.round(N*.52),R);dirs=a.concat(b,c);layer=a.map(()=>1).concat(b.map(()=>2),c.map(()=>0));break;}
   case 'heart':case 'star':case 'smiley':case 'yinyang':case 'yinyangGlitter':{const pts=outline(pr.shape==='yinyangGlitter'?'yinyang':pr.shape,N),ya=R.range(-.45,.45),pa=R.range(-.22,.22),ro=pr.shape==='heart'?R.range(-.18,.18):R.range(-.5,.5);
    for(const [px,py,c] of pts){const x=px*Math.cos(ro)-py*Math.sin(ro),y=px*Math.sin(ro)+py*Math.cos(ro);dirs.push(rot([x,y,0],pa,ya));layer.push(c?'j:'+c:0);}break;}
   case 'palm':{for(let s=0;s<N;s++){const az=s/N*2*Math.PI+R.range(-.15,.15),el=R.range(.55,1.05);dirs.push([Math.cos(az)*Math.cos(el),Math.sin(el),Math.sin(az)*Math.cos(el)]);}break;}
   case 'horsetail':{for(let s=0;s<N;s++){const az=R.range(0,2*Math.PI),el=R.range(-1.1,.2);dirs.push([Math.cos(az)*Math.cos(el)*.7,Math.sin(el),Math.sin(az)*Math.cos(el)*.7]);}break;}
   default:dirs=sphere(N,R);}
  const planar=pr.shape==='ring'||pr.shape==='saturn'||pr.shape==='heart'||pr.shape==='star'||pr.shape==='smiley'||pr.shape==='yinyang'||pr.shape==='yinyangGlitter';
  if(!planar)dirs=dirs.map(d=>rot(d,tilt*.2,yaw));
  for(let s=0;s<dirs.length;s++){
   const j=P.spawn(KIND.STAR);if(j<0)break;const d=dirs[s],LJ=typeof layer[s]==='string'?J(layer[s].slice(2)):-1,L=LJ>=0?0:layer[s]||0;
   // layered spheres: separate radii and palettes (pistil core slower/brighter, outer ring faster)
   const lv=L===1?.48:L===2?1.15:pr.shape==='saturn'?.62:1;const v=pr.v*GS*sp*sc*lv*(1+R.range(-pr.vj,pr.vj));
   P.set(j,x,y,z,vx+d[0]*v,vy+d[1]*v,vz+d[2]*v);
   P.k[j]=pr.k*(1+R.range(-.08,.08));P.gs[j]=pr.gs;P.ramp[j]=pr.ramp;P.tb[j]=pr.tb;P.phase[j]=R.range(0,100);
   P.life[j]=R.range(pr.life[0],pr.life[1])*(L===1?.85:1);P.tlen[j]=pr.tlen*o.trail;P.curve[j]=pr.curve;
   P.size[j]=pr.size*(L===1?1.1:1)*(.85+R.range(0,.3));P.bright[j]=pr.b*(L===1?1.2:1)*(.8+R.range(0,.4));
   P.flags[j]=pr.fl|(pr.tip&&R.chance(.22)?F.TWINKLE:0);if(!o.strobe&&(P.flags[j]&F.STROBE))P.flags[j]=(P.flags[j]&~F.STROBE)|F.TWINKLE;
   P.jr[j]=LJ>=0?LJ:L===1?jC===jA?jB:jC:L===2?jB:(pr.tip?jA:(R.chance(.82)?jA:jB));P.jdelay[j]=P.life[j]*R.range(pr.jd[0],pr.jd[1]);P.jrate[j]=pr.jr*R.range(.7,1.3);
   P.sr[j]=pr.sr*this.sparkScale()*(pr.rain?0:1);P.sjr[j]=J(pr.family==='gold'?'gold':pr.fixed==='silver'?'silver':'white-amber-ember');P.eid[j]=eid;
   if(pr.rain){P.sr[j]=pr.sr*this.sparkScale();P.flags[j]|=F.GLITTER;}
   if(pr.sec){P.sec[j]=R.range(pr.sec.t[0],pr.sec.t[1]);P.secType[j]=1;P.life[j]=P.sec[j]+.05;}
   if(pr.shower){P.sec[j]=R.range(pr.shower.t[0],pr.shower.t[1]);P.secType[j]=4;P.grow[j]=pr.shower.rate;P.lt[j]=J(pr.shower.col==='gold'?'gold':'silver');}
   if(pr.shimmer)P.flags[j]|=F.SHIMMER;
   if(pr.cluster){P.sec[j]=R.range(pr.cluster.t[0],pr.cluster.t[1]);P.secType[j]=5;P.grow[j]=R.int(pr.cluster.n[0],pr.cluster.n[1]);P.lt[j]=pr.cluster.inherit?P.jr[j]:-1;}
   if(pr.shape==='yinyangGlitter')P.sjr[j]=P.jr[j];
   if(pr.crackle)P.secType[j]=pr.eggs?3:2;
   P.dens[j]=pr.crackle||0;}
  // trunk: palm shows a thick rising stem (the rising shell already drew it); coconut gets a small inner core
  if(pr.core)this.burst('mini',x,y,z,vx,vy,vz,eid*16+9,variant+1,eventStream(this.seed,eid,'core'),.55);
  // 3) smoke: soft procedural puffs, expanding, wind-driven, NOT self-luminous (lit in the renderer)
  const nS=Math.round(pr.smoke*o.smoke*[.35,.6,.85,1][q]*scale),RS=eventStream(this.seed,eid,'smoke');
  const smokeCap=[220,380,560,720][q];
  for(let s=0;s<nS;s++){if(P.counts[KIND.SMOKE]>=smokeCap)break;const j=P.spawn(KIND.SMOKE,.97);if(j<0)break;const d=[RS.range(-1,1),RS.range(-1,1),RS.range(-1,1)],r=RS.range(.15,.7)*pr.R[0]*GS*sc;
   P.set(j,x+d[0]*r,y+d[1]*r,z+d[2]*r,d[0]*6,d[1]*4,d[2]*6);P.k[j]=.9;P.gs[j]=-.02;P.tb[j]=2.2;P.phase[j]=RS.range(0,100);
   P.life[j]=RS.range(10,17);P.size[j]=RS.range(16,30)*sc;P.grow[j]=RS.range(3,5.5)*sc;P.dens[j]=RS.range(.5,1)*o.smoke;P.curve[j]=CURVE.SMOKE;}
 }
 // ---- secondary event at the parent's CURRENT position, inherited velocity, own relative vectors; exactly once -----
 onSecondary(i){
  const P=this.P;
  this.secCount++;
  if(P.secType[i]===5){ // crackling head: the star bursts into a small white-silver cluster of shimmering micro-stars
   const R=eventStream(this.seed,P.eid[i]*1009+i,'cluster'),x=P.px[i],y=P.py[i],z=P.pz[i],vx=P.vx[i],vy=P.vy[i],vz=P.vz[i],n=Math.round(P.grow[i]*[.5,.7,.9,1][this.q()]);
   for(let c=0;c<n;c++){const j=P.spawn(KIND.STAR);if(j<0)break;const a=R.range(0,6.283),e=Math.acos(R.range(-1,1)),s=R.range(12,26);
    P.set(j,x,y,z,vx*.25+Math.sin(e)*Math.cos(a)*s,vy*.25+Math.cos(e)*s,vz*.25+Math.sin(e)*Math.sin(a)*s);
    P.k[j]=3;P.gs[j]=.5;P.ramp[j]=0;P.life[j]=R.range(.6,1.2);P.curve[j]=CURVE.STAR;P.size[j]=R.range(.6,.85);P.bright[j]=R.range(.8,1.35);
    P.jr[j]=P.lt[i]>=0?(P.lt[i]===J('silver')?J('platinum'):P.lt[i]):J('sparkle');P.jdelay[j]=.2;P.jrate[j]=1;P.flags[j]=F.TRAIL|F.SHIMMER|(R.chance(.35)?F.CRACKLE:0);P.tlen[j]=.12*this.o.trail;P.dens[j]=2;P.secType[j]=2;P.phase[j]=R.range(0,400);P.eid[j]=P.eid[i];}
   if(R.chance(.08))this.light(x,y,z,STAR.white,.18,.15,25);
   // the copper tail stays and ages on its own; only the head goes dark
   P.bright[i]*=.12;P.life[i]=P.age[i]+P.tlen[i]*.9;P.sr[i]=0;return;}
  if(P.secType[i]===4){ // glitter rain: from here on the star sheds slowly falling, individually shimmering flakes
   P.flags[i]|=F.RAIN;P.sr[i]=P.grow[i]*this.sparkScale()*5;P.sjr[i]=P.lt[i];P.gs[i]=1.4;P.k[i]=.45;P.life[i]=Math.max(P.life[i],P.age[i]+3.2);return;}  // heavier burning star sinks and drags the curtain
  if(P.secType[i]===1){ // crossette: four new independent stars in a cross
   const R=eventStream(this.seed,P.eid[i]*997+i,'cross'),x=P.px[i],y=P.py[i],z=P.pz[i],vx=P.vx[i],vy=P.vy[i],vz=P.vz[i];
   const sp=Math.hypot(vx,vy,vz)||1,dx=vx/sp,dy=vy/sp,dz=vz/sp;let ux=-dz,uy=0,uz=dx;const ul=Math.hypot(ux,uz)||1;ux/=ul;uz/=ul;
   const wx=dy*uz-dz*uy,wy=dz*ux-dx*uz,wz=dx*uy-dy*ux,a0=R.range(0,Math.PI/2);
   for(let c=0;c<4;c++){const j=P.spawn(KIND.STAR);if(j<0)break;const a=a0+c*Math.PI/2,ca=Math.cos(a)*42*GS,sa=Math.sin(a)*42*GS;
    P.set(j,x,y,z,vx*.45+ux*ca+wx*sa,vy*.45+uy*ca+wy*sa,vz*.45+uz*ca+wz*sa);P.k[j]=1.5;P.gs[j]=.8;P.life[j]=R.range(1.3,1.8);P.tlen[j]=.9*this.o.trail;
    P.curve[j]=CURVE.STAR;P.size[j]=P.size[i]*.75;P.bright[j]=P.bright[i]*.95;P.flags[j]=F.TRAIL|F.GLITTER;P.jr[j]=P.jr[i];P.jdelay[j]=.3;P.jrate[j]=1;
    P.sr[j]=P.sr[i]*.6;P.sjr[j]=P.sjr[i];P.eid[j]=P.eid[i];P.ramp[j]=.8;}
   this.light(x,y,z,STAR.whitegold,.25,.12,20);
   P.life[i]=P.age[i]+.02;}}  // parent ends right there
 // crackle / dragon eggs: small asynchronous local light impulses at the end of a star (no audio, no global flicker)
 onDeath(i){
  const P=this.P,n=Math.round(P.dens[i]*[.4,.6,.85,1][this.q()]),eggs=P.secType[i]===3,R=this.o._sparkR;
  for(let c=0;c<n;c++){const j=P.spawn(KIND.SPARK,.92);if(j<0)break;const s=eggs?18:10;
   P.set(j,P.px[i],P.py[i],P.pz[i],P.vx[i]*.3+R.range(-s,s),P.vy[i]*.3+R.range(-s,s),P.vz[i]*.3+R.range(-s,s));
   P.k[j]=5;P.gs[j]=.4;P.life[j]=(eggs?R.range(.5,1.2):R.range(.25,.55));P.curve[j]=CURVE.LATE;P.size[j]=eggs?1.35:.95;P.bright[j]=eggs?2.4:2;
   // pops keep the colour family of their star: silver/platinum stays silver, everything else white-gold
   const pj=P.jr[i],silv=pj===J('platinum')||pj===J('silver')||pj===J('ice-silver');
   P.jr[j]=silv?J('platinum'):J(R.chance(.6)?'white-amber-ember':'gold');P.jrate[j]=.6;P.flags[j]=0;}}
 // glitter / brocade / comet tails: independent sparks with their own life (they do not move with the head)
 emitSpark(i,dt){
  // global spark budget per quality level: emission fades out softly as the budget fills (primary stars untouched)
  const P=this.P,R=this.o._sparkR,cap=[2500,5000,8000,12000][this.q()],ns=P.counts[KIND.SPARK],thr=Math.min(1,Math.max(0,(cap-ns)/(cap*.35)));if(thr<=0)return;
  const rate=thr*P.sr[i]*(P.flags[i]&F.COMET?1:(P.kind[i]===KIND.STAR?Math.min(1,P.age[i]/.25):1));
  let n=rate*dt;const fl=P.flags[i];
  while(n>0){if(n<1&&R.next()>n)break;n-=1;
   const j=P.spawn(KIND.SPARK,.9);if(j<0)return;
   if(fl&F.RAIN){const s=2.2;P.set(j,P.px[i]+R.range(-.6,.6),P.py[i]+R.range(-.6,.6),P.pz[i]+R.range(-.6,.6),P.vx[i]*.05+R.range(-s,s),P.vy[i]*.05+R.range(-s,.5),P.vz[i]*.05+R.range(-s,s));
    P.k[j]=2.2;P.gs[j]=.55;P.ramp[j]=.6;P.life[j]=R.range(3,5);P.curve[j]=CURVE.EMBER;P.size[j]=R.range(.55,.85);P.bright[j]=R.range(.55,1.15);
    P.jr[j]=P.sjr[i];P.jrate[j]=R.range(.5,.9);P.jdelay[j]=R.range(.4,1.4);P.flags[j]=F.SHIMMER;P.phase[j]=R.range(0,500);P.tb[j]=0;continue;}
   const s=fl&F.COMET?5:2.5;P.set(j,P.px[i]+R.range(-.4,.4),P.py[i]+R.range(-.4,.4),P.pz[i]+R.range(-.4,.4),P.vx[i]*.12+R.range(-s,s),P.vy[i]*.12+R.range(-s,s),P.vz[i]*.12+R.range(-s,s));
   P.k[j]=3.2;P.gs[j]=.55;P.ramp[j]=0;P.life[j]=fl&F.COMET?R.range(.45,1):R.range(.35,1.2);P.curve[j]=CURVE.SPARK;P.size[j]=fl&F.COMET?1.05:.6;
   P.bright[j]=(fl&F.COMET?1.7:.9)*R.range(.6,1.2)*(fl&F.HIDDEN?0:1);P.jr[j]=P.sjr[i];P.jrate[j]=R.range(.6,1);P.jdelay[j]=0;P.flags[j]=fl&F.TWINKLE?F.TWINKLE:0;P.phase[j]=R.range(0,50);P.tb[j]=0;}}
 // rising shells/comets leave a faint smoke ribbon
 emitSmoke(i,dt){
  const P=this.P,R=this.o._sparkR;if(R.next()>dt*(P.flags[i]&F.COMET?7:4)*this.o.smoke)return;
  const j=P.spawn(KIND.SMOKE,.95);if(j<0)return;P.set(j,P.px[i],P.py[i],P.pz[i],0,1,0);P.k[j]=.9;P.gs[j]=-.02;P.tb[j]=1.6;P.phase[j]=R.range(0,99);
  P.life[j]=R.range(6,10);P.size[j]=2.5;P.grow[j]=1.6;P.dens[j]=.3*this.o.smoke;P.curve[j]=CURVE.SMOKE;}
}
