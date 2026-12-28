const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs'),path=require('node:path')
const assert=require('node:assert/strict')
const file=path.resolve(process.argv[2]||'教堂之城·飞屋旅行.html')
const out=process.argv[3]||''
const url=pathToFileURL(file).href
async function run(){
  const b=await chromium.launch({headless:true,channel:'chrome'})
  try{
    const p=await b.newPage({viewport:{width:1280,height:800}})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,230))})
    p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
    const shot=async name=>{if(out)await p.screenshot({path:path.resolve(out,'plates-'+name+'.jpg'),quality:90})}
    const done=()=>p.waitForFunction(()=>document.querySelector('#proof').getAttribute('aria-busy')==='false'&&europe.ui.photos.active())
    await p.goto(url+'?qa&go=francis&inside=0&match=fr4',{timeout:120000})
    await p.waitForFunction(()=>document.documentElement.dataset.ready,null,{timeout:90000})
    assert.equal(await p.evaluate(()=>document.documentElement.dataset.ready),'true',errors.join('\n'))
    assert.deepEqual(errors,[])
    await done()
    await shot('first')
    const current=()=>p.evaluate(()=>europe.ui.photos.current.key)
    assert.equal(await current(),'fr4')
    async function checkFrame(){
      return p.evaluate(()=>{
        const {world:w,ui,flight:f}=europe,cam=w.camera,gl=w.renderer.getContext(),q=ui.photos.current
        const port=document.getElementById('proof-port').getBoundingClientRect(),scene=document.getElementById('city').getBoundingClientRect()
        const right=document.getElementById('proof-right'),left=document.getElementById('proof-left')
        const photo=document.getElementById('proof-photo')
        const same=['left','top','width','height'].every(k=>Math.abs(scene[k]-port[k])<.2)
        const aspect=q.frame[0]/q.frame[1]
        return [q.key,cam.userData.proofKey===q.key&&same&&Math.abs(cam.aspect-aspect)<.0001&&cam.fov===q.fov&&
          Math.abs(cam.projectionMatrix.elements[9]+(q.shift||0))<.0001&&
          Math.abs(cam.projectionMatrix.elements[8]-(q.hShift||0))<.0001&&
          Math.abs(scene.height*aspect-scene.width)<2&&photo.naturalWidth>100&&
          w.renderer.info.render.triangles>100&&gl.getError()===0&&!gl.isContextLost()&&
          q.id===f.state.id&&q.indoor===!!w.indoor&&
          (q.key==='roof29'?Math.abs(cam.userData.cylinder?.focalWidth-q.camera.cylinder.focalWidth)<1e-8&&
            Math.abs(cam.userData.cylinder?.axisY-q.camera.cylinder.axisY)<1e-8:!cam.userData.cylinder)&&
          (!q.camera||q.camera.eye.every((x,i)=>Math.abs(x-cam.position.getComponent(i))<1e-5))&&
          (port.width<174||(!right.hidden&&!left.hidden))]
      })
    }
    assert.equal((await checkFrame())[1],true)
    const port=await p.locator('#proof-port').boundingBox()
    await p.mouse.move(port.x+port.width*.5,410);await p.mouse.down()
    await p.mouse.move(port.x+port.width*.713,456);await p.mouse.up()
    assert.ok(Math.abs(+(await p.locator('#proof-edge').getAttribute('aria-valuenow'))-71)<=1)
    await p.click('#proof-detail');await shot('detail')
    await p.keyboard.press('Escape')
    assert.ok(await p.locator('#proof-sheet').isHidden())
    const pos=()=>p.evaluate(()=>europe.world.camera.position.toArray())
    const old=await pos()
    await p.click('#proof-explore')
    assert.deepEqual(await pos(),old)
    assert.ok(!await p.evaluate(()=>europe.world.camera.view?.enabled))
    await p.evaluate(()=>europe.draw(true))
    await shot('walk')
    await p.keyboard.press('r')
    await done();assert.equal(await current(),'fr4')
    await p.click('#proof-next');await done()
    assert.equal(await current(),'fr6')
    await p.setViewportSize({width:390,height:844})
    await p.selectOption('#proof-choose','fr14');await done()
    await shot('mobile')
    assert.equal((await checkFrame())[1],true)
    await p.click('[data-mix="0"]')
    assert.equal(await p.locator('#proof-edge').getAttribute('aria-valuenow'),'0')
    await p.click('#proof-explore')
    await p.evaluate(()=>europe.draw(true))
    await shot('phone')
    const startMap=performance.now()
    await p.click('[data-do="map"]')
    const mapDelay=performance.now()-startMap
    console.log('Open map from an interior',Math.round(mapDelay),'ms')
    await shot('map')
    const conflicts=await p.locator('.chart button').evaluateAll(items=>items.flatMap((el,i)=>{
      const a=el.getBoundingClientRect()
      return items.slice(i+1).flatMap(v=>{
        const b=v.getBoundingClientRect()
        return Math.hypot(b.x-a.x,b.y-a.y)<Math.min(a.width,a.height)-1?[[el.title,v.title]]:[]
      })
    }))
    assert.deepEqual(conflicts,[])
    // This path opens a map after entering an interior directly from the
    // catalogue, before any frame of the exterior has been rendered.
    const land=await p.locator('.chart img').evaluate(async img=>{
      await img.decode()
      if(img.naturalWidth!==1152||img.naturalHeight!==720||!img.src.startsWith('data:image/webp'))return 0
      const c=document.createElement('canvas')
      c.width=160;c.height=100
      const ctx=c.getContext('2d')
      ctx.drawImage(img,0,0,160,100)
      const a=ctx.getImageData(0,0,160,100).data
      let lit=0
      for(let i=0;i<a.length;i+=4)if(a[i]>20)lit++
      return lit/16000
    })
    assert.ok(land>.7,'Map is missing its streets, lit fraction '+land)
    await p.keyboard.press('Escape')
    await p.click('[data-do="photos"]')
    await done()
    await p.setViewportSize({width:1168,height:755})
    const checks=await p.evaluate(()=>europe.ui.photos.frames.map(t=>t.key))
    assert.ok(checks.length>=253)
    assert.equal(checks.length,new Set(checks).size)
    for(const key of ['school75','school110','school109','school134','castQ37','castQ67','castQ105','castQ114','pioBay','pioGiacomo','pioShields','pioMartyrdom','pioCrossSide','castW2','castD162','dedication155','dedication168','npNic_12','filippoArchinto','vestry127','vestry198','c0_2','c0_4','vitM56','bart2025','bartBack','mondragone','caracciolo','vitM11','vitM72','vitY31','vitY4','eve7','eve9','portale22','raza56','raza47','raza48','raza57','row10','row19','row33','southGospelStudy','gospelWheelStudy','choirrose','choirchoir','loretoin_1','loretoin_9','visconti62'])assert.ok(checks.includes(key),key)
    const westPipes=()=>p.evaluate(()=>europe.world.indoor.group.children
      .filter(o=>o.name.startsWith('Vitus · gren')).map(o=>o.visible))
    for(const key of ['vitWest','vitOrgan','vitWest']){
      await p.evaluate(key=>europe.ui.photos.show(key),key)
      const pipes=await westPipes()
      assert.ok(pipes.length>=1&&pipes.every(v=>v===(key==='vitOrgan')),'West loft era '+key)
    }
    await p.click('#proof-explore')
    assert.ok((await westPipes()).every(Boolean),'Organ not restored on leaving a 2022 photo')
    await p.evaluate(()=>europe.ui.photos.show('underwood'))
    await shot('archive')
    assert.ok(await p.evaluate(()=>europe.world.camera.near>80))
    await p.click('#proof-explore')
    assert.ok(await p.evaluate(()=>{
      const {world:w,flight:f}=europe
      return !w.camera.view?.enabled&&w.camera.near<2&&w.camera.position.y>20&&f.state.mode==='air'
    }),'Historical near plane survived return to live plaza')
    // Reference and walk photographs show different furniture. Verify
    // both the visible controls and the collision mesh at a kneeler.
    await p.evaluate(()=>europe.ui.photos.show('dedication155'))
    await done()
    await p.click('#proof-explore')
    const cabinets=()=>p.evaluate(()=>{
      const r=europe.world.indoor
      return [r.cabinets.visible,r.canWalk(148.18,-2.52),r.canWalk(148.148,.08)]
    })
    assert.deepEqual(await cabinets(),[false,true,true])
    const cabinetButton=p.locator('[data-do="cabinets"]')
    await cabinetButton.click()
    assert.deepEqual(await cabinets(),[true,false,false])
    await cabinetButton.click()
    const back=await pos()
    await p.evaluate(()=>europe.world.camera.position.set(148.18,1.63,-2.52))
    await cabinetButton.click()
    assert.deepEqual(await cabinets(),[false,true,true])
    await p.evaluate(pt=>europe.world.camera.position.fromArray(pt),back)
    const view=n=>p.evaluate(n=>europe.flight.roomView(n),n)
    await view(177)
    assert.deepEqual(await cabinets(),[true,false,false])
    await view(185)
    assert.deepEqual(await cabinets(),[false,true,true])
    const cover=()=>p.evaluate(()=>europe.world.indoor.glassCover.visible)
    await view(153)
    assert.equal(await cover(),false)
    await p.locator('[data-do="sash"]').click()
    assert.equal(await cover(),true)
    await p.locator('[data-do="sash"]').click()
    assert.equal(await cover(),false)
    await view(157)
    assert.equal(await cover(),true)
    // Glass: both documented states must be accessible with the
    // photographed cameras, and the wall must open about the bottom.
    const ventAngle=()=>p.evaluate(()=>{
      const room=europe.world.indoor
      return room.group.getObjectByName('后殿中央窗 · 八扇内倾窗').rotation.z
    })
    const maxAngle=Math.atan(.4575311)
    await view(224)
    await p.evaluate(()=>europe.step(.02,true))
    assert.ok(Math.abs(await ventAngle()-maxAngle)<1e-6)
    await p.locator('[data-do="vent"]').click()
    await p.evaluate(()=>europe.step(.405,true))
    const midway=await ventAngle()
    assert.ok(Math.abs(midway-maxAngle/2)<1e-5,'Bottom lights stopped halfway at '+midway)
    await p.evaluate(()=>europe.step(.425,true))
    assert.ok(Math.abs(await ventAngle())<1e-6)
    await shot('ventClosed')
    await p.locator('[data-do="vent"]').click()
    await p.evaluate(()=>europe.step(.84,true))
    assert.ok(Math.abs(await ventAngle()-maxAngle)<1e-6)
    await shot('ventOpen')
    await view(227)
    assert.ok(Math.abs(await ventAngle())<1e-6)
    for(const [key,index] of [['southGospelStudy',250],['gospelReturnStudy',255],['northStoriesStudy',240]]){
      await p.evaluate(k=>europe.ui.photos.show(k),key)
      await done()
      await p.click('#proof-explore')
      assert.ok(await p.evaluate(j=>{
        const {world:w,flight:f}=europe
        const pt=w.camera.position
        return w.indoor?.id==='milan'&&f.state.roomView===j&&!w.camera.view?.enabled&&
          w.indoor.canWalk(pt.x,pt.z)&&pt.distanceTo({x:w.indoor.views[j].eye[0],y:w.indoor.views[j].eye[1],z:w.indoor.views[j].eye[2]})<.0001
      },index),key+' no longer on the normal visitor path')
      if(index===250){
        assert.equal(await cover(),false)
        await p.locator('[data-do="sash"]').click()
        assert.equal(await cover(),true)
      }
    }
    const linen=()=>p.evaluate(()=>europe.world.indoor.exhibition.visible)
    for(const initial of [false,true]){
      await view(169)
      if(await linen()!==initial)await p.locator('[data-do="art"]').click()
      await view(170)
      assert.equal(await linen(),false)
      await view(169)
      assert.equal(await linen(),initial)
      await view(170)
      await p.evaluate(()=>europe.flight.leave())
      await p.evaluate(()=>europe.flight.enter('milan',169))
      assert.equal(await linen(),initial)
    }
    await p.evaluate(()=>europe.flight.view('castle',27))
    assert.equal(await p.evaluate(()=>europe.flight.state.sky),2)
    // A stitched tower photograph uses a cylindrical HDR pass. When
    // leaving it the wall must not cover the visitor, even in portrait.
    for(const [width,height] of [[390,844],[1168,755]]){
      await p.setViewportSize({width,height})
      await p.evaluate(()=>europe.ui.photos.show('roof29'))
      await done()
      assert.equal((await checkFrame())[1],true,'Bridge tower plate')
      assert.ok(await p.evaluate(()=>{
        const {camera}=europe.world
        const {cylinder,plateLight}=camera.userData
        const gl=europe.world.renderer.getContext()
        return cylinder.focalWidth>.69&&cylinder.focalWidth<.73&&plateLight.x===8&&plateLight.y>.99&&
          camera.near===3.4&&gl.getError()===0
      }))
      assert.ok(await p.locator('#toast').isHidden(),'Room message on a different photograph')
      await shot('roof29-'+width)
      const plate=await pos()
      await p.click('#proof-explore')
      await p.evaluate(()=>europe.draw(true))
      assert.ok(await p.evaluate(plate=>{
        const {camera,renderer}=europe.world,p=camera.position
        return !camera.userData.cylinder&&!camera.view?.enabled&&camera.near<1&&
          Math.abs(Math.hypot(...p.toArray().map((x,i)=>x-plate[i]))-3.45)<.002&&
          renderer.getContext().getError()===0
      },plate),'Did not recover a clear rectilinear tower view')
    }
    // Lens 5571 uses 5570's August crowd and light. At 6.6 degrees
    // the proof has a large shift. Exiting clears it and moves past the tower.
    assert.ok(checks.includes('roof48'))
    for(const [width,height] of [[393,852],[1168,755]]){
      await p.setViewportSize({width,height})
      await p.evaluate(()=>{europe.flight.view('mala',21);europe.draw(true)})
      await p.keyboard.press('r')
      await done()
      const [id,ready]=await checkFrame()
      assert.equal(id,'roof48')
      assert(ready)
      assert.ok(await p.evaluate(()=>{
        const {camera:c}=europe.world
        return c.userData.calendar==='roof19'&&c.userData.plateLight.x===9&&
          c.near===3.45&&c.projectionMatrix.elements[8]>2&&c.fov>6&&c.fov<7
      }))
      await shot('roof48-'+width)
      const pin=await pos()
      await p.click('#proof-explore')
      await p.evaluate(()=>europe.draw(true))
      assert.ok(await p.evaluate(pin=>{
        const {camera:c}=europe.world
        return !c.view?.enabled&&c.near<1&&!c.userData.cylinder&&
          Math.abs(Math.hypot(...c.position.toArray().map((x,i)=>x-pin[i]))-3.45)<.002
      },pin),'Close-up still locked to tower')
    }
    // 6926, 3303 and 6927 share a site, not a lens or a flash.
    // Observe the actual clock reaching the people renderer in QA.
    await p.evaluate(()=>{
      const m=europe.world.people
      m.recordPlateUpdate=m.update
      m.update=(t,...args)=>{m.lastFrame=t;return m.recordPlateUpdate(t,...args)}
    })
    for(const [width,height] of [[393,852],[1168,755]]){
      await p.setViewportSize({width,height})
      for(const [index,key,gain,t] of [[73,'south2',11.8,8],[317,'ottone3303',.824,6.73],[318,'ottone6927',1,6.73]]){
        assert.ok(checks.includes(key))
        await p.evaluate(async i=>{await europe.flight.enter('milan',i);europe.draw(true)},index)
        await p.keyboard.press('r')
        await done()
        assert.deepEqual(await checkFrame(),[key,true])
        const checkLight=()=>p.evaluate(()=>{
          const {camera:c,indoor:r,people:m}=europe.world
          let light=0
          r.group.traverse(o=>{if(o.name.endsWith(' / lowGlass2'))light=o.material.color.r})
          return [light/1.12,c.userData.proofKey??null,!!c.view?.enabled,m.lastFrame,m.group.parent===r.scene]
        })
        const [exposure,proof,framed,time,attached]=await checkLight()
        assert.ok(Math.abs(exposure-gain)<.00001&&framed&&proof===key&&time===t&&attached,
          'Wrong flash or time for '+key+' '+JSON.stringify([exposure,proof,framed,time,attached]))
        await shot(key+'-'+width)
        await p.click('#proof-explore')
        await p.evaluate(()=>{europe.t=10.41;europe.draw(true)})
        const [day,tag,cropped,tick,inside]=await checkLight()
        assert.ok(Math.abs(day-1)<.00001&&tag===null&&!cropped&&tick===10.41&&inside,
          'Plate state retained on exit '+JSON.stringify([day,tag,cropped,tick,inside]))
      }
    }
    await p.evaluate(()=>{
      const m=europe.world.people
      m.update=m.recordPlateUpdate;delete m.recordPlateUpdate;delete m.lastFrame
    })
    const failed=[]
    for(const key of checks){
      await p.evaluate(key=>europe.ui.photos.show(key),key)
      const result=await checkFrame()
      if(result[0]!==key||!result[1])failed.push([key,...result])
      if(['FZ2','FMc','in27L','ot1','flankF_110','fr16','dattola','altar37','teclaFront','vitWest','vitOrgan','c3_4_38','kaufmann','physicians','raza56','visconti62','northStoriesStudy','southGospelStudy','row10','loretoin_1'].includes(key))await shot(key)
    }
    assert.deepEqual(failed,[])
    await p.keyboard.press('Escape')
    assert.equal(await p.evaluate(()=>europe.ui.photos.active()),false)
    assert.deepEqual(errors,[])
    console.log('Photo locations, WebGL projection, entry, exit, desktop and mobile',checks.length)
  }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
