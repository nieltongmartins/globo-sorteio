// Visual parameters only: do not change sphere physics or selection.
export const groupColors=['#2479d6','#d63240','#159b67','#d3a229','#8054d0'];
export const softColors=['#5595cd','#cf626a','#54a88a','#c9a65a','#9b80c9'];
export const whiteBall='#f5f5f2';
export function normalizeBallStyle(style){return ['classic','color','white-color','white-black'].includes(style)?style:'color'}
export function isWhiteBall(style){return style==='white-color'||style==='white-black'}
export function ballGroupColor(n,style='color',total=75,palette=[]){const i=Math.min(4,Math.floor((n-1)/(total/5)));return palette[i]|| (style==='classic'?softColors:groupColors)[i]}
export function ballColor(n,style='color',total=75,palette=[]){return isWhiteBall(style)?whiteBall:ballGroupColor(n,style,total,palette)}
// Darken the chosen group color just enough to remain legible on white.
export function ballInk(n,style='color',total=75,palette=[]){
 if(style!=='white-color')return '#101820';
 const color=ballGroupColor(n,'color',total,palette);
 const safe=/^#[0-9a-f]{6}$/i.test(color)?color:ballGroupColor(n,'color',total);
 const rgb=[1,3,5].map(i=>parseInt(safe.slice(i,i+2),16));
 const lum=arr=>arr.map(x=>{const v=x/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
 // Contrast >= 4.5:1 against the actual off-white ball pigment.
 while(lum(rgb)>(lum([245,245,242])+.05)/4.5-.05)for(let i=0;i<3;i++)rgb[i]=Math.floor(rgb[i]*.94);
 return '#'+rgb.map(x=>x.toString(16).padStart(2,'0')).join('');
}
export function textureSize(quality,featured=false){return featured?1024:quality==='light'?256:512}
export function renderScale(dpr,width,height,quality){const cap=quality==='light'?1:2;return Math.max(1,Math.min(dpr||1,cap,Math.sqrt(1600000/Math.max(1,width*height))))}
export function exhibitDistance(aspect,fov){const t=Math.tan(fov*Math.PI/360);return Math.max(1.35,.62/(2*t),.62/(2*t*Math.max(.1,aspect)))}
export function studioFov(aspect){return aspect<1?Math.min(78,Math.max(53,2*Math.atan(Math.tan(39*Math.PI/360)/aspect)*180/Math.PI)):39}
export function cameraFov(aspect,phase){return phase?.startsWith('exhibit_')?24:phase?.startsWith('rack_')?30:studioFov(aspect)}

// The upper TV badge identifies a ball currently in the exhibitor only.
// Confirmed balls remain in the separate recent-history display.
export function exhibitBadgeNumber(phase,pending){return phase?.startsWith('exhibit_')?pending?.n??null:null}

// Canvas face: pigment covers the entire sphere, with a smaller white label.
export function paintBallFace(ctx,n,style,size,total=75,palette=[]){
 ctx.save();ctx.scale(size/256,size/256);
 ctx.fillStyle=ballColor(n,style,total,palette);ctx.fillRect(0,0,256,256);
 if(!isWhiteBall(style)){ctx.fillStyle='#f1f2ed';ctx.beginPath();ctx.arc(128,128,92,0,Math.PI*2);ctx.fill()}
 ctx.fillStyle=ballInk(n,style,total,palette);ctx.textAlign='center';ctx.textBaseline='alphabetic';
 if(total===75){ctx.font='900 56px Arial';ctx.fillText('BINGO'[Math.floor((n-1)/15)],128,94,82)}
 ctx.font='900 115px Arial';ctx.fillText(String(n).padStart(2,'0'),128,total===90?170:179,136);
 ctx.restore();
}
export const pigmentShader=`
 float pigmentLuma = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
 float lightLuma = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722));
 // Preserve the pigment hue: light can shade the ball, but cannot bleach it.
 float pigmentShade = clamp(lightLuma / max(pigmentLuma, 0.001), 0.45, 0.94);
 outgoingLight = diffuseColor.rgb * pigmentShade;
 #include <opaque_fragment>
`;

