import * as T from 'three'
import {woodwork} from '../airship/woodwork.js'
import {threshold,stairEnd,tread} from './mooring.js'

// Independent screw feet, brass collars, adjustable steps and a wooden
// handrail. All dimensions use the very same site as the walking capsule.
function joinery(site){
  const kit=woodwork(),F=kit.wall(0,0,0,-1)
  const cream=0xeee1bf,red=0xab4540,copper=0xbc8458,oak=0x784731,teal=0x28545a,edge=0x413137
  for(const [x,z,d,sole] of site.pads){
    const handle=(a,b,r,tint,tag=0)=>F.post(x,-z,-a,-b,r,r,tint,16,tag)
    const crown=sole.map(([a,h,b])=>[a,Math.max(-d+.071,h+.035),b])
    kit.face(sole,edge,6)
    for(let j=0;j<4;j++){
      const k=(j+1)%4
      kit.face([sole[j],crown[j],crown[k],sole[k]],edge,6)
    }
    kit.face([...crown].reverse(),edge,6)
    F.box(x,-d+.091,-z,.726,.084,.822,teal)
    handle(.76,d-.1,.123,copper,5)
    handle(.846,.92+(d-.94)*.37,.182,teal)
    for(const b of [.93,d-.164])handle(b-.035,b+.035,.212,copper,5)
    for(const j of [-1,1])for(const k of [-1,1]){
      F.post(x+.248*j,-z+.277*k,-d+.118,-d+.16,.042,.04,copper,6,5)
    }
    // The clevis bolts into the existing 468 mm keel shoe, inside its
    // sloping hull ends (airship/trimwork.js), also on the short uphill leg.
    for(const k of [-1,1]){
      const anchor=[x-k*.185,-.711,z+.455*k]
      kit.rod([x+k*.174,-d+.117,z-.157*k],anchor,.046,.058,teal,8)
      kit.bead(anchor,.071,copper,5)
    }
  }
  for(let i=1;i<=site.count;i++){
    const d=stairEnd+(i-.5)*tread,y=-.555-i*site.rise
    F.box(threshold,y-.125,d-.086,1.71,.206,.095,oak,6)
    F.box(threshold,y-.038,d,1.834,.076,tread+.018,cream)
    for(const dx of [-.721,.721])F.post(threshold+dx,d,y-.003,y+.003,.018,.016,copper,8,5)
  }
  for(const side of [-1,1]){
    const u=threshold+side*.868,D=site.end-.073,y= -.555-site.rise*site.count
    const pt=(h,d)=>F.at(u,h,d)
    kit.rod(pt(-.725,8.286),pt(y-.151,D),.096,.11,oak,8,6)
    const toe=site.toes[(side+1)/2]
    F.post(u,D,toe-.04,y-.066,.07,.07,teal,10)
    F.box(u,toe-.014,D,.21,.067,.234,edge,6)
    kit.rod(pt(.416,8.384),pt(y+.961,D),.063,.058,red,12)
    const posts=Math.max(1,Math.ceil((D-8.38)/.38))
    for(let i=1;i<=posts;i++){
      const f=i/posts,r=i===posts?.071:.033
      F.post(u,8.384+f*(D-8.384),T.MathUtils.lerp(-.72,y-.142,f),T.MathUtils.lerp(.416,y+.97,f),r,r,cream,8)
    }
    kit.bead(pt(y+.997,D),.088,copper,5)
  }
  return kit.mesh()
}
export function undercarriage(hull){
  let gear,site
  function dispose(){
    if(gear){gear.removeFromParent();gear.geometry.dispose()}
    gear=site=null
  }
  function update(berth){
    if(!berth){if(site)dispose();return}
    if(berth.gear<=0){if(gear)gear.visible=false;return}
    if(berth.site!==site){
      dispose()
      site=berth.site
      gear=new T.Mesh(joinery(site),hull.material)
      gear.name='栖风号 · 升降支脚与登屋梯'
      gear.layers.enable(4)
      hull.add(gear)
    }
    gear.visible=true
    gear.scale.set(1,berth.gear,berth.gear)
    gear.position.set(0,-.71*(1-berth.gear),0)
  }
  return {update,dispose}
}

// The indoor GLB is also used for furniture, physics and the other worlds.
// Temporarily draw only the appropriate triangle ranges while crossing. The
// original meshes, their materials and physics shapes remain unmodified.
export function entryHall(api){
  const wall=api.objects.find(o=>o?.name==='入户墙与门楣')
  const door=api.objects.find(o=>o?.name==='胡桃木入户门')
  const veil=api.objects.find(o=>o?.name==='入户门白纱帘')
  const group=new T.Group(),hinge=new T.Group()
  hinge.position.set(1.773,0,-5.802)
  group.name='玄关 · 从家到门廊'
  group.add(hinge)
  function assemble(obj){
    obj.updateWorldMatrix(true,true)
    const point=new T.Vector3()
    obj.traverse(m=>{
      if(!m.isMesh)return
      const g=m.geometry,p=g.attributes.position
      const shell=[],leaf=[]
      const idx=i=>g.index?g.index.getX(i):i
      for(let j=0;j<(g.index?.count??p.count);j+=3){
        let x=0,y=0,z=0
        for(let i=j;i<j+3;i++){
          point.fromBufferAttribute(p,idx(i)).applyMatrix4(m.matrixWorld)
          x+=point.x/3;y+=point.y/3;z+=point.z/3
        }
        if(obj===wall&&z< -5.978)continue
        const move=obj===door&&x>.641&&x<1.795&&y<2.238&&z< -5.696
        const indices=move?leaf:shell
        indices.push(idx(j),idx(j+1),idx(j+2))
      }
      for(const indices of [leaf,shell]){
        if(!indices.length)continue
        const clone=g.clone()
        clone.setIndex(indices)
        const piece=new T.Mesh(clone,m.material)
        m.matrixWorld.decompose(piece.position,piece.quaternion,piece.scale)
        if(indices===leaf){
          piece.position.sub(hinge.position)
          hinge.add(piece)
        }else group.add(piece)
      }
    })
  }
  assemble(wall);assemble(door)
  const frame=new T.MeshStandardMaterial({color:0xe0d1bb,roughness:.81})
  for(const [x,y,w,h] of [[.639,1.128,.068,2.255],[1.793,1.128,.068,2.255],[1.216,2.248,1.18,.061],[1.216,.012,1.136,.032]]){
    const bar=new T.Mesh(new T.BoxGeometry(w,h,.547),frame)
    bar.position.set(x,y,-6.038);group.add(bar)
  }
  const sx=veil.scale.x,vx=veil.position.x
  const visible=[wall.visible,door.visible]
  let last=-1
  function update(progress){
    if(progress===last)return
    last=progress
    if(progress<0){
      wall.visible=visible[0];door.visible=visible[1];group.removeFromParent()
      veil.scale.x=sx;veil.position.x=vx
      api.studio.shadow()
      return
    }
    if(!group.parent)api.scene.add(group)
    wall.visible=door.visible=false
    const turn=T.MathUtils.smoothstep(progress,.09,1)
    const pull=T.MathUtils.smoothstep(progress,0,.6)
    hinge.rotation.y=1.587*turn
    veil.scale.x=sx*(1-.89*pull);veil.position.x=vx+.305*pull
    api.studio.shadow()
  }
  function dispose(){
    update(-1)
    group.traverse(m=>m.geometry?.dispose())
    frame.dispose()
  }
  return {update,dispose}
}
