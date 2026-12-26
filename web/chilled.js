import * as T from 'three'

// Put the contact on the shelf, not on the food. Transparent GLB shelves
// do not write depth, so the normal screen-space shading cannot see them.
export function shelfContact(body,food){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=64
  const ctx=canvas.getContext('2d')
  const ink=ctx.createRadialGradient(32,32,1,32,32,32)
  ink.addColorStop(0,'rgba(37,46,50,.74)')
  ink.addColorStop(.44,'rgba(37,46,50,.33)')
  ink.addColorStop(1,'rgba(37,46,50,0)')
  ctx.fillStyle=ink
  ctx.fillRect(0,0,64,64)
  const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false})
  const marks=new T.InstancedMesh(new T.PlaneGeometry(1,1),mat,food.length)
  marks.raycast=()=>{}
  marks.frustumCulled=false
  marks.renderOrder=1
  body.add(marks)
  const inv=new T.Quaternion(),pad=new T.Object3D()
  pad.rotation.x=-Math.PI/2
  const levels=[.553,.78,1.048,1.323]
  return open=>{
    marks.visible=open
    if(!open)return
    inv.copy(body.quaternion).invert()
    let i=0
    for(const item of food){
      if(!item.visible||!item.body?.isEnabled())continue
      const local=pad.position.copy(item.position).sub(body.position).applyQuaternion(inv).add(body.initial)
      const w=item.extent
      const bottom=local.y-w.y*.5
      if(local.x<.113||local.x>.521||local.z<-.544||local.z>-.08)continue
      const level=levels.find(z=>Math.abs(z-bottom)<.005)
      if(level===undefined)continue
      local.y=level+.0016
      local.sub(body.initial)
      pad.scale.set(w.x*1.26,w.z*1.26,1)
      pad.updateMatrix()
      marks.setMatrixAt(i++,pad.matrix)
    }
    marks.count=i
    marks.instanceMatrix.needsUpdate=true
  }
}
