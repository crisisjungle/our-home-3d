// All dimensions are metres. Local +Z is the face of a wall and +X runs
// across it. Repeated bays are drawn from a single set of vertices.
import * as T from 'three'

export const TAU=2*Math.PI
export const HALF=Math.PI/2
export const STONE=0, FRONT=1, DOOR=2, GLASS=3, ROOF=4, METAL=5, GOLD=6, CAND=7, WEATHER=8
export const PORTICO=9, DECOR=10, SOFFIT=11, CARVE=12, PLATE=13, CUSP=14, PANEL=15, APSE=16
export const WING=19, CARTOUCHE=20, AISLE=21
export const SCREEN_CARVING=26, LOWER_DRAPE=27, APRON=28, STAIR=29, EAST_STONE=30, INCLINED_STONE=32
export const RIDGE=37, FINIAL=40, TABLET=41, PENDANT=42, FOIL=43
export const ATTIC_BLOCK=22, ATTIC_ROBE=23, ATTIC_SLOPE=24
export const lintel=0xd7cbbb, dark=0x75645b, shade=0xa49281, marble=0xe2d7c9, trim=0xeee4d6
const colors=new Map()
function rgb(n){
  let c=colors.get(n)
  if(!c){
    const t=new T.Color(n)
    c=[Math.round(t.r*255),Math.round(t.g*255),Math.round(t.b*255)]
    colors.set(n,c)
  }
  return c
}
function transform(x,y,z,angle=0,sx=1,sy=1,sz=1) {
  return new T.Matrix4().makeRotationY(angle).scale(new T.Vector3(sx,sy,sz)).setPosition(x,y,z)
}
const tmpA=new T.Vector3(),tmpB=new T.Vector3(),tmpN=new T.Vector3()
function normal(a,b,c) {
  tmpA.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);tmpB.set(c[0]-a[0],c[1]-a[1],c[2]-a[2])
  tmpN.crossVectors(tmpA,tmpB).normalize().multiplyScalar(127)
  return [Math.round(tmpN.x),Math.round(tmpN.y),Math.round(tmpN.z)]
}
export class Stone {
  constructor(level,patterns){
    this.level=level
    this.patterns=patterns
    this.matrix=new T.Matrix4()
    this.p=[];this.n=[];this.c=[];this.uv=[];this.i=[]
  }
  at(x,y,z,a,fn,sx=1,sy=1,sz=1){
    const m=this.matrix
    this.matrix=m.clone().multiply(transform(x,y,z,a,sx,sy,sz))
    fn(this)
    this.matrix=m
  }
  repeat(key,x,y,z,a,fn,sx=1,sy=1,sz=1){
    // Nested details stay in their parent bay. This preserves joint culling.
    if(!this.patterns)return this.at(x,y,z,a,fn,sx,sy,sz)
    let pattern=this.patterns.get(key)
    if(!pattern){
      const v=new Stone(this.level)
      fn(v)
      pattern={geometry:v.geometry(),matrices:[]}
      this.patterns.set(key,pattern)
    }
    pattern.matrices.push(this.matrix.clone().multiply(transform(x,y,z,a,sx,sy,sz)))
  }
  coords([x,y,z]){
    const m=this.matrix.elements
    // A head bent over a book, a wrist and the oblique lines of the
    // roof use pitch or roll as well as the common wall rotation.
    const p=[m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],
      m[2]*x+m[6]*y+m[10]*z+m[14]]
    if(this.section)this.section(p)
    return p
  }
  face(a,b,c,d,color=marble,surface=STONE,uv){
    const p=this.coords(a),q=this.coords(b),r=this.coords(c),s=d&&this.coords(d)
    const id=this.p.length/3
    let [rx,ry,rz]=normal(p,q,r)
    const [cr,cg,cb]=rgb(color)
    const flip=surface===ROOF&&ry<0
    if(flip){rx=-rx;ry=-ry;rz=-rz}
    if(!rx&&!ry&&!rz)return
    for(let j=0;j<(s?4:3);j++){
      const t=j===0?p:j===1?q:j===2?r:s
      this.p.push(t[0],t[1],t[2])
      this.n.push(rx,ry,rz)
      this.c.push(cr,cg,cb)
      this.uv.push(uv?uv[j][0]:0,uv?uv[j][1]:0,surface)
    }
    if(flip){
      this.i.push(id,id+2,id+1)
      if(s)this.i.push(id,id+3,id+2)
    }else{
      this.i.push(id,id+1,id+2)
      if(s)this.i.push(id,id+2,id+3)
    }
  }
  // An indexed surface laid out in horizontal rings. Use continuous
  // normals here for sculpted features, but leave the stone arrises sharp.
  skin(rings,col,surface=CAND,closed=true){
    const start=this.p.length/3
    const rows=rings.map(row=>row.map(p=>this.coords(p)))
    const h=rows.length,w=rows[0].length
    const [r,g,b]=rgb(col)
    for(let i=0;i<h;i++)for(let j=0;j<w;j++){
      const p=rows[i][j]
      const low=rows[Math.max(0,i-1)][j],high=rows[Math.min(h-1,i+1)][j]
      const prev=rows[i][closed?(j+w-1)%w:Math.max(j-1,0)]
      const next=rows[i][closed?(j+1)%w:Math.min(j+1,w-1)]
      const normal=tmpN.set(high[0]-low[0],high[1]-low[1],high[2]-low[2])
        .cross(tmpB.set(next[0]-prev[0],next[1]-prev[1],next[2]-prev[2]))
        .normalize().multiplyScalar(127)
      this.p.push(...p)
      this.n.push(Math.round(normal.x),Math.round(normal.y),Math.round(normal.z))
      this.c.push(r,g,b);this.uv.push(0,0,surface)
      if(!i||(!closed&&j===w-1))continue
      const a=start+(i-1)*w+j,q=start+(i-1)*w+(j+1)%w
      this.i.push(q,a,a+w,q,a+w,q+w)
    }
  }
  sweep(points,radii,col=marble,surface=CAND,n=8,steps=2){
    // Follow a limb, hair lock or a fold without twisting at each joint.
    const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
    const u=new T.Vector3(),v=new T.Vector3(),rows=[]
    const end=(points.length-1)*steps
    for(let i=0;i<=end;i++){
      const tangent=path.getTangent(i/end)
      if(!i)u.set(Math.abs(tangent.y)>.88?1:0,Math.abs(tangent.y)>.88?0:1,0)
      u.addScaledVector(tangent,-u.dot(tangent)).normalize()
      v.crossVectors(u,tangent)
      const p=path.getPoint(i/end)
      const j=Math.min(Math.floor(i/steps),points.length-2)
      const r=T.MathUtils.lerp(radii[j],radii[j+1],i/steps-j)
      rows.push(Array.from({length:n},(_,k)=>{
        const a=TAU*k/n
        return p.clone().addScaledVector(u,r*Math.cos(a)).addScaledVector(v,r*Math.sin(a)).toArray()
      }))
    }
    this.skin(rows,col,surface)
  }
  box(x,y,z,w,h,d,col=marble,s=STONE){
    const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,k=z-d/2,f=z+d/2
    this.face([l,b,f],[r,b,f],[r,t,f],[l,t,f],col,s)
    this.face([r,b,k],[l,b,k],[l,t,k],[r,t,k],col,s)
    this.face([l,b,k],[l,b,f],[l,t,f],[l,t,k],col,s)
    this.face([r,b,f],[r,b,k],[r,t,k],[r,t,f],col,s)
    this.face([l,t,f],[r,t,f],[r,t,k],[l,t,k],col,s)
    this.face([l,b,k],[r,b,k],[r,b,f],[l,b,f],col,s)
  }
  // A profile along Y, including flat changes of radius at mouldings.
  shaft(x,y,z,sections,n=8,col=marble,rot=0,s=CAND) {
    let old
    for(const [h,r,c=col,depth=r,dx=0,dz=0] of sections){
      const cur=[]
      for(let j=0;j<n;j++){
        const a=rot+j*TAU/n
        cur.push([x+dx+r*Math.cos(a),y+h,z+dz+depth*Math.sin(a)])
      }
      if(old){
        for(let j=0;j<n;j++){
          const k=(j+1)%n
          if(old[j][0]===old[k][0]&&old[j][2]===old[k][2])this.face(cur[j],cur[k],old[j],null,c,s)
          else if(!r)this.face(old[k],old[j],cur[j],null,c,s)
          else this.face(old[k],old[j],cur[j],cur[k],c,s)
        }
      }
      old=cur
    }
  }
  pin(x,y,z,h,b,t=0,col=marble,n=6,s=CAND){
    this.shaft(x,y,z,[[0,b],[h,t]],n,col,Math.PI/n,s)
  }
  rod(a,b,r,col=marble,n=4,t=r,s=CAND){
    const d=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
    if(!d.lengthSq())return
    const u=new T.Vector3(Math.abs(d.y)>.95?1:0,Math.abs(d.y)>.95?0:1,0).cross(d).normalize()
    const v=new T.Vector3().crossVectors(d,u)
    let first,last
    for(let j=0;j<=n;j++){
      const phi=(j+.5)*TAU/n,x=Math.cos(phi),y=Math.sin(phi)
      const px=u.x*x+v.x*y,py=u.y*x+v.y*y,pz=u.z*x+v.z*y
      const p=[a[0]+r*px,a[1]+r*py,a[2]+r*pz],q=[b[0]+t*px,b[1]+t*py,b[2]+t*pz]
      if(j)this.face(first,p,q,t?last:null,col,s)
      first=p;last=q
    }
  }
  // Curved moulding swept in the wall plane with a bevel on its face.
  band(path,z,r,d,col=marble,s=CAND,fill=true){
    let aa,bb,cc,dd
    for(let j=0;j<path.length;j++){
      const [x,y]=path[j],p=path[j?j-1:0],q=path[Math.min(j+1,path.length-1)]
      const dx=q[0]-p[0],dy=q[1]-p[1],k=r/(Math.hypot(dx,dy)||1)
      const a=[x+dy*k,y-dx*k,z+d/2],b=[x-dy*k,y+dx*k,z+d/2]
      const c=[a[0],a[1],z-d/2],e=[b[0],b[1],z-d/2]
      if(j){
        this.face(aa,a,b,bb,col,s)
        if(d){
          this.face(cc,aa,a,c,col,s)
          this.face(bb,dd,e,b,col,s)
          if(fill)this.face(dd,e,c,cc,col,s)
        }
      }
      aa=a;bb=b;cc=c;dd=e
    }
  }
  polygon(path,z,d,col=marble,s=STONE){
    const contour=path.map(([x,y])=>new T.Vector2(x,y))
    const tris=T.ShapeUtils.triangulateShape(contour,[])
    const front=path.map(([x,y])=>[x,y,z+d/2]),back=path.map(([x,y])=>[x,y,z-d/2])
    for(const [a,b,c] of tris){
      this.face(front[a],front[b],front[c],null,col,s)
      if(d)this.face(back[c],back[b],back[a],null,col,s)
    }
    if(!d)return
    for(let j=0;j<path.length;j++){
      const k=(j+1)%path.length
      this.face(front[j],back[j],back[k],front[k],col,s)
    }
  }
  geometry(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
    g.setAttribute('normal',new T.Int8BufferAttribute(this.n,3,true))
    g.setAttribute('color',new T.Uint8BufferAttribute(this.c,3,true))
    g.setAttribute('milanUv',new T.Float32BufferAttribute(this.uv,3))
    g.setIndex(this.i)
    g.computeBoundingSphere()
    return g
  }
}

export function arch(x,spring,w,rise,n=6){
  const r=w/2,center=(rise*rise-r*r)/(2*r)
  const angle=Math.atan2(rise,center),radius=r+center
  const p=[]
  for(let j=0;j<=2*n;j++){
    const a=(j<=n?j:2*n-j)*angle/n
    p.push([x+(j<=n?-1:1)*(radius*Math.cos(a)-center),spring+radius*Math.sin(a)])
  }
  return p
}
export function oval(x,y,w,h,n=10){
  return Array.from({length:n+1},(_,j)=>[x+w*Math.cos(TAU*j/n),y+h*Math.sin(TAU*j/n)])
}
export function curve(p,q,r,s,n=8){
  const a=[]
  for(let i=0;i<=n;i++){
    const t=i/n,h=1-t
    a.push([0,1].map(k=>h*h*h*p[k]+3*h*h*t*q[k]+3*h*t*t*r[k]+t*t*t*s[k]))
  }
  return a
}
