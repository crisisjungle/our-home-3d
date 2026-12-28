// Passage from the Old Royal Palace to St Vitus, IPR 70918.
// u=0 at the eastern corner of the palace. +u runs towards the cathedral.
// The west face is not exactly parallel to the east face.
import {BufferGeometry,Float32BufferAttribute,Group,Mesh,MirroredRepeatWrapping} from 'three'
import {frame,masonry,mix} from './mesh.js'
import {choirClip,easternChoir,choirBarrier,parapetBarrier} from './castle_choir.js'
const east=frame([-738.75,-467.70],[-743.60,-478.70])
const back=u=>-4.3754+.009324*(u+.2566)
const spring=75.8624,arch=77.6652,belt=78.672,foot=71.85
const left=5.4646,right=6.8968
const openings=[[.098,left],[right,12.058]]
const origin=east.a
const inside=(x,z)=>x> -752&&x< -735&&z> -483&&z< -462
function local(x,z){
  const dx=x-origin[0],dz=z-origin[1]
  return [dx*east.dx+dz*east.dz,-dx*east.dz+dz*east.dx]
}

export function passageWalk(x,z,walk) {
  if(!inside(x,z)||!walk)return null
  const [u,d]=local(x,z)
  // Avoid the end of the north-western buttress while crossing from
  // the gallery into the court. The surveyed original is retained above.
  if(u>right+.284&&u<9.034&&d>=-8.535&&d<back(u))return walk(x,z)
  if(d> .128||d<back(u)-.064)return null
  if(d< -4.05&&u>9.245)return null
  if(d> -.22&&u>10.91)return null
  if((u>.365&&u<left-.284)||(u>right+.284&&u<11.604))return walk(x,z)
  return null
}
export function passageBarrier(x,z){
  if(choirBarrier(x,z)||parapetBarrier(x,z))return true
  if(!inside(x,z))return false
  const [u,d]=local(x,z)
  if(u>9.034&&u<10.39&&d>=-8.535&&d<back(u))return true
  if(d> .278||d<back(u)-.269)return false
  if(u>left-.28&&u<right+.28)return true
  if(u>=9.245&&u<12.2&&d< -4.05)return true
  return u>10.91&&u<12.302&&d>-.22
}
export const passageOwner=header=>header.features.findIndex(f=>f[0]==='70918')
export function maskPassage(meshes,header) {
  const owner=passageOwner(header)
  if(owner<0)return
  trimShaft(meshes,header)
  for(const [key,mesh]of Object.entries(meshes)){
    if(!(key==='roofs'||/^wall\d+$/.test(key))||!mesh.owners?.includes(owner))continue
    const mask=mesh.superseded??=new Uint8Array(mesh.owners.length)
    mesh.owners.forEach((id,i)=>{if(id===owner)mask[i]=1})
  }
}

// North of the pier the 2009 foundation occupies the visible opening.
// 2023 slices and C0/C13 agree on the west buttress side at u≈9.7 m.
// Trim only the older fill on the display mesh. Preserve both the survey
// index and the portions of each triangle outside this prism, with UVs.
const remainders=new WeakMap()
function trimShaft(meshes,header) {
  const owner=header.features.findIndex(f=>f[0]==='70215')
  if(owner<0)return
  const prisms=[
    choirClip,
    [p=>p[5]-3.085,p=>9.659-p[5],p=>p[6]+8.478,p=>.261-p[6],p=>82.484-p[1]],
    [p=>p[5]-9.659,p=>12.069-p[5],p=>p[6]+4.35,p=>.06-p[6],p=>82.71-p[1]],
  ]
  for(const [key,mesh]of Object.entries(meshes)){
    if(!/^(wall|survey)\d+$/.test(key)||!mesh.owners?.includes(owner))continue
    const {position,indices,geometry,owners}=mesh
    const uv=geometry.attributes.uv
    if(!uv)continue
    const mask=mesh.superseded??=new Uint8Array(owners.length)
    const result={position:[],uv:[],index:[]}
    function point(index){
      const i=indices[index],x=position[3*i],z=position[3*i+2]
      return [x,position[3*i+1],z,uv.getX(i),uv.getY(i),...local(x,z)]
    }
    function keep(polygon){
      if(polygon.length<3)return
      const start=result.position.length/3
      for(const [x,y,z,u,v]of polygon){
        result.position.push(x,y,z)
        result.uv.push(u,v)
      }
      for(let j=2;j<polygon.length;j++)result.index.push(start,start+j-1,start+j)
    }
    for(let i=0;i<owners.length;i++){
      if(owners[i]!==owner||mask[i])continue
      const a=3*indices[i*3]
      if(position[a+1]>104||position[a]<-774||position[a]>-714||
         position[a+2]<-497||position[a+2]>-448)continue
      let remaining=[[point(3*i),point(3*i+1),point(3*i+2)]]
      let clipped=false
      for(const sides of prisms){
        const next=[]
        for(const polygon of remaining){
          if(sides.some(side=>polygon.every(p=>side(p)<0))){
            next.push(polygon)
            continue
          }
          let poly=polygon
          const strips=[]
          for(const side of sides){
            const a=[],b=[]
            for(let k=0;k<poly.length;k++){
              const p=poly[k],q=poly[(k+1)%poly.length]
              const h=side(p),t=side(q)
              if(h>=0)a.push(p)
              if(h<=0)b.push(p)
              if(h*t<0){
                const crossing=p.map((n,j)=>mix(n,q[j],h/(h-t)))
                a.push(crossing)
                b.push(crossing)
              }
            }
            strips.push(b)
            poly=a
            if(poly.length<3)break
          }
          if(poly.length>=3){
            clipped=true
            for(const strip of strips)if(strip.length>=3)next.push(strip)
          }else next.push(polygon)
        }
        remaining=next
      }
      if(!clipped)continue
      mask[i]=1
      for(const piece of remaining)keep(piece)
    }
    if(result.index.length)remainders.set(mesh,result)
  }
}

function restoredEdges(group,parent,meshes){
  for(const [key,mesh]of Object.entries(meshes)){
    const clip=remainders.get(mesh)
    if(!clip)continue
    const source=parent.parent.getObjectByName('Praha · '+key)
    if(!source)continue
    const g=new BufferGeometry()
    g.setAttribute('position',new Float32BufferAttribute(clip.position,3))
    g.setAttribute('uv',new Float32BufferAttribute(clip.uv,2))
    g.setIndex(clip.index)
    g.computeVertexNormals()
    const rim=new Mesh(g,source.material)
    rim.name='Vitus · passage edge · '+key
    rim.userData.municipalId='70215'
    rim.receiveShadow=rim.castShadow=true
    group.add(rim)
    remainders.delete(mesh)
  }
}

const atlas=(x,y)=>[x/1024,y/1216]
function rectangle(b,f,u,y,v,h,d,rect,shade=1){
  if(v<=u||h<=y)return
  const [x0,y0,x1,y1]=rect
  b.face('passage',f(u,h,d),f(v,h,d),f(v,y,d),f(u,y,d),shade,
    [atlas(x0,y0),atlas(x1,y0),atlas(x1,y1),atlas(x0,y1)])
}
const post=[25,731,207,1026]
function elevation(b,west) {
  const f=(u,h,d=0)=>east(u,h,west?back(u)-d:d)
  const base=west?[320,369,454,663]:[241,13,320,315]
  const plate=west?[575,719,723,973]:[413,719,561,973]
  const low=79.498,high=81.823
  const paint=(l,h,r,t,d=0,s=1)=>rectangle(b,f,l,h,r,t,d,base,s)
  const streak=(u,y,a,c,d,shade=1)=>{
    paint(u,y,a,c,d,shade)
    const xy=[[u,y],[a,y],[a,c],[u,c]]
    for(let i=0;i<4;i++){
      const p=xy[i],q=xy[(i+1)%4]
      b.face('paint',f(...p,d),f(...q,d),f(...q,-.09),f(...p,-.09),shade)
    }
  }
  const l=west?-.27:-.16,r=12.21
  paint(l,arch,r,low)
  paint(l,high,r,82.701,0,.89)
  // The wall on each face has its own four bays. A window hidden by
  // the end buttress takes the sash profile from the adjoining opening.
  let start=l
  for(let i=0;i<4;i++){
    const u=west?1.84+i*2.99:.5555+i*2.9785
    const x=u-.677,a=u+.677
    paint(start,low,x,high)
    start=a
    rectangle(b,f,x,low,a,high,-.093,plate,.90)
    const band=(l,y,r,t,d,shade=1)=>b.face('sash',f(l,y,d),f(r,y,d),f(r,t,d),f(l,t,d),shade)
    for(const v of [x,a]){
      b.face('paint',f(v,low,-.104),f(v,high,-.104),f(v,high,.043),f(v,low,.043),.69)
      band(v-.035,low,v+.035,high,.043)
    }
    for(const h of [low,high]){
      b.face('paint',f(x,h,-.104),f(a,h,-.104),f(a,h,.04),f(x,h,.04),h===low?1:.73)
      band(x-.04,h-.03,a+.04,h+.03,.04)
    }
    band(u-.031,low,u+.031,high,-.058)
    for(const t of [.219,.414,.605,.68,.864]){
      const h=mix(low,high,t)
      band(x,h-.023,a,h+.024,-.061)
    }
    streak(x-.074,low-.074,a+.074,low-.014,.083,.94)
    streak(x-.073,high+.031,a+.073,high+.066,.055,.81)
  }
  paint(start,low,r,high)
  streak(l,belt-.023,r,belt+.059,.054,1.13)
  streak(l,82.463,r,82.594,.087,.71)
  streak(l,82.594,r,82.686,.137,1.05)
  // Flat planes between apertures. The underside of each archivolt is
  // generated separately over the entire depth below.
  paint(l,foot,openings[0][0],arch)
  paint(openings[1][1],foot,r,arch)
  paint(left,spring,right,arch)
  rectangle(b,f,left,foot,right,spring,0,post,.96)
  for(const [a,c] of openings) {
    const half=(c-a)/2,mid=(a+c)/2
    const val=t=>Math.sin(Math.PI*t)
    b.grid('passage',36,1,(t,v)=>{
      const u=mid-half*Math.cos(Math.PI*t),lo=mix(spring,arch,val(t))
      return f(u,mix(lo,arch,v))
    },(t,v)=>atlas(mix(base[0],base[2],t),mix(base[3],base[1],v)))
  }
  b.line('iron',f(l,82.568,.149),f(r,82.568,.149),.063,10,.85)
  if(!west){
    const point=f((left+right)/2,78.014,.045)
    b.line('paint',point,f((left+right)/2,78.014,.117),.103,10)
    b.line('iron',f((left+right)/2,78.014,.123),f((left+right)/2,78.014,.139),.066,9)
  }
}

function vaults(b) {
  for(const [a,c] of openings){
    const half=(c-a)/2,mid=(a+c)/2
    b.grid('passage',36,5,(t,v)=>{
      const u=mid-half*Math.cos(Math.PI*t),y=mix(spring,arch,Math.sin(Math.PI*t))
      return east(u,y,v*back(u))
    },(t,v)=>atlas(251+t*121,723+310*v),(u,v)=>.53+.24*Math.cos(Math.PI*v*2)**2)
    for(const u of [a,c]){
      b.grid('passage',4,1,(s,v)=>east(u,mix(foot,spring,v),s*back(u)),
        (s,v)=>atlas(29+172*s,1011-278*v),(s,v)=>.59+.28*Math.cos(Math.PI*s)**2)
    }
    for(const side of [0,1]){
      const edge=(u,h,d=0)=>east(u,h,side?back(u)-d:d)
      const curve=Array.from({length:37},(_,i)=>{
        const t=Math.PI*i/36
        return edge(mid-half*Math.cos(t),mix(spring,arch,Math.sin(t)),.011)
      })
      b.rail('paint',curve,.028,6,side?.94:1.02)
    }
  }
  // Stepped stone footing and impost at the centre of the span.
  for(const [lo,hi,over,shade]of [[71.95,72.453,.071,.81],[72.453,72.512,.048,1.08],
    [73.676,73.752,.029,1.11],[75.73,75.771,.035,.84],
    [75.771,75.823,.068,.74],[75.823,75.883,.089,.62]]){
    b.prism('stone',east,left-over,right+over,lo,hi,back(6.18)-over,over,shade)
  }
}

function roof(b) {
  const a=-.23,c=12.342
  // Preserve the surveyed 84.46–84.49 m ridge, and the eave stations
  // from both rectified sides. Four sections give the C0 tile spacing.
  const r=(u,v,j)=>east(u,mix(84.478-.016*u/12,82.669,v),mix(-2.156,j?back(u)-.185:.185,v))
  for(const j of [0,1])for(let i=0;i<2;i++){
    b.grid('passage',9,6,(u,v)=>r(mix(a,c,(i+u)/2),v,j),
      (u,v)=>atlas(10+u*760,1069+v*137),j?.92:1)
  }
  b.line('clay',r(a,0,0),r(c,0,0),.091,10)
  for(const u of [a,c]){
    b.face('paint',r(u,1,0),r(u,1,1),r(u,0,0),null,.77)
  }
}
// West head of the northern passage. The masonry alternates broad ashlar
// courses with narrower returns at the lower plinth. The adjacent flying
// buttress above head height remains part of the existing cathedral.
function northButtress(b) {
  const profile=[[9.66,-8.58],[9.57,-7.75],[9.324,-6.94],[9.326,-5.81],[9.674,-4.266],[12.19,-4.229]]
  for(let i=1;i<profile.length;i++){
    const [x,d]=profile[i-1],[a,t]=profile[i]
    const f=frame(east.plan(x,d),east.plan(a,t))
    const h=i===5?75.863:80.59
    b.grid('buttressStone',1,1,(u,v)=>f(u*f.w,mix(71.99,h,v)),
      (u,v)=>[u*f.w/3.11,(h-71.99)*(1-v)/5.57],.92)
    for(const [lo,hi,off,s]of [[71.988,73.061,.104,.78],[73.061,73.167,.127,.94],
      [73.167,73.235,.121,.76],[73.235,73.329,.068,1]]){
      b.prism('base',f,-.017,f.w+.017,lo,hi,-.12,off,s)
    }
  }
}

function coveredPaving(b,walk) {
  // The survey's overhead view shows the tiles of the roof, including
  // a red strip stamped on the ground. Replace that strip on the actual
  // ground surface, keeping the original slope through both entrances.
  b.grid('passageStone',65,48,(s,v)=>{
    const u=mix(-.21,11.623,s),d=mix(-7.72,1.19,v)
    const [x,z]=east.plan(u,d)
    return [x,walk(x,z)+.012,z]
  },(s,v)=>[3.375*s,2.98*v],(u,v,p)=>{
    const d=mix(-7.72,1.19,v)
    return .65-.37*Math.max(0,Math.min(1,(d+5.04)*.65,(.472-d)*.911))
  })
}

export function passage(parent,maps,make,meshes,query){
  for(const map of [maps.buttressStone,maps.passageStone])map.wrapS=map.wrapT=MirroredRepeatWrapping
  const group=new Group()
  group.name='Praha · Spojovací chodba · 70918'
  const b=masonry(group,{
    eastChoir:make('EastChoir',maps.eastChoir,0xffffff,true),
    castleSets:make('CastleSets',maps.castleSets,0xffffff,true),
    buttressStone:make('NorthBlock',maps.buttressStone,0xffffff,true),
    passageStone:make('CoveredFloor',maps.passageStone,0xffffff,true),
    base:make('NorthPlinth',null,0x5d5853,true),
    passage:make('Passage',maps.passage,0xffffff,true),
    iron:make('Gutter',null,0x564638,true),
    sash:make('PaintedSash',null,0xd3c7b4,true),
    clay:make('Ridge',null,0x854e3d,true),
    paint:make('Plaster',null,0x948678,true),
    stone:make('Impost',null,0x7d7066,true),
  })
  easternChoir(b,meshes.terrain,maps)
  elevation(b,false)
  elevation(b,true)
  vaults(b)
  roof(b)
  northButtress(b)
  coveredPaving(b,query.walk)
  b.finish()
  for(const mesh of group.children){
    mesh.castShadow=mesh.receiveShadow=true
    mesh.userData.municipalId='70918'
  }
  const paving=group.getObjectByName('Vitus · castleSets')
  paving.castShadow=false
  paving.material.polygonOffset=true
  paving.material.polygonOffsetFactor=-.815
  paving.material.polygonOffsetUnits=-1
  restoredEdges(group,parent,meshes)
  parent.add(group)
  return group
}
