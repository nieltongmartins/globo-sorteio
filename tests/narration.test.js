import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {normalizeNarration,fixedProbability,roomProbability,medianDraw,emotionLevel} from '../js/bingo-estimate.js';
import {phrases,numberWords,spokenBall} from '../js/narration-script.js';
import {Narrator,browserSpeech,waitForAnnouncement} from '../js/narration.js';
import {normalizeCommand} from '../js/remote-control.js';
import {Presentation} from '../js/cinema.js';

const settings=overrides=>normalizeNarration({...overrides});
function harness(overrides={}){
 let now=0,done=null,cancels=0;const spoken=[];
 const output={speak(item,cb){spoken.push(item);done=cb;return true},cancel(){cancels++;done=null}};
 const n=new Narrator(output,{clock:()=>now,random:()=>.1});
 n.configure(true,settings(overrides));
 return {n,spoken,get cancels(){return cancels},advance(ms,state={}){now+=ms;n.tick(state)},complete(){const cb=done;done=null;cb?.()},callback:()=>done}
}
test('estimativa de cartela cheia reproduz os valores anteriores e adapta-se ao número de cartelas',()=>{
 assert.equal(fixedProbability(75,23,24),0);assert.equal(fixedProbability(75,75,24),1);
 assert.deepEqual([1,10,50,100,500,1000].map(cards=>medianDraw(75,{cards,prize:'full'})),[74,69,65,64,60,59]);
 for(const total of [75,90])for(const prize of ['full','line','twoLines','custom']){
  let prev=0;for(let k=0;k<=total;k++){const p=roomProbability(total,k,{cards:100,prize});assert.ok(p>=prev-1e-9&&p>=0&&p<=1);prev=p}
  assert.ok(prev>.999999);
 }
 assert.ok(medianDraw(75,{cards:100,prize:'line'})<medianDraw(75,{cards:100,prize:'twoLines'}));
 assert.ok(medianDraw(90,{cards:100,prize:'twoLines'})<medianDraw(90,{cards:100,prize:'full'}));
});
test('75 bolas condiciona a chance real à distribuição por letras; estimativas não confirmam bingo',()=>{
 const first24=Array.from({length:24},(_,i)=>i+1);
 assert.equal(roomProbability(75,first24,{cards:100,prize:'full'}),0);
 const all=Array.from({length:75},(_,i)=>i+1);assert.equal(roomProbability(75,all,{cards:1,prize:'full'}),1);
 assert.equal(roomProbability(75,[1,1,-3,76,NaN],{cards:100,prize:'line'}),0);
 assert.deepEqual([0,.1,.5,.9].map(p=>emotionLevel(p)),[0,1,2,3]);assert.equal(emotionLevel(1,false),0);
});
test('configurações novas são validadas, compatíveis com JSON antigo e limitadas por capacidade',()=>{
 const a=normalizeNarration(undefined,75);assert.equal(a.profile,'tv');assert.equal(a.cards,50);assert.equal(a.effects,false);
 const b=normalizeNarration({cards:0,custom:99,volume:300,profile:'x',pauseInterval:0},90);
 assert.equal(b.cards,1);assert.equal(b.custom,15);assert.equal(b.volume,100);assert.equal(b.profile,'tv');assert.equal(b.pauseInterval,10);
 assert.equal(normalizeNarration({cards:'100'},75).cards,50);
});
test('repertório amplo, números por extenso e português em 75/90',()=>{
 const all=Object.values(phrases).flat();assert.ok(all.length>=350);assert.equal(new Set(all).size,all.length);
 assert.equal(spokenBall(1,75),'letra bê, número um');assert.equal(spokenBall(46,75),'letra gê, número quarenta e seis');
 assert.equal(spokenBall(75,75),'letra ó, número setenta e cinco');assert.equal(spokenBall(90,90),'número noventa');
 for(let i=1;i<=90;i++)assert.ok(numberWords(i)&&!numberWords(i).includes('undefined'));
});
test('número preempta comentário, não repete em confirmação ou replay e restaura histórico',()=>{
 const h=harness();h.n.opening();assert.equal(h.spoken[0].kind,'comment');
 const late=h.callback();assert.equal(h.n.announce(12,75,.55),true);assert.equal(h.cancels,1);
 assert.equal(h.spoken.at(-1).kind,'number');assert.equal(h.spoken.at(-1).mood,2);late();assert.ok(h.n.numberBusy(12));
 assert.equal(h.n.announce(12,75,.9),false);h.complete();assert.equal(h.n.numberBusy(),false);
 h.n.reset([12,13]);assert.equal(h.n.announce(13,75,0),false);assert.equal(h.n.announce(14,75,0),true);
});
test('exposição respeita o setpoint e só espera a fala se o tempo restante for insuficiente',()=>{
 const h=harness(),p=new Presentation({}, {hold:5});p.phase=p.sequence.indexOf('exhibit_hold');
 const track={n:15,controller:p,replay:false};h.n.announce(15,75,0);
 p.time=1;assert.equal(waitForAnnouncement(track,.01,h.n),false);
 p.time=4.999;assert.equal(waitForAnnouncement(track,.01,h.n),true);assert.equal(waitForAnnouncement({...track,replay:true},.01,h.n),false);
 h.complete();assert.equal(waitForAnnouncement(track,.01,h.n),false);
});
test('watchdog evita travamento; voz desligada/volume zero e reset liberam a apresentação',()=>{
 const h=harness();h.n.announce(8,75,0);h.advance(15000);assert.equal(h.n.numberBusy(),false);assert.equal(h.cancels,1);
 h.n.configure(true,settings({volume:0}));assert.equal(h.n.announce(9,75,.9),false);
 h.n.configure(true,settings());h.n.announce(9,75,0);h.n.reset();assert.equal(h.n.numberBusy(),false);
 const silent=new Narrator({speak:()=>false});silent.configure(true,settings());silent.announce(1,75,0);assert.equal(silent.numberBusy(),false);
});
test('comentários de pausa espaçados, contexto de rack/expositor, e retomada sem falas sobrepostas',()=>{
 const h=harness({pauseInterval:30});const state={paused:true,active:true,phase:'rack_showcase',prob:.6};
 h.advance(0,state);h.advance(7999,state);assert.equal(h.spoken.length,0);h.advance(1,state);
 assert.equal(h.spoken.length,1);assert.ok(phrases.pauseRack.includes(h.spoken[0].text));h.complete();
 h.advance(29999,state);assert.equal(h.spoken.length,1);h.advance(1,state);assert.equal(h.spoken.length,2);assert.notEqual(h.spoken[0].text,h.spoken[1].text);
 h.advance(1,{paused:false,active:true});assert.equal(h.spoken.at(-1).kind,'resume');
});
test('conferência só anuncia bingo explicitamente e mantém confirmação se o operador retomar durante a fala',()=>{
 const h=harness();h.n.announce(10,75,1);assert.ok(!h.spoken[0].text.includes('confirmado'));
 h.n.status('check',1);assert.equal(h.spoken.length,1);h.complete();assert.equal(h.spoken.at(-1).kind,'check');
 h.n.tick({paused:true,conference:'check',active:true});h.n.status('confirmed',1);assert.equal(h.spoken.at(-1).kind,'confirmed');
 h.n.tick({paused:true,conference:'confirmed',active:true});h.n.tick({paused:false,active:true});assert.equal(h.spoken.at(-1).kind,'confirmed');
 h.complete();assert.equal(h.spoken.at(-1).kind,'resume');
});
test('modo somente números elimina comentários e aumenta emoção somente quando habilitada',()=>{
 const h=harness({profile:'numbers',emotion:false});h.n.opening();h.n.mix(1);h.n.status('check',1);
 h.advance(100000,{paused:true,active:true});assert.equal(h.spoken.length,0);
 h.n.announce(90,90,1);assert.equal(h.spoken[0].text,'número noventa!');assert.equal(h.spoken[0].mood,0)
});
test('síntese sem serviço pago prefere voz pt-BR local, falha sem bloquear e permite novo teste',()=>{
 let last,done=0;const reports=[];
 class U{constructor(text){this.text=text}}
 const win={SpeechSynthesisUtterance:U,speechSynthesis:{getVoices:()=>[{lang:'pt-BR',localService:false},{lang:'pt-BR',localService:true}],speak:u=>last=u,cancel(){}}};
 const adapter=browserSpeech(win,s=>reports.push(s));const item={text:'Olá',mood:3,volume:80};
 assert.equal(adapter.speak(item,()=>done++),true);assert.equal(last.lang,'pt-BR');assert.equal(last.voice.localService,true);assert.equal(last.volume,.8);last.onerror();assert.equal(done,1);
 assert.equal(adapter.speak(item,()=>done++),false);adapter.retry();assert.equal(adapter.speak(item,()=>done++),true);last.onend();assert.equal(done,2);
 assert.equal(browserSpeech({}).speak(item,()=>{}),false)
});
test('comandos remotos de bingo são limitados e regras mantêm aprovação, expiração e sem controle de bolas',()=>{
 for(const value of ['check','confirmed','resume'])assert.deepEqual(normalizeCommand({type:'bingo',value}),{type:'bingo',value});
 for(const value of ['draw','finish',true,1,null])assert.equal(normalizeCommand({type:'bingo',value}),null);
 const rule=JSON.parse(readFileSync(new URL('../database.rules.json',import.meta.url),'utf8')).rules.remoteRooms.$room.inbox;
 assert.ok(rule['.validate'].includes("newData.child('type').val() === 'bingo'"));assert.ok(rule['.write'].includes("child('approved').val() === auth.uid"));
 const main=readFileSync(new URL('../js/main.js',import.meta.url),'utf8');
 assert.ok(main.includes('atExhibit)announceBall(track.n)'));assert.ok(main.includes('track&&!track.replay'));assert.ok(main.includes('waitForAnnouncement(track,h,narrator)'));
});
