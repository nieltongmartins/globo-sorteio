import test from 'node:test';import assert from 'node:assert/strict';
import {toggleManualNumber,applyManualNumber,ManualStudio} from '../js/manual-draw.js';
import {Globe} from '../js/physics.js';
import {validateCheckpoint,restoreHistory} from '../js/operation.js';
import {readLot,compileLot,evaluateLot} from '../js/card-lots.js';
import {generateBatch,defaultStyle,normalizeStyle,cardPaletteIndex} from '../js/cards-model.js';
import {groupColors,ballColor} from '../js/visual.js';
import {cardRegistrationUrl,cardIdFromScan,findCard,normalizeBuyer} from '../js/buyer-store.js';
import {qrMatrix} from '../js/card-qr.js';import {createHash} from 'node:crypto';

test('modo manual marca, desmarca e preserva a ordem dos demais números; não duplica',()=>{
 let d=[];for(const n of [17,2,75])d=toggleManualNumber(d,n,75).drawn;
 assert.deepEqual(toggleManualNumber(d,2,75).drawn,[17,75]);
 assert.deepEqual(toggleManualNumber([17,75],2,75).drawn,[17,75,2]);
 assert.equal(toggleManualNumber(d,76,75),null);
 assert.equal(toggleManualNumber(d,2,75,75,{ended:true}),null);
 assert.equal(toggleManualNumber(d,1,75,3),null);
 assert.equal(toggleManualNumber(d,1,75,75,{paused:true}),null);
 assert.deepEqual(toggleManualNumber(d,17,75,3,{paused:true}).drawn,[2,75]);
});
test('alteração manual não aciona motor, transporte ou eventos de captura e funciona em 90 bolas',()=>{
 const sim=new Globe({},42,{},90),adapter=new ManualStudio(sim,{});
 applyManualNumber(sim,90,90,{});applyManualNumber(sim,24,90,{});assert.deepEqual(sim.drawn,[90,24]);assert.equal(sim.balls.find(b=>b.n===90).state,'stored');
 applyManualNumber(sim,90,90,{});assert.equal(sim.balls.find(b=>b.n===90).state,'globe');assert.equal(sim.motor,false);assert.equal(sim.pending,null);assert.deepEqual(sim.events,[]);assert.equal(adapter.transport,null);
});
test('correção manual remove elegibilidade do bingo e remarcação a restaura',()=>{
 const lot=readLot(generateBatch({quantity:1,centerFree:true,id:'MANUAL'})),card=lot.batch.cards[0],wanted=card.cells.filter(n=>n!==null),sim=new Globe({},42,{},75),compiled=compileLot(lot,{prize:'full'});
 for(const n of wanted)applyManualNumber(sim,n,75,{});
 assert.equal(evaluateLot(compiled,sim.drawn).winners,1);
 applyManualNumber(sim,wanted[0],75,{});assert.equal(evaluateLot(compiled,sim.drawn).winners,0);assert.equal(evaluateLot(compiled,sim.drawn).near1,1);
 applyManualNumber(sim,wanted[0],75,{});assert.equal(evaluateLot(compiled,sim.drawn).winners,1);
});
test('checkpoint manual conserva eventos de correção sem perder o vínculo do lote',()=>{
 const raw={schema:1,total:75,drawn:[2],config:{total:75,operationMode:'manual'},manualAudit:{schema:1,mode:'manual',startedAt:'2026-01-01T00:00:00Z',endedAt:null,drawn:[2],events:[{type:'draw',number:2},{type:'draw',number:3},{type:'manual-remove',number:3}]}};
 const saved=validateCheckpoint(raw);assert.equal(saved.manualAudit.events.length,3);
 const sim=new Globe({},42,{},75);restoreHistory(sim,saved.drawn);assert.deepEqual(sim.drawn,[2]);
 assert.equal(validateCheckpoint({...raw,manualAudit:{...raw.manualAudit,drawn:[3]}}).manualAudit,null);
});
test('cartelas coloridas usam os pigmentos do globo por número inclusive em 90 bolas',()=>{
 for(const mode of [75,90])for(const model of ['classic','balls','sphere','hex','pill']){
  const s=normalizeStyle(defaultStyle(mode,model),mode);assert.equal(s.paletteMode,'globe');
  for(let n=1;n<=mode;n++){const position=mode===75?Math.floor((n-1)/15):Math.min(8,Math.floor(n/10));assert.equal(s.palette[cardPaletteIndex(mode,n,position,s.paletteMode)],ballColor(n,'color',mode))}
 }
 assert.deepEqual(defaultStyle(75).palette,groupColors);assert.equal(defaultStyle(75,'economy').palette[0],'#ffffff');assert.equal(normalizeStyle({centerMode:'qr'}).centerMode,'qr');
});
test('QR de cadastro contém apenas URL e código da cartela, aceita códigos antigos e links novos',()=>{
 const id='ABCDEF123456-00001',url=cardRegistrationUrl(id);assert.equal(cardIdFromScan(url),id);assert.equal(cardIdFromScan(id),id);assert.equal(cardIdFromScan('https://site.com/other#'+id),null);
 const lot=readLot(generateBatch({quantity:1,id:'ABCDEF123456'}));assert.equal(findCard(lot,url).id,id);assert.equal(findCard(lot,'1').id,id);assert.equal(findCard(lot,'00002'),null);
 assert.deepEqual(normalizeBuyer({name:' Pessoa de teste ',phone:'(62) 99999-0000'}),{name:'Pessoa de teste',phone:'(62) 99999-0000'});assert.throws(()=>normalizeBuyer({name:'',phone:''}));assert.throws(()=>normalizeBuyer({name:'X',phone:'abc'}));
});
test('QR de cadastro versões 5-L e 6-L coincidem com matrizes de implementação independente',()=>{
 for(const [id,n,hash] of [['ABCDEF123456-00001',37,'e52023c5def690f01607fcd5e3a75b82b3e6af5c2c71aedc786c8449c3eb3658'],['A'.repeat(64)+'-00001',41,'95db8a976ac0f67867ba9ad791a4db9249e5bb5098d4742b806dbd5973ad1925']]){
  const m=qrMatrix(cardRegistrationUrl(id));assert.equal(m.length,n);assert.equal(createHash('sha256').update(m.flat().join('')).digest('hex'),hash);
 }
});
