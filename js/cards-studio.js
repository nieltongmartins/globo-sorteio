import {mountHelp} from './help-ui.js?v=2.0.2';
import {studioHelpFor} from './studio-help.js?v=2.0.2';
import {exportStudioPdf} from './studio-pdf.js?v=2.0.2';
import {normalizeManagement,lotCounts,printPlan,printPreflight,alignObjects,patternPresets,cardStatuses,relativeBounds,cardTypography,MIN_FONT_ADJUSTMENT} from './studio-pro.js?v=2.0.2';
import {cardRegistrationUrl,getBuyer,saveBuyer,deleteBuyer} from './buyer-store.js?v=2.0.0';
import {qrCanvas} from './card-qr.js?v=1.16.0';
import {writeLot,cardIdentity} from './card-lots.js?v=2.0.0';
import {PAPER_SIZES,MODELS,FONTS,MAX_CARDS,cardPaletteIndex,cardColumnPalette,defaultProject,defaultStyle,generateBatch,validateBatch,normalizeProject,normalizeStyle,paperSize,gridSlots,suggestGrid,projectPages,pageCard,layoutWarning,designFromProject,applyDesign,allowedImage,resetCardPositions} from './cards-model.js?v=2.0.2';

const $=id=>document.getElementById(id), el=(tag,cls='')=>Object.assign(document.createElement(tag),{className:cls});
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone=v=>structuredClone(v), clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), round=v=>Math.round(v*10)/10;
const mm=v=>v+'mm', uid=()=>crypto.randomUUID();
let p=defaultProject(),selected=null,tab='batch',page=0,snap=true,grid=false,scope='all',undo=[],redo=[],savedId=null,dirty=false,uploadTarget=null,drag=null,printPrepared=false;
let multi=new Set(),clipboard=[],copiedStyle=null,lotQuery='',lotFilter='all',lotPage=0,patternCells=new Set(),patternName='',draftTimer=null,draftRevision=0,advanced=false,toolQuery='';
let draft=makeDraft(),distDraft=makeDist();
function makeDraft(){return {mode:p.batch.mode,quantity:p.batch.cards.length/(p.batch.mode===90?6:1),centerFree:p.batch.centerFree,ordered:p.batch.ordered}}
function makeDist(){return {columns:p.paper.columns,rows:p.paper.rows,count:p.paper.count}}
const message=(t,error=false)=>{$('status').textContent=t;$('status').dataset.error=String(error)};
function history(){undo.push(clone(p));if(undo.length>20)undo.shift();redo=[];dirty=true;scheduleDraft();historyButtons()}
function historyButtons(){$('undo').disabled=!undo.length;$('redo').disabled=!redo.length}
function restore(snapshot){p=snapshot;draft=makeDraft();distDraft=makeDist();if(!find(selected))selected=null;renderAll()}
function mutate(fn,refresh=true){const prev=clone(p);try{fn();undo.push(prev);if(undo.length>20)undo.shift();redo=[];dirty=true;scheduleDraft();if(refresh)renderAll();else{renderSheet();historyButtons()}return true}catch(e){p=prev;message(e.message,true);renderAll();return false}}
function find(id){return [...p.slots,...p.layers].find(o=>o.id===id)}
function chosen(){return find(selected)}
function selectedObjects(){return [...new Set([selected,...multi])].map(find).filter(Boolean)}
function styleTarget(){const o=chosen();return scope==='selected'&&o?.kind==='card'?(o.style||p.style):p.style}
function setStyle(key,value){const o=chosen();if(scope==='selected'&&o?.kind==='card'){for(const slot of selectedObjects().filter(a=>a.kind==='card')){if(!slot.style)slot.style=clone(p.style);slot.style[key]=value;slot.style=normalizeStyle(slot.style,p.batch.mode)}}else{p.style[key]=value;p.style=normalizeStyle(p.style,p.batch.mode)}}
function optionList(options,value){return options.map(o=>{const [v,l]=Array.isArray(o)?o:[o,o];return '<option value="'+esc(v)+'"'+(String(v)===String(value)?' selected':'')+'>'+esc(l)+'</option>'}).join('')}
function select(label,key,value,options,group=''){return '<label>'+esc(label)+'<select data-field="'+key+'" data-group="'+group+'">'+optionList(options,value)+'</select></label>'}
function input(label,key,value,type='text',min='',max='',step='',group=''){return '<label>'+esc(label)+'<input data-field="'+key+'" data-group="'+group+'" type="'+type+'" value="'+esc(value)+'"'+(min!==''?' min="'+min+'"':'')+(max!==''?' max="'+max+'"':'')+(step!==''?' step="'+step+'"':'')+'></label>'}
function number(label,key,value,min,max,step=1,group=''){return input(label,key,value,'number',min,max,step,group)}
function color(label,key,value,group=''){return input(label,key,value,'color','','','',group)}
function check(label,key,value,group=''){return '<label class="check"><input data-field="'+key+'" data-group="'+group+'" type="checkbox"'+(value?' checked':'')+'>'+esc(label)+'</label>'}
function button(label,act,cls=''){return '<button type="button" data-action="'+act+'" class="'+cls+'">'+esc(label)+'</button>'}
function imgOptions(key,label,value){return '<div class="two">'+button(value?'Trocar '+label:'Adicionar '+label,'image:'+key)+button('Remover','clear-image:'+key)+'</div>'}
function group(title,content){return '<div class="group">'+(title?'<h3>'+esc(title)+'</h3>':'')+content+'</div>'}
function pair(content){return '<div class="two">'+content+'</div>'}
function renderTabs(){document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===tab)))}
function renderLeft(){
 const panel=$('leftPanel'),openDetails=new Map([...panel.querySelectorAll('details')].map(d=>[d.querySelector('summary')?.firstChild?.textContent?.trim(),d.open]));
 let html='';
 if(tab==='batch'){
  html=group('Modalidade',select('Tipo de bingo','mode',draft.mode,[[75,'75 bolas · BINGO'],[90,'90 bolas · Faixas']],'draft')+
   number(draft.mode===90?'Quantidade de faixas (6 cartelas cada)':'Cartelas únicas','quantity',draft.quantity,1,draft.mode===90?Math.floor(MAX_CARDS/6):MAX_CARDS,1,'draft')+
   (draft.mode===75?check('Centro livre','centerFree',draft.centerFree,'draft')+check('Colunas em ordem crescente','ordered',draft.ordered,'draft'):'<p>Uma faixa contém seis cartelas de 15 números, cobrindo os 90 números uma única vez.</p>')+
   number('Cópias de cada cartela','copies',p.copies,1,100,1,'project')+button('Gerar novo lote','generate','primary')+(p.management.sealed?'<p class="warning">Lote distribuído: números bloqueados. Crie outro projeto para gerar novamente.</p>':'')+
   '<p>Gerar substitui os números atuais. Alterações visuais não regeneram o lote.</p>')+
   group('Lote atual','<p><b>'+p.batch.cards.length+' cartelas únicas</b> · '+p.batch.mode+' bolas<br>'+esc(p.batch.id)+'</p>'+button('Enviar lote ao sorteador','send-lot','primary')+button('Exportar lote (JSON)','export-batch')+button('Importar lote / projeto','import')+
   button('Exportar conferência (CSV)','export-csv')+button('Gerenciar vendas','lots'))+
   group('Projeto',button('Exportar projeto completo','export-project')+button('Exportar modelo visual','export-design')+button('Importar modelo visual','import')+button('Salvar modelo visual','save-design')+button('Meus modelos','open-designs')+button('Histórico de versões','versions')+button('Backup local','backup'));
 }
 if(tab==='design'){
  const s=styleTarget(),selectedCard=chosen()?.kind==='card';
  html=group('Aplicar alterações',select('Escopo','scope',scope,[['all','Modelo padrão de todas as cartelas'],...(selectedCard?[['selected','Somente cartela selecionada']]:[])],'ui')+
   (selectedCard?button('Usar estilo padrão nesta cartela','reset-slot'):'')+
   '<p>Estilos individuais prevalecem sobre o modelo padrão. Use “Limpar estilos individuais” para aplicar o padrão a todas.</p>'+button('Limpar estilos individuais','reset-all-slots'))+
   group('Biblioteca de modelos','<div class="model-grid">'+Object.entries(MODELS).map(([k,label])=>{const d=defaultStyle(p.batch.mode,k);return '<button data-model="'+k+'" aria-pressed="'+(s.model===k)+'"><span class="mini-card" data-shape="'+d.shape+'" style="--mini-bg:'+d.background+';--mini-border:'+d.border+';--mini-radius:'+d.cellRadius+'px">'+Array.from({length:15},(_,i)=>'<i style="--mini-cell:'+mix(d.background,d.palette[i%5],d.colorOpacity)+'"></i>').join('')+'</span>'+esc(label)+'</button>'}).join('')+'</div>'+pair(button('Salvar modelo','save-design')+button('Meus modelos','open-designs')))+
   group('Identidade',input('Título','title',s.title,'text','','','','style')+input('Subtítulo','subtitle',s.subtitle,'text','','','','style')+input('Rodapé','footer',s.footer,'text','','','','style')+
   check('Exibir título','showTitle',s.showTitle,'style')+check('Exibir código de identificação','showId',s.showId,'style')+check('Exibir número sequencial','showNumber',s.showNumber,'style')+check('Exibir QR Code da cartela','showQR',s.showQR,'style')+(s.showQR?number('Lado do QR Code (mm)','qrSize',s.qrSize,8,30,1,'style'):'')+((s.showQR||s.centerMode==='qr')?select('Conteúdo do QR','qrPayload',s.qrPayload,[['registration','Link do cadastro de comprador'],['id','Somente código da cartela']],'style'):'')+check('Exibir rodapé','showFooter',s.showFooter,'style')+
   (p.batch.mode===75?check('Exibir letras BINGO','header',s.header,'style'):'')+
   imgOptions('logo','logomarca',s.logo)+imgOptions('image','arte na cartela',s.image)+number('Opacidade da arte (%)','imageOpacity',s.imageOpacity,0,100,1,'style'))+
   (p.batch.mode===75&&p.batch.centerFree?group('Centro livre',select('Símbolo','centerMode',s.centerMode,[['qr','QR Code da cartela'],['clover4','Trevo de quatro folhas'],['clover3','Trevo de três folhas'],['image','Imagem personalizada'],['text','Texto personalizado'],['blank','Sem símbolo']],'style')+number('Tamanho do símbolo (%)','centerSize',s.centerSize,20,100,1,'style')+color('Cor do símbolo','centerColor',s.centerColor,'style')+check('Exibir grade da célula central','centerGrid',s.centerGrid,'style')+(s.centerMode==='qr'?'':check('Exibir contorno circular','centerOutline',s.centerOutline,'style'))+(s.centerMode==='text'?input('Texto do centro','centerText',s.centerText,'text','','','','style'):'')+imgOptions('centerImage','imagem central',s.centerImage)+'<p>O símbolo não altera a regra do centro livre.'+(s.centerMode==='qr'?' Para imprimir QR, mantenha tamanho suficiente para leitura.':'')+'</p>'):'')+
   '<details open><summary>Tipografia</summary>'+group('',select('Fonte','font',s.font,FONTS,'style')+select('Peso','weight',s.weight,[[400,'Normal'],[500,'Médio'],[700,'Negrito'],[900,'Extra negrito']],'style')+pair(number('Números','numberSize',s.numberSize,MIN_FONT_ADJUSTMENT,25,.1,'style')+number('Título','titleSize',s.titleSize,MIN_FONT_ADJUSTMENT,25,.1,'style'))+
   pair(number('Letras','headerSize',s.headerSize,MIN_FONT_ADJUSTMENT,25,.1,'style')+number('Rodapé / ID','footerSize',s.footerSize,MIN_FONT_ADJUSTMENT,25,.1,'style'))+'<p>0 = automático · negativo = redução percentual (ex.: −20 = 20% menor) · positivo = tamanho fixo em mm.</p>'+select('Formato numérico','numberFormat',s.numberFormat,[['natural','1, 2, 3…'],['two','01, 02, 03…']],'style'))+'</details>'+
   '<details open><summary>Cores</summary>'+group('',pair(color('Fundo','background',s.background,'style')+color('Números','text',s.text,'style'))+pair(color('Título / rodapé','titleColor',s.titleColor,'style')+color('Letras BINGO','headerText',s.headerText,'style'))+pair(number('Opacidade fundo (%)','opacity',s.opacity,0,100,1,'style')+number('Intensidade células (%)','colorOpacity',s.colorOpacity,0,100,1,'style'))+
   (p.batch.mode===90?select('Distribuição de cores','paletteMode',s.paletteMode,[['globe','Por número da bola (5 grupos)'],['columns','Por coluna (9 cores)']],'style'):'')+'<div class="two">'+s.palette.slice(0,p.batch.mode===90&&s.paletteMode==='globe'?5:s.palette.length).map((c,i)=>color(p.batch.mode===75?'BINGO'[i]:s.paletteMode==='globe'?(i*18+1)+'–'+((i+1)*18):'Coluna '+(i+1),'palette:'+i,c,'style')).join('')+'</div>'+button('Restaurar cores do globo','globe-colors'))+'</details>'+
   '<details><summary>Contorno, forma e espaçamento</summary>'+group('',select('Formato da célula','shape',s.shape,[['square','Quadrada / arredondada'],['circle','Circular'],['hex','Hexagonal'],['pill','Pastilha']],'style')+
   pair(color('Moldura','border',s.border,'style')+color('Linhas','cellBorder',s.cellBorder,'style'))+pair(number('Moldura (mm)','borderWidth',s.borderWidth,0,3,.1,'style')+number('Linhas (mm)','cellBorderWidth',s.cellBorderWidth,0,3,.1,'style'))+
   pair(select('Estilo moldura','borderStyle',s.borderStyle,['solid','dashed','dotted','double'],'style')+select('Estilo linhas','cellBorderStyle',s.cellBorderStyle,['solid','dashed','dotted','double'],'style'))+
   pair(number('Cantos cartão (mm)','radius',s.radius,0,15,.1,'style')+number('Cantos célula (mm)','cellRadius',s.cellRadius,0,15,.1,'style'))+pair(number('Margem interna (mm)','padding',s.padding,0,15,.1,'style')+number('Espaço células (mm)','gap',s.gap,0,15,.1,'style')))+'</details>'+
   '<details><summary>Célula individual</summary>'+group('Personalizar posição','<p>Escolha uma célula ou letra para definir cores específicas no estilo atual.</p>'+select('Posição','cellPick','0',Array.from({length:p.batch.mode===75?25:27},(_,i)=>[i,'Linha '+(Math.floor(i/(p.batch.mode===75?5:9))+1)+' · Coluna '+(i%(p.batch.mode===75?5:9)+1)]).concat(p.batch.mode===75?[...Array.from({length:5},(_,i)=>['h'+i,'Letra '+'BINGO'[i]])]:[]),'ui')+'<div id="cellColors"></div>')+'</details>';
 }
 if(tab==='paper'){
  const s=p.paper;
  html=group('Papel',select('Formato','format',s.format,[...Object.keys(PAPER_SIZES),'Personalizado'],'paper')+
   (s.format==='Personalizado'?pair(number('Largura (mm)','width',s.width,40,1000,.1,'paper')+number('Altura (mm)','height',s.height,40,1000,.1,'paper')):'')+
   select('Orientação','orientation',s.orientation,[['portrait','Retrato'],['landscape','Paisagem']],'paper')+color('Cor da folha','background',s.background,'paper')+check('Linhas de recorte','cut',s.cut,'paper'))+
   group('Distribuição',select('Modo','layout',s.layout,[['grid','Grade automática'],['free','Posicionamento livre']],'paper')+
   select('Atalho de quantidade','preset','custom',[['custom','Escolher…'],...Array.from([1,2,4,5,6,8,9,10,12,16,20,24,30,40,50,60],n=>[n,n+' cartelas'] )],'ui')+
   '<div class="three">'+number('Colunas','columns',distDraft.columns,1,30,1,'dist')+number('Linhas','rows',distDraft.rows,1,30,1,'dist')+number('Cartelas','count',distDraft.count,1,900,1,'dist')+'</div>'+
   pair(number('Margens (mm)','margin',s.margin,0,100,.1,'paper')+number('Espaço (mm)','gap',s.gap,0,30,.1,'paper'))+
   button('Aplicar distribuição','apply-grid','primary')+button('Adicionar cartela livre','add-slot')+button('Modelo de 5 cartelas livres','five-layout')+
   '<p>No modo livre, arraste ou redimensione cada cartela. O modelo da folha se repete nas demais páginas. A quantidade não é limitada a oito ou dezesseis; a área física do papel define o limite prático.</p>');
 }
 if(tab==='elements'){
  html=group('Adicionar à folha',button('Imagem / foto de fundo','add-image','primary')+button('Texto ou título','add-text')+button('Retângulo ou forma','add-shape')+button('Nova cartela','add-slot')+button('Biblioteca de imagens','assets')+
   '<p>Os elementos se repetem em todas as folhas. Use as propriedades e camadas para organizar o conteúdo acima ou abaixo das cartelas.</p>')+
   group('Alinhamento',button('Centralizar elemento na folha','center-layer')+button('Preencher folha com imagem','fill-image')+button('Duplicar elemento','duplicate')+button('Excluir selecionado','remove')+
   '<p>Altere posição e tamanho com precisão em milímetros ou arraste diretamente na folha.</p>');
 }
 if(tab==='lots')html=lotMarkup();
 if(tab==='prizes')html=patternMarkup();
 if(tab==='elements')html+=group('Seleção e alinhamento','<p>Shift ou Ctrl + clique para selecionar vários.</p>'+pair(button('Agrupar','group')+button('Desagrupar','ungroup'))+pair(button('Copiar','copy')+button('Colar','paste'))+pair(button('Copiar estilo','copy-style')+button('Colar estilo','paste-style'))+pair(button('Bloquear seleção','lock-all')+button('Desbloquear','unlock-all'))+[['left','Esquerda'],['center-x','Centro horizontal'],['right','Direita'],['top','Topo'],['center-y','Centro vertical'],['bottom','Base'],['spread-x','Distribuir horizontal'],['spread-y','Distribuir vertical']].map(([a,l])=>button(l,'align:'+a)).join(''));
 panel.innerHTML=html;
 if(toolQuery){const q=toolQuery.toLocaleLowerCase('pt-BR');panel.querySelectorAll('.group').forEach(g=>g.hidden=!g.textContent.toLocaleLowerCase('pt-BR').includes(q))}
 if(!advanced&&tab==='design')panel.querySelectorAll('details').forEach((d,i)=>{if(i>=2&&!openDetails.has(d.querySelector('summary')?.firstChild?.textContent?.trim()))d.open=false});
 panel.querySelectorAll('details').forEach(d=>{const name=d.querySelector('summary')?.firstChild?.textContent?.trim();if(openDetails.has(name))d.open=openDetails.get(name)});
 if(tab==='design')renderCellColors();
 renderTabs();
}
let selectedCell='0';
function editorCellIndex(s){if(selectedCell.startsWith('h'))return Number(selectedCell.slice(1));const i=Number(selectedCell),slot=chosen()?.kind==='card'?p.slots.indexOf(chosen()):0,card=pageCard(p,page,Math.max(0,slot));return cardPaletteIndex(p.batch.mode,card?.cells[i],i,s.paletteMode)}
function renderCellColors(){
 const out=$('cellColors');if(!out)return;const sel=$('leftPanel').querySelector('[data-field=cellPick]');if(sel){if([...sel.options].some(o=>o.value===selectedCell))sel.value=selectedCell;else selectedCell=sel.value}
 const s=styleTarget(),c=s.cellOverrides[selectedCell],idx=editorCellIndex(s);
 out.innerHTML=pair(color('Fundo','cellBg',c?.bg||mix(s.background,s.palette[idx],s.colorOpacity),'cell')+color('Texto','cellText',c?.text||s.text,'cell'))+button('Restaurar cores da célula','reset-cell');
}
function renderInspector(){
 const o=chosen();$('selectionHint').textContent=o?(selectedObjects().length>1?selectedObjects().length+' elementos selecionados · ':'')+o.name+(o.kind==='card'?' · slot de impressão':' · '+({image:'imagem',text:'texto',shape:'forma'}[o.kind])):'Selecione uma cartela ou elemento na folha.';
 let html=o?group('',input('Nome da camada','name',o.name,'text','','','','object')+check('Bloquear movimento e tamanho','locked',o.locked,'object')+
  pair(number('Posição X (mm)','x',round(o.x),-1000,1000,.1,'object')+number('Posição Y (mm)','y',round(o.y),-1000,1000,.1,'object'))+
  pair(number('Largura (mm)','w',round(o.w),3,1000,.1,'object')+number('Altura (mm)','h',round(o.h),3,1000,.1,'object'))+
  pair(number('Rotação (°)','rotation',o.rotation,-360,360,1,'object')+number('Opacidade (%)','alpha',o.alpha,0,100,1,'object'))+
  (o.kind==='card'?button('Editar aparência desta cartela','edit-slot'):'')+
  (o.kind!=='card'?select('Posição na pilha','behind',o.behind?'true':'false',[['true','Atrás das cartelas'],['false','À frente das cartelas']],'object'):'')+
  (o.kind==='image'?select('Ajuste da imagem','fit',o.fit,[['cover','Preencher / recortar'],['contain','Encaixar'],['fill','Esticar']],'object')+button('Trocar imagem','replace-layer-image')+button('Preencher folha','fill-image'):'')+
  (o.kind==='text'?'<label>Texto<textarea data-group="object" data-field="text" rows="3">'+esc(o.text)+'</textarea></label>'+select('Fonte','font',o.font,FONTS,'object')+pair(number('Tamanho (mm)','size',o.size,1,80,.1,'object')+color('Cor','color',o.color,'object'))+select('Alinhamento','align',o.align,[['left','Esquerda'],['center','Centro'],['right','Direita']],'object')+select('Peso','weight',o.weight,[400,500,700,900],'object'):'')+
  (o.kind==='shape'?select('Forma','shape',o.shape,[['rect','Retângulo'],['ellipse','Elipse'],['line','Linha']],'object')+color('Preenchimento','fill',o.fill,'object')+check('Gradiente','gradient',o.gradient,'object')+(o.gradient?color('Segunda cor','fill2',o.fill2||'#ffffff','object'):'')+number('Sombra (mm)','shadow',o.shadow||0,0,20,.5,'object')+number('Cantos (mm)','radius',o.radius,0,100,.1,'object'):'')+
  pair(button('Centralizar','center-layer')+button('Duplicar','duplicate'))+button('Excluir elemento','remove')):'<p>Arraste uma cartela na folha ou selecione uma camada para ajustar suas propriedades.</p>';
 $('properties').innerHTML=html;
 const all=[...p.layers.filter(o=>!o.behind).reverse(),...p.slots.slice().reverse(),...p.layers.filter(o=>o.behind).reverse()];
 $('layers').innerHTML='<div class="layer-list">'+all.map(o=>'<div class="layer-row"><button data-select="'+esc(o.id)+'" aria-pressed="'+((o.id===selected||multi.has(o.id)))+'">'+(o.locked?'▣ ':'')+esc(o.name)+'</button><button data-order="up" data-id="'+esc(o.id)+'" aria-label="Subir '+esc(o.name)+'">↑</button><button data-order="down" data-id="'+esc(o.id)+'" aria-label="Descer '+esc(o.name)+'">↓</button></div>').join('')+'</div>';
}
function rgb(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))}
function mix(bg,fg,opacity){const a=rgb(bg),b=rgb(fg),t=opacity/100;return '#'+a.map((n,i)=>Math.round(n+(b[i]-n)*t).toString(16).padStart(2,'0')).join('')}
function rgba(hex,alpha){return 'rgba('+rgb(hex).join(',')+','+alpha/100+')'}
function image(src,cls,alt=''){const i=el('img',cls);i.src=src;i.alt=alt;return i}
function qrValue(card,s){return s.qrPayload==='registration'?cardRegistrationUrl(card.id):card.id}
function renderTicket(card,o){
 const s=o.style||p.style,mode=p.batch.mode,cols=mode===75?5:9,rows=mode===75?5:3;
 const node=el('div','ticket model-'+s.model+' shape-'+s.shape),type=cardTypography(s,o,mode);
 const vars={'--font':s.font,'--weight':s.weight,'--cols':cols,'--rows':rows,'--number-color':s.text,'--title-color':s.titleColor,'--card-bg':rgba(s.background,s.opacity),'--border':s.border,'--cell-border':s.cellBorder,'--bw':mm(s.borderWidth),'--cbw':mm(s.cellBorderWidth),'--bs':s.borderStyle,'--cbs':s.cellBorderStyle,'--radius':mm(s.radius),'--cell-radius':mm(s.cellRadius),'--pad':mm(s.padding),'--gap':mm(s.gap),'--number-size':mm(type.number),'--title-size':mm(type.title),'--header-size':mm(type.header),'--footer-size':mm(type.footer)};
 for(const [k,v] of Object.entries(vars))node.style.setProperty(k,String(v));
 if(s.image){const img=image(s.image,'ticket-bg');img.style.opacity=s.imageOpacity/100;node.append(img)}
 if(s.showTitle||s.showId||s.logo||s.showNumber||s.showQR){
  const head=el('div','ticket-head');
  if(s.logo)head.append(image(s.logo,'ticket-logo','Logomarca'));
  const title=el('div');if(s.showTitle){const b=el('strong');b.textContent=s.title;title.append(b);if(s.subtitle){const sub=el('small');sub.textContent=s.subtitle;title.append(sub)}}head.append(title);
  if(s.showId||s.showNumber){const code=el('div','code');if(s.showNumber){const seq=el('strong');seq.textContent='Nº '+String(card.number).padStart(5,'0');code.append(seq)}if(s.showId){const id=el('small');id.textContent=card.id;code.append(id)}head.append(code)}if(s.showQR)head.append(qrCanvas(qrValue(card,s),Math.min(s.qrSize,o.w*.28,o.h*.23)));node.append(head);
 }
 if(mode===75&&s.header){
  const h=el('div','bingo-head');
  [...'BINGO'].forEach((l,i)=>{const span=el('span');const ov=s.cellOverrides['h'+i];span.textContent=l;span.style.background=ov?.bg||s.palette[i];span.style.color=ov?.text||s.headerText;h.append(span)});node.append(h);
 }
 const cells=el('div','cells');
 card.cells.forEach((n,i)=>{
  const free=n===null&&mode===75,empty=n===null&&mode===90,c=el('div','cell'+(free?' free':empty?' empty':''));
  const ov=s.cellOverrides[String(i)];
  if(!empty){c.style.background=ov?.bg||(s.model==='plain'?'transparent':free?s.background:mix(s.background,s.palette[cardPaletteIndex(mode,n,i,s.paletteMode)],s.colorOpacity));c.style.color=ov?.text||s.text}
  if(free){
   c.classList.toggle('free-no-grid',!s.centerGrid);
   if(s.centerMode!=='blank'){
    const mark=el('div','center-mark'+(s.centerMode==='qr'?' center-qr-mark':s.centerOutline?' center-ring':''));mark.style.setProperty('--center-size',s.centerSize+'%');mark.style.setProperty('--center-height',s.centerSize+'cqh');mark.style.color=s.centerColor;mark.setAttribute('aria-label','Centro livre');
    if(s.centerMode==='qr'){const q=qrCanvas(qrValue(card,s),s.qrSize);q.classList.add('center-qr');mark.append(q)}else if(s.centerMode==='image'&&s.centerImage)mark.append(image(s.centerImage,'','Centro livre'));
    else if(s.centerMode==='text')mark.textContent=s.centerText;
    else if(s.centerMode.startsWith('clover')){const clover=el('div','clover '+s.centerMode);for(let j=0;j<(s.centerMode==='clover4'?4:3);j++)clover.append(el('i'));clover.append(el('b'));mark.append(clover)}
    c.append(mark);
   }
  }
  else if(!empty)c.textContent=s.numberFormat==='two'?String(n).padStart(2,'0'):String(n);cells.append(c)
 });node.append(cells);
 if((s.showFooter&&s.footer)||mode===90){const ft=el('div','ticket-foot');const text=el('span');text.textContent=s.showFooter?s.footer:'';ft.append(text);if(mode===90){const sn=el('span');sn.textContent='Faixa '+card.strip;ft.append(sn)}node.append(ft)}
 return node;
}
function place(node,o){
 node.style.left=mm(o.x);node.style.top=mm(o.y);node.style.width=mm(o.w);node.style.height=mm(o.h);node.style.transform='rotate('+o.rotation+'deg)';node.style.opacity=o.alpha/100;
}
function objectNode(o,card,print=false){
 if(o.kind==='card'&&!card&&print)return null;
 const node=el('div','sheet-object'+(o.locked?' locked':'')+(!print&&(o.id===selected||multi.has(o.id))?' selected':''));
 if(!print)node.dataset.object=o.id;place(node,o);
 if(o.kind==='card'){if(card){node.append(renderTicket(card,o));if(p.paper.cut)node.classList.add('cut-mark')}else{const blank=el('div','slot-empty');blank.textContent='Slot vazio';node.append(blank)}}
 if(o.kind==='image'&&o.src){const img=image(o.src,'art-image',o.name);img.style.objectFit=o.fit;node.append(img)}
 if(o.kind==='text'){const t=el('div','art-text');t.textContent=o.text;t.style.color=o.color;t.style.fontFamily=o.font;t.style.fontSize=mm(o.size);t.style.fontWeight=o.weight;t.style.textAlign=o.align;t.style.justifyContent={left:'flex-start',center:'center',right:'flex-end'}[o.align];node.append(t)}
 if(o.kind==='shape'){const shape=el('div','art-shape');shape.style.background=o.gradient?'linear-gradient(135deg,'+o.fill+','+(o.fill2||'#ffffff')+')':o.fill;if(o.shadow)shape.style.boxShadow='0 '+mm(o.shadow/2)+' '+mm(o.shadow)+' #0005';shape.style.borderRadius=o.shape==='ellipse'?'50%':mm(o.radius);if(o.shape==='line'){shape.style.height='1mm';shape.style.marginTop=mm(o.h/2)}node.append(shape)}
 if(!print){const handle=el('span','resize-handle');handle.dataset.resize='true';node.append(handle)}
 return node;
}
function fillSheet(sheet,index,print=false,onlyId=''){
 const {w,h}=paperSize(p.paper);sheet.style.width=mm(w);sheet.style.height=mm(h);sheet.style.background=p.paper.background;
 const frag=document.createDocumentFragment();const append=o=>{if(o)frag.append(o)};
 p.layers.filter(o=>o.behind).forEach(o=>append(objectNode(o,null,print)));
 p.slots.forEach((o,i)=>{const card=pageCard(p,index,i);if(!onlyId||card?.id===onlyId)append(objectNode(o,card,print))});
 p.layers.filter(o=>!o.behind).forEach(o=>append(objectNode(o,null,print)));
 sheet.replaceChildren(frag);
}
function scaleSheet(){
 const {w,h}=paperSize(p.paper),area=$('canvasArea'),sheet=$('sheet'),z=$('zoom').value;
 const fit=Math.min((Math.max(100,area.clientWidth-48))/(w*96/25.4),(Math.max(100,area.clientHeight-48))/(h*96/25.4));
 const scale=z==='fit'?Math.max(.12,Math.min(1,fit)):Number(z);
 sheet.style.transform='scale('+scale+')';$('sheetFrame').style.width=w*96/25.4*scale+'px';$('sheetFrame').style.height=h*96/25.4*scale+'px';
}
function allCardsLocked(){return p.slots.length>0&&p.slots.every(o=>o.locked)}
function renderCardLock(){
 const b=$('lockCards'),locked=allCardsLocked(),label=locked?'Desbloquear todas as cartelas':'Bloquear todas as cartelas';
 b.setAttribute('aria-pressed',String(locked));b.setAttribute('aria-label',label);b.setAttribute('title',label);$('cardLockIcon').textContent=locked?'🔒':'🔓';
}
function toggleCardsLock(){
 const lock=!allCardsLocked();
 if(mutate(()=>p.slots.forEach(o=>o.locked=lock)))message(lock?'Todas as cartelas bloqueadas.':'Todas as cartelas desbloqueadas.');
}
function resetCards(){
 if(mutate(()=>{resetCardPositions(p);distDraft=makeDist()}))message('Posições, tamanhos e rotações das cartelas restaurados. Números e estilos preservados.');
}
function renderSheet(){renderCardLock();
 page=clamp(page,0,Math.max(0,projectPages(p)-1));const sheet=$('sheet');sheet.classList.toggle('grid-on',grid);fillSheet(sheet,page);scaleSheet();
 const {w,h}=paperSize(p.paper);$('paperInfo').textContent=p.paper.format+' · '+round(w)+' × '+round(h)+' mm · '+(p.paper.layout==='grid'?'Grade automática':'Posicionamento livre');
 $('pageNum').max=projectPages(p);$('pageNum').value=page+1;$('pageTotal').textContent='/ '+projectPages(p);$('prevPage').disabled=page===0;$('nextPage').disabled=page===projectPages(p)-1;
 $('stats').textContent=p.batch.cards.length+' cartelas únicas · '+(p.batch.cards.length*p.copies)+' impressões · '+p.slots.length+' por folha';
 $('warning').textContent=layoutWarning(p).join(' ');
}
function renderAll(){multi=new Set([...multi].filter(id=>find(id)));$('projectName').value=p.name;if(scope==='selected'&&chosen()?.kind!=='card')scope='all';renderLeft();renderInspector();renderSheet();historyButtons()}
function selectObject(id,extend=false){const o=find(id);if(!extend)multi.clear();if(o){const ids=o.groupId?[...p.slots,...p.layers].filter(a=>a.groupId===o.groupId).map(a=>a.id):[id];const remove=extend&&ids.every(i=>multi.has(i)||i===selected);for(const i of ids){if(remove)multi.delete(i);else multi.add(i)}selected=remove?[...multi].at(-1)||null:id}else{selected=null;multi.clear()}if(chosen()?.kind!=='card'&&scope==='selected')scope='all';if(tab==='design')renderLeft();renderInspector();document.querySelectorAll('#sheet [data-object]').forEach(n=>n.classList.toggle('selected',n.dataset.object===selected||multi.has(n.dataset.object)))}
function setModel(model){
 const s=styleTarget(),next=defaultStyle(p.batch.mode,model);for(const key of ['title','subtitle','footer','centerText','centerImage','centerMode','centerSize','centerGrid','centerOutline','centerColor','showQR','qrSize','qrPayload','logo','image','imageOpacity','showId','showNumber','showTitle','showFooter'])if(key!=='title'||s.title!==defaultStyle(p.batch.mode,s.model).title)next[key]=s[key];
 mutate(()=>{const o=chosen();if(scope==='selected'&&o?.kind==='card')selectedObjects().filter(a=>a.kind==='card').forEach(a=>a.style=clone(next));else p.style=next});
}
function regenerateGrid(cols,rows,count){
 const slots=gridSlots(p.paper,cols,rows,count,p.batch.mode===90?'column':'row');slots.forEach((o,i)=>{o.id=uid();const old=p.slots[i];if(old?.style)o.style=old.style;if(old)o.locked=old.locked});
 p.slots=slots;p.paper.columns=cols;p.paper.rows=rows;p.paper.count=slots.length;p.paper.layout='grid';p.paper.gridVariant='standard';distDraft=makeDist();selected=null;
}
function generate(){
 if(p.management.sealed){message('Crie um novo projeto para gerar outro lote. Os números distribuídos estão bloqueados.',true);return}
 if(!confirm('Gerar um novo lote? Os números e códigos atuais serão substituídos neste projeto.'))return;
 if(mutate(()=>{
  const oldMode=p.batch.mode;p.batch=generateBatch(draft);p.management=normalizeManagement(null,p.batch);page=0;
  if(oldMode!==p.batch.mode){p.style=defaultStyle(p.batch.mode);p.slots.forEach(o=>o.style=null);regenerateGrid(p.batch.mode===90?1:2,p.batch.mode===90?6:2,p.batch.mode===90?6:4)}
  draft=makeDraft();
 }))message('Novo lote gerado.');
}
function newObject(kind){
 const {w,h}=paperSize(p.paper);
 const base={id:uid(),kind,name:({card:'Cartela ',image:'Imagem ',text:'Texto ',shape:'Forma '})[kind]+(kind==='card'?p.slots.length+1:p.layers.length+1),x:8,y:8,w:Math.min(90,w-16),h:Math.min(100,h-16),rotation:0,alpha:100,locked:false};
 if(kind==='card')return {...base,h:Math.min(p.batch.mode===90?40:100,h-16),style:null};
 return {...base,h:kind==='text'?20:60,src:'',text:'GRANDE BINGO',color:'#15304c',fill:'#b9d7ed',font:'Arial',size:8,weight:700,align:'center',fit:'cover',shape:'rect',gradient:false,fill2:'#ffffff',shadow:0,radius:2,behind:true};
}
function addSlot(){if(p.slots.length>=900){message('Limite de segurança: 900 posições por folha.',true);return}mutate(()=>{const o=newObject('card');p.slots.push(o);p.paper.layout='free';p.paper.count=p.slots.length;distDraft=makeDist();multi.clear();selected=o.id})}
function addLayer(kind,src=''){if(p.layers.length>=100){message('Limite de segurança: 100 elementos por folha.',true);return}mutate(()=>{const o=newObject(kind);if(kind==='image'){const {w,h}=paperSize(p.paper);Object.assign(o,{src,x:0,y:0,w,h,name:'Arte de fundo'})}p.layers.push(o);multi.clear();selected=o.id;p.paper.layout='free'})}
function applyPreset(n){const count=Number(n);if(!Number.isInteger(count)||count<1)return;try{distDraft=suggestGrid(p.paper,count,p.batch.mode);renderLeft()}catch(e){message(e.message,true)}}
function fitImage(o){const {w,h}=paperSize(p.paper);Object.assign(o,{x:0,y:0,w,h,rotation:0})}
function changeObject(fn){const o=chosen();if(!o){message('Selecione um elemento.',true);return}mutate(()=>{fn(o);if(o.kind==='card')p.paper.layout='free'})}
function removeObject(){const o=chosen();if(!o)return;if(o.locked){message('Desbloqueie o elemento antes de excluir.',true);return}if(o.kind==='card'&&p.slots.length===1){message('Mantenha pelo menos uma cartela por folha.',true);return}mutate(()=>{p.slots=p.slots.filter(x=>x.id!==o.id);p.layers=p.layers.filter(x=>x.id!==o.id);p.paper.count=p.slots.length;distDraft=makeDist();selected=null;p.paper.layout='free'})}
function duplicate(){const o=chosen();if(!o)return;if((o.kind==='card'?p.slots.length>=900:p.layers.length>=100)){message('Limite de elementos atingido.',true);return}mutate(()=>{const copy=clone(o);copy.id=uid();copy.name+=' · cópia';copy.x+=4;copy.y+=4;copy.locked=false;copy.groupId=null;(o.kind==='card'?p.slots:p.layers).push(copy);selected=copy.id;p.paper.layout='free';p.paper.count=p.slots.length;distDraft=makeDist()})}
function moveOrder(id,dir){const o=find(id);if(!o)return;mutate(()=>{if(o.kind==='card'){const i=p.slots.indexOf(o),j=i+(dir==='up'?1:-1);if(j>=0&&j<p.slots.length){if(o.locked||p.slots[j].locked)throw Error('Desbloqueie as cartelas antes de alterar a ordem.');[p.slots[i],p.slots[j]]=[p.slots[j],p.slots[i]]}}else{const i=p.layers.indexOf(o),same=p.layers.map((v,i)=>v.behind===o.behind?i:-1).filter(i=>i>=0),j=same[same.indexOf(i)+(dir==='up'?1:-1)];if(j!==undefined)[p.layers[i],p.layers[j]]=[p.layers[j],p.layers[i]];else o.behind=dir==='down'}selected=id})}
function handleField(e){
 const t=e.target,key=t.dataset.field,g=t.dataset.group;if(!key||!g)return;
 let value=t.type==='checkbox'?t.checked:t.value;
 if(t.type==='number'){value=Number(value);if(!Number.isFinite(value)){renderAll();return}value=clamp(value,Number(t.min||-1000),Number(t.max||1000))}
 if(g==='lot'){if(key==='query'){lotQuery=value;lotPage=0;renderLeft()}else if(key==='filter'){lotFilter=value;lotPage=0;renderLeft()}else if(key==='eligibility')mutate(()=>p.management.eligibility=value);return}
 if(g==='lot-status'){mutate(()=>{if(value==='available')delete p.management.statuses[key];else p.management.statuses[key]=value});return}
 if(g==='pattern'){if(key==='name'){patternName=value;return}if(key==='preset'){patternCells=new Set(patternPresets[value]||[]);renderLeft();return}mutate(()=>{p.management[key]=value;p.management=normalizeManagement(p.management,p.batch)});return}
 if(g==='draft'){draft[key]=key==='mode'?Number(value):value;if(key==='mode'){draft.quantity=draft.mode===90?4:24;draft.centerFree=true;draft.ordered=true;renderLeft()}return}
 if(g==='dist'){distDraft[key]=Math.round(value);return}
 if(g==='ui'){
  if(key==='scope'){scope=value;renderLeft()}
  if(key==='preset')applyPreset(value);
  if(key==='cellPick'){selectedCell=value;renderCellColors()}
  return;
 }
 if(g==='project'){mutate(()=>p.copies=Math.round(value));return}
 if(g==='style'){mutate(()=>{if(key.startsWith('palette:')){const a=[...styleTarget().palette];a[Number(key.split(':')[1])]=value;setStyle('palette',a)}else if(key==='paletteMode'){setStyle(key,value);setStyle('palette',value==='globe'?defaultStyle(p.batch.mode).palette:cardColumnPalette(p.batch.mode))}else setStyle(key,key==='weight'?Number(value):value)});return}
 if(g==='cell'){mutate(()=>{const s=styleTarget(),over=clone(s.cellOverrides),idx=editorCellIndex(s);over[selectedCell]||={bg:mix(s.background,s.palette[idx],s.colorOpacity),text:s.text};over[selectedCell][key==='cellBg'?'bg':'text']=value;setStyle('cellOverrides',over)});return}
 if(g==='paper'){mutate(()=>{p.paper[key]=value;if(['format','orientation','width','height','margin','gap'].includes(key)&&p.paper.layout==='grid'){if(p.slots.some(o=>o.locked))p.paper.layout='free';else regenerateGrid(p.paper.columns,p.paper.rows,p.paper.count)}});return}
 if(g==='object'&&chosen()){
  const o=chosen();if(o.locked&&['x','y','w','h','rotation'].includes(key)){message('Desbloqueie o elemento antes de alterar sua geometria.',true);renderInspector();return}
  changeObject(a=>{a[key]=key==='behind'?value==='true':key==='weight'?Number(value):value});
 }
}
function loadImage(action){uploadTarget=action;$('imageFile').value='';$('imageFile').click()}
$('imageFile').addEventListener('change',async e=>{
 const f=e.target.files[0],action=uploadTarget;uploadTarget=null;if(!f)return;
 if(!['image/png','image/jpeg','image/webp','image/gif'].includes(f.type)||f.size>5_500_000){message('Envie PNG, JPEG, WebP ou GIF de até 5,5 MB.',true);return}
 try{const src=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(f)});
  if(!allowedImage(src))throw Error('Imagem inválida ou muito grande.');
  dbOp('readwrite',s=>s.put({id:uid(),name:f.name.slice(0,100),src}),'assets').catch(()=>{});
  if(action==='layer')addLayer('image',src);else if(action?.startsWith('replace:')){const o=find(action.slice(8));if(o)mutate(()=>o.src=src)}
  else if(action){mutate(()=>{setStyle(action,src);if(action==='centerImage')setStyle('centerMode','image')})}
 }catch(e){message(e.message||'Falha ao ler a imagem.',true)}
});
function runAction(action){
 if(action.startsWith('align:'))return mutate(()=>{alignObjects(selectedObjects(),action.slice(6),paperSize(p.paper));p.paper.layout='free'});
 if(action.startsWith('pattern-cell:')){const pos=Number(action.slice(13));if(patternCells.has(pos))patternCells.delete(pos);else patternCells.add(pos);return renderLeft()}
 if(action.startsWith('pattern-delete:'))return mutate(()=>{p.management.patterns.splice(Number(action.slice(15)),1);p.management=normalizeManagement(p.management,p.batch)});
 if(action.startsWith('buyer:'))return editBuyer(action.slice(6));
 if(action.startsWith('reprint:'))return reprintCard(action.slice(8));
 if(action.startsWith('image:'))return loadImage(action.slice(6));
 if(action.startsWith('clear-image:'))return mutate(()=>{const key=action.slice(12);setStyle(key,'');if(key==='centerImage')setStyle('centerMode','clover4')});
 switch(action){
  case 'lots':tab='lots';return renderLeft();
  case 'lot-prev':lotPage=Math.max(0,lotPage-1);return renderLeft();
  case 'lot-next':lotPage++;return renderLeft();
  case 'pattern-add':return mutate(()=>{const old=p.management.patterns.length;const m=normalizeManagement({...p.management,patterns:[...p.management.patterns,{name:patternName,positions:[...patternCells]}]},p.batch);if(m.patterns.length===old)throw Error('Selecione pelo menos duas posições marcáveis, sem repetir padrões. Limite: 20.');p.management=m;patternCells.clear();patternName=''});
  case 'group':return mutate(()=>{const a=selectedObjects();if(a.length<2)throw Error('Selecione dois ou mais elementos.');const id=uid();a.forEach(o=>o.groupId=id)});
  case 'ungroup':return mutate(()=>selectedObjects().forEach(o=>o.groupId=null));
  case 'lock-all':case 'unlock-all':return mutate(()=>selectedObjects().forEach(o=>o.locked=action==='lock-all'));
  case 'copy':clipboard=selectedObjects().map(clone);return message(clipboard.length+' elemento(s) copiado(s).');
  case 'paste':return pasteObjects();
  case 'copy-style':{const o=chosen();if(!o)return message('Selecione um elemento.',true);copiedStyle=o.kind==='card'?{kind:'card',style:clone(o.style||p.style)}:{kind:o.kind,props:Object.fromEntries(['color','fill','fill2','gradient','shadow','font','size','weight','align','fit','shape','radius','alpha'].map(k=>[k,o[k]]))};return message('Estilo copiado.')}
  case 'paste-style':return mutate(()=>{if(!copiedStyle)throw Error('Copie um estilo primeiro.');for(const o of selectedObjects().filter(o=>o.kind===copiedStyle.kind)){if(o.kind==='card')o.style=clone(copiedStyle.style);else Object.assign(o,copiedStyle.props)}});
  case 'assets':return openAssets();
  case 'versions':return openVersions();
  case 'backup':return backupLocal();
  case 'generate':return generate();
  case 'apply-grid':return mutate(()=>{if(p.slots.some(o=>o.locked))throw Error('Desbloqueie as cartelas para aplicar outra distribuição ou use Restaurar posições.');if(distDraft.count>distDraft.columns*distDraft.rows)throw Error('A quantidade deve caber nas linhas e colunas escolhidas.');regenerateGrid(distDraft.columns,distDraft.rows,distDraft.count)});
  case 'five-layout':return mutate(()=>{if(p.slots.some(o=>o.locked))throw Error('Desbloqueie as cartelas para aplicar outra distribuição.');regenerateGrid(2,3,5);p.paper.layout='free';p.paper.gridVariant='five';const last=p.slots[4];last.x=(paperSize(p.paper).w-last.w)/2;selected=last.id});
  case 'add-slot':return addSlot();
  case 'add-image':return loadImage('layer');
  case 'add-text':return addLayer('text');
  case 'add-shape':return addLayer('shape');
  case 'center-layer':return changeObject(o=>{if(o.locked)throw Error('Desbloqueie o elemento.');const {w,h}=paperSize(p.paper);o.x=(w-o.w)/2;o.y=(h-o.h)/2});
  case 'fill-image':return changeObject(o=>{if(o.kind!=='image')throw Error('Selecione uma imagem.');if(o.locked)throw Error('Desbloqueie a imagem.');fitImage(o)});
  case 'replace-layer-image':return loadImage('replace:'+selected);
  case 'duplicate':return duplicate();
  case 'remove':return removeObject();
  case 'edit-slot':scope='selected';tab='design';return renderLeft();
  case 'reset-slot':return mutate(()=>{if(chosen()?.kind==='card')chosen().style=null});
  case 'reset-all-slots':return mutate(()=>p.slots.forEach(o=>o.style=null));
  case 'reset-cell':return mutate(()=>{const a=clone(styleTarget().cellOverrides);delete a[selectedCell];setStyle('cellOverrides',a)});
  case 'export-project':return download(p,'projeto-'+p.name+'.json');
  case 'export-design':return download(designFromProject(p),'modelo-'+p.name+'.json');
  case 'save-design':return saveDesign();
  case 'open-designs':return openDesigns();
  case 'globe-colors':return mutate(()=>{setStyle('paletteMode','globe');setStyle('palette',defaultStyle(p.batch.mode).palette)});
  case 'send-lot':return sendLot();
  case 'export-batch':sealDistributed();return download({...p.batch,copies:p.copies,name:p.name,management:{...p.management,sealed:true}},'lote-'+p.batch.id+'.json');
  case 'export-csv':return downloadCsv();
  case 'import':$('importFile').value='';return $('importFile').click();
 }
}
function download(value,name,type='application/json'){
 const blob=new Blob([typeof value==='string'?value:JSON.stringify(value,null,2)],{type});const url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download=name.replace(/[\\/:*?"<>|]/g,'_');document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);message('Arquivo exportado.');
}
function downloadCsv(){
 const mode=p.batch.mode,n=mode===75?25:27,quote=v=>'"'+String(v??'').replaceAll('"','""')+'"';
 const lines=[['codigo','cartela','faixa','modalidade','centro_livre','situacao',...Array.from({length:n},(_,i)=>'posicao_'+(i+1))].join(';'),...p.batch.cards.map(c=>[c.id,c.number,c.strip,mode,p.batch.centerFree,p.management.statuses[c.id]||'available',...c.cells].map(quote).join(';'))];
 download('\ufeff'+lines.join('\r\n'),'lote-'+p.batch.id+'.csv','text/csv;charset=utf-8');
}
$('importFile').addEventListener('change',async e=>{
 const f=e.target.files[0];if(!f)return;
 try{
  if(f.size>80_000_000)throw Error('Arquivo muito grande.');
  const value=JSON.parse(await f.text());
  if(value.schema==='globo-bingo.project'){
   const next=normalizeProject(value);if(!confirm('Abrir este projeto e substituir o editor atual?'))return;
   mutate(()=>{p=next;draft=makeDraft();distDraft=makeDist();selected=null;multi.clear();page=0;savedId=null});
  }else if(value.schema==='globo-bingo.studio-backup'&&value.version===1){
   const next=normalizeProject(value.project);if(!confirm('Restaurar backup e adicionar projetos/modelos ao armazenamento local?'))return;
   for(const name of ['projects','designs','versions','assets'])for(const item of (Array.isArray(value.stores?.[name])?value.stores[name]:[]).slice(0,500)){if(!item||typeof item.id!=='string')continue;if(name==='assets'&&!allowedImage(item.src))continue;if(name==='projects'||name==='versions'){item.project=normalizeProject(item.project);item.updatedAt=String(item.updatedAt||'');}if(name==='designs'){if(!item.design||!['75','90'].includes(String(item.design.mode)))continue;item.updatedAt=String(item.updatedAt||'');}await dbOp('readwrite',s=>s.put(item),name)}
   p=next;savedId=null;dirty=true;undo=[];redo=[];selected=null;multi.clear();draft=makeDraft();distDraft=makeDist();page=0;renderAll();scheduleDraft();
  }else if(value.schema==='globo-bingo.design'){
   const next=applyDesign(p,value);mutate(()=>{p=next;distDraft=makeDist();selected=null;page=0});
  }else if(value.schema==='globo-bingo.batch'){
   const next=validateBatch(value);if(!confirm('Importar este lote e substituir os números atuais?'))return;
   mutate(()=>{const mode=p.batch.mode;if(p.management.sealed)throw Error('Crie outro projeto antes de importar outro lote.');p.batch=clone(next);p.management=normalizeManagement(value.management,p.batch);p.copies=clamp(Math.round(Number(value.copies)||1),1,100);if(mode!==next.mode){p.style=defaultStyle(next.mode);p.slots.forEach(o=>o.style=null);regenerateGrid(next.mode===90?1:2,next.mode===90?6:2,next.mode===90?6:4)}draft=makeDraft();page=0});
  }else throw Error('Tipo de JSON não reconhecido.');
  message('Arquivo importado.');
 }catch(e){message('Importação recusada: '+e.message,true)}
});
function db(){return new Promise((resolve,reject)=>{const req=indexedDB.open('globo-bingo-studio',3);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('projects'))req.result.createObjectStore('projects',{keyPath:'id'});for(const name of ['designs','drafts','versions','assets'])if(!req.result.objectStoreNames.contains(name))req.result.createObjectStore(name,{keyPath:'id'})};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
async function dbOp(mode,fn,store='projects'){const conn=await db();try{return await new Promise((resolve,reject)=>{const tx=conn.transaction(store,mode),req=fn(tx.objectStore(store));tx.oncomplete=()=>resolve(req.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})}finally{conn.close()}}
async function saveProject(){try{const id=savedId||uid();await dbOp('readwrite',s=>s.put({id,name:p.name,updatedAt:new Date().toISOString(),project:clone(p)}));savedId=id;dirty=false;await saveVersion(id);scheduleDraft();message('Projeto salvo neste navegador.')}catch(e){message('Não foi possível salvar localmente. Exporte o projeto JSON. '+(e.message||''),true)}}
async function openSaved(){
 try{const list=await dbOp('readonly',s=>s.getAll());$('savedList').replaceChildren();
  if(!list.length){const txt=el('p');txt.textContent='Nenhum projeto salvo neste navegador.';$('savedList').append(txt)}
  list.sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)).forEach(item=>{
   const row=el('div','saved-row'),name=el('div'),b=el('b'),small=el('small'),actions=el('div','actions'),open=el('button'),remove=el('button');b.textContent=item.name;small.textContent=new Date(item.updatedAt).toLocaleString('pt-BR');name.append(b,small);open.textContent='Abrir';remove.textContent='Excluir';open.onclick=()=>{try{if(dirty&&!confirm('Abrir projeto salvo e descartar alterações não salvas?'))return;p=normalizeProject(item.project);savedId=item.id;dirty=false;undo=[];redo=[];selected=null;multi.clear();page=0;draft=makeDraft();distDraft=makeDist();$('savedDialog').close();renderAll();scheduleDraft();message('Projeto aberto.')}catch(e){message(e.message,true)}};remove.onclick=async()=>{if(!confirm('Excluir o projeto salvo "'+item.name+'"?'))return;await dbOp('readwrite',s=>s.delete(item.id));if(savedId===item.id)savedId=null;openSaved().catch(()=>{})};actions.append(open,remove);row.append(name,actions);$('savedList').append(row)
  });if(!$('savedDialog').open)$('savedDialog').showModal();
 }catch(e){message('Não foi possível acessar os projetos salvos.',true)}
}
async function saveDesign(){
 const name=prompt('Nome do modelo visual:',p.name);if(!name?.trim())return;
 try{await dbOp('readwrite',s=>s.put({id:uid(),name:name.trim().slice(0,100),mode:p.batch.mode,updatedAt:new Date().toISOString(),design:designFromProject(p)}),'designs');message('Modelo visual salvo no navegador.')}catch(e){message('Não foi possível salvar o modelo. Exporte o JSON.',true)}
}
async function openDesigns(){
 try{const list=await dbOp('readonly',s=>s.getAll(),'designs');const root=$('modelsList');root.replaceChildren();if(!list.length){const empty=el('p');empty.textContent='Nenhum modelo visual salvo.';root.append(empty)}
  for(const item of list.sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt))){
   const row=el('div','saved-row'),name=el('div'),b=el('b'),small=el('small'),actions=el('div','actions'),apply=el('button'),remove=el('button');
   b.textContent=item.name;small.textContent=item.mode+' bolas';name.append(b,small);
   apply.textContent='Aplicar';apply.disabled=item.mode!==p.batch.mode;apply.onclick=()=>{try{const next=applyDesign(p,item.design);if(mutate(()=>{p=next;distDraft=makeDist();selected=null;page=0})){ $('modelsDialog').close();message('Modelo aplicado; números preservados.')}}catch(e){message(e.message,true)}};
   remove.textContent='Excluir';remove.onclick=async()=>{if(!confirm('Excluir o modelo "'+item.name+'"?'))return;try{await dbOp('readwrite',s=>s.delete(item.id),'designs');await openDesigns()}catch(e){message('Não foi possível excluir o modelo.',true)}};
   actions.append(apply,remove);row.append(name,actions);root.append(row);
  }if(!$('modelsDialog').open)$('modelsDialog').showModal();
 }catch(e){message('Não foi possível acessar os modelos salvos.',true)}
}
function preparePrint(start,end,options={}){
 const root=$('printRoot'),{w,h}=paperSize(p.paper);root.replaceChildren();$('pageCss').textContent='@page {size: '+mm(w)+' '+mm(h)+'; margin: 0;}';const frag=document.createDocumentFragment();
 for(let i=start;i<=end;i++){const sh=el('div','sheet print-sheet');fillSheet(sh,i,true,options.cardId);if(options.numbering){const n=el('span','print-page-number');n.textContent=(i+1)+' / '+projectPages(p);sh.append(n)}frag.append(sh);if(options.duplex){const back=el('div','sheet print-sheet print-back');back.style.width=mm(w);back.style.height=mm(h);const t=el('div','back-content');t.textContent=options.backText||p.name;back.append(t);frag.append(back)}}
 root.append(frag);printPrepared=true;
}
function printOptions(){return {duplex:$('printDuplex').checked,numbering:$('printNumbering').checked,backText:$('printBackText').value,cardId:$('printCardId').value}}
function refreshPrintInfo(){try{const plan=printPlan({cards:p.batch.cards.length,copies:p.copies,slots:p.slots.length,start:Number($('printStart').value),end:Number($('printEnd').value),duplex:$('printDuplex').checked});$('printSummary').textContent=plan.selectedPages+' folha(s) · '+plan.sides+' face(s) · '+(printOptions().cardId?'Reimpressão individual':plan.selectedCards+' cartelas impressas');$('printWarning').textContent=printPreflight(p,paperSize).join(' ')}catch(e){$('printSummary').textContent=e.message}}
function recordPrint(start,end,kind,cardId){sealDistributed();p.management.printHistory.push({start,end,date:new Date().toISOString(),kind,cardId:cardId||null});p.management.printHistory=p.management.printHistory.slice(-60);dirty=true;scheduleDraft()}
async function doPrint(){
 const start=clamp(Number($('printStart').value)||1,1,projectPages(p)),end=clamp(Number($('printEnd').value)||1,1,projectPages(p));
 if(!Number.isInteger(start)||!Number.isInteger(end)||start>end){$('printWarning').textContent='Selecione uma faixa de páginas válida.';return}
 if((end-start+1)*p.slots.length>3000){$('printWarning').textContent='Imprima em intervalos de até 3.000 posições para evitar sobrecarregar o navegador.';return}
 const opts=printOptions();$('printDialog').close();preparePrint(start-1,end-1,opts);recordPrint(start,end,'print',opts.cardId);
 const images=[...$('printRoot').querySelectorAll('img')];await Promise.all(images.map(i=>i.decode?.().catch(()=>{})||Promise.resolve()));await document.fonts?.ready;window.print();
}
$('printOpen').onclick=()=>{$('printStart').value=1;$('printEnd').value=projectPages(p);$('printStart').max=$('printEnd').max=projectPages(p);$('printCardId').value='';refreshPrintInfo();$('printHistory').textContent=p.management.printHistory.slice(-5).reverse().map(x=>new Date(x.date).toLocaleString('pt-BR')+' · '+x.kind+' · '+x.start+'–'+x.end).join(' | ');$('printDialog').showModal()};
$('doPrint').onclick=()=>doPrint().catch(e=>message('Erro ao preparar impressão: '+e.message,true));
window.addEventListener('beforeprint',()=>{if(!printPrepared)preparePrint(page,page)});
window.addEventListener('afterprint',()=>{$('printRoot').replaceChildren();printPrepared=false});
$('newProject').onclick=()=>{if(dirty&&!confirm('Criar outro projeto e descartar alterações não salvas?'))return;p=defaultProject();draft=makeDraft();distDraft=makeDist();selected=null;multi.clear();page=0;savedId=null;dirty=false;undo=[];redo=[];multi.clear();renderAll();scheduleDraft();message('Novo projeto criado.')};
$('saveProject').onclick=saveProject;$('openSaved').onclick=openSaved;$('importSaved').onclick=()=>{$('savedDialog').close();runAction('import')};
$('projectName').addEventListener('change',e=>mutate(()=>p.name=e.target.value.trim().slice(0,100)||'Meu bingo'));
$('undo').onclick=()=>{if(undo.length){redo.push(clone(p));restore(undo.pop());dirty=true;scheduleDraft()}};
$('redo').onclick=()=>{if(redo.length){undo.push(clone(p));restore(redo.pop());dirty=true;scheduleDraft()}};
$('prevPage').onclick=()=>{page--;renderSheet()};$('nextPage').onclick=()=>{page++;renderSheet()};$('pageNum').onchange=e=>{page=Math.round(Number(e.target.value)||1)-1;renderSheet()};$('zoom').onchange=scaleSheet;
$('toggleGrid').onclick=e=>{grid=!grid;e.currentTarget.setAttribute('aria-pressed',String(grid));renderSheet()};
$('toggleSnap').onclick=e=>{snap=!snap;e.currentTarget.setAttribute('aria-pressed',String(snap))};
$('lockCards').onclick=toggleCardsLock;$('resetCards').onclick=resetCards;
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.tab){tab=b.dataset.tab;renderLeft();return}
 if(b.dataset.model){setModel(b.dataset.model);return}
 if(b.dataset.action){runAction(b.dataset.action);return}
 if(b.dataset.select){selectObject(b.dataset.select,e.shiftKey||e.ctrlKey||e.metaKey);return}
 if(b.dataset.order){moveOrder(b.dataset.id,b.dataset.order);return}
 if(b.dataset.close)$(b.dataset.close).close();
});
document.addEventListener('change',handleField);
const sheet=$('sheet');
sheet.addEventListener('pointerdown',e=>{
 if(e.button!==0)return;
 const node=e.target.closest('[data-object]');if(!node){selectObject(null);return}
 if(e.shiftKey||e.ctrlKey||e.metaKey){selectObject(node.dataset.object,true);return}if(!multi.has(node.dataset.object))selectObject(node.dataset.object);else selected=node.dataset.object;const o=chosen();if(!o||o.locked)return;
 e.preventDefault();const {w,h}=paperSize(p.paper),r=sheet.getBoundingClientRect(),resize=e.target.hasAttribute('data-resize');
 drag={id:o.id,node,startX:e.clientX,startY:e.clientY,sx:w/r.width,sy:h/r.height,original:{x:o.x,y:o.y,w:o.w,h:o.h},resize,group:selectedObjects().filter(a=>!a.locked).map(a=>({id:a.id,x:a.x,y:a.y})),prev:clone(p),moved:false,pointer:e.pointerId};
 sheet.setPointerCapture(e.pointerId);
});
sheet.addEventListener('pointermove',e=>{
 if(!drag||drag.pointer!==e.pointerId)return;const o=find(drag.id);if(!o)return;
 const dx=(e.clientX-drag.startX)*drag.sx,dy=(e.clientY-drag.startY)*drag.sy;if(!drag.moved&&Math.abs(dx)+Math.abs(dy)<.6)return;
 const d=drag.original,align=x=>snap?Math.round(x):round(x);drag.moved=true;
 if(drag.resize){const a=o.rotation*Math.PI/180;const localX=dx*Math.cos(a)+dy*Math.sin(a),localY=-dx*Math.sin(a)+dy*Math.cos(a);o.w=clamp(align(d.w+localX),3,1000);o.h=clamp(align(d.h+localY),3,1000)}
 else{let x=align(d.x+dx),y=align(d.y+dy);if(snap){const {w,h}=paperSize(p.paper),xTargets=[0,w/2,w],yTargets=[0,h/2,h];for(const a of [...p.slots,...p.layers].filter(a=>!drag.group.some(g=>g.id===a.id))){xTargets.push(a.x,a.x+a.w/2,a.x+a.w);yTargets.push(a.y,a.y+a.h/2,a.y+a.h)}const match=(v,extent,targets)=>{let best=2.1,result=v;for(const t of targets)for(const off of [0,extent/2,extent]){const delta=t-v-off;if(Math.abs(delta)<best){best=Math.abs(delta);result=v+delta}}return result};x=match(x,o.w,xTargets);y=match(y,o.h,yTargets)}for(const g of drag.group){const a=find(g.id);a.x=clamp(g.x+x-d.x,-1000,1000);a.y=clamp(g.y+y-d.y,-1000,1000);const n=[...sheet.querySelectorAll('[data-object]')].find(n=>n.dataset.object===g.id);if(n)place(n,a)}}
 place(drag.node,o);
 if(drag.resize&&o.kind==='card'){const card=pageCard(p,page,p.slots.indexOf(o)),old=drag.node.querySelector('.ticket');if(old&&card)old.replaceWith(renderTicket(card,o))}
});
function endDrag(e,cancel=false){if(!drag||e.pointerId!==drag.pointer)return;const d=drag;drag=null;if(cancel){p=d.prev;renderAll();return}if(d.moved){undo.push(d.prev);if(undo.length>20)undo.shift();redo=[];dirty=true;scheduleDraft();p.paper.layout='free';renderAll();message('Posição atualizada.')}else renderInspector()}
sheet.addEventListener('pointerup',e=>endDrag(e));sheet.addEventListener('pointercancel',e=>endDrag(e,true));sheet.addEventListener('lostpointercapture',e=>endDrag(e,true));
document.addEventListener('keydown',e=>{
 if(e.target.matches('input,textarea,select')||document.querySelector('dialog[open]'))return;
 if((e.ctrlKey||e.metaKey)&&['c','v'].includes(e.key.toLowerCase())){e.preventDefault();runAction(e.key.toLowerCase()==='c'?'copy':'paste');return}
 if(e.key==='Escape'){selectObject(null);return}
 if(e.key==='Delete'&&chosen()){e.preventDefault();removeObject()}
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();(e.shiftKey?$('redo'):$('undo')).click()}
 if(chosen()&&!chosen().locked&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();const d=e.shiftKey?5:1;changeObject(o=>{o.x+=e.key==='ArrowLeft'?-d:e.key==='ArrowRight'?d:0;o.y+=e.key==='ArrowUp'?-d:e.key==='ArrowDown'?d:0})}
});
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
new ResizeObserver(scaleSheet).observe($('canvasArea'));
renderAll();

function lotMarkup(){
 const m=p.management,c=lotCounts(p.batch,m),filtered=p.batch.cards.filter(a=>(lotFilter==='all'||(m.statuses[a.id]||'available')===lotFilter)&&(!lotQuery||a.id.toLowerCase().includes(lotQuery.toLowerCase())||String(a.number)===lotQuery));
 lotPage=clamp(lotPage,0,Math.max(0,Math.ceil(filtered.length/30)-1));
 return group('Controle do lote','<div class="lot-kpis">'+Object.entries({Total:c.total,Disponíveis:c.available,Vendidas:c.sold,Canceladas:c.cancelled,Elegíveis:c.eligible}).map(([k,v])=>'<div><b>'+v+'</b><small>'+k+'</small></div>').join('')+'</div>'+select('Participam do sorteio','eligibility',m.eligibility,[['all','Todas, exceto canceladas'],['sold','Somente vendidas']],'lot')+button('Enviar lote e regras ao sorteador','send-lot','primary')+'<p>O sorteador mantém o lote ativo até que você carregue o novo lote antes do próximo jogo. Cadastro pessoal fica neste navegador.</p>')+
 group('Cartelas',input('Buscar código ou número','query',lotQuery,'text','','','','lot')+select('Situação','filter',lotFilter,[['all','Todas'],...Object.entries(cardStatuses)],'lot')+'<div class="lot-list">'+filtered.slice(lotPage*30,lotPage*30+30).map(a=>'<article><b>'+esc(a.id)+'</b>'+select('Situação',a.id,m.statuses[a.id]||'available',Object.entries(cardStatuses),'lot-status')+pair(button('Comprador','buyer:'+a.id)+button('Reimprimir','reprint:'+a.id))+'</article>').join('')+'</div><p>'+filtered.length+' resultado(s) · página '+(lotPage+1)+' de '+Math.max(1,Math.ceil(filtered.length/30))+'</p>'+pair(button('Anterior','lot-prev')+button('Próxima','lot-next')));
}
function patternMarkup(){
 if(p.batch.mode!==75)return group('Premiação','<p>O editor de desenhos é exclusivo do bingo 75. O bingo 90 mantém as regras originais.</p>');
 const m=p.management;
 return group('Regra em uso',check('Usar desenhos personalizados no sorteador','customEnabled',m.customEnabled,'pattern')+select('Condição de vitória','patternMode',m.patternMode,[['any','Completar qualquer desenho'],['all','Completar todos os desenhos']],'pattern')+'<p>O centro livre não exige uma bola. Envie o lote ao sorteador após editar as regras.</p>')+
 group('Desenhar prêmio',input('Nome do desenho','name',patternName,'text','','','','pattern')+select('Modelo inicial','preset','',[['','Escolher…'],['x','X'],['frame','Moldura'],['cross','Cruz'],['t','T'],['corners','Quatro cantos'],['diamond','Losango']],'pattern')+'<div class="pattern-grid">'+Array.from({length:25},(_,i)=>'<button data-action="pattern-cell:'+i+'" aria-label="Linha '+(Math.floor(i/5)+1)+', coluna '+(i%5+1)+'" aria-pressed="'+patternCells.has(i)+'" '+(p.batch.centerFree&&i===12?'disabled':'')+'>'+(p.batch.centerFree&&i===12?'★':patternCells.has(i)?'✓':'·')+'</button>').join('')+'</div>'+button('Adicionar desenho','pattern-add','primary'))+
 group('Desenhos salvos',m.patterns.map((a,i)=>'<article class="pattern-item"><b>'+esc(a.name)+'</b><div class="pattern-mini">'+Array.from({length:25},(_,j)=>'<i class="'+(a.positions.includes(j)||p.batch.centerFree&&j===12?'active':'')+'"></i>').join('')+'</div>'+button('Excluir','pattern-delete:'+i)+'</article>').join('')||'<p>Nenhum desenho cadastrado.</p>');
}
async function editBuyer(id){try{const identity=await cardIdentity({batch:p.batch}),buyer=await getBuyer(identity,id),name=prompt('Nome do comprador (vazio para excluir):',buyer?.name||'');if(name===null)return;if(!name.trim()){if(buyer&&confirm('Excluir cadastro de comprador?'))await deleteBuyer(identity,id);return message('Cadastro atualizado.')}const phone=prompt('Telefone (opcional):',buyer?.phone||'');if(phone===null)return;await saveBuyer(identity,id,{name,phone});message('Comprador salvo neste navegador.')}catch(e){message(e.message,true)}}
async function sendLot(){try{if(!lotCounts(p.batch,p.management).eligible)throw Error('Nenhuma cartela elegível.');const batch=p.batch,management={...p.management,sealed:true};await writeLot('inbox',{batch,name:p.name,copies:p.copies,management});if(p.batch===batch){sealDistributed();renderAll()}message('Lote e regras enviados. Carregue o lote do Studio no sorteador antes do próximo jogo.')}catch(e){message(e.message,true)}}
function pasteObjects(){if(!clipboard.length)return message('Copie elementos primeiro.',true);mutate(()=>{if(p.slots.length+clipboard.filter(o=>o.kind==='card').length>900||p.layers.length+clipboard.filter(o=>o.kind!=='card').length>100)throw Error('Limite da folha atingido.');multi.clear();const groups=new Map();for(const obj of clipboard){const a=clone(obj);a.id=uid();a.x+=4;a.y+=4;a.locked=false;if(a.groupId){if(!groups.has(a.groupId))groups.set(a.groupId,uid());a.groupId=groups.get(a.groupId)}(a.kind==='card'?p.slots:p.layers).push(a);multi.add(a.id);selected=a.id}p.paper.layout='free';p.paper.count=p.slots.length;distDraft=makeDist()})}
function sealDistributed(){if(!p.management.sealed){p.management.sealed=true;undo=[];redo=[];dirty=true;historyButtons();scheduleDraft();if(savedId)dbOp('readwrite',s=>s.put({id:savedId,name:p.name,updatedAt:new Date().toISOString(),project:clone(p)})).catch(()=>{})}}
function scheduleDraft(){if(typeof indexedDB==='undefined')return;clearTimeout(draftTimer);const revision=++draftRevision;draftTimer=setTimeout(async()=>{try{await dbOp('readwrite',s=>s.put({id:'current',savedId,updatedAt:new Date().toISOString(),project:clone(p)}),'drafts');if(revision===draftRevision){$('autoStatus').textContent='Rascunho salvo automaticamente';$('autoStatus').dataset.saved='true'}}catch{$('autoStatus').textContent='Falha no salvamento automático. Exporte o JSON.';$('autoStatus').dataset.saved='false'}},550);$('autoStatus').textContent='Salvando rascunho…'}
async function recoverDraft(){if(typeof indexedDB==='undefined')return;try{const item=await dbOp('readonly',s=>s.get('current'),'drafts');if(item&&!dirty){p=normalizeProject(item.project);savedId=item.savedId||null;selected=null;multi.clear();page=0;draft=makeDraft();distDraft=makeDist();renderAll();$('autoStatus').textContent='Rascunho recuperado · '+new Date(item.updatedAt).toLocaleString('pt-BR')}}catch{message('Recuperação automática indisponível.',true)}}
async function saveVersion(id){try{const updatedAt=new Date().toISOString();await dbOp('readwrite',s=>s.put({id:uid(),projectId:id,updatedAt,project:clone(p)}),'versions');const all=await dbOp('readonly',s=>s.getAll(),'versions');for(const v of all.filter(v=>v.projectId===id).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)).slice(5))await dbOp('readwrite',s=>s.delete(v.id),'versions')}catch{message('Projeto salvo, mas não foi possível guardar a versão.',true)}}
async function openVersions(){try{const all=await dbOp('readonly',s=>s.getAll(),'versions'),root=$('extraList');$('extraTitle').textContent='Versões salvas';root.replaceChildren();const list=all.filter(v=>v.projectId===savedId).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));if(!list.length)root.textContent='Salve o projeto para criar a primeira versão.';for(const v of list){const row=el('div','saved-row'),name=el('span'),b=el('button');name.textContent=new Date(v.updatedAt).toLocaleString('pt-BR');b.textContent='Restaurar';b.onclick=()=>{if(!confirm('Restaurar esta versão como novo estado do editor?'))return;const next=normalizeProject(v.project);if(p.management.sealed&&next.batch.id!==p.batch.id)return message('Versão pertence a um lote diferente.',true);if(p.management.sealed)next.management.sealed=true;mutate(()=>{p=next;draft=makeDraft();distDraft=makeDist();selected=null;multi.clear();page=0});$('extraDialog').close()};row.append(name,b);root.append(row)}$('extraDialog').showModal()}catch(e){message(e.message,true)}}
async function openAssets(){try{const all=await dbOp('readonly',s=>s.getAll(),'assets'),root=$('extraList');$('extraTitle').textContent='Biblioteca de imagens';root.replaceChildren();if(!all.length)root.textContent='As imagens enviadas ao Studio ficam disponíveis aqui.';for(const a of all){const row=el('div','saved-row'),img=image(a.src,'asset-thumb',a.name),name=el('span'),use=el('button'),remove=el('button');name.textContent=a.name;use.textContent='Inserir';use.onclick=()=>{addLayer('image',a.src);$('extraDialog').close()};remove.textContent='Excluir';remove.onclick=async()=>{await dbOp('readwrite',s=>s.delete(a.id),'assets');$('extraDialog').close();openAssets()};row.append(img,name,use,remove);root.append(row)}$('extraDialog').showModal()}catch(e){message(e.message,true)}}
async function backupLocal(){try{const stores={};for(const name of ['projects','designs','versions','assets'])stores[name]=await dbOp('readonly',s=>s.getAll(),name);download({schema:'globo-bingo.studio-backup',version:1,project:p,stores},'studio-backup.json')}catch(e){message(e.message,true)}}
function reprintCard(id){const i=p.batch.cards.findIndex(c=>c.id===id);if(i<0)return;const first=Math.floor(i*p.copies/p.slots.length)+1,last=Math.floor(((i+1)*p.copies-1)/p.slots.length)+1;$('printOpen').click();$('printStart').value=first;$('printEnd').value=last;$('printCardId').value=id;refreshPrintInfo()}
if(typeof indexedDB!=='undefined'){
 $('directPdf').onclick=async()=>{const b=$('directPdf');try{const start=Number($('printStart').value),end=Number($('printEnd').value),opts=printOptions();printPlan({cards:p.batch.cards.length,copies:p.copies,slots:p.slots.length,start,end,duplex:opts.duplex});b.disabled=true;message('Preparando PDF…');const snapshot=clone(p),pdf=await exportStudioPdf(snapshot,start-1,end-1,opts);const url=URL.createObjectURL(pdf),a=el('a');a.href=url;a.download='lote-'+snapshot.batch.id+'.pdf';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);if(p.batch.id===snapshot.batch.id)recordPrint(start,end,'pdf',opts.cardId);$('printDialog').close();message('PDF exportado. Confira o arquivo antes de imprimir.')}catch(e){message(e.message+' Use Imprimir / salvar PDF como alternativa.',true);$('printWarning').textContent=e.message}finally{b.disabled=false}};
 $('toolSearch').oninput=e=>{toolQuery=e.target.value;renderLeft()};
 $('advanced').onclick=e=>{advanced=!advanced;e.currentTarget.setAttribute('aria-pressed',String(advanced));$('leftPanel').querySelectorAll('details').forEach((d,i)=>d.open=advanced||i<2)};
 for(const id of ['printStart','printEnd','printDuplex'])$(id).onchange=refreshPrintInfo;
 for(const [id,cls] of [['toggleLeft','hide-left'],['toggleRight','hide-right']])$(id).onclick=e=>{const v=document.body.classList.toggle(cls);e.currentTarget.setAttribute('aria-pressed',String(v));scaleSheet()};
 $('fullStudio').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else document.body.classList.toggle('focus-mode')}catch{document.body.classList.toggle('focus-mode')}};
 $('toggleRulers').onclick=e=>{const v=$('canvasArea').classList.toggle('rulers');e.currentTarget.setAttribute('aria-pressed',String(v))};
 recoverDraft();
}



if(document.body&&document.defaultView)mountHelp(document,{resolve:studioHelpFor,observe:true,studio:true});
