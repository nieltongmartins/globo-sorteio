import test from 'node:test';
import assert from 'node:assert/strict';
import {portPipe,rackBackZ} from '../js/pipe-layout.js';
import {rackSlot} from '../js/premium.js';
import {Globe} from '../js/physics.js';
import {outletLayout} from '../js/outlets.js';
import {newRotaryFins,stepRotaryFins,collideRotaryFin,finThickness} from '../js/rotary-fins.js';
const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
test('joelhos circulares tangentes sem estreitamento e trajeto separado apenas por fase',()=>{
 for(const total of [75,90])for(const R of [2.15,2.25,2.35])for(let id=2;id<=6;id++){
  const g={setId:id,R,r:total===90?.145:.17,cy:3.05,floor:1.17},p=portPipe(g),l=outletLayout(g);
  assert.ok(p.segments.some(s=>s.type==='elbow'));
  assert.ok(dist(p.sample(0).point,l.capture.map((v,i)=>v+(i===0?-2.7:0)))<1e-8);
  assert.ok(dist(p.sample(0).tangent,l.normal)<1e-8);
  assert.ok(dist(p.sample(p.length).point,p.end)<1e-8);
  assert.ok(dist(p.sample(p.length).tangent,[0,-1,0])<1e-8);
  for(const s of p.segments){
   if(s.type==='elbow')assert.ok(s.radius>.255,[id,R,total,s.radius].join('/'));
   if(s.start>.00001)assert.ok(dist(p.sample(s.start-.00001).tangent,p.sample(s.start+.00001).tangent)<.0001);
  }
  assert.ok(dist(p.sample(p.split-.00001).tangent,p.sample(p.split+.00001).tangent)<.0001);
 }
});
test('tubos passam acima ou fora do rack, e pés dos suportes ficam atrás das bolas',()=>{
 for(const total of [75,90])for(const R of [2.15,2.25,2.35])for(let id=2;id<=6;id++){
  const r=total===90?.145:.17,p=portPipe({setId:id,R,r,cy:3.05,floor:1.17});
  const points=[];for(let d=0;d<p.length;d+=.05)points.push(p.sample(d).point);
  for(let i=0;i<points.length;i++){
   const q=points[i];assert.ok(q[1]>.268+.255);
   for(let n=1;n<=total;n++)assert.ok(dist(q,rackSlot(n,total))>r+.255);
   // Non-adjacent sections must not intersect. Arc neighbors are excluded.
   for(let j=i+24;j<points.length;j++)assert.ok(dist(q,points[j])>2*.255,[id,R,total,i,j].join('/'));
  }
 }
 assert.ok(rackBackZ<-1.32);
});
test('aletas variam altura e ângulo em movimentos suaves e independentes; param com motor desligado',()=>{
 const fins=newRotaryFins();let s=42;const rnd=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296};
 const positive=new Set(),negative=new Set();
 for(let j=0;j<1200;j++){stepRotaryFins(fins,1/120,true,rnd);fins.forEach((f,i)=>{assert.ok(Math.abs(f.offset)<=.18+1e-8);assert.ok(f.depth>=.26&&f.depth<=.47+1e-8);assert.ok(Math.abs(f.omega)<.55);if(f.omega>0)positive.add(i);if(f.omega<0)negative.add(i)})}
 assert.equal(positive.size,8);assert.equal(negative.size,8);assert.ok(new Set(fins.map(f=>f.offset)).size>1);
 const pose=fins.map(f=>[f.offset,f.depth]);stepRotaryFins(fins,.1,false,rnd);assert.deepEqual(fins.map(f=>[f.offset,f.depth]),pose);assert.ok(fins.every(f=>f.omega===0&&f.depthSpeed===0));
});
test('colisões têm espessura, impulso relativo ao movimento e passagem livre na caçapa',()=>{
 const g=new Globe({},17);g.rotary=true;g.rotor=0;g.omega=1;
 const f=g.rotaryFins[1],a=f.angle,cs=Math.cos(a),sn=Math.sin(a);
 const b={x:2*cs-.05*sn,y:g.cy+2*sn+.05*cs,z:0,vx:0,vy:0,vz:0};
 collideRotaryFin(g,b,f,1);
 assert.ok((b.y-g.cy)*cs-b.x*sn>=g.r+finThickness*.5-1e-8);
 assert.ok(b.vy*cs-b.vx*sn>0);
 const scoop={x:2,y:g.cy+.05,z:0,vx:0,vy:0,vz:0},copy={...scoop};collideRotaryFin(g,scoop,g.rotaryFins[0],0);assert.deepEqual(scoop,copy);
});
test('gaiola móvel captura bolas únicas com e sem ar em ambas as capacidades',()=>{
 for(const total of [75,90])for(const air of [false,true]){
  const g=new Globe({movingFins:true},4321,{},total);g.rotary=true;g.assistAir=air;g.setMotor(true);
  for(let i=0;i<3;i++){
   for(let n=0;n<2400&&!g.mixReady();n++)g.step(1/120);
   assert.ok(g.request());for(let n=0;n<3400&&!g.pending&&g.open;n++)g.step(1/120);
   assert.ok(g.pending,[total,air,i].join('/'));assert.equal(g.omega,0);g.finish();
  }
  assert.equal(new Set(g.drawn).size,3);
 }
});
