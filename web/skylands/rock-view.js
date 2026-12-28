import * as T from 'three'

// Rebuild visibility lists only when the viewing direction or the eye has
// changed appreciably. Each bounding sphere is padded by that hysteresis.
// The terrain keeps one vertex buffer. Moving the house only selects which
// continuous ranges of its triangle indices are sent to the GPU.
export function flightView(geometry,mesas,trees){
  const full=geometry.index.array
  const draw=new T.BufferAttribute(new full.constructor(full.length),1)
  draw.setUsage(T.DynamicDrawUsage)
  geometry.setIndex(draw);geometry.setDrawRange(0,0)
  for(const m of mesas)m.range=full.subarray(m.from,m.to)
  const frustum=new T.Frustum(),view=new T.Matrix4(),sphere=new T.Sphere()
  const last=new T.Matrix4(),position=new T.Vector3(Infinity,0,0),direction=new T.Quaternion()
  function visible(bound){
    sphere.copy(bound)
    sphere.radius+=20.+.045*position.distanceTo(sphere.center)
    return frustum.intersectsSphere(sphere)
  }
  return eye=>{
    if(position.distanceToSquared(eye.position)<14**2&&direction.angleTo(eye.quaternion)<.035&&last.equals(eye.projectionMatrix))return
    position.copy(eye.position);direction.copy(eye.quaternion);last.copy(eye.projectionMatrix)
    view.multiplyMatrices(last,eye.matrixWorldInverse)
    frustum.setFromProjectionMatrix(view)
    let count=0
    for(const m of mesas){
      if(!visible(m.bound))continue
      draw.array.set(m.range,count);count+=m.range.length
    }
    draw.clearUpdateRanges();draw.addUpdateRange(0,count);draw.needsUpdate=true
    geometry.setDrawRange(0,count)
    trees(visible,position)
  }
}

// A set of vegetation tiles shares one pair of instanced draws. Thin
// branches and the secondary crown are only needed within about half a km.
export function nursery(group,list,material,name,makeShape){
  const tiles=new Map(),dummy=new T.Object3D(),t=new T.Color()
  for(const [x,y,z,width,h,tint,r] of list){
    const code=Math.floor(x/186)+Math.floor(z/186)*128
    if(!tiles.has(code))tiles.set(code,{poses:[],colors:[],bounds:new T.Box3()})
    const tile=tiles.get(code)
    dummy.position.set(x,y,z);dummy.rotation.y=r
    dummy.scale.set(width,h,width*.84);dummy.updateMatrix()
    tile.poses.push(...dummy.matrix.elements)
    tile.colors.push(...t.setHex(tint).toArray())
    tile.bounds.expandByPoint(dummy.position)
  }
  for(const tile of tiles.values()){
    tile.poses=new Float32Array(tile.poses);tile.colors=new Float32Array(tile.colors)
    tile.bound=tile.bounds.getBoundingSphere(new T.Sphere())
    tile.bound.radius+=40
  }
  function layer(coarse){
    const mesh=new T.InstancedMesh(makeShape(coarse),material,list.length)
    mesh.name=name;mesh.frustumCulled=false;mesh.count=0
    mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(list.length*3),3)
    mesh.instanceColor.setUsage(T.DynamicDrawUsage);mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    group.add(mesh)
    return mesh
  }
  const near=layer(false),far=layer(true)
  return (visible,eye)=>{
    near.count=far.count=0
    for(const tile of tiles.values()){
      if(!visible(tile.bound))continue
      const mesh=tile.bound.distanceToPoint(eye)>479?far:near
      mesh.instanceMatrix.array.set(tile.poses,mesh.count*16)
      mesh.instanceColor.array.set(tile.colors,mesh.count*3)
      mesh.count+=tile.colors.length/3
    }
    for(const mesh of [near,far]){
      mesh.visible=!!mesh.count
      if(!mesh.visible)continue
      for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
        attr.clearUpdateRanges();attr.addUpdateRange(0,mesh.count*attr.itemSize)
        attr.needsUpdate=true
      }
    }
  }
}
