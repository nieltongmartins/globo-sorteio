// Runtime setup for the public Firebase Web configuration. Never evaluates pasted JS.
export const KEYS=['apiKey','authDomain','databaseURL','projectId','appId'];
export function normalizeConfig(raw){
 if(!raw||typeof raw!=='object')throw Error('Informe a configuração Web do Firebase.');
 const c=Object.fromEntries(KEYS.map(k=>[k,String(raw[k]||'').trim()]));
 if(KEYS.some(k=>!c[k]))throw Error('Preencha apiKey, authDomain, databaseURL, projectId e appId.');
 const u=new URL(c.databaseURL);
 if(u.protocol!=='https:'||!(/^[a-z0-9-]+\.(firebaseio\.com|[a-z0-9-]+\.firebasedatabase\.app)$/i.test(u.hostname))||u.pathname!=='/'||u.search||u.hash||u.username||u.password)throw Error('Informe a URL HTTPS original do Realtime Database.');
 return c;
}
export function parseConfig(text){
 try{return normalizeConfig(JSON.parse(text))}catch{}
 const raw={};for(const k of KEYS){const m=String(text).match(new RegExp('(?:["\']?'+k+'["\']?)\\s*:\\s*(["\'])([^"\']+)\\1'));if(m)raw[k]=m[2]}
 return normalizeConfig(raw);
}
export function readConfig(storage=globalThis.localStorage){
 try{return normalizeConfig(JSON.parse(storage.getItem('globo-firebase-web')))}catch{return null}
}
export function storeConfig(c,storage=globalThis.localStorage){
 storage.setItem('globo-firebase-web',JSON.stringify(normalizeConfig(c)));
}
export function remoteHash(id,config){
 return new URLSearchParams({room:id,config:JSON.stringify(normalizeConfig(config))}).toString();
}
export function parseRemoteHash(hash){
 const value=String(hash).replace(/^#/,'');if(/^[a-f0-9]{32}$/.test(value))return {id:value,config:null};
 try{const p=new URLSearchParams(value),id=p.get('room');if(!/^[a-f0-9]{32}$/.test(id))return null;return {id,config:normalizeConfig(JSON.parse(p.get('config')))}}catch{return null}
}
export function firebaseError(e){
 if(e?.code==='auth/operation-not-allowed')return 'Ative Authentication > Método de login > Anônimo.';
 if(e?.code==='auth/invalid-api-key'||e?.code==='auth/api-key-not-valid')return 'Confira a apiKey pública do aplicativo Web.';
 if(/permission.denied/i.test(e?.message||''))return 'Acesso negado. Confira as regras publicadas no Realtime Database do Globo.';
 if(/network|fetch/i.test(e?.message||''))return 'Falha de rede ao carregar Firebase. Verifique internet e bloqueios do navegador.';
 return e?.message||'Não foi possível conectar.';
}
