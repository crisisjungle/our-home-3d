import * as T from 'three'
import {swim,turn} from './fish-form.js'
import {anatomy,species} from './fish-shapes.js'
import {scales} from './fish-skin.js'
import {plankton} from './open-plankton.js'
import {encounters} from './open-encounters.js'
import {releasePatch} from './habitat.js'
import {moorings} from './shelf.js'

const {floor,sin,cos,sqrt,imul,min,max}=Math
const {smoothstep}=T.MathUtils
// Small groups in the gaps between schools can be seen at close range.
// Each grid is fixed in the water and has a separate seed.
function population(width,height,reach,padding,small,front=false){
  const cells=Array.from({length:8*8*12},()=>({}))
  const salt=front?0x13579bd9:small?0x7db5c631:0x2cd67293
  return {width,height,reach,padding,small,front,salt,cells}
}
const fishCounts={
  chromis:[6,18],anthias:[5,14],sergeant:[3,8],butterfly:[2,4],
  rockfish:[2,6],squirrel:[2,6],sardine:[30,69],blacksmith:[4,12],
  puffer:[1,1],parrot:[1,3],sohal:[1,4],queen:[1,2]
}
// Leave breathing room around the actual macro subjects. The broad
// siphonophore and trailing ribbons have a longer viewing corridor.
const windows=moorings.filter(({leg})=>leg.id>=10&&leg.id<=18).map(({x,y,z,leg})=>({
  x,y,z,range:leg.id===15?24:leg.id===18?18:2.4,width:leg.id===15||leg.id===18?7:3.5
}))

function reefFish(g,pick){
  // Distinct patches of kelp, Atlantic fans and stony reef share this
  // illustrated map. Keep their satellite schools near the parent colony.
  if(g.x>8&&g.z>-39)return pick<.61?'blacksmith':pick<.83?'rockfish':'sardine'
  if(g.x>7&&g.z>-72)return pick<.19?'queen':pick<.72?'chromis':'sardine'
  if(pick<.21)return 'chromis'
  if(pick<.37)return 'anthias'
  if(pick<.55)return 'sergeant'
  if(pick<.66)return 'butterfly'
  if(pick<.72)return 'parrot'
  if(pick<.77)return 'sohal'
  if(pick<.81)return 'puffer'
  return pick<.88?'squirrel':'sardine'
}

// A reproducible, independent sample for every shoal and every member.
function sample(i){
  i=imul(i^(i>>>16),0x7feb352d)
  i=imul(i^(i>>>15),0x846ca68b)
  return ((i^(i>>>16))>>>0)/4294967296
}

function fishBody(name,clock){
  const geometry=anatomy(species[name],false)
  const material=scales(name,clock)
  const key=material.customProgramCacheKey(),base=material.onBeforeCompile
  material.customProgramCacheKey=()=>key+'-pelagic'
  // Frustum culling compacts this batch differently each frame. Refer to
  // each animal's permanent phase rather than its transient buffer index.
  material.onBeforeCompile=(shader,renderer)=>{
    base.call(material,shader,renderer)
    shader.vertexShader='attribute vec3 drift;\n'+shader.vertexShader
      .replace('fract(float(gl_InstanceID)*.61803399)','drift.x')
  }
  return {geometry,material}
}

function batch(parent,name,clock,fine=false){
  const fish=!!species[name],capacity=fish?name==='sardine'?1152:288:160
  const {geometry,material}=fish?fishBody(name,clock):plankton(name,clock,fine)
  const drift=new T.InstancedBufferAttribute(new Float32Array(3*capacity),3)
  drift.setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('drift',drift)
  const mesh=new T.InstancedMesh(geometry,material,capacity)
  mesh.name=fish?species[name].name:{bell:'漂游的水母',comb:'栉水母',chain:'浮游群体',train:'管水母长群体'}[name]
  if(fine){
    mesh.name+=' · 近景'
    mesh.renderOrder=1
  }
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false
  mesh.count=0
  parent.add(mesh)
  return {mesh,drift,capacity}
}

// Use the depth and habitat of the *anchor*, never the viewer's current
// depth, to select a population. Depth bands overlap. Distributions here
// describe the illustrated transect, not survey abundances.
function anchor(g,i,j,k,{width,height,salt}){
  g.i=i;g.j=j;g.k=k
  // Addition avoids mirroring the same school across opposite signed
  // coordinates, which would happen with a component-wise XOR at shore.
  const seed=(imul(i,73856093)+imul(j,19349663)+imul(k,83492791)+salt)|0
  g.seed=seed
  g.x=(i+.11+.78*sample(seed+1))*width
  g.z=(k+.11+.78*sample(seed+2))*width
  g.y=-(j+.12+.76*sample(seed+3))*height
  g.kind=undefined
}
function inhabit(g,bed,{small,front}){
  const seed=g.seed
  g.kind=null
  let depth=-g.y
  let density=.78-.16*smoothstep(depth,13,76)+.16*smoothstep(depth,100,300)
    -.27*smoothstep(depth,1150,3400)-.20*smoothstep(depth,3800,7600)
  // A convergence in the water concentrates plankton into thin, oblique
  // sheets. Below the slope the water column opens up between these sheets.
  const oceanic=smoothstep(depth,152,224)
  const current=.5+.23*sin(.061*g.x+.021*g.z+.048*depth)+.27*cos(.032*g.z-.005*depth)
  const layer=smoothstep(current,.51,.87)
  const twilight=1-smoothstep(depth,570,1520),slope=1-smoothstep(depth,2170,3650)
  const patch=(.09+.21*twilight+.7*layer)*(.09+.91*slope)
  if(front)density=oceanic*(.38+.30*twilight)*layer*patch
  else density*=1-oceanic*(1-patch*(small?.47:.82))
  if(depth>225&&depth<2250)for(const p of windows){
    if(Math.abs(g.y-p.y)>2*p.width)continue
    const dz=max(0,g.z-p.z,p.z-p.range-g.z)
    const r2=(g.x-p.x)**2+(g.y-p.y)**2+dz*dz
    density*=smoothstep(r2,p.width*p.width,4*p.width*p.width)
  }
  if(sample(seed+5)>density)return
  const bottom=-bed(g.x,g.z)
  if(!g.j)depth=min(depth,bottom*(.36+.36*sample(seed+4)))
  if(depth<.36||depth>bottom-.28)return
  g.y=-depth
  const near=bottom-depth<17
  const pick=sample(seed+6),size=sample(seed+7)
  g.phase=turn*sample(seed+8)
  g.turn=sample(seed+9)<.5?-1:1
  g.tint=sample(seed+10)
  if(!front&&sample(seed+11)>smoothstep(depth,34,171)){
    // Reef-associated schools stay near the bottom. In blue water small
    // satellite schools intermingle with larger, strongly aligned shoals.
    const reef=near&&depth<55
    const name=reef?reefFish(g,pick):
      near?(pick<.43?'squirrel':pick<.82?'rockfish':'sardine'):'sardine'
    const [lo,hi]=fishCounts[name],silver=name==='sardine'
    g.kind=name
    g.count=silver&&pick<.74?6+floor(size*11):floor(lo+size*(hi-lo+1))
    g.radius=(silver?1.66:1.04)+.73*sample(seed+12)
    g.omega=g.turn*((silver?.24:.17)+.094*sample(seed+13))
    g.size=species[name].length*(.89+.31*sample(seed+14))
    if(small){
      g.count=min(g.count,2+floor(size*(silver?6:3)))
      g.radius*=.54
      g.omega*=1.46
    }
    return
  }
  const red=smoothstep(depth,310,720)*(1-smoothstep(depth,1770,2410))
  const comb=.84*smoothstep(depth,75,205)*(1-smoothstep(depth,340,603))
  const chain=.08*smoothstep(depth,130,350)+.65*smoothstep(depth,687,947)*(1-smoothstep(depth,1100,1510))
    +.53*smoothstep(depth,2110,3600)
  g.kind=pick<comb?'comb':pick<comb+chain?'chain':'bell'
  g.count=1+floor(size*size*(depth<1450?4:2))
  if(g.kind==='chain')g.count=1
  g.tint=g.tint<red?.73+.25*sample(seed+15):.21*sample(seed+15)
  const scale=g.kind==='bell'?.18:g.kind==='comb'?.145:.62
  g.size=scale*(.62+1.09*sample(seed+14))*(1-.31*smoothstep(depth,2800,6800))
  if(small){
    g.count=g.kind==='chain'?1:1+floor(size*(front&&depth<1900?2.1:1.4))
    g.size*=g.kind==='chain'?.51:.91
    if(!front&&g.kind==='chain'&&depth>2450&&current>.37&&sample(seed+16)<.53)g.kind='train'
  }else if(g.kind==='chain'&&depth<2850&&sample(seed+16)<.46){
    g.kind='train'
  }
  g.omega=.059+.102*sample(seed+13)
}

export function openLife(scene,sea,bed){
  const root=new T.Group()
  root.name='连续水层 · 鱼群与漂游生物'
  const clock={value:0},batches={}
  for(const name of [...Object.keys(fishCounts),'bell','comb','chain','train']){
    batches[name]=batch(root,name,clock)
  }
  const close={bell:batch(root,'bell',clock,true),comb:batch(root,'comb',clock,true)}
  const draws=[...Object.values(batches),...Object.values(close)]
  const pose=new T.Object3D(),eye=new T.Vector3(),axis=new T.Vector3()
  const passage=encounters(root,sea,bed,clock,{pose,batches,put})
  sea.coat(root)
  scene.add(root)

  // A ring covers every cell touching the visible sphere plus its largest
  // swimming orbit. Crossing a cell boundary only replaces distant slots.
  // Even a kilometre-long descent in one frame does not allocate new meshes.
  const shoals=population(8.6,5.8,23,4.65,false)
  const strays=population(3.55,2.85,8.8,2.39,true)
  const drifters=population(1.91,1.67,4.6,1.99,true,true)
  let cone=0,rush=0
  function put(draw,phase,fade,tint,scale){
    const {mesh,drift,capacity}=draw
    if(mesh.count>=capacity)return
    const index=mesh.count++
    pose.scale.setScalar(scale)
    pose.updateMatrix()
    mesh.setMatrixAt(index,pose.matrix)
    drift.setXYZ(index,phase,fade,tint)
  }

  function shoal(g,t,reach){
    const draw=batches[g.kind],silver=g.kind==='sardine'
    const dense=silver&&g.count>=30
    const span=dense?min(1.59,.24+g.count*.023):.24+g.count*.042
    const bearing=g.phase+t*g.omega
    for(let n=0;n<g.count;n++){
      const seed=g.seed+imul(n+1,0x5f356495)
      const phase=sample(seed),size=g.size*(.81+.34*sample(seed+1))
      // vkzlGTB3AmQ and 3L-1PIQ8TiI: the school bends along its path.
      // The body is denser than the edges. Each row banks slightly later.
      const u=(n+phase)/g.count*2-1
      const lane=dense?u*(.74+.26*u*u):u
      const spread=(dense?.53:.84)*(1-.39*lane*lane)
      const wave=2.1*lane+1.62*t
      const a=bearing+(span*lane+(dense?.036:.096)*sin(phase*turn+t))/g.radius
      // A low-discrepancy cross-section keeps adjacent silver fish from
      // occupying the same lane when the shoal turns towards the camera.
      const across=dense?(g.tint+n*.754877666)%1:sample(seed+2)
      const up=dense?(g.phase+n*.569840291)%1:sample(seed+3)
      const r=g.radius+spread*(across-.5)+.076*cos(wave)
      const sx=sin(a),sz=cos(a)
      let x=g.x+sx*r,z=g.z+sz*r
      let y=g.y+spread*(up-.5)+.182*sin(2*a)+.081*sin(wave+phase)
      if(dense)y+=.24*(1-lane*lane)
      const dx=x-eye.x,dy=y-eye.y,dz=z-eye.z
      const d=sqrt(dx*dx+dy*dy+dz*dz)
      if(d>reach||dx*axis.x+dy*axis.y+dz*axis.z+.86<cone*d)continue
      const push=.74*(1-smoothstep(d,.08,1.49))/sqrt(d*d+.031)
      x+=dx*push;z+=dz*push;y+=dy*push*.58
      const seabed=bed(x,z)+size*.47+.082
      if(seabed>-.19||seabed-y>.86)continue
      const fade=(1-smoothstep(d,reach*.67,reach))*smoothstep(d,.069,.26)
        *(1-smoothstep(seabed-y,.34,.86))
      if(fade<.005)continue
      y=min(-.23,max(y,seabed))
      const aside=(sx*dx+sz*dz)*push
      const vx=sz*r*g.omega+sx*aside, vz=-sx*r*g.omega+sz*aside
      swim(pose,x,y,z,vx,.364*g.omega*cos(2*a)+.093*cos(wave+phase)+.69*dy*push,vz,
        .106*g.turn+(.09+.16*silver)*cos(wave+1.24*phase))
      put(draw,phase,fade,0,size*fade)
    }
  }

  function floaters(g,t,reach){
    const train=g.kind==='train',arc=train||g.kind==='chain'
    const p=g.phase+g.omega*t
    for(let n=0;n<g.count;n++){
      const seed=g.seed+imul(n+1,0x5f356495),phase=sample(seed)
      const s=g.size*(.74+.48*sample(seed+1)),q=phase*turn
      const x=g.x+.69*sin(p)+n*.27*cos(q)
      const y=g.y+.33*sin(p*1.71+q)+.047*cos(t*(1.2+.58*phase)+q)+n*.22*sin(q)
      const z=g.z+.47*cos(p*1.31)+n*.28*sin(q)
      const dx=x-eye.x,dy=y-eye.y,dz=z-eye.z
      const d=sqrt(dx*dx+dy*dy+dz*dz)
      if(d>reach||dx*axis.x+dy*axis.y+dz*axis.z+s*2<cone*d)continue
      // When a time-compressed dive crosses a whole cluster in one frame,
      // subdue the close flashes. The animals retain their exact trajectory.
      const exposure=1-(arc?.87:.94)*rush*(1-smoothstep(d,3.8,14))
      const clearance=train?3.2:reach<5?2.18:.94
      const fade=(1-smoothstep(d,.58*reach,reach))*smoothstep(d,s*clearance,s*(clearance+2.14))*exposure
        *smoothstep(y-bed(x,z),.27*s,1.7*s)
      if(fade<.007)continue
      pose.position.set(x,y,z)
      pose.rotation.set(.26*sin(p+q),q+.16*sin(p),.41*cos(p+q)+(arc?.1:.47)*sin(q),'YXZ')
      // Switch when the projected bell is only a few dozen pixels wide.
      // Each resolution has the same landmarks, seed and muscle phase.
      const draw=!arc&&d<19*s?close[g.kind]:batches[g.kind]
      put(draw,phase,fade,g.tint,s)
    }
  }

  function visit(grid,t){
    const {width,height,reach,padding,cells}=grid
    const r=reach+padding
    const lx=floor((eye.x-r)/width),hx=floor((eye.x+r)/width)
    const ly=max(0,floor((-eye.y-r)/height)),hy=floor((-eye.y+r)/height)
    const lz=floor((eye.z-r)/width),hz=floor((eye.z+r)/width)
    for(let j=ly;j<=hy;j++)for(let k=lz;k<=hz;k++)for(let i=lx;i<=hx;i++){
      const g=cells[(i&7)+8*(k&7)+64*(j%12)]
      if(g.i!==i||g.j!==j||g.k!==k)anchor(g,i,j,k,grid)
      if(g.kind===null)continue
      const dx=g.x-eye.x,dy=g.y-eye.y,dz=g.z-eye.z
      const d2=dx*dx+dy*dy+dz*dz
      if(j&&(d2>r*r||dx*axis.x+dy*axis.y+dz*axis.z+2*padding<cone*sqrt(d2)))continue
      if(g.kind===undefined)inhabit(g,bed,grid)
      if(!g.kind)continue
      if(species[g.kind])shoal(g,t,min(reach,20))
      else floaters(g,t,reach)
    }
  }

  function update(t,camera,dt){
    // A paused frame must not suddenly restore every foreground animal
    // that had been muted by motion. A real teleport has no prior speed.
    if(dt>0&&dt<.25&&t>clock.value)rush=smoothstep(eye.distanceTo(camera.position)/dt,16,86)
    else if(dt||t!==clock.value||!eye.equals(camera.position))rush=0
    clock.value=t
    eye.copy(camera.position)
    axis.set(0,0,-1).applyQuaternion(camera.quaternion)
    const tan=Math.tan(camera.fov*Math.PI/360)/camera.zoom
    cone=1/sqrt(1+tan*tan*(1+camera.aspect*camera.aspect))
    for(const {mesh} of draws)mesh.count=0
    visit(shoals,t)
    visit(strays,t)
    if(eye.y<-144)visit(drifters,t)
    passage.update(t,eye,axis,cone)
    for(const {mesh,drift} of draws){
      mesh.visible=mesh.count>0
      if(!mesh.visible)continue
      mesh.instanceMatrix.clearUpdateRanges()
      mesh.instanceMatrix.addUpdateRange(0,16*mesh.count)
      mesh.instanceMatrix.needsUpdate=true
      drift.clearUpdateRanges()
      drift.addUpdateRange(0,3*mesh.count)
      drift.needsUpdate=true
    }
  }

  function dispose(){
    releasePatch(root)
  }
  return {update,dispose,top:passage.top}
}
