import {firebaseConfig} from './firebase-config.js?v=1.12.0';
export const configured=()=>['apiKey','authDomain','databaseURL','projectId','appId'].every(k=>typeof firebaseConfig[k]==='string'&&firebaseConfig[k].trim());
let client;
export async function connectFirebase(){
 if(!configured())throw Error('Firebase ainda não configurado. Consulte o guia do repositório.');
 if(!client)client=(async()=>{
  const base='https://www.gstatic.com/firebasejs/10.14.1/';
  const [a,u,d]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js'),import(base+'firebase-database.js')]);
  const app=a.initializeApp(firebaseConfig),auth=u.initializeAuth(app,{persistence:u.browserSessionPersistence});
  await auth.authStateReady();const user=auth.currentUser||(await u.signInAnonymously(auth)).user,db=d.getDatabase(app);
  return {uid:user.uid,db,...d,signOut:()=>u.signOut(auth)};
 })().catch(e=>{client=null;throw e});
 return client;
}
