const el=id=>document.getElementById(id),screen=el('screen'),c=screen.getContext('2d'),off=document.createElement('canvas'),context=off.getContext('2d')
off.width=140;off.height=270
const scheme=Object.assign(site,portraits.panelPalette(site.slug)),dirs=[[0,-1],[1,0],[0,1],[-1,0]],count=4
c.imageSmoothingEnabled=false
let ui,j,b,f,m,w,terrain,graph,plan,mode,pos,liveButtons=[],stamps=[],queue=[],mirror,ox,oy,step,held,raf=0,showFeet=false
let seen,alpha={},scenario,ware=0
const worlds=new Map()
const descend=['!key','!down']
const scenes={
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
 for(const action of actions)stage(action)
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
 if(mode==='walk'){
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
  btn('Journal',44,()=>openPanel('journal'),true)
  btn('Party',84,()=>openPanel('party'))
  btn('Controls',124,()=>openPanel('help'))
  btn('Back',227,close)
 }else if(mode==='help'){
  caption('Controls')
  ;['Arrows or WASD','Walk','Tap Open Ground','Follow a Route','E / Enter / Space','Interact','Space   Dismiss','Esc   Back or Stop','M   Journal'].forEach((s,i)=>txt(s,36+19*i,i%2?cream:gold))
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
 }else if(mode==='journal'){
  caption('Journal')
  txt('Floor '+(b.level+1)+' / '+b.depth,37,gold,true)
  lines(b.complete?'Return to town.':mission[b.goal],58)
  divider(93)
  txt('Brass Key',107,gold);txt(f.key?'Found':'Missing',120,f.key?mint:cream)
  txt('Flooded Path',141,gold);txt(f.drained?'Drained':'Flooded',154,f.drained?mint:cream)
  txt(b.level+1<b.depth?'Stairs Down':b.goal==='seal'?'Seal':b.goal==='bell'?'Kiln Bell':'Relic',174,gold)
  txt(f.unlocked?(b.level+1<b.depth?'Open':'Complete'):gate(b)?'Locked':'Ready',187,f.unlocked?mint:cream)
  btn('Back',227,close)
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
function redraw(){fieldView();panelView()}
function cancelMotion(){
  held=null;queue=[];cancelAnimationFrame(raf);step=null
}
function openPanel(id){cancelMotion();mode=id;redraw()}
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
 if(k===' '){
   // A fresh press interacts or dismisses. Never select a purchase or repeat the action.
   if(mode==='walk')inspect()
   else openPanel(mode==='ware'?'shop':'walk')
 }else if(k==='escape')openPanel('walk')
 else if(k==='m')openPanel(mode==='journal'?'walk':'journal')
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
 if(screen.hidden){openPanel(mode);return}
 Object.assign(screen.style,{left:(Math.floor(rect.x*d+(w-960*k)/2)/d-rect.x)+'px',top:(Math.floor(rect.y*d+(h-540*k)/2)/d-rect.y)+'px',width:960*k/d+'px',height:540*k/d+'px'})
 if(wasHidden)focusGame()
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
 el('guide').onclick=()=>{openPanel('help');focusGame()}
 el('notice').textContent='Rotate to landscape. Allow 960 × 540 device pixels below the review bar.'
 scene('West Spout');fit();window.onresize=fit;window.done=true
 focusGame()
 if(pendingKey&&!screen.hidden&&document.hasFocus())move(arrow[pendingKey])
 pendingKey=null
 window.review={scene,scenes,openPanel,inspect,state:()=>({level:b.level,seed:j.seed,sold:f.sold,cleared:f.cleared,locked:gate(b),mode,pos,x:pxOf(pos),y:pyOf(pos),screen:!screen.hidden,modeButtons:liveButtons.map(a=>a.label),moving:!!step,drained:f.drained,key:f.key,seen:f.seen.length,wealth:w.wealth,taken:f.taken,complete:b.complete,footprints:showFeet})}
}
start().catch(e=>{window.failed=String(e.stack);el('notice').textContent=e.message})
