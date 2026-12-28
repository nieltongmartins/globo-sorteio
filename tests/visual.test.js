import test from 'node:test';
import assert from 'node:assert/strict';
import {ballColor,groupColors,softColors,textureSize,renderScale,exhibitDistance,studioFov,cameraFov,paintBallFace,pigmentShader,exhibitBadgeNumber} from '../js/visual.js';
test('as 75 bolas preservam as cinco cores de grupo em ambos os acabamentos',()=>{for(let n=1;n<=75;n++){const g=Math.floor((n-1)/15);assert.equal(ballColor(n),groupColors[g]);assert.equal(ballColor(n,'classic'),softColors[g]);assert.notEqual(ballColor(n),'#ffffff')}});
test('textura de destaque usa 1024 e as demais respeitam o modo de qualidade',()=>{assert.equal(textureSize('premium'),512);assert.equal(textureSize('light'),256);assert.equal(textureSize('premium',true),1024);assert.equal(textureSize('light',true),1024)});
test('resolução adaptativa limita DPR e orçamento de pixels quando possível',()=>{assert.equal(renderScale(3,350,400,'premium'),2);assert.equal(renderScale(3,350,400,'light'),1);const s=renderScale(3,1200,800,'premium');assert.ok(s>=1&&s<2);assert.ok(1200*800*s*s<=1600000.001)});
test('close do expositor conserva a bola no enquadramento vertical e horizontal',()=>{for(const a of [.45,.7,1,1.78,2.4]){const f=cameraFov(a,'exhibit_hold'),d=exhibitDistance(a,f),h=2*d*Math.tan(f*Math.PI/360);assert.ok(h>=.62-1e-9);assert.ok(h*a>=.62-1e-9);assert.equal(cameraFov(a,'rack_showcase'),30);assert.equal(cameraFov(a,'return_home'),studioFov(a))}});

test('a textura pinta a cor real em todas as bolas antes do disco branco',()=>{
 for(const style of ['classic','color'])for(let n=1;n<=75;n++){
  const fills=[],labels=[],arcs=[];const ctx={save(){},restore(){},scale(){},fillRect(...v){fills.push([this.fillStyle,...v])},beginPath(){},arc(...v){arcs.push(v)},fill(){fills.push([this.fillStyle])},fillText(...v){labels.push([this.fillStyle,...v])}};
  paintBallFace(ctx,n,style,512);
  assert.deepEqual(fills[0],[ballColor(n,style),0,0,256,256]);
  assert.equal(fills[1][0],'#f1f2ed');assert.equal(arcs[0][2],92);
  assert.equal(labels[0][1],'BINGO'[Math.floor((n-1)/15)]);assert.equal(labels[1][1],String(n).padStart(2,'0'));assert.equal(labels[1][0],'#101820');
 }
});
test('shader limita iluminação sem alterar a proporção entre canais do pigmento',()=>{assert.ok(pigmentShader.includes('outgoingLight = diffuseColor.rgb * pigmentShade'));assert.ok(pigmentShader.includes('0.45, 0.94'));assert.ok(pigmentShader.includes('#include <opaque_fragment>'))});

test('indicador superior da TV mostra apenas a bola em exposição, nunca a última confirmada',()=>{
 const pending={n:42};
 assert.equal(exhibitBadgeNumber('exhibit_approach',pending),42);
 assert.equal(exhibitBadgeNumber('exhibit_hold',pending),42);
 for(const phase of [undefined,'entry','rear_ramp','slot_delivery','rack_showcase','return_home'])assert.equal(exhibitBadgeNumber(phase,pending),null);
 assert.equal(exhibitBadgeNumber('exhibit_hold',null),null);
});


test('bolas brancas preservam os números e as letras sem disco colorido, inclusive em 90',async()=>{
 const {normalizeBallStyle,whiteBall,ballInk}=await import('../js/visual.js');
 for(const total of [75,90])for(const style of ['white-color','white-black'])for(let n=1;n<=total;n++){
  const fills=[],labels=[],ctx={save(){},restore(){},scale(){},fillRect(){fills.push(this.fillStyle)},beginPath(){},arc(){},fill(){fills.push(this.fillStyle)},fillText(text){labels.push([this.fillStyle,text])}};
  paintBallFace(ctx,n,style,512,total);
  assert.deepEqual(fills,[whiteBall]);assert.equal(labels.length,total===75?2:1);
  assert.deepEqual(labels.at(-1),[ballInk(n,style,total),String(n).padStart(2,'0')]);assert.equal(ballColor(n,style,total),whiteBall);
  assert.equal(normalizeBallStyle(style),style);
 }
 assert.equal(new Set([1,16,31,46,61].map(n=>ballInk(n,'white-color'))).size,5);
 assert.equal(ballInk(1,'white-black'),'#101820');
});
