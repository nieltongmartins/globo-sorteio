import test from 'node:test';
import assert from 'node:assert/strict';
import {Globe} from '../js/physics.js';
import {rackIndex} from '../js/transport.js';
import {Presentation,sequence,normalizeCinema,rackDistance,canStart,randomAutoDelay} from '../js/cinema.js';
const h=1/120,lengths={entry:.3,lift:2,front_ramp:5,rear_ramp:5,slot_delivery:1.7};
test('sequência completa, dois closes de cinco segundos após transição, uma confirmação',()=>{const p=new Presentation(lengths);const seen=[],times={};let confirms=0;while(!p.done&&p.elapsed<90){const name=p.name;if(seen.at(-1)!==name)seen.push(name);times[name]=(times[name]||0)+h;assert.ok(p.progress>=0&&p.progress<=1);if(p.step(h,-.1,.15)){confirms++;assert.equal(name,'slot_settle')}}assert.ok(p.done);assert.deepEqual(seen,sequence);assert.equal(confirms,1);for(const name of ['exhibit_hold','rack_showcase'])assert.ok(Math.abs(times[name]-5)<h+.001);assert.ok(times.exhibit_approach>=1.25-.001);assert.ok(times.rack_approach>=2-.001)});
test('configurações antigas migram para 5 segundos, novas opções sobrevivem à serialização',()=>{const old=normalizeCinema({version:3,hold:2});assert.equal(old.hold,5);assert.equal(old.rackHold,5);assert.equal(old.enabled,true);const config=normalizeCinema({cinema:{enabled:false,hold:7,rackHold:3,transition:2,rear:false}});assert.deepEqual(normalizeCinema(JSON.parse(JSON.stringify({cinema:config}))),config)});
test('desligar câmera mantém exatamente os tempos e transporte',()=>{const a=new Presentation(lengths),b=new Presentation(lengths,{enabled:false});for(let i=0;i<12000&&!a.done;i++){assert.equal(a.step(h,-.2,.15),b.step(h,-.2,.15));assert.equal(a.name,b.name);assert.equal(a.progress,b.progress)}assert.ok(a.done&&b.done)});
test('enquadramento do rack contém todas as posições em telas retrato e paisagem',()=>{for(const aspect of [.48,.75,1,1.78,2.4]){const d=rackDistance(5.95,2.55,aspect,39);const half=d*Math.tan(39*Math.PI/360);assert.ok(half*2>=2.55);assert.ok(half*2*aspect>=5.95)}});
test('bloqueia durante confirmação, close, retorno e intervalo automático',()=>{const p=new Presentation(lengths);let confirms=0;while(!p.done&&p.elapsed<90){assert.equal(canStart({presentation:p,elapsed:100}),false);if(p.step(h,-.1,.1))confirms++}assert.equal(confirms,1);assert.equal(canStart({elapsed:12,nextDraw:15}),false);assert.equal(canStart({elapsed:15,nextDraw:15}),true);for(const flag of ['open','pending','returning'])assert.equal(canStart({[flag]:true,elapsed:20}),false)});
test('reset durante transporte e closes descarta sessão e confirmações pendentes',()=>{for(const stage of ['front_ramp','exhibit_hold','rack_showcase']){const g=new Globe({},42);g.setMotor(true);for(let i=0;i<240;i++)g.step(h);assert.ok(g.request());for(let i=0;i<2640&&g.open;i++)g.step(h);assert.ok(g.pending);const p=new Presentation(lengths);while(p.name!==stage&&!p.done){if(p.step(h,-.2,.1))g.finish()}assert.equal(p.name,stage);g.reset();assert.equal(g.drawn.length,0);assert.equal(g.pending,null);assert.equal(g.balls.filter(x=>x.state==='globe').length,75);assert.equal(g.events.length,0)}});
test('75 capturas com apresentação completa e rack em ambos os modos',()=>{const g=new Globe({},2026);g.setMotor(true);for(let i=0;i<75;i++){for(let k=0;k<240;k++)g.step(h);assert.ok(g.request());for(let k=0;k<2640&&g.open;k++)g.step(h);assert.ok(g.pending,'captura '+i);const n=g.pending.n;assert.equal(rackIndex(n,g.drawn,'order'),i+1);assert.equal(rackIndex(n,g.drawn,'number'),n);const p=new Presentation(lengths,{hold:5,rackHold:5});let confirmed=0;for(let k=0;k<10800&&!p.done;k++){if(p.step(h,-.15,.15)){assert.equal(g.finish(),n);confirmed++}assert.equal(canStart({presentation:p,elapsed:100}),false)}assert.ok(p.done);assert.equal(confirmed,1);assert.equal(g.drawn.length,i+1);assert.equal(new Set(g.drawn).size,i+1)}assert.equal(g.drawn.length,75)});


test('espera automática varia entre 0,5 s e o máximo configurado',()=>{
 for(const maximum of [1.5,4,60]){
  assert.equal(randomAutoDelay(maximum,()=>0),.5);
  assert.equal(randomAutoDelay(maximum,()=>1),maximum);
  assert.equal(randomAutoDelay(maximum,()=>.5),(.5+maximum)/2);
  for(let i=0;i<1000;i++){
   const delay=randomAutoDelay(maximum);
   assert.ok(delay>=.5&&delay<=maximum);
  }
  const draws=Array.from({length:10},()=>randomAutoDelay(maximum));
  assert.ok(new Set(draws).size>1);
 }
});
test('espera não abre captura enquanto existe apresentação ou antes do horário sorteado',()=>{
 const nextDraw=20+randomAutoDelay(4,()=>.5);
 assert.equal(nextDraw,22.25);
 assert.equal(canStart({elapsed:22.24,nextDraw}),false);
 assert.equal(canStart({elapsed:22.25,nextDraw,presentation:true}),false);
 assert.equal(canStart({elapsed:22.25,nextDraw,pending:true}),false);
 assert.equal(canStart({elapsed:22.25,nextDraw}),true);
});
