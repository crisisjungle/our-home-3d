// Mostecká 46/18, IPR 77503. Dimensions in the roof frames are horizontal
// metres parallel to the ridge and horizontal metres down the slope.
// Preserve all 17 pieces of the original envelope, including the narrow
// triangular change of pitch above the offset courtyard gutter.
import {cross,frame,lerp,mix,unit} from '../vitus/mesh.js'

export const tileWidth=.1775*30, tileHeight=.3055*8
export const shade=hex=>{
  const linear=c=>c<11?c/3294.6:((c/255+.055)/1.055)**2.4
  return [linear(hex>>16),linear(hex>>8&255),linear(hex&255)]
}
const a=[-406.45,-111.95],b=[-403.35,-144.65],c=[-393.95,-110.15],d=[-391.65,-142.85]

function patch(from,to,pitch){
  const f=frame(from,to),s=Math.hypot(1,pitch),facets=[]
  function local([x,,z]){
    return [(x-from[0])*f.dx+(z-from[1])*f.dz,(z-from[1])*f.dx-(x-from[0])*f.dz]
  }
  function record(points){
    const [[x,y],[u,v],[r,t]]=points.map(local)
    const k=(u-x)*(t-y)-(r-x)*(v-y)
    const [h,i,j]=points.map(p=>p[1])
    facets.push((l,m)=>{
      const p=((l-x)*(t-y)-(m-y)*(r-x))/k
      const q=((m-y)*(u-x)-(l-x)*(v-y))/k
      return [Math.min(1-p-q,p,q),h+(i-h)*p+(j-h)*q]
    })
  }
  function surface(u,v){
    let h,score=-Infinity
    for(const at of facets){
      const [s,y]=at(u,v)
      if(s>score){h=y;score=s}
      if(s>=-1e-6)break
    }
    return h
  }
  function uv(p){
    const [u,v]=local(p)
    return [u/tileWidth,v*s/tileHeight]
  }
  const pos=(u,v,bias=0)=>f(u,surface(u,v)+bias,v)
  return {f,local,record,uv,pos,surface}
}
function mask(mesh,owner,condition,retire=false){
  if(!mesh)return 0
  let n=0
  for(let i=0;i<mesh.owners.length;i++){
    if(mesh.owners[i]!==owner||!condition(i))continue
    mesh.superseded??=new Uint8Array(mesh.owners.length)
    mesh.superseded[i]=1
    if(retire){
      mesh.retired??=new Uint8Array(mesh.owners.length)
      mesh.retired[i]=1
    }
    n++
  }
  return n
}

export function roofPlanes(meshes,owner,B){
  const east=patch(a,b,.811),street=patch(a,c,.748),back=patch(c,a,.729),north=patch(b,d,.862)
  const {indices,position:p}=meshes.roofs
  const count=mask(meshes.roofs,owner,i=>{
    const pts=[0,1,2].map(k=>{
      const n=indices[i*3+k]*3
      return [p[n],p[n+1],p[n+2]]
    })
    if(pts.some(point=>point[1]<24.5))return false
    const ab=pts[1].map((q,j)=>q-pts[0][j]),ac=pts[2].map((q,j)=>q-pts[0][j])
    const normal=unit(cross(ab,ac))
    if(normal[1]<0)pts.reverse()
    const nx=normal[0]*Math.sign(normal[1]),nz=normal[2]*Math.sign(normal[1])
    const panel=nx>.155?east:nz<0?back:pts[0][2]<-129?north:street
    panel.record(pts)
    B.face('clay',...pts,null,panel===east?.89:panel===north?1.14:1,pts.map(panel.uv))
    return true
  })
  if(count!==17)throw Error('Unexpected Mostecká 46/18 envelope '+count)
  // These 16 coarsely sampled forms include a solid slab in place of the
  // thin snow guard. Retire only the attachment, never the city envelope.
  const old=mask(meshes.surveyRelief,owner,()=>true,true)
  if(meshes.surveyRelief&&old!==196)throw Error('Check 77503 roof relief '+old)
  const joints=mask(meshes.clayRidge,owner,()=>true)
  return {east,street,back,north,count,old,joints}
}

// One narrow IPR connector runs diagonally between two east slopes.
// It spans 35 cm at the eave but reaches all the way up to the ridge.
// Keep its original vertices. The tile courses run continuously across
// this strip, so interpolate the adjacent slopes' lighting normals.
export function joinClay(mesh){
  const {normal,position}=mesh.geometry.attributes
  const left=[.622292,.781620,.042706],right=[.638,.769,.048]
  let found=0
  for(let i=0;i<17*3;i++){
    if(Math.abs(normal.getX(i)-.166401)>.00015||Math.abs(normal.getZ(i)-.388268)>.00015)continue
    const k=position.getY(i)>28?.5:position.getX(i)>-397.53?1:0
    normal.setXYZ(i,...unit(lerp(left,right,k)))
    found++
  }
  if(found!==3)throw Error('Recheck the east hip connector '+found)
}

function edging(B,points){
  const wire=shade(0x423938),metal=shade(0x635f58)
  B.rail('trim',points,.075,7,wire)
  B.rail('trim',points.map(([x,y,z])=>[x,y+.063,z]),.027,5,metal)
}
export function seams(B,{east,street,back,north}){
  const zinc=shade(0x645d54),dark=shade(0x504340),terra=shade(0x9e5137)
  // Three gutters and the stepped inside corner. Exact IPR eave vertices.
  edging(B,[[-398.4,24.60,-118.9],[-398,24.60,-122.85],[-397.65,24.60,-127.95],
    [-397.3,24.60,-128.1],[-396.6,24.60,-137.4]])
  edging(B,[[-396.6,24.76,-137.4],[-392.2,24.76,-136.6]])
  edging(B,[[-407.45,24.59,-104.4],[-395.35,24.59,-101]])
  edging(B,[[-398.4,24.69,-118.9],[-393.55,24.69,-118.5]])
  const cap=(r,p,color)=>B.rail('trim',p,r,7,color)
  cap(.095,[[-406.45,30.586,-111.95],[-404.7,30.516,-134.5],[-404.3,30.496,-138.85],
    [-403.35,30.436,-144.65],[-401.95,30.436,-144.4],[-391.65,30.436,-142.85]],zinc)
  for(const [u,v] of [[[-406.45,30.57,-111.95],[-398.4,24.69,-118.9]],
      [[-403.35,30.42,-144.65],[-396.6,24.76,-137.4]]]){
    const p=[u,v].map(([x,y,z])=>[x,y+.032,z])
    cap(.115,p,dark)
  }
  // The half-round diagonal stops short of the ridge in both tower views.
  const seam=Array.from({length:15},(_,i)=>east.pos(mix(16.91,22.36,i/14),mix(7.32,1.39,i/14),.044))
  cap(.116,seam,dark)
  cap(.089,seam.map(([x,y,z])=>[x,y+.075,z+.045]),terra)
  for(let i=0;i<25;i++){
    const t=i*14/25,p=lerp(seam[Math.floor(t)],seam[Math.ceil(t)],t%1)
    const h=[p[0],p[1]+.083,p[2]+.045]
    B.line('trim',h,[h[0]-.022,h[1]+.019,h[2]-.026],.099,7,shade(0x7e3c2b))
  }
  cap(.125,[[-406.45,30.585,-111.95],[-393.95,30.625,-110.15]],terra)
  // Raised metal end flashings. The historic party walls themselves
  // remain visible, retaining the municipal wall below each gable.
  const run=(panel,u,v,U,V)=>{
    const p=Array.from({length:10},(_,i)=>panel.pos(mix(u,U,i/9),mix(v,V,i/9),.042))
    cap(.06,p,dark)
  }
  run(north,11.835,.01,12.23,6.24)
  run(back,0,0,.79,8.32)
  run(street,12.63,0,12.54,9.25)
  run(street,0,0,.08,7.58)
}

