// node tests/europe-guide.cjs /absolute/path/to/guide.html [temporary-screenshot-folder]
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const fs=require('node:fs')
const assert=require('node:assert/strict')
const [file,evidence]=process.argv.slice(2)
if(!file)throw Error('Supply the offline guide')
const source=pathToFileURL(path.resolve(file)).href
async function run(){
  const browser=await chromium.launch({channel:'chrome',headless:true})
  try{
    const p=await browser.newPage({viewport:{width:1450,height:925}})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    const shot=async name=>{
      if(evidence)await p.screenshot({path:path.join(evidence,'guide-'+name+'.jpg'),quality:94})
    }
    await p.context().setOffline(true)
    await p.goto(source+'#ot1')
    const check=async pos=>{
      await p.waitForFunction(q=>video?.readyState>=2&&!video.seeking&&video.paused&&
        !shotFrame.hidden&&!sceneFrame.hidden&&+seek.value===q,pos,{timeout:5000})
      const pair=await p.evaluate(()=>{
        const t=document.createElement('canvas')
        t.width=video.videoWidth;t.height=video.videoHeight
        const source=t.getContext('2d')
        source.drawImage(video,0,0)
        const frames=halves.map((c,i)=>{
          const ctx=c.getContext('2d')
          let samples=0,difference=0,intensity=0
          for(let x=115;x<c.width;x+=305)for(let y=77;y<c.height;y+=150){
            const a=ctx.getImageData(x,y,1,1).data,b=source.getImageData(x,y+i*c.height,1,1).data
            intensity+=a[0]+a[1]+a[2]
            for(let j=0;j<3;j++)difference+=Math.abs(a[j]-b[j])
            samples++
          }
          return [samples,difference,intensity]
        })
        return {width:t.width,height:t.height,duration:video.duration,frames}
      })
      assert.deepEqual([pair.width,pair.height,pair.duration],[1120,1260,8])
      for(const [count,delta,energy] of pair.frames)assert.ok(count>=12&&delta<12*count&&energy>25*count,JSON.stringify(pair))
    }
    const seekTo=async pos=>{
      await p.evaluate(q=>{seek.value=q;seek.dispatchEvent(new Event('input'))},pos)
      await check(pos)
    }
    const play=async()=>{
      await p.click('#play')
      await p.waitForFunction(()=>video&&!video.paused&&video.currentTime>.4&&!shotFrame.hidden,null,{timeout:5500})
    }
    await play()
    await p.click('#play')
    await seekTo(24)
    await shot('ot1')
    await p.locator('#seek').press('ArrowRight')
    await check(25)
    await seekTo(95)
    await seekTo(0)
    await p.click('#in');await p.click('#wide')
    await shot('ot1-zoom')
    await p.keyboard.press('Escape')
    await p.click('#next')
    assert.equal(new URL(p.url()).hash,'#ot2')
    await p.setViewportSize({width:392,height:812})
    await seekTo(80)
    await shot('ot2-phone')
    await play()
    await p.click('#filmsTab')
    assert.ok(await p.evaluate(()=>video.paused))
    const river=p.locator('#films .film').filter({hasText:'Mixkit · 27452'})
    assert.equal(await river.count(),1)
    const where=new URL(await river.getByRole('link',{name:'去现场 ↗'}).getAttribute('href'))
    assert.deepEqual(Object.fromEntries(where.searchParams),{go:'bridge',view:'51',sky:'2'})
    await p.locator('#films .film').filter({hasText:'校舍山花与红瓦'}).getByRole('button',{name:'看对照'}).click()
    assert.equal(new URL(p.url()).hash,'#school75')
    assert.ok(await p.evaluate(()=>!video&&motion.hidden))
    await p.click('#filmsTab')
    await p.locator('#films .film').filter({hasText:'广场北花园'}).getByRole('button',{name:'同步看'}).click()
    await p.waitForFunction(()=>!video.paused&&video.currentTime>.34)
    assert.equal(new URL(p.url()).hash,'#ot1')
    await p.locator('.item').first().click()
    assert.ok(await p.evaluate(()=>!video&&shotFrame.hidden&&sceneFrame.hidden&&motion.hidden))
    const evidenceInfo=await p.evaluate(()=>({
      links:clips.length,pairs:pairs.length,shots:pairs.filter(r=>r.film).length,
      urls:pairs.map(r=>r.source),game
    }))
    const {links,pairs,shots,urls,game}=evidenceInfo
    assert.ok(fs.existsSync(new URL(game)))
    assert.ok(urls.every(url=>url.startsWith('https://')))
    assert.deepEqual(errors,[])
    console.log('Motion OK',{links,pairs,shots})
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
