// Statistical estimate for narration only. Never feeds the physics/RNG.
const choose=(n,k)=>{if(k<0||k>n)return 0;let v=1;for(let i=1;i<=Math.min(k,n-k);i++)v=v*(n-i+1)/i;return v};
export function fixedProbability(total,drawn,required){if(required===0)return 1;if(required>drawn||required>total)return 0;let p=1;for(let i=0;i<required;i++)p*=(drawn-i)/(total-i);return p}
const cap=(x,a,b)=>Math.max(a,Math.min(b,x));
const integer=(v,d,a,b)=>typeof v==='number'&&Number.isFinite(v)?cap(Math.round(v),a,b):d;
export const prizeModes=['full','line','twoLines','custom'];
export function normalizeNarration(raw={},total=75){
 const c=raw&&typeof raw==='object'?raw:{};
 return {cards:integer(c.cards,50,1,100000),prize:prizeModes.includes(c.prize)?c.prize:'full',custom:integer(c.custom,10,1,total===90?15:24),
 profile:['numbers','discreet','tv','show'].includes(c.profile)?c.profile:'tv',frequency:integer(c.frequency,65,0,100),pauseComments:c.pauseComments!==false,
 pauseInterval:integer(c.pauseInterval,30,10,120),emotion:c.emotion!==false,volume:integer(c.volume,90,0,100),effects:c.effects===true,effectsVolume:integer(c.effectsVolume,35,0,100)};
}
const bit=(r,c)=>1<<(r*5+c),free=bit(2,2);
const patterns75=[...Array.from({length:5},(_,r)=>Array.from({length:5},(_,c)=>bit(r,c)).reduce((a,b)=>a|b)),...Array.from({length:5},(_,c)=>Array.from({length:5},(_,r)=>bit(r,c)).reduce((a,b)=>a|b)),Array.from({length:5},(_,i)=>bit(i,i)).reduce((a,b)=>a|b),Array.from({length:5},(_,i)=>bit(i,4-i)).reduce((a,b)=>a|b)].map(x=>x&~free);
const patterns90=[31,31<<5,31<<10]; // Uniform disjoint 5-number rows approximation.
const pop=x=>{let k=0;for(;x;x&=x-1)k++;return k};
const termsCache=new Map();
function terms(total,prize){
 const key=total+':'+prize;if(termsCache.has(key))return termsCache.get(key);
 const pats=total===75?patterns75:patterns90, min=prize==='twoLines'?2:1, combined=new Map();
 if(prize==='full'){const groups=total===75?[5,5,4,5,5]:null;return [{n:total===75?24:15,groups,coefficient:1}]}
 for(let subset=1;subset<(1<<pats.length);subset++){
  const count=pop(subset);if(count<min)continue;
  let mask=0;for(let i=0;i<pats.length;i++)if(subset&(1<<i))mask|=pats[i];
  const n=pop(mask),groups=total===75?Array.from({length:5},(_,c)=>Array.from({length:5},(_,r)=>Number(!!(mask&bit(r,c)))).reduce((a,b)=>a+b,0)):null;
  const sig=groups?groups.join(','):String(n);
  // Inclusion-exclusion for at least min completed distinct lines.
  const coefficient=(count-min)%2?-choose(count-1,min-1):choose(count-1,min-1);
  const prev=combined.get(sig);if(prev)prev.coefficient+=coefficient;else combined.set(sig,{n,groups,coefficient});
 }
 const result=[...combined.values()].filter(x=>x.coefficient);termsCache.set(key,result);return result;
}
export function roomProbability(total,drawn,settings){
 total=total===90?90:75;const cfg=normalizeNarration(settings,total);
 const actual=Array.isArray(drawn)?[...new Set(drawn.filter(n=>Number.isInteger(n)&&n>=1&&n<=total))]:null;
 const count=actual?actual.length:integer(drawn,0,0,total);
 const groups=actual&&total===75?Array.from({length:5},(_,c)=>actual.filter(n=>Math.floor((n-1)/15)===c).length):null;
 const chance=cfg.prize==='custom'?fixedProbability(total,count,cfg.custom):terms(total,cfg.prize).reduce((sum,t)=>sum+t.coefficient*(groups?t.groups.reduce((p,k,i)=>p*fixedProbability(15,groups[i],k),1):fixedProbability(total,count,t.n)),0);
 const p=cap(chance,0,1);
 return p===1?1:-Math.expm1(cfg.cards*Math.log1p(-p));
}
const medianCache=new Map();
export function medianDraw(total,settings){
 const c=normalizeNarration(settings,total),key=[total,c.cards,c.prize,c.custom].join(':');
 if(medianCache.has(key))return medianCache.get(key);
 let lo=0,hi=total;while(lo<hi){const m=(lo+hi)>>1;if(roomProbability(total,m,c)>=.5)hi=m;else lo=m+1}
 if(medianCache.size>200)medianCache.clear();medianCache.set(key,lo);return lo
}
export function emotionLevel(prob,enabled=true){return !enabled?0:prob>=.9?3:prob>=.5?2:prob>=.1?1:0}
