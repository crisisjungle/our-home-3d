// Offline checks. Exercise both views and every movie locally.
const {chromium}=require('playwright-core')
const {resolve,join}=require('node:path')
const {pathToFileURL}=require('node:url')
const {strict:assert}=require('node:assert')
const root=resolve(process.env.CAPTURE_ROOT||'/tmp/ai-runs/home/kirk-real','watch')
const url=pathToFileURL(join(root,'教会山·实景对照.html')).href
async function run(){
  const browser=await chromium.launch({channel:'chrome'})
  try{
    for(const [width,height] of [[1440,920],[390,844],[320,712]]){
      const errors=[]
      const p=await browser.newPage({viewport:{width,height},hasTouch:width<600})
      p.on('pageerror',e=>errors.push(e.message))
      p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,220))})
      p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('External request '+r.url())})
      await p.context().setOffline(true)
      await p.goto(url)
      const decode=()=>p.evaluate(()=>Promise.all([...document.images].map(img=>img.decode())))
      const overflow=()=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
      await decode()
      assert.equal(await overflow(),0)
      await p.screenshot({path:join(root,'compare-'+width+'.jpg'),quality:92})
      const slider=p.locator('#comparison')
      assert(await slider.isVisible())
      const box=await slider.boundingBox()
      assert(box.width>width*.55)
      const point=t=>[box.x+box.width*t,box.y+.46*box.height]
      await p.mouse.move(...point(.46))
      await p.mouse.down()
      await p.mouse.move(...point(.86),{steps:3})
      await p.mouse.up()
      assert(Math.abs(+await slider.getAttribute('aria-valuenow')-86)<=1)
      await slider.press('ArrowLeft')
      assert(Math.abs(+await slider.getAttribute('aria-valuenow')-83)<=1)
      await p.click('[data-mode=old]')
      await decode()
      assert.equal(await p.locator('#labelL').textContent(),'原版')
      await p.click('[data-mode=all]')
      await decode()
      assert.equal(await p.locator('#trio button').count(),3)
      await p.locator('#trio button').nth(1).click()
      assert.equal(await slider.getAttribute('aria-valuenow'),'100')
      await p.getByRole('button',{name:'航拍',exact:true}).click()
      await p.click('[data-mode=real]')
      await p.selectOption('#light','2')
      await decode()
      assert((await p.locator('#labelR').textContent()).includes('白昼'))
      assert.equal(await overflow(),0)
      await p.click('#full')
      await p.waitForFunction(()=>document.fullscreenElement||document.getElementById('stage').classList.contains('large'))
      await p.click('#close')
      await p.waitForFunction(()=>!document.fullscreenElement&&!document.getElementById('stage').classList.contains('large'))
      await p.getByRole('button',{name:'全部',exact:true}).click()
      const count=await p.locator('#rail button').count()
      assert(count>=20)
      let spring=0
      for(let i=0;i<count;i++){
        await p.locator('#rail button').nth(i).click()
        await decode()
        assert.equal(await overflow(),0)
        const data=await p.evaluate(()=>[document.getElementById('right').naturalWidth,document.querySelector('#credit a').href])
        assert(data[0]>=1000&&data[1].startsWith('https://'))
        const key=new URL(p.url()).hash.slice(1)
        if(['close137','pool135','fall137full'].includes(key)){
          assert.equal(await p.locator('#labelR').textContent(),'新版 · 春雾')
          const standard=key==='close137'?'白昼':'秋晴'
          assert.deepEqual(await p.locator('#light option').allTextContents(),['春雾',standard])
          await p.click('[data-mode=old]')
          await decode()
          assert.equal(await p.locator('#labelR').textContent(),'新版 · '+standard)
          await p.click('[data-mode=real]')
          await decode()
          assert.equal(await p.locator('#labelR').textContent(),'新版 · 春雾')
          spring++
        }
      }
      if(await p.evaluate(()=>JSON.parse(document.getElementById('data').textContent).views.some(v=>v.key==='close137')))
        assert.equal(spring,3)
      await p.click('#movies')
      const films=await p.locator('#rail button').count()
      assert(films>=10)
      for(let i=0;i<films;i++){
        await p.locator('#rail button').nth(i).click()
        await p.waitForFunction(()=>document.getElementById('video').readyState>=1)
        const valid=await p.evaluate(async()=>{
          const v=document.getElementById('video')
          v.muted=true
          await v.play()
          await new Promise(ok=>v.requestVideoFrameCallback(ok))
          v.pause()
          return v.duration>1&&v.videoWidth>=960&&!v.error
        })
        assert(valid)
        const marks=p.locator('#chapters')
        if(await marks.isVisible()){
          const last=await marks.locator('option').last().getAttribute('value')
          await marks.selectOption(last)
          await p.waitForFunction(at=>{
            const v=document.getElementById('video')
            return !v.seeking&&Math.abs(v.currentTime-Number(at))<.1
          },last)
          assert.equal(await overflow(),0)
        }
      }
      await p.click('#stills')
      assert(await slider.isVisible())
      assert.deepEqual(errors,[])
      console.log({width,height,count,films,errors})
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
