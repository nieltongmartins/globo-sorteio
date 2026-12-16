import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {letter} from './physics.js';
export const colors=['#3689ec','#e85e62','#4ac995','#e5b85c','#a78be9'];
const V=(x,y,z)=>new T.Vector3(x,y,z);
const offset=-2.7;
const mat=(color,metalness=.15,roughness=.36)=>new T.MeshStandardMaterial({color,metalness,roughness});
function mesh(geo,material,x=0,y=0,z=0){const m=new T.Mesh(geo,material);m.position.set(x,y,z);return m}
function label(text,w,h,color='#b4e9ec',size=48){const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d');ctx.clearRect(0,0,512,128);ctx.fillStyle=color;ctx.font='700 '+size+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,64);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const m=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));return m}
function ballTexture(n,style){const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d');const color=colors[Math.floor((n-1)/15)];ctx.fillStyle=style==='color'?color:'#f4f5ee';ctx.fillRect(0,0,256,256);ctx.fillStyle='#fffdf6';ctx.beginPath();ctx.arc(128,128,91,0,Math.PI*2);ctx.fill();ctx.strokeStyle=style==='color'?'#e9f3f6':color;ctx.lineWidth=8;ctx.stroke();ctx.fillStyle='#122332';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 55px Arial';ctx.fillText(letter(n),128,83);ctx.font='bold 84px Arial';ctx.fillText(String(n).padStart(2,'0'),128,153);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex}
function ballGeometry(r){const g=new T.BoxGeometry(2*r,2*r,2*r,12,12,12);const p=g.attributes.position,normal=g.attributes.normal;const v=new T.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).normalize();normal.setXYZ(i,v.x,v.y,v.z);p.setXYZ(i,v.x*r,v.y*r,v.z*r)}g.clearGroups();g.computeBoundingSphere();return g}
export class Studio{
 constructor(el,sim){this.el=el;this.sim=sim;this.scene=new T.Scene();this.scene.background=new T.Color('#0e1825');this.scene.fog=new T.Fog('#0e1825',23,42);this.camera=new T.PerspectiveCamera(39,1,.1,80);this.renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75));this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.3;this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=T.PCFSoftShadowMap;el.prepend(this.renderer.domElement);
 const pmrem=new T.PMREMGenerator(this.renderer),room=new RoomEnvironment();this.env=pmrem.fromScene(room,.06);this.scene.environment=this.env.texture;room.dispose();pmrem.dispose();
 this.orbit=new OrbitControls(this.camera,this.renderer.domElement);this.orbit.enableDamping=true;this.orbit.minDistance=4;this.orbit.maxDistance=29;this.orbit.maxPolarAngle=Math.PI*.48;this.orbit.target.set(.4,2.75,0);this.follow=false;this.transport=null;this.style='classic';this.objects=new Map();
 this.light();this.build();this.setCamera('studio');this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(el);this.resize();this.rebuildBalls();
 }
 light(){const scene=this.scene;scene.add(new T.HemisphereLight('#d9f6ff','#303747',2.2));const key=new T.DirectionalLight('#fff0d7',3.1);key.position.set(-4,10,7);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-9;key.shadow.camera.right=9;key.shadow.camera.top=9;key.shadow.camera.bottom=-9;key.shadow.bias=-.0004;scene.add(key);const rim=new T.DirectionalLight('#60c8ff',2.4);rim.position.set(5,6,-5);scene.add(rim);const fill=new T.DirectionalLight('#d7edff',1.2);fill.position.set(6,3,9);scene.add(fill)}
 build(){const s=this.scene,g=this.sim;const dark=mat('#142532',.72,.28),metal=mat('#8195a4',.83,.21),black=mat('#09121c',.5,.33),gold=mat('#c2a46e',.85,.26),led=new T.MeshStandardMaterial({color:'#54d8d1',emissive:'#31c9c4',emissiveIntensity:1.8,roughness:.3});this.led=led;
 const glass=new T.MeshPhysicalMaterial({color:'#c1e7f5',metalness:0,roughness:.08,clearcoat:1,clearcoatRoughness:.07,transparent:true,opacity:.12,depthWrite:false,side:T.FrontSide,envMapIntensity:1.6});const tubeMat=glass.clone();tubeMat.opacity=.24;tubeMat.side=T.DoubleSide;
 const floor=mesh(new T.PlaneGeometry(100,100),mat('#1a2736',.23,.45),0,-.05,0);floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;s.add(floor);
 const platform=mesh(new T.BoxGeometry(11.65,.24,5.4),dark,.25,.12,0);platform.castShadow=true;platform.receiveShadow=true;s.add(platform);
 s.add(mesh(new T.BoxGeometry(11.5,.035,5.25),metal,.25,.25,0));s.add(mesh(new T.BoxGeometry(11.4,.04,.025),led,.25,.17,2.71));
 const base=mesh(new T.CylinderGeometry(1.8,2.03,.67,96),dark,offset,.62,0);base.castShadow=true;s.add(base);s.add(mesh(new T.CylinderGeometry(1.53,1.73,.18,96),metal,offset,1.00,0));s.add(mesh(new T.CylinderGeometry(1.22,1.37,.10,96),black,offset,1.13,0));
 for(const y of [.35,.90,1.09]){const ring=mesh(new T.TorusGeometry(y===1.09?1.35:1.78,.028,12,96),y===.90?led:gold,offset,y,0);ring.rotation.x=Math.PI/2;s.add(ring)}
 const top=mesh(new T.CylinderGeometry(1.20,1.20,.035,64),black,offset,g.floor-.018,0);s.add(top);
 for(let i=0;i<36;i++){const a=i*Math.PI*2/36;const slot=mesh(new T.BoxGeometry(.055,.018,.25),metal,offset+Math.cos(a)*.95,g.floor+.003,Math.sin(a)*.95);slot.rotation.y=-a+Math.PI/2;s.add(slot)}
 const logo=label('SIGNATURE  75',1.85,.32,'#d4b47a',52);logo.position.set(offset,.68,1.9);s.add(logo);
 const shell=mesh(new T.SphereGeometry(g.R,96,64),glass,offset,g.cy,0);shell.renderOrder=6;s.add(shell);
 const back=mesh(new T.SphereGeometry(g.R,64,48),new T.MeshPhysicalMaterial({color:'#71b7da',transparent:true,opacity:.045,side:T.BackSide,depthWrite:false,roughness:.16}),offset,g.cy,0);back.renderOrder=1;s.add(back);
 const equator=mesh(new T.TorusGeometry(g.R,.012,8,128),new T.MeshStandardMaterial({color:'#abc8d9',metalness:.5,roughness:.2,transparent:true,opacity:.48,depthWrite:false}),offset,g.cy,0);equator.rotation.x=Math.PI/2;equator.renderOrder=7;s.add(equator);
 // Thin acrylic seam follows a vertical great circle, not a solid frame.
 const seam=mesh(new T.TorusGeometry(g.R,.009,8,128),new T.MeshBasicMaterial({color:'#c5e7ff',transparent:true,opacity:.32,depthWrite:false}),offset,g.cy,0);seam.rotation.y=.6;seam.renderOrder=7;s.add(seam);
 const mouth=mesh(new T.TorusGeometry(.235,.028,12,48),metal,offset,g.mouth,0);mouth.rotation.x=Math.PI/2;s.add(mouth);
 this.valve=mesh(new T.BoxGeometry(.48,.035,.48),mat('#9db0b7',.8,.24),offset,g.mouth-.015,0);s.add(this.valve);
 const collar=mesh(new T.CylinderGeometry(.34,.34,.12,64),metal,offset,5.25,0);s.add(collar);
 this.lift=new T.CatmullRomCurve3([V(offset,g.mouth,0),V(offset,4.35,0),V(offset,5.18,0),V(offset+.25,5.50,0),V(offset+.65,5.55,0)]);
 this.ramp=new T.CatmullRomCurve3([V(offset+.65,5.55,0),V(.3,5.15,0),V(3.85,4.65,0),V(4.22,4.43,0),V(4.05,4.15,.08),V(1.03,3.65,.15),V(.80,3.43,.25),V(1.15,3.17,.55),V(2.92,2.82,1.22)]);
 const pipe=(curve)=>{const p=mesh(new T.TubeGeometry(curve,100,.237,24,false),tubeMat);p.renderOrder=8;s.add(p);for(let i=0;i<=1;i+=.2){const q=curve.getPointAt(Math.min(i,1)),d=curve.getTangentAt(Math.min(i,1));const r=mesh(new T.TorusGeometry(.242,.017,8,32),metal,q.x,q.y,q.z);r.quaternion.setFromUnitVectors(V(0,0,1),d);s.add(r)}};pipe(this.lift);pipe(this.ramp);
 // Bracket legs behind the tube.
 for(const [x,y,z] of [[4.2,4.45,-.45],[.82,3.6,-.45]]){s.add(mesh(new T.CylinderGeometry(.045,.065,y-.4,16),dark,x,(y+.4)/2,z));s.add(mesh(new T.BoxGeometry(.5,.08,.52),metal,x,.34,z));s.add(mesh(new T.BoxGeometry(.08,.08,.55),metal,x,y,z+.22))}
 const rack=mesh(new T.BoxGeometry(5.66,2.2,.19),dark,2.97,1.48,.54);rack.castShadow=true;s.add(rack);
 const face=mesh(new T.BoxGeometry(5.55,2.1,.04),black,2.97,1.48,.65);s.add(face);
 for(let row=0;row<5;row++){const y=.65+(4-row)*.41;const l=label('BINGO'[row],.3,.31,colors[row],100);l.position.set(.33,y,.69);s.add(l);
 for(let col=0;col<15;col++){const n=row*15+col+1,p=this.slot(n);const slot=mesh(new T.TorusGeometry(.172,.012,8,24),mat(colors[row],.43,.35),p.x,p.y,.73);s.add(slot);const num=label(String(n).padStart(2,'0'),.3,.25,'#7692a6',85);num.position.set(p.x,p.y,.68);s.add(num)}
 const shelf=mesh(new T.BoxGeometry(5.45,.04,.55),metal,2.97,y-.18,.79);s.add(shelf)}
 const title=label('CONFERÊNCIA  /  75 BOLAS',3.5,.27,'#9bcbd6',48);title.position.set(2.97,2.61,.67);s.add(title);
 const rail=mesh(new T.CylinderGeometry(.026,.026,5.3,12),metal,2.98,2.77,1.22);rail.rotation.z=Math.PI/2;s.add(rail);
 this.shuttle=mesh(new T.BoxGeometry(.42,.08,.34),dark,2.92,2.61,1.22);s.add(this.shuttle);
 const glow=new T.PointLight('#43d9e4',4,5,2);glow.position.set(offset,1.32,.1);s.add(glow);this.glow=glow;
 }
 slot(n){const row=Math.floor((n-1)/15),col=(n-1)%15;return V(.68+col*.35,.65+(4-row)*.41,.93)}
 rebuildBalls(){for(const m of this.objects.values()){this.scene.remove(m);m.material.map.dispose();m.material.dispose()}this.objects.clear();this.ballGeo??=ballGeometry(this.sim.r);
 for(const b of this.sim.balls){const m=mesh(this.ballGeo,new T.MeshStandardMaterial({map:ballTexture(b.n,this.style),roughness:.29,metalness:0}));m.castShadow=true;m.receiveShadow=true;this.objects.set(b.n,m);this.scene.add(m)}this.sync()}
 setStyle(style){if(style===this.style)return;this.style=style;this.rebuildBalls()}
 resize(){const w=Math.max(1,this.el.clientWidth),h=Math.max(1,this.el.clientHeight);this.camera.aspect=w/h;this.camera.fov=w/h<1?53:39;this.camera.updateProjectionMatrix();this.renderer.setSize(w,h,false)}
 setCamera(mode){this.follow=false;const views={studio:[7.5,5.9,17.7],front:[.5,4.5,19.5],top:[.4,16,7]};this.camera.position.set(...(views[mode]||views.studio));this.orbit.target.set(.4,2.75,0);this.orbit.update()}
 startTransport(b){const start=V(b.x+offset,b.y,b.z);const entry=this.lift.getPointAt(0);const approach=new T.CatmullRomCurve3([start,start.clone().lerp(entry,.6),entry.clone()]);const slot=this.slot(b.n);const end=this.ramp.getPointAt(1);const delivery=new T.CatmullRomCurve3([end,V(end.x,2.78,1.22),V(slot.x,2.77,1.32),V(slot.x,slot.y+.15,1.43),slot]);this.transport={n:b.n,phases:[approach,this.lift,this.ramp,delivery],phase:0,distance:0,speed:2.7,position:start,rotation:new T.Quaternion(...b.q)}}
 advance(h){const tr=this.transport;if(!tr)return false;const curve=tr.phases[tr.phase],length=curve.getLength();const t=Math.min(1,tr.distance/Math.max(length,.001));const tangent=curve.getTangentAt(t);if(tr.phase===2)tr.speed=Math.max(1.65,Math.min(5.2,tr.speed+(-tangent.y*this.sim.settings.gravity*.48-.35-this.sim.settings.friction)*h));else tr.speed=tr.phase===3?3.3:4.0;tr.distance+=tr.speed*h;const next=curve.getPointAt(Math.min(1,tr.distance/Math.max(length,.001)));const delta=next.clone().sub(tr.position);const axis=V(delta.z,0,-delta.x);if(axis.lengthSq()<1e-9&&Math.abs(delta.y)>1e-9)axis.set(0,0,1);if(axis.lengthSq()>1e-9){axis.normalize();tr.rotation.premultiply(new T.Quaternion().setFromAxisAngle(axis,delta.length()/this.sim.r))}tr.position.copy(next);
 if(tr.phase===3)this.shuttle.position.x=next.x;
 if(tr.distance>=length){tr.phase++;tr.distance=0;if(tr.phase>=tr.phases.length){this.transport=null;this.sim.finish();return true}}return false}
 sync(){for(const b of this.sim.balls){const m=this.objects.get(b.n);if(!m)continue;if(b.state==='globe'){m.position.set(b.x+offset,b.y,b.z);m.quaternion.set(...b.q)}else if(b.state==='stored'){m.position.copy(this.slot(b.n));m.quaternion.identity()}else if(this.transport&&this.transport.n===b.n){m.position.copy(this.transport.position);m.quaternion.copy(this.transport.rotation)}}this.valve.position.x=offset+(this.sim.open ? .57 : 0);this.led.emissiveIntensity=.65+this.sim.air*1.8;this.glow.intensity=1.5+this.sim.air*5}
 render(){this.sync();if(this.follow&&this.transport){const p=this.transport.position;this.orbit.target.lerp(p,.065);const dest=p.clone().add(V(3,2.1,6.3));this.camera.position.lerp(dest,.045)}else if(this.follow){this.orbit.target.lerp(V(.4,2.75,0),.035);this.camera.position.lerp(V(7.5,5.9,17.7),.035)}this.orbit.update();this.renderer.render(this.scene,this.camera)}
}