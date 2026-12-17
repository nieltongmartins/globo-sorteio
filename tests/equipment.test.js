import test from 'node:test';
import assert from 'node:assert/strict';
import {exitStart,exhibitCenter,exitStyles,platformStyles,normalizeEquipment,exitPoints,rearRail,clearanceToRail,rackModeName,roundedExitSegments,serpentineOutletGap,serpentineReceiver,rackTitleLayout} from '../js/equipment.js';
import {rackIndex} from '../js/transport.js';
import {Presentation} from '../js/cinema.js';
import {rackSlot} from '../js/premium.js';
const length=pts=>pts.slice(1).reduce((sum,p,i)=>sum+Math.hypot(...p.map((v,j)=>v-pts[i][j])),0);
test('seis saídas distintas ligam o mesmo tubo e expositor com descida contínua nos pontos de controle',()=>{const signatures=new Set();for(const key of Object.keys(exitStyles)){const pts=exitPoints(key);assert.deepEqual(pts[0],exitStart);assert.deepEqual(pts.at(-1),exhibitCenter);assert.ok(pts.every(p=>p.length===3&&p.every(Number.isFinite)));for(let i=1;i<pts.length;i++)assert.ok(pts[i][1]<pts[i-1][1]);assert.ok(length(pts)>4);signatures.add(JSON.stringify(pts))}assert.equal(signatures.size,6)});
test('barra realocada tem folga da esfera no expositor e no canal de distribuição',()=>{const radius=.17;assert.ok(clearanceToRail(exhibitCenter)>radius+.1);for(let i=0;i<75;i++){const [x,y]=rackSlot(i+1);for(const p of [[x,2.94,-.78],[x,2.65,-.78],[x,y,-.78],[x,y,.42]])assert.ok(clearanceToRail(p)>radius+.1)}assert.ok(Math.abs(rearRail.z-(-.78))-rearRail.shuttleDepth/2>radius)});
test('24 combinações de equipamento preservam configuração e completam a sequência',()=>{for(const exitStyle of Object.keys(exitStyles))for(const platformStyle of Object.keys(platformStyles)){const cfg={exitStyle,platformStyle};assert.deepEqual(normalizeEquipment(JSON.parse(JSON.stringify(cfg))),cfg);const p=new Presentation({entry:.4,lift:2,front_ramp:length(exitPoints(exitStyle)),rear_ramp:5,slot_delivery:1.71});let confirmed=0;for(let i=0;i<14400&&!p.done;i++)if(p.step(1/120,-.22,.2))confirmed++;assert.ok(p.done);assert.equal(confirmed,1)}});
test('configuração anterior ou inválida preserva percurso e plataforma premium',()=>{for(const raw of [undefined,null,{}, {exitStyle:'constructor',platformStyle:'invalid'}])assert.deepEqual(normalizeEquipment(raw),{exitStyle:'premium',platformStyle:'premium'})});
test('rack sequencial ocupa as casas 1 a 75 pela ordem de confirmação, independentemente do número',()=>{const permutation=Array.from({length:75},(_,i)=>(i*37+26)%75+1);const drawn=[];for(let i=0;i<75;i++){const n=permutation[i];assert.equal(rackIndex(n,drawn,'order'),i+1);assert.equal(rackIndex(n,drawn,'number'),n);drawn.push(n)}assert.equal(new Set(drawn).size,75);for(let i=0;i<75;i++)assert.equal(rackIndex(drawn[i],drawn,'order'),i+1);assert.equal(rackModeName('order'),'ORDEM DE SORTEIO');assert.equal(rackModeName('number'),'ORGANIZAÇÃO NUMÉRICA')});

const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const sample=(s,t)=>s.points[0].map((v,i)=>s.type==='line'?v*(1-t)+s.points[1][i]*t:v*(1-t)**2+2*s.points[1][i]*t*(1-t)+s.points[2][i]*t*t);
test('serpentina tem quatro passagens alinhadas, caminho longo e descida vertical no centro',()=>{
 const pts=exitPoints('serpentine'),segments=roundedExitSegments(),last=segments.at(-1);
 assert.deepEqual(pts[0],exitStart);assert.deepEqual(last.points.at(-1),exhibitCenter);
 assert.ok(length(pts)>2*length(exitPoints('direct')));
 const lanes=segments.filter(s=>s.type==='line'&&Math.abs(s.points[1][2]-s.points[0][2])>.7&&Math.abs(s.points[0][0]-s.points[1][0])<1e-8);
 assert.equal(lanes.length,4);
 for(let i=1;i<lanes.length;i++)assert.ok(lanes[i].points[0][0]-lanes[i-1].points[0][0]>.9);
 assert.equal(last.type,'line');assert.equal(last.points[0][0],exhibitCenter[0]);assert.equal(last.points[0][2],exhibitCenter[2]);assert.ok(last.points[0][1]-exhibitCenter[1]>1.2);assert.ok(serpentineOutletGap>.17+.1);
});
test('cotovelos sem quinas, caminho contínuo e folga do globo e rack',()=>{
 const segments=roundedExitSegments();
 for(let i=0;i<segments.length;i++){
  const s=segments[i];if(i){const a=segments[i-1],u=a.points.at(-1),v=s.points[0];assert.deepEqual(u,v);
  const av=u.map((x,j)=>x-a.points.at(-2)[j]),bv=s.points[1].map((x,j)=>x-v[j]);const dot=av.reduce((sum,x,j)=>sum+x*bv[j],0)/(Math.hypot(...av)*Math.hypot(...bv));assert.ok(dot>0.999999)}
  for(let k=0;k<=20;k++){const p=sample(s,k/20);// The first 12 cm meet the existing lift collar, which intentionally overlaps the shell envelope.
   if(dist(p,exitStart)>.12)assert.ok(Math.hypot(p[0]+2.7,p[1]-3.05,p[2])>2.35+.255);assert.ok(p[1]>=exhibitCenter[1]-1e-9);assert.ok(Math.abs(p[2])<2.2)}
 }
});
test('transporte serpentina termina, desacelera antes da conferência e confirma uma vez',()=>{
 const segments=roundedExitSegments();let L=0;for(const s of segments)for(let i=0;i<30;i++)L+=dist(sample(s,i/30),sample(s,(i+1)/30));
 assert.ok(L>13);
 for(const fast of [false,true]){
  const p=new Presentation({entry:.4,lift:2,front_ramp:L,rear_ramp:5,slot_delivery:1.71},{},{frontPowered:true},fast);let confirmed=0,frontTime=0,exhibitTime=0;
  for(let i=0;i<14400&&!p.done;i++){
   const name=p.name,drop=name==='front_ramp'&&p.progress>1-1.2/L;
   if(name==='front_ramp')frontTime+=1/120;if(name==='exhibit_hold')exhibitTime+=1/120;
   if(p.step(1/120,drop?-1:-.05,.1))confirmed++;
  }assert.ok(p.done);assert.equal(confirmed,1);assert.ok(frontTime>5&&frontTime<25);assert.ok(fast?exhibitTime===0:exhibitTime>=4.99);
 }
});

test('conferidor ancorado na barra, com apoio contínuo e saída livre para a esfera',()=>{
 for(const r of [.145,.17])for(const t of [.215,.255]){
  const q=serpentineReceiver(r,t);
  assert.ok(q.armY+.0375>=q.beamTop-.025-.0325);
  assert.ok(q.postBottom<=q.armY+.0375&&q.postTop>=q.bottom);
  assert.ok(q.armY+.0375<exhibitCenter[1]-r);
  assert.ok(q.lip>exhibitCenter[1]+r&&q.outlet>q.lip);
  assert.equal(q.frontZ,exhibitCenter[2]);assert.ok(t>r);
 }
});
test('título integral fica na face frontal da barra, fora do suporte do conferidor',()=>{
 const q=rackTitleLayout;
 assert.ok(q.z>.54+.27/2);
 assert.ok(q.y-q.height/2>=2.56-.12/2&&q.y+q.height/2<=2.56+.12/2);
 assert.ok(q.x-q.width/2>exhibitCenter[0]+.42/2);
 assert.ok(q.x+q.width/2<2.97+5.66/2);
});
