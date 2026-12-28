// Usage: node tests/europe-film.cjs <scene.html> [directory of recorded takes] [screenshots]
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url')
const {cuts,duration}=require('../scripts/europe/itinerary.cjs')
const url=pathToFileURL(path.resolve(process.argv[2]||'教堂之城·飞屋旅行.html')).href
const film=process.argv[3],output=process.argv[4]
const exposures=cuts.map((c,i)=>{
  if(!film)return null
  const info=JSON.parse(fs.readFileSync(path.join(film,'s'+String(i).padStart(2,'0')+'.json'),'utf8'))
  for(const k in c)assert.deepEqual(c[k],info[k])
  return info.positions
})
async function run(){
  const b=await chromium.launch({headless:true,channel:'chrome'})
  const errors=[]
  try{
    const page=await b.newPage({viewport:{width:960,height:540}})
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
    page.on('pageerror',e=>errors.push(e.message))
    page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
    const n=24*256
    await page.goto(url+'?qa&clean&frame='+n,{timeout:130000})
    await page.waitForFunction(()=>document.documentElement.dataset.ready,null,{timeout:120000})
    assert.equal(await page.evaluate(()=>document.documentElement.dataset.ready),'true',errors.join(' / '))
    const atStart=await page.evaluate(()=>[europe.flight.state.id,europe.flight.state.roomView,europe.t])
    assert.equal(atStart[0],'milan')
    assert.equal(atStart[1],181)
    assert.equal(atStart[2],(n+.5)/24+6.73)
    if(output)await page.screenshot({path:path.join(output,'filmResume.jpg'),quality:94})
    let count=0,maxDelta=0
    const blocked=[]
    for(const [i,c] of cuts.entries()){
      const checks=await page.evaluate(async({c,spots})=>{
        const {flight:f,world:w}=europe,cam=w.camera,s=f.state
        const value=(a,b)=>Math.max(...a.map((x,j)=>Math.abs(x-b[j])))
        const point=()=>[...cam.position.toArray(),...cam.quaternion.toArray(),cam.fov]
        const results=[]
        for(const [j,k] of [0,Math.floor(12*c.seconds),24*c.seconds-1].entries()){
          const time=await f.filmFrame(24*c.start+k)
          if(!time||s.id!==c.id||s.sky!==(c.sky||0)||(c.inside?s.roomView:s.view)!==c.view||
              (s.mode==='inside')!==!!c.inside)throw Error('Wrong scene '+c.id+' '+k)
          const a=point()
          if(!a.every(Number.isFinite))throw Error('Bad camera')
          const bias=spots?value(spots[j],a):0
          for(let r=0;r<4;r++)f.tick(.041667)
          if(value(a,point())>1e-7)throw Error('Continued motion '+c.id+' '+k)
          f.turn(.113,.063)
          if(value(a,point())<.0001)throw Error('Turn locked '+c.id+' '+k)
          let moved=false
          for(const key of ['KeyW','KeyD','KeyA','KeyS']){
            f.input.keys.add(key)
            for(let r=0;r<6;r++)f.tick(1/60)
            f.input.keys.clear()
            if(value(a.slice(0,3),point())>.018){moved=true;break}
          }
          f.resetMove()
          results.push({bias,moved,mode:s.mode})
        }
        return results
      },{c,spots:exposures[i]})
      for(const [j,test] of checks.entries()){
        count++
        maxDelta=Math.max(maxDelta,test.bias)
        if(!test.moved)blocked.push([i,j,c.id,c.view,test.mode])
        if(test.bias>.001)console.log('Changed exposure',i,j,test.bias)
      }
      if(i%12===11)console.log('Film frame checks',count,'positions, largest axis drift',maxDelta)
      assert.deepEqual(errors,[])
    }
    for(const j of [-1,.1,24*duration])assert.equal(await page.evaluate(f=>europe.flight.filmFrame(f),j),null)
    console.log('Checked',cuts.length,'shots,',count,'poses, largest axis drift',maxDelta,'blocked',JSON.stringify(blocked))
    assert(maxDelta<.001)
    assert.deepEqual(blocked,[])
    assert.deepEqual(errors,[])
  }finally{await b.close()}
}
run().catch(e=>{console.error(String(e.stack||e).slice(0,1300));process.exitCode=1})
