const el=id=>document.getElementById(id),screen=el('screen'),c=screen.getContext('2d'),off=document.createElement('canvas'),context=off.getContext('2d')
off.width=340;off.height=270
const scheme=Object.assign(site,portraits.panelPalette(site.slug)),dirs=[[0,-1],[1,0],[0,1],[-1,0]],count=4
c.imageSmoothingEnabled=false
let ui,j,b,f,m,w,terrain,graph,plan,mode,pos,liveButtons=[],stamps=[],queue=[],mirror,ox,oy,step,held,raf=0,showFeet=false
let seen,alpha={},scenario,ware=0
const worlds=new Map()
const descend=['!key','!down']
function demoParty(seed=65){
 const build=engine.journey(3,0).party.build
 function add(name,required,points=100){
  build.skills.push(engine.generateSkill(0,{name,points,required,context:{boons:['Hidden']}}))
 }
 add('Silver Spring',['function.action','effect.recover','range.self',{id:'restriction.charges',n:2}])
 add('Kindle',['function.action','effect.recover','range.any','restriction.others','restriction.if-wounded'],150)
 add('Dawn Bloom',['function.passive','boon.regenerate','unique.activated',{id:'restriction.x-activation',x:{id:'restriction.draining-n',n:5}}])
 const s=engine.party(build,seed)
 s.field[0].damage=seed===43?s.field[0].threshold-1:94
 s.field[1].damage=39
 s.wealth+=13
 return s
}

// Review fixtures use real floor states and the same Recovery and Defeat setup as tests/downtime.test.ts.
const kiln=site.label==='Sunken Kiln',seed=kiln?9446:5334
const scenic=kiln?'furnace':'window'
const afterClear=[...descend,'!key','!relic']
const baseCamp=[seed,scenic,()=>equip(65)]
const injury=[seed,scenic,()=>equip(43)]
const startCamp=()=>play({type:'beginCamp'})
const rollRest=()=>play({type:'activity',actor:'player'})
const silver=()=>play({type:'activity',actor:'player',skill:'Silver Spring',targets:['player']})
const casualty=[...injury,startCamp,rollRest]
const studies={
 'Journal':[seed,'!valve','!chest','!key','down',()=>showJournal()],
 'Other Floor':[seed,'!valve','!chest',...descend,'!key','relic',()=>showJournal()],
 'Downtime':[...baseCamp,()=>mode='camp'],
 'Members':[...baseCamp,startCamp],
 'Choose Activity':[...baseCamp,startCamp,()=>mode='actor'],
 'Recovery Skill':[...baseCamp,startCamp,()=>{choice='Silver Spring';mode='skill'}],
 'Other Target':[...baseCamp,startCamp,()=>{choice='Kindle';mode='skill'}],
 'Critical Success':[...baseCamp,startCamp,silver],
 'Full Recovery':[...baseCamp,()=>{j.party.field[0].damage=20},startCamp,silver],
 'Independent Skill':[...baseCamp,startCamp,()=>{member=1;mode='actor'}],
 'Regenerate':[...baseCamp,startCamp,()=>{choice='Dawn Bloom';mode='passive'}],
 'Scene Results':[...baseCamp,startCamp,silver,()=>{play({type:'campCritical',choice:'double'});play({type:'activity',actor:'player/Pip'});play({type:'endCamp'})}],
 'No Scenes Left':[...baseCamp,()=>{for(let i=0;i<3;i++){startCamp();play({type:'endCamp'})}mode='camp'}],
 'Town Exit Preview':[seed,'!valve','!chest',()=>{const exit=graph.obstacles[0];approach(q=>q===node(exit.x,exit.y+56));mode='exit'}],
 'Town Lift Preview':[seed,...afterClear,()=>mode='exit'],
 'Safe Return':[seed,...afterClear,()=>leave()],
 'Rest at Risk':[...injury,startCamp,()=>mode='actor'],
 'Defeated':casualty,
 'Accept Consequence':[...casualty,()=>resolveDefeat('consequence')],
 'Confirm Death':[...casualty,()=>mode='death'],
 'Journey Ended':[...casualty,()=>resolveDefeat('death')]
}
let floorNo,page,member,choice,report,selected,finalState
function resetSession(){
 floorNo=page=member=0;choice=''
 selected=-1;report=[];finalState=null
}
function showJournal(){floorNo=b.level;mode='journal'}
function equip(rng){
 j.party=demoParty(rng)
 j.earnings=13
 sync()
}
function playerName(u){return u.id==='player'?j.identity.name:engine.memberName(u)}
function who(){return j.party.field[member]}
function activeSkill(){return who().catalog.find(t=>t.purchase.name===choice)}
function setMode(id){selected=-1;mode=id}
function tidy(s){return s.replaceAll('→','to').replaceAll('’',"'").replaceAll('−','-').replaceAll('¤',' Wealth')}
function play(a){
 page=0
 const logs=j.camp?.log||[]
 const before=j.party.field.map(u=>u.damage)
 j=engine.command(j,a)
 sync()
 if(j.camp?.offer){setMode('fallen');return}
 if(j.camp?.critical){setMode('critical');return}
 if(a.type==='beginCamp'){member=0;report=[];setMode('members');return}
 if(a.type==='endCamp'){
   report=[...logs]
   j.party.field.forEach((u,i)=>{if(u.damage!==before[i])report.push(playerName(u)+' · Regenerate · '+before[i]+' to '+u.damage)})
   setMode('summary')
   return
 }
 report=j.camp.log.slice(logs.length)
 if(a.type==='campCritical'&&a.choice==='flair')report.push('Advantage on the next Skill Roll.')
 setMode('rolled')
}
function leave(){
 const i=nearby(),o=graph.obstacles[i]
 if(!o||!(o.kind==='exit'||(b.complete&&i===1))||!inReach(pos,o))throw Error('Exit out of reach')
 const secured=j.earnings
 const contact=at(Math.max(o.l,Math.min(pxOf(pos),o.r))>>6,Math.max(o.t,Math.min(pyOf(pos),o.b))>>6)
 j=engine.command({...j,dungeon:{...j.dungeon,pos:contact}},{type:'useSite',index:i})
 if(j.place!=='town'||j.dungeon)throw Error('Expected town')
 finalState={secured,complete:b.complete};w={...j.party.field[0],wealth:j.party.wealth,atRisk:0}
 setMode('returned')
}
function outcome(){
 const flaw=j.camp.offer
 const next=engine.command(structuredClone(j),{type:'campDefeat',choice:'consequence'})
 const status=next.party.field[0].conditions.find(t=>t.origin===flaw.name)
 return {flaw,amount:status.static,target:status.x||'Initiative',lost:j.earnings}
}
function resolveDefeat(decision){
 finalState=outcome()
 j=engine.command(j,{type:'campDefeat',choice:decision})
 w={...j.party.field[0],wealth:j.party.wealth,atRisk:0}
 setMode(decision==='death'?'ended':'survived')
}
function lockedUI(){return !!(j.camp||finalState)}
function forward(fn){fn();redraw()}
function navigate(k){
 if(k==='g'){toggleGrid();return true}
 if(k==='m'&&!lockedUI()){openPanel(mode==='journal'?'walk':'journal');return true}
 if(k in arrow&&liveButtons.length){
   const change=arrow[k]<2?(arrow[k]===0?-1:1):arrow[k]===2?1:-1
   selected=selected<0?(change>0?0:liveButtons.length-1):(selected+change+liveButtons.length)%liveButtons.length
   redraw();return true
 }
 if(k==='enter'||k==='e'||k===' '||k==='escape'){
   const safe={rolled:'members',summary:'walk',skill:'actor',passive:'actor',actor:'members',finish:'members',death:'fallen',ware:'shop',history:'members'}
   if((k==='enter'||k==='e')&&selected>=0&&liveButtons[selected]){
      const btn=liveButtons[selected];selected=-1;btn.fn();return true
   }
   if(safe[mode])openPanel(safe[mode])
   else if(!lockedUI())openPanel('walk')
 }
 return true
}
function drawSelection(){
 const t=liveButtons[selected]
 if(mode==='walk'||!t)return
 const x=680+2*t.x,y=2*t.y,width=2*t.width,h=2*t.height
 for(const dx of [0,width-2])for(const dy of [0,h-2]){
  const color='#fff2bd'
  block(c,color,x+dx-(dx?8:0),y+dy,10,2)
  block(c,color,x+dx,y+dy-(dy?8:0),2,10)
 }
}

const scenes={
 ...studies,
 'West Spout':[9446,[272,408]],
 'West Bank':[9446,[272,1440]],
 'Ash Yard':[9446,'furnace'],
 'Furnace Steps':[9446,'west'],
 'Quenching Channel':[9446,'spout'],
 'Steam Baths':[9446,'works'],
 'Lower Sluices':[9446,'tunnel'],
 'Town Exit':[9446],
 'Kiln Crab':[9446,'Crab'],
 'Kiln Newt':[9446,'Newt'],
 'Cracked Stone':[9446,'secret'],
 'Searched Stone':[9446,'!secret'],
 'Brass Key':[9446,'key'],
 'Sluice Wheel':[9446,'valve'],
 'Wheel Turned':[9446,'!valve'],
 'Flooded Crossing':[9446,'water'],
 'Drained Crossing':[9446,'water','!valve','return'],
 'Molten Choir':[9446,'!valve','chest'],
 'Opened Chest':[9446,'!valve','!chest'],
 'Locked Descent':[9446,'vista down'],
 'At the Gate':[9446,'down'],
 'Unlock and Descend':[9446,'!key','down'],
 'Stairs Up':[9446,...descend,'vista up'],
 'Opened Descent':[9446,...descend,'!up','vista down'],
 'Quenching Pool':[9446,...descend,'merchant'],
 'Equipment':[9446,...descend,'merchant','shop'],
 'West Channel':[9446,...descend,'water'],
 'West Bridge':[9446,...descend,'water','!valve','return'],
 'Reliquary':[9446,...descend,'!key','relic'],
 'Relic Recovered':[9446,...descend,'!key','!relic'],
 'Second Entrance':[649],
 'Second Trader':[649,'merchant'],
 'Second Stock':[649,'merchant','shop'],
 'Crucible':[649,'!valve','chest'],
 'Guarded Seal':[649,'!key','seal'],
 'After the Guardian':[649,'!key','victory','seal'],
 'Seal Broken':[649,'!key','victory','!seal'],
 'Kiln Bell':[1267,'bell'],
 'Brass Key Only':[1267,'!key','bell'],
 'Bell Ready':[1267,'!key','!valve','bell'],
 'Bell Rung':[1267,'!key','!valve','!bell'],
 'Brickworks':[1267,'!valve','chest']
}
function prepare(seed){
 if(!worlds.has(seed)){
  const initial=journey(seed,0)
  initial.place='world'
  visit(initial,{type:'enter',kiln:true})
  const d=initial.dungeon
  if(!d.kiln)throw Error('Expected Sunken Kiln')
  const floors=d.maps.map((m,i)=>{
   const plan=galleryPlan(m)
   d.maps[i]=plan.map
   const terrain=field(plan.map)
   const graph=mapGraph(plan.map,d.floors[i].positions,terrain.piers)
   validateGallery(graph,anchor(m.start+80))
   return {plan,terrain,graph}
  })
  worlds.set(seed,{initial,floors})
 }
 return worlds.get(seed)
}
function loadFloor(){
 sync()
 const level=scenario.floors[b.level]
 terrain=level.terrain;plan=level.plan
 graph=f.cleared.length?mapGraph(m,f.positions,terrain.piers):level.graph
 pos=anchor(b.pos)
 if(!graph.open(pos,f.drained))throw Error('Blocked arrival')
}

function sync(){
 b=j.dungeon;f=progress(b);m=here(b)
 w={...j.party.field[0],wealth:j.party.wealth,atRisk:j.earnings}
 seen=new Set(f.seen)
}
function advance(q){
 if(!walkDirs.includes(q-pos)||!graph.open(q,f.drained))throw Error('Illegal step')
 if(pxOf(q)!==pxOf(pos))mirror=pxOf(q)<pxOf(pos)
 b.facing=walkDirs.indexOf(q-pos)
 pos=q
 if(gridCell(pos)!==b.pos){
  b.pos=gridCell(pos)
  engine.reveal(b);seen=new Set(f.seen)
 }
}
const available=i=>!f.taken.includes(m.sites[i].pos)&&!(m.sites[i].kind==='valve'&&f.drained)
const nearby=()=>graph.obstacles.findIndex(o=>available(o.i)&&inReach(pos,o))
const threat=()=>graph.foes.some(o=>inReach(pos,o))
const highWater=()=>!f.drained&&walkDirs.some(d=>graph.cells[pos+d]===2)
function useObject(i,buy){
 const o=graph.obstacles[i]
 if(!available(i)||!inReach(pos,o))throw Error('Out of reach')
 if(Math.abs(o.x-pxOf(pos))>12)mirror=o.x<pxOf(pos)
 const x=Math.max(o.l,Math.min(pxOf(pos),o.r)),y=Math.max(o.t,Math.min(pyOf(pos),o.b))
 const contact=at(x>>6,y>>6),level=b.level
 if(distance(contact,o.pos)>1)throw Error('Invalid contact')
 b.pos=contact
 try{visit(j,{type:'useSite',index:i,buy})}
 finally{
  if(level!==j.dungeon.level)loadFloor()
  else{j.dungeon.pos=gridCell(pos);sync()}
 }
 if(o.kind==='valve')j.message=plan.name+' is open. The water recedes.'
}
function approach(test){
 const walk=findWalk(graph,pos,test,f.drained)
 if(!walk)throw Error('Cannot reach scene '+el('samples').value)
 for(const k of walk)advance(k)
}
// Presets follow ordinary foot routes. The two post-combat examples
// mark the guardian encounter won without simulating a fight.
let bank
function stage(action){
 if(Array.isArray(action)){
   approach(q=>q===node(...action))
   mirror=true
   return
 }
 if(action==='shop'){mode='shop';return}
 if(action==='victory'){
   const i=m.spawns.findIndex(t=>t.guardian),o=graph.foes.find(q=>q.i===i)
   approach(q=>inReach(q,o))
   b.opponent=i
   engine.finishVisit(j,true)
   sync();graph=mapGraph(m,f.positions,terrain.piers)
   return
 }
 if(action==='water'){
   approach(q=>walkDirs.some(d=>graph.cells[q+d]===2))
   bank=pos;return
 }
 if(action==='return')return approach(q=>q===bank)
 const vantage={west:[600,272],furnace:[800,304],spout:[400,280],works:[1616,296],tunnel:[2040,288]}[action]
 if(vantage){approach(q=>q===node(...vantage));mirror=action==='spout';return}
 if(['Newt','Crab'].includes(action)){
   const foe=graph.foes.find(q=>q.kind===action)
   return approach(q=>pxOf(q)===foe.x-80&&pyOf(q)===foe.y)
 }
 const use=action.startsWith('!'),vista=action.startsWith('vista ')
 const kind=action.replace(/^!|^vista /,'')
 const o=graph.obstacles.find(o=>o.kind===kind&&available(o.i))
 if(!o)throw Error('Missing '+action)

 const door=['up','down'].includes(kind)
 const x=vista?-152:door?-40:kind==='merchant'?80:o.l-o.x-(kind==='valve'?34:32)
 const dest=node(o.x+x,o.b+(vista?16:door?56:kind==='merchant'||kind==='secret'?8:0))
 approach(k=>k===dest)
 mirror=o.x<pxOf(pos)
 if(use)useObject(o.i)
}
function scene(id){
 cancelAnimationFrame(raf);step=held=null;queue=[];mode='walk';mirror=false;ware=0
 el('samples').value=id
 const [seed,...actions]=scenes[id]
 scenario=prepare(seed)
 j=structuredClone(scenario.initial);loadFloor()
 resetSession()
 for(const a of actions)if(typeof a==='function')a();else stage(a)
 const o=graph.obstacles[nearby()]||graph.foes.find(t=>inReach(pos,t))
 if(o)mirror=o.x<pxOf(pos)
 redraw()
}

function stamp(a,x,y,flip=false){
 const img=art[a],u=x+(a==='cache-empty'?7:0)-Math.floor(img.width/2),v=y-img.height
 if(flip){c.save();c.translate(u+img.width,v);c.scale(-1,1);c.drawImage(img,0,0);c.restore()}
 else c.drawImage(img,u,v)
}
function fieldView(){
 c.save();c.beginPath();c.rect(0,0,680,540);c.clip()
 const px=step?step.x:pxOf(pos),py=step?step.y:pyOf(pos)
 ox=px-340;oy=py-348
 const layers=[]
 terrainView(c,terrain,ox,oy,f.drained,layers)
 stamps=[]
 shade(c,340,348,32)
 for(const o of [...graph.obstacles,...graph.foes]){
  const {i,kind,enemy}=o,x=o.x-ox,y=o.y-oy
  if(!seen.has(o.pos)||x< -128||x>808||y< -16||y>810)continue
  const empty=f.taken.includes(o.pos)
  const shape=enemy?kind:({
   exit:'town-exit',down:f.unlocked?'descent':'grate',up:'ascent',secret:empty?'cache-empty':'cache',
   merchant:m.sites[i].model,bell:b.complete?'town-lift':'bell',seal:b.complete?'town-lift':'seal',relic:b.complete?'town-lift':'relic',
   valve:f.drained?'wheel-turned':'wheel',chest:empty?'chest-open':'chest',key:'plinth'
  })[kind]
  function draw(id,v,flip=false){
    stamp(id,x,v,flip)
    const {width,height}=art[id]
    stamps.push({x:x+(id==='cache-empty'?7:0)-(width>>1),y:v-height,width,height,id,flip,o})
  }
  shade(c,x,y,enemy||kind==='merchant'?31:kind==='relic'||kind==='seal'?54:kind==='secret'?36:art[shape].width>>1)
  layers.push([o.b-oy,()=>{
    if(kind==='bell'&&!b.complete){
      for(let k=y-166;k>=-31;k-=32)c.drawImage(art.chain,x-8,k)
      draw('bell',y-40)
    }else if(enemy||kind==='merchant')draw(shape,y+2,enemy)
    else if(kind==='key'){
      draw('plinth',y)
      if(!empty){shade(c,x,y-39,19);draw('key',y-40)}
    }else if(kind==='relic'&&!b.complete){
      draw('plinth',y);draw('relic',y-39)
    }else if(kind==='secret'&&empty){
      draw(shape,y)
    }else draw(shape,y)
  }])
 }
 layers.push([py-oy,()=>stamp('Rowan',340,350,mirror)])
 layers.sort((a,b)=>a[0]-b[0]).forEach(v=>v[1]())
 if(showFeet)footprints(px,py)
 c.restore()
}
function footprints(px,py){
 function rect(l,t,r,b,col){
   const w=r-l+1,h=b-t+1
   for(const k of [1,0]){
    const shade=k?'#160d20':col
    block(c,shade,l-k,t-k,w+2*k,1);block(c,shade,l-k,b+k,w+2*k,1)
    block(c,shade,l-k,t-k,1,h+2*k);block(c,shade,r+k,t-k,1,h+2*k)
   }
 }
 for(const o of graph.solid){
   if(o.pos!==undefined&&!seen.has(o.pos))continue
   rect(o.l-ox,o.t-oy,o.r-ox,o.b-oy,'#ff845f')
 }
 if(!f.drained)for(const q of m.flood){
  const x=cx(q)-ox,y=cy(q)-oy
  rect(x-32,y-32,x+31,y+31,'#72d6e4')
 }
 rect(px-ox-12,py-oy-6,px-ox+12,py-oy+6,'#bfff93')
}
function inspect(){
 if(step||queue.length)return halt()
 const index=nearby()
 if(index<0)return openPanel(threat()?'enemy':highWater()?'water':'journal')
 const t=m.sites[index]
 if(t.kind==='exit'||['relic','seal','bell'].includes(t.kind)&&b.complete)return openPanel('exit')
 if(t.kind==='merchant'){ware=0;return openPanel('shop')}
 if(['down','seal','relic','bell'].includes(t.kind)&&gate(b))return openPanel('locked')
 useObject(index)
 openPanel(['up','down'].includes(t.kind)?'walk':'result')
}
const actionLabel=i=>m.sites[i].kind==='down'&&f.key&&!f.unlocked?'Descend':label(b,i)

function panelView(){
 liveButtons=[]
  const {leather,ink,cream,gold,mint,box,cut,dot,brush,commands,measure,body,title}=ui
 const coral=0xffac83, d=cut(leather,0,0,140,270)
 const {rail,divider,print,portrait,meter,span,gem,metal,glyph}=brush(d,0),button=commands(d,0)
const head=[]
 if(mode!=="walk"){const top=mode==="party"?69:27;box(d,8,top,124,199-top,scheme.backing[0],3);box(d,9,top+1,122,197-top,scheme.backing[1],3)}
 const clean=s=>s.replaceAll('’',"'").replaceAll('×','x').replaceAll('−','-')
 function txt(text,y,color=cream,big=false,x=70,max=119,align='center'){
  text=clean(text)
  print(text,x,y,max,{color,big:big&&measure(text,title)<=max,align})
 }
 function lines(value,y,color=cream,n=116){
  let line=''
  for(const word of clean(value).match(/\[[^\]]*\]|\S+/g)||[]){
   const s=line?line+' '+word:word
   if(measure(s,body)>n){txt(line,y,color);y+=12;line=word}
   else line=s
  }
  txt(line,y,color);return y+12
 }
 function caption(text){txt(text,8,gold,true);divider(24)}
 function hit(label,x,y,width,height,fn,dir){liveButtons.push({label,x,y,width,height,fn,dir})}
 function btn(label,y,fn,active=false,x=8,width=124,height=31){
  button(x,y,width,height,clean(label),active);hit(label,x,y,width,height,fn)
 }
 const close=()=>openPanel('walk')
 const bar=(y,label,color=mint)=>{
  box(d,5,y,131,15,ink);box(d,6,y+1,129,13,0x152938)
  txt(label,y+4,color)
 }
 function person(){
  portrait(0,27)
  head.push(['Rowan-head',22,58])
  txt('Rowan',30,cream,true,50,80,'left')
  meter(w,42);txt(w.damage+' / '+w.threshold,53,cream,false,90,79)
 }
 // Batch 09d. All decisions stay on the right, using the 08i material, fonts and controls.
 const stepTo=(id)=>()=>openPanel(id)
 const doAction=(a)=>()=>forward(()=>play(a))
 function action(label,y,id,accent=false,h=26){
   btn(label,y,typeof id==='function'?id:stepTo(id),accent,8,124,h)
 }
 const bottom=(text='Back',id='walk')=>action(text,232,id,false,29)
 function row(label,value,y,col=mint){
   txt(label,y,cream,false,13,112,'left')
   txt(value,y,col,false,127,112,'right')
 }
 const soft=scheme.backing[0],light=scheme.backing[1],well=scheme.flags[0]
 function banner(y,text,color=gold){
   box(d,9,y,122,16,well,1)
   txt(text,y+4,color)
 }
 function wrap(str,width){
   const rows=[]
   let row=''
   for(const word of tidy(str).split(/\s+/)){
     const line=row?row+' '+word:word
     if(row&&measure(line,body)>width){rows.push(row);row=word}else row=line
   }
   if(row)rows.push(row)
   return rows
 }
 function sheet(label,height,draw,width=284,yy=12){
   const paper={width,height,p:new Uint32Array(width*height)}
   for(let i=0;i<paper.p.length;i++){
     const x=i%width,y=i/width|0
     paper.p[i]=leather.p[(21+Math.abs(x%194-97))+(y+2)*140]
   }
   const q=brush(paper,0)
   const frame=(inset,col,w=1,r=2)=>{
     for(let i=0;i<w;i++){
       const x=inset+i,y=x,dx=width-2*x,dy=height-2*y
       box(paper,x+r,y,dx-2*r,1,col)
       box(paper,x+r,height-1-y,dx-2*r,1,col)
       box(paper,x,y+r,1,dy-2*r,col)
       box(paper,width-1-x,y+r,1,dy-2*r,col)
       for(let k=0;k<r;k++)for(const a of [x+k,width-1-x-k])for(const z of [y+r-k,height-1-y-r+k])box(paper,a,z,1,1,col)
     }
   }
   frame(0,ink,1);frame(1,metal[3]);frame(2,metal[1]);frame(3,ink)
   const center=width>>1
   box(paper,7,23,width-14,height-30,ink,2)
   box(paper,8,24,width-16,height-32,light,2)
   box(paper,9,25,width-18,height-34,soft,2)
   const text=(s,y,col=cream,big=false,x=center,max=width-29,align='center')=>q.print(tidy(s),x,y,max,{big:big&&measure(s,title)<=max,align,color:col})
   for(const x of [7,width-8])for(const y of [7,height-8])q.gem(x,y,true)
   const pad=Math.ceil(measure(label,title)/2)+13
   const len=center-pad-16
   if(len>0){
     q.span(16,13,len,metal[2]);q.span(center+pad,13,len,metal[2])
     q.gem(center-pad,13);q.gem(center+pad,13)
   }
   text(label,8,gold,true)
   draw({paper,q,text,width,center})
   blit(paper,340-width,yy*2)
 }
 function card(title,rows){
   const values=rows.filter(Boolean).flatMap(r=>{
     const [label,color]=typeof r==='string'?[r,cream]:r
     return wrap(label,236).map(line=>[line,color])
   })
   sheet(title,42+values.length*13,({text})=>values.forEach(([s,col],i)=>text(s,33+13*i,col)),264)
 }
 function floorMap(){
   const z=b.maps[floorNo],state=b.floors[floorNo],known=new Set(state.seen)
   sheet(site.label+'  /  Floor '+(floorNo+1),218,({paper,q,text})=>{
     const left=11,top=26,step=5
     const xx=p=>left+step*X(p),yy=p=>top+step*Y(p)
     const water=0x337da7,rock=scheme.flags[2],edge=metal[2]
     box(paper,12,28,274,154,well,2)
     for(const p of known)box(paper,xx(p)-1,yy(p)-1,step+2,step+2,edge)
     for(const p of known)box(paper,xx(p),yy(p),step,step,!state.drained&&z.flood.has(p)?water:rock)
     const markers=[]
     function mark(p,color,size=2){
       let x=xx(p)+2,y=yy(p)+2
       for(const a of markers){
         const gap=size+a.size+3
         const dx=x-a.x,dy=y-a.y
         if(Math.abs(dx)+Math.abs(dy)<gap){
           if(Math.abs(dx)>=Math.abs(dy))x=a.x+(dx<0?-1:1)*(gap-Math.abs(dy))
           else y=a.y+Math.sign(dy)*(gap-Math.abs(dx))
         }
       }
       markers.push({x,y,color,size})
     }
     if(floorNo===b.level)mark(b.pos,gold,4)
     for(const o of z.sites)if(o.kind!=='secret'&&known.has(o.pos)&&!state.taken.includes(o.pos)&&!(o.kind==='valve'&&state.drained))mark(o.pos,mint)
     for(const p of state.positions)if(p&&known.has(p))mark(p,0xff8778)
     const labels=[]
     for(const r of z.rooms)if(known.has(r.center)){
       const len=measure(r.name,body),half=(len>>1)+4
       const x=Math.max(14+half,Math.min(284-half,xx(r.center)+2))
       const y=[-24,-30,-18,16,22,28,-36,34].map(offset=>yy(r.center)+offset).find(y=>y>=31&&y<=169&&
        !markers.some(p=>Math.abs(x-p.x)<=half+p.size+1&&Math.abs(y+4-p.y)<=p.size+8)&&
        !labels.some(p=>Math.abs(x-p.x)<=half+p.half&&Math.abs(y-p.y)<=13))
       if(y===undefined)throw Error('Room label obstructed '+r.name)
       labels.push({x,y,half})
       box(paper,x-(len>>1)-3,y-2,len+6,12,well,2)
       text(r.name,y,cream,false,x,87)
     }
     function pin(x,y,color,r=2){
       for(let dy=-r-1;dy<=r+1;dy++){
         const a=r+1-Math.abs(dy)
         box(paper,x-a,y+dy,2*a+1,1,ink)
         if(a)box(paper,x-a+1,y+dy,2*a-1,1,color)
       }
     }
     for(const m of markers)pin(m.x,m.y,m.color,m.size)
     q.span(14,185,270,metal[2])
     for(const [x,label,col] of [[24,'Rowan',gold],[82,'Site',mint],[135,'Enemy',0xff8778],[202,'Flooded Path',water]]){
       if(col===water)box(paper,x-3,193,7,7,col)
       else pin(x,196,col)
       text(label,193,cream,false,x+9,72,'left')
     }
   },298,26)
 }
 function journal(){
   const view={...b,level:floorNo}
   const state=progress(view),last=floorNo===b.depth-1
   const done=state.unlocked||last&&b.complete
   const status=done?(last?'Complete':'Open'):gate(view)?'Locked':'Ready'
   const name=last?({seal:'Seal',relic:'Relic',bell:'Bell'})[b.goal]:'Stairs'
   caption('Journal')
   floorMap()
   banner(31,'Floor '+(floorNo+1)+' / '+b.depth)
   lines(b.complete?'Return to town.':mission[b.goal],53,cream,111)
   row('Brass Key',state.key?'Found':'Missing',94,state.key?mint:gold)
   row('Path',state.drained?'Drained':'Flooded',110,state.drained?mint:gold)
   row(name,status,126,done?mint:gold)
   row('Downtime',String(engine.limit-b.scenes)+' Left',142)
   row('At Risk',j.earnings+' Wealth',158,gold)
   const floors=b.floors.flatMap((f,i)=>f.seen.length?[i]:[])
   if(floors.length>1){
    const other=floors[(floors.indexOf(floorNo)+1)%floors.length]
    action('View Floor '+(other+1),193,()=>{floorNo=other;redraw()},true,29)
   }
   bottom('Back','walk')
 }
 function availableSkills(u){
   const used=j.camp.used[u.id]
   return u.catalog.map(item=>item.purchase).filter(p=>{
     if(p.fn==='Passive')return p.labels.includes('Regenerate')&&p.labels.includes('Activated')
     return engine.recovery(p)&&(used===undefined||used===p.name)&&engine.options(j.party,u.id,p.name).length
   })
 }
 function activities(){
   const u=who(),used=j.camp.used[u.id]
   caption('Activity')
   txt(playerName(u),36,gold,true)
   txt(u.damage+' / '+u.threshold,51,cream)
   let y=68
   function option(title,to,main=false){action(title,y,to,main,27);y+=31}
   if(used===undefined&&engine.canRest(u))option('Rest',doAction({type:'activity',actor:u.id}),true)
   const names=[]
   for(const p of availableSkills(u)){
    const passive=p.fn==='Passive'
    names.push(p.name)
    option(p.displayName||p.name,()=>{choice=p.name;openPanel(passive?'passive':'skill')})
   }
   if(used!==undefined&&!names.length)txt('Activity Complete',90,mint)
   card(u.body?'Independent Skill':'Downtime Scene '+b.scenes,[
    [playerName(u)+'  /  '+u.damage+' of '+u.threshold+' Damage',gold],
    used===undefined?(u.damage?'Rest rolls Health. A Critical Failure can increase Damage Value.':engine.canRest(u)?'Rest clears Fatigue without a Health Roll.':'Fully recovered.'):used?names.includes(used)?'You can use '+used+' again.':'Activity complete.':'Activity complete.',
    used===undefined&&names.length?'Select a Skill to see its Tags and eligible targets.':''
   ])
   bottom('Back','members')
 }
 function skill(){
   const u=who(),{purchase:p,uses}=activeSkill(),active=mode==='passive'
   const tags=p.labels.map(l=>'['+l+']').join(' ')
   const charges=p.bindings.find(b=>b.id==='restriction.charges')?.n
   const groups=active?[]:engine.options(j.party,u.id,p.name)
   const limited=engine.limited(p),condition=u.conditions.find(t=>t.origin===choice&&t.label==='Regenerate')
   const info=active?'Regenerate is checked at the end of the scene.':charges?'Spend 1 Charge to roll for this target.':limited?'Each use costs resources and rolls separately.':'Fully recover all eligible wounded targets.'
   card(p.displayName||p.name,[[tags,mint],info])
   caption(active?'Regenerate':'Recovery')
   txt(playerName(u),36,gold,true)
   txt(u.damage+' / '+u.threshold,53)
   if(active){
    const enabled=engine.regenerates(u,p.name)
    banner(75,enabled?'Active':'Inactive')
    if(p.labels.includes('Activated')){
     lines(condition.off&&choice==='Dawn Bloom'?'Activating adds 5 to Damage Value.':condition.off?'Pay the activation cost to turn it on.':'Turn it off before the scene ends.',109,cream,107)
     action(condition.off?'Activate':'Deactivate',177,doAction({type:'toggleRegen',actor:u.id,skill:p.name,enable:!!condition.off}),true,31)
    }
   }else{
    banner(72,charges?String(charges-uses.count)+(charges-uses.count===1?' Charge Left':' Charges Left'):limited?'Limited':'Full Recovery')
    txt('Use On',104,gold)
    for(const [i,targets] of groups.entries()){
     const label=targets.map(id=>playerName(j.party.field.find(a=>a.id===id))).join(' + ')
     action(label,122+32*i,doAction({type:'activity',actor:u.id,skill:p.name,targets}),i===0,29)
    }
   }
   bottom('Back','actor')
 }
 function tally(){
  const n=engine.limit-b.scenes
  banner(74,n+' of '+engine.limit+' Scenes Left',n?mint:gold)
 }
 function partyRows(y){
  for(const [i,u] of j.party.field.entries()){
   row(playerName(u),u.damage+' / '+u.threshold,y+17*i,u.damage?gold:mint)
  }
 }
 function marked(){
   return j.party.marks.map(q=>q.name).join(', ')
 }
 function results(){
   const history=mode==='history',ending=mode==='summary'
   const raw=history?j.camp.log:report
   const log=raw.flatMap(s=>wrap(s,245))
   if(!log.length)log.push('No activities recorded.')
   const pages=Math.ceil(log.length/8)
   if(page>=pages)page=0
   const visible=log.slice(page*8,page*8+8)
   const height=46+visible.length*15
   sheet(history?'Scene Log':ending?'Downtime Complete':'Activity Result',height,({q,text})=>{
    visible.forEach((s,i)=>{
     const y=35+i*15
     const isHit=/Damage Value|Regenerate/.test(s)
     text(s,y,isHit?mint:cream,false,19,245,'left')
    })
   },286,height<111?12:44)
   caption(ending?'Scene End':'Downtime')
   banner(31,'Scene '+b.scenes+' / '+engine.limit)
   partyRows(57)
   if(j.party.marks.length){
    banner(106,'Improvement')
    lines(marked(),130,mint,109)
   }
   if(pages>1)action('Next Page',169,()=>{page=(page+1)%pages;redraw()})
   action(ending?'Continue':history?'Back':'Done',228,ending?'walk':'members',true,31)
 }
 function customPanel(){
   switch(mode){
    case 'journal':journal();break
    case 'camp':{
     caption('Downtime');person();tally()
     if(b.scenes>=engine.limit)lines('No Downtime Scenes remain this visit.',116,gold,104)
     else{
      lines('Each member may Rest or use a Recovery Skill.',101,cream,109)
      action('Begin Scene',181,doAction({type:'beginCamp'}),true,32)
     }
     bottom();break
    }
    case 'members':{
     caption('Downtime')
     banner(32,'Scene '+b.scenes+' / '+engine.limit)
     j.party.field.forEach((u,i)=>{
       const y=55+i*47,used=j.camp.used[u.id]
       const canAct=(used===undefined&&engine.canRest(u))||availableSkills(u).length
       if(canAct)action(playerName(u),y,()=>{member=i;openPanel('actor')},true,26)
       else banner(y+6,playerName(u))
       txt(u.damage+' / '+u.threshold+(canAct?'':used!==undefined?' · Done':' · Healthy'),y+29,canAct?cream:mint)
     })
     if(j.camp.log.length)action('Scene Log',181,()=>{page=0;openPanel('history')})
     action('End Scene',227,'finish',false,30)
     break
    }
    case 'actor':activities();break
    case 'skill':case 'passive':skill();break
    case 'critical':{
     const q=j.camp.critical
     caption('Critical Success')
     txt(q.action.skill,39,gold,true)
     txt('Rolled '+q.die,60)
     txt(q.degrees+' Degrees',76,mint)
     const {double,advantage}=engine.recoveryChoices(j)
     const i=j.party.field.findIndex(u=>u.id===q.action.targets[0])
     const target=playerName(j.party.field[i])
     const result=party=>party[i].damage+' / '+party[i].threshold
     if(double)action('Double Degrees',141,doAction({type:'campCritical',choice:'double'}),false,33)
     action('Advantage',185,doAction({type:'campCritical',choice:'flair'}),false,33)
     card(target+'  /  After Recovery',[
       double&&['Double Degrees  ·  '+q.degrees+' to '+2*q.degrees+'  ·  '+result(double),gold],
       ['Advantage  ·  '+result(advantage),mint],
       'Advantage applies to the next Skill Roll.'
     ])
     break
    }
    case 'rolled':case 'summary':case 'history':results();break
    case 'finish':{
     caption('End Scene')
     const unused=j.party.field.filter(u=>!(u.id in j.camp.used)&&(engine.canRest(u)||availableSkills(u).some(p=>p.fn!=='Passive'))).map(playerName)
     partyRows(41)
     if(unused.length)lines('No activity yet for '+unused.join(' and ')+'.',91,gold,105)
     else txt('Ready to Finish',91,mint)
     lines('Check active Regenerate effects at scene end.',128,cream,109)
     action('End Scene',185,doAction({type:'endCamp'}),true,31)
     bottom('Back','members');break
    }
    case 'exit':{
     caption(nearby()===0?'Town Exit':'Town Lift')
     banner(32,b.complete?'Dungeon Clear':'Leave Early')
     row('Wealth',String(w.wealth),60)
     row('At Risk',String(j.earnings),79,gold)
     lines('Secure '+j.earnings+' Wealth and reset this dungeon.',102,cream,109)
     if(!b.complete)lines('No Training or Skill Improvement.',147,gold,106)
     action('Return to Town',183,()=>forward(leave),true,32)
     bottom('Stay');break
    }
    case 'returned':{
     caption('Safe Return');person()
     banner(76,finalState.complete?'Dungeon Cleared':'Returned Safely')
     row('Secured',String(finalState.secured),106)
     row('Wealth',String(w.wealth),123)
     lines(j.training?'Training and Skill Improvement are available in town.':'The dungeon will reset on your next visit.',149,cream,106)
     txt('End of Preview',233,gold)
     break
    }
    case 'fallen':case 'death':{
     const {flaw,amount,target}=outcome()
     const dying=mode==='death'
     caption(dying?'Confirm Death':'Defeated');person()
     banner(74,dying?'End Journey':'Consequence',dying?coral:gold)
     if(dying){
       lines('Death ends this Journey permanently.',110,cream,104)
       action('Confirm Death',186,()=>forward(()=>resolveDefeat('death')),false,30)
       bottom('Go Back','fallen')
     }else{
       lines('Gain '+flaw.name+', lose '+j.earnings+' Wealth and return to town.',99,cream,106)
       action('Consequence',183,()=>forward(()=>resolveDefeat('consequence')),false,32)
       action('Death',226,'death',false,32)
     }
     if(!dying){
       const roll=j.camp.log.at(-2)?.match(/Critical Failure · rolled (\d+)/)
       if(roll){txt('Critical Failure',143,coral);txt('Rolled '+roll[1],158,cream)}
     }
     card(dying?'Death':flaw.name+'  /  Consequence',dying?
       [['The Journey ends here.',gold],'You can go back to choose Consequence.']:
       [[flaw.labels.map(t=>'['+t+']').join(' '),gold],['Static Magnitude '+amount,mint],
        'Hinder applies a penalty of '+amount+' to '+target+'.',
        'Keep purchases and Improvement marks.'])
     break
    }
    case 'survived':{
     caption('Survived');person();banner(76,'Returned to Town')
     row('Lost',String(finalState.lost),108,coral);row('Wealth',String(w.wealth),126)
     txt(finalState.flaw.name,153,gold,true)
     lines('Rest before leaving town.',173,cream,108)
     txt('End of Preview',233,gold)
     break
    }
    case 'ended':{
     caption('Journey Ended');person()
     banner(78,'Death',coral)
     txt(site.label,110,gold);txt('Floor '+(b.level+1),127)
     lines('Rowan fell during Downtime.',155,cream,100)
     txt('End of Preview',233,gold);break
    }
    default:return false
   }
   return true
 }

 if(customPanel()){}else if(mode==='walk'){
  caption('Sunken Kiln');person()
  box(d,5,64,130,13,scheme.backing[0]);box(d,5,64,61,13,scheme.primary[1])
  txt(w.atRisk?w.atRisk+' at Risk':w.damage?'Wounded':'Not Wounded',67,w.atRisk?gold:w.damage?portraits.statusColors.wounded:portraits.statusColors.healthy,false,36,63)
  txt(w.wealth+' Wealth',67,portraits.statusColors.wealth,false,130,60,'right')
 
 const map=(y)=>{
  box(d,7,y,126,82,ink,3)
  box(d,8,y+1,124,80,metal[3],2)
  box(d,9,y+2,122,78,ink,2)
  box(d,10,y+3,120,76,scheme.backing[0],1)
  const u=p=>70+2*(X(p)-28),v=p=>y+43+2*(Y(p)-15)
  for(const p of f.seen)box(d,u(p),v(p),2,2,!f.drained&&m.flood.has(p)?0x4394c4:scheme.flags[2])
  for(const t of m.sites)if(t.kind!=='secret'&&f.seen.includes(t.pos)&&available(m.sites.indexOf(t))){
   box(d,u(t.pos)-2,v(t.pos)-2,5,5,ink,1);box(d,u(t.pos)-1,v(t.pos)-1,3,3,mint,1)
  }
  for(const p of f.positions)if(f.seen.includes(p))box(d,u(p)-1,v(p)-1,4,4,0xff8778,1)
  const x=u(b.pos),a=v(b.pos)
  for(let k=-3;k<=3;k++)box(d,x-3+Math.abs(k),a+k,7-2*Math.abs(k),1,ink)
  for(let k=-2;k<=2;k++)box(d,x-2+Math.abs(k),a+k,5-2*Math.abs(k),1,gold)
  txt(room(b)?.name??'Passage',y+6,cream)
  txt('Floor '+(b.level+1)+' / '+b.depth,y+70,gold)
 }
 map(82);hit('Map',7,82,126,82,()=>openPanel('journal'))
 const i=nearby()
 btn(queue.length||step?'Stop Walking':i>=0?actionLabel(i):threat()?'Enemy':highWater()?'Flooded Path':'Journal',168,inspect,true,8,124,24)
 btn('Party',194,()=>openPanel('party'),false,8,47,34)
 btn('Menu',230,()=>openPanel('menu'),false,8,47,34)
   const left=['.....1.....','....11.....','...111.....','..11111111.','.111111111.','1111111111.','.111111111.','..11111111.','...111.....','....11.....','.....1.....']
  const up=left.map((_,r)=>left.map(row=>row[r]).join(''))
  const diagonal=['11111111...','1111111....','111111.....','111111.....','1111111....','11.11111...','1...11111..','.....11111.','......11111','.......111.','........1..']
  for(let i=0;i<count;i++){

   const [u,v]=dirs[i],x=84+24*u,y=217+24*v
   button(x,y,24,24,'',false)
   const shape=i>=4?diagonal:i%2?left:up
   for(let s=1;s>=0;s--)for(let r=0;r<shape.length;r++)
    for(let j=0;j<shape[r].length;j++)if(shape[r][j]==='1'){
     box(d,x+6+s+(u===1?10-j:j),y+6+s+(v===1?10-r:r),1,1,s?ink:i>=4?mint:gold)
    }
   hit(['North','East','South','West','Northeast','Southeast','Southwest','Northwest'][i],x,y,24,24,()=>move(i),i)
  }
  button(84,217,24,24,'',false)
  box(d,92,225,9,9,ink);box(d,92,225,8,8,coral)
  hit('Stop',84,217,24,24,()=>{halt();redraw()})

 }else if(mode==='party'){
  caption('Party');person();divider(67)
  txt('Wealth',78,gold);txt(String(w.wealth),92,cream,true)
  txt('At Risk',115,gold);txt(String(w.atRisk),129,cream,true)
  txt('Downtime Scenes',155,gold);txt(String(3-b.scenes)+' Remaining',169)
  btn('Back',227,close)
 }else if(mode==='menu'){
  caption('Menu')
  btn('Journal',35,()=>openPanel('journal'),false,8,124,29)
  btn('Downtime',69,()=>openPanel('camp'),true,8,124,29)
  btn('Party',103,()=>openPanel('party'),false,8,124,29)
  btn('Controls',137,()=>openPanel('help'),false,8,124,29)
  btn('Back',227,close)
 }else if(mode==='help'){
  caption('Controls')
  ;['Arrows or WASD','Walk or Select','Enter / E','Interact or Choose','Space','Interact or Dismiss','Esc   Menu / Back','M   Journal','Tap to Walk'].forEach((s,i)=>txt(s,36+19*i,i%2?cream:gold))
  btn('Back',227,close)
 }else if(mode==='shop'||mode==='ware'){
  const index=nearby(),goods=engine.stock(m.sites[index].seed,0)
  caption('Ferry Trader')
  txt(w.wealth+' Wealth',34,gold,true)
  if(mode==='shop'){
    for(const [i,v] of goods.entries()){
      const y=60+i*51,paid=f.sold.includes(i)
      btn(v.skill.name,y,()=>{ware=i;openPanel('ware')},!paid&&v.price<=w.wealth,10,120,26)
      txt(paid?'Sold':v.price+' Wealth',y+30,paid?mint:v.price>w.wealth?coral:gold)
    }
    btn('Back',227,close)
  }else{
    const v=goods[ware],paid=f.sold.includes(ware)
    txt(v.skill.name,57,cream,true)
    txt(v.skill.points+' BP',73,gold)
    lines(v.skill.labels.map(t=>'['+t+']').join(' '),91,mint,112)
    txt(v.price+' Wealth',164,gold)
    if(paid||v.price>w.wealth)txt(paid?'Sold':'Not Enough Wealth',191,paid?mint:coral)
    else btn('Buy',180,()=>{
      try{useObject(index,ware)}catch(e){j.message=e.message}
      openPanel('result')
    },true)
    btn('Back',227,()=>openPanel('shop'))
  }
 }else{
  const t=m.sites[nearby()],lockName=t?.kind==='bell'?'Kiln Bell':t?.kind==='seal'?'Guardian Seal':t?.kind==='relic'?'Reliquary':'Locked Stair'
  caption(({water:'Flooded Path',locked:lockName,result:'Sunken Kiln',enemy:'Enemy',exit:b.complete&&nearby()===1?'Town Lift':'Town Exit'})[mode])
  lines(({water:'Turn the Sluice Wheel to drain this passage.',locked:gate(b),result:j.message.replaceAll(' · ','. ').replace('¤',' Wealth'),enemy:'Combat is outside this study.',exit:'This route returns to town. The study ends here.'})[mode],69)

  btn('Journal',175,()=>openPanel('journal'))
  btn('Back',227,close,true)
 }
 rail();blit(d,680,0)
 for(const [id,x,y]of head)c.drawImage(art.Rowan,...portraits.sourceGridOrigins.Rowan,64,64,680+x,y,64,64)
}
function redraw(){fieldView();panelView();drawSelection();el('guide').disabled=screen.hidden||lockedUI()}
function cancelMotion(){
  held=null;queue=[];cancelAnimationFrame(raf);step=null
}
function openPanel(id){
   cancelMotion()
   if(id==='journal'){floorNo=b.level}
   selected=-1;mode=id;redraw()
 }
function halt(){held=null;queue=[];if(!step)redraw()}
function begin(time){
 const q=queue.shift()??(held===null?null:pos+walkDirs[held])
 if(q===null||!graph.open(q,f.drained)||!walkDirs.includes(q-pos)){
   step=null;queue=[];held=null;return false
 }
 if(pxOf(q)!==pxOf(pos))mirror=pxOf(q)<pxOf(pos)
 step={q,x:pxOf(pos),y:pyOf(pos),start:time}
 return true
}
function animate(now){
 if(!step)return
 const duration=unit*1000/pace
 if(now-step.start>120)step.start=now-duration
 let moved=false
 while(step&&now>=step.start+duration){
   const t=step.start+duration
   advance(step.q);moved=true
   if(!begin(t)){redraw();return}
 }
 const a=Math.max(0,(now-step.start)/duration)
 step.x=Math.round(pxOf(pos)+(pxOf(step.q)-pxOf(pos))*a)
 step.y=Math.round(pyOf(pos)+(pyOf(step.q)-pyOf(pos))*a)
 fieldView()
 if(moved)panelView()
 raf=requestAnimationFrame(animate)
}
function next(){
 if(step||mode!=='walk'||screen.hidden)return
 if(begin(performance.now()))raf=requestAnimationFrame(animate)
 redraw()
}
function move(dir){
 if(mode!=='walk')return
 queue=[];held=dir;next()
}
// Discovery can lag behind a clearly visible bank at the edge of a room.
// A tap may cross visible floor or follow a previously explored route.
const routeKnown={has(p){
  return seen.has(p)||(cx(p)+32>ox&&cx(p)-32<ox+680&&cy(p)+32>oy&&cy(p)-32<oy+540)
}}
function routeTo(goal){
 if(step)return
 held=null
 queue=findWalk(graph,pos,goal,f.drained,routeKnown)||[]
 next()
}
function groundTap(x,y){
 let nearest=-1,limit=24*24
 for(let v=y-24;v<=y+24;v+=8)for(let u=x-24;u<=x+24;u+=8){
   const k=node(u,v),d=(pxOf(k)-x)**2+(pyOf(k)-y)**2
   if(d<=limit&&graph.open(k,f.drained)&&routeKnown.has(gridCell(k))){nearest=k;limit=d}
 }
 if(nearest>=0)routeTo(k=>k===nearest)
}
function tap(x,y){
 if(screen.hidden)return
 if(x>=680){
  const u=(x-680)/2,v=y/2,btn=liveButtons.find(a=>u>=a.x&&v>=a.y&&u<a.x+a.width&&v<a.y+a.height)
  if(btn)btn.fn()
 }else if(mode==='walk'&&!step){
  const hit=[...stamps].reverse().find(a=>{
    const u=x-a.x,v=y-a.y
    return u>=0&&v>=0&&u<a.width&&v<a.height&&alpha[a.id][(v*a.width+(a.flip?a.width-1-u:u))*4+3]
  })
  if(!hit)return groundTap(x+ox,y+oy)
  const o=hit.o
  if(!o.enemy&&!available(o.i))return
  if(inReach(pos,o))return o.enemy?openPanel('enemy'):inspect()
  // Prefer a visible approach from the front or side.
  routeTo(k=>inReach(k,o)&&(pyOf(k)>=o.b+8||pxOf(k)<o.l-12||pxOf(k)>o.r+12))
 }
}
function focusGame(){if(!screen.hidden)screen.focus({preventScroll:true})}
function toggleGrid(){
 showFeet=!showFeet
 el('grid').setAttribute('aria-pressed',String(showFeet))
 redraw()
}
screen.onpointerdown=e=>{
 e.preventDefault();focusGame()
 const r=screen.getBoundingClientRect()
 screen.setPointerCapture(e.pointerId)
 tap(Math.floor((e.clientX-r.left)*960/r.width),Math.floor((e.clientY-r.top)*540/r.height))
}
screen.onlostpointercapture=()=>{held=null}
const arrow={arrowup:0,arrowright:1,arrowdown:2,arrowleft:3,w:0,d:1,s:2,a:3}
let pendingKey=null
window.onkeydown=e=>{
 if(e.metaKey||e.ctrlKey||e.altKey)return
 const k=e.key.toLowerCase()
 if(!window.done){
   if(k in arrow&&!e.repeat){pendingKey=k;e.preventDefault()}
   return
 }
 if(screen.hidden)return
 if(e.target===el('samples')){
   if(k==='escape'||k==='enter')setTimeout(focusGame,0)
   if(!['w','a','s','d','e','m','g'].includes(k))return
   focusGame()
 }
 if(e.target instanceof HTMLButtonElement&&(k==='enter'||k===' '))return
 if(!(k in arrow)&&![' ','enter','escape','e','m','g'].includes(k))return
 e.preventDefault()
 if(e.repeat)return
 if(mode!=='walk'&&navigate(k))return
 if(k===' '){
   // A fresh press interacts or dismisses. Never select a purchase or repeat the action.
   if(mode==='walk')inspect()
   else openPanel(mode==='ware'?'shop':'walk')
 }else if(k==='escape')openPanel(step||queue.length?'walk':'menu')
 else if(k==='m'&&!lockedUI())openPanel(mode==='journal'?'walk':'journal')
 else if(k==='g')toggleGrid()
 else if(mode==='walk'){
   if(k in arrow){focusGame();move(arrow[k])}
   else if(k==='e'||k==='enter')inspect()
 }
}
window.onkeyup=e=>{
 const key=e.key.toLowerCase()
 if(key===pendingKey)pendingKey=null
 if(held===arrow[key])held=null
}
function suspend(){pendingKey=null;if(window.done){cancelMotion();redraw()}}
window.addEventListener('blur',suspend)
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()})
window.addEventListener('focus',()=>{if(window.done&&document.activeElement===document.body)focusGame()})
function fit(){
 const wasHidden=screen.hidden,main=screen.parentElement,d=devicePixelRatio
 const rect=main.getBoundingClientRect(),w=rect.width*d,h=rect.height*d,k=Math.floor(Math.min(w/960,h/540)+.00001)
 screen.hidden=innerWidth<=innerHeight||k<1
 el('notice').hidden=!screen.hidden
 for(const id of ['guide','grid','samples','reset'])el(id).disabled=screen.hidden
 if(screen.hidden){cancelMotion();return}
 Object.assign(screen.style,{left:(Math.floor(rect.x*d+(w-960*k)/2)/d-rect.x)+'px',top:(Math.floor(rect.y*d+(h-540*k)/2)/d-rect.y)+'px',width:960*k/d+'px',height:540*k/d+'px'})
 el('guide').disabled=lockedUI();if(wasHidden)focusGame()
}
async function start(){
 await Promise.all(Object.entries(embedded).map(async ([k,s])=>{let im=new Image;im.src=s;await im.decode();art[k]=im}))
 const l=art['Kiln-Leather'];context.drawImage(l,0,0)
 const rgba=context.getImageData(0,0,140,270).data,p=new Uint32Array(140*270)
 for(let i=0;i<p.length;i++)p[i]=(255<<24)|(rgba[4*i]<<16)|(rgba[4*i+1]<<8)|rgba[4*i+2]
 ui=bind(scheme,{'Sunken-Kiln-leather':{width:140,height:270,p}})
 for(const id of Object.keys(scenes))el('samples').add(new Option(id,id))
 const scratch=surface(204,210)
 for(const k of Object.keys(art).filter(k=>art[k].width<=204&&art[k].height<=210)){
   const img=art[k]
   scratch.clearRect(0,0,204,210);scratch.drawImage(img,0,0)
   alpha[k]=scratch.getImageData(0,0,img.width,img.height).data
 }

 el('samples').onchange=e=>{scene(e.target.value);focusGame()}
 el('reset').onclick=()=>{scene(el('samples').value);focusGame()}
 el('grid').onclick=()=>{toggleGrid();focusGame()}
 el('guide').onclick=()=>{if(!lockedUI())openPanel('help');focusGame()}
 el('notice').textContent='Rotate to landscape. Allow 960 × 540 device pixels below the review bar.'
 scene('Journal');fit();window.onresize=fit;window.done=true
 focusGame()
 if(pendingKey&&!screen.hidden&&document.hasFocus()&&mode==='walk')move(arrow[pendingKey])
 pendingKey=null
 window.review={scene,scenes,openPanel,inspect,state:()=>({level:b.level,seed:j.seed,sold:f.sold,cleared:f.cleared,locked:gate(b),mode,pos,x:pxOf(pos),y:pyOf(pos),screen:!screen.hidden,modeButtons:liveButtons.map(a=>a.label),moving:!!step,drained:f.drained,key:f.key,seen:f.seen.length,wealth:w.wealth,taken:f.taken,complete:b.complete,footprints:showFeet})}
}
start().catch(e=>{window.failed=String(e.stack);el('notice').textContent=e.message})
