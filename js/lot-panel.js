import {eligibleCards,lotCounts} from './studio-pro.js?v=2.0.0';
import {findCard,getBuyer,cardRegistrationUrl} from './buyer-store.js?v=2.0.0';
import {readLot,loadLot,writeLot,lotIdentity,cardIdentity,compileLot,evaluateLot} from './card-lots.js?v=2.0.0';
import {prizeEstimateKey} from './bingo-estimate.js?v=1.13.1';
const $=id=>document.getElementById(id);
export function createLotPanel({state,changed,notify}){
 let lot=null,identity=null,buyerIdentity=null,eligibleCount=0,loading=true,compiled=null,key='',last=null,drawKey='',selected=null,shown='',known=new Set(),ruleKey='',buyerTicket=0;
 const active=()=>lot&&lot.batch.mode===state().mode?lot:null;
 const live=()=>!!active()&&!state().excluded;
 const allowed=()=>!loading&&state().editable;
 const setInfo=(msg)=>{$('lotInfo').textContent=msg};
 function settings(c){return active()?{...c,centerFree:lot.batch.centerFree,cards:eligibleCount}:c}
 function stats(){
  if(!live())return null;
  const {settings:raw,drawn}=state(),c=settings(raw),k=prizeEstimateKey(lot.batch.mode,c);
  if(!compiled||k!==key){compiled=compileLot(lot,c);key=k;drawKey=''}
  const d=drawn.join(',')+'|'+(selected||'');
  if(!last||d!==drawKey){last=evaluateLot(compiled,drawn,{detailId:selected});drawKey=d}
  return last;
 }
 function update(){
  const a=active(),s=stats(),editable=allowed();
  $('lotFromStudio').disabled=$('lotImport').disabled=$('lotClear').disabled=!editable;
  $('lotActive').hidden=!a;
  $('lotVerify').disabled=!live();
  $('lotFirst').disabled=!s?.winners;
  $('lotQR').disabled=!live();
  const signature=JSON.stringify([loading,a?.batch.id,s?.winners,s?.near1,s?.near2,s?.minimum,selected,s?.detail?.matched,s?.detail?.missing,s?.detail?.needed,s?.detail?.completed,state().drawn.join(','),state().excluded]);
  if(signature===shown)return;shown=signature;
  if(!a){$('lotBuyerArea').hidden=true;if(!loading)setInfo(lot?'Lote '+lot.batch.mode+' bolas incompatível com o globo de '+state().mode+' bolas. Altere a capacidade ou carregue outro lote.':'Nenhum lote vinculado. Estimativa estatística ativa.');return}
  setInfo(a.name+' · '+a.batch.id+' · '+a.batch.mode+' bolas · '+(a.batch.centerFree?'centro livre · ':'')+a.copies+' cópia(s) por cartela. '+(a.management.customEnabled?'Premiação personalizada: '+a.management.patterns.map(p=>p.name).join(', ')+' ('+(a.management.patternMode==='all'?'todos':'qualquer')+'). ':'')+(state().excluded?'Conferência desativada em teste/demonstração.':''));
  $('lotTotal').textContent=lotCounts(a.batch,a.management).eligible;$('lotWinners').textContent=s?.winners??'—';$('lotNear1').textContent=s?.near1??'—';$('lotNear2').textContent=s?.near2??'—';
  $('lotRemaining').textContent=s?(s.winners?'Há '+s.winners+' cartela(s) elegível(is). Aguarde a conferência do operador.':s.minimum===1?'Chance exata de surgir bingo na próxima bola (se uniforme): '+(s.nextChance*100).toLocaleString('pt-BR',{maximumFractionDigits:1})+'%.':'Menor quantidade que falta: '+s.minimum+'.'):'';
  $('lotMatches').textContent=s?.winningIds.length?'Elegíveis: '+s.winningIds.slice(0,5).join(' · ')+(s.winners>5?' · +'+(s.winners-5):''):'';
  const d=s?.detail,preview=$('lotCard');preview.hidden=!d;preview.replaceChildren();
  $('lotClaim').textContent=d?d.card.id+' · '+d.matched+' número(s) marcado(s) · '+(d.missing===0?'ATENDE AO CRITÉRIO':('Falta(m) '+d.missing+' para o prêmio'))+(d.completed.length&&!d.fixed?' · '+d.completed.join(', '):''):'Informe a identificação para conferir.';
  $('lotClaim').dataset.valid=d?String(d.missing===0):'';
  if(d){preview.style.gridTemplateColumns='repeat('+(a.batch.mode===75?5:9)+',1fr)';const drawn=new Set(state().drawn);d.card.cells.forEach(n=>{const e=document.createElement('span');e.textContent=n===null?(a.batch.mode===75?'♣':'—'):String(n);e.className=(drawn.has(n)||n===null&&a.batch.mode===75?'matched':d.needed.includes(n)?'missing':'');preview.append(e)})}
 }
 function clearSelection(){selected=null;buyerTicket++;$('lotBuyerArea').hidden=true;$('lotCode').value='';drawKey='';shown='';known.clear();ruleKey=''}
 async function assign(raw){
  if(!allowed())throw Error('Pare o motor e reinicie o sorteio antes de trocar o lote.');
  loading=true;update();
  try{
   const next=raw===null?null:readLot(raw);if(next&&next.batch.mode!==state().mode)throw Error('O lote tem '+next.batch.mode+' bolas. Altere a capacidade do globo antes de carregar.');
   if(next&&!eligibleCards(next.batch,next.management).length)throw Error('O lote não possui cartelas elegíveis.');const id=next?await lotIdentity(next):null,bid=next?await cardIdentity(next):null;
   if(!state().editable)throw Error('O sorteio foi iniciado. Não é possível trocar o lote.');
   await writeLot('active',next);lot=next;identity=id;buyerIdentity=bid;eligibleCount=next?lotCounts(next.batch,next.management).eligible:0;compiled=null;last=null;clearSelection();changed();
  }finally{loading=false;shown='';update()}
 }
 function report(e){notify(e.message||'Não foi possível carregar o lote.')}
 async function refreshBuyer(){
  const token=++buyerTicket,id=selected,hash=buyerIdentity;
  $('lotBuyerArea').hidden=!id||!live();if(!id||!live())return;
  $('lotBuyerLink').href=cardRegistrationUrl(id);$('lotBuyer').textContent='Consultando cadastro…';
  try{const buyer=await getBuyer(hash,id);if(token!==buyerTicket||selected!==id)return;$('lotBuyer').textContent=buyer?buyer.name+(buyer.phone?' · '+buyer.phone:''):'Comprador ainda não cadastrado.'}
  catch{if(token===buyerTicket)$('lotBuyer').textContent='Cadastro local indisponível.'}
 }
 window.addEventListener('focus',refreshBuyer);
 function verify(){
  const a=active();if(!live()||!a)return;
  const card=findCard(a,$('lotCode').value);
  selected=card?.id||null;shown='';update();refreshBuyer();
  if(card&&!eligibleCards(a.batch,a.management).some(c=>c.id===card.id)){$('lotClaim').textContent='Cartela não elegível (cancelada ou não vendida).';$('lotClaim').dataset.valid='false'}
  if(!card){$('lotClaim').textContent='Cartela não encontrada no lote ativo.';$('lotClaim').dataset.valid='false'}
 }
 $('lotFromStudio').addEventListener('click',async()=>{try{const data=await loadLot('inbox');if(!data)throw Error('Nenhum lote enviado. Abra o Studio e use Enviar lote ao sorteador.');await assign(data)}catch(e){report(e)}});
 $('lotImport').addEventListener('click',()=>{$('lotFile').value='';$('lotFile').click()});
 $('lotFile').addEventListener('change',async e=>{try{const f=e.target.files[0];if(!f)return;if(f.size>100_000_000)throw Error('Arquivo muito grande. Exporte apenas o lote JSON.');await assign(JSON.parse(await f.text()))}catch(e){report(e)}});
 $('lotClear').addEventListener('click',()=>assign(null).catch(report));
 $('lotVerify').addEventListener('click',verify);
 $('lotCode').addEventListener('input',()=>{selected=null;shown='';update();refreshBuyer()});
 $('lotCode').addEventListener('keydown',e=>{if(e.key==='Enter')verify()});
 $('lotFirst').addEventListener('click',()=>{const first=stats()?.winningIds[0];if(first){$('lotCode').value=first;verify()}});
 $('lotQR').addEventListener('click',async()=>{if(!globalThis.BarcodeDetector){notify('Leitor de QR indisponível neste navegador. Use a câmera do celular e cole o código.');return}$('lotQRFile').value='';$('lotQRFile').click()});
 $('lotQRFile').addEventListener('change',async e=>{let img;try{if(!e.target.files[0])return;img=await createImageBitmap(e.target.files[0]);const codes=await new BarcodeDetector({formats:['qr_code']}).detect(img);if(!codes.length)throw Error('Nenhum QR Code encontrado.');$('lotCode').value=codes[0].rawValue;verify()}catch(e){report(e)}finally{img?.close()}});
 async function init(){try{lot=await loadLot('active');identity=lot?await lotIdentity(lot):null;buyerIdentity=lot?await cardIdentity(lot):null;eligibleCount=lot?lotCounts(lot.batch,lot.management).eligible:0;changed()}catch(e){report(e)}finally{loading=false;shown='';update()}}
 function onDraw(){
  const s=stats();if(!s)return false;
  if(ruleKey!==key){ruleKey=key;known.clear()}
  const newWinner=s.winningIds.some(id=>!known.has(id));s.winningIds.forEach(id=>known.add(id));update();
  return newWinner&&$('lotAutoPause').checked;
 }
 function onCorrection(){const s=stats();if(s){known=new Set(s.winningIds);ruleKey=key}shown='';update()}
 return {init,update,stats,settings,active,live,ready:()=>!loading,identity:()=>active()?identity:null,canConfirm:()=>!live()||!!stats()?.detail&&stats().detail.missing===0,selected:()=>selected,reset(){clearSelection();update()},onDraw,onCorrection};
}
