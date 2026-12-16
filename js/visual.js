// Visual parameters only: do not change sphere physics or selection.
export const groupColors=['#2479d6','#d63240','#159b67','#d3a229','#8054d0'];
export const softColors=['#5595cd','#cf626a','#54a88a','#c9a65a','#9b80c9'];
export function ballColor(n,style='color'){const i=Math.floor((n-1)/15);return (style==='classic'?softColors:groupColors)[i]}
export function textureSize(quality,featured=false){return featured?1024:quality==='light'?256:512}
export function renderScale(dpr,width,height,quality){const cap=quality==='light'?1:2;return Math.max(1,Math.min(dpr||1,cap,Math.sqrt(1600000/Math.max(1,width*height))))}
export function exhibitDistance(aspect,fov){const t=Math.tan(fov*Math.PI/360);return Math.max(1.35,.62/(2*t),.62/(2*t*Math.max(.1,aspect)))}
export function studioFov(aspect){return aspect<1?Math.min(78,Math.max(53,2*Math.atan(Math.tan(39*Math.PI/360)/aspect)*180/Math.PI)):39}
export function cameraFov(aspect,phase){return phase?.startsWith('exhibit_')?24:phase?.startsWith('rack_')?30:studioFov(aspect)}
