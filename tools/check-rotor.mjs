import {Globe} from '../js/physics.js';
import assert from 'node:assert/strict';
for(const total of [75,90])for(const air of [false,true])for(const movingFins of [false,true]){
 const g=new Globe({movingFins},1234,{},total);g.rotary=true;g.assistAir=air;g.setMotor(true);
 for(let i=0;i<total;i++){
  for(let n=0;n<2400&&!g.mixReady();n++)g.step(1/120);
  assert(g.request());
  for(let n=0;n<3400&&!g.pending;n++)g.step(1/120);
  assert(g.pending,'timeout '+[total,air,movingFins,i]);assert.equal(g.omega,0);g.finish();
 }
 assert.equal(new Set(g.drawn).size,total);console.log(total,air,movingFins,'OK');
}

for(const total of [75,90]){
 const g=new Globe({},1234,{},total);g.rotary=true;g.setMotor(true);
 const up=new Set(),left=new Set(),right=new Set();
 for(let i=0;i<1200;i++){
  g.step(1/120);
  for(const b of g.balls){
   if(b.y>g.cy)up.add(b.n);
   if(b.x<-.5)left.add(b.n);
   if(b.x>.5)right.add(b.n);
  }
 }
 const cross=[...left].filter(n=>right.has(n)).length;
 console.log({total,up:up.size,cross});assert(cross>total*.5);assert(up.size>total*.5);
}

