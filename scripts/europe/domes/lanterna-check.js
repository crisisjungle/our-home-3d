// Optional browser fixture. Use the same registered poses and culling as
// city.js, with a private crowd. No server or saved scene is required.
import {PerspectiveCamera} from 'three'
import {crowd} from '../../../web/europe/people/index.js'

export async function verifyVisitors(output,sites,light){
  const check=(ok,what)=>{if(!ok)throw Error('Lantern visitors: '+what)}
  const flat=()=>0
  const people=await crowd({walk:flat,ground:flat},sites)
  const site=sites.find(s=>s.id==='fiore')
  const before=people.actors.slice()
  const add=()=>output.terraceVisitors(people,{...site,base:site.y})
  add()
  add()
  const rows=people.actors.slice(before.length)
  check(rows.length===27&&rows.every(v=>v.terrace===site.id&&v.stopped),'membership or duplicates')
  check(before.every((v,i)=>v===people.actors[i]),'another route changed')
  check(new Set(rows.map(s=>s.square)).size===1,'deck')
  check(Math.abs(rows[0].square.y-site.y-90.772)<.0001,'deck elevation')
  // Retain just the new group for the local camera. Never change the
  // actors array or world coordinates of a running city.
  people.actors.splice(0,before.length)
  rows[0].square.y-=site.y
  for(const row of rows){
    row.x-=site.x
    row.z-=site.z
    const r=Math.hypot(row.x-108,row.z)
    check(r>4.5&&r<7.28,'wrong local origin')
  }
  const eye=new PerspectiveCamera(49,1,.15,700)
  const meshes=[...people.registry.values()].flatMap(s=>s.pair)
  function present(t,original=false,room=null){
    people.update(t,eye,original,light,room)
    return meshes.reduce((n,o)=>n+o.count,0)
  }
  eye.position.set(16.088,85.063,30.466)
  eye.lookAt(108,91.7,0)
  for(let j=0;j<=48;j++){
    check(present(7.21*j/48)===rows.length,'visible count at frame '+j)
    for(const mesh of meshes){
      check(mesh.count<=mesh.instanceMatrix.count,'instance overflow')
      for(let k=0;k<mesh.count;k++){
        const p=mesh.geometry.attributes.pose
        check(p.getX(k)>=32&&p.getY(k)<80&&p.getZ(k)>=0&&p.getZ(k)<=1,'resting pose interpolation')
      }
    }
  }
  check(present(1,true)===0&&present(1,false,{id:'fiore'})===0,'original or interior')
  eye.position.set(-309,85,30)
  eye.lookAt(108,91.7,0)
  check(present(1)===0,'far culling')
  const {group}=people
  return {group,
    update(t,n,camera){people.update(t,camera,false,light,null)},
    dispose(){
      group.traverse(o=>{
        if(!o.isMesh)return
        o.geometry.dispose()
        o.material.map?.dispose()
        o.material.uniforms?.poses?.value?.dispose()
        o.material.dispose()
        o.dispose?.()
      })
      group.clear()
    },
  }
}
