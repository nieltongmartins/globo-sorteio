import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {generateBatch,normalizeStyle,defaultStyle} from '../js/cards-model.js';
import {readLot,compileLot,evaluateLot,lotIdentity} from '../js/card-lots.js';
import {qrMatrix} from '../js/card-qr.js';
import {validateCheckpoint} from '../js/operation.js';
const one=(centerFree=true)=>readLot(generateBatch({quantity:1,centerFree,id:'TESTE'}));
const positions=(card,inds)=>inds.map(i=>card.cells[i]).filter(n=>n!==null);
const cfg=(patterns,minPatterns=1)=>({prize:'partial',partialMode:'patterns',patterns,minPatterns});
function stat(lot,config,drawn){return evaluateLot(compileLot(lot,config),drawn,{detailId:lot.batch.cards[0].id})}
test('trevo padrão e migração dos modelos: mantêm imagens/textos personalizados e controles independentes',()=>{
 assert.equal(defaultStyle().centerMode,'clover4');
 assert.equal(normalizeStyle({centerText:'LIVRE'}).centerMode,'clover4');
 assert.equal(normalizeStyle({centerText:'FÉ'}).centerMode,'text');
 assert.equal(normalizeStyle({centerImage:'data:image/png;base64,AA=='}).centerMode,'image');
 const s=normalizeStyle({centerMode:'clover3',centerSize:99,centerGrid:false,centerOutline:false,centerColor:'#112233',showQR:true,qrSize:20});
 assert.deepEqual([s.centerMode,s.centerSize,s.centerGrid,s.centerOutline,s.centerColor,s.showQR,s.qrSize],['clover3',99,false,false,'#112233',true,20]);
});
test('75 bolas: centro livre é lógico e quatro números da diagonal bastam; centro numerado exige cinco',()=>{
 for(const free of [true,false]){
  const lot=one(free),card=lot.batch.cards[0],drawn=positions(card,[0,6,18,24]),s=stat(lot,cfg(['diagonals']),drawn);
  assert.equal(s.detail.missing,free?0:1);assert.equal(s.winners,free?1:0);
  if(!free){assert.equal(s.near1,1);assert.deepEqual(s.detail.needed,[card.cells[12]]);assert.equal(s.nextChance,1/71)}
 }
});
test('dois padrões sobrepostos usam união: uma única bola pode completar os dois',()=>{
 const lot=one(false),card=lot.batch.cards[0],drawn=positions(card,[0,6,18,24,4,8,16,20]);
 const s=stat(lot,cfg(['diagonals'],2),drawn);
 assert.equal(s.near1,1);assert.deepEqual(s.detail.needed,[card.cells[12]]);
 assert.equal(stat(lot,cfg(['diagonals'],2),[...drawn,card.cells[12]]).winners,1);
});
test('cantos internos e externos são critérios distintos; cartela cheia e quantidade fixa são independentes',()=>{
 const lot=one(),card=lot.batch.cards[0],drawn=positions(card,[6,8,16,18]);
 assert.equal(stat(lot,cfg(['innerCorners']),drawn).winners,1);
 assert.equal(stat(lot,cfg(['outerCorners']),drawn).winners,0);
 assert.equal(stat(lot,{prize:'full'},drawn).detail.missing,20);
 assert.equal(stat(lot,{prize:'partial',partialMode:'fixed',custom:5},drawn).detail.missing,1);
});
test('90 bolas: somente linhas com cinco números; faixa completa e cópias não multiplicam ganhadores',()=>{
 const batch=generateBatch({mode:90,quantity:1,id:'FAIXA'}),lot=readLot({batch,copies:5}),card=batch.cards[0],drawn=card.cells.slice(0,9).filter(n=>n!==null);
 assert.equal(lot.copies,5);assert.equal(stat(lot,cfg(['diagonals']),drawn).winners,1);
 assert.equal(stat(lot,cfg(['rows'],2),drawn).detail.missing,5);
 assert.equal(stat(lot,{prize:'full'},drawn).detail.missing,10);
});
test('identidade do lote detecta alteração dos números e restauração mantém o vínculo',async()=>{
 const a=one(),b=readLot({batch:a.batch,copies:3});assert.equal(await lotIdentity(a),await lotIdentity(b));
 const changed=readLot(generateBatch({quantity:1,id:a.batch.id}));assert.notEqual(await lotIdentity(a),await lotIdentity(changed));
 const identity=await lotIdentity(a);assert.equal(validateCheckpoint({schema:1,total:75,drawn:[1],config:{total:75},batchIdentity:identity}).batchIdentity,identity);
 const bad=structuredClone(a);bad.batch.cards[0].cells[0]=90;assert.throws(()=>readLot(bad));
});
test('QR byte mode L máscara 0 coincide com matrizes de referência independentes nos dois tamanhos',()=>{
 const vectors=[['ABCDEF123456-00001',25,'89442ceaf9458f78f9c56fa1bfd5f00e89d7f0112bf83a4be40268e0f5ffc696'],['A'.repeat(64)+'-00001',33,'881ac785edbdfbbc4b49ee40e87caadf6861020e6adbb6f722d077621f02b378']];
 for(const [id,n,hash] of vectors){const m=qrMatrix(id);assert.equal(m.length,n);assert.ok(m.flat().every(x=>x===0||x===1));assert.equal(createHash('sha256').update(m.flat().join('')).digest('hex'),hash)}
 assert.throws(()=>qrMatrix('x'.repeat(135)));
});
