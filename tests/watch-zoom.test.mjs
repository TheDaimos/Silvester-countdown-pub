import test from 'node:test';
import assert from 'node:assert/strict';
import {bindWatchZoom} from '../watch-zoom.js';

function fixture(){
 const target=()=>{const events=new Map();return {style:{},classList:{toggle(){},remove(){}},
  addEventListener(k,v){events.set(k,v);},removeEventListener(k){events.delete(k);},setPointerCapture(){},
  emit(type,params={}){events.get(type)?.({type,button:0,preventDefault(){},...params});},events};};
 const stage=target(),view=Object.assign(target(),{innerWidth:390,innerHeight:740,matchMedia:()=>({matches:false})});
 let taps=0,hi=0;
 const controller=bindWatchZoom({stage,view,watch:{getBoundingClientRect:()=>({left:0,right:390,top:0,bottom:740})},onActivate:()=>taps++,onZoom:()=>hi++});
 const pointer=(type,id,x,y)=>stage.emit(type,{pointerType:'touch',pointerId:id,clientX:x,clientY:y});
 const transform=()=>{const t=stage.style.transform;return t?[...t.matchAll(/-?\d+(?:\.\d+)?/g)].map(m=>Number(m[0])):[0,0,1];};
 return {stage,view,controller,pointer,transform,taps:()=>taps,hi:()=>hi};
}

test('two-finger pinch anchors the midpoint, pans and never toggles the lid',()=>{
 const f=fixture();f.pointer('pointerdown',1,140,200);f.pointer('pointerdown',2,240,200);
 f.pointer('pointermove',1,90,200);f.pointer('pointermove',2,290,200);
 assert.deepEqual(f.transform(),[-190,-200,2]);assert.ok(f.hi()>0);
 f.pointer('pointerup',2,290,200);f.pointer('pointermove',1,110,220);
 assert.deepEqual(f.transform(),[-170,-180,2]);
 f.pointer('pointerup',1,110,220);f.stage.emit('click',{clientX:110,clientY:220});assert.equal(f.taps(),0);
 f.pointer('pointerdown',3,110,220);f.pointer('pointerup',3,110,220);
 f.stage.emit('click',{clientX:110,clientY:220});assert.equal(f.taps(),1);
 f.controller.destroy();
});

test('zoom remains bounded and keyboard reset restores the exact original view',()=>{
 const f=fixture();f.pointer('pointerdown',1,150,200);f.pointer('pointerdown',2,200,200);
 f.pointer('pointermove',2,1500,200);assert.equal(f.transform()[2],5);
 f.view.emit('keydown',{key:'0'});assert.deepEqual(f.transform(),[0,0,1]);
 f.view.emit('wheel',{clientX:195,clientY:370,deltaY:-400,deltaMode:0});assert.ok(f.transform()[2]>1);
 f.stage.emit('dblclick',{clientX:195,clientY:370});assert.deepEqual(f.transform(),[0,0,1]);
 f.controller.destroy();assert.equal(f.view.events.size,0);assert.equal(f.stage.events.size,0);
});

test('cancelled touch gestures cannot activate the lid; ordinary tap still works',()=>{
 const f=fixture();f.pointer('pointerdown',1,150,200);f.pointer('pointercancel',1,150,200);
 f.stage.emit('click',{clientX:150,clientY:200});assert.equal(f.taps(),0);
 f.pointer('pointerdown',2,150,200);f.pointer('pointerup',2,150,200);
 f.stage.emit('click',{clientX:150,clientY:200});assert.equal(f.taps(),1);f.controller.destroy();
});

test('the stage is only promoted while it moves, so a resting zoom is painted sharp again',async()=>{
 const classes=new Set(),events=new Map();
 const stage={style:{},classList:{toggle(k,on){on===undefined?(classes.has(k)?classes.delete(k):classes.add(k)):on?classes.add(k):classes.delete(k);},remove(k){classes.delete(k);}},
  addEventListener(k,v){events.set(k,v);},removeEventListener(k){events.delete(k);},setPointerCapture(){}};
 const view={innerWidth:390,innerHeight:740,matchMedia:()=>({matches:false}),addEventListener(k,v){events.set('view:'+k,v);},removeEventListener(){}};
 const c=bindWatchZoom({stage,view,watch:{getBoundingClientRect:()=>({left:0,right:390,top:0,bottom:740})},onActivate(){},onZoom(){}});
 events.get('view:wheel')({deltaY:-400,deltaMode:0,clientX:195,clientY:300,preventDefault(){}});
 assert.ok(classes.has('moving'),'promoted while zooming');assert.ok(classes.has('zoomed'));
 await new Promise(r=>setTimeout(r,300));
 assert.ok(!classes.has('moving'),'released after the view rests');assert.ok(classes.has('zoomed'));
 c.destroy();
});
