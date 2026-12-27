import {Globe} from '../js/physics.js';
import assert from 'node:assert/strict';
for(const total of [75,90])for(let id=1;id<=6;id++){
 const g=new Globe({},412,{},total);g.setId=id;g.setMotor(true);
 for(let i=0;i<3;i++){
  while(!g.mixReady())g.step(1/120);
  assert(g.request());
  for(let n=0;n<3100&&!g.pending;n++)g.step(1/120);
  assert(g.pending,'timeout '+[id,total,i]);g.finish();
 }
 assert.equal(new Set(g.drawn).size,3);console.log(total,id,'OK');
}
