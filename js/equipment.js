// Shared route geometry; coordinates are the actual ball centerline.
export const exitStart=[-2.05,5.55,0], exhibitCenter=[2.92,2.82,1.22];
export const exitStyles={direct:'Direta',curved:'Curva suave',open:'Trilho aberto',premium:'Premium em S',spiral:'Espiral curta',serpentine:'Serpentina longa'};
export const platformStyles={ring:'Aro simples',acrylic:'Berço acrílico',cup:'Copo circular',premium:'Premium iluminado'};
export function normalizeEquipment(raw={}){
 if(!raw||typeof raw!=='object')raw={};
 const key=(v,choices,def)=>typeof v==='string'&&Object.hasOwn(choices,v)?v:def;
 return {exitStyle:key(raw.exitStyle,exitStyles,'premium'),platformStyle:key(raw.platformStyle,platformStyles,'premium')};
}
export function exitPoints(style){
 const end=exhibitCenter.slice(),start=exitStart.slice();
 const routes={
 direct:[start,[-.8,5.28,.12],[.8,4.43,.42],[2.1,3.55,.86],end],
 curved:[start,[-.5,5.4,0],[2.7,4.92,.12],[4.02,4.43,.35],[4.1,3.81,.72],[3.55,3.18,1.08],end],
 open:[start,[-.6,5.24,.12],[1.2,4.67,.42],[3.7,4.14,.62],[3.8,3.57,.85],end],
 premium:[start,[.3,5.15,0],[3.85,4.65,0],[4.22,4.43,0],[4.05,4.15,.08],[1.03,3.65,.15],[.80,3.43,.25],[1.15,3.17,.55],end],
 serpentine:[start,[-.75,5.49,0],[-.75,5.33,-1.65],[.50,5.24,-1.65],[.50,5.08,1.85],[1.75,4.99,1.85],[1.75,4.83,-1.65],[2.92,4.74,-1.65],[2.92,4.55,1.22],end],
 spiral:[start,[-.2,5.37,0],[2.7,5.12,.05],[3.65,4.92,-.9],[4.55,4.66,.05],[3.65,4.38,.95],[2.75,4.10,.05],[3.65,3.82,-.85],[4.45,3.54,.05],[3.9,3.18,.95],end]
 };
 return routes[normalizeEquipment({exitStyle:style}).exitStyle];
}
export const rearRail={y:3.22,z:-1.32,radius:.026,shuttleY:3.10,shuttleDepth:.22};
export function clearanceToRail(point,rail=rearRail){return Math.hypot(point[1]-rail.y,point[2]-rail.z)-rail.radius}
export function rackModeName(mode){return mode==='order'?'ORDEM DE SORTEIO':'ORGANIZAÇÃO NUMÉRICA'}

// Rounded polyline: straight aligned runs and tangent-continuous elbows.
// Coordinates are shared by the ball animation and the rendered tube.
export function roundedExitSegments(points=exitPoints('serpentine'),bend=.43){
 const segments=[],dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
 const towards=(a,b,d)=>{const l=dist(a,b);return a.map((v,i)=>v+(b[i]-v)*d/l)};
 let cursor=points[0].slice();
 for(let i=1;i<points.length-1;i++){
  const prev=points[i-1],corner=points[i],next=points[i+1],cut=Math.min(bend,dist(prev,corner)*.43,dist(corner,next)*.43);
  const a=towards(corner,prev,cut),b=towards(corner,next,cut);
  segments.push({type:'line',points:[cursor,a]},{type:'elbow',points:[a,corner.slice(),b]});cursor=b;
 }
 segments.push({type:'line',points:[cursor,points.at(-1).slice()]});return segments;
}
export const serpentineOutletGap=.37;

 // Fixed support geometry uses world coordinates; only the receiver scales with ball size.
 export function serpentineReceiver(radius=.17,tubeRadius=.237){
  const k=radius/.17,bottom=exhibitCenter[1]-.26*k,beamTop=2.62,anchorZ=.54,frontZ=exhibitCenter[2];
  const armY=Math.min(beamTop-.065,bottom-.025),postBottom=armY-.0375,postTop=bottom+.012;
  const outlet=exhibitCenter[1]+serpentineOutletGap,lip=exhibitCenter[1]+radius+.085;
  return {bottom,beamTop,anchorZ,frontZ,armY,postBottom,postTop,outlet,lip,tubeRadius};
 }
 export const rackTitleLayout={x:4.39,y:2.56,z:.691,width:2.4,height:.115};
