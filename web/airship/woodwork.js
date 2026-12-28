// Metres. A plane describes a piece of wall by its centre and outward normal.
// Positive relief projects away from the wall. All timber shares a single draw.
import * as T from 'three'
const TAU=2*Math.PI
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x]
const unit=a=>a.map(x=>x/(Math.hypot(...a)||1))
const axes=[[1,0,0],[0,1,0],[0,0,1]]
export function woodwork(){
  const positions=[],colors=[],tags=[],indices=[]
  const palette=new Map()
  // tags: 0 painted trim, 1 clapboard, 2 slate roof, 3 glass,
  // 4 warm light, 5 brass, 6 hardwood, 7 dark window recess,
  // 8 rectangular window with a view inside, 9 weathered copper,
  // 10 wind pennant, 11 navigation light.
  function face(points,paint,kind=0,b=1){
    if(!palette.has(paint))palette.set(paint,new T.Color(paint))
    const c=palette.get(paint),start=positions.length/3
    for(const point of points){
      positions.push(...point)
      colors.push(b*c.r,b*c.g,b*c.b)
      tags.push(kind)
    }
    for(let i=2;i<points.length;i++)indices.push(start,start+i-1,start+i)
  }
  function wall(x,z,nx,nz){
    function at(u,y,d=0){return [x-nz*u+nx*d,y,z+nx*u+nz*d]}
    function box(u,y,d,w,h,l,color,kind=0,lum=1){
      const left=u-w*.5,right=u+w*.5,b=y-h*.5,t=y+h*.5,f=d+.5*l,r=d-.5*l
      const A=at(left,b,r),B=at(right,b,r),C=at(right,t,r),D=at(left,t,r)
      const E=at(left,b,f),F=at(right,b,f),G=at(right,t,f),H=at(left,t,f)
      face([A,B,C,D],color,kind,lum);face([E,H,G,F],color,kind,lum)
      face([D,C,G,H],color,kind,lum);face([A,E,F,B],color,kind,lum)
      face([A,D,H,E],color,kind,lum);face([B,F,G,C],color,kind,lum)
    }
    function line(a,b,w,h,color,kind=0){
      const [u,y,d]=a,[U,Y,D]=b
      const l=Math.hypot(U-u,Y-y)||1
      const dx=(Y-y)*w*.5/l,dy=-(U-u)*w*.5/l
      const corners=[at(u+dx,y+dy,d),at(U+dx,Y+dy,D),at(U-dx,Y-dy,D),at(u-dx,y-dy,d)]
      extrude(corners,[nx*h,0,nz*h],color,kind)
    }
    function pane(u,y,d,w,h){
      // Glass has no paint. Use its three colour channels for local UV
      // and a stable room identifier, including on oblique bay windows.
      const start=positions.length/3,seed=Math.abs(3.15*x+4.37*z+7.21*u+5.83*y)%1
      for(const [a,b] of [[0,0],[0,1],[1,1],[1,0]]){
        positions.push(...at(u+w*(a-.5),y+h*(b-.5),d))
        colors.push(a,b,seed)
        tags.push(8)
      }
      indices.push(start,start+1,start+2,start,start+2,start+3)
    }
    return {at,box,line,pane,
      post:(u,d,y,Y,r,R,c,n=10,k=0)=>rod(at(u,y,d),at(u,Y,d),r,R,c,n,k),
      plate:(poly,d,c,k=0,lum=1)=>face(poly.map(([u,y])=>at(u,y,d)),c,k,lum)}
  }
  function extrude(points,v,color,kind=0){
    const top=points.map(p=>add(p,v))
    face(points,color,kind);face(top,color,kind)
    for(let i=0;i<points.length;i++){
      const j=(i+1)%points.length
      face([points[i],points[j],top[j],top[i]],color,kind)
    }
  }
  function rod(a,b,r,R,color,n=10,kind=0){
    const normal=unit(sub(b,a))
    const U=unit(cross(normal,Math.abs(normal[1])>.97?axes[0]:axes[1])),V=cross(normal,U)
    const p=[],q=[]
    for(let i=0;i<n;i++){
      const dir=add(U.map(x=>Math.cos(i*TAU/n)*x),V,Math.sin(i*TAU/n))
      p.push(add(a,dir,r));q.push(add(b,dir,R))
    }
    if(r)face(p,color,kind)
    if(R)face(q,color,kind)
    for(let i=0;i<n;i++){
      const j=(i+1)%n
      face(r&&R?[p[i],q[i],q[j],p[j]]:r?[p[i],q[i],p[j]]:[p[i],q[i],q[j]],color,kind)
    }
  }
  function bead(p,r,color,k=0,n=8,stretch=1){
    const rings=Math.ceil(n*.5),rows=[]
    for(let j=0;j<=rings;j++){
      const row=[],y=-Math.cos(Math.PI*j/rings),w=Math.sin(Math.PI*j/rings)
      for(let i=0;i<n;i++)row.push(add(p,[Math.sin(i*TAU/n)*w,y*stretch,Math.cos(i*TAU/n)*w],r))
      if(j){
        const last=rows.at(-1)
        for(let i=0;i<n;i++){
          const h=(i+1)%n
          face(j===1?[last[i],row[i],row[h]]:j===rings?[last[i],row[i],last[h]]:[last[i],row[i],row[h],last[h]],color,k)
        }
      }
      rows.push(row)
    }
  }
  function mesh(){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.setAttribute('kind',new T.Float32BufferAttribute(tags,1))
    geo.setIndex(indices)
    geo.computeBoundingBox()
    return geo
  }
  return {face,wall,rod,bead,extrude,mesh,get count(){return tags.length}}
}
