// Mechanical ribs slide on the spherical cage guides. All dimensions are
// shared with the collision solver; changes are independent of ball labels.
export const finCount=8,finPitch=Math.PI/4,finHalfArc=1.12;
export const finThickness=.025,finDepth=.36;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const finArcs=i=>i===0?[[-finHalfArc,-.22],[.22,finHalfArc]]:[[-finHalfArc,finHalfArc]];
export function newRotaryFins(){return Array.from({length:finCount},(_,i)=>({angle:i*finPitch,offset:0,depth:finDepth,omega:0,depthSpeed:0,from:0,to:0,fromDepth:finDepth,toDepth:finDepth,elapsed:0,duration:0}))}
// Smooth independent strokes, including anticlockwise strokes relative to cage.
// Stop local drives when a ball is held, and freeze them with the motor off.
export function stepRotaryFins(fins,h,moving,rnd){
 for(const f of fins){
  const old=f.offset,depth=f.depth;
  if(moving){
   if(f.elapsed>=f.duration){
    f.from=old;f.fromDepth=depth;f.to=(rnd()*2-1)*.18;f.toDepth=.26+rnd()*.21;f.elapsed=0;f.duration=1.1+rnd()*1.9;
   }
   f.elapsed=Math.min(f.duration,f.elapsed+h);
   const t=f.elapsed/f.duration,k=t*t*(3-2*t);
   f.offset=f.from+(f.to-f.from)*k;f.depth=f.fromDepth+(f.toDepth-f.fromDepth)*k;
  }
  f.omega=(f.offset-old)/h;f.depthSpeed=(f.depth-depth)/h;
 }
}
// Sphere versus finite annular-sector plate, including edges and relative
// surface velocity. The front and back of the acrylic can both be struck.
export function collideRotaryFin(g,b,f,index){
 const r=g.r,R=g.R,theta=g.rotor+f.angle+f.offset,cs=Math.cos(theta),sn=Math.sin(theta);
 const y=b.y-g.cy,rad=b.x*cs+y*sn,side=y*cs-b.x*sn;
 const reach=r+finThickness*.5;
 if(rad<0||Math.abs(side)>=reach)return;
 const rr=Math.hypot(rad,b.z);if(rr<R-f.depth-reach||rr>R+reach)return;
 const a=Math.atan2(b.z,rad);let best=null;
 for(const [lo,hi] of finArcs(index)){
  const aa=clamp(a,lo,hi),radius=clamp(rr*Math.cos(a-aa),R-f.depth,R);
  const dr=rad-radius*Math.cos(aa),dz=b.z-radius*Math.sin(aa),d=Math.hypot(dr,side,dz);
  if(!best||d<best.d)best={dr,dz,d,radius,aa};
 }
 if(best.d>=reach)return;
 const {dr,dz,d,radius,aa}=best;
 // At zero signed distance use relative travel to pick the contact face.
 const angular=g.omega+f.omega,tangentSpeed=radius*Math.cos(aa)*angular;
 const relative=(-b.vx*sn+b.vy*cs)-tangentSpeed;
 const nxr=d>1e-7?dr/d:0,nxt=d>1e-7?side/d:(relative>0?-1:1),nz=d>1e-7?dz/d:0;
 const nx=nxr*cs-nxt*sn,ny=nxr*sn+nxt*cs;
 const correction=reach-d;b.x+=nx*correction;b.y+=ny*correction;b.z+=nz*correction;
 const inner=radius<=R-f.depth+1e-6,radialSpeed=inner?-f.depthSpeed*Math.cos(aa):0,axialSpeed=inner?-f.depthSpeed*Math.sin(aa):0;
 const vx=radialSpeed*cs-tangentSpeed*sn,vy=radialSpeed*sn+tangentSpeed*cs;
 const approach=(b.vx-vx)*nx+(b.vy-vy)*ny+(b.vz-axialSpeed)*nz;
 if(approach<0){
  const impulse=-(1+Math.min(.5,g.settings.bounce))*approach;
  b.vx+=nx*impulse;b.vy+=ny*impulse;b.vz+=nz*impulse;
  g.mixTelemetry.collisions++;
 }
}
