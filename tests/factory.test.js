import test from 'node:test';
import assert from 'node:assert/strict';
import {original2,original2Dimensions,factoryConfig,initialConfig,isOriginal2} from '../js/factory.js';
import {Globe} from '../js/physics.js';
import {simulateSession} from '../js/statistics.js';
import {reference} from '../js/motor-comparison.js';
test('Original-2 é o padrão de fábrica e não modifica a referência histórica',()=>{const c=factoryConfig();assert.equal(c.total,75);assert.deepEqual(c.physics,{...reference.physics,finCount:4,finRadius:.19,finHalf:.23,finHeight:-.12,finInset:.13,finTilt:0,finShape:'rounded',jetCount:6,jetStrength:1,jetPeriod:1,jetAngle:.8,jetPattern:'alternate',multiFlow:.25,endAssist:.8,airModel:'original',deflectors:true});assert.deepEqual(c.dimensions,reference.dimensions);assert.equal(isOriginal2(c.physics),true);c.physics.power=50;c.dimensions.ballRadius=.145;assert.equal(original2.power,26);assert.equal(original2Dimensions.ballRadius,.17);assert.equal(isOriginal2(c.physics),false);assert.equal(reference.physics.deflectors,undefined)});
test('carregamento preserva personalizações e utiliza Original-2 em instalações novas',()=>{for(const empty of [null,undefined,{},[],false])assert.deepEqual(initialConfig(empty),factoryConfig());const saved={version:12,total:90,physics:{power:43,airModel:'plus',deflectors:false},theme:'gold'};assert.deepEqual(initialConfig(saved),saved)});
test('preset Original-2 completa partida com semente da validação piloto',()=>{const c=factoryConfig(),s=simulateSession(Globe,c.physics,c.dimensions,2664233823,'full',75);assert.equal(s.timeout,false);assert.equal(s.draws.length,75);assert.equal(new Set(s.draws).size,75)});
