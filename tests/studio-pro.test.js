import {test} from 'node:test';
import assert from 'node:assert/strict';
import {defaultProject,normalizeProject,generateBatch,MODELS,defaultStyle,paperSize} from '../js/cards-model.js';
import {normalizeManagement,eligibleCards,lotCounts,patternPresets,printPlan,printPreflight,alignObjects} from '../js/studio-pro.js';
import {readLot,compileLot,evaluateLot,cardIdentity,lotIdentity} from '../js/card-lots.js';
import {buildPdf} from '../js/studio-pdf.js';
test('22 modelos preservam lote, incluindo os originais',()=>{const p=defaultProject(),original=JSON.stringify(p.batch);assert.equal(Object.keys(MODELS).length,22);for(const model of Object.keys(MODELS)){p.style=defaultStyle(75,model);assert.equal(JSON.stringify(normalizeProject(p).batch),original)}});
test('estado legado e persistência da elegibilidade; status inválido ignorado',()=>{const p=defaultProject(),[a,b]=p.batch.cards;p.management={statuses:{[a.id]:'sold',[b.id]:'cancelled',unknown:'sold'},eligibility:'sold',sealed:true};const q=normalizeProject(p);assert.deepEqual(eligibleCards(q.batch,q.management).map(c=>c.id),[a.id]);assert.deepEqual(lotCounts(q.batch,q.management),{total:24,sold:1,cancelled:1,available:22,eligible:1});assert.equal(q.management.sealed,true);assert.equal(lotCounts(p.batch,null).eligible,24);assert.equal(Object.keys(q.management.statuses).length,2)});
test('sorteio exclui canceladas/não vendidas; comprador mantém identidade após alterar regras',async()=>{const p=defaultProject(),a=p.batch.cards[0],b=p.batch.cards[1],old=readLot(p);p.management={statuses:{[a.id]:'sold',[b.id]:'cancelled'},eligibility:'sold'};const lot=readLot(p);assert.equal(await cardIdentity(old),await cardIdentity(lot));assert.notEqual(await lotIdentity(old),await lotIdentity(lot));assert.equal(await lotIdentity(old),await cardIdentity(old));const c=compileLot(lot,{prize:'full'}),s=evaluateLot(c,a.cells.filter(Boolean),{detailId:b.id});assert.equal(s.total,1);assert.deepEqual(s.winningIds,[a.id]);assert.equal(s.detail,null)});
test('desenhos qualquer/todos e centro livre não exigem número',()=>{const p=defaultProject(),a=p.batch.cards[0];p.management={customEnabled:true,patterns:[{name:'X',positions:patternPresets.x},{name:'Cruz',positions:patternPresets.cross}],patternMode:'any',eligibility:'sold',statuses:{[a.id]:'sold'}};let lot=readLot(p),x=patternPresets.x.map(i=>a.cells[i]).filter(Boolean),cross=patternPresets.cross.map(i=>a.cells[i]).filter(Boolean);assert.equal(x.length,8);assert.equal(evaluateLot(compileLot(lot,{prize:'full'}),x).winners,1);p.management.patternMode='all';lot=readLot(p);assert.equal(evaluateLot(compileLot(lot,{}),x).winners,0);assert.equal(evaluateLot(compileLot(lot,{}),[...x,...cross]).winners,1)});
test('desenhos inválidos e centro livre isolado não habilitam regra; 90 preserva regra original',()=>{const p=defaultProject(),m=normalizeManagement({customEnabled:true,patterns:[{positions:[12]},{positions:[12,0,99]}]},p.batch);assert.equal(m.customEnabled,false);assert.equal(normalizeManagement({customEnabled:true,patterns:[{positions:patternPresets.x}]},generateBatch({mode:90,quantity:1})).customEnabled,false)});
test('folhas/cópias/frente-verso e conferência preventiva',()=>{assert.deepEqual(printPlan({cards:24,copies:2,slots:5,start:9,end:10,duplex:true}),{impressions:48,pages:10,selectedPages:2,selectedCards:8,sides:4});assert.throws(()=>printPlan({cards:24,copies:1,slots:4,start:7}));const p=defaultProject();Object.assign(p.slots[1],{x:p.slots[0].x,y:p.slots[0].y});assert.ok(printPreflight(p,paperSize).some(x=>x.includes('sobreposição')));p.slots[0].x=-50;assert.ok(printPreflight(p,paperSize).some(x=>x.includes('ultrapassam')))});
test('alinhamento, distribuição e bloqueio de geometria',()=>{const a=[0,8,50].map(x=>({x,y:x,w:10,h:10,rotation:0,locked:false}));alignObjects(a,'spread-x',{w:210,h:297});assert.deepEqual(a.map(o=>o.x),[0,25,50]);alignObjects(a,'top',{w:210,h:297});assert.deepEqual(a.map(o=>o.y),[0,0,0]);a[0].locked=true;assert.throws(()=>alignObjects(a,'left',{w:210,h:297}))});
test('PDF multipágina mantém dimensões físicas e tabela xref válida',async()=>{const p={width:1,height:1,jpeg:new Uint8Array([255,216,255,217])};const blob=buildPdf([p,p],210,297),s=new TextDecoder('latin1').decode(await blob.arrayBuffer());assert.equal(blob.type,'application/pdf');assert.match(s,/\/Count 2/);assert.match(s,/\/MediaBox \[0 0 595\.276 841\.890\]/);const pos=Number(s.match(/startxref\n(\d+)/)[1]);assert.equal(s.slice(pos,pos+4),'xref');assert.equal((s.match(/\/Subtype \/Image/g)||[]).length,2)});



test('tipografia assinada usa porcentagem negativa, tamanho fixo positivo e automático em zero',async()=>{
 const {resolveFontSize,cardTypography,MIN_FONT_ADJUSTMENT}=await import('../js/studio-pro.js');
 assert.equal(resolveFontSize(-20,5),4);
 assert.equal(resolveFontSize(0,5),5);
 assert.equal(resolveFontSize(3,5),3);
 assert.ok(Math.abs(resolveFontSize(-500,5)-.5)<1e-10);
 assert.equal(MIN_FONT_ADJUSTMENT,-90);
 const p=defaultProject(),base=cardTypography(p.style,p.slots[0],75);
 Object.assign(p.style,{numberSize:-20,titleSize:-35,headerSize:-50,footerSize:-10});
 const q=normalizeProject(p),adjusted=cardTypography(q.style,q.slots[0],75);
 for(const [key,factor] of Object.entries({number:.8,title:.65,header:.5,footer:.9}))assert.ok(Math.abs(adjusted[key]-base[key]*factor)<1e-9);
 const other={...p.slots[0],w:p.slots[0].w*.5,h:p.slots[0].h*.5};
 assert.ok(cardTypography(q.style,other,75).number<adjusted.number);
 assert.equal(normalizeProject({...p,style:{...p.style,numberSize:-999}}).style.numberSize,-90);
});
