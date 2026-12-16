import test from 'node:test';
import assert from 'node:assert/strict';
import {ballColor,groupColors,softColors,textureSize,renderScale,exhibitDistance,studioFov,cameraFov} from '../js/visual.js';
test('as 75 bolas preservam as cinco cores de grupo em ambos os acabamentos',()=>{for(let n=1;n<=75;n++){const g=Math.floor((n-1)/15);assert.equal(ballColor(n),groupColors[g]);assert.equal(ballColor(n,'classic'),softColors[g]);assert.notEqual(ballColor(n),'#ffffff')}});
test('textura de destaque usa 1024 e as demais respeitam o modo de qualidade',()=>{assert.equal(textureSize('premium'),512);assert.equal(textureSize('light'),256);assert.equal(textureSize('premium',true),1024);assert.equal(textureSize('light',true),1024)});
test('resolução adaptativa limita DPR e orçamento de pixels quando possível',()=>{assert.equal(renderScale(3,350,400,'premium'),2);assert.equal(renderScale(3,350,400,'light'),1);const s=renderScale(3,1200,800,'premium');assert.ok(s>=1&&s<2);assert.ok(1200*800*s*s<=1600000.001)});
test('close do expositor conserva a bola no enquadramento vertical e horizontal',()=>{for(const a of [.45,.7,1,1.78,2.4]){const f=cameraFov(a,'exhibit_hold'),d=exhibitDistance(a,f),h=2*d*Math.tan(f*Math.PI/360);assert.ok(h>=.62-1e-9);assert.ok(h*a>=.62-1e-9);assert.equal(cameraFov(a,'rack_showcase'),30);assert.equal(cameraFov(a,'return_home'),studioFov(a))}});
