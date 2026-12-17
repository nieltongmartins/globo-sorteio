import {normalizeLab} from './statistics.js?v=1.11.2';
export function mountLab(getConfig){
 const $=id=>document.getElementById(id);let worker=null,report=null,running=false;
 let rows=[];function makeRows(total){$('labRows').replaceChildren();rows=Array.from({length:total},(_,i)=>{const tr=document.createElement('tr');for(let j=0;j<4;j++)tr.append(document.createElement('td'));tr.cells[0].textContent=(total===90?'':'BINGO'[Math.floor(i/15)]+'-')+String(i+1).padStart(2,'0');$('labRows').append(tr);return tr})}makeRows(getConfig().total||75);
 const count=n=>n.toLocaleString('pt-BR');const decimal=n=>n.toLocaleString('pt-BR',{maximumFractionDigits:2});
 function setRunning(on){running=on;$('labRun').disabled=on;$('labCancel').disabled=!on;for(const id of ['labMode','labSessions','labSeed'])$(id).disabled=on;$('labExport').disabled=!report||on}
 function stop(){worker?.terminate();worker=null;setRunning(false)}
 function render(r){report=r;$('labProgress').value=100*r.attempted/r.config.sessions;const firstMax=Math.max(1,...r.first);for(let i=0;i<r.first.length;i++){const tr=rows[i];tr.cells[1].textContent=count(r.first[i]);tr.cells[2].textContent=r.firstSample?decimal(r.first[i]*100/r.firstSample)+'%':'—';tr.cells[3].textContent=count(r.early[i]);const bar=document.createElement('span');bar.className='lab-bar';bar.style.width=(r.first[i]*100/firstMax)+'%';tr.cells[1].append(bar)}
 const summary=$('labSummary');summary.replaceChildren();for(const line of [
 'Sessões concluídas: '+count(r.completed)+' / '+count(r.attempted),
 'Sessões com falha de captura: '+count(r.timeouts)+' · Capturas: '+count(r.captures)+' · Sessões com duplicidade: '+count(r.duplicates),
 'Tempo médio virtual de captura: '+(r.meanCapture===null?'—':decimal(r.meanCapture)+' s'),
 'Primeiras bolas observadas: '+count(r.firstSample)+' · Esperado por número sob uniformidade: '+decimal(r.expected),
 'Qui-quadrado descritivo ('+r.first.length+' categorias): '+(r.chiSquare===null?'amostra insuficiente (mín. '+(5*r.first.length)+' primeiras bolas)':decimal(r.chiSquare)),
 'Qui-quadrado por posição (amostra suficiente): '+(r.positionChi?.map((v,i)=>v==null?null:(i+1)+'ª: '+decimal(v)).filter(Boolean).join(' · ')||'amostra insuficiente'),
 'A contagem das primeiras cinco usa apenas capturas observadas. O teste não representa o tempo cinematográfico nem comprova aleatoriedade.'
 ]){const p=document.createElement('div');p.textContent=line;summary.append(p)}}
 function limits(){const mode=$('labMode').value,max=mode==='full'?100:mode==='five'?1000:5000;$('labSessions').max=max;if(Number($('labSessions').value)>max)$('labSessions').value=max}
 $('labMode').addEventListener('change',limits);
 $('labRun').addEventListener('click',()=>{if(running)return;const config=normalizeLab({mode:$('labMode').value,sessions:$('labSessions').value,seed:$('labSeed').value,total:getConfig().total});$('labSessions').value=config.sessions;$('labSeed').value=config.seed;report=null;makeRows(config.total);$('labProgress').value=0;$('labSummary').replaceChildren();for(const tr of rows)for(let j=1;j<4;j++)tr.cells[j].replaceChildren();try{worker=new Worker(new URL('./lab-worker.js?v=1.11.2',import.meta.url),{type:'module'});setRunning(true);$('labStatus').textContent='Simulando '+count(config.sessions)+' sessões…';worker.onmessage=({data})=>{if(data.report)render(data.report);if(data.type==='progress')$('labStatus').textContent='Processadas '+count(data.report.attempted)+' de '+count(config.sessions)+' sessões.';if(data.type==='done'){$('labStatus').textContent='Simulação concluída.';stop()}if(data.type==='error'){$('labStatus').textContent='Falha: '+data.message;stop()}};worker.onerror=()=>{$('labStatus').textContent='Não foi possível executar o laboratório neste navegador.';stop()};worker.postMessage({...config,...getConfig()})}catch(e){$('labStatus').textContent='Falha: '+e.message;stop()}});
 $('labCancel').addEventListener('click',()=>{stop();$('labStatus').textContent='Simulação cancelada. Resultados parciais preservados quando disponíveis.'});
 $('labExport').addEventListener('click',()=>{if(!report)return;const blob=new Blob([JSON.stringify(report,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='globo-laboratorio.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
 limits();setRunning(false);
}
