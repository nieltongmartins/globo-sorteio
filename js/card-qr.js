// QR Code Model 2, byte mode, error correction L, mask 0, versions 2, 4, 5 and 6.
// Version 6-L interleaves two equal Reed-Solomon blocks.
const multiply=(a,b)=>{let v=0;for(;b;b>>>=1){if(b&1)v^=a;a=(a<<1)^((a&128)?0x11d:0)}return v};
function ecc(data,count){
 let poly=[1],root=1;
 for(let i=0;i<count;i++){const next=Array(poly.length+1).fill(0);poly.forEach((v,j)=>{next[j]^=v;next[j+1]^=multiply(v,root)});poly=next;root=multiply(root,2)}
 const buf=[...data,...Array(count).fill(0)];
 for(let i=0;i<data.length;i++){const v=buf[i];if(v)poly.forEach((p,j)=>buf[i+j]^=multiply(p,v))}
 return buf.slice(data.length);
}
export function qrMatrix(value){
 const bytes=new TextEncoder().encode(value),v=bytes.length<=32?2:bytes.length<=78?4:bytes.length<=106?5:6,k=({2:34,4:80,5:108,6:136})[v],e=({2:10,4:20,5:26,6:18})[v],n=17+4*v;
 if(bytes.length>134)throw Error('Código da cartela muito longo para QR');
 const bits=[],append=(x,len)=>{for(let i=len-1;i>=0;i--)bits.push((x>>>i)&1)};
 append(4,4);append(bytes.length,8);bytes.forEach(x=>append(x,8));append(0,Math.min(4,k*8-bits.length));while(bits.length%8)bits.push(0);
 const data=[];for(let i=0;i<bits.length;i+=8)data.push(bits.slice(i,i+8).reduce((a,b)=>a*2+b,0));
 for(let i=0;data.length<k;i++)data.push(i%2?0x11:0xec);
 const blocks=v===6?[data.slice(0,68),data.slice(68)]:[data],checks=blocks.map(b=>ecc(b,e));const words=[];for(let i=0;i<blocks[0].length;i++)for(const b of blocks)words.push(b[i]);for(let i=0;i<e;i++)for(const b of checks)words.push(b[i]);const m=Array.from({length:n},()=>Array(n).fill(null)),set=(x,y,b)=>{if(x>=0&&x<n&&y>=0&&y<n)m[y][x]=Number(!!b)};
 for(let i=0;i<n;i++){set(6,i,i%2===0);set(i,6,i%2===0)}
 for(const [x,y] of [[3,3],[n-4,3],[3,n-4]])for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const d=Math.max(Math.abs(dx),Math.abs(dy));set(x+dx,y+dy,d!==2&&d!==4)}
 for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(n-7+dx,n-7+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1);
 const format=0x77c4; // L, mask 0 (BCH encoded and XOR masked).
 const f=i=>(format>>>i)&1;
 for(let i=0;i<6;i++)set(8,i,f(i));set(8,7,f(6));set(8,8,f(7));set(7,8,f(8));
 for(let i=9;i<15;i++)set(14-i,8,f(i));
 for(let i=0;i<8;i++)set(n-1-i,8,f(i));for(let i=8;i<15;i++)set(8,n-15+i,f(i));set(8,n-8,1);
 let pos=0,up=true;
 for(let right=n-1;right>=1;right-=2){if(right===6)right=5;for(let j=0;j<n;j++){const y=up?n-1-j:j;for(let x=right;x>=right-1;x--){if(m[y][x]!==null)continue;const bit=pos<words.length*8?(words[pos>>>3]>>>(7-pos%8))&1:0;set(x,y,bit^Number((x+y)%2===0));pos++}}up=!up}
 return m;
}
export function qrCanvas(id,size){
 const m=qrMatrix(id),n=m.length,c=document.createElement('canvas'),scale=4;c.width=c.height=(n+8)*scale;c.className='ticket-qr';c.style.width=c.style.height=size+'mm';c.setAttribute('role','img');c.setAttribute('aria-label','QR Code: '+id);
 const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#000';m.forEach((row,y)=>row.forEach((b,x)=>{if(b)ctx.fillRect((x+4)*scale,(y+4)*scale,scale,scale)}));return c;
}
