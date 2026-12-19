// Reuse the town Party view for travel. The exploration model supplies only allied data.
// The review samples have fixed casts. Never expose enemy catalogs through this viewer.
function explorerParty(screen,travel,ruleText,files,fonts,partyView,theme){
 const art={},identity={model:'Rowan'},players=new Map()
 let s,view,bag
 const ready=Promise.all(Object.entries(files).map(async ([k,v])=>{
  const a=new Image()
  a.src=v;await a.decode();art[k]=a
  if(k==='hero')players.set('Rowan',{stance:a,portraitOrigin:portraits.sourceGridOrigins.Rowan})
 }))
 function reset(){
   s={i:0,source:0,example:0,holder:0,tab:'Skills',page:0,scroll:0,step:'party',skill:0,tag:0}
   bag={members:[],wealth:0}
   view=partyView(art,fonts,[{states:[bag]}],screen,Number(travel),players,identity,theme)
 }
 function act(key){
   const n=Number(key.replace(/\D/g,''))
   const go=(i,tab='Skills')=>Object.assign(s,{step:'party',page:0,i,tab})
   if(key.startsWith('moretags'))s.tagWindow=n;else if(key==='back'||key==='return'){
     if(s.step==='party')return openPanel('walk')
     s.step=s.step==='tag'&&key==='back'?'skill':'party'
   }else if(key==='close')s.step='party'
   else if(key==='skills')go(s.i)
   else if(key==='owner')go(bag.members.findIndex(a=>a.items.some(x=>x.type==='Equipment')),'Equipment')
   else if(key.startsWith('tab'))go(s.i,['Skills','Equipment','Flaws'][n])
   else if(key.startsWith('pick'))go(n,s.tab)
   else if(key.startsWith('view'))go(n)
   else if(key.startsWith('roster')){
    const t=Math.ceil(bag.members.length/4)
    go(4*((Math.floor(s.i/4)+t+(key==='rosterNext'?1:-1))%t))
   }else if(['next','prev'].includes(key))s.page+=key==='next'?1:-1
   else if(key==='up'||key==='down')s.scroll+=key==='up'?-1:1
   else if(key.startsWith('tag')||key.startsWith('inline')){
     if(key.startsWith('inline')){s.source=s.i;s.skill=bag.members[s.i].items.findIndex(q=>q.type===s.tab)}
     Object.assign(s,{tag:n,scroll:0,step:'tag'})
   }else{
     s.source=key==='root'?0:s.i
     const items=bag.members[s.source].items
     s.skill=key==='root'?items.findIndex(q=>q.name===bag.members[s.i].name):key==='details'?items.findIndex(q=>q.type==='Equipment'):n
     if(s.skill<0)return
     s.step='skill'
   }
   if(travel)travelFocus=-1;else selected=-1
   redraw()
 }
 function draw(){
   if(!view)reset()
   bag.wealth=w.wealth
   bag.members=travel?travelBuild.map((u,i)=>i?u:{...u,damage:w.damage,threshold:w.threshold,defeated:false}):j.party.field.filter(u=>u.allied!==false).map(u=>({
     id:u.id,name:playerName(u),damage:u.damage,threshold:u.threshold,defeated:u.defeated,
     items:u.catalog.map(({purchase:q,uses})=>{
      const labels=q.labels||[],limit=q.bindings.find(t=>t.id==='restriction.uses')?.n
      const type=q.fn==='Flaw'?'Flaws':q.fn==='Universal'?'Universal':labels.includes('Transferable')?'Equipment':'Skills'
      return {
       type,name:q.displayName||q.name,labels,bp:q.points,fn:q.fn,total:q.total,mag:q.magnitude,threshold:u.threshold,
       retain:Math.ceil((q.total||0)/10),remaining:limit==null?null:limit-(uses?.count||0),
       marked:j.party.marks.some(t=>t.name===q.name&&(!t.independent||t.independent===u.body?.name)),
       rule:q.bindings.map((t,k)=>ruleText[t.id]||labels[k])
      }
     })
   }))
   view.drawUI(s)
   liveButtons=view.getHits().map(t=>({label:t.label,key:t.key,x:(t.x-680)/2,y:t.y/2,width:t.w/2,height:t.h/2,fn:()=>act(t.key)}))
 }
 return {ready,reset,draw,act}
}
