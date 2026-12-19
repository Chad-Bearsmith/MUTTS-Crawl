
// Place complete bracketed Tags on measured rows. Overflow pages retain original indices.
function studyTags({state,item,button,measure,y,rows,prefix='tag'}) {
 const widths=item.labels.map(label=>Math.min(700,Math.max(66,measure('['+label+']')+32)))
 function pages(w) {
   const result=[[]]
   let row=0,x=0
   widths.forEach((v,j)=>{
     const width=Math.min(v,w)
     if(x+width>w){row++;x=0}
     if(row===rows){result.push([]);row=0}
     result.at(-1).push({x,row,width,j})
     x+=width+8
   })
   return result
 }
 const many=pages(700).length>1,sections=pages(many?578:700)
 const index=(state.tagSet===item.name?(state.tagWindow||0):0)%sections.length
 if(many){
  const next=(index+1)%sections.length
  button(720,y,112,48,'More '+(index+1)+'/'+sections.length,'moretags'+next)
 }
 for(const a of sections[index])button(132+a.x,y+50*a.row,a.width,46,'['+item.labels[a.j]+']',prefix+a.j)
 state.tagSet=item.name
 state.tagWindow=index
}


// Native geometry is never rounded in CSS units.
const layout=(()=>{
 function short(input,max,width){
   let s=String(input)
   if(width(s)<=max)return s
   while(s&&width(s+'...')>max)s=s.slice(0,-1)
   return s.trimEnd()+'...'
 }
 function slice(index,length,capacity){
   const pages=Math.max(1,Math.ceil(length/capacity))
   const page=Math.min(Math.max(0,index||0),pages-1)
   return {pages,page,start:page*capacity,end:Math.min(length,(page+1)*capacity)}
 }
 // Use only the unclaimed gutter around a visible control.
 function touch(boxes){
   for(const a of boxes) for(const [p,d,other,span,total] of [['y','h','x','w',540],['x','w','y','h',960]]){
     if(a[d]>=48)continue
     let lo=0,hi=total
     for(const b of boxes)if(b!==a&&a[other]<b[other]+b[span]&&b[other]<a[other]+a[span]){
       if(b[p]+b[d]<=a[p])lo=Math.max(lo,b[p]+b[d])
       if(b[p]>=a[p]+a[d])hi=Math.min(hi,b[p])
     }
     const size=Math.min(48,hi-lo)
     if(size>a[d]){a[p]=Math.min(Math.max(lo,Math.floor(a[p]+(a[d]-size)/2)),hi-size);a[d]=size}
   }
   return boxes
 }
 function balance(amount,measure,max){
   if(measure(amount+' Wealth')<=max)return amount+' Wealth'
   return String(amount)+' W'
 }
 function band(r,text,measure,y,state,amount,foreground,gold,tint,base){
   const label=state.defeated?'Defeated':state.damage?'Wounded':'Not Wounded'
   r(696,y,248,28,'#170f22',3)
   r(698,y+2,244,24,base,2)
   r(698,y+2,132,24,tint,2)
   text(label,763,y+6,foreground,false,.5,2,124)
   text(balance(amount,measure,106),938,y+6,gold,false,1,2,106)
 }
 return {short,slice,touch,balance,band}
})()
function allowFullFrame(){
 const d=devicePixelRatio
 const k=Math.floor(Math.min(innerWidth*d/960,innerHeight*d/540)+1e-5)
 const controls=innerHeight<=500?30:74
 document.body.classList.toggle('tight',innerWidth>innerHeight&&k>=1&&innerHeight-540*k/d<controls-.001)
}
allowFullFrame()
window.addEventListener('resize',allowFullFrame)
document.addEventListener('DOMContentLoaded',()=>{
 const c=document.querySelector('canvas[tabindex]')
 if(!c)return
 function resume(){
   if(!c.hidden && document.activeElement===document.body && !document.querySelector('dialog[open]')) c.focus({preventScroll:true})
 }
 new MutationObserver(resume).observe(c,{attributes:true,attributeFilter:['hidden']})
 resume()
})
window.addEventListener('keydown',event=>{
 const c=document.querySelector('canvas')
 if(c?.hidden||c?.closest('[hidden]')||innerWidth<=innerHeight){
   if(!event.target.matches('input, textarea, select'))event.stopImmediatePropagation()
 }
 if(event.repeat&&[' ','Enter'].includes(event.key)&&!event.target.matches('input, textarea, select'))event.stopImmediatePropagation()
},true)
for(const evt of ['click','change'])document.addEventListener(evt,e=>{
 if(!e.target.closest('nav,header')||!e.target.matches(evt==='click'?'button':'select'))return
 requestAnimationFrame(()=>{
   if(document.querySelector('dialog[open]'))return
   const c=document.querySelector('canvas')
   if(c&&c.getBoundingClientRect().width){c.tabIndex=0;c.focus({preventScroll:true})}
 })
})
