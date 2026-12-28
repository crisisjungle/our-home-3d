// Vertex-coloured, atlas-mapped stonework. Local face X goes from left
// to right as seen from the piazza, Z is positive towards the spectator.
import * as T from 'three'
import atlas from './atlas.json' with {type:'json'}

export const WALL=0,PANE=1,LAMP=2,INSIDE=3,FLOOR=4,GILT=5,BRIGHT=6,TILE=7,LEAD=8,SHOP=9,GRAVEL=10,GLASS=11
export const LACE=12,PAVERS=13,SKYLIGHT=14,VENT=15,RIDGE=16,WASH=17
export const IVORY=0xd4c3ad,STONE=0xb5a28f,PLASTER=0xe4d5c0,SHADOW=0x807065,IRON=0x393532
export const TAU=Math.PI*2
const white=0xffffff
const cache=new Map()
function color(rgb){
  if(Array.isArray(rgb))return rgb
  if(cache.has(rgb))return cache.get(rgb)
  const c=new T.Color(rgb)
  const v=[c.r,c.g,c.b]
  cache.set(rgb,v)
  return v
}
export function tone(rgb,amp){
  return color(rgb).map(c=>Math.min(1,c*amp))
}
const rects=new Map()
for(const [key,[x,y,w,h]] of Object.entries(atlas.patch)){
  const [W,H]=atlas.size
  rects.set(key,[(x+.5)/W,1-(y+h-.5)/H,(w-1)/W,(h-1)/H])
}
export const region=k=>rects.get(k)
const full=[[0,0],[1,0],[1,1],[0,1]]
function mapped(key,coords){
  if(!key)return coords
  const [x,y,w,h]=rects.get(key)
  return coords.map(([s,t])=>[x+w*s,y+h*t])
}

export class Batch{
  constructor(detail=false){
    this.v=[];this.uv=[];this.c=[];this.code=[];this.faces=[]
    this.detail=detail
  }
  face(points,patch,tint=white,kind=WALL,uv=full,shade=null){
    if(patch&&typeof patch!=='function'&&!rects.has(patch))throw new Error('Missing surface '+patch)
    const txt=mapped(patch,uv),base=this.v.length/3,[r,g,b]=color(tint)
    for(let j=0;j<points.length;j++){
      const amount=shade?shade[j]:1
      this.v.push(...points[j])
      this.uv.push(...txt[j])
      this.code.push(kind+(patch?32:0))
      this.c.push(Math.min(255,Math.round(255*r*amount)),Math.min(255,Math.round(255*g*amount)),Math.min(255,Math.round(255*b*amount)))
      if(j>=2)this.faces.push(base,base+j-1,base+j)
    }
  }
  frame(a,b){return new Face(this,a,b)}
  output(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.v,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    g.setAttribute('surface',new T.Uint8BufferAttribute(this.code,1))
    g.setAttribute('color',new T.Uint8BufferAttribute(this.c,3,true))
    g.setIndex(this.faces)
    g.computeVertexNormals()
    g.computeBoundingBox()
    g.computeBoundingSphere()
    return g
  }
}

export class Face{
  constructor(batch,[x,z],[u,v]){
    const w=Math.hypot(u-x,v-z)
    this.b=batch;this.x=x;this.z=z;this.w=w
    this.ax=(u-x)/w;this.az=(v-z)/w
    this.detail=batch.detail
  }
  pt(x,y,z=0){
    return [this.x+this.ax*x-this.az*z,y,this.z+this.az*x+this.ax*z]
  }
  base(x,z=0){
    const p=this.pt(x,0,z)
    return [p[0],p[2]]
  }
  child(x,z,u,v){return this.b.frame(this.base(x,z),this.base(u,v))}
  q(pts,patch,col,kind,uv,shade){
    this.b.face(pts.map(p=>this.pt(...p)),patch,col,kind,uv,shade)
  }
  panel(a,y,b,h,z=0,patch=null,col=white,kind=WALL,uv=null,shade=null){
    if(b-a<.0001||h-y<.0001)return
    let corners=full
    if(uv){
      const [p,q,r,s]=uv
      corners=[[p,q],[r,q],[r,s],[p,s]]
    }
    this.q([[a,y,z],[b,y,z],[b,h,z],[a,h,z]],patch,col,kind,corners,shade)
  }
  // Bounds are in metres. The depth interval [back,front] is orthogonal
  // to this façade. Ground courses can omit the hidden rear.
  block(x0,x1,y0,y1,back,front,col,closed=false,patch=null,kind=WALL){
    if(x1<=x0||y1<=y0||front<back)return
    const A=[x0,y0,front],B=[x1,y0,front],C=[x1,y1,front],D=[x0,y1,front]
    const E=[x0,y0,back],F=[x1,y0,back],G=[x1,y1,back],H=[x0,y1,back]
    this.q([A,B,C,D],patch,col,kind)
    if(front===back)return
    this.q([E,A,D,H],null,tone(col,.88))
    this.q([B,F,G,C],null,tone(col,.88))
    this.q([D,C,G,H],null,col)
    this.q([E,F,B,A],null,tone(col,.57))
    if(closed)this.q([F,E,H,G],null,col)
  }
  band(y,h,z,d,col,x0=0,x1=this.w){this.block(x0,x1,y,y+h,z-d,z,col)}
  pillar(x,z,profile,col,n=this.detail?12:6){
    for(let j=1;j<profile.length;j++){
      const [y,r]=profile[j-1],[Y,R]=profile[j]
      const base=Y===y&&R>r?.65:1
      for(let k=0;k<n;k++){
        const a=k*TAU/n,b=(k+1)*TAU/n
        const u=Math.sin(a),v=Math.cos(a),s=Math.sin(b),t=Math.cos(b)
        this.q([[x+u*r,y,z+v*r],[x+s*r,y,z+t*r],[x+s*R,Y,z+t*R],[x+u*R,Y,z+v*R]],
               null,tone(col,base),WALL,full,[v<-.1?.7:1,t<-.1?.7:1,t<-.1?.7:1,v<-.1?.7:1])
      }
    }
  }
  arch(x,y,r,R,back,front,col,n=this.detail?18:8,outer=true){
    const ring=(a,r,z)=>[x+Math.cos(a)*r,y+Math.sin(a)*r,z]
    for(let i=0;i<n;i++){
      const a=Math.PI*i/n,b=Math.PI*(i+1)/n
      if(R>r)this.q([ring(a,r,front),ring(a,R,front),ring(b,R,front),ring(b,r,front)],null,col)
      if(back!==front){
        this.q([ring(a,r,back),ring(a,r,front),ring(b,r,front),ring(b,r,back)],null,tone(col,.68))
        if(outer&&R>r)this.q([ring(a,R,front),ring(a,R,back),ring(b,R,back),ring(b,R,front)],null,col)
      }
    }
  }
  // Cut a round arch all the way through the mass. Image coordinates
  // are independent of the arch span, so a single view can cover a façade.
  opening(left,right,bottom,top,centre,spring,r,front,back,col,patch=null,project=null,n=this.detail?18:8){
    const q=(a,y,b,h,y2=y)=>{
      if(b<=a+.00001)return
      const pts=[[a,y,front],[b,y2,front],[b,h,front],[a,h,front]]
      const uv=project?pts.map(([x,y])=>project(x,y)):full
      this.q(pts,patch,col,BRIGHT,uv)
      if(back!==front)this.q(pts.map(([x,y])=>[x,y,back]).reverse(),null,tone(IVORY,.67))
    }
    const p=centre-r,u=centre+r
    q(left,bottom,p,top)
    q(u,bottom,right,top)
    for(let j=0;j<n;j++){
      const a=Math.PI*j/n,b=Math.PI*(j+1)/n
      q(centre-r*Math.cos(a),spring+r*Math.sin(a),centre-r*Math.cos(b),top,spring+r*Math.sin(b))
    }
    if(back===front)return
    this.arch(centre,spring,r,r,back,front,IVORY,n,false)
    for(const x of [p,u])this.q([[x,bottom,front],[x,bottom,back],[x,spring,back],[x,spring,front]],null,tone(IVORY,.65))
  }
  floor(a,b,z0,z1,y,patch,col=white,kind=FLOOR,uv=full){
    this.q([[a,y,z1],[b,y,z1],[b,y,z0],[a,y,z0]],patch,col,kind,uv)
  }
}

export function cornice(f,y,depth=.44,h=.42,col=IVORY,x0=0,x1=f.w){
  if(f.detail){
    f.band(y-h*.58,h*.26,depth*.56,depth*.62,tone(col,.78),x0,x1)
    f.band(y-h*.32,h*.24,depth*.84,depth*.92,col,x0,x1)
  }
  f.band(y-h*.08,h*.50,depth,depth+.075,col,x0,x1)
}
