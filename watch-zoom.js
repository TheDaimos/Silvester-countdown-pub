/* © Christian Köhler. Shared interaction for the original and personal watch. */
export function bindWatchZoom({stage,watch,onActivate,onZoom,view=window}){
 let scale=1,tx=0,ty=0,gesture=null,blocked=false,clickTimer,settleTimer,crisp=null;
 const points=new Map(),listeners=[];
 const listen=(target,type,fn,opts)=>{target.addEventListener(type,fn,opts);listeners.push(()=>target.removeEventListener(type,fn,opts));};
 /* Promote the stage to its own layer only while it moves. With a permanent will-change:transform the browser keeps
    the picture rasterised at the starting size and a 3–5× zoom shows an enlarged, blurred bitmap. Once the view rests,
    it is painted again at the new scale from the high-resolution layers. */
 function moving(){stage.classList.toggle('moving',true);clearTimeout(settleTimer);settleTimer=setTimeout(()=>{if(!points.size){stage.classList.toggle('moving',false);sharpen();}},220);}
 /* 2026-12-30 (2): Whether a browser re-rasterises a scaled layer is its own decision; Safari on iPhone/iPad keeps
    fixed, composited layers at their old raster. So at rest the zoom is not a scaled picture: the watch is laid out
    again at its zoomed size (--z multiplies width and text, left/top in px), and only a translation remains on the
    stage. Every engine then draws the images and text from their sources at full size. During a gesture the cheap
    transform is used again. */
 const canLayout=()=>!!(watch&&watch.style&&typeof watch.getBoundingClientRect==='function'&&typeof watch.style.setProperty==='function');
 function sharpen(){
  if(scale<=1||!canLayout())return;
  if(!crisp){const r=watch.getBoundingClientRect();crisp={left:(r.left-tx)/scale,top:(r.top-ty)/scale};}
  watch.style.setProperty('--z',String(scale));
  watch.style.left=crisp.left*scale+'px';watch.style.top=crisp.top*scale+'px';watch.style.transform='none';
  stage.style.transform=`translate(${tx}px,${ty}px)`;stage.classList.toggle('crisp',true);
 }
 function unsharpen(){
  if(!crisp)return;crisp=null;
  watch.style.removeProperty('--z');watch.style.left='';watch.style.top='';watch.style.transform='';
  stage.classList.toggle('crisp',false);
 }
 function apply(){
  unsharpen();moving();
  if(scale<=1.001){scale=1;tx=0;ty=0;}
  tx=Math.min(0,Math.max(view.innerWidth*(1-scale),tx));
  ty=Math.min(0,Math.max(view.innerHeight*(1-scale),ty));
  stage.style.transform=scale===1?'':`translate(${tx}px,${ty}px) scale(${scale})`;
  stage.classList.toggle('zoomed',scale>1);
  if(scale>1.15)onZoom?.();
 }
 function zoomAt(x,y,factor){
  const next=Math.max(1,Math.min(5,scale*factor));
  tx=x-(x-tx)*next/scale;ty=y-(y-ty)*next/scale;scale=next;apply();
 }
 function rebase(){
  const [a,b]=points.values();
  gesture=b?{distance:Math.max(1,Math.hypot(b.x-a.x,b.y-a.y)),scale,
   x:((a.x+b.x)/2-tx)/scale,y:((a.y+b.y)/2-ty)/scale}:
   a?{x:a.x,y:a.y,tx,ty}:null;
  stage.classList.toggle('drag',points.size===1&&scale>1);
 }
 listen(stage,'pointerdown',event=>{
  if(event.pointerType==='mouse'&&event.button!==0)return;
  if(!points.size)blocked=false;
  if(event.pointerType==='mouse'&&scale===1)return;
  points.set(event.pointerId,{x:event.clientX,y:event.clientY});
  if(points.size>1){blocked=true;clearTimeout(clickTimer);}
  stage.setPointerCapture(event.pointerId);rebase();
 });
 listen(stage,'pointermove',event=>{
  if(!points.has(event.pointerId))return;
  points.set(event.pointerId,{x:event.clientX,y:event.clientY});
  const [a,b]=points.values();
  if(b){
   scale=Math.max(1,Math.min(5,gesture.scale*Math.hypot(b.x-a.x,b.y-a.y)/gesture.distance));
   tx=(a.x+b.x)/2-gesture.x*scale;ty=(a.y+b.y)/2-gesture.y*scale;blocked=true;
  }else{
   const dx=a.x-gesture.x,dy=a.y-gesture.y;
   if(Math.abs(dx)+Math.abs(dy)>6)blocked=true;
   if(scale===1)return;
   tx=gesture.tx+dx;ty=gesture.ty+dy;
  }
  apply();
 });
 const release=event=>{
  if(!points.delete(event.pointerId))return;
  if(!points.size)moving();
  if(event.type==='pointercancel'||event.type==='lostpointercapture')blocked=true;
  rebase();
 };
 for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(stage,type,release);
 listen(stage,'dblclick',event=>{
  event.preventDefault();clearTimeout(clickTimer);zoomAt(event.clientX,event.clientY,scale>1.5?1/scale:2.6);
 });
 listen(stage,'click',event=>{
  if(blocked)return;
  const r=watch.getBoundingClientRect();
  if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)return;
  if(view.matchMedia('(pointer:fine)').matches){clearTimeout(clickTimer);clickTimer=setTimeout(onActivate,260);}
  else onActivate();
 });
 listen(view,'wheel',event=>{
  event.preventDefault();zoomAt(event.clientX,event.clientY,Math.exp(-event.deltaY*(event.deltaMode?.05:.0016)));
 },{passive:false});
 listen(view,'keydown',event=>{
  const x=view.innerWidth/2,y=view.innerHeight/2;
  if(event.key==='+'||event.key==='=')zoomAt(x,y,1.4);
  else if(event.key==='-')zoomAt(x,y,1/1.4);
  else if(event.key==='0'){scale=1;apply();}
  else return;
  event.preventDefault();
 });
 listen(view,'resize',()=>{apply();rebase();});
 return {state:()=>({scale,tx,ty,crisp:!!crisp}),
  destroy(){clearTimeout(clickTimer);clearTimeout(settleTimer);unsharpen();stage.classList.remove('moving');for(const remove of listeners)remove();points.clear();stage.classList.remove('drag');}};
}
