import {Group,Vector3,MathUtils} from 'three'
import {cloudBanks} from '../skylands/cloud-mist.js'
import {cloudGrain} from '../skylands/sky-volume.js'

const {smoothstep}=MathUtils
// The sea extends kilometres offshore. Only the 25 banks near the eye
// need geometry. Wrap each cell outside the visibility radius, leaving
// the density field and the wake stationary in world coordinates.
export function airAbove(scene,pilot,avatar){
  const root=new Group(),seconds={value:0}
  root.name='海上低云与风涡'
  root.visible=false;scene.add(root)
  const extent=205,span=extent*5
  const list=[]
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
    const k=5*i+j
    list.push([i*extent,58,j*extent,76+18*Math.cos(41*k),24+7*Math.sin(7*k),68+11*Math.cos(12*k),.8])
  }
  const f={active:false,motion:{windX:1.4,windZ:-.7}}
  let layer
  function build(){
    const uniforms={seconds,grain:{value:cloudGrain()},lightMix:{value:new Vector3(1,0,0)},
      sunDir:{value:new Vector3(-.37,.72,-.91).normalize()}}
    layer=cloudBanks(root,uniforms,list,null,368)
    root.traverse(m=>{if(m.isMesh)m.renderOrder=13})
  }
  function update(t,camera,dt){
    const p=pilot.position
    const amount=smoothstep(camera.position.y,1.5,12.5)
    if(!amount){
      if(root.visible){f.active=false;layer.tick(0,f)}
      root.visible=false
      return 0
    }
    if(!layer)build()
    root.visible=true
    seconds.value=t
    for(let n=0;n<list.length;n++){
      const i=n%5-2,j=Math.floor(n/5)-2
      const x=j*extent+Math.round((p.x-j*extent)/span)*span
      const z=i*extent+Math.round((p.z-i*extent)/span)*span
      const w=(x*13.6172+z*8.8146)/extent
      const cell=list[n]
      cell[0]=x+41*Math.sin(w)
      cell[1]=66+29*Math.sin(w*3.754)
      cell[2]=z+33*Math.sin(w*5.4)
      cell[6]=amount*(.76+.16*Math.cos(w*7.1))
    }
    f.active=!avatar.index
    f.x=p.x;f.z=p.z;f.alt=p.y-12.28;f.yaw=pilot.yaw
    layer.tick(dt,f)
    const {x,y,z}=camera.position
    return layer.mistAt(x,y,z)
  }
  return {root,update}
}
