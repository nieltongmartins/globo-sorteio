import {profiles,normalizeCalibration,tunedKeys,sameBaseline} from './calibration.js?v=1.8.0';
export function mountCalibration(getConfig,applyConfig,download){
 const $=id=>document.getElementById(id);let worker=null,report=null,snapshot=null;
 const fmt=(n,d=2)=>n==null?'—':Number(n).toLocaleString('pt-BR',{maximumFractionDigits:d});
 const pct=n=>fmt(n*100)+'%';
 const labels={power:'Motor (%)',turbulence:'Turbulência (%)',suction:'Sucção (%)',mass:'Massa (g)'};
 function profileInfo(){const p=profiles[$('calProfile').value];$('calPlan').textContent=p.candidates+' configurações × '+fmt(p.screen,0)+' primeiras capturas; validação de até 2 configurações × '+fmt(p.validate,0)+' sessões de cinco bolas. Pode demorar bastante, especialmente no celular.'}
 function setRunning(on){$('calRun').disabled=on;$('calCancel').disabled=!on;$('calProfile').disabled=on;$('calSeed').disabled=on;$('calRandom').disabled=on;$('calExport').disabled=on||!report;$('calApply').disabled=on||report?.recommendedId==null;$('calConfig').disabled=on||report?.recommendedId==null}
 function stop(){worker?.terminate();worker=null;setRunning(false)}
 function renderRows(rows){const host=$('calRows');host.replaceChildren();for(const r of rows){const tr=document.createElement('tr');const v=r.validation;const values=[r.id===0?'Atual':'Candidata '+r.id,...tunedKeys.map(k=>fmt(r.physics[k])),fmt(r.screen.score),pct(r.screen.failureRate),v?fmt(v.firstChi)+' / '+fmt(v.earlyChi):'—',v?(v.passes?'Critérios atendidos':'Não atende critérios'):'Não validada'];for(const val of values){const td=document.createElement('td');td.textContent=val;tr.append(td)}host.append(tr)}}
 function selected(){return report?.rows.find(r=>r.id===report.recommendedId)}
 function recommendedConfig(){return {...snapshot,physics:{...selected().physics}}}
 function finish(r){report=r;renderRows(r.rows);const best=r.rows[0],v=best.validation,base=r.rows.find(x=>x.id===0),summary=$('calSummary');summary.replaceChildren();
 const label=n=>r.base.total===90?String(n):'BINGO'[Math.floor((n-1)/15)]+'-'+String(n).padStart(2,'0');
 const ordered=v.first.map((count,i)=>({n:i+1,count})).sort((a,b)=>b.count-a.count||a.n-b.n);
 const extreme=list=>list.map(x=>label(x.n)+': '+x.count).join(' · ');
 const lines=[r.recommendedId==null?'Nenhuma recomendação aprovada na validação independente. Mantenha a configuração atual e investigue.':best.id===0?'A configuração atual venceu a triagem e atingiu os critérios de validação.':'Configuração recomendada: candidata '+best.id,
 ...tunedKeys.map(k=>labels[k]+': '+fmt(best.physics[k])),
 'Validação: '+fmt(v.firstSample,0)+' primeiras bolas; '+fmt(v.earlySample,0)+' sessões completas de cinco; falhas '+pct(v.failureRate)+'.',
 'Qui-quadrado da primeira bola: '+fmt(v.firstChi)+'; das cinco primeiras (ajustado): '+fmt(v.earlyChi)+'; limite superior aproximado de 95%: '+fmt(v.threshold)+'.',
 'Tempo médio virtual por captura: '+fmt(v.meanCapture)+' s. Esperado de primeiras capturas por bola: '+fmt(v.expected)+'.',
 'Mais observadas na primeira posição: '+extreme(ordered.slice(0,5)),
 'Menos observadas na primeira posição: '+extreme(ordered.slice(-5).reverse())+' (descritivo; extremos isolados não provam viés).',
 'Configuração atual na validação: primeira '+fmt(base.validation?.firstChi)+'; cinco '+fmt(base.validation?.earlyChi)+'; falhas '+pct(base.validation?.failureRate??1)+'.',
 'Critérios: pelo menos 5 ocorrências esperadas por categoria, até 1% de sessões com falha, zero duplicidades e ambos os indicadores abaixo do limite. Não comprova imparcialidade nem substitui auditoria.'];
 for(const line of lines){const p=document.createElement('p');p.textContent=line;summary.append(p)}
 $('calProgress').value=100;$('calStatus').textContent='Calibração concluída.';stop()}
 $('calProfile').addEventListener('change',profileInfo);
 $('calRandom').addEventListener('click',()=>{$('calSeed').value=crypto.getRandomValues(new Uint32Array(1))[0]||1});
 $('calRun').addEventListener('click',()=>{if(worker)return;const input=String($('calSeed').value).trim();if(!input){$('calRandom').click()}const options=normalizeCalibration({profile:$('calProfile').value,seed:$('calSeed').value,total:getConfig().total});$('calSeed').value=options.seed;snapshot=JSON.parse(JSON.stringify(getConfig()));report=null;$('calRows').replaceChildren();$('calSummary').replaceChildren();$('calProgress').value=0;
 try{worker=new Worker(new URL('./calibration-worker.js?v=1.8.0',import.meta.url),{type:'module'});setRunning(true);$('calStatus').textContent='Preparando simulações…';worker.onmessage=({data})=>{if(data.type==='progress'){$('calProgress').value=100*data.completed/data.total;$('calStatus').textContent=data.stage+' · '+fmt(data.completed,0)+' / '+fmt(data.total,0)+' sessões · '+(data.id===0?'configuração atual':'candidata '+data.id);renderRows(data.rows)}else if(data.type==='done')finish(data.report);else if(data.type==='error'){$('calStatus').textContent='Falha: '+data.message;stop()}};worker.onerror=()=>{$('calStatus').textContent='Não foi possível executar a calibração neste navegador.';stop()};worker.postMessage({...options,physics:snapshot.physics,dimensions:snapshot.dimensions})}catch(e){$('calStatus').textContent='Falha: '+e.message;stop()}});
 $('calCancel').addEventListener('click',()=>{stop();$('calStatus').textContent='Cancelada. Resultados parciais não são recomendações.'});
 $('calExport').addEventListener('click',()=>{if(report)download(report,'globo-calibracao-relatorio.json')});
 $('calConfig').addEventListener('click',()=>{if(selected())download(recommendedConfig(),'globo-config-calibrada.json')});
 $('calApply').addEventListener('click',()=>{const best=selected();if(!best)return;const current=getConfig();if(!sameBaseline(current,snapshot)){$('calStatus').textContent='Os parâmetros físicos ou dimensões mudaram desde o teste. Restaure a configuração inicial ou execute nova calibração.';return}if(!applyConfig({...current,physics:{...best.physics}})){$('calStatus').textContent='Encerre/reinicie a partida e desligue o motor antes de aplicar.';return}$('calStatus').textContent='Parâmetros aplicados e salvos no navegador.'});
 profileInfo();setRunning(false);
}
