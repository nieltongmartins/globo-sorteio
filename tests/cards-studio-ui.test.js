// Lightweight DOM contract check; no browser layout/print claims.
import {test} from 'node:test';
import assert from 'node:assert/strict';
class Node {
 constructor(tag='div'){this.tag=tag;this.children=[];this.dataset={};this.style={setProperty:(k,v)=>this.style[k]=v};this.classList={toggle:()=>{}};this.listeners={};this.value='';this.clientWidth=850;this.clientHeight=650;this.attributes={};}
 append(...nodes){for(const n of nodes)this.children.push(...(n.tag==='fragment'?n.children:[n]))}
 replaceChildren(...nodes){this.children=[];this.append(...nodes)}
 querySelectorAll(){return []}
 querySelector(){return null}
 addEventListener(type,fn){this.listeners[type]=fn}
 setAttribute(k,v){this.attributes[k]=v}
 hasAttribute(k){return k in this.attributes}
 setPointerCapture(){}
 getBoundingClientRect(){return {width:600,height:800}}
}
test('estúdio inicia, distribui 16 cartelas, acrescenta arte e conserva paginação',async()=>{
 const nodes=new Map(),doc=new Node('document'),get=id=>{if(!nodes.has(id))nodes.set(id,new Node());return nodes.get(id)};
 doc.getElementById=get;doc.createElement=tag=>new Node(tag);doc.createDocumentFragment=()=>new Node('fragment');doc.querySelectorAll=()=>[];globalThis.document=doc;globalThis.window=new Node('window');globalThis.ResizeObserver=class{observe(){}};globalThis.confirm=()=>true;
 get('zoom').value='fit';
 await import('../js/cards-studio.js');
 const click=dataset=>doc.listeners.click({target:{closest:()=>({dataset})}});
 const change=(group,field,value,type='select-one')=>doc.listeners.change({target:{dataset:{group,field},value,type,min:'1',max:'900'}});
 assert.equal(get('sheet').children.length,4);assert.match(get('stats').textContent,/24 cartelas únicas/);
 click({tab:'design'});
 const originalNumber=parseFloat(get('sheet').children[0].children[0].style['--number-size']);
 assert.match(get('leftPanel').innerHTML,/data-field="numberSize"[^>]+min="-90"/);
 doc.listeners.change({target:{dataset:{group:'style',field:'numberSize'},type:'number',value:'-20',min:'-90',max:'25'}});
 const reduced=parseFloat(get('sheet').children[0].children[0].style['--number-size']);
 assert.ok(Math.abs(reduced-originalNumber*.8)<1e-9);
 get('undo').onclick();assert.equal(parseFloat(get('sheet').children[0].children[0].style['--number-size']),originalNumber);
 click({tab:'paper'});assert.match(get('leftPanel').innerHTML,/Posicionamento livre/);
 change('ui','preset','16');click({action:'apply-grid'});
 assert.equal(get('sheet').children.length,16);assert.match(get('stats').textContent,/16 por folha/);
 const geometry=()=>get('sheet').children.map(n=>[n.style.left,n.style.top,n.style.width,n.style.height,n.style.transform]);
 const original=geometry(),id=get('sheet').children[0].dataset.object;
 click({select:id});change('object','x','30','number');assert.notDeepEqual(geometry(),original);
 get('lockCards').onclick();assert.equal(get('lockCards').attributes['aria-pressed'],'true');
 const moved=geometry();change('object','y','60','number');assert.deepEqual(geometry(),moved);
 assert.ok(get('sheet').children.every(n=>n.className.includes('locked')));
 const lockedNode=get('sheet').children[0];get('sheet').listeners.pointerdown({button:0,target:{closest:()=>lockedNode},preventDefault:()=>assert.fail('Não deve iniciar arraste bloqueado')});
 get('sheet').listeners.pointermove({pointerId:1,clientX:70,clientY:70});assert.deepEqual(geometry(),moved);
 click({action:'apply-grid'});assert.deepEqual(geometry(),moved);
 
 get('resetCards').onclick();assert.deepEqual(geometry(),original);assert.equal(get('lockCards').attributes['aria-pressed'],'true');
 get('undo').onclick();assert.deepEqual(geometry(),moved);get('redo').onclick();assert.deepEqual(geometry(),original);
 get('lockCards').onclick();assert.equal(get('lockCards').attributes['aria-pressed'],'false');
 assert.ok(get('sheet').children.every(n=>!n.className.includes('locked')));
 
 click({action:'five-layout'});assert.equal(get('sheet').children.length,5);
 const five=geometry();click({select:get('sheet').children[4].dataset.object});change('object','x','10','number');get('resetCards').onclick();assert.deepEqual(geometry(),five);

 click({action:'add-text'});assert.equal(get('sheet').children.length,6);assert.match(get('properties').innerHTML,/Texto/);
 click({action:'edit-slot'});click({tab:'design'});assert.match(get('leftPanel').innerHTML,/Biblioteca de modelos/);
 click({model:'neon'});assert.equal(get('sheet').children.length,6);
 click({tab:'batch'});change('draft','mode','90');change('draft','quantity','2','number');click({action:'generate'});
 assert.match(get('stats').textContent,/12 cartelas únicas/);assert.match(get('stats').textContent,/6 por folha/);
 assert.equal(get('sheet').children.length,7);
});


