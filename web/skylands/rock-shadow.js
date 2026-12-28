import * as T from 'three'

// Keep the two static light-space depth images in a single RGBA8 texture.
// The caves and projecting shelves cannot be shaded by the overhead
// collision map. A pair of orthographic projections keeps the wall visible
// below an overhang and costs no extra render pass during flight.
const N=1536
const {min,max,ceil,floor,abs}=Math
export function shadowAtlas(geometry,leaves,tower){
  const pts=new Float32Array(geometry.attributes.position.array.length)
  const data=new Uint8Array(N*N*4),height=new Float32Array(N*N)
  const transforms=[]
  function project(channel,dir,span){
    const sun=new T.Vector3(...dir).normalize()
    const right=new T.Vector3(-sun.z,0,sun.x).normalize()
    const up=right.clone().cross(sun)
    // The first two rows map to UV centred on the archipelago. The last
    // keeps depth in metres. Increasing depth points towards the sun.
    const matrix=new T.Matrix3().set(right.x/5060,0,right.z/5060,up.x/span,up.y/span,up.z/span,sun.x,sun.y,sun.z)
    transforms.push(matrix)
    height.fill(-4096)
    for(const mesh of [geometry,tower]){
      const positions=mesh.attributes.position.array
      const indices=mesh.index.array
      for(let i=0;i<positions.length;i+=3){
        const x=positions[i],y=positions[i+1],z=positions[i+2]
        pts[i]=((right.x*x+right.z*z)/5060+.5)*N-.5
        pts[i+1]=((up.x*x+up.y*y+up.z*z)/span+.5)*N-.5
        pts[i+2]=sun.x*x+sun.y*y+sun.z*z
      }
      for(let i=0;i<indices.length;i+=3){
        const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3
        const x=pts[a],y=pts[a+1],z=pts[a+2]
        const i0=max(0,ceil(min(x,pts[b],pts[c]))),i1=min(N-1,floor(max(x,pts[b],pts[c])))
        const j0=max(0,ceil(min(y,pts[b+1],pts[c+1]))),j1=min(N-1,floor(max(y,pts[b+1],pts[c+1])))
        if(i0>i1||j0>j1)continue
        const dx=pts[b]-x,dy=pts[b+1]-y,dz=pts[b+2]-z
        const ex=pts[c]-x,ey=pts[c+1]-y,ez=pts[c+2]-z
        const area=dx*ey-dy*ex
        if(abs(area)<.0001)continue
        const du=ey/area,dv=-dy/area
        for(let j=j0;j<=j1;j++){
          let u=(i0-x)*du-(j-y)*ex/area,v=(i0-x)*dv+(j-y)*dx/area
          for(let k=i0;k<=i1;k++,u+=du,v+=dv){
            if(u<0||v<0||u+v>1)continue
            const index=j*N+k
            height[index]=max(height[index],z+u*dz+v*ez)
          }
        }
      }
    }
    for(const [x,y,z,r] of leaves){
      const u=((right.x*x+right.z*z)/5060+.5)*N-.5
      const v=((up.x*x+up.y*y+up.z*z)/span+.5)*N-.5
      const size=r*N/5060,sizeY=r*N/span
      const d=sun.x*x+sun.y*y+sun.z*z
      for(let j=max(0,ceil(v-sizeY));j<=min(N-1,v+sizeY);j++){
        for(let i=max(0,ceil(u-size));i<=min(N-1,u+size);i++){
          if(((u-i)/size)**2+((v-j)/sizeY)**2<1){
            const id=j*N+i
            height[id]=max(height[id],d)
          }
        }
      }
    }
    for(let i=0;i<height.length;i++){
      const v=min(65535,floor((height[i]+4096)*8))
      data[i*4+channel]=v>>8;data[i*4+channel+1]=v&255
    }
  }
  project(0,[.65,.65,-.45],4140)
  project(2,[.97,.17,.32],2140)
  const texture=new T.DataTexture(data,N,N)
  texture.minFilter=texture.magFilter=T.LinearFilter
  texture.needsUpdate=true
  return {lightGrid:{value:texture},morning:{value:transforms[0]},sunset:{value:transforms[1]}}
}
