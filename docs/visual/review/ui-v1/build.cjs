// Rebuild the review from the hash-pinned standalone studies and approved native atlases.
const fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto')
const {PNG}=require('pngjs')
const repo=path.resolve(__dirname,'../../../..'),docs=path.join(repo,'docs/visual')
const library=process.env.REVIEWS||'/workspace/shared/downloads'
const out=path.join(__dirname,'out')
const read=f=>fs.readFileSync(f,'utf8')
const local=f=>read(path.join(__dirname,f))
const digest=b=>crypto.createHash('sha256').update(b).digest('hex')
fs.mkdirSync(out,{recursive:true})
function get(batch,file){
 const data=fs.readFileSync(path.join(library,'Batch-'+batch,file))
 const manifest=read(path.join(docs,'batch-'+batch+'.sha256'))
 if(!manifest.includes(digest(data)))throw Error('Unexpected review export '+file)
 return data.toString()
}
function patch(s,a,b){
 if(!(typeof a==='string'?s.includes(a):a.test(s)))throw Error('Missing source '+String(a).slice(0,105))
 return s.replace(a,()=>b)
}
const kit=local('kit.js')
function finish(n,s){
 s=patch(s,'<script>','<script>\n'+kit+'\n</script>\n<script>')
 s=s.replace('Portrait Review · ','').replace('08i v3','UI v1').replace('<title>','<title>UI Review · ').replaceAll('08i v3','UI v1').replaceAll('04f v4','UI v1')
 s=s.replace('</style>', local('bar.css')+'</style>')
 fs.writeFileSync(path.join(out,n+'.html'),s)
}
function desktop(s){
 return s.replaceAll('getHits:()=>hits','getHits:()=>layout.touch(hits)')
 .replaceAll('reset();fit()', 'reset();fit();if(!canvas.hidden)canvas.focus({preventScroll:true})')
 .replaceAll(/if\(len>max\)throw Error\([^\n]+/g,
 `if(len>max){const width=t=>[...t].reduce((n,ch)=>n+((body[ch]||body['?']).w+1)*k,-k)
  return text(layout.short(s,max,width),x,y,color,false,align,k,max,shadow)}`)
}
function gallery(){
 let s=desktop(get('04f-v4','Review.html'))
 const files=JSON.parse(s.match(/const files=(\{[^\n]+\})/)[1])
 const extra=['shared-08-v1','ledger-08-v2'].flatMap(dir=>{
 const folder=path.join(docs,'approved',dir)
 return JSON.parse(read(path.join(folder,'characters.json'))).frames.map(o=>({...o,folder}))
 })
 const metadata=[]
 for(const [key,side] of [['actors',128],['heads',64]]){
   const im=PNG.sync.read(Buffer.from(files[key].split(',')[1],'base64'))
   const atlas=new PNG({width:8*side,height:9*side})
   PNG.bitblt(im,atlas,0,0,im.width,im.height,0,0)
   for(const [i,o] of extra.entries()){
     const frame=PNG.sync.read(fs.readFileSync(path.resolve(o.folder,key==='heads'?o.portrait:o.file)))
     if(frame.width!==side||frame.height!==side)throw Error(o.key)
     PNG.bitblt(frame,atlas,0,0,side,side,i*side,8*side)
     if(side===128){
       let x=side,y=side,X=0,Y=0
       for(let j=0;j<frame.data.length;j+=4)if(frame.data[j+3]){
         let u=(j/4)%side,v=Math.floor(j/4/side);x=Math.min(x,u);y=Math.min(y,v);X=Math.max(X,u);Y=Math.max(Y,v)
       }
       metadata.push({id:o.key,visible:{x,y,w:X-x+1,h:Y-y+1},portraitOrigin:o.head.slice(0,2)})
     }
   }
   files[key]='data:image/png;base64,'+PNG.sync.write(atlas).toString('base64')
 }
 s=patch(s,/const files=\{[^\n]+\}/,'const files='+JSON.stringify(files))
 s=patch(s,'const id=i=>','meta.push(...'+JSON.stringify(metadata)+')\nconst id=i=>')
 s=s.replace('(n + 64) % 64','(n + 72) % 72').replace('Math.random() * 63','Math.random() * 71').replace("' / 8', x + w","' / 9', x + w")
 s=patch(s,/    const status = a.defeated[^]*?    seal\(692, 190/,`    layout.band(r,text,measure,128+dy,a,wealth,a.damage?'#ffbc99':M,G,a.damage?'#643547':'#16434a','#182d39')
    seal(692, 190`)
 s=patch(s,/  r\(688, bar,[^]*?  if \(deploy\) \{/,`  if(!deploy) layout.band(r,text,measure,bar,q,q.wealth,q.damage?'#ffbc99':M,G,q.damage?'#643547':'#16434a','#182d39')
  else {
    r(696,bar,248,28,D,3);r(698,bar+2,244,24,'#182d39',2)
    text(choice?'Acting':'Deploy',708,bar+6,M)
    text((choice?.ap??0)+' AP',934,bar+6,M,false,1)
  }
  if (deploy) {`)
 // Six rows with 48-pixel hit areas, two Universal Skills, and a separate confirmation.
 s=s.replace('panel(x, 60, 304, 466)','panel(x, 56, 304, 480)').replace("header(x, 60, 304","header(x, 56, 304")
 .replace('x + 152, 120, G','x + 152, 110, G')
 .replace('12, 142, 136, 44','12, 130, 136, 46').replace('154, 142, 138, 44','154, 130, 138, 46')
 .replace('strip(x + 14, 192, 276)','strip(x + 14, 179, 276)')
 .replace('y = 202 + k * 42','y = 184 + k * 48').replace('276, 40, builds','276, 46, builds')
 .replace("458, 276, 52, 'Choose Build'","474, 276, 48, 'Choose Build'")
 s=patch(s,/        let xx = 132,\s+yy = 288[^]*?        if \(q.owned\?\.length\) \{/,`        studyTags({state:s,item:q,button:btn,measure,y:288,rows:q.owned?.length?1:3})
        if (q.owned?.length) {`)
 s=s.replace('Use the files in the ZIP or Try Sample Import.', 'Select Try Sample Import to preview a file.').replace("if (key === 'prev' || key === 'next') pick", "if(key.startsWith('moretags'))draft.tagWindow=n;else if (key === 'prev' || key === 'next') pick")
   .replace("text(q.name, 224, 112, W, true)","text(q.name,224,112,W,true,0,2,388)")
   .replace("long ? 346 : 176","long ? 346 : 176")
   .replace("text(q.place, L + 96, y + 38, S, false, 0, 2, 204)","text(q.place,L+96,y+38,S,false,0,2,w-126-measure(q.damage+' / '+q.threshold))")
   .replace("text(q.stage, L + 96, y + 62, M)","text(q.stage,L+96,y+62,M,false,0,2,w-126-measure(q.wealth+' Wealth'))")
   .replace("if (lines.length > 3) throw Error('Summary overflow ' + q.name)","if(lines.length>3)lines.splice(2,lines.length-2,layout.short(lines.slice(2).join(' '),688,measure))")
   .replace("if (lines.length !== 2) throw Error('Skill requires an additional row ' + title)","if(lines.length!==2)return btn(x,y,w,h,title,key)")
   .replace("x + 152, 110, G","x + 152, 112, G")
 finish('Journey',s)
}
gallery()
for(const n of ['Fusion','Flaws','Progression'])finish(n,desktop(get('08i-v3','interactive/'+n+'.html')))


function town(){
 let s=desktop(get('08i-v3','interactive/Rest-and-Market.html'))
 // Add two stress cases to both locations. No save or combat data is altered.
 const f=JSON.parse(s.match(/const files=(\{.+?\})/)[1])
 for(const [k,sz,dir] of [['actors',128,'frames'],['heads',64,'portraits']]){
   const src=PNG.sync.read(Buffer.from(f[k].split(',')[1],'base64'))
   const dst=new PNG({width:8*sz,height:sz})
   PNG.bitblt(src,dst,0,0,3*sz,sz,0,0)
   for(const [i,id] of ['22-thistle-hare','23-kiln-newt','20-snow-owl','21-candle-sexton'].entries()){
     const a=PNG.sync.read(fs.readFileSync(path.join(docs,'approved/creature-study-02',dir,id+'.png')))
     PNG.bitblt(a,dst,0,0,sz,sz,(3+i)*sz,0)
   }
   f[k]='data:image/png;base64,'+PNG.sync.write(dst).toString('base64')
 }
 s=patch(s,/const files=\{.+?\}/,'const files='+JSON.stringify(f))
 s=patch(s,"const towns=['b','m']",`
 for(const list of data){
   for(const c of list)for(const x of c.states){delete x.visits;delete x.cleared;delete x.victories}
   for(const size of [4,7]){
    const wide=structuredClone(list[0])
    wide.label=size===4?'Four Members':'Seven Members'
    for(const x of wide.states){
     const player=x.members[0]
     player.name=size===4?'Willow Brightwood':'Alexandra Stormwind'
     for(const name of ['Briar','Coal','Frost','Wick'].slice(0,size-3)){
       const extra=structuredClone(x.members[1])
       extra.name=name;extra.id='player/'+name
       extra.items=extra.items.filter(q=>q.type!=='Equipment')
       x.members.push(extra)
       player.items.push({...player.items.find(q=>q.name==='Cog'),name})
     }
    }
    list.push(wide)
   }
 }
 const towns=['b','m']`)
 s=s.replace('for(const i of [0,1,2,3])','for(const i of ui.cases.keys())')
 .replace('example.value=\'2\'',"example.value='4'")
 .replace('const initial = (example = 2)','const initial = (example = 4)')
 .replace("step: 'market', selling","step: 'party', restPage:0,marketPage:0,giftPage:0, selling")
 .replace("const dx = 220\n    for (const [n, m] of members.entries()) {\n      const x = 340 + Math.floor((n - (members.length - 1) / 2) * dx),",`const range=layout.slice(Math.floor(i/4),members.length,4)
    if(range.pages>1){
      btn(14,8,116,48,'Prev','rosterPrev')
      btn(550,8,116,48,'Next','rosterNext')
      r(280,10,120,38,D,5)
      text((range.page+1)+' / '+range.pages,340,20,G,false,.5)
    }
    const visible=range.end-range.start
    const dx=visible===4?164:220
    for(let n=range.start;n<range.end;n++) {
      const m=members[n]
      const x = 340 + Math.floor((n-range.start-(visible-1)/2)*dx),`)
 .replace("let w = members.length === 1 ? 264 : 210","let w = visible===4?158:visible===1?264:210")
 .replace("        54,\n        w,\n        212,","        60,\n        w,\n        206,")
 .replace("text(members[0].name, 932, 208, M, false, 1)","text(members[0].name, 932, 208, M, false, 1,2,158)")
 .replace("text(q.name, 224, 112, W, true)","text(q.name,224,112,W,true,0,2,364)")
 .replace("text(m.name, x + 110, 302, W, true)","text(m.name,x+110,302,W,true,0,2,166)")
 .replace("text(m.name, x + 98, 300, W, true)","text(m.name,x+98,300,W,true,0,2,188)")
 .replace("canGive.forEach((n, k) => {",`const g=layout.slice(s.giftPage,canGive.length,2)
      if(g.pages>1){btn(186,392,138,54,'Prev','giftPrev');btn(636,392,138,54,'Next','giftNext')}
      canGive.slice(g.start,g.end).forEach((n, k) => {`)
 .replace('list.length === 1) {\n      const q = list[0]','list.length === 1 && list[0].labels.length<=6) {\n      const q = list[0]')
 .replace('list.length === 1 && tab === \'Skills\'', "list.length===1 && tab==='Skills' && list[0].labels.reduce((n,t)=>n+measure('['+t+']')+24,0)<648")
 .replace('Math.floor(j / 3) * 46, 212, 44','Math.floor(j / 3) * 48, 212, 46')
 .replace('const action=(name,y,active=false)=>btn(x,y,w,56,','const action=(name,y,active=false)=>btn(x,y+8,w,50,')
 .replace("action('Flaws',342)","action('Flaws',338)").replace("action('Fusion',284)","action('Fusion',282)")
 .replace('fee,visits,cleared,victories','fee')
 s=patch(s,/    const status = a.defeated[^]*?\n  }\n  function partyLists/,`    layout.band(r,text,measure,128+dy,a,wealth,statusInk(a.defeated?'defeated':a.damage?'wounded':'healthy'),statusInk('wealth'),a.defeated?'#773241':a.damage?'#643547':primary[1],portraits.cssColor(local.backing[0]))
  }
  function partyLists`)
 s=patch(s,/  bar\('Windmill Hills',190\)[^]*?  btn\(x,398/,`  bar(location,198)
  sum('Party',244,String(members.length))
  sum('Marked Skills',286,String(marks))
  btn(x,398`)
 s=s.replace('for(const [n,u] of members.entries()){\n   const y=(solo?128:66)+n*78',`const pg=layout.slice(s.restPage,members.length,3)
  for(let n=pg.start;n<pg.end;n++){
   const u=members[n],y=(solo?128:64)+(n-pg.start)*78`)
 .replace('text(u.name,783,y+6,W,true,0,2,154)',`if(measure(u.name)<=154)text(u.name,783,y+6,W,true,0,2,154)
   else{
     const words=wrap(u.name,154)
     const split=words.length===2&&words.every(t=>measure(t)<=154)?words:[u.name.slice(0,11),u.name.slice(11)]
     split.forEach((t,k)=>text(t,783,y+2+16*k,W,false,0,2,154))
   }`)
 .replace("783,y+31,W","783,y+36,W").replace('783,y+52,statusInk','783,y+54,statusInk')
 .replace("const y=solo?252:328",`const multi=pg.pages>1,y=solo?252:multi?362:328
  if(multi){
    btn(x,302,84,50,'Prev','restPrev')
    line((pg.page+1)+' / '+pg.pages,320,G)
    btn(860,302,84,50,'Next','restNext')
  }`)
 .replace('if(marks){',"if(marks&&multi)line(marks+' Marked for Review',y,G);else if(marks){")
 .replace("line('Restore the Party',y)\n   line('and Clear Fatigue',y+23)",`if(multi)line('Rest and Clear Fatigue',y)
   else {line('Restore the Party',y);line('and Clear Fatigue',y+23)}`)
 .replace('for(const [i,q] of items.entries()){\n   const y=204+i*75',`const windowed=layout.slice(s.marketPage,items.length,3)
 if(windowed.pages>1){
  btn(x,396,84,48,'Prev','marketPrev')
  btn(860,396,84,48,'Next','marketNext')
  text((windowed.page+1)+' / '+windowed.pages,820,412,G,false,.5)
 }
 for(let i=windowed.start;i<windowed.end;i++){
   const q=items[i],y=202+(i-windowed.start)*(windowed.pages>1?64:75)`)
 .replace("btn(x,y,w,71,'')","btn(x,y,w,windowed.pages>1?62:71,'')")
 .replace("hit(x,y,w,71,'stock'","hit(x,y,w,windowed.pages>1?62:71,'stock'")
 .replace("text(s.receipt||(selling?", "if(windowed.pages===1)text(s.receipt||(selling?")
 .replace("s.selling=key==='selling';","s.marketPage=0;s.selling=key==='selling';")
 .replace("  if (key === 'back' || key === 'return') {",`  const nav=/^(rest|gift|market|roster)(Prev|Next)$/.exec(key)
  if(nav&&keys.some(t=>t.key===key)){
    const count={rest:current.members.length,roster:current.members.length,market:s.selling?current.members.flatMap(m=>m.items.filter(t=>t.type==='Equipment')).length:current.market.length,gift:Object.keys(current.members[s.i].items[s.giving]?.transfer||{}).length}[nav[1]]
    const d=nav[2]==='Prev'?-1:1,cap={rest:3,roster:4,market:3,gift:2}[nav[1]]
    const pages=Math.max(1,Math.ceil(count/cap))
    if(nav[1]==='roster')go(((Math.floor(s.i/4)+pages+d)%pages)*4)
    else {const k=nav[1]+'Page';s[k]=((s[k]||0)+d+pages)%pages}
  }else if (key === 'back' || key === 'return') {`)
 s=patch(s,/    let xx = 132,\s+yy = 292[^]*?    if \(q.marked\) \{/,`    studyTags({state:s,item:q,button:btn,measure,y:290,rows:3})
    if (q.marked) {`)
 s=patch(s,/ let left=130,y=222[^]*? strip\(124,342,712\)/,` studyTags({state:s,item:q,button:btn,measure,y:222,rows:2,prefix:'rule'})
 strip(124,342,712)`)
 s=s.replace("else if(name==='rule')", "else if(name==='moretags')s.tagWindow=n;else if(name==='rule')")
   .replace("marks+' Marked for Review'","marks+' Marked Skills'")
   .replace("const done=step==='rested'", "const done=step==='rested'||members.every(u=>!u.damage&&!u.defeated&&!u.fatigue)")
   .replace("partyFrom==='rested'?'rested':null","partyFrom==='rested'?'rested':s.partyFrom==='rest'?'rest':null")
   .replace("text('Owner', 706, 208, S)","text('Owner', 706, 208, S)")
   .replace("text('[' + q.fn + ']', x + 16, y + 36, G)","text('['+q.fn+']',x+16,y+36,G,false,0,2,274-measure(show(q)))")
   .replace("text(q.name, 34 + (q.marked ? 22 : 0), y + 16, W, true)", "text(q.name,34+(q.marked?22:0),y+16,W,true,0,2,570-measure(show(q)))")
   .replace("if (lines.length > 3) throw Error('Summary overflow ' + q.name)","if(lines.length>3)lines.splice(2,lines.length-2,layout.short(lines.slice(2).join(' '),688,measure))")
 finish('Town',s)
}
town()


for(const n of ['Combat','Crossings']){
 let s=get('08i-v3','interactive/'+n+'.html').replace('function layout(make','function formationStudy(make').replace('module.exports=layout','module.exports=formationStudy').replace('lists}=layout(make','lists}=formationStudy(make')
 s=s.replace('box(d, 4, y, 134, 14, ink)','box(d, 8, y, 124, 14, ink)')
 .replace('box(d, 4, y + 1, 134, 12, dark)','box(d, 9, y + 1, 122, 12, dark)')
 .replace('box(d, 4, y + 1, 57, 12, mid)','box(d, 9, y + 1, 52, 12, mid)')
 .replaceAll('span(5, y + 1, 55','span(9, y + 1, 51').replaceAll('span(5, y + 12, 55','span(9, y + 12, 51')
 .replaceAll('vspan(5, y + 2, 10','vspan(9, y + 2, 10').replaceAll('vspan(136, y + 2, 10','vspan(130, y + 2, 10')
 .replaceAll('span(5, y + 1, 133','span(9, y + 1, 122').replaceAll('span(5, y + 12, 133','span(9, y + 12, 122')
 .replace('pip(14, y + 6','pip(15, y + 6').replace('print(text, 20, y + 3','print(text, 21, y + 3')
 .replace('m < a.ap; m++','a.ap<=5 && m < a.ap; m++')
 .replace('box(d, 4, y, 134, 15, ink)','box(d, 8, y, 124, 15, ink)')
 .replace('box(d, 5, y + 1, 132, 13','box(d, 9, y + 1, 122, 13').replace('span(6, y + 1, 130','span(10, y + 1, 120')
 .replace("if(state.kind==='move'&&key.startsWith('arrow'))","if(state.kind==='move'&&['arrowleft','arrowright'].includes(key))")
 .replace("r ? 49 : 4, 1, 22, 24","r ? 47 : 4, 1, 24, 24")
 .replace("name(0, 26, 17)","name(0, 25, 24)").replace("center('Fire Bolt  ·  1 AP', 31", "center('Fire Bolt  ·  1 AP', 33")
 .replace("const y = 43 + i * 40","const y = 49 + i * 39").replace("128, 40)","128, 39)")
 .replace("name(0, 133, 30)","name(0, 132, 30)").replaceAll('165, 57, 21','162, 57, 24').replaceAll('165, 58, 21','162, 58, 24')
 .replace('25, 29][j], 22','25, 29][j], 24')
 .replace("center('[0] [1] [2]', 150, gold)", "for(let j=0;j<3;j++) print('['+j+']',43+28*j,150,24,{color:gold})")
 .replace("row(0, [3, 4, 5], 144, 22)","for(let j=0;j<3;j++) tag(0,3+j,29+28*j,142,28,24)")
 .replace('name(1, 140, 20)','name(1, 136, 24)').replace('name(2, 160, 17)','name(2, 160, 24)').replace('name(3, 177, 20)','name(3, 184, 24)')
 .replace("'No Recovery', 183","'No Recovery', 187")
 .replace('name(k, 138, 29','name(k, 138, 25').replaceAll("'Other Reaction', 5, 139, 31, 25","'Other Reaction', 5, 138, 31, 25").replaceAll("'Other Reaction', 106, 139, 29, 25","'Other Reaction', 106, 138, 29, 25")
 .replace('row(2, [0, 1], 169, 15)','row(2, [0, 1], 163, 24)').replace('row(2, [2, 3], 184, 16)','row(2, [2, 3], 187, 24)')
 .replace('[174, 187]', '[172, 189]')
 .replace('row(3, [0, 1], 168, 13)',`if(matchMedia('(pointer:coarse)').matches){
             name(3,163,48);return
          }
          row(3, [0, 1], 168, 13)`)
 .replace('H - 50 + j * 23','H - 52 + j * 24').replace('x, y, w, 22)','x, y, w, 24)')
 .replace('view=game.render(state)','view=game.render(state);layout.touch(view.buttons)')
 .replace("if ((rotate||k<1)&&document.body.classList.contains('clear'))","if ((rotate||k<1)&&document.body.classList.contains('clear'))")
 finish(n,s)
}


function partySource(travel){
 const town=read(path.join(out,'Town.html'))
 const files=JSON.parse(town.match(/const files=(\{.+?\})/)[1])
 const fonts=town.split(']], fonts=')[1].split('\n')[0]
 const info=JSON.parse(town.split('const data=')[1].split(']], fonts=')[0]+']]')
 const cast=info[1][2].states[0].members
 // Travel has no inventory engine. Use its approved journey example and current damage.
 cast[0].items.find(t=>t.name==='Health').total=40
 cast[0].items.find(t=>t.name==='Health').threshold=120
 Object.assign(cast[0].items.find(t=>t.name==='Stamina'),{total:60,retain:6})
 const table=Object.fromEntries(JSON.parse(read(path.join(repo,'src/rules/tags.json'))).map(t=>[t.id,t.ruleText]))
 const hero=town.match(/const loadPlayers = Promise.all\(\[\["Rowan","([^"]+)"/)[1]
 const media={hero,room:travel?files.mRoom:files.bRoom,leather:travel?files.mLeather:files.bLeather,actors:files.actors,heads:files.heads}
 let view=town.slice(town.indexOf('function viewer('),town.indexOf('const files='))
 view=view.replace('canvas,place){','canvas,place,players,identity,theme){\n'+town.slice(town.indexOf('function playerFace('),town.indexOf('function viewer(')))
 .replace("const theme=tone('Riverside-Plaza','Windmill-Hills')","")
 .replaceAll("tone('Riverside-Plaza','Windmill-Hills')",'theme')
 .replace("const notes = {","const notes = {")
 .replace("return notes[q.name] || 'Select a Tag below for its rules.'","return notes[q.name] || q.labels.map(t=>'['+t+']').join(' ')")
 .replace("return overrides[rec] || q.rule[j]","return q.rule[j] || overrides[rec] || rec")
 return local('party.js')+'\nconst travelBuild='+JSON.stringify(cast)+'\nconst rosterPanel=explorerParty('+(travel?'canvas':'screen')+','+travel+','+JSON.stringify(travel?{}:table)+','+JSON.stringify(media)+','+fonts+','+view+',scheme.slug)\n'
}
function explorer(s,travel){
 s=s.replaceAll("measure(text, title) <=", "[...text].every(ch=>title[ch]) && measure(text, title) <=")
 .replaceAll("big&&measure(text,title)<=", "big&&[...text].every(ch=>title[ch])&&measure(text,title)<=")
 .replaceAll("big&&measure(s,title)<=", "big&&[...s].every(ch=>title[ch])&&measure(s,title)<=")
 .replace("const pad=Math.ceil(measure(label,title)/2)", "const pad=Math.ceil(measure(label,[...label].every(ch=>title[ch])?title:body)/2)")

 const status=`const cond=w.defeated?'Defeated':w.damage?'Wounded':'Not Wounded'
  const inkState=w.defeated?'defeated':w.damage?'wounded':'healthy'
  box(d,8,64,124,14,ink,2)
  box(d,9,65,122,12,scheme.backing[0],1)
  box(d,9,65,66,12,w.defeated?0x773241:w.damage?0x643547:scheme.primary[1],1)
  txt(cond,67,portraits.statusColors[inkState],false,41,62)
  txt(layout.balance(w.wealth,t=>measure(t,body),53),67,portraits.statusColors.wealth,false,129,53,'right')
  // Keep the unbanked amount separate from the condition.
  `
 s=patch(s,/box\(d,5,64,130,13,[^]*?false,130,60,'right'\)/,status)
 s=s.replace('box(d,5,y,131,15,ink);box(d,6,y+1,129,13','box(d,8,y,124,15,ink);box(d,9,y+1,122,13')
 .replace("text=clean(text)","text=layout.short(clean(text),max,s=>measure(s,body))")
 .replace("assert(len <= max, s + ' exceeds ' + max)",`if(len>max)return print(layout.short(s,max,t=>measure(t,body)),x,y,max,{...opt,big:false})`)
 .replace(/ \}else if\(mode==='party'\)\{[^]*?btn\('Back',227,close\)\n/,"\n")
 // Keep the arrow pad aligned to the bottom command rail.
 s=s.replace("x=84+24*u,y=217+24*v","x=83+24*u,y=216+24*v")
 .replace("button(84,217,24,24","button(83,216,24,24").replace("hit('Stop',84,217","hit('Stop',83,216")
 .replaceAll('box(d,92,225','box(d,91,224')
 .replace("btn('Menu',230,","btn('Menu',229,")
 // Keep the map intact. Collapse the tall Party and Menu keys only when the risk line is present.
 s=s.replace(/btn\('Party',194,\(\)=>openPanel\('party'\),false,8,47,34\)\s+btn\('Menu',229,\(\)=>openPanel\('menu'\),false,8,47,34\)/,
 `if(w.atRisk){
    box(d,8,194,48,17,scheme.backing[0],2)
    txt('At Risk',194,gold,false,32,47)
    txt(String(w.atRisk),202,cream,false,32,47)
  }
  btn('Party',w.atRisk?212:194,()=>openPanel('party'),false,8,47,w.atRisk?24:33)
  btn('Menu',w.atRisk?238:229,()=>openPanel('menu'),false,8,47,w.atRisk?24:33)`)
 if(travel){
   s=s.replace('id="eight"', 'hidden id="eight"').replace('id="compare"','hidden id="compare"').replace('</style>','[hidden]{display:none!important}</style>')
    .replace('id="four"','hidden id="four"')
    .replace(/<p><b>4-Way[^]*?<p><b>Grid/,'<p>Space inspects the closest site or dismisses an interaction. Use the arrows to select and Enter to choose.</p>\n<p><b>Grid')
    .replace(' and clear visits','').replace(' Compare replays your route in both modes.',' Space inspects or dismisses.')
    .replace("if(key==='4'||key==='8')switchMode(+key)","if(key==='4')switchMode(4)").replace("else if(key==='c')compare()","")
    .replace("el('eight').onclick=()=>switchMode(8)","").replace("el('compare').onclick=compare","")
    .replace('aria-label="Controls and comparison help"','aria-label="Travel Controls"')

    .replace(/function discover\(\)\{[^]*?\n\}/,'').replaceAll('discover()','')
   .replace('found:[],','').replace('w.found.length,','').replace(",found:w.found.join(',')",'')
   .replace('w.found.includes(a.id)?mint:','').replace(/ *if\(w\.found.includes\(a.id\)\)bar\(170,'Visit Recorded',gold\)/,'')
   .replace(",done=t.type==='vista'&&w.found.includes(t.id)",'').replace("(done?'Recorded · ':'')+",'').replace('cleared||done?','cleared?')
   .replace("'E to Inspect'","'E / Enter / Space'").replace("'Esc to Stop or Go Back'","'Space / Esc to Return'")
   .replace("function openPanel(next,idx=nearby(),p=0){",`let travelFocus=-1
function openPanel(next,idx=nearby(),p=0){
 travelFocus=-1
 if(next==='party')rosterPanel.reset()`)
   .replace(' panel();lastPanel=panelKey()',` if(mode==='party')rosterPanel.draw();else panel()
 const chosen=liveButtons[travelFocus]
 if(chosen&&mode!=='walk'){c.strokeStyle='#fff2bb';c.lineWidth=2;c.strokeRect(681+2*chosen.x,chosen.y*2+1,chosen.width*2-2,chosen.height*2-2)}
 lastPanel=panelKey()`)
   .replace("if(d>=0&&!pair&&mode==='walk'){",`if(e.target.tagName==='BUTTON'&&(key===' '||key==='enter'))return
 if(!pair&&mode!=='walk'&&d>=0){
   e.preventDefault();if(!e.repeat&&liveButtons.length){
    const size=liveButtons.length,step=d===1||d===2?1:-1
    travelFocus=travelFocus<0?(step===1?0:size-1):(travelFocus+step+size)%size
    redraw()
   }
   return
 }
 if(!pair&&['e','enter',' ','escape'].includes(key)){
   e.preventDefault();if(e.repeat)return
   if(mode==='walk'){
     if(key==='escape'||segment||queue.length){halt();say('');redraw()}else inspect()
   }else if((key==='e'||key==='enter')&&liveButtons[travelFocus])liveButtons[travelFocus].fn()
   else if(mode==='party')rosterPanel.act('back')
   else back()
   return
 }
 if(d>=0&&!pair&&mode==='walk'){`)
   .replace('async function init(){',partySource(true)+'\nasync function init(){\n await rosterPanel.ready')
   .replace('const id=mode+','const id=mode+')
   .replace('scene(el(\'examples\').value);fit()', "scene(el('examples').value);fit();canvas.tabIndex=0;canvas.focus({preventScroll:true})")
 }else{
   s=s.replace("if(x>=680){\n  const u=(x-680)","if(mode==='party'||x>=680){\n  const u=(x-680)")
   .replace('function redraw(){fieldView();panelView();drawSelection();',`function redraw(){if(mode==='party'){rosterPanel.draw()}else{fieldView();panelView()}drawSelection();`)
   .replace("if(safe[mode])openPanel(safe[mode])","if(mode==='party')rosterPanel.act('back');else if(safe[mode])openPanel(safe[mode])")
   .replace("function openPanel(id){",`function openPanel(id){
   if(id==='party')rosterPanel.reset()
   if(id!==mode)listPage=0`)
   const key=s.indexOf('async function start(){')
   if(key<0)throw Error('missing start')
   s=s.slice(0,key)+partySource(false)+s.slice(key).replace('async function start(){','async function start(){\n await rosterPanel.ready')
 }
 return s
}


function dungeon(n){
 let s=get('09d-v2',n+'.html')
 // Extra review states use the same study's actions, with a longer roster and more choices.
 s=patch(s,'const studies={',`let listPage=0
 function crowded(){
   const build=structuredClone(j.party.build)
   const root=build.skills.find(q=>q.fn==='Independent')
   for(const name of ['Glim','Briar','Coal','Frost','Wick']){
      build.skills.push({...structuredClone(root),name})
      build.independent.push({...structuredClone(build.independent[0]),ownerSkill:name})
   }
   for(const name of ['Morning Spring','Winter Spring','Summer Spring']){
     build.skills.push({...structuredClone(build.skills.find(q=>q.name==='Silver Spring')),name})
   }
   build.skills.push(engine.generateSkill(0,{name:'Summer Rain',points:150,required:['function.action','effect.recover','range.any','restriction.others','restriction.if-wounded',{id:'restriction.charges',n:2}]}))
   j.party=engine.party(build,65)
   j.party.field.forEach((u,i)=>u.damage=i?14:94)
   j.identity.name='Willow Brightwood'
   sync()
 }
 const many=[...baseCamp,crowded,startCamp]
 const studies={
 'Party View':[...baseCamp,()=>{rosterPanel.reset();mode='party'}],
 'Four Digit Wealth':[...baseCamp,()=>{w.wealth=9876;w.atRisk=150;mode='walk'}],
 'Five Digit Wealth':[...baseCamp,()=>{w.wealth=10000;mode='walk'}],
 'Wounded and At Risk':[...baseCamp,()=>mode='walk'],
 'Seven Members':[...many,()=>{play({type:'activity',actor:'player/Pip'});mode='members'}],
 'Seven Activities':[...many,()=>mode='actor'],
 'Party Recovery':[...many,()=>{choice='Kindle';mode='skill'}],
 'Six Targets':[...many,()=>{choice='Summer Rain';mode='skill'}],
 'Large Party Summary':[...many,()=>mode='finish'],`)
 s=s.replace("function resetSession(){","function resetSession(){listPage=0;")
 .replace("function setMode(id){","function setMode(id){listPage=0;")
 .replace('function activities(){',`function pager(length,capacity,y){
    const pg=layout.slice(listPage,length,capacity)
    listPage=pg.page
    if(pg.pages>1){
      const shift=dir=>()=>{listPage=(pg.page+pg.pages+dir)%pg.pages;selected=-1;redraw()}
      btn('Prev',y,shift(-1),false,8,40,25)
      txt((pg.page+1)+' / '+pg.pages,y+9,gold,false,70,41)
      btn('Next',y,shift(1),false,92,40,25)
    }
    return pg
 }
 function activities(){`)
 .replace("function option(title,to,main=false){action(title,y,to,main,27);y+=31}","const actions=[];function option(title,to,main=false){actions.push({title,to,main})}")
 .replace("if(used!==undefined&&!names.length)",`const choices=pager(actions.length,4,195)
   for(const a of actions.slice(choices.start,choices.end)){action(a.title,y,a.to,a.main,27);y+=31}
   if(used!==undefined&&!names.length)`)
 .replace("for(const [i,targets] of groups.entries()){",`const pg=pager(groups.length,groups.length>3?2:3,192)
    for(const [i,targets] of groups.slice(pg.start,pg.end).entries()){`)
 s=patch(s,/     j.party.field.forEach\(\(u,i\)=>\{\s+const y=55[^]*?action\('End Scene',227/,`     const hasLog=j.camp.log.length>0
     const pg=pager(j.party.field.length,3,183)
     for(let i=pg.start;i<pg.end;i++){
       const u=j.party.field[i],used=j.camp.used[u.id],y=51+(i-pg.start)*43
       const canAct=(used===undefined&&engine.canRest(u))||availableSkills(u).length
       if(canAct)action(playerName(u),y,()=>{member=i;openPanel('actor')},true,26)
       else banner(y+5,playerName(u))
       txt(u.damage+' / '+u.threshold+(canAct?'':used!==undefined?' · Done':' · Healthy'),y+29,canAct?cream:mint)
     }
     if(hasLog&&pg.pages>1){
       btn('Log',225,()=>{page=0;openPanel('history')},false,8,40,32)
       btn('End Scene',225,stepTo('finish'),false,50,82,32)
     }else{
      if(hasLog)action('Scene Log',187,()=>{page=0;openPanel('history')})
      action('End Scene',227`)
 s=s.replace("action('End Scene',227,'finish',false,30)","action('End Scene',227,'finish',false,30)}")
 .replace("const log=raw.flatMap(s=>wrap(s,245))",`const log=[...raw,...(j.party.marks.length?['Marked for Improvement',...j.party.marks.map(q=>q.name)]:[])].flatMap(s=>wrap(s,245))`)
 .replace(/   partyRows\(57\)[^]*?if\(pages>1\)action\('Next Page',169/, `   const pg=pager(j.party.field.length,5,150)
   partyRows(57,pg)
   if(pages>1)action('Next Page',188`)
 .replace("function partyRows(y){\n  for(const [i,u] of j.party.field.entries()){\n   row(playerName(u),u.damage+' / '+u.threshold,y+17*i,u.damage?gold:mint)",`function partyRows(y,pg){
  for(const [i,u] of j.party.field.slice(pg.start,pg.end).entries()){
   const v=u.damage+' / '+u.threshold
   txt(playerName(u),y+17*i,cream,false,13,108-measure(v,body),'left')
   txt(v,y+17*i,u.damage?gold:mint,false,127,72,'right')`)
 .replace(/     partyRows\(41\)[^]*?     action\('End Scene',185/,`     const pg=pager(j.party.field.length,5,137)
     partyRows(41,pg)
     const lines=['Check active Regenerate effects at scene end.']
     if(unused.length)lines.unshift([unused.length+' with no activity yet',gold],...unused.slice(pg.start,pg.end))
     card('End Scene',lines)
     action('End Scene',185`)
 .replace("const lines=['Check active","const finishRows=['Check active").replace("unused.length)lines.unshift","unused.length)finishRows.unshift").replace("card('End Scene',lines)","card('End Scene',finishRows)")
 .replace("txt('Rowan',30,","txt(j.identity.name,30,")
 .replace("function row(label,value,y,col=mint){\n   txt(label,y,cream,false,13,112", "function row(label,value,y,col=mint){\n   txt(label,y,cream,false,13,108-measure(String(value),body)")
 s=s.replace("card(p.displayName||p.name,[[tags,mint],info])",`const all=groups.length===1&&groups[0].length>1
   card(p.displayName||p.name,[[tags,mint],info,all&&[groups[0].map(id=>playerName(j.party.field.find(a=>a.id===id))).join(', '),gold]])`)
 .replace("action(label,122+32*i","action(all?'All Eligible Targets':label,122+32*i")
 if(!s.includes('const pg=pager(j.party.field.length,3'))throw Error(n)
 finish(n,explorer(s,false))
}
for(const n of ['Flooded-Belfry','Sunken-Kiln'])dungeon(n)
finish('Windmill-Hills',explorer(get('08i-v3','interactive/Windmill-Hills.html'),true))

