// Trim a convex volume from the municipal display mesh. No changes to the
// spatial query or source survey UVs. Triangles that straddle the cut retain
// their exterior part, so the nave and the Golden Gate still meet the tower.
import * as T from 'three'

const S=Math.hypot(20.4,7.68),ux=20.4/S,uz=-7.68/S
const portals=[[5,-2.811,-1],[6,-18.39,1],[6,18.55,-1],[1,89.325,-1]]
const northJamb=[[5,-.049,-1],[6,-18.39,-1],[6,-20.51,1],[1,89.325,-1]]
const southJamb=[[5,-.049,-1],[6,18.55,1],[6,20.52,-1],[1,89.325,-1]]
const porch=[[5,46.16,1],[5,59.37,-1],[6,26.985,1],[1,77.035,-1]]
const tower=[
  // Local axes, bounded on the west by the west return of the blind bay
  // and on the east by the reveal on the first arch of the Golden Gate.
  [[5,23.91,1],[5,46.16,-1],[6,20.42,1],[1,88.14,-1]],
  [[5,34.89,1],[5,43.78,-1],[6,27.698,1],[1,90.69,-1]],
  porch,portals,northJamb,southJamb,
]

function split(polygon,planes){
  const pieces=[]
  let keep=polygon
  for(const [axis,limit,sign] of planes){
    const outside=[],inside=[]
    let a=keep.at(-1),da=sign*(a[axis]-limit)
    for(const b of keep){
      const db=sign*(b[axis]-limit)
      if((da>0&&db<0)||(da<0&&db>0)){
        const t=da/(da-db)
        const pt=a.map((v,k)=>v+(b[k]-v)*t)
        outside.push(pt)
        inside.push(pt)
      }
      if(db>=0)inside.push(b)
      if(db<=0)outside.push(b)
      da=db
      a=b
    }
    if(inside.length<3)return null
    if(outside.length>=3)pieces.push(outside)
    keep=inside
  }
  return pieces
}

export function cathedralCut(group,source,name,record){
  const {position:p,indices:id,geometry}=record,uv=geometry.attributes.uv
  const boxes=name.startsWith('survey')?tower:[porch,portals,northJamb,southJamb]
  const xyz=[],texture=[],index=[]
  const vertex=h=>{
    const x=p[3*h],y=p[3*h+1],z=p[3*h+2],dx=x+832.24,dz=z+467.56
    return [x,y,z,uv?.getX(h)??0,uv?.getY(h)??0,dx*ux+dz*uz,dz*ux-dx*uz]
  }
  function clip(i){
    if(Math.min(p[id[i]*3+1],p[id[i+1]*3+1],p[id[i+2]*3+1])>90.69)return false
    const tri=[vertex(id[i]),vertex(id[i+1]),vertex(id[i+2])]
    let pieces=[tri],touched=false
    for(const planes of boxes){
      if(planes.some(([j,b,d])=>tri.every(pt=>(pt[j]-b)*d<=0)))continue
      const next=[]
      for(const polygon of pieces){
        const cut=split(polygon,planes)
        if(cut){
          next.push(...cut)
          touched=true
        }else next.push(polygon)
      }
      pieces=next
    }
    if(touched)for(const piece of pieces){
      const start=xyz.length/3
      for(const [x,y,z,u,v] of piece){
        xyz.push(x,y,z)
        texture.push(u,v)
      }
      for(let k=2;k<piece.length;k++)index.push(start,start+k-1,start+k)
    }
    return touched
  }
  function finish(){
    if(!index.length)return
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(texture,2))
    if(geometry.attributes.gableUv)g.setAttribute('gableUv',
      new T.Float32BufferAttribute(new Float32Array(texture.length),2))
    g.setIndex(index)
    g.computeVertexNormals()
    const mesh=new T.Mesh(g,source)
    mesh.name='Vitus · masonry splice · '+name
    mesh.receiveShadow=mesh.castShadow=true
    group.add(mesh)
  }
  return {clip,finish}
}
