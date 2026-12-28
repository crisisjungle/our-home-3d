import * as T from 'three'
// Batches keep curved vault webs continuous, with explicit per-surface UVs.
// Position coordinates are metres, measured east from the centre of the main door.
export const tau=2*Math.PI,V=T.Vector3
const colors=new Map()
function paint(c){
  if(!colors.has(c))colors.set(c,new T.Color(c))
  return colors.get(c)
}
const mix=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t)
export function workshop(materials,name){
  const batches=new Map()
  function grid(key,uSteps,vSteps,point,tint=0xffffff,cut=false){
    if(!batches.has(key))batches.set(key,{xyz:[],indices:[],uv:[],rgb:[]})
    const {xyz,indices,uv,rgb}=batches.get(key),base=xyz.length/3
    const {r,g,b}=paint(tint)
    for(let j=0;j<=vSteps;j++)for(let i=0;i<=uSteps;i++){
      const u=i/uSteps,v=j/vSteps,[x,y,z,s=u,t=v,k=1]=point(u,v)
      xyz.push(x,y,z);uv.push(s,t);rgb.push(r*k,g*k,b*k)
      if(i&&j){
        const d=base+j*(uSteps+1)+i,c=d-1,a=c-uSteps-1
        if(!cut||rgb[a*3]&&rgb[(a+1)*3]&&rgb[d*3])indices.push(a,a+1,d)
        if(!cut||rgb[d*3]&&rgb[c*3]&&rgb[a*3])indices.push(d,c,a)
      }
    }
  }
  // Corners in order: lower left, lower right, upper right, upper left.
  function quad(mat,a,b,c,d,col=0xffffff,w=1,h=1,u0=0,v0=0){
    grid(mat,1,1,(u,v)=>[...mix(mix(a,b,u),mix(d,c,u),v),u*w+u0,v*h+v0],col)
  }
  function panel(mat,x,y,z,width,h,angle=0,col=0xffffff,tiles=[1,1,0,0]){
    const a=width*.5*Math.cos(angle),b=width*.5*Math.sin(angle)
    quad(mat,[x-a,y,z-b],[x+a,y,z+b],[x+a,y+h,z+b],[x-a,y+h,z-b],col,...tiles)
  }
  function box(mat,x,y,z,w,h,d,col=0xffffff,angle=0){
    const cs=Math.cos(angle),sn=Math.sin(angle)
    const p=(a,b)=>[x+cs*a*w/2-sn*b*d/2,y,z+sn*a*w/2+cs*b*d/2]
    const base=[p(-1,1),p(1,1),p(1,-1),p(-1,-1)]
    const top=base.map(([a,b,c])=>[a,b+h,c])
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      quad(mat,base[i],base[j],top[j],top[i],col,(i%2?d:w)/2.8,h/3.5)
    }
    quad(mat,...top,col,w/3,d/3);quad(mat,...base.reverse(),col,w/3,d/3)
  }
  function lathe(mat,x,z,profile,n=12,col=0xffffff,phase=0,flat=false){
    const start=profile[0][0]
    for(let k=1;k<profile.length;k++){
      const [y0,r0,shade0=1]=profile[k-1],[y1,r1,shade1=1]=profile[k]
      const p=(u,v)=>{
        const r=r0+(r1-r0)*v,y=y0+(y1-y0)*v,theta=phase-tau*u
        if(Math.abs(y1-y0)<.002&&Math.min(r0,r1)<.05)return [x+r*Math.cos(theta),y,z+r*Math.sin(theta),r*Math.cos(theta)/3,r*Math.sin(theta)/3,shade0]
        return [x+r*Math.cos(theta),y,z+r*Math.sin(theta),u*Math.max(1,Math.round(Math.max(r0,r1)*tau/2.45)),(y-start)/4.2,shade0+(shade1-shade0)*v]
      }
      if(flat)for(let i=0;i<n;i++)grid(mat,1,1,(u,v)=>p((i+u)/n,v),col)
      else grid(mat,n,1,p,col)
    }
  }
  // Sweep a round rib using parallel transport. Tangent and cross-section do not
  // flip at an arch's apex, even when the control points lie in a vertical plane.
  function rib(mat,points,r,col=0xffffff,sides=7){
    const knots=points.map(p=>new V(...p))
    const axes=[],lengths=[0],last=knots.length-1
    let axis
    for(let i=0;i<=last;i++){
      const dir=knots[Math.min(i+1,last)].clone().sub(knots[Math.max(0,i-1)]).normalize()
      if(!axis)axis=Math.abs(dir.x)<.8?new V(1,0,0):new V(0,0,1)
      const other=new V().crossVectors(dir,axis).normalize()
      axis=new V().crossVectors(other,dir).normalize()
      axes.push([axis,other])
      if(i)lengths.push(lengths[i-1]+knots[i].distanceTo(knots[i-1]))
    }
    grid(mat,sides,last,(u,v)=>{
      const i=Math.round(v*last)
      const a=tau*u,scale=Array.isArray(r)?r[i]:r
      return [...knots[i].clone().addScaledVector(axes[i][0],Math.cos(a)*scale).addScaledVector(axes[i][1],Math.sin(a)*scale).toArray(),u,lengths[i]/3.8]
    },col)
  }
  function finish(parent,instances){
    for(const [key,{xyz,indices,uv,rgb}] of batches){
      const g=new T.BufferGeometry()
      for(const [tag,items,n] of [['position',xyz,3],['uv',uv,2],['color',rgb,3]])
        g.setAttribute(tag,new T.Float32BufferAttribute(items,n))
      g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere()
      if(!materials[key])throw Error('Missing surface '+key)
      const mesh=instances?new T.InstancedMesh(g,materials[key],instances.length):new T.Mesh(g,materials[key])
      if(instances)instances.forEach((m,i)=>mesh.setMatrixAt(i,m))
      mesh.name=name+' / '+key
      parent.add(mesh)
    }
    batches.clear()
  }
  return {grid,panel,box,quad,lathe,rib,finish}
}
export function crown(x,half,rise){
  // A pair of circular arcs centred on the springing line.
  const radius=(half*half+rise*rise)/(2*half)
  return Math.sqrt(Math.max(0,radius**2-(Math.abs(x)*half+radius-half)**2))
}
export const line=(n,p)=>Array.from({length:n+1},(_,i)=>p(i/n))
export function arch(kit,a,b,bottom,top,radius=.34,tint=0x887c68){
  const w=Math.hypot(b[0]-a[0],b[1]-a[1])
  const points=line(22,v=>{
    const s=Math.sin((v-.5)*Math.PI),t=.5+.5*s
    return [a[0]+(b[0]-a[0])*t,bottom+crown(s,w/2,top-bottom),a[1]+(b[1]-a[1])*t]
  })
  kit.rib('stone',points,radius,tint,9)
  kit.rib('stone',points.map(([x,y,z])=>[x,y-radius*.77,z]),radius*.42,0xcdbb9e,6)
  return points
}
