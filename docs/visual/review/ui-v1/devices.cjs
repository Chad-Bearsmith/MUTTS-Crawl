const {chromium}=require('@playwright/test'),fs=require('node:fs'),path=require('node:path'),assert=require('assert/strict')
const root=path.join(__dirname,'out')
let sizes=[],issues=[],active,gestures=[],errorLog=[]
const wait=p=>p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))))
async function probe(b,name,dpr){
 const width=dpr===3?844:dpr===2?667:1366,height=dpr===3?390:dpr===2?375:768
 const p=await b.newPage({viewport:{width,height},deviceScaleFactor:dpr,offline:true,hasTouch:dpr>1,isMobile:dpr>1})
 p.on('pageerror',e=>errorLog.push([name,e.message.slice(0,108)]))
 p.setDefaultTimeout(8000)
 try{
 await p.setContent(fs.readFileSync(path.join(root,name+'.html'),'utf8'))
 await p.waitForFunction(k=>k==='Journey'?window.review?.s:k==='Combat'||k==='Windmill-Hills'?document.querySelector('canvas')?.getAttribute('aria-label'):k==='Crossings'?document.querySelector('canvas').dataset.view:window.done||window.failed,name)
 const sample=async(w,h)=>{
   await p.setViewportSize({width:w,height:h});await wait(p)
   const a=await p.evaluate(()=>{
    const canvas=document.querySelector('canvas'),rect=canvas.getBoundingClientRect(),z=devicePixelRatio
    return [rect.left,rect.top,rect.width,rect.height].map(q=>Math.round(q*z*1000)/1000)
   })
   sizes.push([name,dpr,w,h,...a])
   const [x,y,W,H]=a,k=w<=h?0:Math.floor(Math.min(w*dpr/960,h*dpr/540))
   if(Math.abs(W-960*k)>.06||Math.abs(H-540*k)>.06||x<0||y<0||x+W>w*dpr+.06||y+H>h*dpr+.06||[x,y].some(q=>Math.abs(q-Math.round(q))>.05))issues.push(sizes.at(-1))
 }
 await sample(width,height)
 if(dpr!==3){await sample(height,width);await sample(540,540);await sample(960/dpr,540/dpr);await sample(950/dpr,540/dpr);await sample(width,height)}
 if(dpr===3){
  const tap=async (x,y)=>{const box=await p.locator('canvas').first().boundingBox();await p.touchscreen.tap(box.x+box.width*x/960,box.y+box.height*y/540);await wait(p)}
  if(name==='Combat'){
   await tap(884,24)
   assert.equal(await p.evaluate(()=>state.reader),'log')
   gestures.push(name+' Log')
  }else if(name==='Windmill-Hills'||name.includes('Kiln')||name.includes('Belfry')){
    if(name==='Windmill-Hills')await p.evaluate(()=>scene('town'))
    else await p.evaluate(()=>review.scene('Wounded and At Risk'))
    for(let label of ['Party','tab1','back']){
      const point=await p.evaluate(l=>{const t=liveButtons.find(b=>b.label===l||b.key===l);return t&&[680+t.x*2+t.width,t.y*2+t.height]},label)
      if(!point)throw Error('Missing '+label)
      await tap(...point)
    }
    assert.equal(await p.evaluate(()=>mode),'walk')
    gestures.push(name+' Party / Equipment / Back')
  }else if(name==='Town'){
    const result=await p.evaluate(()=>{const a=ui.getHits().find(b=>b.key==='pick3');return [a.x+a.w/2,a.y+a.h/2]})
    await tap(...result);assert.equal(await p.evaluate(()=>review.s.i),3)
    gestures.push('Fourth party member')
  }else if(name==='Journey'){
    await p.evaluate(()=>review.act('main1'))
    await tap(632,496);assert.equal(await p.evaluate(()=>review.s.draft.page),1)
    gestures.push('Gallery pager')
  }
 }
 }catch(e){errorLog.push([name,dpr,e.message.slice(0,145)])}
 finally{await p.close()}
}
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']})
 try{
 for(const name of fs.readdirSync(root).filter(f=>f.endsWith('.html')&&f!=='index.html').map(f=>f.slice(0,-5))){
  await Promise.all([1,2,3].map(d=>probe(b,name,d)))
 }
 const result={sizes,issues,errorLog,gestures}
 fs.writeFileSync(path.join(__dirname,'devices.json'),JSON.stringify(result,null,1))
 console.log(JSON.stringify([sizes.length,issues.length,issues.slice(0,14),errorLog.slice(0,8),gestures]))
 if(issues.length||errorLog.length)process.exitCode=1
 }finally{await b.close()}
})()
