// 71723. Keep the measured shape from obelisk.py exactly, including
// the open crown and both end widths. Only the granite is replaced.
// The I3S sample at the sharp edge contains a vertical band of sky.
import {Group} from 'three'
import {masonry} from './mesh.js'
const owner=header=>header.features.findIndex(f=>f[0]==='71723')
const surfaces=['wall2','wall7','roofs']
export function maskObelisk(meshes,header){
  const id=owner(header)
  if(id<0)return
  for(const name of surfaces){
    const mesh=meshes[name]
    if(!mesh?.owners?.includes(id))continue
    const mask=mesh.superseded??=new Uint8Array(mesh.owners.length)
    for(let j=0;j<mesh.owners.length;j++)if(mesh.owners[j]===id)mask[j]=1
  }
}

export function stoneShaft(parent,maps,make,meshes,header,query,state){
  const id=owner(header)
  if(id<0)return null
  const group=new Group()
  group.name='Praha · III. nádvoří · obelisk'
  const materials={}
  for(const key of ['graniteFront','graniteSouth','graniteFoot'])materials[key]=make(key,maps[key],0xffffff,true)
  const b=masonry(group,materials)
  for(const name of surfaces){
    const mesh=meshes[name]
    if(!mesh?.owners?.includes(id))continue
    const {owners,position,indices}=mesh
    for(let j=0;j<owners.length;j++){
      if(owners[j]!==id)continue
      const tri=[0,1,2].map(t=>{
        const p=3*indices[j*3+t]
        return [position[p]+817.125,position[p+1],position[p+2]+416.30]
      })
      const x=tri.reduce((a,p)=>a+p[0],0),z=tri.reduce((a,p)=>a+p[2],0)
      const side=x*z>=0
      const exposed=x>0
      const key=name==='wall7'?'graniteFoot':exposed?'graniteSouth':'graniteFront'
      const uv=tri.map(([x,y,z])=>{
        const span=name==='wall2'?1.81-.58*(y-73.44)/15.5:3
        const u=.5+((side?.673:.739)*x+(side?-.739:.673)*z)/span
        const v=name==='roofs'?(.5+(x-z)*.172):name==='wall2'?(88.94-y)/15.5:(73.44-y)/1.1
        return [Math.min(.996,Math.max(.004,side&&!exposed?1-u:u)),v]
      })
      const tone=name==='wall2'?exposed?(side?.212:.572):(side?1.17:1.57):
        name==='wall7'?(exposed?2.21:side?1.04:1.346):exposed?.413:1.13
      b.face(key,...tri.map(([x,y,z])=>[x-817.125,y,z-416.30]),null,tone,uv)
    }
  }
  b.finish()
  for(const mesh of group.children){
    mesh.userData.municipalId='71723'
    mesh.castShadow=mesh.receiveShadow=true
  }
  parent.add(group)
  return ()=>{group.visible=!query.suppressed?.[id]||state.original.value}
}
