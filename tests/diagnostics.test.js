import test from 'node:test';
import assert from 'node:assert/strict';
import {Globe,testPulse} from '../js/physics.js';
import {Presentation} from '../js/cinema.js';
import {canFeed,canAdvance,frontStages,normalizeLimit,newAudit,logAudit,endAudit,appendArchive} from '../js/diagnostics.js';
const h=1/120;
function run(total){
 const g=new Globe({},42,{},total),tracks=[],captures=[];let peak=0,openDuringTransit=false,timeout=false;
 assert.ok(g.startContinuous());
 for(let i=0;i<120*3600&&g.drawn.length<total;i++){
  g.feedContinuous(canFeed(tracks));g.step(h);
  for(const e of g.events.splice(0)){if(e.type==='timeout')timeout=true;if(e.type==='testCapture'){captures.push(e.number);tracks.push({n:e.number,controller:new Presentation({entry:.4,lift:2,front_ramp:5,rear_ramp:5,slot_delivery:1.7},{},g.settings,true)})}}
  peak=Math.max(peak,tracks.length);if(g.open&&tracks.length)openDuringTransit=true;
  for(const tr of [...tracks]){if(!canAdvance(tr,tracks))continue;if(tr.controller.step(h,-.15,.1))assert.equal(g.finishTest(tr.n),tr.n);if(tr.controller.done)tracks.splice(tracks.indexOf(tr),1)}
  assert.equal(g.balls.filter(b=>b.state==='globe').length+g.inFlight.length+g.drawn.length,total);
  assert.ok(tracks.length<=2);assert.ok(tracks.filter(t=>!frontStages.includes(t.controller.name)).length<=1);
  if(timeout)break;
 }
 assert.equal(timeout,false);assert.equal(g.drawn.length,total);assert.equal(new Set(g.drawn).size,total);assert.deepEqual(g.drawn,captures);assert.equal(peak,2);assert.ok(openDuringTransit);assert.equal(g.open,false);assert.equal(g.continuous,false);
}
test('fluxo contínuo 75: pulsos em trânsito, duas bolas, sem repetição',()=>run(75));
test('fluxo contínuo 90: todas as bolas confirmadas em ordem de captura',()=>run(90));
test('parar sucção preserva trânsito e impede capturas novas',()=>{const g=new Globe({},42);assert.ok(g.startContinuous());for(let i=0;i<3600&&!g.inFlight.length;i++){g.feedContinuous(true);g.step(h)}assert.equal(g.inFlight.length,1);const n=g.inFlight[0].n;g.stopContinuous();for(let i=0;i<240;i++)g.step(h);assert.equal(g.inFlight.length,1);assert.equal(g.finishTest(n),n);assert.equal(g.finishTest(n),null);assert.equal(g.open,false);assert.equal(g.request(),false)});
test('modo rápido elimina todos os closes e confirma exatamente uma vez',()=>{const p=new Presentation({entry:1,lift:2,front_ramp:3,rear_ramp:4,slot_delivery:1},{hold:15,rackHold:15},{},true);const seen=new Set();let n=0;for(let i=0;i<12000&&!p.done;i++){seen.add(p.name);if(p.step(h,-.2,.1))n++}assert.deepEqual([...seen],['entry','lift','front_ramp','rear_ramp','slot_delivery','slot_settle']);assert.equal(n,1);assert.ok(p.done)});
test('limite e auditoria distinguem teste e partida e guardam últimas 20',()=>{assert.equal(normalizeLimit(0,90),90);assert.equal(normalizeLimit(100,75),75);assert.equal(normalizeLimit(30,90),30);const a=newAudit({total:75},'test','start');logAudit(a,'capture',1.25,{number:3});logAudit(a,'draw',2.1,{number:3});endAudit(a,'operator','end');logAudit(a,'draw',3,{number:4});assert.deepEqual(a.drawn,[3]);assert.equal(a.mode,'test');assert.equal(a.reason,'operator');let records=[];for(let i=0;i<25;i++)records=appendArchive(records,{...a,i});assert.equal(records.length,20);assert.equal(records[0].i,5)});

test('sem espaço na rampa, fecha a válvula e deixa sucção decair com motor ligado',()=>{
 const g=new Globe({},42);g.startContinuous();for(let i=0;i<185;i++){g.feedContinuous(true);g.step(h)}assert.ok(g.open);for(let i=0;i<180;i++){g.feedContinuous(false);g.step(h);assert.equal(g.open,false)}assert.ok(g.suctionLevel<.001);assert.equal(g.motor,true);assert.ok(g.air>.9);assert.ok(g.motion>0);
});
test('pulso sem captura dura no máximo 2 s e alterna com mistura de pelo menos 1,2 s',()=>{
 const g=new Globe({suction:0},42);g.startContinuous();let prev=false,openAt=null,closedAt=null,opens=0,closes=0;
 for(let i=0;i<120*15;i++){g.feedContinuous(true);if(g.open&&!prev){if(closedAt!==null)assert.ok(g.elapsed-closedAt>=testPulse.rest-1e-7);openAt=g.elapsed;opens++}if(!g.open&&prev){assert.ok(g.elapsed-openAt<=testPulse.open+h+1e-7);closedAt=g.elapsed;closes++}prev=g.open;g.step(h)}assert.ok(opens>=3&&closes>=3);assert.equal(g.inFlight.length,0);assert.equal(g.motor,true);
});
test('captura fecha sucção imediatamente e respeita tempo de mistura antes de liberar outra',()=>{
 const g=new Globe({},42);g.startContinuous();for(let i=0;i<3600&&!g.inFlight.length;i++){g.feedContinuous(true);g.step(h)}assert.equal(g.inFlight.length,1);assert.equal(g.open,false);assert.equal(g.testAccept,false);assert.equal(g.motor,true);for(let i=0;i<Math.floor(testPulse.rest/h)-1;i++){g.feedContinuous(true);assert.equal(g.open,false);g.step(h)}assert.equal(g.inFlight.length,1);
});
