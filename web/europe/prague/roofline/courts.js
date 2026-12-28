// Neighbouring Mostecká courts in the two free flight views. The overhead
// image is local to each cadastral owner. No red material from 46/18 is
// painted over the metal, glazed or shadowed inclines next door.
import {masonry,frame,mix,lerp,cross} from '../vitus/mesh.js'
import {shade} from './slopes.js'
import {single,courtyardFaces} from './faces.js'
import layout from './courts.json'

const lead=shade(0x585556),flash=shade(0x746657),window=shade(0x373c3d)
const wall=shade(0xd6cfc6),soot=shade(0x403d3a),rim=shade(0x868077)
const grey=shade(0x9e9b94)
const nudge=(p,h)=>[p[0],p[1]+h,p[2]]

function retire(mesh,i,all=false){
  mesh.superseded??=new Uint8Array(mesh.owners.length)
  mesh.superseded[i]=1
  if(all){
    mesh.retired??=new Uint8Array(mesh.owners.length)
    mesh.retired[i]=1
  }
}
function points(mesh,i){
  return [0,1,2].map(j=>{
    const n=3*mesh.indices[3*i+j]
    return [mesh.position[n],mesh.position[n+1],mesh.position[n+2]]
  })
}
function lift(p){
  // 2023 median ridge 29.354 m, 2009 envelope 28.75–28.76 m.
  // Keep the margins against the original eaves and close the end wall.
  const [x,,z]=p
  if(Math.abs(x+457.65)<.01&&Math.abs(z+69.7)<.01)return .594
  if(Math.abs(x+457.2)<.01&&Math.abs(z+72.25)<.01)return .634
  if(Math.abs(x+447.35)<.01&&Math.abs(z+68.05)<.01)return .596
  if(Math.abs(x+447.35)<.01&&Math.abs(z+71.2)<.01)return .354
  return 0
}
function mapper([x,z,X,Z,px,pz,rot]){
  const w=Math.round((X-x)/.043),h=Math.round((Z-z)/.043)
  return ([a,,b])=>{
    const u=(a-x)/(X-x)*w,v=(b-z)/(Z-z)*h
    if(u<0||u>w||v<0||v>h)throw Error('Courtyard projection outside IPR sheet '+[a,b])
    return [(px+(rot?v:u))/2048,(pz+(rot?u:v))/2048]
  }
}
function cameraSurface(B,url,pts,shade=1){
  B.face('photo',pts[0],pts[1],pts[2],pts[3]||null,shade,pts.map(url))
}

function planeSet(B,roofs,id,owner,uv){
  let count=0
  const edges=new Map()
  const edge=(a,b)=>{
    const key=[a.join(','),b.join(',')].sort().join('|')
    if(edges.has(key))edges.delete(key)
    else edges.set(key,[a.slice(),b.slice()])
  }
  for(let i=0;i<roofs.owners.length;i++){
    if(roofs.owners[i]!==owner)continue
    const t=points(roofs,i)
    const ys=t.map(p=>p[1])
    if(Math.min(...ys)<=16||Math.max(...ys)-Math.min(...ys)<=.18)continue
    if(id==='78103'&&t.some(p=>p[2]<=-73))continue
    if(id==='77974'&&t.some(p=>p[2]>=-60))continue
    const a=t[1].map((q,k)=>q-t[0][k]),b=t[2].map((q,k)=>q-t[0][k])
    const ny=cross(a,b)[1]
    if(Math.abs(ny)<=.06)continue
    if(ny<0)t.reverse()
    retire(roofs,i)
    if(id==='77974'){
      for(let j=0;j<3;j++)edge(t[j],t[(j+1)%3])
      for(const p of t)p[1]+=lift(p)
    }
    cameraSurface(B,uv,t)
    count++
  }
  for(const [a,b] of edges.values()){
    const l=lift(a),r=lift(b)
    if(l&&r)B.face('trim',a,b,nudge(b,r),nudge(a,l),flash)
    else if(l||r)B.face('trim',a,b,l?nudge(a,l):nudge(b,r),null,flash)
  }
  if(count!==layout[id][7])throw Error('Unexpected IPR roof '+id+' · '+count)
  return count
}

// Nine shallow four-sided metal hoods. Their footprints are the flat
// IPR faces at 23.99 and 24.08 m. Scan sections resolve the shallow pitch
// and the central raised joints that were lost in the municipal envelope.
function hoods(B,uv){
  function row(n,base,peak,a,b,c,d){
    const pt=(u,v)=>{
      const [x,z]=lerp(lerp(a,b,u),lerp(d,c,u),v)
      return [x,base,z]
    }
    for(let j=0;j<n;j++){
      const l=(j+.021)/n,r=(j+.979)/n
      const p=[pt(l,.01),pt(r,.01),pt(r,.99),pt(l,.99)]
      const top=nudge(pt((l+r)/2,.49),peak-base)
      for(let k=0;k<4;k++){
        const a=p[k],b=p[(k+1)%4]
        cameraSurface(B,uv,[a,b,top])
        B.line('trim',a,b,.024,5,lead)
        B.line('trim',a,top,.014,4,lead)
        B.face('trim',a,b,nudge(b,-.065),nudge(a,-.065),lead)
      }
      B.lathe('trim',top[0],peak-.007,top[2],[[0,.105],[.035,.11],[.058,.02]],7,grey)
    }
  }
  row(3,24.089,24.37,[-482.85,-70.35],[-474.35,-69.6],[-474.65,-66.45],[-483.1,-67.5])
  row(1,24.089,24.31,[-493.05,-60.35],[-490.35,-60],[-490.75,-57.4],[-493.35,-57.8])
  row(1,24.089,24.33,[-489.05,-59.85],[-486.35,-59.55],[-486.75,-56.85],[-489.35,-57.25])
  row(1,24.003,24.28,[-469.2,-61.15],[-466.9,-60.95],[-467.15,-58.4],[-469.45,-58.6])
  row(3,24.003,24.355,[-475.75,-44.7],[-474.5,-54.45],[-471.95,-54.25],[-473.3,-44.65])
}
const transverse=frame([-457.65,-69.7],[-447.35,-68.05])
// Upper and lower roof runs differ in number and pitch. The last north
// opening has a gable in the scan. Only its front span is symmetric.
function rooflights(B,uv){
  let cell=0
  function casing(u,w,d,rise,front,top,peak=0){
    const s=Math.sign(d),l=u-w/2,r=u+w/2,back=s*rise
    const rb=29.352-.594*rise,foot=29.354-.601*Math.abs(d)-.441
    const pt=(x,y,z)=>transverse(x,y,z)
    const a=pt(l,front,d),b=pt(r,front,d),c=pt(r,top,back),e=pt(l,top,back)
    B.face('trim',a,e,pt(l,rb-.138,back),pt(l,foot,d),flash)
    B.face('trim',b,c,pt(r,rb-.138,back),pt(r,foot,d),flash)
    B.face('trim',a,b,pt(r,foot,d),pt(l,foot,d),window)
    for(const x of [l+.027,r-.027]){
      B.line('trim',pt(x,foot,d),pt(x,front,d),.04,6,lead)
    }
    single(B,cell++,(x,h,e)=>pt(x,h,d+s*e),l,r,foot+.201,front-.018,0)
    B.line('trim',a,b,.061,6,lead)
    B.line('trim',e,c,.029,5,flash)
    if(peak){
      const f=pt(u,front+peak,d),g=pt(u,top+peak,back)
      cameraSurface(B,uv,[a,f,g,e])
      cameraSurface(B,uv,[f,b,c,g])
      B.face('trim',a,b,f,null,flash)
      B.line('trim',f,g,.052,6,flash)
    }else{
      cameraSurface(B,uv,[a,b,c,e])
    }
    B.line('trim',a,e,.037,5,flash)
    B.line('trim',b,c,.037,5,flash)
  }
  casing(1.79,1.54,-5.649,1.39,27.55,28.573)
  casing(3.827,1.54,-5.623,1.40,27.56,28.573)
  casing(5.912,1.616,-5.626,1.40,27.53,28.573)
  casing(8.706,1.466,-5.398,1.98,27.64,27.806,.573)
  casing(2.087,1.518,5.393,1.069,27.532,28.691)
  casing(4.156,1.524,5.341,1.02,27.522,28.72)
  casing(6.209,1.55,5.197,1.012,27.53,28.728)
  casing(8.281,1.553,5.128,1.037,27.55,28.713)
  const f=transverse
  B.line('trim',f(0,29.354,.02),f(f.w,29.346,.02),.083,7,flash)
}
function stack(B,u,d,w,l,b,h,n,rotate=false){
  const at=(x,y,z)=>transverse(u+x,y,d+z)
  B.prism('trim',at,-w/2,w/2,b,h-.07,-l/2,l/2,wall)
  B.prism('trim',at,-w/2-.051,w/2+.051,h-.08,h,-l/2-.051,l/2+.051,grey)
  for(let i=0;i<n;i++){
    const k=(i+.5)/n-.5
    const [x,,z]=at(rotate?0:k*w,h,rotate?k*l:0)
    B.lathe('trim',x,h,z,[[0,.129],[.051,.123],[.051,.092]],8,rim)
    B.lathe('trim',x,h,z,[[.051,.092],[.006,.088],[.004,.004]],8,soot)
  }
}
function replaceBoxes(meshes,owner,ridge=false){
  let old=0
  for(const mesh of [meshes.surveyRelief,ridge&&meshes.clayRidge]){
    if(!mesh)continue
    for(let i=0;i<mesh.owners.length;i++){
      if(mesh.owners[i]!==owner)continue
      const t=points(mesh,i)
      if(t.every(p=>p[2]<-65&&p[2]>-76.5)){
        retire(mesh,i,true)
        old++
      }
    }
  }
  return old
}
export function courts(group,meshes,header,materials){
  const counts={}
  for(const [id,map] of Object.entries(layout)){
    const owner=header.features.findIndex(f=>f[0]===id)
    if(owner<0)throw Error('Missing Mostecká roof '+id)
    const uv=mapper(map),B=masonry(group,materials)
    const start=group.children.length
    counts[id]=planeSet(B,meshes.roofs,id,owner,uv)
    if(id==='78103')hoods(B,uv)
    if(id==='77974'){
      replaceBoxes(meshes,owner,true)
      rooflights(B,uv)
      stack(B,5.611,-.535,1.681,.839,28.596,30.102,3)
      stack(B,9.774,-.34,.889,.796,28.64,31.32,1)
    }
    if(id==='78053'){
      replaceBoxes(meshes,owner)
      stack(B,10.587,-2.73,.997,2.073,26.47,27.592,2,true)
    }
    courtyardFaces(B,id,meshes,owner)
    B.finish()
    for(const m of group.children.slice(start)){
      m.userData.municipalId=id
      m.name=m.name.replace('Vitus · ','Mostecká '+id+' · ')
      m.castShadow=m.receiveShadow=true
    }
  }
  return counts
}
