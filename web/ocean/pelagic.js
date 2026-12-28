import {habitat} from './habitat.js'
import {populate} from './station.js'
import {openLife} from './open-life.js'
import {shoals} from './shoals.js'
import {sands} from './sand.js'
import {horizon} from './horizon.js'
import {moorings,seafloor} from './shelf.js'

const {abs,max}=Math
// Bathymetry, ambient shoals and reference animals coexist in one scene.
// Detail clusters have their own origins to keep micrometre-scale attributes
// small. Changing a label or the chosen depth never replaces a cluster.
export function oceanWorld(scene){
  const water=habitat(scene),surface=horizon(scene)
  return assemble(scene,water,surface,moorings.map(m=>populate(scene,water,m)))
}

// Start building the ocean while the parent still draws the flying house.
// Both views may share one renderer thread on file://.
// Yield between colonies without exposing a partially populated sea.
export async function landingWorld(scene,prepare){
  const water=habitat(scene),surface=horizon(scene),patches=[]
  const breathe=()=>new Promise(resolve=>setTimeout(resolve,0))
  await breathe()
  prepare(water)
  for(const m of moorings){
    await breathe()
    patches.push(populate(scene,water,m))
  }
  await breathe()
  return assemble(scene,water,surface,patches)
}

function assemble(scene,water,surface,patches){
  const coastal=shoals(scene,water)
  const ground=sands(scene,water,patches,coastal)
  const living=openLife(scene,water,seafloor)
  const rockPatches=patches.filter(p=>p.mark.ground)
  function floor(x,z,swimming=true){
    let y=seafloor(x,z)
    for(const p of rockPatches){
      const a=x-p.mark.x,b=z-p.mark.z
      if(abs(a)>12.5||abs(b)>12.5||a*a+b*b>156.25)continue
      y=max(y,p.mark.y+p.ground(a,b))
      if(swimming&&p.crests)y=max(y,p.mark.y+p.crests(a,b))
    }
    return max(coastal.top(x,z,y),living.top(x,z))
  }
  // Animate before solving an orbit: the tracked eye must see the current
  // pose, and a school should part around the previous location of the eye.
  function animate(t,camera,centre,tracking){
    for(const p of patches){
      const id=p.mark.leg.id
      const r=id===8?118:id===15||id===18?60:id<10?29:id>=19||id===13?24:13
      const near=centre.distanceToSquared(p.mark.point)<r*r||p===tracking
      p.root.visible=near
      if(near)p.tick(t,camera)
    }
  }
  function update(t,camera,settings,dt,speed,lander=false){
    const day=water.update(t,camera,settings,dt,lander)
    surface.update(t,camera,dt)
    ground.update(camera.position,speed)
    coastal.update(t,camera,speed)
    living.update(t,camera,dt)
    return day
  }
  return {water,surface,patches,coastal,ground,living,animate,floor,update}
}

