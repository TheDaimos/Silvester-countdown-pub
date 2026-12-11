// Fireworks Simulation Engine · WebGL2 renderer (Weather Station Premium, Claude)
// Linear-light HDR float target (RGBA16F when available) → additive capsules (trail pieces + star heads) and lit
// procedural smoke → bloom chain → hue-preserving tonemap → transparent, premultiplied output. Falls back on context
// loss (the engine swaps to Canvas2D on a fresh canvas).
import {SEG,SMK} from './render-common.js';

const VS_SEG=`#version 300 es
layout(location=0) in vec2 corner; layout(location=1) in vec4 seg; layout(location=2) in vec3 col; layout(location=3) in vec2 aa; layout(location=4) in float rad;
uniform vec2 res; out vec2 vP; flat out vec4 vSeg; flat out vec3 vCol; flat out vec2 vA; flat out float vR;
void main(){ vec2 a=seg.xy,b=seg.zw; vec2 d=b-a; float L=length(d); vec2 t=L>1e-3?d/L:vec2(1,0); vec2 n=vec2(-t.y,t.x); float e=rad*3.2+1.5;
 vec2 p=mix(a,b,corner.x*.5+.5)+t*corner.x*e+n*corner.y*e; vP=p; vSeg=seg; vCol=col; vA=aa; vR=rad;
 gl_Position=vec4(p/res*2.-1.,0,1); gl_Position.y=-gl_Position.y; }`;
const FS_SEG=`#version 300 es
precision highp float; in vec2 vP; flat in vec4 vSeg; flat in vec3 vCol; flat in vec2 vA; flat in float vR; out vec4 o;
void main(){ vec2 a=vSeg.xy,b=vSeg.zw,ba=b-a; float h=clamp(dot(vP-a,ba)/max(dot(ba,ba),1e-4),0.,1.); float d=length(vP-a-ba*h);
 float r=max(vR,.5); float e=vR*3.2+1.5; float core=exp(-d*d/(r*r)*1.6); float corona=.16*exp(-d/(r*1.7))*smoothstep(e,e*.55,d); float I=mix(vA.x,vA.y,h);
 // narrow light core (whiter), saturated band, soft aura
 vec3 c=vCol*(core+corona)+vec3(core*core*.35*max(0.,I-.6));
 o=vec4(c*I,0.); }`;
const VS_SMK=`#version 300 es
layout(location=0) in vec2 corner; layout(location=1) in vec3 pr; layout(location=2) in vec3 col; layout(location=3) in vec2 ds;
uniform vec2 res; out vec2 vUV; flat out vec3 vCol; flat out vec2 vDS;
void main(){ vec2 p=pr.xy+corner*pr.z; vUV=corner; vCol=col; vDS=ds; gl_Position=vec4(p/res*2.-1.,0,1); gl_Position.y=-gl_Position.y; }`;
const FS_SMK=`#version 300 es
precision highp float; in vec2 vUV; flat in vec3 vCol; flat in vec2 vDS; uniform float time; out vec4 o;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int k=0;k<4;k++){s+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
void main(){ float r=length(vUV); if(r>1.)discard; vec2 q=vUV*1.6+vec2(vDS.y*.37,vDS.y*.11)+vec2(time*.03,-time*.02);
 float f=fbm(q+fbm(q*1.7+vDS.y)); float m=smoothstep(1.,.15,r)*smoothstep(.25,.75,f+.25*(1.-r)); float d=vDS.x*m;
 o=vec4(vCol*d*.13,d*.035); }`;
const VS_FS=`#version 300 es
layout(location=0) in vec2 corner; out vec2 uv; void main(){uv=corner*.5+.5;gl_Position=vec4(corner,0,1);}`;
const FS_DOWN=`#version 300 es
precision highp float; in vec2 uv; uniform sampler2D src; uniform vec2 texel; uniform float thresh; out vec4 o;
void main(){ vec3 c=vec3(0); vec2 t=texel;
 c+=texture(src,uv).rgb*.25; c+=(texture(src,uv+vec2(t.x,t.y)).rgb+texture(src,uv+vec2(-t.x,t.y)).rgb+texture(src,uv+vec2(t.x,-t.y)).rgb+texture(src,uv-t).rgb)*.125;
 c+=(texture(src,uv+vec2(2.*t.x,0)).rgb+texture(src,uv-vec2(2.*t.x,0)).rgb+texture(src,uv+vec2(0,2.*t.y)).rgb+texture(src,uv-vec2(0,2.*t.y)).rgb)*.0625;
 if(thresh>0.){float m=max(c.r,max(c.g,c.b)); c*=max(0.,m-thresh)/max(m,1e-4);} o=vec4(c,1); }`;
const FS_UP=`#version 300 es
precision highp float; in vec2 uv; uniform sampler2D src; uniform vec2 texel; out vec4 o;
void main(){ vec2 t=texel; vec3 c=texture(src,uv).rgb*.25+(texture(src,uv+vec2(t.x,0)).rgb+texture(src,uv-vec2(t.x,0)).rgb+texture(src,uv+vec2(0,t.y)).rgb+texture(src,uv-vec2(0,t.y)).rgb)*.125
 +(texture(src,uv+t).rgb+texture(src,uv-t).rgb+texture(src,uv+vec2(t.x,-t.y)).rgb+texture(src,uv+vec2(-t.x,t.y)).rgb)*.0625; o=vec4(c,1); }`;
const FS_TONE=`#version 300 es
precision highp float; in vec2 uv; uniform sampler2D hdr; uniform sampler2D bloom; uniform float exposure,bloomK; out vec4 o;
void main(){ vec4 h=texture(hdr,uv); vec3 c=(h.rgb+texture(bloom,uv).rgb*bloomK)*exposure;
 // hue-preserving tonemap on the max channel: overlaps do not bleach every colour to white
 float m=max(c.r,max(c.g,c.b)); vec3 t=m>0.?c/m*(m/(1.+m)):vec3(0);
 // only genuinely hot cores roll off towards white (the light core), the coloured band stays saturated
 float hot=smoothstep(4.,14.,m); t=mix(t,vec3(max(t.r,max(t.g,t.b))),hot*.4);
 vec3 s=pow(clamp(t,0.,1.),vec3(1./2.2)); float a=clamp(max(s.r,max(s.g,s.b))+h.a,0.,1.);
 o=vec4(s,a); }`; // premultiplied: rgb is emitted light (already ≤ a), alpha covers light + smoke

function sh(gl,type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s;}
function prog(gl,vs,fs){const p=gl.createProgram();gl.attachShader(p,sh(gl,gl.VERTEX_SHADER,vs));gl.attachShader(p,sh(gl,gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));const u={};const n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name]=gl.getUniformLocation(p,a.name);}return {p,u};}

export class GLRenderer{
 static create(canvas){const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false,powerPreference:'high-performance'});return gl?new GLRenderer(canvas,gl):null;}
 constructor(canvas,gl){
  this.canvas=canvas;this.gl=gl;this.kind='webgl2';
  this.float=!!gl.getExtension('EXT_color_buffer_float')||!!gl.getExtension('EXT_color_buffer_half_float');gl.getExtension('OES_texture_float_linear');
  this.pSeg=prog(gl,VS_SEG,FS_SEG);this.pSmk=prog(gl,VS_SMK,FS_SMK);this.pDown=prog(gl,VS_FS,FS_DOWN);this.pUp=prog(gl,VS_FS,FS_UP);this.pTone=prog(gl,VS_FS,FS_TONE);
  const quad=new Float32Array([-1,-1,1,-1,-1,1,1,1]);this.quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.quad);gl.bufferData(gl.ARRAY_BUFFER,quad,gl.STATIC_DRAW);
  this.segBuf=gl.createBuffer();this.smkBuf=gl.createBuffer();
  this.vaoSeg=this.vao([[1,4,0],[2,3,4],[3,2,7],[4,1,9]],this.segBuf,SEG);
  this.vaoSmk=this.vao([[1,3,0],[2,3,3],[3,2,6]],this.smkBuf,SMK);
  this.vaoFS=gl.createVertexArray();gl.bindVertexArray(this.vaoFS);gl.bindBuffer(gl.ARRAY_BUFFER,this.quad);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.bindVertexArray(null);
  this.w=0;this.h=0;this.targets=[];}
 vao(attrs,buf,stride){const gl=this.gl,v=gl.createVertexArray();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,this.quad);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ARRAY_BUFFER,buf);for(const [loc,n,off] of attrs){gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,gl.FLOAT,false,stride*4,off*4);gl.vertexAttribDivisor(loc,1);}gl.bindVertexArray(null);return v;}
 target(w,h){const gl=this.gl,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
  gl.texImage2D(gl.TEXTURE_2D,0,this.float?gl.RGBA16F:gl.RGBA8,w,h,0,gl.RGBA,this.float?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null);
  for(const [p,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,p,v);
  const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return {t,f,w,h};}
 resize(w,h){if(w===this.w&&h===this.h)return;this.free();this.w=w;this.h=h;this.canvas.width=w;this.canvas.height=h;
  this.hdr=this.target(w,h);this.chain=[];let cw=w,ch=h;for(let i=0;i<5;i++){cw=Math.max(1,cw>>1);ch=Math.max(1,ch>>1);this.chain.push(this.target(cw,ch));}}
 free(){const gl=this.gl;for(const t of [this.hdr,...(this.chain||[])].filter(Boolean)){gl.deleteTexture(t.t);gl.deleteFramebuffer(t.f);}this.hdr=null;this.chain=[];}
 destroy(){this.free();const gl=this.gl;for(const p of [this.pSeg,this.pSmk,this.pDown,this.pUp,this.pTone])gl.deleteProgram(p.p);gl.deleteBuffer(this.quad);gl.deleteBuffer(this.segBuf);gl.deleteBuffer(this.smkBuf);const lose=gl.getExtension('WEBGL_lose_context');if(lose)lose.loseContext();}
 pass(p,dst,setup){const gl=this.gl;gl.bindFramebuffer(gl.FRAMEBUFFER,dst?dst.f:null);gl.viewport(0,0,dst?dst.w:this.w,dst?dst.h:this.h);gl.useProgram(p.p);setup(p.u);gl.bindVertexArray(this.vaoFS);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);}
 draw(list,opts,time){
  const gl=this.gl;if(gl.isContextLost())return;const W=this.w,H=this.h;
  gl.bindFramebuffer(gl.FRAMEBUFFER,this.hdr.f);gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
  if(list.nm){gl.useProgram(this.pSmk.p);gl.uniform2f(this.pSmk.u.res,W,H);gl.uniform1f(this.pSmk.u.time,time);gl.bindBuffer(gl.ARRAY_BUFFER,this.smkBuf);gl.bufferData(gl.ARRAY_BUFFER,list.smoke.subarray(0,list.nm*SMK),gl.STREAM_DRAW);gl.bindVertexArray(this.vaoSmk);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,list.nm);}
  if(list.ns){gl.useProgram(this.pSeg.p);gl.uniform2f(this.pSeg.u.res,W,H);gl.bindBuffer(gl.ARRAY_BUFFER,this.segBuf);gl.bufferData(gl.ARRAY_BUFFER,list.segs.subarray(0,list.ns*SEG),gl.STREAM_DRAW);gl.bindVertexArray(this.vaoSeg);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,list.ns);}
  gl.disable(gl.BLEND);
  // bloom: prefilter + 5 downsamples, then additive upsampling
  const nb=opts.bloomLevels??5;let src=this.hdr;
  for(let i=0;i<nb;i++){const dst=this.chain[i];this.pass(this.pDown,dst,u=>{gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,src.t);gl.uniform1i(u.src,0);gl.uniform2f(u.texel,1/src.w,1/src.h);gl.uniform1f(u.thresh,i===0?1.:0);});src=dst;}
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
  for(let i=nb-1;i>0;i--){const s=this.chain[i],d=this.chain[i-1];this.pass(this.pUp,d,u=>{gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,s.t);gl.uniform1i(u.src,0);gl.uniform2f(u.texel,1/s.w,1/s.h);});}
  gl.disable(gl.BLEND);
  this.pass(this.pTone,null,u=>{gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.hdr.t);gl.uniform1i(u.hdr,0);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,(nb?this.chain[0]:this.hdr).t);gl.uniform1i(u.bloom,1);gl.uniform1f(u.exposure,opts.exposure*(list.expK??1));gl.uniform1f(u.bloomK,nb?opts.bloom:0);});
 }
}
