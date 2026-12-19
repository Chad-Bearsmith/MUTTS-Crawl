// Tests only the self-contained review export, with no server and no game.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const {chromium} = require('@playwright/test');
const dir = path.resolve(process.argv[2]||'/workspace/shared/downloads/Batch-10c-v1','Review');
const html = fs.readFileSync(path.join(dir,'Listening-Room.html'),'utf8');
const checks=[], audio=[];
async function verifyAudio(p) {
  const res=await p.evaluate(async()=>{
    const log=[];
    for(let i=0;i<5;i++)await musicBuffer(i);
    for(let i=5;i<11;i++)sample(i);
    const size=cache.reduce((sum,b)=>sum+b.length*b.numberOfChannels*4,0);
    log.push('Five tracks and six effects take '+size+' bytes of decoded stereo float PCM.');
    for (const [i,entry] of [[0,false],[0,true],[4,true],[4,false]]) {
      const b=await audition(i,entry), start=entry?36000:0;
      const n=b.length-start, count=5;
      const offline=new OfflineAudioContext(2,start+count*n,32000);
      const v=offline.createBufferSource();v.buffer=b;v.loop=true;v.loopStart=start/32000;v.connect(offline.destination);v.start();
      const out=await offline.startRendering();let mismatch=0;
      for(let ch=0;ch<2;ch++){
        const raw=b.getChannelData(ch),samples=out.getChannelData(ch);
        for(let j=0;j<samples.length;j++)if(samples[j]!==raw[j<start?j:start+(j-start)%n])mismatch++;
      }
      if(mismatch)throw Error('Loop mismatch '+mismatch);
      log.push((entry?'To Arms into ':'')+tr[i][0]+' · 5 cycles, 0 different samples.');
    }
    for(const i of [2,3]){
      const b=await audition(i,true), a=cache[i], off=b.length-a.length;
      for(let c=0;c<2;c++){
        const x=b.getChannelData(c),y=a.getChannelData(c);
        for(let j=0;j<y.length;j++)if(x[j+off]!==y[j])throw Error('cue changed');
      }
      log.push(tr[i][0]+' starts at '+off+' frames. All samples match the isolated cue.');
    }
    log.push('Maximum extra memory for all four contextual buffers is '+Object.values(auditions).reduce((sum,b)=>sum+b.length*8,0)+' bytes of PCM.');
    const n=32000*8, o=new OfflineAudioContext(2,n,32000);
    const lim=o.createDynamicsCompressor();
    lim.threshold.value=-2;lim.ratio.value=20;lim.knee.value=0;lim.attack.value=.001;lim.release.value=.1;
    const g=o.createGain();g.gain.value=.82;lim.connect(g);g.connect(o.destination);
    for(let k=0;k<=6;k++){
      const s=o.createBufferSource();s.buffer=k===0?auditions[0]:cache[k+4];s.connect(lim);s.start(k===0?0:1.125);
    }
    const result=await o.startRendering();let peak=0;
    for(let c=0;c<2;c++)for(const v of result.getChannelData(c))peak=Math.max(Math.abs(v),peak);
    if(!(peak<1))throw Error('clip');
    log.push('Boss entrance with six simultaneous Pulse effects at maximum volume · '+(20*Math.log10(peak)).toFixed(2)+' dBFS.');
    return log;
  });
  audio.push(...res);
}
async function test(browser,width,height,scale,touch){
  const p=await browser.newPage({offline:true,viewport:{width,height},deviceScaleFactor:scale,hasTouch:touch,isMobile:touch});
  const errs=[],device=width+'x'+height+'@'+scale;
  p.setDefaultTimeout(7000);
  p.on('pageerror',e=>errs.push(e.message));
  await p.setContent(html,{waitUntil:'load',timeout:35000});
  const press=id=>touch?p.locator('#'+id).tap():p.locator('#'+id).click();
  const play=()=>p.waitForFunction(()=>playing&&!loading);
  await p.evaluate(()=>$('scene').decode());
  await p.screenshot({path:'/tmp/room-10c-'+width+'.png',scale:'css'});
  const dims=await p.evaluate(()=>{
    const b=$('scene').getBoundingClientRect(),k=b.width*devicePixelRatio/960;
    return [k,document.documentElement.scrollWidth-innerWidth,document.documentElement.scrollHeight-innerHeight,Math.abs(b.left*devicePixelRatio-Math.round(b.left*devicePixelRatio))];
  });
  console.log(device,dims);
  assert(dims[0]>0&&Math.abs(dims[0]-Math.round(dims[0]))<.001&&dims[1]<=0&&dims[2]<=0&&dims[3]<.035);
  if(touch)await press('play');else await p.keyboard.press('Space');
  await play();
  await press('seam');await play();
  await p.waitForFunction(()=>time()>81&&time()<84);
  if(!touch)await verifyAudio(p);
  await p.waitForFunction(()=>playing&&time()<8);
  await press('play');
  await press('entry');await play();
  assert(await p.evaluate(()=>context&&song.src.loopStart===1.125));
  await press('next');await play();
  await p.waitForFunction(()=>!playing&&!loading&&offset===0);
  await press('seam');await play();
  assert(await p.evaluate(()=>track===4&&context&&song.src.loopStart===1.125));
  for(const i of [0,1,2,3,4]){
    await p.selectOption('#tracks',String(i));await play();
    if(i===2||i===3){await press('entry');await play();assert(await p.evaluate(()=>context&&!song.src.loop))}
    await p.evaluate(()=>$('scene').decode());
    assert.equal(await p.evaluate(()=>$('scene').naturalWidth),960);
  }
  await p.evaluate(()=>{$('seek').value=6;$('seek').dispatchEvent(new Event('input'))});await play();
  assert(await p.evaluate(()=>time()>=6&&time()<10));
  for(let i=0;i<6;i++)await press('f'+i);
  assert.equal(await p.locator('#cue').textContent(),'Recovery');
  await press('mute');await p.waitForFunction(()=>bus.gain.value<.001);
  await press('mute');await p.waitForFunction(()=>bus.gain.value>.999);
  await press('play');assert(await p.evaluate(()=>!playing&&!loading));
  await press('prev');assert.equal(await p.evaluate(()=>track),3);
  assert.deepEqual(errs,[]);
  checks.push(device+' · '+dims[0]+'× still · '+(touch?'touch':'keyboard and pointer')+' · all controls fit · five tracks, two entrances, two endings, loop, one-shot stop, seek, six effects and mute passed.');
  await p.close();
}
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
 try{
   checks.push('Offline Chromium '+browser.version()+' · HTML supplied in memory · simulated devices');
   for(const size of [[1366,768,1,false],[844,390,2,true],[1024,440,3,true],[667,375,3,true]])await test(browser,...size);
   fs.writeFileSync(path.join(dir,'Browser-Checks.txt'),checks.join('\n')+'\n');
   fs.writeFileSync(path.join(dir,'Web-Audio-Checks.txt'),audio.join('\n')+'\n');
   console.log('PASS',audio);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
