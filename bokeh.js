// Weather Station Premium · countdown bokeh (Labs, Claude): soft out-of-focus light discs and four-point sparkles on a
// transparent canvas – warm golds and teal accents, slow drift, gentle breathing. Background stays transparent.
export function bokeh(canvas,{reduced=false}={}){
 const x=canvas.getContext('2d');let W=0,H=0,dpr=1,raf=0;const P=[],S=[];
 const rnd=(a,b)=>a+Math.random()*(b-a);
 const COLS=[[255,206,120],[255,228,170],[255,178,90],[110,215,215],[255,244,215]];
 function resize(){dpr=Math.min(2,devicePixelRatio||1);W=canvas.clientWidth;H=canvas.clientHeight;canvas.width=Math.max(1,W*dpr);canvas.height=Math.max(1,H*dpr);x.setTransform(dpr,0,0,dpr,0,0)}
 function seed(){P.length=0;S.length=0;const n=Math.round(W*H/9000);for(let i=0;i<n;i++){const big=Math.random()<.25,c=COLS[Math.random()<.18?3:Math.floor(Math.random()*5)];
   P.push({x:rnd(0,W),y:rnd(0,H),r:big?rnd(18,46):rnd(3,13),c,a:big?rnd(.14,.3):rnd(.35,.8),vx:rnd(-6,6),vy:rnd(-10,-2),ph:rnd(0,6.28),sp:rnd(.3,1.1)})}
  for(let i=0;i<Math.round(n/5);i++)S.push({x:rnd(0,W),y:rnd(0,H),s:rnd(4,11),ph:rnd(0,6.28),sp:rnd(1,2.6)})}
 function disc(p,al){const g=x.createRadialGradient(p.x,p.y,0,p.x,p.y,p.r);const [r,gg,b]=p.c;
  g.addColorStop(0,`rgba(${r},${gg},${b},${al})`);g.addColorStop(.72,`rgba(${r},${gg},${b},${al*.82})`);g.addColorStop(.86,`rgba(${r},${gg},${b},${al*1.05})`);g.addColorStop(1,`rgba(${r},${gg},${b},0)`);
  x.fillStyle=g;x.beginPath();x.arc(p.x,p.y,p.r,0,6.283);x.fill()}
 function star(s,al){x.save();x.translate(s.x,s.y);x.globalAlpha=al;const g=x.createRadialGradient(0,0,0,0,0,s.s*.5);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(255,240,210,0)');x.fillStyle=g;x.beginPath();x.arc(0,0,s.s*.5,0,6.283);x.fill();
  x.strokeStyle='rgba(255,248,230,.9)';x.lineWidth=.9;x.beginPath();x.moveTo(-s.s,0);x.lineTo(s.s,0);x.moveTo(0,-s.s);x.lineTo(0,s.s);x.stroke();x.restore()}
 let last=performance.now();
 function frame(now){raf=requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000);last=now;x.clearRect(0,0,W,H);x.globalCompositeOperation='lighter';
  for(const p of P){if(!reduced){p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.y<-50){p.y=H+40;p.x=rnd(0,W)}if(p.x<-50)p.x=W+40;if(p.x>W+50)p.x=-40}disc(p,p.a*(.75+.25*Math.sin(now/1000*p.sp+p.ph)))}
  for(const s of S){const tw=Math.max(0,Math.sin(now/1000*s.sp+s.ph));star(s,reduced?.4:tw*tw)}x.globalCompositeOperation='source-over'}
 // resize without re-seeding: keep every light where it is (scaled), so a collapsing URL bar or rotation never makes the background jump
 let pend=0;function onResize(){const oW=W,oH=H;resize();if(!oW||!oH||!P.length){seed();return}
  const sx=W/oW,sy=H/oH;for(const p of P){p.x*=sx;p.y*=sy}for(const s of S){s.x*=sx;s.y*=sy}
  const want=Math.round(W*H/9000);while(P.length<want){const big=Math.random()<.25,c=COLS[Math.random()<.18?3:Math.floor(Math.random()*5)];P.push({x:rnd(0,W),y:rnd(0,H),r:big?rnd(18,46):rnd(3,13),c,a:big?rnd(.14,.3):rnd(.35,.8),vx:rnd(-6,6),vy:rnd(-10,-2),ph:rnd(0,6.28),sp:rnd(.3,1.1)})}
  if(P.length>want*1.3)P.length=want}
 const ro=new ResizeObserver(()=>{cancelAnimationFrame(pend);pend=requestAnimationFrame(onResize)});ro.observe(canvas);resize();seed();raf=requestAnimationFrame(frame);
 return ()=>{cancelAnimationFrame(raf);ro.disconnect()}}
