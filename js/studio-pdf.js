import {paperSize,pageCard,cardPaletteIndex} from './cards-model.js?v=2.0.0';
import {qrMatrix} from './card-qr.js?v=1.16.0';
import {cardRegistrationUrl} from './buyer-store.js?v=2.0.0';
const enc=new TextEncoder(),bytes=s=>enc.encode(s);
// Self-contained PDF 1.4 with JPEG image XObjects, real millimetre page size.
export function buildPdf(pages,w,h){
 if(!pages.length)throw Error('Nenhuma página para exportar.');
 const chunks=[],offsets=[0];let offset=0;const add=x=>{const b=typeof x==='string'?bytes(x):x;chunks.push(b);offset+=b.length};
 const obj=(i,content)=>{offsets[i]=offset;add(i+' 0 obj\n');for(const x of content)add(x);add('\nendobj\n')};
 add('%PDF-1.4\n');obj(1,['<< /Type /Catalog /Pages 2 0 R >>']);obj(2,['<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>']);
 const pw=(w*72/25.4).toFixed(3),ph=(h*72/25.4).toFixed(3);
 pages.forEach((p,i)=>{const n=3+i*3,draw='q '+pw+' 0 0 '+ph+' 0 0 cm /Im0 Do Q\n';obj(n,['<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+pw+' '+ph+'] /Resources << /XObject << /Im0 '+(n+1)+' 0 R >> >> /Contents '+(n+2)+' 0 R >>']);obj(n+1,['<< /Type /XObject /Subtype /Image /Width '+p.width+' /Height '+p.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+p.jpeg.length+' >>\nstream\n',p.jpeg,'\nendstream']);obj(n+2,['<< /Length '+bytes(draw).length+' >>\nstream\n',draw,'endstream'])});
 const xref=offset;add('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');for(const n of offsets.slice(1))add(String(n).padStart(10,'0')+' 00000 n \n');add('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');return new Blob(chunks,{type:'application/pdf'});
}
const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
function rect(c,x,y,w,h,r=0,fill,stroke,width=0,shape='square'){
 if(w<=0||h<=0)return;c.beginPath();r=Math.max(0,Math.min(r,w/2,h/2));
 if(shape==='circle'){c.ellipse(x+w/2,y+h/2,w/2,h/2,0,0,Math.PI*2)}else if(shape==='hex'){[[.5,0],[1,.25],[1,.75],[.5,1],[0,.75],[0,.25]].forEach(([a,b],i)=>i?c.lineTo(x+a*w,y+b*h):c.moveTo(x+a*w,y+b*h));c.closePath()}else if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);
 if(fill){c.fillStyle=fill;c.fill()}if(stroke&&width){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function text(c,value,x,y,size,color,font='Arial',weight=700,max=100,align='center'){c.font=weight+' '+Math.max(.6,size)+'px '+font;c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(String(value),x,y,Math.max(.1,max))}
function qr(c,value,x,y,size){const m=qrMatrix(value),unit=size/(m.length+8);c.fillStyle='white';c.fillRect(x,y,size,size);c.fillStyle='black';m.forEach((row,i)=>row.forEach((v,j)=>{if(v)c.fillRect(x+(j+4)*unit,y+(i+4)*unit,unit+.015,unit+.015)}))}
async function loadImages(p){const srcs=new Set();for(const s of [p.style,...p.slots.map(o=>o.style).filter(Boolean)])for(const k of ['logo','image','centerImage'])if(s[k])srcs.add(s[k]);for(const o of p.layers)if(o.src)srcs.add(o.src);const map=new Map();await Promise.all([...srcs].map(async src=>{const i=new Image();i.src=src;await i.decode();map.set(src,i)}));return map}
function image(c,img,x,y,w,h,fit='contain'){if(!img||w<=0||h<=0)return;if(fit==='fill'){c.drawImage(img,x,y,w,h);return}const scale=(fit==='cover'?Math.max:Math.min)(w/img.naturalWidth,h/img.naturalHeight),iw=img.naturalWidth*scale,ih=img.naturalHeight*scale;c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.drawImage(img,x+(w-iw)/2,y+(h-ih)/2,iw,ih);c.restore()}
function drawCard(c,p,o,card,images){
 const s=o.style||p.style,w=o.w,h=o.h,cols=p.batch.mode===75?5:9,rows=p.batch.mode===75?5:3,pad=s.padding+s.borderWidth/2,gap=s.gap,base=Math.max(.6,Math.min((w-2*pad)/cols,(h-2*pad)/(rows+(p.batch.mode===75&&s.header?1:0)+1))),ns=s.numberSize||base*.66,ts=s.titleSize||Math.max(.8,base*.28),hs=s.headerSize||base*.65,fs=s.footerSize||Math.max(.7,base*.25);
 c.save();c.beginPath();c.rect(0,0,w,h);c.clip();const payload=s.qrPayload==='registration'?cardRegistrationUrl(card.id):card.id;
 c.save();c.globalAlpha*=s.opacity/100;rect(c,0,0,w,h,s.radius,s.background);c.restore();if(s.image){c.save();c.globalAlpha*=s.imageOpacity/100;image(c,images.get(s.image),0,0,w,h,'cover');c.restore()}
 rect(c,s.borderWidth/2,s.borderWidth/2,w-s.borderWidth,h-s.borderWidth,s.radius,null,s.border,s.borderWidth);let y=pad,usable=w-pad*2,cw=(usable-gap*(cols-1))/cols;const showHead=s.showTitle||s.showId||s.showNumber||s.showQR||s.logo,qsize=s.showQR?Math.min(s.qrSize,w*.28,h*.23):0,headH=showHead?Math.max(ts*1.5+(s.subtitle?fs:0),fs*(s.showNumber&&s.showId?2.4:1.2),qsize):0;
 if(showHead){const logoW=s.logo?Math.min(usable*.18,ts*2.5):0;if(s.logo)image(c,images.get(s.logo),pad,y,logoW,headH);let right=w-pad-qsize-(qsize?1:0),idW=(s.showNumber||s.showId)?usable*.40:0;if(s.showQR)qr(c,payload,w-pad-qsize,y,qsize);if(s.showTitle){text(c,s.title,pad+logoW,y+ts*.55,ts,s.titleColor,s.font,900,right-pad-logoW-idW,'left');if(s.subtitle)text(c,s.subtitle,pad+logoW,y+ts*1.4,fs,s.titleColor,s.font,500,right-pad-logoW-idW,'left')}if(s.showNumber)text(c,'Nº '+String(card.number).padStart(5,'0'),right,y+fs*.6,fs,s.titleColor,s.font,700,idW,'right');if(s.showId)text(c,card.id,right,y+fs*(s.showNumber?1.8:.6),fs,s.titleColor,s.font,500,idW,'right');y+=headH+gap}
 if(p.batch.mode===75&&s.header){const hh=hs*1.1+.9;[...'BINGO'].forEach((v,i)=>{const ov=s.cellOverrides['h'+i],x=pad+i*(cw+gap);rect(c,x,y,cw,hh,s.cellRadius,ov?.bg||s.palette[i],s.cellBorder,s.cellBorderWidth);text(c,v,x+cw/2,y+hh/2,hs,ov?.text||s.headerText,s.font,900,cw*.95)});y+=hh+gap}
 const footer=s.showFooter?fs*1.5+gap:0,ch=(h-pad-y-footer-gap*(rows-1))/rows;
 if(cw<=0||ch<=0){c.restore();return}
 card.cells.forEach((v,i)=>{const x=pad+i%cols*(cw+gap),yy=y+Math.floor(i/cols)*(ch+gap),free=v===null&&p.batch.mode===75,empty=v===null&&!free,ov=s.cellOverrides[String(i)],bg=ov?.bg||(free?s.background:mix(s.background,s.palette[cardPaletteIndex(p.batch.mode,v,i,s.paletteMode)]||s.background,s.colorOpacity/100));let rw=cw,rh=ch,xx=x,yyy=yy;const shape=free||empty?'square':s.shape;if(['circle','hex'].includes(shape)){rw=rh=Math.min(cw,ch);xx+=(cw-rw)/2;yyy+=(ch-rh)/2}
 if(!free||s.centerGrid)rect(c,xx,yyy,rw,rh,shape==='pill'?rh/2:s.cellRadius,empty||s.model==='plain'?null:bg,s.cellBorder,s.model==='plain'&&!free?0:s.cellBorderWidth,shape);
 if(v!==null)text(c,s.numberFormat==='two'?String(v).padStart(2,'0'):v,x+cw/2,yy+ch/2,Math.min(ns,ch*.9),ov?.text||s.text,s.font,s.weight,cw*.93);
 if(free){const size=Math.min(cw,ch)*s.centerSize/100,cx=x+cw/2,cy=yy+ch/2;if(s.centerMode==='qr')qr(c,payload,cx-size/2,cy-size/2,size);else if(s.centerMode==='image')image(c,images.get(s.centerImage),cx-size/2,cy-size/2,size,size);else if(s.centerMode!=='blank'){if(s.centerOutline)rect(c,cx-size/2,cy-size/2,size,size,size/2,null,s.centerColor,.2,'circle');text(c,s.centerMode==='text'?s.centerText:s.centerMode==='clover3'?'♣':'✿',cx,cy,size*.65,s.centerColor,s.font,700,size*.85)}}
 });if(s.showFooter)text(c,s.footer,w/2,h-pad-fs*.65,fs,s.titleColor,s.font,500,usable);c.restore();
}
function drawObject(c,p,o,card,images){
 if(o.kind==='card'&&!card)return;c.save();c.translate(o.x+o.w/2,o.y+o.h/2);c.rotate(o.rotation*Math.PI/180);c.translate(-o.w/2,-o.h/2);c.globalAlpha*=o.alpha/100;
 if(o.kind==='card'){drawCard(c,p,o,card,images);if(p.paper.cut){c.setLineDash([1,1]);rect(c,0,0,o.w,o.h,0,null,'#777777',.15)}}
 if(o.kind==='image')image(c,images.get(o.src),0,0,o.w,o.h,o.fit);
 if(o.kind==='text'){const x=o.align==='left'?0:o.align==='right'?o.w:o.w/2,lines=o.text.split('\n');lines.forEach((v,i)=>text(c,v,x,o.h/2+(i-(lines.length-1)/2)*o.size*1.1,o.size,o.color,o.font,o.weight,o.w,o.align))}
 if(o.kind==='shape'){let fill=o.fill;if(o.gradient){fill=c.createLinearGradient(0,0,o.w,o.h);fill.addColorStop(0,o.fill);fill.addColorStop(1,o.fill2||'#ffffff')}if(o.shadow){c.shadowColor='#0005';c.shadowBlur=o.shadow*5;c.shadowOffsetY=o.shadow*2}rect(c,0,o.shape==='line'?o.h/2:0,o.w,o.shape==='line'?1:o.h,o.radius,fill,null,0,o.shape==='ellipse'?'circle':'square')}
 c.restore();
}
export async function exportStudioPdf(p,start,end,options={}){
 const {w,h}=paperSize(p.paper);if(end-start+1>20)throw Error('Exporte no máximo 20 folhas por vez para evitar sobrecarga.');
 const images=await loadImages(p),pages=[],canvas=document.createElement('canvas'),scale=Math.min(300/25.4,Math.sqrt(12000000/(w*h)),8192/Math.max(w,h));canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);const c=canvas.getContext('2d');if(!c)throw Error('Canvas indisponível.');
 async function add(){const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.98));if(!blob)throw Error('Falha ao renderizar PDF');pages.push({width:canvas.width,height:canvas.height,jpeg:new Uint8Array(await blob.arrayBuffer())})}
 for(let i=start;i<=end;i++){c.setTransform(scale,0,0,scale,0,0);c.fillStyle=p.paper.background;c.fillRect(0,0,w,h);for(const o of p.layers.filter(o=>o.behind))drawObject(c,p,o,null,images);p.slots.forEach((o,j)=>{const card=pageCard(p,i,j);if(!options.cardId||card?.id===options.cardId)drawObject(c,p,o,card,images)});for(const o of p.layers.filter(o=>!o.behind))drawObject(c,p,o,null,images);if(options.numbering)text(c,(i+1),w-3,h-2.5,2.8,'#333333','Arial',400,20,'right');await add();if(options.duplex){c.fillStyle='#ffffff';c.fillRect(0,0,w,h);const lines=(options.backText||p.name).split('\n');lines.forEach((s,j)=>text(c,s,w/2,h/2+(j-(lines.length-1)/2)*6,5,'#111111','Arial',400,w-24));await add()}}
 return buildPdf(pages,w,h);
}
