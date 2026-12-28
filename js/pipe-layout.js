// Analytic, tangent-continuous circular elbows, parameterized by arc length.
// Used by both tube meshes and the ball's animated centerline.
import {outletLayout} from './outlets.js?v=2.1.4';
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),len=a=>Math.hypot(...a),unit=a=>mul(a,1/len(a));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function roundedPipe(points,wanted=.43){
 const segments=[];let cursor=points[0],length=0;
 const push=s=>{if(s.length>1e-8){s.start=length;length+=s.length;segments.push(s)}};
 const line=end=>{const d=sub(end,cursor),l=len(d);if(l>1e-8)push({type:'line',a:cursor,d:unit(d),length:l});cursor=end};
 for(let i=1;i<points.length-1;i++){
  const p=points[i],incoming=sub(p,points[i-1]),outgoing=sub(points[i+1],p),u=unit(incoming),v=unit(outgoing);
  const theta=Math.acos(clamp(dot(u,v),-1,1));
  if(theta<1e-6)continue;
  if(theta>Math.PI-1e-5)throw Error('180-degree pipe reversal');
  const t=Math.tan(theta/2),cut=Math.min(wanted*t,len(incoming)*.49,len(outgoing)*.49);
  const radius=cut/t,a=sub(p,mul(u,cut)),b=add(p,mul(v,cut)),normal=unit(sub(v,mul(u,dot(u,v))));
  line(a);push({type:'elbow',a,u,normal,radius,theta,length:radius*theta});cursor=b;
 }
 line(points.at(-1));
 const sample=d=>{
  d=clamp(d,0,length);const s=segments.find(s=>d<=s.start+s.length+1e-10)||segments.at(-1),travel=clamp(d-s.start,0,s.length);
  if(s.type==='line')return {point:add(s.a,mul(s.d,travel)),tangent:s.d};
  const angle=travel/s.radius;
  return {point:add(s.a,add(mul(s.u,s.radius*Math.sin(angle)),mul(s.normal,s.radius*(1-Math.cos(angle))))),tangent:add(mul(s.u,Math.cos(angle)),mul(s.normal,Math.sin(angle)))};
 };
 return {segments,length,sample};
}
export function portPipe(g,offset=-2.7){
 const l=outletLayout(g),world=p=>add(p,[offset,0,0]),start=world(l.capture),mouth=world(l.mouth);
 const end=[2.92,2.82,1.22],top=3.90;
 let points;
 if(l.lower){
  const y=.64,z=g.setId===3?2.03:2.17,x=g.setId===3?-.55:-.40;
  points=[start,[mouth[0],y,mouth[2]],[mouth[0],y,z],[x,y,z],[x,top,z],[2.92,top,1.22],end];
 }else{
  const throat=add(mouth,mul(l.normal,g.setId===4?.85:.78));
  const rise=g.setId===6?[-.48,top,2.03]:g.setId===2?[throat[0],top,1.23]:[.95,4.42,1.04];
  points=[start,throat,rise,[2.92,g.setId===4?4.04:top,1.22],end];
 }
 const pipe=roundedPipe(points,.44);
 // Split only the animation phases; the rendered tube is a single uninterrupted mesh.
 const split=pipe.length-Math.min(2.1,pipe.length*.27);
 return {...pipe,split,end};
}
// Support feet are behind the rack and their arms remain above its top beam.
// Lower elbow supports are outside the numbered opening on the left.
export const rackBackZ=-1.62;
