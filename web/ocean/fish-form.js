import * as T from 'three'

export const turn=2*Math.PI
const {sin,cos}=Math
const {lerp,clamp}=T.MathUtils

// Section samples have the form [x, top, bottom, half breadth, …].
// A shape-preserving cubic avoids bulges on slender snouts and tail stocks.
export function sample(rows,x){
  if(x<=rows[0][0])return rows[0]
  if(x>=rows.at(-1)[0])return rows.at(-1)
  let i=0
  while(rows[i+1][0]<x)i++
  const a=rows[i-1],b=rows[i],c=rows[i+1],d=rows[i+2]
  const dx=c[0]-b[0],s=(x-b[0])/dx
  const harmonic=(u,v)=>u*v>0?2*u*v/(u+v):0
  return b.map((value,j)=>{
    if(j===0)return x
    const slope=(c[j]-value)/dx
    const l=a?harmonic((value-a[j])/(b[0]-a[0]),slope):slope
    const r=d?harmonic((d[j]-c[j])/(d[0]-c[0]),slope):slope
    return lerp(value,c[j],s*s*(3-2*s))+dx*s*(1-s)*(l*(1-s)-r*s)
  })
}

// Draw all attached parts in the same local coordinate system. The four
// attachment channels carry part id, UV within that part and a deformation weight.
export function form(){
  const xyz=[],indices=[],tags=[],rgb=[],cache=new Map()
  function patch(nx,ny,point,flip=false){
    for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++){
      const i=xyz.length/3
      const [px,py,pz,dye,part=0,u=0,v=0,w=0]=point(x/nx,y/ny)
      xyz.push(px,py,pz)
      const c=cache.get(dye)||cache.set(dye,new T.Color(dye)).get(dye)
      rgb.push(c.r,c.g,c.b);tags.push(part,u,v,w)
      if(x&&y){
        const a=i-2-nx,b=a+1,c=i-1
        if(flip)indices.push(a,c,b,c,i,b)
        else indices.push(a,b,c,c,b,i)
      }
    }
  }
  function ellipsoid(x,y,z,w,h,d,dye,part=5,n=16,tilt=0){
    patch(Math.max(4,n>>1),n,(u,v)=>{
      const a=Math.PI*u,b=turn*v,dx=-w*cos(a),dy=h*sin(a)*sin(b)
      return [x+dx*cos(tilt)-dy*sin(tilt),y+dy*cos(tilt)+dx*sin(tilt),z+d*sin(a)*cos(b),dye,part,u,v,0]
    })
  }
  function rod(points,dye,part=5,sides=6){
    let ref=new T.Vector3(0,1,0)
    const ring=points.map(([x,y,z,r],i)=>{
      const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)]
      const axis=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
      if(Math.abs(axis.dot(ref))>.99)ref=new T.Vector3(0,0,1)
      const f=new T.Vector3().crossVectors(axis,ref).normalize()
      ref=new T.Vector3().crossVectors(f,axis).normalize()
      return [x,y,z,r,ref,f]
    })
    patch(points.length-1,sides,(u,v)=>{
      const [x,y,z,r,f,g]=ring[Math.round(u*(points.length-1))]
      const p=r*sin(turn*v),q=r*cos(turn*v)
      return [x+p*f.x+q*g.x,y+p*f.y+q*g.y,z+p*f.z+q*g.z,dye,part,u,v,0]
    })
  }
  function geometry(extra=0){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    geo.setAttribute('partUV',new T.Float32BufferAttribute(tags,4))
    geo.setIndex(indices)
    geo.computeVertexNormals();geo.computeBoundingSphere();geo.boundingSphere.radius+=extra
    return geo
  }
  return {patch,ellipsoid,rod,geometry}
}

// Heading comes from the path derivative. Use a separate bank angle so
// the dorsal side remains up even in the tightest turn.
export function swim(object,x,y,z,dx,dy,dz,bank=0){
  object.position.set(x,y,z)
  object.rotation.set(bank,Math.atan2(-dz,dx),clamp(Math.atan2(dy,Math.hypot(dx,dz)),-.68,.68),'YZX')
}

// Stable grain on the object, including when its fins bend.
export const skinNoise=`
float fleck(vec2 p){
  vec3 a=fract(p.xyx*vec3(.1081,.1113,.0973));
  a+=dot(a,a.yzx+33.31);
  return fract((a.x+a.y)*a.z);
}
float dapple(vec2 p){
  vec2 grid=floor(p),s=fract(p);
  s=s*s*(3.-2.*s);
  return mix(mix(fleck(grid),fleck(grid+vec2(1.,0.)),s.x),
             mix(fleck(grid+vec2(0.,1.)),fleck(grid+vec2(1.,1.)),s.x),s.y);
}
float lineMask(float offset,float width){
  float aa=min(.06,.5*fwidth(offset))+.00045;
  return 1.-smoothstep(width-aa,width+aa,abs(offset));
}
`
