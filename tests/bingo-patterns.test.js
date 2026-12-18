import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {normalizeNarration,prizeRequirements,prizeEstimateKey,roomProbability,medianDraw} from '../js/bingo-estimate.js';
const close=(a,b,tol=1e-12)=>assert.ok(Math.abs(a-b)<tol,`${a} != ${b}`);
const partial=(patterns,centerFree=true,extra={})=>({cards:1,prize:'partial',patterns,centerFree,...extra});
test('cartela cheia respeita centro livre (24) e centro marcável (25), inclusive em contagem real de cada letra',()=>{
 const drawn=[1,2,3,4,5,16,17,18,19,20,31,32,33,34,46,47,48,49,50,61,62,63,64,65];
 assert.deepEqual(prizeRequirements(75,{prize:'full',centerFree:true}),[{count:24,patterns:1}]);
 assert.deepEqual(prizeRequirements(75,{prize:'full',centerFree:false}),[{count:25,patterns:1}]);
 assert.ok(roomProbability(75,drawn,{cards:1,prize:'full',centerFree:true})>0);
 assert.equal(roomProbability(75,drawn,{cards:100000,prize:'full',centerFree:false}),0);
 assert.ok(roomProbability(75,[...drawn,35],{cards:1,prize:'full',centerFree:false})>0);
 assert.equal(roomProbability(75,24,{cards:1,prize:'full',centerFree:false}),0);
 assert.equal(roomProbability(75,75,{cards:1,prize:'full',centerFree:false}),1);
});
test('cada geometria da cartela 5x5 tem os comprimentos corretos com e sem centro livre',()=>{
 for(const key of ['rows','columns']){
  assert.deepEqual(prizeRequirements(75,partial([key])),[{count:4,patterns:1},{count:5,patterns:4}]);
  assert.deepEqual(prizeRequirements(75,partial([key],false)),[{count:5,patterns:5}]);
 }
 assert.deepEqual(prizeRequirements(75,partial(['diagonals'])),[{count:4,patterns:2}]);
 assert.deepEqual(prizeRequirements(75,partial(['diagonals'],false)),[{count:5,patterns:2}]);
 for(const key of ['outerCorners','innerCorners'])for(const center of [true,false])assert.deepEqual(prizeRequirements(75,partial([key],center)),[{count:4,patterns:1}]);
 assert.deepEqual(prizeRequirements(75,partial(undefined)),[{count:4,patterns:6},{count:5,patterns:8}]);
 assert.deepEqual(prizeRequirements(75,partial(undefined,false)),[{count:4,patterns:2},{count:5,patterns:12}]);
});
test('linha horizontal, coluna N e diagonais centrais precisam de só 4 números com centro livre',()=>{
 const nonCenter=[1,16,46,61],columnN=[31,32,33,34];
 close(roomProbability(75,nonCenter,partial(['rows'])),1/15**4);
 close(roomProbability(75,columnN,partial(['columns'])),1/1365);
 close(roomProbability(75,nonCenter,partial(['diagonals'])),2/15**4);
 for(const key of ['rows','columns','diagonals'])assert.equal(roomProbability(75,key==='columns'?columnN:nonCenter,partial([key],false)),0);
 // Markable center adds the number in the N column.
 close(roomProbability(75,[...nonCenter,31],partial(['diagonals'],false)),2/15**5);
});
test('cantos internos e externos usam seus próprios grupos: I/G e B/O, independentemente do centro',()=>{
 const outside=[1,2,61,62],inside=[16,17,46,47],p=1/105**2;
 for(const centerFree of [true,false]){
  close(roomProbability(75,outside,partial(['outerCorners'],centerFree)),p);
  close(roomProbability(75,inside,partial(['innerCorners'],centerFree)),p);
  assert.equal(roomProbability(75,outside,partial(['innerCorners'],centerFree)),0);
  assert.equal(roomProbability(75,inside,partial(['outerCorners'],centerFree)),0);
 }
});
test('seleções combinadas calculam a união sem duplicação, e dois padrões exigem ambos na mesma cartela',()=>{
 const drawn=[1,2,16,17,46,47,61,62],p=1/105**2,patterns=['outerCorners','innerCorners'];
 close(roomProbability(75,drawn,partial(patterns)),2*p-p*p);
 close(roomProbability(75,drawn,partial(patterns,true,{minPatterns:2})),p*p);
 close(roomProbability(75,drawn,partial(patterns,true,{cards:100})),1-(1-(2*p-p*p))**100);
 assert.equal(roomProbability(75,drawn,partial(patterns,true,{minPatterns:2}) ),roomProbability(75,drawn,partial(patterns,false,{minPatterns:2})));
});
test('estimativa e referência mediana reagem a quantidade de cartelas, centro e padrões, sem reutilizar cache incorreto',()=>{
 const base=partial(['diagonals'],true,{cards:100}),marked={...base,centerFree:false},corners={...base,patterns:['outerCorners']};
 assert.ok(medianDraw(75,base)<medianDraw(75,marked));
 assert.ok(medianDraw(75,{...base,cards:1000})<medianDraw(75,base));
 assert.ok(medianDraw(75,partial(undefined,true,{cards:100}))<medianDraw(75,corners));
 assert.notEqual(prizeEstimateKey(75,base),prizeEstimateKey(75,marked));
 assert.notEqual(prizeEstimateKey(75,base),prizeEstimateKey(75,corners));
 assert.notEqual(prizeEstimateKey(75,base),prizeEstimateKey(75,{...base,minPatterns:2}));
 for(const centerFree of [true,false])for(const minPatterns of [1,2]){
  const cfg=partial(undefined,centerFree,{cards:100,minPatterns});
  let prior=0;
  for(let n=0;n<=75;n++){const p=roomProbability(75,n,cfg);assert.ok(p>=prior-1e-9&&p>=0&&p<=1);prior=p}
  close(prior,1);
 }
});
test('configuração antiga migra sem perder regras; 90 bolas não aplica geometria de cartela quadrada',()=>{
 const old=normalizeNarration({prize:'twoLines'});
 assert.equal(old.prize,'partial');assert.equal(old.minPatterns,2);assert.deepEqual(old.patterns,['rows','columns','diagonals']);assert.equal(old.centerFree,true);
 const fixed=normalizeNarration({prize:'custom',custom:11});assert.equal(fixed.prize,'partial');assert.equal(fixed.partialMode,'fixed');assert.equal(fixed.custom,11);
 assert.equal(normalizeNarration({prize:'partial',patterns:['outerCorners'],minPatterns:2}).minPatterns,1);
 assert.equal(normalizeNarration({prize:'partial',patterns:[]}).patterns.length,1);
 assert.equal(normalizeNarration({prize:'full',centerFree:false,custom:25}).custom,25);
 assert.equal(normalizeNarration({prize:'full',centerFree:true,custom:25}).custom,24);
 assert.deepEqual(prizeRequirements(90,{prize:'full',centerFree:false}),[{count:15,patterns:1}]);
 assert.deepEqual(prizeRequirements(90,partial(['outerCorners','innerCorners'],false)),[{count:5,patterns:3}]);
 assert.equal(roomProbability(90,4,partial(undefined)),0);
 assert.equal(roomProbability(90,50,partial(['outerCorners'],true)),roomProbability(90,50,partial(['rows'],false)));
 assert.ok(medianDraw(90,partial(undefined,true,{minPatterns:1,cards:100}))<medianDraw(90,partial(undefined,true,{minPatterns:2,cards:100})));
});
test('menu expõe configuração de prêmio parcial, centro e cinco padrões, persistidos pelo leitor',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8'),main=readFileSync(new URL('../js/main.js',import.meta.url),'utf8');
 for(const id of ['voiceCenterFree','voicePartialMode','voiceMinPatterns','voiceRows','voiceColumns','voiceDiagonals','voiceOuterCorners','voiceInnerCorners']){
  assert.ok(html.includes('id="'+id+'"'));assert.ok(main.includes("'"+id+"'"));
 }
 assert.ok(html.includes('<option value="partial">Cartela parcial</option>'));
 assert.ok(main.includes('fields.patterns=Object.keys(patternFields)'));
 assert.ok(main.includes('prizeEstimateKey(sim.total,narrationSettings)'));
 assert.ok(main.includes('narration:readNarration()'));
});
