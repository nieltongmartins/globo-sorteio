// Coordinates are in the physics frame; the renderer applies its world X offset.
export const outletRadius=.26;
export const lowerOutlet=id=>id===3||id===5;
export function outletLayout({setId:id,R,r,cy,floor}){
 if(lowerOutlet(id)){
  let x=id===3?-.66:0,z=id===3?.57:.86;
  const rim=Math.sqrt(Math.max(0,R*R-(cy-floor)**2));
  const scale=Math.min(1,(rim-outletRadius-.035)/Math.hypot(x,z));x*=scale;z*=scale;
  return {capture:[x,floor+r+.012,z],mouth:[x,floor,z],normal:[0,-1,0],lower:true};
 }
 const direction=({2:[.91,-.164,.34],4:[.89,.319,.24],6:[.59,-.469,.58]})[id];
 if(!direction)return null;
 const len=Math.hypot(...direction),normal=direction.map(v=>v/len);
 const point=radius=>normal.map((v,i)=>v*radius+(i===1?cy:0));
 return {capture:point(R-r-.025),mouth:point(Math.sqrt(R*R-outletRadius*outletRadius)),normal,lower:false};
}
// A ball must clear the gate with its trailing edge before it can close.
export function gateOccupied(track,clearance){
 if(!track||track.controller.confirmed)return false;
 const c=track.controller;
 return c.name==='entry'||(c.name==='lift'&&c.progress*track.curves.lift.getLength()<clearance);
}

// Smooth closing over the next section of pipe instead of snapping shut.
export function transportGateOpening(track,clearance,closingDistance=.35){
 if(gateOccupied(track,clearance))return 1;
 if(!track||track.controller.confirmed||track.controller.name!=='lift')return 0;
 const distance=track.controller.progress*track.curves.lift.getLength();
 const x=Math.max(0,Math.min(1,(distance-clearance)/closingDistance));
 return 1-x*x*(3-2*x);
}
