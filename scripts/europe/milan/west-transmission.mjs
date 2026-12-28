// Estimate direct light through the central screen independently of
// exposure. Project every opaque triangle onto the glass from preset 21.
// Dimensions are in metres. Raster cells are 5 mm by 5 mm at the glass.
import assert from 'node:assert/strict'
import * as T from 'three'
import {lights,stencil} from '../../../web/europe/milan/west-apertures.js'
import {workshop} from '../../../web/europe/inside/stone.js'
import camera from '../../../web/europe/inside/west-axis.json' with {type:'json'}
import {west} from '../../../web/europe/inside/west.js'

const group=new T.Group(),mat=new T.MeshBasicMaterial({side:T.DoubleSide})
const k=workshop(new Proxy({},{get:()=>mat}),'west')
west(k)
k.finish(group)
const q=stencil(lights.centre[1])
const pitch=.005,width=700,height=2180,length=width*height
const scale=(z,y)=>[(z+1.75)/pitch,(y-q.win.sill)/pitch]
const cells=new Uint8Array(length)
const axis=new Uint8Array(length),slope=new Uint8Array(length)

function triangle(mask,a,b,c,id){
  const [x,y]=a,dx=b[0]-x,dy=b[1]-y,h=c[0]-x,v=c[1]-y
  const det=dx*v-dy*h
  if(Math.abs(det)<1e-6)return
  const x0=Math.max(0,Math.floor(Math.min(x,b[0],c[0])))
  const x1=Math.min(width,Math.ceil(Math.max(x,b[0],c[0])))
  const y0=Math.max(0,Math.floor(Math.min(y,b[1],c[1])))
  const y1=Math.min(height,Math.ceil(Math.max(y,b[1],c[1])))
  for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++){
    const u=((i+.5-x)*v-(j+.5-y)*h)/det
    const w=((j+.5-y)*dx-(i+.5-x)*dy)/det
    if(u>=0&&w>=0&&u+w<=1)mask[j*width+i]=id
  }
}
const regions={}
for(const [i,raw] of q.record.holes.entries()){
  if(i>=38&&i<=43)continue // below the measured tracery and behind the sill
  const points=[]
  for(let j=0;j<raw.length;j+=2)points.push(new T.Vector2(...scale(q.X(raw[j]),q.Y(raw[j+1]))))
  const key=i===10||i===11?'flanks':i<14?'wheel':i<22||i===24||i>=44?'lancets':'stems'
  regions[key]??=[]
  regions[key].push(i+1)
  for(const f of T.ShapeUtils.triangulateShape(points,[]))
    triangle(cells,...f.map(n=>points[n].toArray()),i+1)
}
for(const mesh of group.children){
  const {attributes:{position:p},index}=mesh.geometry
  const name=mesh.name.split(' / ')[1]
  for(let j=0;j<index.count;j+=3){
    const ids=[index.getX(j),index.getX(j+1),index.getX(j+2)]
    if(ids.every(i=>p.getX(i)<=q.pane+1e-5))continue
    if(ids.every(i=>p.getY(i)<q.win.sill-3))continue
    const projected=oblique=>ids.map(i=>{
      const [x,y,z]=camera.eye,f=oblique?(x-q.pane)/(x-p.getX(i)):1
      return scale(z+(p.getZ(i)-z)*f,y+(p.getY(i)-y)*f)
    })
    triangle(axis,...projected(0),1)
    triangle(slope,...projected(true),name==='stone'?1:2)
  }
}
for(const [name,ids] of Object.entries(regions)){
  const selected=new Set(ids)
  let nominal=0,normal=0,oblique=0
  for(let j=0;j<length;j++)if(selected.has(cells[j])){
    nominal++
    if(!axis[j])normal++
    if(!slope[j])oblique++
  }
  console.log(name,ids.length,'holes, nominal', (nominal*pitch*pitch).toFixed(3),'m², open at normal incidence',
    (100*normal/nominal).toFixed(2)+'%, from the nave', (100*oblique/nominal).toFixed(2)+'%')
  assert(nominal>0&&oblique/nominal>.9&&normal/nominal>.995,name)
}
