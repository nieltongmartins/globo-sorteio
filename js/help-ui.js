import {help,motorHelp,sectionHelp,metricHelp,rangeText} from './help-catalog.js?v=1.11.3';

// One floating panel, outside scroll containers. Buttons are siblings of labels,
// never nested inside labels or action buttons, so help cannot activate a control.
export function mountHelp(root=document){
 const doc=root.ownerDocument||root,win=doc.defaultView,entries=[],seen=new WeakSet();
 const panel=doc.createElement('aside');panel.id='contextHelpPanel';panel.className='context-help-panel';panel.hidden=true;panel.setAttribute('role','dialog');panel.setAttribute('aria-labelledby','contextHelpTitle');panel.setAttribute('aria-describedby','contextHelpText');
 const heading=doc.createElement('div');heading.className='context-help-heading';
 const title=doc.createElement('strong');title.id='contextHelpTitle';
 const close=doc.createElement('button');close.type='button';close.className='context-help-close';close.textContent='×';close.setAttribute('aria-label','Fechar explicação');heading.append(title,close);
 const body=doc.createElement('p');body.id='contextHelpText';const range=doc.createElement('p');range.className='context-help-range';const current=doc.createElement('p');current.className='context-help-current';
 panel.append(heading,body,range,current);doc.body.append(panel);
 let active=null,pinned=false,hideTimer=0;
 const cancelHide=()=>{win.clearTimeout(hideTimer);hideTimer=0};
 function hide(returnFocus=false){cancelHide();const prev=active;active=null;pinned=false;panel.hidden=true;if(prev){prev.button.setAttribute('aria-expanded','false');if(returnFocus)prev.button.focus()}}
 function position(){if(!active||panel.hidden)return;const r=active.button.getBoundingClientRect(),v=win.visualViewport,w=v?.width||win.innerWidth,h=v?.height||win.innerHeight,left=v?.offsetLeft||0,top=v?.offsetTop||0;if(r.bottom<top||r.top>top+h){hide();return}const margin=10;panel.style.maxWidth=Math.max(100,Math.min(390,w-2*margin))+'px';panel.style.maxHeight=Math.max(80,h-2*margin)+'px';const p=panel.getBoundingClientRect();panel.style.left=Math.max(left+margin,Math.min(r.right-p.width,left+w-p.width-margin))+'px';panel.style.top=Math.max(top+margin,Math.min(r.bottom+8+p.height<=top+h-margin?r.bottom+8:r.top-p.height-8,top+h-p.height-margin))+'px'}
 function show(entry,pin=false){cancelHide();if(active&&active!==entry)active.button.setAttribute('aria-expanded','false');active=entry;pinned=pin;title.textContent=entry.title;body.textContent=entry.text;range.textContent=rangeText(entry.control);range.hidden=!range.textContent;const c=entry.control;current.textContent=c?.type==='number'||c?.type==='range'?'Valor atual: '+String(c.value).replace('.',','):c?.type==='checkbox'?'Estado atual: '+(c.checked?'ligado':'desligado'):'';current.hidden=!current.textContent;panel.hidden=false;entry.button.setAttribute('aria-expanded','true');position()}
 const scheduleHide=()=>{cancelHide();if(!pinned)hideTimer=win.setTimeout(()=>hide(),180)};
 function add(anchor,text,label,control=null){if(!text||seen.has(anchor))return;seen.add(anchor);const btn=doc.createElement('button');btn.type='button';btn.className='context-help-icon';btn.textContent='i';btn.setAttribute('aria-label','Informações: '+label);btn.setAttribute('aria-controls',panel.id);btn.setAttribute('aria-expanded','false');
 const entry={button:btn,title:label,text,control};entries.push(entry);
 // Keep action buttons, summaries and field labels semantically separate.
 if(anchor.matches('summary')){anchor.append(btn);btn.classList.add('context-help-section');btn.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')e.stopPropagation()})}
 else if(anchor.matches('th'))anchor.append(btn);
 else {const host=doc.createElement('span');host.className='context-help-wrap';anchor.before(host);host.append(anchor,btn);if(anchor.matches('label'))host.classList.add('context-help-field');else if(anchor.matches('button'))host.classList.add('context-help-action');else host.classList.add('context-help-reading')}
 btn.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&!pinned)show(entry)});
 btn.addEventListener('pointerleave',scheduleHide);
 btn.addEventListener('focus',()=>{if(!pinned)show(entry)});
 btn.addEventListener('blur',scheduleHide);
 btn.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();if(active===entry&&pinned)hide();else show(entry,true)});
 }
 function labelFor(c){const l=c.closest('label')||c.labels?.[0];if(l){const clone=l.cloneNode(true);clone.querySelectorAll('select,input,output,meter,progress,button').forEach(n=>n.remove());return clone.textContent.trim()||c.id}return c.getAttribute('aria-label')||c.textContent.trim()||c.id}
 const selector='button:not(.context-help-icon):not(.context-help-close),input:not([type=hidden]):not([hidden]),select,meter,progress,canvas,[id=flowReading],[id=motionReading],[id=airTelemetry],[id=apsStatus]';
 for(const c of [...root.querySelectorAll(selector)]){if(c.closest('#contextHelpPanel'))continue;const key=c.dataset.helpKey||c.id||(c.dataset.camera?'camera-'+c.dataset.camera:'');let desc=help[key];if(!desc&&c.matches('input[type=checkbox]')&&(c.closest('#motorSelect')||c.closest('#progressiveModels')))desc=motorHelp[c.value]+(c.closest('#progressiveModels')&&c.value==='original'?' A referência original é obrigatória.':'');
 if(!desc)continue;
 const l=c.closest('label')||c.labels?.[0],anchor=l||c;
 add(anchor,desc,labelFor(c),c)}
 for(const el of root.querySelectorAll('summary')){const name=(el.querySelector('h2')||el).textContent.trim();add(el,sectionHelp[name],name)}
 for(const el of root.querySelectorAll('th')){const name=el.textContent.trim();add(el,metricHelp[name],name)}
 const audit=[...root.querySelectorAll('h2')].find(el=>el.textContent.trim()==='Auditoria e partidas');if(audit)add(audit,sectionHelp['Auditoria e partidas'],'Auditoria e partidas');
 panel.addEventListener('pointerenter',cancelHide);panel.addEventListener('pointerleave',scheduleHide);
 close.addEventListener('click',()=>hide(true));
 doc.addEventListener('pointerdown',e=>{if(active&&!panel.contains(e.target)&&!active.button.contains(e.target))hide()});
 doc.addEventListener('keydown',e=>{if(e.key==='Escape'&&active){e.preventDefault();e.stopImmediatePropagation();hide(true)}},true);
 win.addEventListener('resize',position);win.addEventListener('scroll',position,true);win.visualViewport?.addEventListener('resize',position);
 return entries.length;
}
