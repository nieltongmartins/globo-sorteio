import {help,motorHelp,sectionHelp,metricHelp,rangeText} from './help-catalog.js?v=2.1.4';

// One floating panel, outside scroll containers. Buttons are siblings of labels,
// never nested inside labels or action buttons, so help cannot activate a control.
export const HELP_PREFERENCE_KEY='globo-bingo-help-visible';
export function readHelpPreference(storage){try{return storage?.getItem(HELP_PREFERENCE_KEY)!=='false'}catch{return true}}
export function saveHelpPreference(storage,enabled){try{storage?.setItem(HELP_PREFERENCE_KEY,String(!!enabled))}catch{}}
export function mountHelp(root=document,options={}){
 const doc=root.ownerDocument||root,win=doc.defaultView,seen=new WeakSet();
 let entries=0,enabled=true;
 const preference=doc.getElementById('showHelp');
 function getStorage(){try{return win.localStorage}catch{return null}}

 const panel=doc.createElement('aside');panel.id='contextHelpPanel';panel.className='context-help-panel';panel.hidden=true;panel.setAttribute('role','dialog');panel.setAttribute('aria-labelledby','contextHelpTitle');panel.setAttribute('aria-describedby','contextHelpText');
 const heading=doc.createElement('div');heading.className='context-help-heading';
 const title=doc.createElement('strong');title.id='contextHelpTitle';
 const close=doc.createElement('button');close.type='button';close.className='context-help-close';close.textContent='×';close.setAttribute('aria-label','Fechar explicação');heading.append(title,close);
 const body=doc.createElement('p');body.id='contextHelpText';const range=doc.createElement('p');range.className='context-help-range';const current=doc.createElement('p');current.className='context-help-current';
 panel.append(heading,body,range,current);doc.body.append(panel);
 let active=null,pinned=false,hideTimer=0,returningFocus=false;
 const cancelHide=()=>{win.clearTimeout(hideTimer);hideTimer=0};
 function hide(returnFocus=false){cancelHide();const prev=active;active=null;pinned=false;panel.hidden=true;if(prev){prev.button.setAttribute('aria-expanded','false');if(returnFocus&&prev.button.isConnected){returningFocus=true;prev.button.focus();returningFocus=false}}if(panel.parentElement!==doc.body)doc.body.append(panel)}
 function position(){if(!active||panel.hidden)return;if(!active.button.isConnected){hide();return}const r=active.button.getBoundingClientRect(),v=win.visualViewport,w=v?.width||win.innerWidth,h=v?.height||win.innerHeight,left=v?.offsetLeft||0,top=v?.offsetTop||0;if(r.bottom<top||r.top>top+h){hide();return}const margin=10;panel.style.maxWidth=Math.max(100,Math.min(390,w-2*margin))+'px';panel.style.maxHeight=Math.max(80,h-2*margin)+'px';const p=panel.getBoundingClientRect();panel.style.left=Math.max(left+margin,Math.min(r.right-p.width,left+w-p.width-margin))+'px';panel.style.top=Math.max(top+margin,Math.min(r.bottom+8+p.height<=top+h-margin?r.bottom+8:r.top-p.height-8,top+h-p.height-margin))+'px'}
 function show(entry,pin=false){if(!enabled||!entry.button.isConnected)return;cancelHide();const dialog=entry.button.closest('dialog[open]');if(dialog&&panel.parentElement!==dialog)dialog.append(panel);else if(!dialog&&panel.parentElement!==doc.body)doc.body.append(panel);if(active&&active!==entry)active.button.setAttribute('aria-expanded','false');active=entry;pinned=pin;title.textContent=entry.title;body.textContent=entry.text;range.textContent=rangeText(entry.control);range.hidden=!range.textContent;const c=entry.control;current.textContent=c?.type==='number'||c?.type==='range'?'Valor atual: '+String(c.value).replace('.',','):c?.type==='checkbox'?'Estado atual: '+(c.checked?'ligado':'desligado'):'';current.hidden=!current.textContent;panel.hidden=false;entry.button.setAttribute('aria-expanded','true');position()}
 const scheduleHide=()=>{cancelHide();if(!pinned)hideTimer=win.setTimeout(()=>hide(),180)};
 function add(anchor,text,label,control=null){if(!text||seen.has(anchor)||!anchor.isConnected)return;seen.add(anchor);const btn=doc.createElement('button');btn.type='button';btn.className='context-help-icon';btn.textContent='i';btn.setAttribute('aria-label','Informações: '+label);btn.setAttribute('aria-controls',panel.id);btn.setAttribute('aria-expanded','false');
 const entry={button:btn,title:label,text,control};entries++;
 // Keep action buttons, summaries and field labels semantically separate.
 if(anchor.matches('summary')){anchor.append(btn);btn.classList.add('context-help-section');btn.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')e.stopPropagation()})}
 else if(anchor.matches('th,h3')||(options.studio&&anchor.matches('h2')))anchor.append(btn);
 else {const host=doc.createElement('span');host.className='context-help-wrap';anchor.before(host);host.append(anchor,btn);if(anchor.matches('label'))host.classList.add('context-help-field');else if(anchor.matches('button'))host.classList.add('context-help-action');else host.classList.add('context-help-reading')}
 btn.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&!pinned)show(entry)});
 btn.addEventListener('pointerleave',scheduleHide);
 btn.addEventListener('focus',()=>{if(!pinned&&!returningFocus)show(entry)});
 btn.addEventListener('blur',scheduleHide);
 btn.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();if(active===entry&&pinned)hide();else show(entry,true)});
 }
 function labelFor(c){const l=c.closest('label')||c.labels?.[0];if(l){const clone=l.cloneNode(true);clone.querySelectorAll('select,input,textarea,output,meter,progress,button').forEach(n=>n.remove());return clone.textContent.trim()||c.id}return c.getAttribute('aria-label')||c.getAttribute('title')||c.textContent.trim()||c.id}
 const selector='button:not(.context-help-icon):not(.context-help-close),input:not([type=hidden]):not([hidden]),select,textarea,meter,progress,canvas,[id=flowReading],[id=motionReading],[id=airTelemetry],[id=apsStatus]';
 function candidates(scope,sel){return [...(scope.matches?.(sel)?[scope]:[]),...scope.querySelectorAll(sel)]}
 function scan(scope){
  for(const c of candidates(scope,selector)){
   if(c.closest('#contextHelpPanel')||c.closest('#printRoot'))continue;
   const key=c.dataset.helpKey||c.id||(c.dataset.camera?'camera-'+c.dataset.camera:'');
   const label=labelFor(c);let desc=options.resolve?.(c,{kind:'control',label})||help[key];
   if(!desc&&c.matches('input[type=checkbox]')&&(c.closest('#motorSelect')||c.closest('#progressiveModels')))desc=motorHelp[c.value]+(c.closest('#progressiveModels')&&c.value==='original'?' A referência original é obrigatória.':'');
   if(!desc)continue;
   // The 25 cells are one repeated drawing control: describe the grid in its
   // heading rather than inserting an icon between every pair of cells.
   if(options.studio&&c.dataset.action?.startsWith('pattern-cell:'))continue;
   const l=c.closest('label')||c.labels?.[0],anchor=options.studio&&l&&!l.contains(c)?c:l||c;
   add(anchor,desc,label,c);
  }
  for(const el of candidates(scope,'summary')){if(seen.has(el))continue;const name=(el.querySelector('h2')||el).textContent.trim();add(el,options.resolve?.(el,{kind:'summary',label:name})||sectionHelp[name],name)}
  for(const el of candidates(scope,'th')){if(seen.has(el))continue;const name=el.textContent.trim();add(el,metricHelp[name],name)}
  if(options.studio)for(const el of candidates(scope,'h3,h2')){if(seen.has(el))continue;const name=el.textContent.trim();add(el,options.resolve?.(el,{kind:'heading',label:name}),name)}
 }
 scan(root);
 const audit=[...root.querySelectorAll('h2')].find(el=>el.textContent.trim()==='Auditoria e partidas');if(audit)add(audit,sectionHelp['Auditoria e partidas'],'Auditoria e partidas');
 function setEnabled(value,persist=false){enabled=!!value;doc.body.classList.toggle('context-help-disabled',!enabled);if(preference)preference.checked=enabled;if(!enabled)hide();if(persist)saveHelpPreference(getStorage(),enabled)}
 setEnabled(readHelpPreference(getStorage()));
 preference?.addEventListener('change',()=>setEnabled(preference.checked,true));
 win.addEventListener('storage',e=>{if(e.key===HELP_PREFERENCE_KEY||e.key===null)setEnabled(readHelpPreference(getStorage()))});
 // Studio rebuilds panels and modal lists, so attach help to newly inserted
 // controls only, without retaining orphan elements or rewrapping old ones.
 if(options.observe&&win.MutationObserver){const observer=new win.MutationObserver(records=>{
  if(active&&!active.button.isConnected)hide();
  for(const record of records)for(const n of record.addedNodes){
   if(n.nodeType!==1||!n.isConnected||n.closest('#contextHelpPanel,#sheet,#printRoot')||n.matches('.context-help-wrap,.context-help-icon,.context-help-close'))continue;
   // Wrapping a field can itself cause a mutation; seen anchors prevent loops.
   scan(n);
  }
 });observer.observe(doc.body,{childList:true,subtree:true})}
 panel.addEventListener('pointerenter',cancelHide);panel.addEventListener('pointerleave',scheduleHide);
 close.addEventListener('click',()=>hide(true));
 doc.addEventListener('close',e=>{if(active&&e.target.contains?.(active.button))hide()},true);
 doc.addEventListener('pointerdown',e=>{if(active&&!panel.contains(e.target)&&!active.button.contains(e.target))hide()});
 doc.addEventListener('keydown',e=>{if(e.key==='Escape'&&active){e.preventDefault();e.stopImmediatePropagation();hide(true)}},true);
 win.addEventListener('resize',position);win.addEventListener('scroll',position,true);win.visualViewport?.addEventListener('resize',position);
 return entries;
}



