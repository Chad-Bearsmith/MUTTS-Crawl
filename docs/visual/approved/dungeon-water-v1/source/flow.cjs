// Native water texture synthesis for the three isolated Batch 09 viewers.
// Input is restricted to small, unobstructed water regions in the approved Kiln walls.
const {PNG}=require('pngjs'),fs=require('node:fs'),zlib=require('node:zlib')
const root=process.argv[2]||'../../docs/visual/approved/kiln-09c-v1/art/'
const dir=process.argv[3]||'Batch-09-Water-v1/source/'
const W=process.argv.includes('--study')?768:4160,H=process.argv.includes('--study')?512:2304
const rgb=list=>list.split(' ').map(v=>parseInt(v,16))
const palettes={
 Kiln:rgb('0f1532 112445 12325a 154774 1c608f 2583aa 31a3ce 77cbe8'),
 Belfry:rgb('0b1839 10254b 123762 1c4b76 2e6699 4585b0 65a5cf a5d4e6')
}
const stride=1056
function sample(name){
 const art=PNG.sync.read(fs.readFileSync(root+'/'+name+'.png'))
 if(art.width!==stride||art.height!==352)throw Error('Kiln wall dimensions changed')
 const plane=new Uint8Array(art.width*art.height)
 for(let i=0;i<plane.length;i++){
   const color=art.data.readUInt32BE(4*i)>>>8
   const idx=palettes.Kiln.indexOf(color)
   plane[i]=idx<0?(color===0x24293a||color===0x301522?0:1):Math.min(4,idx)
 }
 return plane
}
const furnace=sample('kiln'),wheel=sample('waterworks')
const shelves=[[furnace,3,54],[furnace,263,346],[furnace,694,850],[furnace,966,983],[wheel,1,59],[wheel,499,526],[wheel,741,767],[wheel,934,985]]
let state=74961
function pick(n){
 state=(Math.imul(state,1664525)+1013904223)>>>0
 return Math.floor(state*n/4294967296)
}
// Overlap neighboring samples on paths of closest color, with no alpha or interpolation.
const pw=64,ph=29,ox=20,oy=10
const cost=new Int32Array(pw*ph),acc=new Int32Array(pw*ph),prev=new Int16Array(pw*ph)
const top=new Int16Array(pw),side=new Int16Array(ph)
function join(len,over,a,b,cut){
 let win=0
 for(let x=0;x<len;x++){
  let best=1e9
  for(let y=0;y<over;y++){
   const i=x*a+y*b
   let from=y
   if(x){
    const j=i-a
    if(y&&acc[j-b]<acc[j])from=y-1
    if(y+1<over&&acc[j+b]<acc[j+(from-y)*b])from=y+1
   }
   const n=cost[i]+(x?acc[i-a+(from-y)*b]:0)
   acc[i]=n;prev[i]=from
   if(n<best){best=n;win=y}
  }
 }
 for(let x=len-1;x>=0;x--){cut[x]=win;win=prev[x*a+win*b]}
}
function quilt(){
 const out=new Uint8Array(W*H)
 for(let y=0;y<H;y+=ph-oy)for(let x=0;x<W;x+=pw-ox){
   const w=Math.min(pw,W-x),h=Math.min(ph,H-y)
   let base,src,dx,best=Infinity
   for(let trial=0;trial<11;trial++){
    const [image,start,end]=shelves[pick(shelves.length)]
    const reverse=pick(2),off=(284+pick(352-ph-284))*stride+start+pick(end-start)+(reverse?pw-1:0)
    const dir=reverse?-1:1
    let score=0
    for(let j=0;j<h;j+=2)for(let i=0;i<(y&&j<oy?w:x?Math.min(ox,w):0);i+=3){
     const d=out[(j+y)*W+x+i]-image[off+j*stride+dir*i]
     score+=Math.abs(d)
    }
    score+=pick(12)
    if(score<best){base=off;src=image;dx=dir;best=score}
   }
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const d=out[(j+y)*W+x+i]-src[base+j*stride+dx*i]
    cost[j*pw+i]=d*d
   }
   if(x)join(h,Math.min(w,ox),pw,1,side)
   if(y)join(w,Math.min(h,oy),1,pw,top)
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    if((y&&j<top[i])||(x&&i<side[j]))continue
    out[(j+y)*W+x+i]=src[base+j*stride+dx*i]
   }
 }
 return out
}
// Larger shadow masses join small wave groups. Keep the curled tips on native rows.
function shadeWater(water,site){
 const back=water.slice()
 const seed=site==='Kiln'?1691:4339
 const hash=(x,y)=>{
   let a=Math.imul(x,439061)+Math.imul(y,109129)+seed
   a=Math.imul(a^(a>>>16),0x7feb352d)
   a=Math.imul(a^(a>>>15),0x846ca68b)
   return ((a^(a>>>16))>>>0)/4294967296
 }
 function wave(x,y,w,h){
   const u=Math.floor(x/w),v=Math.floor(y/h),a=x/w-u,b=y/h-v
   return (1-b)*((1-a)*hash(u,v)+a*hash(u+1,v))+b*((1-a)*hash(u,v+1)+a*hash(u+1,v+1))
 }
 for(let y=0;y<H;y++){
   const push=8*Math.sin(y*.16)+4*Math.cos(y*.07)
   for(let x=0;x<W;x++){
    const p=y*W+x
    const key=back[p]
    let value=key
    if(x&&x<W-1&&back[p-1]===back[p+1]&&back[p+1]!==key)value=back[p+1]
    const intensity=wave(x+push,y,124,62)*.8+wave(x+push,y,67,19)*.4+wave(x,y,23,4)*.26
    const rank=intensity-.77
    if(rank<-.18&&value>0)value--
    if(rank<-.33&&value>1)value--
    if(rank>.182&&value>0)value++
    if(rank>.335&&value>1)value++
    if(rank>.435&&value>=4)value++
    water[p]=Math.min(value,6)
   }
 }
}
function write(name,data){
 // Four-bit indexed, lossless PNG. One native image covers the whole floor.
 const pal=palettes[name], head=Buffer.alloc(13),colors=Buffer.alloc(pal.length*3)
 head.writeUInt32BE(W,0);head.writeUInt32BE(H,4);head[8]=4;head[9]=3
 pal.forEach((col,i)=>colors.writeUIntBE(col,i*3,3))
 const buffer=Buffer.alloc((W/2+1)*H)
 for(let y=0;y<H;y++)for(let u=0;u<W/2;u++){
   const k=y*W+u*2
   buffer[y*(W/2+1)+1+u]=(data[k]<<4)|data[k+1]
 }
 const chunk=(id,body)=>{
   const part=Buffer.alloc(body.length+12)
   part.writeUInt32BE(body.length);part.write(id,4);body.copy(part,8)
   part.writeUInt32BE(zlib.crc32(part.subarray(4,-4)),part.length-4)
   return part
 }
 const bytes=Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',head),
    chunk('PLTE',colors),chunk('IDAT',zlib.deflateSync(buffer,{level:9})),chunk('IEND',Buffer.alloc(0))])
 fs.writeFileSync(dir+name+'.png',bytes)
}
for(const id of ['Belfry','Kiln']){
 state=id==='Kiln'?74961:64213
 const water=quilt()
 shadeWater(water,id)
 write(id,water)
}
