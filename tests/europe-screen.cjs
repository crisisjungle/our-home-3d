const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL,fileURLToPath}=require('node:url')
const {cuts,segments,duration}=require('../scripts/europe/itinerary.cjs')
const pairs=require('../scripts/europe/pairs.cjs')
const url=pathToFileURL(path.resolve(process.argv[2])).href
const target=process.argv[3]
async function run(){
  const b=await chromium.launch({channel:'chrome',headless:true})
  const errors=[]
  try{
    const p=await b.newPage()
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,120))})
    p.on('pageerror',e=>errors.push(e.message))
    p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
    await p.goto(url)
    await p.waitForFunction(()=>document.querySelector('video').readyState>=1,null,{timeout:10000})
    const durationOnDisk=await p.locator('video').evaluate(v=>v.duration)
    assert(Math.abs(durationOnDisk-duration)<.03)
    for(const [w,h]of [[1374,830],[394,852],[820,780],[1500,910]]){
      await p.setViewportSize({width:w,height:h})
      const [a,count,loaded]=await p.evaluate(()=>[document.documentElement.scrollWidth,document.images.length,Array.from(document.images).every(i=>i.naturalWidth>100)])
      assert.equal(a,w)
      assert.equal(count,segments.length)
      assert(loaded)
      if(target)await p.screenshot({path:path.join(target,'player'+w+'.jpg'),quality:90})
    }
    const snap=async()=>p.evaluate(()=>[document.querySelector('video').paused,document.querySelector('video').currentTime,
      document.getElementById('travel').href,document.getElementById('photo').getAttribute('href'),document.querySelector('.chapter[aria-current]').textContent])
    await p.locator('#play').click()
    await p.waitForFunction(()=>!document.querySelector('video').paused&&document.querySelector('video').currentTime>.25)
    const result=await snap()
    assert.equal(result[0],false)
    assert(fs.statSync(fileURLToPath(result[2])).size>50000000)
    for(const [i,[t,chapter]] of segments.entries()){
      await p.locator('.chapter').nth(i).click()
      await p.waitForFunction(t=>{
        const video=document.querySelector('video')
        const n=+new URL(document.getElementById('travel').href).searchParams.get('frame')
        return !video.paused&&!video.seeking&&video.currentTime>=t&&video.currentTime<t+1.5&&n>=24*t&&n<24*(t+1.5)
      },t,{timeout:5600})
      assert((await snap())[4].endsWith(chapter))
      if(i===7&&target)await p.screenshot({path:path.join(target,'playerNave.jpg'),quality:87})
    }
    await p.locator('video').evaluate(v=>v.pause())
    let aligned=0
    for(const c of cuts){
      const t=c.start+c.seconds*.5
      await p.locator('video').evaluate(async(v,t)=>{
        if(Math.abs(v.currentTime-t)>.001)await new Promise(resolve=>{
           v.addEventListener('seeked',resolve,{once:true})
           v.currentTime=t
        })
      },t)
      const [paused,s,link,photo]=await snap()
      assert(paused&&Math.abs(s-t)<.04)
      const search=new URL(link).searchParams
      assert(Math.abs(+search.get('frame')-t*24)<1.2,'jump frame '+t)
      assert.equal(search.get('go'),c.id)
      assert.equal(+search.get(c.inside?'inside':'view'),c.view)
      const ref=pairs.find(q=>q.id===c.id&&q.index===c.view&&!!q.indoor===!!c.inside)
      if(ref){
        assert.equal(new URL(photo,url).searchParams.get('match'),ref.key)
        aligned++
      }else assert.equal(photo,null)
    }
    await p.goto(url+'?t=256')
    await p.waitForFunction(()=>document.querySelector('video').readyState>=2)
    assert((await snap())[4].includes('后殿'))
    const at=await snap()
    assert(at[0]&&Math.abs(at[1]-256)<.1)
    assert.deepEqual(errors,[])
    console.log('Player OK',durationOnDisk,segments.length,'chapters,',cuts.length,'takes,',aligned,'photo links, 4 sizes')
  }finally{await b.close()}
}
run().catch(e=>{console.error(String(e.stack||e).slice(0,1300));process.exitCode=1})
