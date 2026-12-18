// Manual draws never invoke the pneumatic simulator or its random selection.
export function toggleManualNumber(drawn,number,total,limit=total,{paused=false,ended=false}={}){
 if(!Number.isInteger(number)||number<1||number>total||ended)return null;
 const remove=drawn.includes(number);
 if(!remove&&(paused||drawn.length>=limit))return null;
 return {drawn:remove?drawn.filter(n=>n!==number):[...drawn,number],number,removed:remove};
}
export function applyManualNumber(sim,number,limit,flags){
 const change=toggleManualNumber(sim.drawn,number,sim.total,limit,flags);
 if(!change)return null;
 sim.drawn=change.drawn;const ball=sim.balls.find(b=>b.n===number);
 if(ball)ball.state=change.removed?'globe':'stored';
 sim.status=sim.drawn.length===sim.total?'complete':'idle';return change;
}
// Interface used by the normal operator controls without WebGL. No physics,
// transport, camera or graphics is run while this adapter is active.
export class ManualStudio{
 constructor(sim,dimensions){this.sim=sim;this.dimensions=dimensions;this.palette=[];this.rackMode='number';this.follow=false;this.testTracks=[];this.transport=null;this.returning=null;this.orbit={enabled:false};this.shuttle={position:{x:2.92}}}
 setPalette(v){this.palette=v}
 setRackMode(v){this.rackMode=v}
 setDimensions(v){this.dimensions=v}
 setCinema(v){this.follow=!!v.enabled}
 setCamera(){}
 setCameraSettings(){}
 setEquipment(){}
 setTheme(){}
 setStyle(){}
 setQuality(){}
 setFlow(){}
 clearPresentation(){}
 sync(){}
 render(){}
}
