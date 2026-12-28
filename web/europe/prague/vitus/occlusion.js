import * as T from 'three'
// The bake is optional when rebuilding geometry. It is deliberately
// rejected if either the coordinates or the tessellation have changed.
export function fingerprint(group){
  let key=2166136261
  for(const mesh of group.children){
    const g=mesh.geometry
    if(!g)continue
    for(const a of [g.attributes.position.array,g.index.array]){
      const positions=a instanceof Float32Array
      // V8 versions may evaluate a sin/cos in a slightly different way.
      // Round to the survey grid so a one-bit difference cannot discard it.
      for(let i=0;i<a.length;i++) {
        const n=positions?Math.trunc(a[i]*100+.31235):a[i]
        key=Math.imul(key^n,16777619)
      }
    }
  }
  return key>>>0
}
export function occlusion(group,bytes){
  if(bytes.length<8)return false
  const data=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  if(data.getUint32(0,true)!==fingerprint(group)||data.getUint32(4,true)!==bytes.length-8)return false
  let expected=8
  for(const mesh of group.children)expected+=2*(mesh.geometry?.attributes.color?.count||0)
  if(expected!==bytes.length)return false
  let offset=8
  for(const mesh of group.children){
    const color=mesh.geometry?.attributes.color
    if(!color)continue
    const exposure=new Uint8Array(color.count)
    for(let i=0;i<color.count;i++){
      const gain=bytes[offset++]/128
      exposure[i]=bytes[offset++]
      color.array[3*i]*=gain
      color.array[3*i+1]*=gain
      color.array[3*i+2]*=gain
    }
    mesh.geometry.setAttribute('windowAccess',new T.BufferAttribute(exposure,1,true))
    color.needsUpdate=true
  }
  return offset===bytes.length
}
