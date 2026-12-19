// Isolated Kiln review. Retain the generator's 64 px cells and the overworld's
// 8 px movement lattice. A navigation node describes the centre of the feet.
const gridStride=640,unit=8,pace=360,walkDirs=[-gridStride,1,gridStride,-1]
const node=(x,y)=>Math.round(y/unit)*gridStride+Math.round(x/unit)
const pxOf=k=>(k%gridStride)*unit,pyOf=k=>Math.floor(k/gridStride)*unit
const gridCell=k=>at(Math.floor(pxOf(k)/64),Math.floor(pyOf(k)/64))
const anchor=p=>node(cx(p),cy(p))
const foot={w:12,h:6}
const bases={
  // Native offsets from cell centre, then the solid rectangle relative to the object anchor.
  exit:[0,0,-90,-29,90,0],
  down:[0,0,-86,-29,86,0],up:[0,0,-86,-29,86,0],
  merchant:[0,0,-19,-14,19,0],secret:[0,0,-36,-21,36,0],
  seal:[0,0,-53,-20,53,0],relic:[0,0,-51,-16,51,0],
  chest:[8,0,-31,-20,31,0],
  valve:[0,0,-44,-15,42,0],
  key:[0,0,-36,-15,36,0],
  bell:[0,0,-50,-22,50,16],
  Crab:[0,0,-22,-14,22,0],
  Newt:[0,0,-21,-14,21,0],
}
function obstacle(kind,pos,i,enemy=false){
  const [dx,dy,l,t,r,b]=bases[kind],x=cx(pos)+dx,y=cy(pos)+dy
  return {kind,pos,i,enemy,x,y,l:x+l,t:y+t,r:x+r,b:y+b}
}
function gap(k,o) {
  const x=pxOf(k),y=pyOf(k)
  return Math.max(0,o.l-x-foot.w,x-foot.w-o.r)+Math.max(0,o.t-y-foot.h,y-foot.h-o.b)
}
function inReach(k,o){
  // Interact with the step at the front of the exit, within the actual arch opening.
  if(['exit','down','up'].includes(o.kind))return Math.abs(pxOf(k)-o.x)<=45&&pyOf(k)>=o.b&&pyOf(k)<=o.b+64
  return gap(k,o)<=(o.enemy||o.kind==='merchant'?52:24)
}
function mapGraph(map,positions,piers){
  const obstacles=map.sites.map((s,i)=>obstacle(s.kind,s.pos,i))
  const foes=positions.flatMap((p,i)=>p?[obstacle(i%2?'Newt':'Crab',p,i,true)]:[])
  const scenery=piers.map(p=>({l:p.x-(p.kind==='basalt'?56:31),r:p.x+(p.kind==='basalt'?56:31),t:p.y-22,b:p.y}))
  const solid=[...obstacles,...foes,...scenery]
  const size=gridStride*(Math.max(...Array.from(map.ground,Y))+2)*8
  const cells=new Uint8Array(size),touch=new Uint8Array(size)
  const flags={key:1,valve:2,chest:4,bell:8}
  // 0 blocked, 1 always clear, 2 clear after drainage. A 25x13 swept
  // footprint spans less than one tile in each direction, even during a stride.
  for(const p of map.ground){
    const u=X(p)*64,v=Y(p)*64
    for(let y=v;y<v+64;y+=unit)for(let x=u;x<u+64;x+=unit){
      if(solid.some(o=>x+foot.w>=o.l&&x-foot.w<=o.r&&y+foot.h>=o.t&&y-foot.h<=o.b))continue
      const k=node(x,y)
      let ok=1
      for(const a of [x-foot.w,x+foot.w])for(const b of [y-foot.h,y+foot.h]){
        const tile=at(a>>6,b>>6)
        if(!map.ground.has(tile))ok=0
        else if(ok&&map.flood.has(tile))ok=2
      }
      cells[k]=ok
      if(ok)for(const o of obstacles)if(inReach(k,o))touch[k]|=flags[o.kind]||0
    }
  }
  // Each axis-aligned step is shorter than both foot dimensions. The two
  // endpoint rectangles cover every pixel swept out between them.
  const open=(p,drained)=>cells[p]===1||!!drained&&cells[p]===2
  return {obstacles,foes,scenery,solid,cells,touch,open}
}
function findWalk(graph,start,goal,drained,seen){
  const queue=new Int32Array(graph.cells.length),prev=new Int32Array(queue.length)
  let end=1
  queue[0]=start;prev[start]=-1
  for(let n=0;n<end;n++){
    const k=queue[n]
    if(goal(k)){
      const out=[]
      for(let q=k;q!==start;q=prev[q])out.push(q)
      return out.reverse()
    }
    for(const dir of walkDirs){
      const q=k+dir
      if(!prev[q]&&graph.open(q,drained)&&(!seen||seen.has(gridCell(q)))){
        queue[end++]=q;prev[q]=k
      }
    }
  }
  return null
}
// A flooded entrance has to control the only route to its destination.
// Use room centres and corridor extents from the generated map. Trim the
// whole bypass up to the room faces so neither side leaves a dead stub.
function galleryPlan(map){
  const chest=map.sites.find(t=>t.kind==='chest')
  const water=[...map.flood],mid=water.find(p=>directions.every(d=>map.flood.has(p+d)))
  const along=map.vertical.has(mid)?80:1,half=along===1?9:7
  for(const target of map.rooms){
    if(!chest||Math.abs(target.center-mid)!==half*along)continue
    if(map.sites.some(t=>t!==chest&&t.pos===target.center)||map.spawns.some(t=>t.home===target.center))continue
    const remove=new Set()
    for(const d of directions){
      const span=Math.abs(d)===1?18:14,across=span===18?80:1
      const edge=target.center+(span/2)*d
      if(!map.bridges.has(edge)||map.flood.has(edge))continue
      for(let n=1;n<span;n++){
        const p=target.center+n*d
        if(map.ground.has(p+across*2)||map.ground.has(p-across*2))continue
        for(const s of [-across,0,across])remove.add(p+s)
      }
    }
    const kept=xs=>new Set([...xs].filter(p=>!remove.has(p)))
    const trial={...map,ground:kept(map.ground),bridges:kept(map.bridges),vertical:kept(map.vertical),
      sites:map.sites.map(t=>t===chest?{...t,pos:target.center}:t)}
    function accessible(drained){
      const reached=new Set([trial.start])
      for(const p of reached)for(const d of directions){
        const k=p+d
        if(trial.ground.has(k)&&(drained||!trial.flood.has(k)))reached.add(k)
      }
      return reached
    }
    const wet=accessible(false),dry=accessible(true)
    if(wet.has(target.center)||dry.size!==trial.ground.size)continue
    if(trial.rooms.some(r=>r!==target&&!wet.has(r.center)))continue
    if(trial.sites.some(s=>s.kind!=='chest'&&!wet.has(s.pos)))continue
    return {map:trial,name:target.name,tile:target.center,removed:[...remove]}
  }
  throw Error('No isolated treasure room with dry access to the wheel')
}
function validateGallery(graph,start){
  const pathTo=(kind,drained)=>findWalk(graph,start,k=>inReach(k,graph.obstacles.find(o=>o.kind===kind)),drained)
  if(pathTo('chest',false)||!pathTo('chest',true)||!pathTo('valve',false)||!pathTo('key',false)||!pathTo(graph.obstacles[1].kind,false))
    throw Error('Unusable entrance on the movement grid')
}
