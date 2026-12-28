import {newRotaryFins,stepRotaryFins,collideRotaryFin} from './rotary-fins.js?v=2.1.4';
import {outletLayout} from './outlets.js?v=2.1.4';
export const defaults = {
  "power": 68,
  "suction": 78,
  "turbulence": 35,
  "mass": 3,
  "gravity": 9.8,
  "friction": 0.24,
  "wallFriction": 0.12,
  "bounce": 0.67,
  "drag": 0.22,
  "swirl": 0.38,
  "compensation": 0.65,
  "mixSeconds": 1.5
};
export const airModels={original:'Original V1.9',plus:'Pneumático Plus',rotary:'Pneumático Rotativo',turbulent:'Pneumático Turbulento',valve:'Válvula variável',adaptive:'Pneumático Adaptativo',advanced:'Pneumático Advanced'};
export function normalizeAir(raw={}){return {airModel:Object.hasOwn(airModels,raw?.airModel)?raw.airModel:'original',deflectors:raw?.deflectors===true}}
export function airFeatures(raw){const {airModel:m,deflectors}=normalizeAir(raw);return {jets:['plus','rotary','turbulent','adaptive','advanced'].includes(m),rotary:['rotary','advanced'].includes(m),variable:['turbulent','advanced'].includes(m),valve:['valve','advanced'].includes(m),adaptive:['adaptive','advanced'].includes(m),deflectors: deflectors}}
export const hardwareDefaults={finCount:4,finRadius:.19,finHalf:.23,finHeight:-.12,finInset:.13,finTilt:0,finShape:'rounded',jetCount:6,jetStrength:1,jetPeriod:1,jetAngle:.8,jetPattern:'legacy',multiFlow:0,endAssist:0,apsEnabled:0,apsHeight:.70,apsSpeed:.45,apsDwell:.8,apsReduction:.70,apsAttack:.3,apsRecovery:.8,apsProtect:1};
export function normalizeHardware(raw={}){
 const num=(k,lo,hi)=>typeof raw?.[k]==='number'&&Number.isFinite(raw[k])?clamp(raw[k],lo,hi):hardwareDefaults[k];
 return {finCount:[2,4,6,8].includes(raw?.finCount)?raw.finCount:4,finRadius:num('finRadius',.08,.22),finHalf:num('finHalf',.10,.35),finHeight:num('finHeight',-.65,.50),finInset:num('finInset',.08,.26),finTilt:num('finTilt',-45,45),finShape:['rounded','straight','curved'].includes(raw?.finShape)?raw.finShape:'rounded',jetCount:[3,4,6,8].includes(raw?.jetCount)?raw.jetCount:6,jetStrength:num('jetStrength',0,2),jetPeriod:num('jetPeriod',.4,3),jetAngle:num('jetAngle',-1.57,1.57),jetPattern:['legacy','alternate','pulse'].includes(raw?.jetPattern)?raw.jetPattern:'legacy',multiFlow:num('multiFlow',0,1),endAssist:num('endAssist',0,1),apsEnabled:raw?.apsEnabled===1?1:0,apsHeight:num('apsHeight',.55,.9),apsSpeed:num('apsSpeed',.1,1.5),apsDwell:num('apsDwell',.2,3),apsReduction:num('apsReduction',.1,1),apsAttack:num('apsAttack',.1,1),apsRecovery:num('apsRecovery',.2,3),apsProtect:raw?.apsProtect===0?0:1};
}
export function deflectorLayout(R=2.25,cy=3.05,raw={}){
 const f=normalizeHardware(raw),out=[];
 for(let i=0;i<f.finCount;i++){const a=Math.PI/4+i*2*Math.PI/f.finCount,rad=R-f.finInset,x=rad*Math.cos(a),y=cy+f.finHeight,z=rad*Math.sin(a),theta=f.finTilt*Math.PI/180,ux=-Math.sin(a)*Math.sin(theta),uy=Math.cos(theta),uz=Math.cos(a)*Math.sin(theta);
 const segment=(px,py,pz,qx,qy,qz)=>{const len=Math.hypot(qx-px,qy-py,qz-pz);out.push({x:(px+qx)/2,y:(py+qy)/2,z:(pz+qz)/2,radius:f.finShape==='straight'?f.finRadius*.65:f.finRadius,half:len/2,ux:(qx-px)/len,uy:(qy-py)/len,uz:(qz-pz)/len})};
 if(f.finShape==='curved'){const p=[x-ux*f.finHalf,y-uy*f.finHalf,z-uz*f.finHalf],q=[x+ux*f.finHalf,y+uy*f.finHalf,z+uz*f.finHalf],m=[x-.08*Math.cos(a),y,z-.08*Math.sin(a)];segment(...p,...m);segment(...m,...q)}
 else out.push({x,y,z,radius:f.finShape==='straight'?f.finRadius*.65:f.finRadius,half:f.finHalf,ux,uy,uz});
 }return out
}
export function endFlow(fill,seconds,amount){const low=clamp((.35-fill)/.35,0,1),late=clamp((seconds-1.5)/8,0,1);return {jetScale:1-amount*low*.85,center:amount*low,boost:1+amount*(.8*low+.8*late)}}

export function jetLayout(angle=0,count=6){return Array.from({length:count},(_,i)=>{const a=count===6?angle+i*Math.PI/3:angle+i*2*Math.PI/count;return {x:.70*Math.cos(a),z:.70*Math.sin(a),a}})}
export function mixingSensors(balls,cy=3.05,mouth=3.76){let speed=0,near=0,slow=0;const bins=Array(8).fill(0);for(const b of balls){const v=Math.hypot(b.vx,b.vy,b.vz);speed+=v;slow+=Number(v<.45);near+=Number(Math.hypot(b.x,b.z)<.65&&Math.abs(b.y-mouth)<.75);bins[(b.x>=0?1:0)+(b.y>=cy?2:0)+(b.z>=0?4:0)]++}const n=balls.length||1;return {speed:speed/n,near:near/n,slow:slow/n,spread:balls.length?bins.filter(x=>x).length/Math.min(8,balls.length):0,bins,lower:bins[0]+bins[1]+bins[4]+bins[5]}}
// Eight fixed azimuth sectors. Dwell follows the physical object, never its label.
export function apsSector(x,z){return Math.floor((Math.atan2(z,x)+2*Math.PI)%(2*Math.PI)/(Math.PI/4))%8}
export function apsProtected(b,mouth,open,hw){return !!(hw.apsProtect&&open&&Math.hypot(b.x,b.z)<.65&&Math.abs(b.y-mouth)<.8)}
export class AntiPinning {
 constructor(){this.gains=Array(8).fill(1);this.holds=Array(8).fill(0);this.dwell=new WeakMap();this.activations=0;this.activeSeconds=0;this.pinned=0;this.enabled=false}
 reset(){this.gains.fill(1);this.holds.fill(0);this.dwell=new WeakMap();this.pinned=0;this.enabled=false}
 step(balls,h,hw,{motor,open,floor,top,mouth}){
  if(!motor||!hw.apsEnabled){if(this.enabled)this.reset();return}
  this.enabled=true;const demand=Array(8).fill(false);this.pinned=0;
  const threshold=floor+(top-floor)*hw.apsHeight;
  for(const b of balls){const sector=apsSector(b.x,b.z),eligible=b.y>=threshold&&Math.hypot(b.vx,b.vy,b.vz)<=hw.apsSpeed&&!apsProtected(b,mouth,open,hw);
   const previous=this.dwell.get(b),seconds=eligible?(previous?.sector===sector?previous.seconds:0)+h:0;this.dwell.set(b,{sector,seconds});
   if(eligible&&seconds+1e-9>=hw.apsDwell){demand[sector]=true;this.pinned++}
  }
  for(let i=0;i<8;i++){if(demand[i]){if(this.holds[i]<=0)this.activations++;this.holds[i]=Math.max(hw.apsAttack+.25,.5)}else this.holds[i]=Math.max(0,this.holds[i]-h);
   const target=this.holds[i]>0?1-hw.apsReduction:1,rate=hw.apsReduction/(target<this.gains[i]?hw.apsAttack:hw.apsRecovery);
   this.gains[i]+=clamp(target-this.gains[i],-rate*h,rate*h);this.gains[i]=clamp(this.gains[i],1-hw.apsReduction,1);
  }
  if(this.gains.some(x=>x<.999))this.activeSeconds+=h;
 }
 factor(b,mouth,open,hw){if(!this.enabled||apsProtected(b,mouth,open,hw))return 1;return this.gains[apsSector(b.x,b.z)]}
}
export const testPulse={open:2.0,rest:1.2};
export function letter(n,total=75){return total===90?'':"BINGO"[Math.floor((n-1)/15)]}
function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
// Separate label stream from the physical simulation; rejection avoids modulo bias.
function mixSeed(x){x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b);return (x^(x>>>16))>>>0||1}
export function shuffledLabels(total,seed){let x=mixSeed(seed^0x9e3779b9);const labels=Array.from({length:total},(_,i)=>i+1);for(let i=total-1;i>0;i--){const bound=i+1,limit=Math.floor(4294967295/bound)*bound;let u;do{x^=x<<13;x^=x>>>17;x^=x<<5;u=(x>>>0)-1}while(u>=limit);const j=u%bound;[labels[i],labels[j]]=[labels[j],labels[i]]}return labels}
function randomSeed(){return crypto.getRandomValues(new Uint32Array(1))[0]||1}
// Real sessions use an independent cryptographic permutation at initialization.
// This does not select a winning ball; it only assigns labels to physical spheres.
export function cryptoLabels(total,source=crypto){
 const labels=Array.from({length:total},(_,i)=>i+1),buffer=new Uint32Array(128);let pos=buffer.length;
 function word(){if(pos===buffer.length){source.getRandomValues(buffer);pos=0}return buffer[pos++]}
 for(let i=total-1;i>0;i--){const bound=i+1,limit=Math.floor(4294967296/bound)*bound;let u;do{u=word()}while(u>=limit);const j=u%bound;[labels[i],labels[j]]=[labels[j],labels[i]]}return labels
}
export class Globe {
  constructor(settings={},seed,dimensions={},total=75){this.total=total===90?90:75;this.settings={...defaults,...settings};this.liveRandom=seed===undefined;this.seed=this.liveRandom?randomSeed():seed>>>0||1;this.labelSeed=mixSeed(this.seed^0x51ed270b);this.cy=3.05;this.floor=1.17;this.mouth=3.76;this.setDimensions(dimensions);this.reset()}
  setDimensions(d={}){this.r=Number.isFinite(d.ballRadius)?clamp(d.ballRadius,.145,this.total===90 ? .145:.17):(this.total===90 ? .145:.17);this.R=Number.isFinite(d.globeRadius)?clamp(d.globeRadius,2.15,2.35):2.25}
  rnd(){let x=this.seed;x^=x<<13;x^=x>>>17;x^=x<<5;this.seed=x>>>0;return this.seed/4294967296}
  reseed(){this.liveRandom=true;this.seed=randomSeed();this.labelSeed=mixSeed(this.seed^0x51ed270b)}
  mixReady(){const seconds=Number.isFinite(this.settings.mixSeconds)?clamp(this.settings.mixSeconds,1.5,12):1.5;return this.mixTime+1e-9>=seconds+this.mixJitter&&this.elapsed+1e-9>=this.nextMixAt}
  reset(){this.rotor=0;this.omega=0;this.held=null;this.captureStopAt=null;this.rotaryFins=newRotaryFins();const labels=this.liveRandom?cryptoLabels(this.total):shuffledLabels(this.total,this.labelSeed);this.labelSeed=mixSeed(this.labelSeed);this.nextMixAt=0;this.continuous=false;this.testAccept=false;this.nextPulseAt=0;this.pulseEndsAt=0;this.inFlight=[];this.balls=[];this.drawn=[];this.pending=null;this.motor=false;this.air=0;this.open=false;this.elapsed=0;this.captureTime=0;this.status="idle";this.events=[];this.mixTime=0;this.flow=0;this.motion=0;this.peakImpact=0;this.valve=0;this.suctionLevel=0;this.purgeCount=0;this.mixJitter=0;this.airAngle=0;this.airSensors={speed:0,near:0,slow:0,spread:0};this.sensorAt=0;this.airGain=1;this.airState=null;this.airSignature='';this.mixTelemetry={samples:0,speed:0,near:0,slow:0,spread:0,impact:0,collisions:0,occupancy:Array(8).fill(0)};this.endGain=1;this.aps=new AntiPinning();
    for(let n=1;n<=this.total;n++){let p;for(let tries=0;tries<10000;tries++){p={x:(this.rnd()-.5)*3.6,y:this.floor+this.r+this.rnd()*1.05,z:(this.rnd()-.5)*3.6};if(Math.hypot(p.x,p.y-this.cy,p.z)<this.R-this.r-.03&&this.balls.every(b=>Math.hypot(b.x-p.x,b.y-p.y,b.z-p.z)>2*this.r+.005))break}
      this.balls.push({...p,n:labels[n-1],phase:n*2.399963229728653,vx:0,vy:0,vz:0,q:[0,0,0,1],wx:0,wy:0,wz:0,state:"globe"})}
  }
  setMotor(on){if(this.open&&!on)return false;const was=this.motor;this.motor=!!on;if(this.motor&&!was&&airFeatures(this.settings).valve)this.mixJitter=this.rnd()*1.25;if(!this.motor){this.mixTime=0;this.mixJitter=0}return true}
  request(){if(this.continuous||this.inFlight.length||!this.motor||this.open||this.pending||this.drawn.length===this.total||!this.mixReady())return false;this.open=true;this.captureTime=0;this.captureStopAt=null;this.purgeCount=0;this.status="capture";return true}
  startContinuous(){if(this.pending||this.open||this.drawn.length||this.inFlight.length)return false;this.continuous=true;this.nextPulseAt=this.elapsed;this.pulseEndsAt=0;this.captureTime=0;this.purgeCount=0;this.setMotor(true);return true}
  closeTestPulse(){this.open=false;this.testAccept=false;this.nextPulseAt=this.elapsed+testPulse.rest+(airFeatures(this.settings).valve?this.rnd()*.8:0);this.pulseEndsAt=0}
  feedContinuous(accept){
    if(!this.continuous)return;
    const available=this.motor&&this.mixTime>=1.5+(airFeatures(this.settings).valve?this.mixJitter:0)&&this.drawn.length+this.inFlight.length<this.total&&accept&&this.inFlight.length<2;
    if(this.open&&(!available||this.elapsed>=this.pulseEndsAt-1e-9))this.closeTestPulse();
    if(!available)return;
    if(!this.open&&this.elapsed>=this.nextPulseAt-1e-9){this.open=true;this.testAccept=true;this.pulseEndsAt=this.elapsed+testPulse.open}
  }
  stopContinuous(){this.continuous=false;this.testAccept=false;this.open=false;this.motor=false;this.mixTime=0}
  finishTest(n){const i=this.inFlight.findIndex(b=>b.n===n);if(i<0)return null;const [b]=this.inFlight.splice(i,1);b.state="stored";this.drawn.push(n);this.events.push({type:"testDraw",number:n,index:this.drawn.length});if(this.drawn.length===this.total)this.stopContinuous();return n}
  finish(){if(!this.pending)return null;const b=this.pending;b.state="stored";this.drawn.push(b.n);this.pending=null;this.mixJitter=airFeatures(this.settings).valve?this.rnd()*1.25:0;this.nextMixAt=this.elapsed+clamp(this.settings.mixSeconds??1.5,1.5,12)+this.mixJitter;this.status=this.drawn.length===this.total?"complete":"idle";this.events.push({type:"draw",number:b.n,letter:letter(b.n,this.total),index:this.drawn.length});return b.n}
  rotate(b,h){const [x,y,z,w]=b.q,a=b.wx*h*.5,c=b.wy*h*.5,d=b.wz*h*.5;const q=[x+a*w+c*z-d*y,y-a*z+c*w+d*x,z+a*y-c*x+d*w,w-a*x-c*y-d*z];const l=Math.hypot(...q)||1;b.q=q.map(v=>v/l)}
  wall(b,nx,ny,nz,penetration){b.x-=nx*penetration;b.y-=ny*penetration;b.z-=nz*penetration;const v=b.vx*nx+b.vy*ny+b.vz*nz;if(v<=0)return;this.peakImpact=Math.max(this.peakImpact,v);this.mixTelemetry.collisions++;const s=this.settings,f=s.wallFriction;const tx=b.vx-v*nx,ty=b.vy-v*ny,tz=b.vz-v*nz;b.vx=tx*(1-f)-s.bounce*v*nx;b.vy=ty*(1-f)-s.bounce*v*ny;b.vz=tz*(1-f)-s.bounce*v*nz;b.wx+=(ny*tz-nz*ty)*f/this.r;b.wy+=(nz*tx-nx*tz)*f/this.r;b.wz+=(nx*ty-ny*tx)*f/this.r}
  bounds(b){const r=this.r,rr=this.R-r;let dx=b.x,dy=b.y-this.cy,dz=b.z,l=Math.hypot(dx,dy,dz);if(l>rr)this.wall(b,dx/l,dy/l,dz/l,l-rr);const low=(this.rotary?this.cy-this.R:this.floor)+r;if(b.y<low)this.wall(b,0,-1,0,low-b.y);
    if(this.rotary||this.setId>=2)return;
    // Outside of the central pipe, including its closed cap.
    const radial=Math.hypot(b.x,b.z),edge=.245+r;
    if(b.y>=this.mouth+r*.22&&radial<edge){if(b.y<this.mouth+r&&b.vy>0&&radial<.245){this.wall(b,0,1,0,b.y-(this.mouth-r));}else{const nx=radial>1e-8?b.x/radial:1,nz=radial>1e-8?b.z/radial:0;this.wall(b,-nx,0,-nz,edge-radial)}}
    if(!this.open&&b.y>this.mouth-r&&b.y<this.mouth+r*.22&&radial<.245+r*.55)this.wall(b,0,1,0,b.y-(this.mouth-r))
  }
  pair(a,b){let x=b.x-a.x,y=b.y-a.y,z=b.z-a.z,l=Math.hypot(x,y,z),diam=2*this.r;if(l>=diam)return;if(l<1e-8){x=1;y=z=0;l=1e-8}const nx=x/Math.hypot(x,y,z),ny=y/Math.hypot(x,y,z),nz=z/Math.hypot(x,y,z),p=(diam-l)*.5;a.x-=nx*p;a.y-=ny*p;a.z-=nz*p;b.x+=nx*p;b.y+=ny*p;b.z+=nz*p;const vx=b.vx-a.vx,vy=b.vy-a.vy,vz=b.vz-a.vz,v=vx*nx+vy*ny+vz*nz;if(v>=0)return;this.peakImpact=Math.max(this.peakImpact,-v);this.mixTelemetry.collisions++;const j=-(1+this.settings.bounce)*v*.5,tx=vx-v*nx,ty=vy-v*ny,tz=vz-v*nz,t=Math.hypot(tx,ty,tz),f=t?Math.min(this.settings.friction*j,t*.25)/t:0;const ix=j*nx-f*tx,iy=j*ny-f*ty,iz=j*nz-f*tz;a.vx-=ix;a.vy-=iy;a.vz-=iz;b.vx+=ix;b.vy+=iy;b.vz+=iz;const k=f/this.r;const wx=(ny*tz-nz*ty)*k,wy=(nz*tx-nx*tz)*k,wz=(nx*ty-ny*tx)*k;a.wx-=wx;a.wy-=wy;a.wz-=wz;b.wx-=wx;b.wy-=wy;b.wz-=wz}
  deflect(b,layout){for(const d of layout){const v=clamp((b.x-d.x)*(d.ux??0)+(b.y-d.y)*(d.uy??1)+(b.z-d.z)*(d.uz??0),-d.half,d.half),dx=d.x+(d.ux??0)*v-b.x,dy=d.uy===1?clamp(b.y,d.y-d.half,d.y+d.half)-b.y:d.y+(d.uy??1)*v-b.y,dz=d.z+(d.uz??0)*v-b.z,l=Math.hypot(dx,dy,dz),reach=d.radius+this.r;if(l<reach&&l>1e-8)this.wall(b,dx/l,dy/l,dz/l,reach-l)}}
  resetRotaryFins(){this.rotaryFins=newRotaryFins()}
  get outlet(){return outletLayout(this)?.capture??null}
  rotaryStep(h){
    this.elapsed+=h;
    if(this.motor)this.mixTime+=h;
    const a=this.rotor, r=this.r, radius=this.R-r;
    const drive=this.motor&&!this.pending;
    // If the scoop has missed during normal mixing, park it briefly at
    // the lowest point. Gravity can settle the remaining balls into it.
    const settling=drive&&this.open&&!this.held&&this.captureTime>4;
    if(settling&&this.captureStopAt==null)this.captureStopAt=Math.ceil((a-1.5*Math.PI)/(2*Math.PI))*2*Math.PI+1.5*Math.PI;
    const target=!drive?0:this.held?Math.min(2,Math.sqrt(8*Math.max(0,this.stopAt-a))):settling?Math.min(1.25,Math.sqrt(8*Math.max(0,this.captureStopAt-a))):1.58+.52*Math.sin(this.elapsed*2.6);
    this.omega+=Math.max(-4*h,Math.min(4*h,target-this.omega));
    this.rotor+=this.omega*h;
    if(this.held)this.rotor=Math.min(this.rotor,this.stopAt);
    if(settling&&this.rotor>=this.captureStopAt){this.rotor=this.captureStopAt;this.omega=0}
    stepRotaryFins(this.rotaryFins,h,!!this.settings.movingFins&&drive&&!this.held&&!settling,()=>this.rnd());
    const x=radius*Math.cos(this.rotor),y=this.cy+radius*Math.sin(this.rotor);
    const live=this.balls.filter(b=>b.state==='globe'&&b!==this.held);
    let nearest=null,distance=r*1.65,energy=0;
    for(const b of live){
      const dy=b.y-this.cy, touch=Math.hypot(b.x,dy,b.z)>this.R-r-.05;
      if(drive&&this.open&&this.captureTime>4){b.vx-=h*(9*b.x+4*b.vx);b.vz-=h*(9*b.z+4*b.vz)}
      if(touch&&drive){
        const grip=Math.min(1,h*(this.open&&this.captureTime>4 ? .25 : 13));
        b.vx+=(-dy*this.omega-b.vx)*grip;
        b.vy+=(b.x*this.omega-b.vy)*grip;
        b.vz+=(-b.z*5+Math.sin(a*3+b.phase)*2)*h;
      }
      // Moving ribs share their pose with the renderer; actual face and edge
      // contacts transfer the local surface velocity, in either direction.
      for(let i=0;i<this.rotaryFins.length;i++)collideRotaryFin(this,b,this.rotaryFins[i],i);
      b.vy+=h*(-this.settings.gravity+(drive&&this.assistAir&&(!this.open||this.captureTime<4)?this.settings.power*.62*Math.exp(-3*(b.x*b.x+b.z*b.z)):0));
      b.x+=b.vx*h;b.y+=b.vy*h;b.z+=b.vz*h;
      for(let i=0;i<this.rotaryFins.length;i++)collideRotaryFin(this,b,this.rotaryFins[i],i);
      b.wz=-b.vx/r;b.wx=b.vz/r;this.rotate(b,h);this.bounds(b);
      energy+=Math.hypot(b.vx,b.vy,b.vz);
      const d=Math.hypot(b.x-x,b.y-y,b.z);
      if(this.open&&!this.held&&y<this.cy-.8&&d<distance){nearest=b;distance=d}
    }
    this.motion=energy/Math.max(1,live.length);
    if(nearest){
      this.held=nearest;this.captureStopAt=null;
      this.stopAt=Math.ceil((this.rotor-Math.PI/2)/(2*Math.PI))*2*Math.PI+Math.PI/2;
    }
    if(this.held){
      const b=this.held;
      Object.assign(b,{x,y,z:0,vx:0,vy:0,vz:0});
      if(this.rotor>=this.stopAt-1e-5){
        this.omega=0;this.open=false;this.pending=b;this.held=null;
        b.state='transport';this.status='transport';this.events.push({type:'capture',number:b.n});
      }
    }else if(this.open&&(this.captureTime+=h)>22){
      this.open=false;this.status='idle';this.events.push({type:'timeout'});
    }
    for(let k=0;k<2;k++)for(let i=0;i<live.length;i++){
      const b=live[i];if(b===this.held||b.state!=='globe')continue;
      for(let j=0;j<i;j++)if(live[j]!==this.held&&live[j].state==='globe')this.pair(b,live[j]);
      if(this.held){const v=this.held;this.pair(b,{...v})}
      this.bounds(b);
    }
  }
  step(h){if(this.rotary&&!this.continuous)return this.rotaryStep(h);const s=this.settings;this.elapsed+=h;this.air+=(Number(this.motor)-this.air)*(1-Math.exp(-h*(this.motor?2.5:1.7)));this.peakImpact*=Math.exp(-h*5);if(this.motor)this.mixTime+=h;
    const live=this.balls.filter(b=>b.state==="globe"),fill=live.length/this.total,correction=1-s.compensation*.32*(1-fill),power=s.power/100*this.air*correction,m=3/s.mass,noise=s.turbulence/100,drag=Math.exp(-h*(.13+s.drag));this.flow=power;let speedSum=0;
    const signature=(s.airModel||'original')+':'+(s.deflectors===true)+':'+this.R+':'+Object.keys(hardwareDefaults).map(k=>s[k]??hardwareDefaults[k]).join(':');if(signature!==this.airSignature){this.airSignature=signature;this.airState=airFeatures(s);this.hardware=normalizeHardware(s);this.bumpers=this.airState.deflectors?deflectorLayout(this.R,this.cy,this.hardware):[];this.airGain=1}
    const feat=this.airState,hw=this.hardware,t=this.elapsed;if(t>=this.sensorAt){this.airSensors=mixingSensors(live,this.cy,this.mouth);this.sensorAt=t+.25;if(this.motor&&live.length){const m=this.mixTelemetry;m.samples++;for(const k of ['speed','near','slow','spread'])m[k]+=this.airSensors[k];m.impact+=this.peakImpact;this.airSensors.bins.forEach((n,i)=>m.occupancy[i]+=n)}}
    if(feat.rotary)this.airAngle+=h*(.35+1.05*Math.sin(t*.47));else this.airAngle=0;
    const gainTarget=feat.adaptive?clamp(1+.32*this.airSensors.slow+.22*this.airSensors.near+.12*(1-fill),1,1.5):1;this.airGain+=(gainTarget-this.airGain)*(1-Math.exp(-h*2));
    const assist=endFlow(fill,this.open?this.captureTime:0,hw.endAssist),jets=feat.jets?jetLayout(this.airAngle,hw.jetCount):null,pressure=feat.valve?1+.13*Math.sin(t*3.1)+.08*Math.sin(t*5.7):1;
    // Shuffle the physical solver order independently of the printed number.
    for(let i=live.length-1;i>0;i--){const j=Math.floor(this.rnd()*(i+1));[live[i],live[j]]=[live[j],live[i]]}
    this.endGain=assist.boost;const entrants=[];
    this.valve+=(Number(this.open)-this.valve)*(1-Math.exp(-h*18));this.suctionLevel+=(Number(this.open)-this.suctionLevel)*(1-Math.exp(-h*8));if(this.open&&(!this.continuous||this.testAccept)){this.captureTime+=h;const p=Math.min(2,Math.floor(this.captureTime/7));if(p>this.purgeCount){this.purgeCount=p;this.events.push({type:"purge",attempt:p})}if(this.captureTime>22){this.open=false;this.status="idle";if(this.continuous)this.stopContinuous();this.events.push({type:"timeout"})}}
    this.aps.step(live,h,hw,{motor:this.motor,open:this.open,floor:this.floor+this.r,top:this.cy+this.R-this.r,mouth:this.mouth});
    const port=this.outlet;
    for(const b of live){const rho=Math.hypot(b.x,b.z),jet=Math.exp(-rho*rho/(1.25+.20*fill)),height=clamp((b.y-this.floor)/3.5,0,1),t=this.elapsed;
      const swirl=5.8*s.swirl*(.85+.15*Math.sin(t*.9)),pulse=1+noise*.12*Math.sin(t*2.7+rho*2.3);let ax=power*m*(-b.x*(7*(1-height)-2.5*height)-b.z*swirl),az=power*m*(-b.z*(7*(1-height)-2.5*height)+b.x*swirl),ay=-s.gravity+power*m*(33*jet*pulse+8*(1-jet)*(1-height)-5*height);
      ax+=power*m*noise*(8*Math.sin(t*5.2+b.z*3.2)+12*(this.rnd()-.5));az+=power*m*noise*(8*Math.cos(t*4.1+b.x*3.1)+12*(this.rnd()-.5));ay+=power*m*noise*10*Math.sin(t*6+b.x*4+b.z*3);
      if(jets){let jx=0,jz=0,jy=0;for(const j of jets){const dx=b.x-j.x,dz=b.z-j.z,w=Math.exp(-(dx*dx+dz*dz)/(.32+.50*height)),pulse=1+.38*Math.sin(t*(feat.variable?3.7:1.5)*hw.jetPeriod+j.a*2),gate=hw.jetPattern==='alternate'?(.15+.85*(.5+.5*Math.sin(t*3*hw.jetPeriod+j.a*3))):hw.jetPattern==='pulse'?(.25+.75*(.5+.5*Math.sin(t*4*hw.jetPeriod+j.a))):1;const strength=hw.jetStrength*assist.jetScale*gate;jx+=(Math.cos(j.a+hw.jetAngle)*3-dx*2)*w*pulse*strength;jz+=(Math.sin(j.a+hw.jetAngle)*3-dz*2)*w*pulse*strength;jy+=w*pulse*strength}ax+=power*m*this.airGain*jx*2;az+=power*m*this.airGain*jz*2;ay+=power*m*this.airGain*(5*jy-2*jet*hw.jetStrength*assist.jetScale);if(feat.variable){ax+=power*m*4*Math.sin(t*1.8+b.y*2);az+=power*m*4*Math.cos(t*2.1+b.y*2)}}
      if(feat.adaptive){ax*=this.airGain;az*=this.airGain;ay+=(ay+s.gravity)*(this.airGain-1)}
      if(hw.multiFlow){const a=power*m*hw.multiFlow;ax+=a*(-b.z*3*Math.sin(t*.8)+3*Math.sin(t*2+b.y));az+=a*(b.x*3*Math.sin(t*.8)+3*Math.cos(t*2+b.y));ay+=a*4*Math.sin(t*1.6+b.x*2-b.z*2)}
      if(hw.endAssist){ax-=power*m*assist.center*b.x*7;az-=power*m*assist.center*b.z*7;ay+=power*m*assist.center*18*jet;if(this.open){ax*=1-.55*assist.center;az*=1-.55*assist.center}}
      // Reduce only upward pneumatic acceleration; gravity, suction and lateral motion are unchanged.
      if(hw.apsEnabled&&ay+s.gravity>0){const factor=this.aps.factor(b,this.mouth,this.open,hw);if(factor<1)ay=(ay+s.gravity)*factor-s.gravity}
      if(port&&this.open&&s.suction>0){
        const dx=port[0]-b.x,dy=port[1]-b.y,dz=port[2]-b.z;
        const d=Math.max(.01,Math.hypot(dx,dy,dz));
        const force=s.suction*.98*m*this.suctionLevel*pressure*assist.boost/(d*(1+d*d*.12));
        ax+=dx*force;ay+=dy*force;az+=dz*force;
        if(d<.7){const brake=Math.exp(-6*h);b.vx*=brake;b.vy*=brake;b.vz*=brake}
      }else if(this.open&&s.suction>0){const target=b.y>this.mouth-.28&&rho>.39?this.mouth-.48:this.mouth-.10;const dx=-b.x,dy=target-b.y,dz=-b.z,d=Math.hypot(dx,dy,dz),pull=s.suction/100*m*77*this.suctionLevel*pressure*assist.boost*(1+.09*this.purgeCount)/(1+d*d*.18);if(d>.02){ax+=dx/d*pull;ay+=dy/d*pull;az+=dz/d*pull}if(d<.6){b.vx*=Math.exp(-h*8);b.vz*=Math.exp(-h*8)}}
      b.vx=(b.vx+ax*h)*drag;b.vy=(b.vy+ay*h)*drag;b.vz=(b.vz+az*h)*drag;const speed=Math.hypot(b.vx,b.vy,b.vz);if(speed>12){b.vx*=12/speed;b.vy*=12/speed;b.vz*=12/speed}speedSum+=Math.min(speed,12);
      const prevX=b.x,prevY=b.y,prevZ=b.z;b.x+=b.vx*h;b.y+=b.vy*h;b.z+=b.vz*h;
      if(port&&this.open&&(!this.continuous||this.testAccept)&&this.valve>.75&&s.suction>0){
        const dist=Math.hypot(b.x-port[0],b.y-port[1],b.z-port[2]);
        if(dist<.23){entrants.push({ball:b,arrival:dist,tie:this.rnd()});continue}
      }
      if(!port&&this.open&&(!this.continuous||this.testAccept)&&this.valve>.75&&s.suction>0&&b.y>this.mouth-.25&&b.y<this.mouth+.10&&Math.hypot(b.x,b.z)<.15){
        // All eligible balls are evaluated in the same step, not first by array order.
        const lower=this.mouth-.25,upper=this.mouth+.10,dy=b.y-prevY,dx=b.x-prevX,dz=b.z-prevZ;
        let arrival=prevY<lower&&dy>0?(lower-prevY)/dy:prevY>upper&&dy<0?(upper-prevY)/dy:0;
        const a=dx*dx+dz*dz,bb=2*(prevX*dx+prevZ*dz),cc=prevX*prevX+prevZ*prevZ-.15*.15;
        if(cc>0&&a>1e-12){const disc=bb*bb-4*a*cc;if(disc>=0)arrival=Math.max(arrival,(-bb-Math.sqrt(disc))/(2*a))}
        entrants.push({ball:b,arrival:clamp(arrival,0,1),tie:this.rnd()});continue
      }
      if(feat.deflectors)this.deflect(b,this.bumpers);this.bounds(b);const spin=power*noise*2;b.wx=(b.wx+spin*Math.sin(t+b.phase)*h)*Math.exp(-h*.6);b.wy=(b.wy+spin*Math.cos(t+b.phase)*h)*Math.exp(-h*.6);b.wz=(b.wz+spin*Math.sin(t*2+b.phase)*h)*Math.exp(-h*.6);if(!this.motor&&this.air<.03&&b.y<this.floor+this.r+.04){b.vx*=Math.exp(-h*2.5);b.vz*=Math.exp(-h*2.5);b.wx*=Math.exp(-h*3);b.wy*=Math.exp(-h*3);b.wz*=Math.exp(-h*3);if(Math.abs(b.vy)<.12)b.vy=0}this.rotate(b,h)
    }
    if(entrants.length){entrants.sort((a,b)=>a.arrival-b.arrival||a.tie-b.tie);const b=entrants[0].ball;
      if(this.continuous){this.closeTestPulse();this.captureTime=0;this.purgeCount=0;this.inFlight.push(b);b.state='transport';this.events.push({type:'testCapture',number:b.n})}else{this.open=false;this.pending=b;b.state='transport';this.status='transport';this.events.push({type:'capture',number:b.n})}
      for(const e of entrants.slice(1)){this.bounds(e.ball);this.rotate(e.ball,h)}
    }
    this.motion=live.length?speedSum/live.length:0;
    const remaining=live.filter(b=>b.state==="globe");for(let k=0;k<2;k++){for(let i=0;i<remaining.length;i++)for(let j=i+1;j<remaining.length;j++)this.pair(remaining[i],remaining[j]);for(const b of remaining){if(feat.deflectors)this.deflect(b,this.bumpers);this.bounds(b)}}
  }
}



