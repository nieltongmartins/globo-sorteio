import {profiles,normalizeCalibration,tunedKeys,sameBaseline,effort} from './calibration.js?v=1.11.2';
export function mountCalibration(getConfig,applyConfig,download){
 const $=id=>document.getElementById(id);let worker=null,report=null,snapshot=null;const checkpointKey='globo-calibration-v1.11.2';let saved=null;try{saved=JSON.parse(localStorage.getItem(checkpointKey)||'null')}catch{}if(saved?.checkpoint?.engine!=='1.11.2')saved=null;
 const fmt=(n,d=2)=>n==null?'—':Number(n).toLocaleString('pt-BR',{maximumFractionDigits:d});
 const pct=n=>fmt(n*100)+'%';
 const labels={power:'Motor (%)',turbulence:'Turbulência (%)',suction:'Sucção (%)',mass:'Massa (g)',mixSeconds:'Mistura mínima (s)'};
 function profileInfo(){const p=profiles[$('calProfile').value];$('calPlan').textContent=p.candidates+' configurações × '+fmt(p.screen,0)+' primeiras capturas; refinamento de '+(3+p.refinements)+' configurações × '+fmt(p.refine,0)+' sessões de cinco bolas; validação de até 3 finalistas × '+fmt(p.validate,0)+' sessões de cinco bolas. Até '+fmt(effort(p),0)+' sessões. Pode demorar bastante; o progresso é salvo automaticamente.'}
 function setRunning(on){$('calRun').disabled=on;$('calCancel').disabled=!on;$('calProfile').disabled=on;$('calSeed').disabled=on;$('calRandom').disabled=on;$('calExport').disabled=on||!report;$('calApply').disabled=on||report?.recommendedId==null;$('calConfig').disabled=on||report?.recommendedId==null;$('calResume').disabled=on||!saved;$('calDiscard').disabled=on||!saved}
 function stop(){worker?.terminate();worker=null;setRunning(false)}
 function renderRows(rows){const host=$('calRows');host.replaceChildren();for(const r of rows){const tr=document.createElement('tr');const v=r.validation;const values=[r.id===0?'Atual':'Candidata '+r.id,...tunedKeys.map(k=>fmt(r.physics[k])),fmt(r.screen?.score),fmt(r.refinement?.score),pct((r.refinement||r.screen)?.failureRate??0),v?fmt(v.firstChi)+' / '+fmt(v.earlyChi):'—',v?(v.passes?'Critérios atendidos':'Não atende critérios'):'Não validada'];for(const val of values){const td=document.createElement('td');td.textContent=val;tr.append(td)}host.append(tr)}}
 function selected(){return report?.rows.find(r=>r.id===report.recommendedId)}
 function recommendedConfig(){return {...snapshot,physics:{...selected().physics}}}
 function finish(r){report=r;renderRows(r.rows);const best=r.rows.find(x=>x.id===r.winnerId),v=best.validation,base=r.rows.find(x=>x.id===0),summary=$('calSummary');summary.replaceChildren();
 const label=n=>r.base.total===90?String(n):'BINGO'[Math.floor((n-1)/15)]+'-'+String(n).padStart(2,'0');
 const ordered=v.first.map((count,i)=>({n:i+1,count})).sort((a,b)=>b.count-a.count||a.n-b.n);
 const extreme=list=>list.map(x=>label(x.n)+': '+x.count).join(' · ');
 const lines=[r.recommendedId==null?'Nenhuma recomendação aprovada na validação independente. Mantenha a configuração atual e investigue.':best.id===0?'A configuração atual venceu o refinamento e atingiu os critérios de validação.':'Configuração recomendada: candidata '+best.id,
 ...tunedKeys.map(k=>labels[k]+': '+fmt(best.physics[k])),
 'Validação: '+fmt(v.firstSample,0)+' primeiras bolas; '+fmt(v.earlySample,0)+' sessões completas de cinco; falhas '+pct(v.failureRate)+'.',
 'Qui-quadrado da primeira bola: '+fmt(v.firstChi)+'; das cinco primeiras (ajustado): '+fmt(v.earlyChi)+'; limite superior aproximado de 95%: '+fmt(v.threshold)+'.',
 'Qui-quadrado por posição: '+v.positionChi.map((x,i)=>(i+1)+'ª: '+fmt(x)).join(' · ')+'; limite diagnóstico por posição: '+fmt(v.positionThreshold)+'.',
 'Tempo médio virtual por captura: '+fmt(v.meanCapture)+' s. Esperado de primeiras capturas por bola: '+fmt(v.expected)+'.',
 'Mais observadas na primeira posição: '+extreme(ordered.slice(0,5)),
 'Menos observadas na primeira posição: '+extreme(ordered.slice(-5).reverse())+' (descritivo; extremos isolados não provam viés).',
 'Configuração atual na validação: primeira '+fmt(base.validation?.firstChi)+'; cinco '+fmt(base.validation?.earlyChi)+'; falhas '+pct(base.validation?.failureRate??1)+'.',
 'Critérios: pelo menos 5 ocorrências esperadas por categoria, até 1% de sessões com falha, zero duplicidades, dois indicadores principais abaixo do limite de 95% e nenhum alerta por posição (limite de 99%). O vencedor é escolhido antes da validação; não se troca de finalista depois de ver o resultado. Não certifica imparcialidade.'];
 for(const line of lines){const p=document.createElement('p');p.textContent=line;summary.append(p)}
 $('calProgress').value=100;$('calStatus').textContent='Calibração concluída.';saved=null;try{localStorage.removeItem(checkpointKey)}catch{}stop()}
 $('calProfile').addEventListener('change',profileInfo);
 $('calRandom').addEventListener('click',()=>{$('calSeed').value=crypto.getRandomValues(new Uint32Array(1))[0]||1});
 function start(resume=null){
 if(worker)return;
 if(!resume&&saved&&!confirm('Iniciar nova calibração e substituir o progresso salvo?'))return;
 if(resume){snapshot=resume.snapshot;const o=resume.checkpoint.options;$('calProfile').value=o.profile;$('calSeed').value=o.seed;profileInfo()}
 else{if(!String($('calSeed').value).trim())$('calRandom').click();snapshot=JSON.parse(JSON.stringify(getConfig()));saved=null;try{localStorage.removeItem(checkpointKey)}catch{}}
 const options=normalizeCalibration({profile:$('calProfile').value,seed:$('calSeed').value,total:snapshot.total});$('calSeed').value=options.seed;report=null;$('calRows').replaceChildren();$('calSummary').replaceChildren();$('calProgress').value=0;
 try{worker=new Worker(new URL('./calibration-worker.js?v=1.11.2',import.meta.url),{type:'module'});setRunning(true);$('calStatus').textContent=resume?'Retomando simulações…':'Preparando simulações…';
 worker.onmessage=({data})=>{if(data.type==='progress'||data.type==='checkpoint'){
 if(data.type==='checkpoint'){saved={snapshot,checkpoint:data.checkpoint};try{localStorage.setItem(checkpointKey,JSON.stringify(saved));$('calSaved').textContent='Progresso salvo neste navegador.'}catch{$('calSaved').textContent='Não foi possível salvar no armazenamento; não feche a página.'}}
 $('calProgress').value=100*data.completed/data.total;$('calStatus').textContent=data.stage+' · '+fmt(data.completed,0)+' / '+fmt(data.total,0)+' sessões · '+(data.id===0?'configuração atual':'candidata '+data.id);renderRows(data.rows)
 }else if(data.type==='done'){finish(data.report);$('calSaved').textContent=''}else if(data.type==='error'){$('calStatus').textContent='Falha: '+data.message;stop()}};
 worker.onerror=()=>{$('calStatus').textContent='Não foi possível executar a calibração neste navegador.';stop()};
 worker.postMessage({...options,physics:snapshot.physics,dimensions:snapshot.dimensions,resume:resume?.checkpoint||null})}catch(e){$('calStatus').textContent='Falha: '+e.message;stop()}
 }
 $('calRun').addEventListener('click',()=>start());
 $('calResume').addEventListener('click',()=>{if(saved)start(saved)});
 $('calDiscard').addEventListener('click',()=>{if(!saved||!confirm('Descartar o progresso salvo?'))return;saved=null;try{localStorage.removeItem(checkpointKey)}catch{}$('calSaved').textContent='';setRunning(false)});
 $('calCancel').addEventListener('click',()=>{stop();$('calStatus').textContent=saved?'Pausada. Retome a partir do último checkpoint (até 24 sessões podem ser refeitas).':'Cancelada antes do primeiro checkpoint.'});
 $('calExport').addEventListener('click',()=>{if(report)download(report,'globo-calibracao-relatorio.json')});
 $('calConfig').addEventListener('click',()=>{if(selected())download(recommendedConfig(),'globo-config-calibrada.json')});
 $('calApply').addEventListener('click',()=>{const best=selected();if(!best)return;const current=getConfig();if(!sameBaseline(current,snapshot)){$('calStatus').textContent='Os parâmetros físicos ou dimensões mudaram desde o teste. Restaure a configuração inicial ou execute nova calibração.';return}if(!applyConfig({...current,physics:{...best.physics}})){$('calStatus').textContent='Encerre/reinicie a partida e desligue o motor antes de aplicar.';return}$('calStatus').textContent='Parâmetros aplicados e salvos no navegador.'});
 profileInfo();setRunning(false);if(saved)$('calSaved').textContent='Existe uma calibração salva. Clique em Retomar calibração.';
}
