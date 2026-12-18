import {cardIdFromScan,locateBuyerCard,getBuyer,saveBuyer,deleteBuyer} from './buyer-store.js?v=1.16.0';
const $=id=>document.getElementById(id);let current=null,busy=false;
function message(text,error=false){$('status').textContent=text;$('status').dataset.error=String(error)}
function setBusy(value){busy=value;for(const el of document.querySelectorAll('button'))el.disabled=value}
async function lookup(){
 if(busy)return;setBusy(true);current=null;$('record').hidden=true;
 try{const match=await locateBuyerCard($('code').value);if(!match)throw Error('Cartela não encontrada nos lotes locais. Envie o lote do Studio ou importe-o no painel do sorteador deste navegador.');
  const buyer=await getBuyer(match.identity,match.card.id);current=match;$('code').value=match.card.id;$('cardTitle').textContent=match.card.id;$('batchInfo').textContent=match.lot.name+' · '+match.lot.batch.mode+' bolas · cartela '+match.card.number;$('name').value=buyer?.name||'';$('phone').value=buyer?.phone||'';$('record').hidden=false;$('remove').hidden=!buyer;message(buyer?'Cadastro existente. Você pode atualizar os dados.':'Cartela localizada. Informe o comprador.');
 }catch(e){message(e.message,true)}finally{setBusy(false)}
}
$('lookup').addEventListener('submit',e=>{e.preventDefault();lookup()});$('code').addEventListener('input',()=>{current=null;$('record').hidden=true});
$('buyerForm').addEventListener('submit',async e=>{e.preventDefault();if(busy||!current)return;setBusy(true);try{await saveBuyer(current.identity,current.card.id,{name:$('name').value,phone:$('phone').value});$('remove').hidden=false;message('Comprador salvo neste navegador.')}catch(e){message(e.message,true)}finally{setBusy(false)}});
$('remove').addEventListener('click',async()=>{if(busy||!current||!confirm('Excluir o cadastro local deste comprador?'))return;setBusy(true);try{await deleteBuyer(current.identity,current.card.id);$('name').value=$('phone').value='';$('remove').hidden=true;message('Cadastro excluído.')}catch(e){message(e.message,true)}finally{setBusy(false)}});
const id=cardIdFromScan(location.href);if(id){$('code').value=id;lookup()}
