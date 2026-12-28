import test from 'node:test';
import assert from 'node:assert/strict';
import {Globe} from '../js/physics.js';
import {outletLayout,outletRadius,gateOccupied,transportGateOpening} from '../js/outlets.js';
test('aberturas e bocais correspondem à região física em 75 e 90 bolas',()=>{
 for(const total of [75,90])for(const R of [2.15,2.25,2.35])for(let id=2;id<=6;id++){
  const g=new Globe({},1234,{globeRadius:R},total);g.setId=id;
  const l=outletLayout(g);
  assert.deepEqual(g.outlet,l.capture);
  assert.ok(outletRadius>g.r);
  assert.ok(Math.hypot(l.capture[0],l.capture[1]-g.cy,l.capture[2])<=R-g.r+1e-8);
  if(l.lower){
   const floorR=Math.sqrt(R*R-(g.cy-g.floor)**2);
   assert.ok(Math.hypot(l.mouth[0],l.mouth[2])+outletRadius<floorR);
   assert.equal(l.mouth[1],g.floor);assert.deepEqual(l.normal,[0,-1,0]);
  }else{
   assert.ok(Math.abs(Math.hypot(l.mouth[0],l.mouth[1]-g.cy,l.mouth[2])**2+outletRadius**2-R**2)<1e-8);
   assert.ok(Math.abs(Math.hypot(...l.normal)-1)<1e-9);
  }
 }
});
test('a comporta aguarda a saída da bola antes de fechar',()=>{
 const tr={controller:{name:'entry',progress:0,confirmed:false},curves:{lift:{getLength:()=>4}}};
 const clearance=.7;
 assert.equal(gateOccupied(null,clearance),false);
 assert.equal(gateOccupied(tr,clearance),true);
 tr.controller.name='lift';tr.controller.progress=.15;
 assert.equal(gateOccupied(tr,clearance),true);
 tr.controller.progress=.2;
 assert.equal(gateOccupied(tr,clearance),false);
 assert.ok(transportGateOpening(tr,clearance)>0&&transportGateOpening(tr,clearance)<1);
 tr.controller.progress=.3;assert.equal(transportGateOpening(tr,clearance),0);
 tr.controller.name='front_ramp';
 assert.equal(gateOccupied(tr,clearance),false);
});
test('capturas alcançam cada bocal novo em ambos os tamanhos de globo',()=>{
 for(const total of [75,90])for(let id=2;id<=6;id++){
  const g=new Globe({},412,{},total);g.setId=id;g.setMotor(true);
  for(let i=0;i<3;i++){
   for(let n=0;n<2400&&!g.mixReady();n++)g.step(1/120);
   assert(g.request(),[total,id,i].join('/'));
   for(let n=0;n<3000&&g.open;n++)g.step(1/120);
   assert.ok(g.pending,'timeout '+[total,id,i]);
   const b=g.pending,p=g.outlet;
   assert.ok(Math.hypot(b.x-p[0],b.y-p[1],b.z-p[2])<.23+1e-9);
   g.finish();
  }
  assert.equal(new Set(g.drawn).size,3);
 }
});
