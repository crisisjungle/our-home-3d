// Local frame in metres. X runs from the bronze portals towards the choir.
// The observer looking east has the south side on their right, along +Z.
import * as T from 'three'

export const TAU = Math.PI * 2
export const mix = (a,b,t) => a + (b-a)*t
export const lerp = (a,b,t) => a.map((p,i) => mix(p,b[i],t))
export const dist = (a,b) => Math.hypot(...a.map((p,i) => p-b[i]))
export const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export const unit = a => {
  const n = Math.hypot(...a)
  return n > 1e-8 ? a.map(x => x/n) : [0,1,0]
}
export function frame(a,b) {
  const length = dist(a,b), dx = (b[0]-a[0])/length, dz = (b[1]-a[1])/length
  const at = (u,h,d=0) => [a[0]+u*dx-d*dz,h,a[1]+u*dz+d*dx]
  const plan = (u,d=0) => [a[0]+u*dx-d*dz,a[1]+u*dz+d*dx]
  return Object.assign(at,{w:length,dx,dz,plan,a,b,
    sub:(u,v,d=0)=>frame(plan(u,d),plan(v,d))})
}

// A shared indexed buffer per material keeps the hundreds of portals,
// clustered shafts, ribs and balusters inexpensive to draw.
export function masonry(group,materials) {
  const batches=new Map()
  function batch(key) {
    if(!materials[key]) throw Error('Unknown Vitus material '+key)
    let item=batches.get(key)
    if (!item) {
      item={positions:[],uv:[],value:[],indices:[]}
      batches.set(key,item)
    }
    return item
  }
  function add(b,p,u,v,shade=1){
    b.positions.push(...p)
    b.uv.push(u,v)
    if(typeof shade==='number')b.value.push(shade,shade,shade)
    else b.value.push(...shade)
  }
  function face(key,a,b,c,d,shade=1,uv) {
    const g=batch(key),n=g.positions.length/3
    const q=uv||[[0,0],[1,0],[1,1],[0,1]]
    add(g,a,...q[0],shade)
    add(g,b,...q[1],shade)
    add(g,c,...q[2],shade)
    g.indices.push(n,n+1,n+2)
    if(d){
      add(g,d,...q[3],shade)
      g.indices.push(n,n+2,n+3)
    }
  }
  function grid(key,h,v,at,uv,shade=1) {
    const b=batch(key),n=b.positions.length/3
    const variable=typeof shade==='function'
    for(let j=0;j<=v;j++)for(let i=0;i<=h;i++){
      const u=i/h,w=j/v,p=at(u,w,i,j)
      if(!p||!Number.isFinite(p[0]+p[1]+p[2]))throw Error('Bad surface '+[key,i,j])
      add(b,p,...(uv?uv(u,w,p,i,j):[u,w]),variable?shade(u,w,p,i,j):shade)
      const k=n+j*(h+1)+i
      if(i&&j)b.indices.push(k-h-2,k-h-1,k,k-h-2,k,k-1)
    }
  }
  // Stone course texture follows the wall length, not global XY. Full
  // photographed panels keep their own normalised UV coordinates.
  function panel(key,f,a,b,lo,hi,d=0,shade=1,period=null,nu=1,nv=1) {
    if(Math.abs(b-a)<.0001||hi-lo<.0001)return
    grid(key,nu,nv,(u,v)=>f(mix(a,b,u),mix(lo,hi,v),d),
      period?(u,v)=>[mix(a,b,u)/period[0],mix(lo,hi,v)/period[1]]:null,shade)
  }
  function prism(key,f,a,b,lo,hi,d1,d2,shade=1,period=null) {
    if(b-a<1e-5||hi-lo<1e-5||d2-d1<1e-5)return
    const A=f(a,lo,d1),B=f(b,lo,d1),C=f(b,lo,d2),D=f(a,lo,d2)
    const E=f(a,hi,d1),F=f(b,hi,d1),G=f(b,hi,d2),H=f(a,hi,d2)
    if(period) {
      panel(key,f,a,b,lo,hi,d2,shade,period,Math.max(1,Math.ceil((b-a)/1.5)),Math.max(1,Math.ceil((hi-lo)/1.8)))
      panel(key,f,b,a,lo,hi,d1,shade,period,Math.max(1,Math.ceil((b-a)/1.5)),Math.max(1,Math.ceil((hi-lo)/1.8)))
    }else{
      face(key,D,C,G,H,shade)
      face(key,B,A,E,F,shade)
    }
    face(key,A,D,H,E,shade)
    face(key,C,B,F,G,shade)
    face(key,E,H,G,F,shade)
    face(key,A,B,C,D,shade)
  }
  function box(key,x,y,z,w,h,d,shade=1,period=null) {
    const f=frame([x-w/2,z],[x+w/2,z])
    prism(key,f,0,w,y,y+h,-d/2,d/2,shade,period)
  }
  // Vertical mouldings are lathed from measured horizontal profiles.
  // Heights are relative to the given datum, radii are in metres.
  function lathe(key,x,y,z,profile,steps=12,shade=1,offset=0,elliptic=1) {
    if(profile.some(([h],i)=>i&&h-profile[i-1][0]>2.5)){
      const next=[profile[0]]
      for(let i=1;i<profile.length;i++){
        const a=profile[i-1],c=profile[i],steps=Math.max(1,Math.ceil((c[0]-a[0])/1.5))
        for(let j=1;j<=steps;j++)next.push(lerp(a,c,j/steps))
      }
      profile=next
    }
    const count=profile.length-1
    grid(key,steps,count,(u,v,i,j)=>{
      const [h,r]=profile[j],theta=-u*TAU+offset
      return [x+r*Math.cos(theta),y+h,z+r*Math.sin(theta)*elliptic]
    },(u,v,p,i,j)=>[u*2,p[1]/7.2],shade)
  }
  function post(key,x,z,r,lo,hi,steps=12,shade=1){
    if(hi-lo<=0)return
    lathe(key,x,lo,z,[[0,0],[0,r],[hi-lo,r],[hi-lo,0]],steps,shade)
  }
  // Moving local frame keeps the arris of a rib unbroken across the ridge.
  function rail(key,path,r=0.065,sides=7,shade=1) {
    if(path.length<2)return
    const centers=path.filter((p,i)=>!i||dist(p,path[i-1])>.0001)
    if(centers.length<2)return
    let side
    const distance=[0]
    const axes=centers.map((p,i)=>{
      const a=centers[Math.max(0,i-1)],b=centers[Math.min(centers.length-1,i+1)]
      const tangent=unit(b.map((v,k)=>v-a[k]))
      if(i)distance[i]=distance[i-1]+dist(centers[i-1],p)
      if(!side)side=Math.abs(tangent[1])>.94?[1,0,0]:[0,1,0]
      const normal=unit(cross(tangent,side))
      side=unit(cross(normal,tangent))
      return [normal,side]
    })
    grid(key,sides,centers.length-1,(u,v,i,j)=>{
      const [a,b]=axes[j],radius=typeof r==='function'?r(v):r
      const c=radius*Math.cos(u*TAU),s=-radius*Math.sin(u*TAU)
      return centers[j].map((x,k)=>x+a[k]*c+b[k]*s)
    },(u,v,p,i,j)=>[.62*u,distance[j]/4.2],shade)
  }
  function line(key,a,b,r=.06,sides=6,shade=1){rail(key,[a,b],r,sides,shade)}
  function ring(key,f,u,y,d,r,thickness=.04,sides=20,shade=1){
    const q=Array.from({length:sides+1},(_,i)=>f(u+r*Math.cos(TAU*i/sides),y+r*Math.sin(TAU*i/sides),d))
    rail(key,q,thickness,5,shade)
  }
  function finish() {
    for(const [key,b] of batches){
      if(!b.indices.length)continue
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(b.positions,3))
      geo.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2))
      geo.setAttribute('color',new T.Float32BufferAttribute(b.value,3))
      geo.setIndex(b.indices)
      geo.computeVertexNormals()
      geo.computeBoundingSphere()
      const mesh=new T.Mesh(geo,materials[key])
      mesh.name='Vitus · '+key
      group.add(mesh)
    }
    batches.clear()
  }
  // Owners sharing a draw call can record vertex boundaries before
  // removing zero-area pole faces. No copying of geometry is needed.
  const cursor=()=>new Map(Array.from(batches,([key,b])=>[materials[key],b.positions.length/3]))
  return {frame,face,grid,panel,prism,box,lathe,post,rail,line,ring,cursor,finish}
}
