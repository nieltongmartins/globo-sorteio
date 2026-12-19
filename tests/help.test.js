import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {help,motorHelp,sectionHelp,metricHelp,rangeText} from '../js/help-catalog.js';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8'),main=readFileSync(new URL('../js/main.js',import.meta.url),'utf8');
test('todos os controles estáticos visíveis possuem explicação específica',()=>{const keys=[...html.matchAll(/<(button|input|select|meter|progress|canvas)\b([^>]*)>/g)].filter(m=>!/\bhidden\b|type="hidden"/.test(m[2])).map(m=>m[2].match(/\bid="([^"]+)"/)?.[1]||('camera-'+m[2].match(/data-camera="([^"]+)"/)?.[1]));assert.ok(keys.length>=109);assert.deepEqual(keys.filter(k=>!help[k]),[])});
test('todos os controles físicos e pneumáticos gerados dinamicamente têm ajuda',()=>{for(const [name,prefix] of [['limits','setting-'],['hwFields','hw-']]){const line=main.split('\n').find(l=>l.startsWith('const '+name+'='));assert.ok(line);const keys=[...line.matchAll(/(?:\{|,)(\w+):\[/g)].map(m=>prefix+m[1]);assert.equal(keys.length,name==='limits'?12:22);assert.deepEqual(keys.filter(k=>!help[k]),[])}assert.equal(Object.keys(motorHelp).length,7);assert.ok(main.includes("el.dataset.helpKey='hw-'+k"));assert.ok(main.includes('mountHelp();'))});
test('todas as seções recolhíveis e colunas estatísticas têm explicação',()=>{const sections=[...html.matchAll(/<summary[^>]*>([\s\S]*?)<\/summary>/g)].map(x=>x[1].match(/<h2>(.*?)<\/h2>/)?.[1]||x[1].trim()),metrics=[...html.matchAll(/<th>(.*?)<\/th>/g)].map(x=>x[1]);assert.equal(sections.length,22);assert.equal(metrics.length,33);assert.deepEqual(sections.filter(k=>!sectionHelp[k]),[]);assert.deepEqual(metrics.filter(k=>!metricHelp[k]),[])});
test('faixas são lidas do controle e acompanham limites dinâmicos',()=>{const attrs={min:'1',max:'5000',step:'1'},control={tagName:'INPUT',type:'number',getAttribute:k=>attrs[k]??null};assert.equal(rangeText(control),'Faixa: 1 a 5000 · passo 1.');attrs.max='100';assert.equal(rangeText(control),'Faixa: 1 a 100 · passo 1.');assert.equal(rangeText({tagName:'INPUT',type:'checkbox'}),'Opções: ligado / desligado.');assert.equal(rangeText({tagName:'SELECT',options:[{textContent:' 75 bolas '},{textContent:'90 bolas'}]}),'Opções: 75 bolas · 90 bolas')});


test('preferência dos balões é compartilhada e mantém padrão seguro se o armazenamento falhar',async()=>{
 const {readHelpPreference,saveHelpPreference,HELP_PREFERENCE_KEY}=await import('../js/help-ui.js');
 const values=new Map(),storage={getItem:key=>values.get(key),setItem:(key,value)=>values.set(key,value)};
 assert.equal(readHelpPreference(storage),true);
 saveHelpPreference(storage,false);assert.equal(values.get(HELP_PREFERENCE_KEY),'false');assert.equal(readHelpPreference(storage),false);
 saveHelpPreference(storage,true);assert.equal(readHelpPreference(storage),true);
 assert.equal(readHelpPreference({getItem(){throw Error('bloqueado')}}),true);
 assert.doesNotThrow(()=>saveHelpPreference({setItem(){throw Error('bloqueado')}},false));
 const studio=readFileSync(new URL('../cartelas.html',import.meta.url),'utf8');
 assert.match(html,/id="showHelp"[^>]*checked/);assert.match(studio,/id="showHelp"[^>]*checked/);
});
test('comandos estáticos e gerados do Studio possuem explicações específicas',async()=>{
 const {studioIds,studioHelpFor,studioFields,studioActions}=await import('../js/studio-help.js');
 const page=readFileSync(new URL('../cartelas.html',import.meta.url),'utf8'),script=readFileSync(new URL('../js/cards-studio.js',import.meta.url),'utf8');
 for(const m of page.matchAll(/<(button|input|select)\b([^>]*)>/g)){
  const attrs=m[2];if(/\bhidden\b|type="hidden"/.test(attrs))continue;
  const id=attrs.match(/\bid="([^"]+)"/)?.[1],tab=attrs.match(/data-tab="([^"]+)"/)?.[1],close=attrs.match(/data-close="([^"]+)"/)?.[1];
  assert.ok(studioHelpFor({id,dataset:{tab,close}},{}),id||tab||close);
 }
 for(const m of script.matchAll(/\bbutton\('([^']+)','([^']+)'/g))assert.ok(studioActions[m[2]]||studioActions[m[2].split(':')[0]],m[2]);
 for(const m of script.matchAll(/\b(?:input|select|check|number|color)\('([^']+)','([^']+)'/g))assert.ok(Object.keys(studioFields).some(k=>k.endsWith(':'+m[2])),m[2]);
 assert.match(studioHelpFor({id:'',dataset:{group:'style',field:'numberSize'}}),/20% menor/);
 assert.match(studioHelpFor({id:'',dataset:{group:'lot-status',field:'L-1'}}),/vendida/);
 assert.match(studioHelpFor({id:'',dataset:{action:'pattern-cell:3'}}),/posição/);
 assert.equal(studioIds.showHelp,studioHelpFor({id:'showHelp',dataset:{}}));
});
