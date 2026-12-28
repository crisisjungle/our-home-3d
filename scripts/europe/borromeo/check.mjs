// Exercise the real colour maps and cut masonry with the same workshop used
// by the main shell. Cast rays from the nave through individual light cells.
import {strict as assert} from 'node:assert'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import * as T from 'three'
import {build} from 'esbuild'
import {workshop} from '../../../web/europe/inside/stone.js'
import {windows,sites} from '../../../web/europe/inside/aisles/register.js'

const root=new URL('../../../web/europe/inside/borromeo/',import.meta.url)
const read=(file,dir=import.meta.url)=>fs.readFileSync(new URL(file,dir),'utf8')
const data=(file,dir)=>JSON.parse(read(file,dir))
const layout=data('layout.json',root),dims=data('lace.json')
const {x:axis,back,sill,stage,step,pitch}=layout
const {height,width,clear}=dims,plane=-38.4-back
const upperY=sill+16*pitch
assert.equal(3*step+clear,width)
assert.equal(step,dims.step)
assert.equal(pitch,dims.pitch)
assert.equal(windows[26].width,3.93)
assert.equal(sites.find(s=>s.n===26).externalX,112)
assert.ok(width<windows[26].width&&layout.lip*2>windows[26].width)
const colors=['carloPanels','carloRose']
const bundle=await build({
 entryPoints:[fileURLToPath(new URL('index.js',root))],
 platform:'node',format:'esm',bundle:true,write:false,target:'es2022',
 loader:{'.webp':'dataurl','.bin':'binary'}
})
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
assert.deepEqual(Object.keys(m.borromeoGlass).sort(),colors)
for(const [material,url] of Object.entries(m.borromeoGlass)){
  assert.ok(url.startsWith('data:image/webp;base64,'),material)
}
assert.ok(m.borromeoBlocks(107.2,-37.2))
assert.ok(!m.borromeoBlocks(109.6,-37.25))
assert.ok(!m.borromeoBlocks(107.2,37.1))
const kit=workshop(new Proxy({},{get:()=>new T.MeshBasicMaterial({side:T.DoubleSide})}),'V26')
m.borromeoWall(kit,101.935,116.8,0xe3dace)
m.borromeo(kit)
const group=new T.Group()
kit.finish(group)
group.updateMatrixWorld()
const totals={},degenerate={},box=new T.Box3()
const tri=new T.Triangle()
for(const obj of group.children){
  const tag=obj.name.split(' / ')[1]
  const {index,attributes}=obj.geometry
  for(const attr of Object.values(attributes))assert.ok(attr.array.every(Number.isFinite),tag)
  const {position,uv}=attributes
  if(colors.includes(tag)){
    assert.ok(uv.array.every(v=>v>=-1e-6&&v<=1.000001))
    obj.geometry.computeBoundingBox()
    box.union(obj.geometry.boundingBox)
  }
  for(let i=0;i<index.count;i+=3){
    for(let j=0;j<3;j++)[tri.a,tri.b,tri.c][j].fromBufferAttribute(position,index.array[i+j])
    if(tri.getArea()<1e-11)degenerate[tag]=(degenerate[tag]||0)+1
  }
  totals[tag]=index.count/3
}
assert.equal(totals.carloPanels,64*12)
assert.equal(totals.carloRose,72*7*2)
assert.ok(Math.abs(box.max.y-sill-height)<1e-4)
assert.ok(Math.abs(box.min.y-sill)<1e-4)
assert.ok(box.max.z-plane<.0031)
const trace=(x,y,eye=[x,y,-34])=>{
  const origin=new T.Vector3(...eye)
  const ray=new T.Raycaster(origin,new T.Vector3(x,y,plane).sub(origin).normalize())
  const hit=ray.intersectObjects(group.children,false)[0]
  assert.ok(hit,'Open sky at '+[x,y])
  return hit.object.name.split(' / ')[1]
}
let seen=0,carved=0
for(let i=0;i<16;i++){
  for(let j=0;j<4;j++){
    const x=axis+(j-1.5)*step,y=sill+(i+.584)*pitch
    const surface=trace(x,y)
    if(surface==='carloPanels')seen++
    else {
      assert.ok(['stone','iron'].includes(surface)&&i>=5&&i<=9,'Occluded light '+[i,j,surface])
      carved++
    }
    if(j<3)assert.equal(trace(x+step/2,y),'stone')
  }
}
const centre=upperY+299*width/523
let flowers=0
const heads=[]
for(let j=0;j<5;j++){
  const t=2*Math.PI*j/5
  for(const [x,y] of [[0,29],[-19,47],[21,47],[-28,71],[30,71],[-13,98],[15,98]]){
    const h=155-y
    const X=axis+(x*Math.cos(t)+h*Math.sin(t))*width/523
    const Y=centre+(h*Math.cos(t)-x*Math.sin(t))*width/523
    if(trace(X,Y)==='carloRose')flowers++
    heads.push([X,Y])
  }
}
assert.equal(flowers,35)
const views=data('views.json')
const tour=data('tour.json')
const fromRose=heads.filter(([x,y])=>trace(x,y,views.rose[0])==='carloRose').length
assert.equal(fromRose,35)
assert.deepEqual(degenerate,{})
assert.equal(seen+carved,64)
const study=data('alignment.json')
assert.deepEqual(tour.map(q=>q[0]),[203,204,205,206,207,208,209,210])
assert.equal(data('pairs.json')[0].index,203)
for(const [,name] of tour){
  const [eye,target,fov]=views[name]
  assert.ok(eye.every(Number.isFinite)&&target.every(Number.isFinite)&&fov>0&&fov<100)
}
assert.ok(study.errors.projection.A.rms<3.2&&study.errors.projection.B.rms<3.4)
{
  const [right,y,gap]=layout.shields
  for(let i=0;i<13;i++)assert.equal(trace(right-i*gap,y),'stone','Shield '+i)
}
const n=Object.values(totals).reduce((a,b)=>a+b,0)
console.log(JSON.stringify({seen,carved,flowers,fromRose,totals,degenerate,triangles:n},null,2))
