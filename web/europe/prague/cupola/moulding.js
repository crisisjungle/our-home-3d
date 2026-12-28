// Sections of the church and its separately owned municipal belfry.
// X points to the right in a frontal view, Y is elevation, Z is relief.
import * as T from 'three'
import panels from './panels.json'

export const tau=Math.PI*2
const {sin,cos}=Math
export const stone=0xb9ac9a, shade=0x877d70, trim=0xd6c9b6, green=0x6a968b, seam=0x3e655e,
  deep=0x283332, gilt=0xe0ad52, dark=0x332f30, white=0xffffff
export const centre=[-576.681,-162.338], tower=[-563,-148.785]
export const octant=.56*Math.PI/180, compass=1.29*Math.PI/180
export function face(c,theta){
  const d=cos(theta),e=sin(theta)
  return (x,y,r)=>[c[0]+d*r+e*x,y,c[1]+e*r-d*x]
}
export const bay=i=>face(centre,octant+i*tau/8)
export const bell=i=>face(tower,compass+i*tau/4)
export const lerp=(a,b,f)=>a+(b-a)*f
export const seq=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i))
export function profile(m,x,i=1){
  let j=1
  while(j<m.length-1&&x>m[j][0])j++
  const a=m[j-1],b=m[j]
  return lerp(a[i],b[i],T.MathUtils.clamp((x-a[0])/(b[0]-a[0]),0,1))
}
const palette=new Map()
function paint(c){
  if(!palette.has(c))palette.set(c,new T.Color(c).toArray())
  return palette.get(c)
}
export function brush(){
  const positions=[],indices=[],colours=[],uv=[]
  const pt=(p,col,name,u,v)=>{
    const i=positions.length/3
    positions.push(...p)
    colours.push(...paint(col))
    if(name==='panRoof')uv.push(u,v)
    else if(name){
      const [x,y,w,h]=panels.map[name]
      uv.push((x+.5+u*(w-1))/panels.width,(y+.5+v*(h-1))/panels.height)
    }else uv.push(.5,.5)
    return i
  }
  function grid(nx,ny,fn,col=white,name=null,rect=null){
    let k=positions.length/3
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const u=i/nx,v=j/ny
      const p=fn(u,v,i,j)
      const tex=rect?rect(u,v,i,j):[u,v]
      const rgb=typeof col==='function'?col(u,v,i,j):col
      const a=pt(p,rgb,name,...tex)
      if(i&&j)indices.push(a-nx-2,a-nx-1,a, a-nx-2,a,a-1)
    }
    return k
  }
  function clay(v,t,col){
    for(let j=0;j<3;j++){
      const i=pt(v[j],col)
      uv[i*2]=t[j][0];uv[i*2+1]=t[j][1]
      indices.push(i)
    }
  }
  function tri(a,b,c,col){
    indices.push(pt(a,col),pt(b,col),pt(c,col))
  }
  function quad(a,b,c,d,col,name){
    const k=pt(a,col,name,0,0)
    pt(b,col,name,1,0);pt(c,col,name,1,1);pt(d,col,name,0,1)
    indices.push(k,k+1,k+2,k,k+2,k+3)
  }
  function pinch(a,b,r,s,col,n=6,angular=0){
    const v=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize()
    const p=Math.abs(v.y)>.93?new T.Vector3(1,0,0):new T.Vector3(0,1,0)
    const m=p.cross(v).normalize(),g=v.clone().cross(m)
    grid(n,1,(u,t)=>{
      const th=tau*u+angular,h=lerp(r,s,t)
      const anchor=t?b:a
      return [anchor[0]+h*(cos(th)*m.x+sin(th)*g.x),
        anchor[1]+h*(cos(th)*m.y+sin(th)*g.y),anchor[2]+h*(cos(th)*m.z+sin(th)*g.z)]
    },col)
  }
  // Parallel transport the cross section instead of twisting each segment.
  function pipe(rail,r,col,m=5){
    const a=new T.Vector3(),b=new T.Vector3(),p=new T.Vector3(),v=new T.Vector3()
    grid(m,rail.length-1,(u,t,i,j)=>{
      if(i===0){
        v.fromArray(rail[Math.min(j+1,rail.length-1)]).sub(p.fromArray(rail[Math.max(0,j-1)])).normalize()
        if(!j||Math.abs(v.dot(a))>.995){
          a.set(0,1,0)
          if(Math.abs(v.y)>.92)a.set(1,0,0)
        }
        b.crossVectors(v,a).normalize()
        a.crossVectors(b,v)
      }
      const h=typeof r==='number'?r:r(t,j)
      return p.fromArray(rail[j]).addScaledVector(a,h*cos(u*tau)).addScaledVector(b,h*sin(u*tau)).toArray()
    },col)
  }
  function lathe(f,x,z,stations,col,n=14,texture=null,uvs=null){
    grid(n,stations.length-1,(u,v,i,j)=>{
      const [y,rx,rz=rx]=stations[j]
      return f(x+sin(tau*u)*rx,y,z+cos(tau*u)*rz)
    },col,texture,uvs)
  }
  function panel(f,x,y0,y1,r,w,col,name=null){
    grid(1,1,(u,v)=>f(x+w*(u-.5),lerp(y1,y0,v),r),col,name)
  }
  function cornice(f,w,y,z,steps,col){
    const end=steps.length-1
    grid(1,end,(u,v,i,j)=>{
      const [dy,dz,wing=0]=steps[j]
      return f((w+wing)*(2*u-1),y+dy,z+dz)
    },col)
  }
  function finish(){
    if(!indices.length)return
    const g=new T.BufferGeometry()
    g.setIndex(indices)
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    g.setAttribute('color',new T.Float32BufferAttribute(colours,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.computeVertexNormals()
    return g
  }
  return {grid,clay,tri,quad,pinch,pipe,lathe,panel,cornice,finish}
}
export function layers(){
  return {stone:brush(),photo:brush(),copper:brush(),gold:brush(),cut:brush(),tiles:brush()}
}
// A closed polygonal return around a wall. Adjacent bays share every
// vertex along the radial section. The roof and step clearances therefore
// follow the visible geometry even between the cardinal axes.
export function revolve(g,f,strip,col,n=64,relief=null){
  g.grid(n,strip.length-1,(u,t,i,j)=>{
    const [y,r,detail=0]=strip[j]
    const b=relief?r+detail*relief(u):r
    return f(b*sin(tau*u),y,b*cos(tau*u))
  },col)
}
export function medallion(g,f,x,y,z,rx,ry,radii,col,n=32){
  g.grid(n,radii.length-1,(u,t,i,j)=>{
    const [r,depth]=radii[j]
    return f(x+r*rx*cos(u*tau),y+r*ry*sin(u*tau),z+depth)
  },col)
}
export function wheel(g,f,x,y,z,rx,ry,col,map,n=32){
  for(let i=0;i<n;i++){
    const p=u=>[.5+.5*cos(tau*u/n),.5+.5*sin(tau*u/n)]
    const a=p(i),b=p(i+1)
    // Fan triangles are packed as two half sectors with a shared edge.
    if(i%2)continue
    const c=p(i+2)
    const uv=(u,t)=>!t?(u?a:[.5,.5]):(u?b:c)
    g.grid(1,1,(u,t)=>{
      const [w,h]=uv(u,t)
      return f(x+(2*w-1)*rx,y-(2*h-1)*ry,z)
    },col,map,uv)
  }
}
export function bent(g,f,path,profile,col){
  const last=path.length-1
  const normals=path.map(([x,y],i)=>{
    const a=path[Math.max(0,i-1)],b=path[Math.min(i+1,last)]
    const d=Math.hypot(b[1]-a[1],b[0]-a[0])
    return [(a[1]-b[1])/d,(b[0]-a[0])/d]
  })
  g.grid(last,profile.length-1,(u,t,i,j)=>{
    const [d,z]=profile[j],[x,y]=path[i]
    return f(x+d*normals[i][0],y+d*normals[i][1],z)
  },col)
}
