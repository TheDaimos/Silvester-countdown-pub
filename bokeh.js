// Weather Station Premium · countdown bokeh (Labs, Claude): soft out-of-focus light discs and four-point sparkles on a
// transparent canvas – warm golds and teal accents, slow drift, gentle breathing. Background stays transparent.
export function bokeh(canvas,{reduced=false}={}){
 const x=canvas.getContext('2d');let W=0,H=0,dpr=1,raf=0;const P=[],S=[];
 const rnd=(a,b)=>a+Math.random()*(b-a);
 const COLS=[[255,206,120],[255,228,170],[255,178,90],[110,215,215],[255,244,215]];
 function resize(){dpr=Math.min(1.5,devicePixelRatio||1);W=canvas.clientWidth;H=canvas.clientHeight;canvas.width=Math.max(1,W*dpr);canvas.height=Math.max(1,H*dpr);x.setTransform(dpr,0,0,dpr,0,0)}
 function seed(){P.length=0;S.length=0;const n=Math.round(W*H/9000);for(let i=0;i<n;i++){const big=Math.random()<.25,c=COLS[Math.random()<.18?3:Math.floor(Math.random()*5)];
   P.push({x:rnd(0,W),y:rnd(0,H),r:big?rnd(18,46):rnd(3,13),c,a:big?rnd(.14,.3):rnd(.35,.8),vx:rnd(-6,6),vy:rnd(-10,-2),ph:rnd(0,6.28),sp:rnd(.3,1.1)})}
  for(let i=0;i<Math.round(n/5);i++)S.push({x:rnd(0,W),y:rnd(0,H),s:rnd(4,11),ph:rnd(0,6.28),sp:rnd(1,2.6)})}
 // sprites are drawn once per colour (no gradients created per frame) and then only blitted with alpha
 const SPR=new Map();function sprite(c){const k=c.join();if(SPR.has(k))return SPR.get(k);const R=64,o=document.createElement('canvas');o.width=o.height=R*2;const g=o.getContext('2d'),[r,gg,b]=c,gr=g.createRadialGradient(R,R,0,R,R,R);
  gr.addColorStop(0,`rgba(${r},${gg},${b},1)`);gr.addColorStop(.72,`rgba(${r},${gg},${b},.82)`);gr.addColorStop(.86,`rgba(${r},${gg},${b},1)`);gr.addColorStop(1,`rgba(${r},${gg},${b},0)`);g.fillStyle=gr;g.beginPath();g.arc(R,R,R,0,6.283);g.fill();SPR.set(k,o);return o}
 let STAR=null;function starSprite(){if(STAR)return STAR;const R=32,o=document.createElement('canvas');o.width=o.height=R*2;const g=o.getContext('2d'),gr=g.createRadialGradient(R,R,0,R,R,R*.5);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(1,'rgba(255,240,210,0)');
  g.fillStyle=gr;g.beginPath();g.arc(R,R,R*.5,0,6.283);g.fill();g.strokeStyle='rgba(255,248,230,.9)';g.lineWidth=1.8;g.beginPath();g.moveTo(0,R);g.lineTo(2*R,R);g.moveTo(R,0);g.lineTo(R,2*R);g.stroke();return STAR=o}
 function disc(p,al){x.globalAlpha=Math.min(1,al);x.drawImage(sprite(p.c),p.x-p.r,p.y-p.r,p.r*2,p.r*2)}
 function star(s,al){x.globalAlpha=al;x.drawImage(starSprite(),s.x-s.s,s.y-s.s,s.s*2,s.s*2)}
 let last=performance.now();
 function frame(now){raf=requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000);last=now;x.clearRect(0,0,W,H);x.globalCompositeOperation='lighter';
  for(const p of P){if(!reduced){p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.y<-50){p.y=H+40;p.x=rnd(0,W)}if(p.x<-50)p.x=W+40;if(p.x>W+50)p.x=-40}disc(p,p.a*(.75+.25*Math.sin(now/1000*p.sp+p.ph)))}
  for(const s of S){const tw=Math.max(0,Math.sin(now/1000*s.sp+s.ph));star(s,reduced?.4:tw*tw)}x.globalAlpha=1;x.globalCompositeOperation='source-over'}
 // resize without re-seeding: keep every light where it is (scaled), so a collapsing URL bar or rotation never makes the background jump
 let pend=0;function onResize(){const oW=W,oH=H;resize();if(!oW||!oH||!P.length){seed();return}
  const sx=W/oW,sy=H/oH;for(const p of P){p.x*=sx;p.y*=sy}for(const s of S){s.x*=sx;s.y*=sy}
  const want=Math.round(W*H/9000);while(P.length<want){const big=Math.random()<.25,c=COLS[Math.random()<.18?3:Math.floor(Math.random()*5)];P.push({x:rnd(0,W),y:rnd(0,H),r:big?rnd(18,46):rnd(3,13),c,a:big?rnd(.14,.3):rnd(.35,.8),vx:rnd(-6,6),vy:rnd(-10,-2),ph:rnd(0,6.28),sp:rnd(.3,1.1)})}
  if(P.length>want*1.3)P.length=want}
 const ro=new ResizeObserver(()=>{cancelAnimationFrame(pend);pend=requestAnimationFrame(onResize)});ro.observe(canvas);resize();seed();raf=requestAnimationFrame(frame);
 return ()=>{cancelAnimationFrame(raf);ro.disconnect()}}
