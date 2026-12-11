// Fireworks Simulation Engine · Canvas2D fallback (Weather Station Premium, Claude)
// Draws the same instance lists as WebGL2 with 'lighter' compositing and pre-rendered glow sprites. No HDR: colours are
// clamped per piece with a soft knee, so overlaps stay coloured. Used when WebGL2 is missing or the context is lost.
import {SEG,SMK} from './render-common.js';
const enc=v=>Math.round(255*Math.pow(Math.min(1,Math.max(0,v)),1/2.2));
export class Canvas2DRenderer{
 static create(canvas){const c=canvas.getContext('2d',{alpha:true});return c?new Canvas2DRenderer(canvas,c):null;}
 constructor(canvas,ctx){this.canvas=canvas;this.ctx=ctx;this.kind='canvas2d';this.w=0;this.h=0;
  const g=document.createElement('canvas');g.width=g.height=64;const x=g.getContext('2d'),r=x.createRadialGradient(32,32,0,32,32,32);
  r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.18,'rgba(255,255,255,.55)');r.addColorStop(.5,'rgba(255,255,255,.08)');r.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=r;x.fillRect(0,0,64,64);this.glow=g;
  const s=document.createElement('canvas');s.width=s.height=128;const y=s.getContext('2d'),q=y.createRadialGradient(64,64,0,64,64,64);
  q.addColorStop(0,'rgba(255,255,255,.55)');q.addColorStop(.6,'rgba(255,255,255,.18)');q.addColorStop(1,'rgba(255,255,255,0)');y.fillStyle=q;y.fillRect(0,0,128,128);this.puff=s;}
 resize(w,h){if(w===this.w&&h===this.h)return;this.w=w;this.h=h;this.canvas.width=w;this.canvas.height=h;}
 destroy(){}
 draw(list,opts){
  const c=this.ctx,S=list.segs,M=list.smoke;c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-over';c.clearRect(0,0,this.w,this.h);
  // smoke: coverage first (light received tints it), then stars additively
  for(let i=0;i<list.nm;i++){const o=i*SMK,r=M[o+2],d=Math.min(1,M[o+6]);const e=opts.exposure;
   c.globalAlpha=d*.3;c.filter='none';c.drawImage(this.puff,M[o]-r,M[o+1]-r,2*r,2*r);
   c.globalCompositeOperation='lighter';c.globalAlpha=Math.min(1,d*.6);c.fillStyle=`rgb(${enc(M[o+3]*e)},${enc(M[o+4]*e)},${enc(M[o+5]*e)})`;
   c.beginPath();c.arc(M[o],M[o+1],r*.75,0,6.283);c.globalAlpha=Math.min(.35,d*.25);c.fill();c.globalCompositeOperation='source-over';}
  c.globalCompositeOperation='lighter';c.lineCap='round';
  for(let i=0;i<list.ns;i++){const o=i*SEG,a=Math.max(S[o+7],S[o+8])*opts.exposure*(list.expK??1);if(a<.01)continue;const k=a/(1+a);
   const col=`rgb(${enc(S[o+4]*k*1.4)},${enc(S[o+5]*k*1.4)},${enc(S[o+6]*k*1.4)})`,r=S[o+9];
   if(S[o]===S[o+2]&&S[o+1]===S[o+3]){const R=r*4;c.globalAlpha=Math.min(1,k*1.2);c.drawImage(this.glow,S[o]-R,S[o+1]-R,2*R,2*R);
    c.globalAlpha=Math.min(1,k);c.fillStyle=col;c.beginPath();c.arc(S[o],S[o+1],Math.max(.6,r*.7),0,6.283);c.fill();continue;}
   c.globalAlpha=Math.min(1,k);c.strokeStyle=col;c.lineWidth=Math.max(.6,r*1.1);c.beginPath();c.moveTo(S[o],S[o+1]);c.lineTo(S[o+2],S[o+3]);c.stroke();}
  c.globalAlpha=1;c.globalCompositeOperation='source-over';}
}
