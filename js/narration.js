import {phrases,spokenBall} from './narration-script.js?v=1.13.0';
import {emotionLevel} from './bingo-estimate.js?v=1.13.1';

// Single-channel speech scheduler; priority numbers can preempt optional phrases.
// A bounded real-time watchdog releases the exhibit even if the browser never
// emits an end/error event. The controller never changes physical parameters.
export class Narrator{
 constructor(output,{random=Math.random,clock=()=>performance.now()}={}){
  this.output=output;this.random=random;this.clock=clock;this.settings={};this.enabled=false;this.current=null;this.queue=[];this.seen=new Set();this.recent=[];this.lastOptional=-Infinity;this.pauseKey='';this.nextPause=Infinity;this.opened=false;this.serial=0;
 }
 configure(enabled,settings){this.settings=settings;this.enabled=!!enabled&&settings.volume>0;if(!this.enabled)this.stop()}
 stop(){const current=this.current;this.current=null;this.queue=[];this.serial++;if(current)this.output.cancel?.()}
 reset(drawn=[]){this.stop();this.seen=new Set(drawn);this.recent=[];this.lastOptional=-Infinity;this.pauseKey='';this.nextPause=Infinity;this.opened=false}
 pick(group){const pool=phrases[group]||[];const choices=pool.filter(p=>!this.recent.includes(p));const use=choices.length?choices:pool;if(!use.length)return '';const p=use[Math.min(use.length-1,Math.floor(this.random()*use.length))];this.recent.push(p);if(this.recent.length>18)this.recent.shift();return p}
 finishCurrent(token){if(this.current?.token!==token)return;this.current=null;this.pump()}
 cancelCurrent(){if(!this.current)return;this.current=null;this.serial++;this.output.cancel?.()}
 pump(){
  if(!this.enabled||this.current||!this.queue.length)return;
  const item=this.queue.shift(),token=++this.serial;this.current={...item,token,deadline:this.clock()+Math.min(14000,Math.max(4500,2000+item.text.length*85))};
  try{if(!this.output.speak(item,()=>this.finishCurrent(token)))this.finishCurrent(token)}catch{this.finishCurrent(token)}
 }
 enqueue(item){
  if(!this.enabled||!item.text)return false;
  if(item.priority===0){if(this.current||this.queue.length)return false}
  else if(this.current&&this.current.priority<item.priority)this.cancelCurrent();
  if(item.priority>0)this.queue=this.queue.filter(x=>x.priority>0);
  this.queue.push(item);this.queue.sort((a,b)=>b.priority-a.priority);this.pump();return true
 }
 optional(group,prob=0,force=false){
  if(!this.enabled||this.settings.profile==='numbers'||this.current||this.queue.length)return false;
  const now=this.clock(),factor=this.settings.profile==='discreet'?.55:this.settings.profile==='show'?1.25:1;
  if(!force&&(now-this.lastOptional<12000||this.random()>=Math.min(1,this.settings.frequency/100*factor)))return false;
  const text=this.pick(group);if(!text)return false;this.lastOptional=now;
  return this.enqueue({text,mood:emotionLevel(prob,this.settings.emotion),volume:this.settings.volume,priority:0,kind:'comment'})
 }
 actualProgress(stats,mood=0){
  if(!this.enabled||this.settings.profile==='numbers'||this.current||this.queue.length||!stats.near1&&!stats.near2)return false;
  const now=this.clock(),factor=this.settings.profile==='discreet'?.55:this.settings.profile==='show'?1.25:1;
  if(now-this.lastOptional<12000||this.random()>=Math.min(1,this.settings.frequency/100*factor))return false;
  const count=stats.near1||stats.near2,n=stats.near1?'um número':'dois números';
  const text=count===1?'Uma cartela está a '+n+' da premiação.':count+' cartelas estão a '+n+' da premiação.';
  this.lastOptional=now;return this.enqueue({text,mood:emotionLevel(mood,this.settings.emotion),volume:this.settings.volume,priority:0,kind:'comment'});
 }
 opening(){if(this.opened||!this.enabled)return;this.opened=true;this.optional('opening',0,true)}
 mix(prob){const mood=emotionLevel(prob,this.settings.emotion);this.optional(['mix','rising','tense','decisive'][mood],prob)}
 capture(prob){this.optional('capture',prob)}
 announce(n,total,prob=0,final=false){
  if(!this.enabled||!Number.isInteger(n)||n<1||n>total||this.seen.has(n))return false;
  this.seen.add(n);
  const mood=emotionLevel(prob,this.settings.emotion),ball=spokenBall(n,total);
  const factor=this.settings.profile==='discreet'?.45:this.settings.profile==='show'?1.1:.75;
  let text=ball+'!';
  if(this.settings.profile!=='numbers'){
   if(final)text=this.pick('final')+' '+text;
   else if(this.random()<this.settings.frequency/100*factor)text=this.pick('intro').replace('{ball}',ball);
  }
  return this.enqueue({text,mood,volume:this.settings.volume,priority:3,kind:'number',number:n})
 }
 numberBusy(n){return (this.current?.kind==='number'&&(n==null||this.current.number===n))||this.queue.some(x=>x.kind==='number'&&(n==null||x.number===n))}
 status(group,prob=0){
  if(!this.enabled||this.settings.profile==='numbers')return false;
  this.queue=this.queue.filter(x=>x.kind==='number'||(group==='finish'&&x.kind==='confirmed'));
  if(this.current?.kind!=='number'&&!(group==='finish'&&this.current?.kind==='confirmed'))this.cancelCurrent();
  return this.enqueue({text:this.pick(group),mood:group==='confirmed'?3:emotionLevel(prob,this.settings.emotion),volume:this.settings.volume,priority:2,kind:group})
 }
 preview(total){if(!this.enabled||this.current||this.queue.length)return;this.enqueue({text:'Teste de narração. '+spokenBall(total===90?54:7,total)+'!',mood:1,volume:this.settings.volume,priority:1,kind:'preview'})}
 tick({paused=false,phase='',conference='',prob=0,active=false}={}){
  const now=this.clock();if(this.current&&now>=this.current.deadline){this.cancelCurrent();this.output.timeout?.();this.pump()}
  if(!this.enabled)return;
  const key=paused?(conference||'paused'):'';
  if(key!==this.pauseKey){
   const old=this.pauseKey;this.pauseKey=key;this.nextPause=key?now+8000:Infinity;
   if(old&&!key&&active){this.queue=this.queue.filter(x=>['number','confirmed','finish'].includes(x.kind));if(this.current&&!['number','confirmed','finish'].includes(this.current.kind))this.cancelCurrent();if(this.settings.profile!=='numbers')this.enqueue({text:this.pick('resume'),mood:emotionLevel(prob,this.settings.emotion),volume:this.settings.volume,priority:1,kind:'resume'})}
   if(key&&this.current?.priority===0)this.cancelCurrent();
  }
  if(!key||!active||!this.settings.pauseComments||this.settings.profile==='numbers'||now<this.nextPause||this.current||this.queue.length)return;
  const group=conference==='check'?'check':conference==='confirmed'?'pause':phase.startsWith('exhibit')?'pauseExhibit':phase.startsWith('rack')?'pauseRack':'pause';
  this.optional(group,prob,true);this.nextPause=now+this.settings.pauseInterval*1000;
 }
}
export function waitForAnnouncement(track,step,narrator){return !!track&&!track.replay&&track.controller.name==='exhibit_hold'&&track.controller.time+step+1e-9>=track.controller.duration()&&narrator.numberBusy(track.n)}

export function browserSpeech(win=globalThis,report=()=>{}){
 const synth=win.speechSynthesis,Utterance=win.SpeechSynthesisUtterance;
 let active=null,blocked=false;
 return {
  retry(){blocked=false},
  timeout(){blocked=true;report('A voz não respondeu. O sorteio continua; use Testar voz para tentar novamente.')},
  speak(item,done){
   if(blocked)return false;
   if(!synth||!Utterance){report('Síntese de voz indisponível neste navegador.');return false}
   try{
    const u=new Utterance(item.text);const voices=synth.getVoices?.()||[];
    const pt=voices.filter(v=>v.lang?.toLowerCase().replace('_','-')==='pt-br');
    const voice=pt.find(v=>v.localService)||pt[0]||voices.find(v=>v.lang?.toLowerCase().startsWith('pt'));
    if(voice)u.voice=voice;
    u.lang='pt-BR';u.volume=item.volume/100;
    u.rate=[.94,.97,.99,1.02][item.mood]??.94;u.pitch=[1,1.03,1.07,1.11][item.mood]??1;
    const end=error=>{if(active!==u)return;active=null;if(error){blocked=true;report('Voz não reproduzida. Confira a voz do dispositivo ou teste a narração.')}done()};
    u.onend=()=>end(false);u.onerror=()=>end(true);u.onstart=()=>{if(active===u)report('Narração em português ativa.')};active=u;synth.speak(u);return true
   }catch{active=null;blocked=true;report('Não foi possível iniciar a voz do navegador.');return false}
  },
  cancel(){active=null;try{synth?.cancel()}catch{}}
 }
}

// Original short synthesized cues, no recordings or external audio service.
export class SoundCues{
 constructor(win=globalThis){this.win=win;this.ctx=null;this.enabled=false;this.volume=.35;this.hum=null}
 configure(settings){this.enabled=settings.effects;this.volume=settings.effectsVolume/100;if(!this.enabled)this.motor(false)}
 unlock(){if(!this.enabled)return;try{const C=this.win.AudioContext||this.win.webkitAudioContext;if(!C)return;this.ctx||=new C();if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{})}catch{}}
 cue(kind){
  if(!this.enabled||this.ctx?.state!=='running'||!this.volume)return;
  const notes={opening:[392,523],capture:[440],confirm:[660,880],finish:[523,659,784]}[kind]||[];
  notes.forEach((f,i)=>{try{const c=this.ctx,o=c.createOscillator(),g=c.createGain(),t=c.currentTime+i*.12;o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0001,this.volume*.12),t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+.18);o.connect(g).connect(c.destination);o.start(t);o.stop(t+.2)}catch{}});
 }
 motor(on){
  if(!on||!this.enabled||!this.volume||this.ctx?.state!=='running'){if(this.hum){try{this.hum.o.stop()}catch{}this.hum=null}return}
  if(this.hum){this.hum.g.gain.value=this.volume*.025;return}
  try{const o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type='triangle';o.frequency.value=82;g.gain.value=this.volume*.025;o.connect(g).connect(this.ctx.destination);o.start();this.hum={o,g}}catch{}
 }
}
