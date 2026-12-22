import {firebaseConfig} from './firebase-config.js?v=1.12.0';
import {normalizeConfig,readConfig} from './firebase-setup.js?v=2.0.4';
export function currentConfig(){
 const local=readConfig();if(local)return local;
 try{return normalizeConfig(firebaseConfig)}catch{return null}
}
export const configured=()=>!!currentConfig();
let client,clientKey;
export async function connectFirebase(raw=currentConfig(),role='host'){
 const config=normalizeConfig(raw),key=JSON.stringify([config,role]);
 if(clientKey!==key){client=null;clientKey=key}
 if(!client)client=(async()=>{
  const base='https://www.gstatic.com/firebasejs/10.14.1/';
  const [a,u,d]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js'),import(base+'firebase-database.js')]);
  const name='globo-'+config.projectId+'-'+role,previous=a.getApps().find(x=>x.name===name);
  if(previous&&JSON.stringify(previous.options)!==JSON.stringify(config))await a.deleteApp(previous);
  const app=a.getApps().find(x=>x.name===name)||a.initializeApp(config,name),auth=u.getAuth(app);
  await u.setPersistence(auth,u.browserSessionPersistence);
  await auth.authStateReady();const user=auth.currentUser||(await u.signInAnonymously(auth)).user,db=d.getDatabase(app,config.databaseURL);
  return {uid:user.uid,db,...d,signOut:()=>u.signOut(auth)};
 })().catch(e=>{client=null;throw e});
 return client;
}
