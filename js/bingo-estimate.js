// Statistical estimate for narration only. Never feeds the physics/RNG.
const choose=(n,k)=>{if(k<0||k>n)return 0;let v=1;for(let i=1;i<=Math.min(k,n-k);i++)v=v*(n-i+1)/i;return v};
export function fixedProbability(total,drawn,required){if(required===0)return 1;if(required>drawn||required>total)return 0;let p=1;for(let i=0;i<required;i++)p*=(drawn-i)/(total-i);return p}
const cap=(x,a,b)=>Math.max(a,Math.min(b,x));
const integer=(v,d,a,b)=>typeof v==='number'&&Number.isFinite(v)?cap(Math.round(v),a,b):d;
export const prizeModes=['full','partial'];
export const patternTypes=['rows','columns','diagonals','outerCorners','innerCorners'];
const lineTypes=patternTypes.slice(0,3);
const bit=(r,c)=>1<<(r*5+c),center=bit(2,2);
const mask=cells=>cells.reduce((m,[r,c])=>m|bit(r,c),0);
const geometry75={
 rows:Array.from({length:5},(_,r)=>mask(Array.from({length:5},(_,c)=>[r,c]))),
 columns:Array.from({length:5},(_,c)=>mask(Array.from({length:5},(_,r)=>[r,c]))),
 diagonals:[mask(Array.from({length:5},(_,i)=>[i,i])),mask(Array.from({length:5},(_,i)=>[i,4-i]))],
 outerCorners:[mask([[0,0],[0,4],[4,0],[4,4]])],
 innerCorners:[mask([[1,1],[1,3],[3,1],[3,3]])]
};
const patterns90=[31,31<<5,31<<10]; // Uniform disjoint 5-number rows approximation.
const full75=(1<<25)-1;
const pop=x=>{let k=0;for(;x;x&=x-1)k++;return k};
const columnMasks=geometry75.columns;
function selectedPatterns(raw,legacy){
 const chosen=Array.isArray(raw)?patternTypes.filter(k=>raw.includes(k)):legacy?lineTypes:patternTypes;
 return chosen.length?chosen:['rows'];
}
function countPatterns(total,patterns){return total===90?patterns90.length:patterns.reduce((s,k)=>s+geometry75[k].length,0)}
export function normalizeNarration(raw={},total=75){
 const c=raw&&typeof raw==='object'?raw:{},legacyLine=['line','twoLines'].includes(c.prize),legacyCustom=c.prize==='custom';
 const prize=legacyLine||legacyCustom?'partial':prizeModes.includes(c.prize)?c.prize:'full';
 const centerFree=c.centerFree!==false,patterns=selectedPatterns(c.patterns,legacyLine);
 const partialMode=legacyCustom||c.partialMode==='fixed'?'fixed':'patterns';
 const minPatterns=integer(c.minPatterns,c.prize==='twoLines'?2:1,1,Math.min(2,countPatterns(total,patterns)));
 const maxNumbers=total===90?15:centerFree?24:25;
 return {cards:integer(c.cards,50,1,100000),prize,centerFree,patterns,partialMode,minPatterns,custom:integer(c.custom,10,1,maxNumbers),
 profile:['numbers','discreet','tv','show'].includes(c.profile)?c.profile:'tv',frequency:integer(c.frequency,65,0,100),pauseComments:c.pauseComments!==false,
 pauseInterval:integer(c.pauseInterval,30,10,120),emotion:c.emotion!==false,volume:integer(c.volume,90,0,100),effects:c.effects===true,effectsVolume:integer(c.effectsVolume,35,0,100)};
}
// A 75-ball card is a 5x5 grid; only the central square can be free.
// The 90-ball model has three rows of five numbers; no center/corner semantics.
function patternMasks(total,cfg){
 if(cfg.prize==='full')return total===90?[(1<<15)-1]:[cfg.centerFree?full75&~center:full75];
 if(total===90)return patterns90;
 const masks=cfg.patterns.flatMap(k=>geometry75[k]);
 return cfg.centerFree?masks.map(m=>m&~center):masks;
}
export function prizeRequirements(total,settings){
 total=total===90?90:75;const cfg=normalizeNarration(settings,total);
 if(cfg.prize==='partial'&&cfg.partialMode==='fixed')return [{count:cfg.custom,patterns:1}];
 const masks=patternMasks(total,cfg),counts=new Map();
 for(const m of masks)counts.set(pop(m),(counts.get(pop(m))||0)+1);
 return [...counts].sort((a,b)=>a[0]-b[0]).map(([count,patterns])=>({count,patterns}));
}
export function prizeEstimateKey(total,settings){
 const c=normalizeNarration(settings,total);
 return JSON.stringify([total,c.cards,c.prize,c.centerFree,c.patterns,c.partialMode,c.minPatterns,c.custom]);
}
const termsCache=new Map();
function terms(total,cfg){
 const key=JSON.stringify([total,cfg.prize,cfg.centerFree,cfg.patterns,cfg.minPatterns]);
 if(termsCache.has(key))return termsCache.get(key);
 const pats=patternMasks(total,cfg),min=cfg.prize==='full'?1:cfg.minPatterns,combined=new Map();
 const unions=new Uint32Array(1<<pats.length);
 // Inclusion-exclusion across selected patterns, with overlap handled by mask
 // union. For at least two completed patterns, coefficients are +/- (j-1).
 for(let subset=1;subset<unions.length;subset++){
  const lowest=subset&-subset,previous=subset^lowest,index=31-Math.clz32(lowest);
  const union=unions[subset]=unions[previous]|pats[index];
  const count=pop(subset);if(count<min)continue;
  const n=pop(union),groups=total===75?columnMasks.map(m=>pop(union&m)):null;
  const sig=groups?groups.join(','):String(n);
  const coefficient=(count-min)%2?-choose(count-1,min-1):choose(count-1,min-1);
  const prev=combined.get(sig);if(prev)prev.coefficient+=coefficient;else combined.set(sig,{n,groups,coefficient});
 }
 const result=[...combined.values()].filter(x=>x.coefficient);
 if(termsCache.size>=64)termsCache.clear();termsCache.set(key,result);return result;
}
export function roomProbability(total,drawn,settings){
 total=total===90?90:75;const cfg=normalizeNarration(settings,total);
 const actual=Array.isArray(drawn)?[...new Set(drawn.filter(n=>Number.isInteger(n)&&n>=1&&n<=total))]:null;
 const count=actual?actual.length:integer(drawn,0,0,total);
 const groups=actual&&total===75?Array.from({length:5},(_,c)=>actual.filter(n=>Math.floor((n-1)/15)===c).length):null;
 let chance=0;
 if(cfg.prize==='partial'&&cfg.partialMode==='fixed')chance=fixedProbability(total,count,cfg.custom);
 else{
  // Precompute the chance of each required set size (or column count).
  const perSize=Array.from({length:total===90?16:26},(_,k)=>fixedProbability(total,count,k));
  const perGroup=groups?.map(g=>Array.from({length:6},(_,k)=>fixedProbability(15,g,k)));
  let correction=0;
  for(const t of terms(total,cfg)){
   const v=t.coefficient*(perGroup?t.groups.reduce((p,k,i)=>p*perGroup[i][k],1):perSize[t.n]);
   const y=v-correction,temp=chance+y;correction=(temp-chance)-y;chance=temp;
  }
 }
 const p=cap(chance,0,1);
 return p===1?1:p===0?0:-Math.expm1(cfg.cards*Math.log1p(-p));
}
const medianCache=new Map();
export function medianDraw(total,settings){
 total=total===90?90:75;
 const c=normalizeNarration(settings,total),key=prizeEstimateKey(total,c);
 if(medianCache.has(key))return medianCache.get(key);
 let lo=0,hi=total;while(lo<hi){const m=(lo+hi)>>1;if(roomProbability(total,m,c)>=.5)hi=m;else lo=m+1}
 if(medianCache.size>200)medianCache.clear();medianCache.set(key,lo);return lo
}
export function emotionLevel(prob,enabled=true){return !enabled?0:prob>=.9?3:prob>=.5?2:prob>=.1?1:0}
