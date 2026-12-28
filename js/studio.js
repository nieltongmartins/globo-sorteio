import {finArcs,finPitch,finDepth} from './rotary-fins.js?v=2.1.4';
import {portPipe,rackBackZ} from './pipe-layout.js?v=2.1.4';
import {outletLayout,outletRadius,lowerOutlet,transportGateOpening} from './outlets.js?v=2.1.4';
import sets from './sets.js';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {letter,airFeatures,jetLayout,deflectorLayout,normalizeHardware} from './physics.js?v=2.1.4';
import {rackIndex} from './transport.js?v=1.9.0';
import {Presentation,normalizeCinema,rackDistance} from './cinema.js?v=1.12.0';
import {paintBallFace,pigmentShader,textureSize,renderScale,exhibitDistance,studioFov,cameraFov} from './visual.js?v=2.1.4';
import {rack,rackSlot,cleanRackView,themes,normalizeTheme,smoothStep,rackCamera} from './premium.js?v=1.9.0';
import {exitPoints,exhibitCenter,normalizeEquipment,rearRail,rackModeName,roundedExitSegments,serpentineOutletGap,serpentineReceiver,rackTitleLayout} from './equipment.js?v=1.9.2';
import {normalizeDimensions,floorRadius,sizeRatio} from './dimensions.js?v=1.9.0';
import {normalizePalette,normalizeCamera,groupIndex} from './operation.js?v=1.9.0';
import {canFeed,canAdvance,frontStages} from './diagnostics.js?v=1.9.0';
export const colors=['#3689ec','#e85e62','#4ac995','#e5b85c','#a78be9'];
const V=(x,y,z)=>new T.Vector3(x,y,z);
const offset=-2.7;
const mat=(color,metalness=.15,roughness=.36)=>new T.MeshStandardMaterial({color,metalness,roughness});
function mesh(geo,material,x=0,y=0,z=0){const m=new T.Mesh(geo,material);m.position.set(x,y,z);return m}
function label(text,w,h,color='#b4e9ec',size=48){const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d');ctx.clearRect(0,0,512,128);ctx.fillStyle=color;ctx.font='700 '+size+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,64,480);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const m=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));return m}
function rackLabel(text,color='#a6b7c6',width=.30,height=.27){const c=document.createElement('canvas');c.width=c.height=192;const ctx=c.getContext('2d');ctx.font='700 112px Arial';ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,96,96,168);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false}))}
function ballTexture(n,style,size=512,anisotropy=4,total=75,palette=[]){
 const c=document.createElement('canvas');c.width=c.height=size;const ctx=c.getContext('2d');
 paintBallFace(ctx,n,style,size,total,palette);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=anisotropy;return tex
}
function ballMaterial(map){
 const material=new T.MeshPhysicalMaterial({map,color:'#ffffff',roughness:.65,metalness:0,clearcoat:0,specularIntensity:.12,envMapIntensity:.35,toneMapped:false});
 material.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',pigmentShader)};
 material.customProgramCacheKey=()=> 'signature-pigment-1.9.0';
 return material;
}
function ballGeometry(r){const g=new T.BoxGeometry(2*r,2*r,2*r,12,12,12);const p=g.attributes.position,normal=g.attributes.normal;const v=new T.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).normalize();normal.setXYZ(i,v.x,v.y,v.z);p.setXYZ(i,v.x*r,v.y*r,v.z*r)}g.clearGroups();g.computeBoundingSphere();return g}
export class Studio{
 constructor(el,sim){this.el=el;this.sim=sim;this.scene=new T.Scene();this.scene.background=new T.Color('#0e1825');this.scene.fog=new T.Fog('#0e1825',23,42);this.camera=new T.PerspectiveCamera(39,1,.1,120);this.renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});this.renderer.setPixelRatio(1);this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.12;this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=T.PCFSoftShadowMap;el.prepend(this.renderer.domElement);
 const pmrem=new T.PMREMGenerator(this.renderer),room=new RoomEnvironment();this.env=pmrem.fromScene(room,.06);this.scene.environment=this.env.texture;room.dispose();pmrem.dispose();
 this.orbit=new OrbitControls(this.camera,this.renderer.domElement);this.orbit.enableDamping=true;this.orbit.minDistance=1.2;this.orbit.maxDistance=29;this.orbit.maxPolarAngle=Math.PI*.48;this.orbit.target.set(.4,2.75,0);this.follow=false;this.transport=null;this.testTracks=[];this.style='color';this.objects=new Map();
 this.palette=normalizePalette();this.cameraSettings=normalizeCamera();this.rackMode='number';this.cinema=normalizeCinema();this.hold=5;this.returning=null;this.quality='premium';this.showFlow=false;this.theme='classic';this.equipment=normalizeEquipment();this.dimensions=normalizeDimensions({ballRadius:sim.r,globeRadius:sim.R},sim.total);this.light();this.build();this.mountSet();this.setTheme('classic');this.setCamera('studio');this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(el);this.resize();this.rebuildBalls();
 }
 pipeSection(pipe,from,to){
  const curve=new T.Curve(),distance=t=>from+(to-from)*t;
  curve.getPoint=(t,target)=>{const p=V(...pipe.sample(distance(t)).point);return target?target.copy(p):p};
  curve.getPointAt=curve.getPoint;
  curve.getTangent=(t,target)=>{const v=V(...pipe.sample(distance(t)).tangent);return target?target.copy(v):v};
  curve.getTangentAt=curve.getTangent;
  curve.getLength=()=>to-from;
  return curve;
 }
 rearPipeSupport(p,group){
  const m=this.finishMaterials,y=p.y-this.dimensions.tubeRadius-.055,h=y-.268;
  if(h<=0||y<2.68)return;
  // Floor-mounted upright behind every socket and above-rack cantilever.
  group.add(mesh(new T.BoxGeometry(.12,h,.13),m.dark,p.x,.268+h/2,rackBackZ));
  group.add(mesh(new T.BoxGeometry(.28,.035,.29),m.metal,p.x,.285,rackBackZ));
  group.add(mesh(new T.BoxGeometry(.12,.09,p.z-rackBackZ),m.metal,p.x,y,(p.z+rackBackZ)/2));
  group.add(mesh(new T.BoxGeometry(.18,.055,.23),m.metal,p.x,y+.05,p.z));
 }
 buildCapture(){
  const g=this.sim,m=this.finishMaterials,l=outletLayout(g), group=this.captureGroup;
  this.clearEquipmentGroup(group);
  this.portGate=null;this.gateAxis=null;this.portSensor=null;
  this.portPipe=l?portPipe(g,offset):null;
  this.lift=l?this.pipeSection(this.portPipe,0,this.portPipe.split):g.rotary?new T.CatmullRomCurve3([V(offset,g.cy+g.R-g.r,0),V(offset,g.cy+g.R+.05,0),V(offset,Math.max(5.44,g.cy+g.R+.1),0),V(offset+.25,5.50,0),V(offset+.65,5.55,0)]):new T.CatmullRomCurve3([V(offset,g.mouth,0),V(offset,4.35,0),V(offset,5.18,0),V(offset+.25,5.50,0),V(offset+.65,5.55,0)]);
  const radius=this.dimensions.tubeRadius;
  // New outlets are rendered once in buildExit, across the phase boundary.
  if(!l){
   const pipe=mesh(new T.TubeGeometry(this.lift,Math.max(96,Math.ceil(this.lift.getLength()*24)),radius,24,false),this.tubeMat);
   pipe.renderOrder=8;group.add(pipe);
   const length=this.lift.getLength(),rings=Math.max(3,Math.ceil(length/.75));
   for(let i=0;i<=rings;i++){
    const u=i/rings,q=this.lift.getPointAt(u),d=this.lift.getTangentAt(u);
    const ring=mesh(new T.TorusGeometry(radius+.009,.014,8,40),m.metal,q.x,q.y,q.z);
    ring.quaternion.setFromUnitVectors(V(0,0,1),d);group.add(ring);
   }
  }
  if(!l&&!g.rotary)return;
  const mouth=l?V(offset+l.mouth[0],l.mouth[1],l.mouth[2]):V(offset,g.cy+g.R,0);
  const normal=l?V(...l.normal):V(0,1,0);
  const q=new T.Quaternion().setFromUnitVectors(V(0,1,0),normal);
  const add=(geo,material,p)=>{const o=mesh(geo,material,p.x,p.y,p.z);o.quaternion.copy(q);group.add(o);return o};
  // An actual hollow flange, with a dark inner bore and a sliding shutter.
  const bore=outletRadius;
  add(new T.CylinderGeometry(bore+.035,bore+.035,.19,48,1,true),m.metal,mouth.clone().addScaledVector(normal,.075));
  const ring=add(new T.TorusGeometry(bore+.02,.024,10,48).rotateX(Math.PI/2),m.gold,mouth);
  ring.castShadow=true;
  // A flared inlet bridges the aperture to the pipe without filling its bore.
  add(new T.CylinderGeometry(radius,bore,.18,48,1,true),this.tubeMat,mouth.clone().addScaledVector(normal,.09));
  if(g.rotary)return;
  this.gateOrigin=mouth.clone().addScaledVector(normal,-.035);
  this.gateAxis=V(1,0,0).applyQuaternion(q);
  // Both ends of the slider remain connected to a flange-mounted rail frame.
  const railMaterial=m.metal;
  for(const z of [-.29,.29]){
   const p=this.gateOrigin.clone().add(V(.28,0,z).applyQuaternion(q));
   add(new T.BoxGeometry(1.13,.05,.042),railMaterial,p);
  }
  const cover=this.gateOrigin.clone().addScaledVector(this.gateAxis,.69);
  add(new T.BoxGeometry(.29,.12,.63),m.dark,cover);
  this.portGate=add(new T.CylinderGeometry(bore+.012,bore+.012,.052,48),m.metal,this.gateOrigin.clone());
  this.portSensor=add(new T.TorusGeometry(bore+.063,.013,8,48).rotateX(Math.PI/2),m.led,mouth.clone().addScaledVector(normal,.12));
  // A bracket supports the low elbow on the base of the machine.
  if(l?.lower){
   for(const u of [.20,.38]){
    const p=this.lift.getPointAt(u),h=p.y-radius-.268;
    if(h>.035)group.add(mesh(new T.BoxGeometry(.11,h,.11),m.dark,p.x,.268+h/2,p.z));
   }
  }
 }
 syncCaptureGate(){
  const g=this.sim,tracks=[this.transport,...this.testTracks],clearance=g.r*2+.36;
  const opening=Math.max(0,...tracks.map(tr=>transportGateOpening(tr,clearance)));
  if(this.portGate){
   const open=Math.max(g.valve,opening);
   this.portGate.position.copy(this.gateOrigin).addScaledVector(this.gateAxis,.61*open);
  }
  if(this.cageHatch){
   const tr=this.transport,c=tr?.controller;
   const open=c?.name==='entry'?Math.min(1,(tr.gateWait||0)/.18):opening;
   this.cageHatch.position.z=.62*open;
  }
  this.valve.position.x=offset+.57*Math.max(g.valve,opening);
 }
 updateCaptureShell(){
  const g=this.sim,l=outletLayout(g);
  if(!l)return;
  const angle=Math.asin(outletRadius/g.R);
  const maxTheta=Math.acos((g.floor-g.cy)/g.R);
  // Every acrylic layer has the same through-hole. The lower models
  // terminate at the perforated floor instead of continuing into the base.
  for(const m of this.globeShells.slice(0,3)){
   const radius=2.25;
   m.geometry.dispose();
   m.geometry=l.lower?new T.SphereGeometry(radius,96,48,0,Math.PI*2,0,maxTheta):new T.SphereGeometry(radius,96,48,0,Math.PI*2,angle,Math.PI-angle);
   if(!l.lower)m.quaternion.setFromUnitVectors(V(0,1,0),V(...l.normal));
  }
  if(l.lower){
   this.globeShells[4].visible=false;
   const floorR=floorRadius(g.R);
   const shape=new T.Shape();shape.absarc(0,0,floorR,0,Math.PI*2,false);
   const hole=new T.Path();hole.absarc(l.mouth[0],-l.mouth[2],outletRadius,0,Math.PI*2,true);shape.holes.push(hole);
   const geo=new T.ExtrudeGeometry(shape,{depth:.04,bevelEnabled:false,curveSegments:48});geo.rotateX(-Math.PI/2);
   this.globeFloor.geometry.dispose();this.globeFloor.geometry=geo;this.globeFloor.position.set(offset,g.floor-.04,0);this.globeFloor.scale.setScalar(1);
  }
 }
 mountSet(){
  const g=this.sim,id=g.setId;
  if(!id)return;
  const [wall,panel,light,trim]=[
   [0x050919,0x103e96,0xffbd53,0xeaba61],[0x070c24,0x162447,0x38bcff,0xf2b947],
   [0x26130b,0x9a5025,0xffb65b,0xd4dae6],[0x160f0a,0x38211a,0xffc458,0xffb731],
   [0x594338,0xc2a991,0xffdfae,0xdcb275],[0x180e08,0x704328,0x20ff91,0xe9edff],
   [0x071025,0x183782,0x478bff,0xffba44]][id-1];
  const finishes=[mat(wall,.2,.55),mat(panel,.18,.39),new T.MeshStandardMaterial({color:light,emissive:light,emissiveIntensity:3}),mat(trim,.82,.19)];
  this.setColors={trim,light,panel};
  for(const [k,x,y,z,w,h,d,angle] of sets[id-1]){
   if(z<-5&&d===undefined)continue;
   if(k===3&&angle)continue;
   if(g.rotary&&z>-.5)continue;
   const geo=d===undefined?new T.TorusGeometry(w,h,10,128):new T.BoxGeometry(w,h,d);
   // Rear tracking reaches z ≈ -6.2. Move the full backdrop together, keeping machine supports fixed.
   const obj=mesh(geo,finishes[k],x,y,z < -5 ? z-6 : z);obj.rotation.z=angle||0;obj.receiveShadow=true;this.scene.add(obj);
  }
  for(const side of [-1,1]){
   const lamp=new T.PointLight(side<0?light:0xffead4,32,13,2);
   lamp.position.set(side*5,6,2);this.scene.add(lamp);
  }
  this.floorMaterial.roughness=.16;
  this.floorMaterial.metalness=.48;
  const frame=new T.Group();frame.position.set(offset,g.cy,0);this.scene.add(frame);
  this.frame=frame;
  const band=(r,t,material,x,y,z,rx,ry,rz)=>{
    const o=mesh(new T.TorusGeometry(r,t,8,96),material,x,y,z);
    o.rotation.set(rx,ry,rz);frame.add(o);return o;
  };
  if(!g.rotary){
    const gold=finishes[3],led=finishes[2];
    const arc=(tilt,width,material)=>band(2.28,width,material,0,0,0,0,tilt,0);
    const belt=(y,width,m)=>band(Math.sqrt(2.26**2-y*y),width,m,0,y,0,Math.PI/2,0,0);
    // Outer housings surround the common spherical pressure chamber.
    if(id===3){
      const housing=glassFinish(this.glass);
      function glassFinish(source){
        const m=source.clone();m.opacity=.064;m.flatShading=true;return m;
      }
      const geo=id===5?new T.IcosahedronGeometry(2.37,2):new T.CylinderGeometry(2.31,2.31,1.32,32,1,true);
      frame.add(mesh(geo,housing));
      if(id===3)for(const h of [-.66,.66])band(2.31,.054,gold,0,h,0,Math.PI/2,0,0);
    }
    if(id===4){
      for(const side of [-1,1]){
        const support=new T.CatmullRomCurve3([V(.36*side,-2.44,0),V(1.62*side,-1.71,0),V(2.29*side,-.62,0),V(2.23*side,.28,0)]);
        frame.add(mesh(new T.TubeGeometry(support,48,.115,12,false),gold));
      }
    }
    switch(id){
      case 1:arc(0,.066,gold);arc(.13,.014,led);belt(1.98,.065,gold);break;
      case 2:for(const t of [-.52,.52])arc(t,.035,gold);belt(-1.72,.054,led);break;
      case 3:for(const y of [-1.74,0,1.74])belt(y,.043,gold);belt(-1.82,.022,led);break;
      case 4:for(const t of [-.86,.86])arc(t,.084,gold);belt(-1.55,.09,gold);break;
      case 5:for(let i=0;i<8;i++)arc(i*Math.PI/8,.012,gold);belt(0,.027,gold);break;
      case 6:for(const y of [-1.74,-1.61,1.61,1.74])belt(y,.025,led);arc(0,.038,gold);break;
    }
    return;
  }
  this.globeShells.forEach(o=>o.visible=false);
  const rotor=this.rotating=frame;
  // Cut a real circular opening around the local +X axis in the wire cage.
  const wire=mat(0x9daabe,.78,.27);
  const cageWire=(radius,thickness,material,z,rx,rz)=>{
   const rot=new T.Quaternion().setFromEuler(new T.Euler(rx,0,rz,'ZXY'));
   const steps=192,delta=Math.PI*2/steps;
   const hole=t=>{
    const p=V(radius*Math.cos(t),radius*Math.sin(t),0).applyQuaternion(rot);p.z+=z;
    return p.x>2.0&&Math.hypot(p.y,p.z)<.34;
   };
   let start=-1;
   const segment=(a,b)=>{
    if(b-a<1)return;
    const geo=new T.TorusGeometry(radius,thickness,8,Math.max(8,Math.ceil((b-a)/2)),(b-a)*delta);
    geo.rotateZ(a*delta);
    const o=mesh(geo,material,0,0,z);o.quaternion.copy(rot);rotor.add(o);
   };
   for(let n=0;n<=steps;n++){
    if(n<steps&&!hole((n+.5)*delta)){if(start<0)start=n}
    else if(start>=0){segment(start,n);start=-1}
   }
  };
  for(let i=0;i<28;i++)cageWire(2.25,.009,wire,0,Math.PI/2,i*Math.PI/28);
  for(let i=-8;i<=8;i++){const z=i*.25;cageWire(Math.sqrt(2.25**2-z*z),.009,wire,z,0,0)}
  // Thin clear acrylic blades, with a narrow edge profile; outer edge
  // stays attached to the cage as the inner edge extends or retracts.
  const acrylic=new T.MeshPhysicalMaterial({color:'#c6e8f3',metalness:0,roughness:.22,clearcoat:.6,transparent:true,opacity:.17,depthWrite:false,side:T.DoubleSide,envMapIntensity:.6});
  const edgeMat=new T.LineBasicMaterial({color:'#bfdfef',transparent:true,opacity:.56,depthWrite:false});
  this.rotaryBlades=[];
  for(let i=0;i<8;i++){
   const group=new T.Group();group.rotation.z=i*finPitch;rotor.add(group);
   const panels=[];
   for(const [lo,hi] of finArcs(i)){
    const geo=new T.RingGeometry(2.25-finDepth,2.25,40,1,lo,hi-lo);
    geo.rotateX(Math.PI/2);
    const rib=mesh(geo,acrylic);rib.renderOrder=3;group.add(rib);
    const positions=geo.attributes.position;
    const original=Array.from({length:positions.count},(_,j)=>[positions.getX(j),positions.getY(j),positions.getZ(j)]);
    const borderGeo=new T.BufferGeometry();borderGeo.setAttribute('position',new T.BufferAttribute(new Float32Array(43*3),3));
    const border=new T.Line(borderGeo,edgeMat);border.frustumCulled=false;group.add(border);
    // Outer edge guide follows the curved wire shell.
    const rail=mesh(new T.TorusGeometry(2.25,.011,6,40,hi-lo).rotateZ(lo).rotateX(Math.PI/2),wire);group.add(rail);
    panels.push({geo,original,borderGeo,lo,hi});
   }
   this.rotaryBlades.push({group,panels,lastDepth:-1});
  }
  cageWire(2.25,.022,finishes[3],0,0,0);
  const hatchFrame=mesh(new T.TorusGeometry(.34,.033,10,48),finishes[3],2.225,0,0);
  hatchFrame.rotation.y=Math.PI/2;rotor.add(hatchFrame);
  for(const y of [-.35,.35])rotor.add(mesh(new T.BoxGeometry(.045,.045,1.26),finishes[3],2.225,y,.29));
  this.cageHatch=mesh(new T.CylinderGeometry(.327,.327,.043,48),finishes[3],2.205,0,0);
  this.cageHatch.rotation.z=Math.PI/2;rotor.add(this.cageHatch);
  this.scoop=new T.Group();rotor.add(this.scoop);
  for(const z of [-.11,.11]){
   const band=mesh(new T.TorusGeometry(.195,.018,8,36,Math.PI),finishes[3],0,0,z);band.rotation.z=Math.PI;this.scoop.add(band);
  }
  this.scoop.add(mesh(new T.BoxGeometry(.24,.045,.22),finishes[3],.08,-.19,0));
  this.gate=mesh(new T.BoxGeometry(.38,.035,.26),finishes[2],0,.17,0);this.scoop.add(this.gate);
 }
 light(){const scene=this.scene;scene.add(new T.HemisphereLight('#d9f6ff','#303747',2.2));const key=new T.DirectionalLight('#fff0d7',3.1);key.position.set(-4,10,7);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-9;key.shadow.camera.right=9;key.shadow.camera.top=9;key.shadow.camera.bottom=-9;key.shadow.bias=-.0004;scene.add(key);const rim=new T.DirectionalLight('#60c8ff',2.4);rim.position.set(5,6,-5);scene.add(rim);const fill=new T.DirectionalLight('#d7edff',1.2);fill.position.set(6,3,9);scene.add(fill);const edge=new T.DirectionalLight('#fce4bc',1.8);edge.position.set(-7,5,-3);scene.add(edge)}
 build(){const s=this.scene,g=this.sim;const dark=mat('#142532',.72,.28),metal=mat('#8195a4',.83,.21),black=mat('#09121c',.5,.33),gold=mat('#c2a46e',.85,.26),led=new T.MeshStandardMaterial({color:'#54d8d1',emissive:'#31c9c4',emissiveIntensity:1.8,roughness:.3});this.led=led;this.finishMaterials={dark,metal,black,gold,led};
 const glass=new T.MeshPhysicalMaterial({color:'#d5e8ef',metalness:0,roughness:.15,clearcoat:.3,clearcoatRoughness:.18,transmission:0,thickness:.055,ior:1.49,transparent:true,opacity:.065,depthWrite:false,side:T.FrontSide,envMapIntensity:.4});this.glass=glass;const tubeMat=glass.clone();tubeMat.transmission=0;tubeMat.transparent=true;tubeMat.opacity=.20;tubeMat.roughness=.10;tubeMat.clearcoat=1;tubeMat.clearcoatRoughness=.12;tubeMat.side=T.DoubleSide;this.tubeMat=tubeMat;
 const floor=mesh(new T.PlaneGeometry(100,100),mat('#1a2736',.23,.45),0,-.05,0);floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;this.floorMaterial=floor.material;s.add(floor);
 const platform=mesh(new T.BoxGeometry(11.65,.24,5.4),dark,.25,.12,0);platform.castShadow=true;platform.receiveShadow=true;s.add(platform);
 s.add(mesh(new T.BoxGeometry(11.5,.035,5.25),metal,.25,.25,0));s.add(mesh(new T.BoxGeometry(11.4,.04,.025),led,.25,.17,2.71));
 const baseStart=s.children.length;
 const sides=[96,6,96,48,12,96,8,96][g.setId]||96;
 const base=mesh(new T.CylinderGeometry(1.8,2.03,.67,sides),dark,offset,.62,0);base.castShadow=true;s.add(base);s.add(mesh(new T.CylinderGeometry(1.53,1.73,.18,96),metal,offset,1.00,0));s.add(mesh(new T.CylinderGeometry(1.22,1.37,.10,96),black,offset,1.13,0));
 for(const y of [.35,.90,1.09]){const ring=mesh(new T.TorusGeometry(y===1.09?1.35:1.78,.028,12,96),y===.90?led:gold,offset,y,0);ring.rotation.x=Math.PI/2;s.add(ring)}
 const top=mesh(new T.CylinderGeometry(1.20,1.20,.035,64),black,offset,g.floor-.018,0);this.globeFloor=top;s.add(top);this.airHardware=new T.Group();s.add(this.airHardware);this.hardwareKey='';this.airNozzles=new T.Group();s.add(this.airNozzles);
 for(let i=0;i<36;i++){const a=i*Math.PI*2/36;const slot=mesh(new T.BoxGeometry(.055,.018,.25),metal,offset+Math.cos(a)*.95,g.floor+.003,Math.sin(a)*.95);slot.rotation.y=-a+Math.PI/2;s.add(slot)}
 if(!g.setId)for(let i=0;i<48;i++){const a=i*Math.PI*2/48;const vent=mesh(new T.BoxGeometry(.05,.21,.026),black,offset+1.82*Math.cos(a),.61,1.82*Math.sin(a));vent.rotation.y=-a+Math.PI/2;s.add(vent)}
 const logo=label((['SIGNATURE','SAFIRA','ÓRBITA','MADEIRA','TROFÉU','ATLAS','TREVO','GAIOLA'][g.setId]||'SIGNATURE')+'  '+g.total,1.85,.32,'#d4b47a',52);logo.position.set(offset,.68,1.9);s.add(logo);
 if(lowerOutlet(g.setId)){
  for(const obj of s.children.slice(baseStart))if(obj!==this.globeFloor&&obj!==logo&&obj!==this.airNozzles&&obj!==this.airHardware)obj.visible=false;
  logo.visible=false;
  for(const x of [-.78,.78])for(const z of [-.57,.06]){
   s.add(mesh(new T.CylinderGeometry(.085,.12,.86,24),metal,offset+x,.70,z));
   s.add(mesh(new T.CylinderGeometry(.18,.18,.045,28),gold,offset+x,.29,z));
  }
  const edge=mesh(new T.TorusGeometry(floorRadius(2.25),.045,12,64),gold,offset,g.floor-.035,0);edge.rotation.x=Math.PI/2;s.add(edge);this.lowerEdge=edge;
 }
 if(g.rotary){
  for(const obj of s.children.slice(baseStart))obj.visible=false;
  s.add(mesh(new T.CylinderGeometry(1.95,2.1,.24,64),dark,offset,.39,0));
  for(const z of [-2.47,2.47]){
   s.add(mesh(new T.BoxGeometry(.135,2.78,.15),metal,offset,1.66,z));
   const axle=mesh(new T.CylinderGeometry(.14,.14,.47,32),gold,offset,g.cy,Math.sign(z)*2.35);
   axle.rotation.x=Math.PI/2;s.add(axle);
  }
 }
 const shell=mesh(new T.SphereGeometry(2.25,96,64),glass,offset,g.cy,0);shell.renderOrder=6;s.add(shell);
 const back=mesh(new T.SphereGeometry(2.25,64,48),new T.MeshPhysicalMaterial({color:'#71b7da',transparent:true,opacity:.035,side:T.BackSide,depthWrite:false,roughness:.16}),offset,g.cy,0);back.renderOrder=1;s.add(back);this.back=back;
 // Fresnel rim highlights remain visible even in the lightweight rendering mode.
 const rimMat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{},vertexShader:'varying vec3 n; varying vec3 v; void main(){vec4 p=modelViewMatrix*vec4(position,1.0); n=normalize(normalMatrix*normal); v=normalize(-p.xyz); gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec3 n; varying vec3 v; void main(){float f=pow(1.0-max(0.0,dot(normalize(n),normalize(v))),3.2); gl_FragColor=vec4(0.66,0.86,0.96,f*0.38);}' });const rimShell=mesh(new T.SphereGeometry(2.254,72,48),rimMat,offset,g.cy,0);rimShell.renderOrder=9;s.add(rimShell);
 this.flowGroup=new T.Group();this.flowGroup.visible=false;this.flowDots=[];const dotGeo=new T.SphereGeometry(.022,8,6),dotMat=new T.MeshBasicMaterial({color:'#67e9ff',transparent:true,opacity:.55,depthWrite:false});for(let i=0;i<80;i++){const dot=mesh(dotGeo,dotMat);this.flowGroup.add(dot);this.flowDots.push(dot)}s.add(this.flowGroup);
 const equator=mesh(new T.TorusGeometry(2.25,.012,8,128),new T.MeshStandardMaterial({color:'#abc8d9',metalness:.5,roughness:.2,transparent:true,opacity:.48,depthWrite:false}),offset,g.cy,0);equator.rotation.x=Math.PI/2;equator.renderOrder=7;s.add(equator);
 // Thin acrylic seam follows a vertical great circle, not a solid frame.
 const seam=mesh(new T.TorusGeometry(2.25,.009,8,128),new T.MeshBasicMaterial({color:'#c5e7ff',transparent:true,opacity:.32,depthWrite:false}),offset,g.cy,0);seam.rotation.y=.6;seam.renderOrder=7;s.add(seam);this.globeShells=[shell,back,rimShell,equator,seam];
 const mouth=mesh(new T.TorusGeometry(.235,.028,12,48),metal,offset,g.mouth,0);mouth.rotation.x=Math.PI/2;s.add(mouth);mouth.visible=!g.rotary;
 this.valve=mesh(new T.BoxGeometry(.48,.035,.48),mat('#9db0b7',.8,.24),offset,g.mouth-.015,0);s.add(this.valve);this.valve.visible=!g.rotary;
 const collar=mesh(new T.CylinderGeometry(.34,.34,.12,64),metal,offset,5.25,0);s.add(collar);
 if(g.outlet)collar.visible=mouth.visible=this.valve.visible=false;
 if(g.rotary)collar.visible=false;
 this.exitGroup=new T.Group();s.add(this.exitGroup);this.platformGroup=new T.Group();this.platformSupport=new T.Group();s.add(this.platformGroup,this.platformSupport);
 this.captureGroup=new T.Group();s.add(this.captureGroup);
 this.exhibitPoint=V(...exhibitCenter);
 this.buildCapture();this.updateCaptureShell();
 // Exit supports are generated with the selected route.
 // Open rack frame with individual rear-entry apertures, rather than solid backing.
 for(const [x,y,w,h] of [[2.97,.40,5.66,.12],[2.97,2.56,5.66,.12],[.15,1.48,.12,2.2],[5.79,1.48,.12,2.2]]){const frame=mesh(new T.BoxGeometry(w,h,.27),dark,x,y,.54);s.add(frame)}
 this.rearMaterial=tubeMat.clone();this.rearMaterial.opacity=.27;
 this.rearActiveMaterial=new T.MeshPhysicalMaterial({color:'#75e6df',transparent:true,opacity:.29,depthWrite:false,roughness:.14,side:T.DoubleSide});
 this.rearGroup=new T.Group();s.add(this.rearGroup);
 this.routeGroup=new T.Group();s.add(this.routeGroup);
 const line=(points,r=.025,material=metal)=>{const curve=new T.CatmullRomCurve3(points);const obj=mesh(new T.TubeGeometry(curve,40,r,8,false),material);this.rearGroup.add(obj)};
 // Rear manifold: horizontal rail and fifteen vertical distribution channels.
 for(const y of [2.86,2.98])line([V(.50,y,-1.07),V(5.74,y,-1.07)],.025);
 for(let col=0;col<g.total/5;col++){const x=this.slot(col+1).x;for(const dx of [-.115,.115])line([V(x+dx,2.89,-1.02),V(x+dx,.47,-1.02)],.017);for(let row=0;row<5;row++){const p=this.slot(row*(g.total/5)+col+1);for(const dx of [-.14,.14])line([V(p.x+dx,p.y-.15,-.77),V(p.x+dx,p.y-.15,.79)],.014)}}
 this.diverter=mesh(new T.BoxGeometry(.30,.13,.22),gold,2.92,3.28,-1.32);s.add(this.diverter);
 this.rackLabels=[];this.rackRings=[];this.rowLabels=[];this.rackBackdrop=mesh(new T.BoxGeometry(5.48,2.05,.025),new T.MeshStandardMaterial({color:'#101c28',roughness:1,metalness:0}),2.97,1.48,.59);this.rackBackdrop.visible=false;s.add(this.rackBackdrop);
 for(let row=0;row<5;row++){const y=.65+(4-row)*.41;const l=rackLabel(g.total===90?String(row+1):'BINGO'[row],colors[row],.25,.28);l.position.set(.33,y,.74);s.add(l);const ordinal=rackLabel(String(row+1),'#a6c3d4',.25,.28);ordinal.position.copy(l.position);ordinal.visible=false;s.add(ordinal);this.rowLabels.push([l,ordinal]);
 for(let col=0;col<g.total/5;col++){const n=row*(g.total/5)+col+1,p=this.slot(n);const slot=mesh(new T.TorusGeometry(g.total===90 ? .14:rack.ringRadius,g.total===90 ? .005:rack.ringThickness,8,40),new T.MeshStandardMaterial({color:colors[row],metalness:.12,roughness:.68}),p.x,p.y,rack.ringZ);s.add(slot);this.rackRings.push(slot);const num=rackLabel(String(n).padStart(2,'0'),'#9cb0c1',.24,.24);num.position.set(p.x,p.y,rack.ringZ+.012);s.add(num);this.rackLabels.push(num)}
 const shelf=mesh(new T.BoxGeometry(5.45,.025,.48),dark,2.97,y-.19,.79);s.add(shelf)}
 this.rackTitles=['number','order'].map(mode=>{const q=rackTitleLayout,title=label(rackModeName(mode),q.width,q.height,'#9bcbd6',72);title.position.set(q.x,q.y,q.z);title.visible=mode==='number';s.add(title);return title});
 const exhibit=this.exhibitPoint;this.exhibitHalo=new T.MeshStandardMaterial({color:'#d8c18d',emissive:'#e6bc6c',emissiveIntensity:0,roughness:.65});
 this.cradleMaterial=new T.MeshPhysicalMaterial({color:'#c5e7ef',transparent:true,opacity:.22,roughness:.22,depthWrite:false,side:T.DoubleSide});
 this.exhibitLight=new T.PointLight('#fce2a2',0,2,2);this.exhibitLight.position.copy(exhibit).add(V(0,.4,.25));s.add(this.exhibitLight);this.sensor=new T.MeshStandardMaterial({color:'#385965',emissive:'#50e5c9',emissiveIntensity:0});const sensor=mesh(new T.TorusGeometry(.27,.028,12,48),this.sensor,offset,g.mouth+.20,0);sensor.rotation.x=Math.PI/2;s.add(sensor);sensor.visible=!g.rotary&&!g.outlet;
 const rail=mesh(new T.CylinderGeometry(rearRail.radius,rearRail.radius,5.3,12),metal,2.98,rearRail.y,rearRail.z);rail.rotation.z=Math.PI/2;this.rearRailMesh=rail;s.add(rail);
 this.shuttle=mesh(new T.BoxGeometry(.42,.08,rearRail.shuttleDepth),dark,2.92,rearRail.shuttleY,rearRail.z);s.add(this.shuttle);
 const glow=new T.PointLight('#43d9e4',4,5,2);glow.position.set(offset,1.32,.1);s.add(glow);this.glow=glow;this.buildExit();this.buildPlatform();this.applyDimensionVisuals();
 }
 clearEquipmentGroup(group){for(const m of [...group.children]){group.remove(m);m.geometry.dispose()}}
 setEquipment(raw){if(this.transport||this.returning)return false;const next=normalizeEquipment(raw),old=this.equipment;this.equipment=next;if(old.exitStyle!==next.exitStyle)this.buildExit();if(old.platformStyle!==next.platformStyle||old.exitStyle!==next.exitStyle)this.buildPlatform();return true}
 buildExit(){
  this.clearEquipmentGroup(this.exitGroup);const m=this.finishMaterials,group=this.exitGroup;
  if(this.sim.outlet){
   const full=this.portPipe,cut=full.length-this.sim.r-.12,l=outletLayout(this.sim);
   this.ramp=this.pipeSection(full,full.split,full.length);
   const mouthDistance=Math.hypot(...l.mouth.map((v,i)=>v-l.capture[i]));
   const section=this.pipeSection(full,mouthDistance,cut);
   const pipe=mesh(new T.TubeGeometry(section,Math.ceil(section.getLength()*36),this.dimensions.tubeRadius,32,false),this.tubeMat);
   pipe.renderOrder=8;group.add(pipe);
   // Couplings follow the actual tangent and are not duplicated at the phase seam.
   const ring=d=>{const {point,tangent}=full.sample(d),pt=V(...point),o=mesh(new T.TorusGeometry(this.dimensions.tubeRadius+.009,.013,8,40),m.metal,pt.x,pt.y,pt.z);o.quaternion.setFromUnitVectors(V(0,0,1),V(...tangent));group.add(o)};
   for(let d=mouthDistance+.82;d<cut-.55;d+=1.15)ring(d);ring(cut);
   let mount=null;
   for(let d=0;d<cut;d+=.05){const q=full.sample(d),p=V(...q.point);if(p.y>3.40&&Math.abs(q.tangent[1])<.3&&(!mount||Math.abs(p.x-1.5)<Math.abs(mount.x-1.5)))mount=p}
   if(mount)this.rearPipeSupport(mount,group);
   return;
  }
  const serpentine=this.equipment.exitStyle==='serpentine';
  if(serpentine){const path=new T.CurvePath();for(const s of roundedExitSegments()){const pts=s.points.map(p=>V(...p));path.add(s.type==='line'?new T.LineCurve3(...pts):new T.QuadraticBezierCurve3(...pts))}path.arcLengthDivisions=1200;this.ramp=path}else this.ramp=new T.CatmullRomCurve3(exitPoints(this.equipment.exitStyle).map(p=>V(...p)));
  const length=this.ramp.getLength(),end=serpentine?1-serpentineOutletGap/length:Math.max(.82,1-.34/length),open=this.equipment.exitStyle==='open';
  if(serpentine){
   // Trim the visible tube above the cradle, leaving a clean vertical drop and an unobstructed close.
   const ramp=this.ramp,section=new T.Curve();section.getPoint=(t,target)=>{const p=ramp.getPointAt(t*end);return target?target.copy(p):p};section.arcLengthDivisions=1200;
   const tube=mesh(new T.TubeGeometry(section,Math.ceil(length*30),this.dimensions.tubeRadius,24,false),this.tubeMat);tube.renderOrder=8;group.add(tube);
   // Thin couplings perpendicular to the route, including its vertical outlet. No lower rails across the display.
   const ring=(u)=>{const p=ramp.getPointAt(u),t=ramp.getTangentAt(u).normalize();const o=mesh(new T.TorusGeometry(this.dimensions.tubeRadius+.009,.011,8,40),m.metal,p.x,p.y,p.z);o.quaternion.setFromUnitVectors(V(0,0,1),t);group.add(o)};
   for(let d=1.15;d<length*end-.55;d+=2.3)ring(d/length);ring(end);return;
  }
  const section=new T.CatmullRomCurve3(Array.from({length:81},(_,i)=>this.ramp.getPointAt(i/80*end)));
  if(!open){const tube=mesh(new T.TubeGeometry(section,100,this.dimensions.tubeRadius,24,false),this.tubeMat);tube.renderOrder=8;group.add(tube);
   for(let u=.13;u<end-.04;u+=.19){const p=this.ramp.getPointAt(u),t=this.ramp.getTangentAt(u),r=mesh(new T.TorusGeometry(this.dimensions.tubeRadius+.011,.012,8,40),m.metal,p.x,p.y,p.z);r.quaternion.setFromUnitVectors(V(0,0,1),t);group.add(r)}}
  // Both tube and open track have a pair of unobstructed lower support rails at the outlet.
  const from=open?0:end-.03;
  for(const side of [-1,1]){const pts=[];for(let i=0;i<=60;i++){const u=from+(1-from)*i/60,p=this.ramp.getPointAt(u),t=this.ramp.getTangentAt(u),cross=V(-t.z,0,t.x).normalize();p.addScaledVector(cross,side*.14*sizeRatio(this.dimensions));p.y-=.15*sizeRatio(this.dimensions);pts.push(p)}const curve=new T.CatmullRomCurve3(pts);group.add(mesh(new T.TubeGeometry(curve,80,.014,8,false),open?this.cradleMaterial:m.metal))}
  // Supports are offset behind the track rather than placed through its centerline.
  if(open){for(const u of [.25,.55,.77]){const p=this.ramp.getPointAt(u);this.rearPipeSupport(p,group)}}
 }
 buildPlatform(){
  this.clearEquipmentGroup(this.platformGroup);this.clearEquipmentGroup(this.platformSupport);const p=this.exhibitPoint,m=this.finishMaterials,style=this.equipment.platformStyle,g=this.platformGroup;
  const add=(geo,material,dy)=>{const o=mesh(geo,material,p.x,p.y+dy,p.z);g.add(o);return o};
  if(this.sim.outlet||this.equipment.exitStyle==='serpentine'){
   // Cantilever from the rack top beam, outside the ball's rear departure corridor.
   const {beamTop,anchorZ,frontZ,armY,postBottom,postTop,outlet,lip}=serpentineReceiver(this.dimensions.ballRadius,this.dimensions.tubeRadius);
   const mount=mesh(new T.BoxGeometry(.42,.065,.36),m.dark,p.x,beamTop-.025,anchorZ);this.platformSupport.add(mount);
   const arm=mesh(new T.BoxGeometry(.24,.075,frontZ-anchorZ),m.metal,p.x,armY,(anchorZ+frontZ)/2);this.platformSupport.add(arm);
   const post=mesh(new T.CylinderGeometry(.12,.15,postTop-postBottom,32),m.dark,p.x,(postTop+postBottom)/2,frontZ);this.platformSupport.add(post);
   // Open transparent funnel extension: its lip remains above the resting ball.
   const h=outlet-lip;
   if(!this.sim.outlet){const funnel=mesh(new T.CylinderGeometry(this.dimensions.tubeRadius,this.dimensions.tubeRadius+.045,h,48,1,true),this.tubeMat,p.x,(outlet+lip)/2,p.z);this.platformSupport.add(funnel);}
  }
  const foot=style==='premium' ? .25 : .205;add(new T.CylinderGeometry(.15,foot,.09,48),m.dark,-.215);
  // The pedestal's upper face contacts the bottom of the ball; all rims stay below its center.
  if(style==='ring'||style==='premium'){for(const angle of [0,Math.PI]){const geo=new T.TorusGeometry(.17,.012,12,32,Math.PI*.38);geo.rotateZ(angle-Math.PI*.19);const ring=add(geo,m.gold,-.13);ring.rotation.x=Math.PI/2}}
  if(style==='acrylic'){for(const side of [-1,1]){const cradle=mesh(new T.BoxGeometry(.055,.12,.26),this.cradleMaterial,p.x+side*.19,p.y-.145,p.z);cradle.rotation.z=side*.20;g.add(cradle)}}
  if(style==='cup'){for(const angle of [Math.PI/2,Math.PI*1.5])add(new T.CylinderGeometry(.19,.15,.06,24,1,true,angle-Math.PI*.19,Math.PI*.38),this.cradleMaterial,-.155)}
  if(style==='premium'){const halo=add(new T.TorusGeometry(.21,.009,8,48),this.exhibitHalo,-.195);halo.rotation.x=Math.PI/2}
 }
 setDimensions(raw){if(this.transport||this.returning)return false;this.dimensions=normalizeDimensions(raw,this.sim.total);this.buildCapture();this.updateCaptureShell();this.buildExit();this.buildPlatform();this.applyDimensionVisuals();return true}
 applyDimensionVisuals(){const d=this.dimensions,k=sizeRatio(d);for(const m of this.globeShells)m.scale.setScalar(d.globeRadius/2.25);const base=floorRadius(d.globeRadius)/floorRadius(2.25);if(!lowerOutlet(this.sim.setId))this.globeFloor.scale.set(base,1,base);if(this.lowerEdge)this.lowerEdge.scale.setScalar(base);this.tubeMat.opacity=d.tubeOpacity;this.platformGroup.scale.setScalar(k);this.platformGroup.position.copy(this.exhibitPoint).multiplyScalar(1-k);for(const m of this.objects.values())m.scale.setScalar(k)}
 setTheme(name){this.theme=normalizeTheme(name);const t=themes[this.theme],m=this.finishMaterials;this.scene.background.set(t.background);this.scene.fog.color.set(t.background);this.floorMaterial.color.set(t.floor);m.dark.color.set(this.setColors?.panel??t.body);m.black.color.set(t.rack);m.metal.color.set(t.metal);m.gold.color.set(this.setColors?.trim??t.trim);m.led.color.set(t.accent);m.led.emissive.set(this.setColors?.light??t.accent);this.glow.color.set(t.glow);this.rackBackdrop.material.color.set(t.rack);this.exhibitHalo.color.set(t.trim);this.exhibitHalo.emissive.set(t.accent)}
 setPalette(raw){const next=normalizePalette(raw);if(JSON.stringify(next)===JSON.stringify(this.palette))return;this.palette=next;this.rebuildBalls();this.setRackMode(this.rackMode)}
 setCameraSettings(raw){this.cameraSettings=normalizeCamera(raw)}
 setRackMode(mode){this.rackMode=mode==='order'?'order':'number';this.rackTitles[0].visible=this.rackMode==='number';this.rackTitles[1].visible=this.rackMode==='order';for(const [letter,ordinal] of this.rowLabels){letter.visible=this.rackMode==='number';ordinal.visible=!letter.visible}for(let i=0;i<this.sim.total;i++)this.rackRings[i].material.color.set(this.rackMode==='order'?'#8195a4':(this.palette[groupIndex(i+1,this.sim.total)]||colors[groupIndex(i+1,this.sim.total)]))}
 ballSlot(n){const p=this.slot(rackIndex(n,this.sim.drawn,this.rackMode,this.sim.total));p.y+=this.sim.r-.17;return p}
 slot(n){return V(...rackSlot(n,this.sim.total))}
 rebuildBalls(){this.releaseFeatured();for(const m of this.objects.values()){this.scene.remove(m);m.material.map.dispose();m.material.dispose()}this.objects.clear();this.ballGeo??=ballGeometry(.17);
 for(const b of this.sim.balls){const m=mesh(this.ballGeo,ballMaterial(this.makeBallTexture(b.n)));m.castShadow=true;m.receiveShadow=true;m.scale.setScalar(this.sim.r/.17);this.objects.set(b.n,m);this.scene.add(m)}this.sync()}
 makeBallTexture(n,featured=false){return ballTexture(n,this.style,textureSize(this.quality,featured),Math.min(8,this.renderer.capabilities.getMaxAnisotropy()),this.sim.total,this.sim.bright?['#007bff','#ff163f','#00c875','#ffad00','#b333ff']:this.palette)}
 featureBall(n){this.releaseFeatured();const m=this.objects.get(n);if(!m)return;const base=m.material.map;m.material.map=this.makeBallTexture(n,true);this.featured={n,base};}
 releaseFeatured(){if(!this.featured)return;const m=this.objects.get(this.featured.n);if(m){m.material.map.dispose();m.material.map=this.featured.base}this.featured=null}

 setQuality(q){const previous=this.quality;this.quality=q==='light'?'light':'premium';const premium=this.quality==='premium';this.glass.transmission=0;this.glass.transparent=true;this.glass.opacity=premium ? .065 : .04;this.glass.needsUpdate=true;this.renderer.shadowMap.enabled=premium;this.resize();if(previous!==this.quality){this.rebuildBalls();if(this.transport&&!this.transport.controller.confirmed)this.featureBall(this.transport.n)}}
 setFlow(on){this.showFlow=!!on;this.flowGroup.visible=this.showFlow}
 setStyle(style){if(style===this.style)return;this.style=style;this.rebuildBalls()}
 resize(){const w=Math.max(1,this.el.clientWidth),h=Math.max(1,this.el.clientHeight);this.camera.aspect=w/h;const phase=this.transport?.controller.name;this.camera.fov=this.follow&&this.transport?(phase?.startsWith('rack_')?this.cameraSettings.rackFov:phase?.startsWith('exhibit_')?this.cameraSettings.closeFov:cameraFov(w/h,phase)):studioFov(w/h);this.camera.updateProjectionMatrix();this.renderer.setPixelRatio(renderScale(window.devicePixelRatio,w,h,this.quality));this.renderer.setSize(w,h,false)}
 setCamera(mode){this.follow=false;this.cinema.enabled=false;this.orbit.enabled=true;this.camera.fov=studioFov(this.camera.aspect);this.camera.updateProjectionMatrix();const views={studio:[7.5,5.9,17.7],front:[.5,4.5,19.5],top:[.4,16,7]};this.camera.position.set(...(views[mode]||views.studio));this.orbit.target.set(.4,2.75,0);this.orbit.update()}
 setCinema(options){this.cinema={...options};this.follow=!!options.enabled;this.hold=options.hold}
 clearRoute(){for(const m of [...this.routeGroup.children]){this.routeGroup.remove(m);m.geometry.dispose()} }
 clearPresentation(){for(const tr of this.testTracks){for(const m of tr.route.children)m.geometry.dispose();this.scene.remove(tr.route)}this.testTracks=[];this.releaseFeatured();this.transport=null;this.clearRoute();this.orbit.enabled=true;this.cameraPose=null}
 startTransport(b,replay=false,test=false){
  if(!test){this.clearRoute();this.featureBall(b.n)}const route=test?new T.Group():this.routeGroup;if(test){route.visible=false;this.scene.add(route)}const start=V(b.x+offset,b.y,b.z),entry=this.lift.getPointAt(0),approach=new T.CatmullRomCurve3([start,start.clone().lerp(entry,.6),entry.clone()]),slot=test?this.slot(rackIndex(b.n,[...this.sim.drawn,...this.sim.inFlight.filter(x=>x.n!==b.n).map(x=>x.n)],this.rackMode,this.sim.total)):this.ballSlot(b.n),end=this.ramp.getPointAt(1);
  if(test)slot.y+=this.sim.r-.17;
  // Shared top manifold then selected column behind the open rack; rear-to-front socket entry.
  const rear=new T.CatmullRomCurve3([end,V(end.x,2.80,.40),V(end.x,2.94,-.78),V((end.x+slot.x)/2,2.93,-.78),V(slot.x,2.91,-.78),V(slot.x,Math.max(slot.y+.23,2.65),-.78),V(slot.x,slot.y,-.78)]);
  const delivery=new T.CatmullRomCurve3([V(slot.x,slot.y,-.78),V(slot.x,slot.y,-.22),V(slot.x,slot.y,.42),slot]);
  for(const curve of [rear,delivery]){const p=mesh(new T.TubeGeometry(curve,80,.204,16,false),this.rearActiveMaterial);p.renderOrder=8;route.add(p)}
  route.visible=false;if(!test)this.diverter.position.x=slot.x;
  const curves={entry:approach,lift:this.lift,front_ramp:this.ramp,rear_ramp:rear,slot_delivery:delivery};
  const controller=new Presentation(Object.fromEntries(Object.entries(curves).map(([k,v])=>[k,v.getLength()])),this.cinema,{...this.sim.settings,frontPowered:!!this.sim.outlet||this.equipment.exitStyle==='serpentine'},test);
  const tr={n:b.n,replay,test,route,slot,curves,controller,position:start,rotation:new T.Quaternion(...b.q),home:{position:this.camera.position.clone(),target:this.orbit.target.clone(),fov:this.camera.fov},cameraFrom:null,phase:null};if(test)this.testTracks.push(tr);else this.transport=tr;
 }
 advance(h,tr=this.transport,transportSpeed=1){
  if(!tr)return false;const ctl=tr.controller,name=ctl.name,curve=tr.curves[name];
  if(this.sim.rotary&&name==='entry'&&(tr.gateWait||0)<.18){
   tr.gateWait=Math.min(.18,(tr.gateWait||0)+h);if(!tr.test)this.directCamera(h,tr);return false;
  }
  let slope=0,curvature=0;if(curve){const u=ctl.progress,t=curve.getTangentAt(u),next=curve.getTangentAt(Math.min(1,u+.015));slope=t.y;curvature=t.angleTo(next)/Math.max(.001,curve.getLength()*.015)}
  const confirm=ctl.step(ctl.duration()===undefined&&!tr.test?h*transportSpeed:h,slope,curvature);
  if(curve){const u=ctl.name===name?ctl.progress:1,next=curve.getPointAt(u),delta=next.clone().sub(tr.position),axis=V(delta.z,0,-delta.x);if(axis.lengthSq()<1e-9&&Math.abs(delta.y)>1e-9)axis.set(0,0,1);if(axis.lengthSq()>1e-9)tr.rotation.premultiply(new T.Quaternion().setFromAxisAngle(axis.normalize(),delta.length()/this.sim.r));tr.position.copy(next)}
  if(name==='exhibit_approach'||name==='exhibit_hold'){const direction=this.exhibitDirection();const q=new T.Quaternion().setFromUnitVectors(V(0,0,1),direction);tr.rotation.slerp(q,1-Math.exp(-h*10))}
  if(name==='slot_settle')tr.rotation.slerp(new T.Quaternion(),1-Math.exp(-h*12));
  if(name==='rear_ramp'||name==='slot_delivery'){this.shuttle.position.x=tr.position.x;if(tr.test)this.diverter.position.x=tr.slot.x}
  if(confirm){if(tr.test)this.sim.finishTest(tr.n);else{if(!tr.replay)this.sim.finish();this.clearRoute();this.releaseFeatured()}}
  if(!tr.test)this.directCamera(h,tr);
  if(ctl.done){if(tr.test){for(const m of tr.route.children)m.geometry.dispose();this.scene.remove(tr.route)}else this.clearPresentation();return true}return false
 }
 advanceTests(h){this.testTracks=this.testTracks.filter(tr=>{if(!canAdvance(tr,this.testTracks))return true;const done=this.advance(h,tr);tr.route.visible=!done&&!frontStages.includes(tr.controller.name);return !done})}
 canFeedTest(){return canFeed(this.testTracks)}
 exhibitDirection(){const a=this.cameraSettings.angle*Math.PI/180,b=this.cameraSettings.height*Math.PI/180;return V(Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b)).normalize()}
 directCamera(h,tr){
  const ctl=tr.controller,name=ctl.name,o=ctl.options;
  if(!this.follow){this.orbit.enabled=true;return}
  const exhibit=name==='exhibit_approach'||name==='exhibit_hold',rack=name==='rack_approach'||name==='rack_showcase',rear=name==='rear_ramp'||name==='slot_delivery'||name==='slot_settle',returning=name==='return_home'||name==='ready';
  if((exhibit&&!o.exhibit)||(rack&&!o.rack)||(rear&&!o.rear)||(returning&&!o.returnHome)||(!exhibit&&!rack&&!rear&&!returning&&!o.capture)){this.orbit.enabled=true;return}
  this.orbit.enabled=false;const desiredFov=returning?tr.home.fov:rack?this.cameraSettings.rackFov:exhibit?this.cameraSettings.closeFov:cameraFov(this.camera.aspect,name);let target=tr.position.clone(),dest;
  if(exhibit){target=this.exhibitPoint.clone();dest=target.clone().add(this.exhibitDirection().multiplyScalar(exhibitDistance(this.camera.aspect,desiredFov)))}
  else if(rack){const shot=rackCamera(this.camera.aspect,this.cameraSettings.rackFov);target=V(...shot.target);dest=target.clone().add(V(0,0,shot.distance))}
  else if(returning){target=tr.home.target.clone();dest=tr.home.position.clone()}
  else if(rear){dest=target.clone().add(V(3.4,2.2,-5.4));dest.y=Math.max(dest.y,3.6)}
  else if(name==='front_ramp'&&this.equipment.exitStyle==='serpentine'){const drop=ctl.progress>1-1.5/this.ramp.getLength();dest=target.clone().add(drop?V(2.0,1.2,5.2):V(3.0,3.4,6.3));}
  else {const scale=name==='front_ramp'?1-.45*ctl.progress:1;dest=target.clone().add(V(2.4*scale,1.6*scale,5.9*scale))}
  if(tr.phase!==name){tr.phase=name;tr.cameraFrom={position:this.camera.position.clone(),target:this.orbit.target.clone(),fov:this.camera.fov};tr.cameraTime=0}
  tr.cameraTime+=h;
  if(name==='rear_ramp'&&tr.cameraTime<o.transition*1.6){const u=Math.min(1,tr.cameraTime/(o.transition*1.6)),k=smoothStep(u),from=tr.cameraFrom;this.camera.position.copy(from.position).lerp(dest,k);this.camera.position.y+=Math.sin(Math.PI*u)*Math.max(0,8-(from.position.y+dest.y)/2);this.orbit.target.copy(from.target).lerp(target,k)}
  else if(name==='exhibit_approach'||name==='rack_approach'||name==='return_home'||name==='ready'){
   const u=name==='ready'?1:ctl.progress,k=smoothStep(u);const from=tr.cameraFrom;
   this.camera.position.copy(from.position).lerp(dest,k);this.orbit.target.copy(from.target).lerp(target,k);
   // Lift the camera above the machine when crossing from rear to front.
   if(from.position.z*dest.z<0)this.camera.position.y+=Math.sin(Math.PI*u)*Math.max(0,7.0-(from.position.y+dest.y)/2)
  }else if(exhibit||rack){this.camera.position.copy(dest);this.orbit.target.copy(target)}
  else {const k=1-Math.exp(-h*3.8);const next=this.camera.position.clone().lerp(dest,k);if(this.camera.position.z*dest.z<0&&Math.abs(next.z)<3){next.y=Math.max(next.y,6.3)}this.camera.position.copy(next);this.orbit.target.lerp(target,k)}
  const transition=name==='exhibit_approach'||name==='rack_approach'||name==='return_home';const u=ctl.progress;this.camera.fov=transition?T.MathUtils.lerp(tr.cameraFrom.fov,desiredFov,smoothStep(u)):exhibit||rack||name==='ready'?desiredFov:T.MathUtils.lerp(this.camera.fov,desiredFov,1-Math.exp(-h*4));this.camera.updateProjectionMatrix();this.camera.lookAt(this.orbit.target);
 }
 beginReturn(outside){
 const moving=[];for(const b of this.sim.balls){const m=this.objects.get(b.n),dest=V(b.x+offset,b.y,b.z);if(m){const start=m.position.clone(),needs=outside.has(b.n);const curve=needs?new T.CatmullRomCurve3([start,start.clone().add(V(0,.25,-.5)),V(.15,2.9,-1.7),V(offset,4.8,-.9),dest]):null;moving.push({n:b.n,start,dest,curve,delay:curve?(moving.filter(x=>x.curve).length)*.035:0})}}
 this.returning={elapsed:0,moving,duration:2.3+Math.max(0,...moving.map(x=>x.delay))}
 }
 advanceReturn(h){if(!this.returning)return;this.returning.elapsed+=h;if(this.returning.elapsed>=this.returning.duration)this.returning=null}
 sync(){for(const b of this.sim.balls){const m=this.objects.get(b.n);if(!m)continue;if(b.state==='globe'){m.position.set(b.x+offset,b.y,b.z);m.quaternion.set(...b.q)}else if(b.state==='stored'){if(this.transport?.replay&&this.transport.n===b.n&&!this.transport.controller.confirmed){m.position.copy(this.transport.position);m.quaternion.copy(this.transport.rotation)}else{m.position.copy(this.ballSlot(b.n));m.quaternion.identity()}}else {const tr=this.testTracks.find(t=>t.n===b.n)||this.transport;if(tr&&tr.n===b.n){m.position.copy(tr.position);m.quaternion.copy(tr.rotation)}}}if(this.returning){for(const item of this.returning.moving){const m=this.objects.get(item.n);if(!m)continue;const u=Math.max(0,Math.min(1,(this.returning.elapsed-item.delay)/2.3));m.position.copy(item.curve?item.curve.getPointAt(u):item.start.clone().lerp(item.dest,u));m.rotation.set(u*6,u*9,0)}}this.syncCaptureGate();this.sensor.emissiveIntensity=this.sim.open?1.7:(this.transport&&this.transport.controller.phase<=1?3:0);const phase=this.transport?.controller.name;const clean=cleanRackView(phase,this.transport?.controller.progress??0,this.follow,this.transport?.controller.options.rack);this.rackBackdrop.visible=clean;this.rearGroup.visible=!clean;this.diverter.visible=!clean;this.shuttle.visible=!clean;this.rearRailMesh.visible=!clean;const rackShot=this.follow&&this.transport?.controller.options.rack&&phase?.startsWith('rack_');this.scene.fog.near=rackShot?75:23;this.scene.fog.far=rackShot?110:42;this.routeGroup.visible=phase==='rear_ramp'||phase==='slot_delivery'||phase==='slot_settle';this.exhibitLight.intensity=phase?.startsWith('exhibit_') ? .4 : 0;this.exhibitHalo.emissiveIntensity=phase?.startsWith('exhibit_')?1.1:.08;const highlight=this.cinema.highlight?this.sim.drawn.at(-1):null;const highlightSlot=highlight?rackIndex(highlight,this.sim.drawn,this.rackMode,this.sim.total):0;const occupied=new Set(this.sim.drawn.map(n=>rackIndex(n,this.sim.drawn,this.rackMode,this.sim.total)));if(this.transport?.replay&&!this.transport.controller.confirmed)occupied.delete(rackIndex(this.transport.n,this.sim.drawn,this.rackMode,this.sim.total));for(let i=0;i<this.rackRings.length;i++){const m=this.rackRings[i].material;const active=highlightSlot===i+1;this.rackLabels[i].visible=!occupied.has(i+1);m.emissive.set(active?themes[this.theme].accent:'#000000');m.emissiveIntensity=active ? .65 : 0}this.led.emissiveIntensity=.65+this.sim.air*1.8;this.glow.intensity=1.5+this.sim.air*5;this.flowGroup.visible=this.showFlow&&this.sim.flow>.015;if(this.flowGroup.visible){const time=this.sim.elapsed*this.sim.flow*.65;for(let i=0;i<this.flowDots.length;i++){const t=(i/this.flowDots.length+time)%1,a=i*2.39996+t*2.5;const y=this.sim.floor+.18+Math.sin(t*Math.PI)*3.15;const rho=Math.min(Math.sqrt(Math.max(0,(this.sim.R-.13)**2-(y-this.sim.cy)**2)),.18+1.35*Math.sin(t*Math.PI)**2);this.flowDots[i].position.set(offset+Math.cos(a)*rho,y,Math.sin(a)*rho)}}}
 syncAirHardware(){
 const g=this.sim,f=airFeatures(g.settings),hw=normalizeHardware(g.settings),key=[g.settings.airModel||'original',f.deflectors,g.R,JSON.stringify(hw)].join(':');
 if(key!==this.hardwareKey){this.hardwareKey=key;this.clearEquipmentGroup(this.airHardware);this.clearEquipmentGroup(this.airNozzles);
 const m=this.finishMaterials;
 if(f.jets){if(f.rotary){const disk=mesh(new T.CylinderGeometry(.89,.89,.035,64),m.metal,0,g.floor+.022,0);this.airNozzles.add(disk)}
 for(const j of jetLayout(0,hw.jetCount)){const port=mesh(new T.CylinderGeometry(.085,.11,.065,24),m.metal,j.x,g.floor+.045,j.z);this.airNozzles.add(port);const ring=mesh(new T.TorusGeometry(.065,.013,8,24),m.led,j.x,g.floor+.085,j.z);ring.rotation.x=Math.PI/2;this.airNozzles.add(ring)}}
 if(f.deflectors)for(const d of deflectorLayout(g.R,g.cy,hw)){const part=mesh(new T.CapsuleGeometry(d.radius,d.half*2,8,20),this.glass,d.x+offset,d.y,d.z);part.quaternion.setFromUnitVectors(V(0,1,0),V(d.ux,d.uy,d.uz));part.material=this.cradleMaterial;part.renderOrder=7;this.airHardware.add(part)}
 if(f.valve){const collar=mesh(new T.TorusGeometry(.30,.045,10,40),m.gold,offset,g.mouth+.26,0);collar.rotation.x=Math.PI/2;this.airHardware.add(collar)}
 if(f.adaptive){for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5]){const sensor=mesh(new T.SphereGeometry(.06,12,8),m.led,offset+(g.R-.025)*Math.cos(a),g.cy,(g.R-.025)*Math.sin(a));this.airHardware.add(sensor)}}
 }
 this.airNozzles.position.x=offset;this.airNozzles.rotation.y=f.rotary?-g.airAngle:0;
 }
 syncRotaryBlades(){
  const sim=this.sim;
  this.rotaryBlades?.forEach((blade,i)=>{
   const f=sim.rotaryFins[i],depth=f.depth*2.25/sim.R;
   blade.group.rotation.z=f.angle+f.offset;
   if(Math.abs(depth-blade.lastDepth)<.001)return;
   blade.lastDepth=depth;
   for(const {geo,original,borderGeo,lo,hi} of blade.panels){
    const p=geo.attributes.position;
    original.forEach(([x,y,z],j)=>{const radius=Math.hypot(x,z),k=radius<2.24?(2.25-depth)/radius:1;p.setXYZ(j,x*k,y,z*k)});
    p.needsUpdate=true;
    const b=borderGeo.attributes.position;
    // The inner edge and the two short end caps, outer edge closes the loop.
    b.setXYZ(0,2.25*Math.cos(lo),0,2.25*Math.sin(lo));
    for(let j=0;j<=40;j++){const a=lo+(hi-lo)*j/40;b.setXYZ(j+1,(2.25-depth)*Math.cos(a),0,(2.25-depth)*Math.sin(a))}
    b.setXYZ(42,2.25*Math.cos(hi),0,2.25*Math.sin(hi));b.needsUpdate=true;
   }
  });
 }
 render(){
  if(this.frame)this.frame.scale.setScalar(this.sim.R/2.25);
  if(this.rotating){
   const g=this.sim;
   this.rotating.rotation.z=g.rotor;this.syncRotaryBlades();
   this.rotating.scale.setScalar(g.R/2.25);
   this.scoop.position.x=(g.R-g.r)*2.25/g.R;
   this.gate.visible=!!g.held;
   for(const m of this.globeShells.slice(3))m.rotation.z=g.rotor;
  }
  this.syncAirHardware();if(this.sim.rotary||this.sim.outlet)this.airHardware.visible=false;if(this.sim.rotary)this.airNozzles.visible=false;this.sync();if(this.orbit.enabled)this.orbit.update();this.renderer.render(this.scene,this.camera)}
}


