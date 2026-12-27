import {Globe} from '../js/physics.js';
import assert from 'node:assert/strict';
for(const total of [75,90])for(const air of [false,true]){
 const g=new Globe({},1234,{},total);g.rotary=true;g.assistAir=air;g.setMotor(true);
 for(let i=0;i<total;i++){
  for(let n=0;n<2400&&!g.mixReady();n++)g.step(1/120);
  assert(g.request());
  for(let n=0;n<3400&&!g.pending;n++)g.step(1/120);
  assert(g.pending,'timeout '+[total,air,i]);assert.equal(g.omega,0);g.finish();
 }
 assert.equal(new Set(g.drawn).size,total);console.log(total,air,'OK');
}
