// Exercise the rendered vertices, then the actual GLSL on an offscreen target.
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {buildSync} from 'esbuild'
import {chromium} from 'playwright-core'
import {Vector3} from 'three'
import {cottage,anchor,stormDoor} from '../web/airship/cottage.js'
import {mast} from '../web/airship/lookout.js'
import {pennant} from '../web/airship/pennant.js'

const hull=cottage(),p=hull.attributes.position
let radius=0
for(let i=0;i<p.count;i++)radius=Math.max(radius,Math.hypot(p.getX(i),p.getZ(i)))
assert.ok(radius<10.1&&hull.boundingBox.min.y>=-1.47&&hull.boundingBox.max.y<anchor[1]+1e-5)
{
  const {first,last,x,z}=hull.userData.stormDoor
  const swing=stormDoor(hull),rest=p.array.slice(),parts=new Set()
  assert.ok(last-first>250)
  for(let i=first;i<last;i++)parts.add(hull.attributes.kind.getX(i)-32)
  for(const tag of [0,8,5,6])assert(parts.has(tag),'Missing door material '+tag)
  for(let step=1;step<=24;step++){
    assert(swing(step/24))
    assert(!swing(step/24))
    for(let i=first;i<last;i++){
      const radius=Math.hypot(rest[3*i]-x,rest[3*i+2]-z)
      assert(Math.abs(Math.hypot(p.getX(i)-x,p.getZ(i)-z)-radius)<.000002)
      assert(p.getY(i)>.077,'Outer door caught the mat')
      if(step===24)assert(p.getX(i)<-1.484-.44,'Door blocked the porch')
    }
  }
  assert.deepEqual(p.array.subarray(0,first*3),rest.subarray(0,first*3))
  assert.deepEqual(p.array.subarray(last*3),rest.subarray(last*3))
  assert(swing(0))
  assert.deepEqual(p.array,rest)
}
hull.dispose()

const flag=pennant(null),{position:cloth,color:uv}=flag.mesh.geometry.attributes
const tip=Array.from(uv.array).findIndex((v,i)=>v===1&&i%3===0)/3
const point=i=>new Vector3().fromBufferAttribute(cloth,i)
const pose=cloth.array.slice(),tips=[]
for(const fps of [16,30,60,120]){
  flag.reset()
  assert.deepEqual(cloth.array,pose)
  const f={speed:36,motion:{windX:0,windZ:0}}
  for(let i=0;i<fps*2;i++)flag.tick(1/fps,f)
  const fore=point(tip)
  tips.push(fore)
  assert.ok(fore.z<mast[2]-2.1)
  f.speed=-36
  flag.tick(.03,f)
  assert.ok(point(tip).distanceTo(fore)<.3,'风向反转时整面旗瞬移')
  for(let i=0;i<fps*2;i++)flag.tick(1/fps,f)
  assert.ok(point(tip).z>mast[2]+2.1)
  const still=cloth.array.slice()
  flag.tick(.1,{speed:73,motion:{frozen:true}})
  assert.deepEqual(cloth.array,still)
}
assert.ok(tips.every(p=>p.distanceTo(tips[0])<.02))

// Reversing at full bank and ascending in gusts must not unpin the hoist,
// let the cloth reach the balloon strings, or drive it through the roof.
for(let j=0;j<720;j++){
  flag.tick([.016,.033,.05,.075][j%4],{speed:[82,-52,0][Math.floor(j/52)%3],
    v:34*Math.sin(j*.096),turn:Math.sin(j*.061),
    motion:{windX:9*Math.sin(j*.049),windZ:7*Math.cos(j*.043),gust:.86,
      roll:.33*Math.cos(j*.108),pitch:.2*Math.sin(j*.072)}})
  for(let i=0;i<cloth.count;i++){
    const x=cloth.getX(i),y=cloth.getY(i),z=cloth.getZ(i)
    const distance=Math.hypot(x-mast[0],z-mast[2])
    if(uv.getX(i)===0)assert.ok(distance<1e-5)
    assert.ok(y<anchor[1]&&y>7.39-.865*Math.abs(x)&&y>7.72-distance*1.06)
  }
}
flag.dispose()
const {outputFiles}=buildSync({stdin:{resolveDir:fileURLToPath(new URL('../web/airship/',import.meta.url)),
  contents:"export * as T from 'three'; export {facade} from './finish.js'; export {craftWeather} from '../iceland/craft-light.js'"},
  bundle:true,globalName:'shipTest',write:false})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.addScriptTag({content:outputFiles[0].text})
  const views=await page.evaluate(()=>{
    const {T,facade,craftWeather}=shipTest
    const world=new T.Scene(),renderer=new T.WebGLRenderer({alpha:true})
    const w=384,h=320,pixels=new Uint8Array(w*h*4)
    const target=new T.WebGLRenderTarget(w,h)
    const camera=new T.OrthographicCamera(-7.2,7.2,9.5,-2.5,.1,80)
    camera.position.set(0,0,-25);camera.lookAt(0,0,0)
    renderer.setRenderTarget(target)
    const results=[]
    for(let i=0;i<2;i++){
      const light={...craftWeather(),sun:{value:new T.Vector3(.65,.65,-.45).normalize()},
        lightMix:{value:new T.Vector3(1,0,0)},veil:{value:new T.Vector2()}}
      const body=facade(light),u=body.hull.material.uniforms
      world.add(body.hull)
      body.tick(.033,{speed:41,motion:{wet:.71}})
      if(Math.abs(u.wetWood.value-.71)>.01)throw Error('浸水后没有湿痕')
      body.reset()
      if(u.wetWood.value!==0)throw Error('再次出发仍带有上趟航程的湿痕')
      function draw(){
        body.shadow(renderer)
        if(renderer.getRenderTarget()!==target)throw Error('阴影渲染后未还原绘制目标')
        renderer.render(world,camera)
        renderer.readRenderTargetPixels(target,0,0,w,h,pixels)
        let occupied=0,left=0,right=0,blue=0
        for(let a=0;a<pixels.length;a+=4)if(pixels[a+3]){
          occupied++
          blue+=pixels[a+2]
          const x=(a/4)%w,y=Math.floor(a/(4*w))
          if(y<2.5*h/12){if(x<w/2)left++;else right++}
        }
        return {occupied,left,right,blue}
      }
      const dry=draw()
      light.lightMix.value.set(0,0,1)
      const night=draw()
      u.waterGap.value=0
      const waterline=draw()
      u.waterUp.value.set(.25,1,0).normalize()
      const bank=draw()
      u.waterGap.value=-15
      const under=draw()
      body.hull.removeFromParent();body.dispose()
      results.push({dry,night,waterline,bank,under,memory:{...renderer.info.memory}})
    }
    target.dispose();renderer.dispose()
    return results
  })
  assert.deepEqual(errors,[])
  assert.deepEqual(views[0],views[1])
  const {dry,night,waterline,bank,under}=views[0]
  assert.ok(dry.occupied>28000&&dry.left>120&&dry.right>120)
  assert.ok(night.blue<dry.blue*.62)
  assert.equal(waterline.left+waterline.right,0)
  assert.ok(bank.left>130&&bank.right===0)
  assert.equal(under.occupied,0)
  assert.equal(views[0].memory.geometries,0)
  console.log('飞屋净空、旗面惯性、日夜窗光、倾斜吃水线和资源释放通过',views[0])
}finally{await browser.close()}
