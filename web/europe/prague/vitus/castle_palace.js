// Cross-wing and courtyard of 70087. C0 and C13 see opposite sides of
// the same parcel. Replace only the visible elevations, never its id.
import {royalCourt,royalWalls,blockedBench} from './royal_court.js'
import {royalPlates} from './royal/index.js'
import {royalRoof,maskRoyalRoof} from './royal_roof.js'
import {Group} from 'three'
import {frame,masonry,mix} from './mesh.js'
import {c0Pixel} from './castle_choir.js'
const corner=frame([-708.65,-488.45],[-714.85,-486.35])
const street=frame([-691.7,-495.90],[-708.85,-489.05])
const streetJoint=frame(street.b,[-707.30,-485.15])
const westHouse=frame([-698.95,-464.45],[-705.95,-481.80])
const cap=frame([-736.60,-468.80],[-728.35,-453.70])
const longCap=frame([-750.15,-461.8],cap.a)
const end=frame(corner.b,[-712.15,-479.55])
const front=frame([-750.15,-461.80],[-737.95,-438.80])
const side=frame(front.b,[-744.4,-433.3])
const turn=frame(side.b,[-740.45,-428.7])
const wing=frame(turn.b,[-773.05,-391.95])
const tail=frame(wing.b,[-790.05,-376.95])
export const palaceOwner=header=>header.features.findIndex(f=>f[0]==='70087')
function relative(f,x,z) {
  const a=x-f.a[0],b=z-f.a[1]
  return [f.dx*a+f.dz*b,f.dx*b-f.dz*a]
}
export function maskRoyal(meshes,header) {
  const owner=palaceOwner(header)
  if(owner<0)return
  maskRoyalRoof(meshes,owner)
  for(const key of ['wall0','wall2','wall3','wall4','wall6','roofs']){
    const mesh=meshes[key]
    if(!mesh?.owners?.includes(owner))continue
    const {indices,position,owners}=mesh
    const mask=mesh.superseded??=new Uint8Array(owners.length)
    const faces=key==='wall0'?[front,side,turn,wing,street,cap,westHouse,longCap]:key==='wall2'?[end]:key==='wall3'?[corner,tail]:key==='wall4'?[streetJoint]:[]
    faces.push(...royalWalls(key))
    for(let i=0;i<owners.length;i++){
      if(owners[i]!==owner)continue
      const tri=[0,1,2].map(j=>{
        const k=3*indices[3*i+j]
        return [position[k],position[k+1],position[k+2]]
      })
      if(faces.some(f=>tri.every(([x,y,z])=>{
        const [u,d]=relative(f,x,z)
        return (f!==longCap||y<=90.09)&&Math.abs(d)<.08&&u>-.08&&u<f.w+.08
      })))mask[i]=1
      // The older model contains two projecting rooms beneath the same
      // balcony. Match their notched outline and cap in crossWing().
      if((key==='wall6'||key==='roofs')&&tri.every(([x,y,z])=>x>=-749.8&&x< -737.91&&
        z>=-452.3&&z< -436.64&&(Math.abs(y-71.98)<.015||Math.abs(y-76.59)<.015)))mask[i]=1
    }
  }
}

const gate=(u,h,d=0)=>corner(u,h,.042-.086*u+d)
const cut=6.374
function gateway(b){
  const base=71.91,top=79.115
  const uv=(x,y)=>[x/cut,(top-y)/(top-base)]
  const tex=(a,c,y,h,d=0,tone=1.14)=>{
    b.grid('eastGate',1,1,(u,v)=>gate(mix(a,c,u),mix(y,h,v),d),
      (u,v)=>uv(mix(a,c,u),mix(y,h,v)),tone)
  }
  function opening(a,c,y,h,n,rows){
    const jamb=n===0?.139:.163
    const l=a+jamb,r=c-jamb,lo=y+jamb,hi=h-jamb
    // Project each reveal into the measured opening. Photographed bars
    // are retained on the glazing behind the physical ironwork.
    tex(a,l,y,h,.032)
    tex(r,c,y,h,.032)
    tex(l,r,y,lo,.032)
    tex(l,r,hi,h,.032)
    const depth=-.089
    tex(l,r,lo,hi,depth,.84)
    for(const [x,z]of [[l,r],[r,l]]){
      b.face('stoneTrim',gate(x,lo,.032),gate(x,hi,.032),gate(x,hi,depth),gate(x,lo,depth),x===l?.39:.42)
      const k=x===l?lo:hi
      b.face('stoneTrim',gate(x,k,.032),gate(z,k,.032),gate(z,k,depth),gate(x,k,depth),x===l?.91:.41)
    }
    for(const x of [a,c])b.face('stoneTrim',gate(x,y),gate(x,h),gate(x,h,.032),gate(x,y,.032),.68)
    for(const k of [y,h])b.face('stoneTrim',gate(a,k),gate(c,k),gate(c,k,.032),gate(a,k,.032),.77)
    for(let j=1;j<=n;j++){
      const x=mix(l,r,j/(n+1))
      b.line('iron',gate(x,lo,-.021),gate(x,hi,-.021),.016,7)
    }
    for(let i=1;i<=rows;i++){
      const k=mix(lo,hi,i/(rows+1))
      b.line('iron',gate(l,k,-.004),gate(r,k,-.004),.014,6)
    }
  }
  // Window bounds are read on the rectified image, including the stone rim.
  const windows=[
    [.34,1.699,72.155,72.982,4,1],[3.76,5.027,72.148,72.964,4,1],
    [.296,1.767,73.545,75.264,5,5],[3.741,5.112,73.546,75.296,5,5],
    [3.897,4.993,75.835,77.111,0,0],
  ]
  const cuts=[base,...windows.flatMap(w=>w.slice(2,4)),top].sort((a,b)=>a-b)
  for(let j=1;j<cuts.length;j++){
    const y=cuts[j-1],h=cuts[j]
    if(h-y<.0001)continue
    let x=0
    for(const [a,c,l,r]of windows)if(y>=l&&h<=r){
      if(x<a)tex(x,a,y,h)
      x=c
    }
    if(x<cut)tex(x,cut,y,h)
  }
  for(const w of windows)opening(...w)
  tex(5.375,6.233,75.113,75.538,.038)
  // 2023 elevation, above C0's upper crop. The same wall has a single
  // upper slit, offset towards its western return.
  const f=frame(corner.plan(0,.042),corner.plan(cut,.042-.086*cut))
  b.prism('coolPlaster',f,0,f.w,69.69,base,-.18,0)
  b.prism('coolPlaster',f,0,f.w,top,82.49,-.1,0)
  b.prism('coolPlaster',f,-.06,f.w+.02,78.787,78.866,-.05,.061,1.16)
  b.prism('stoneTrim',f,3.948,4.945,79.289,81.583,-.01,.022,.79)
  b.prism('iron',f,4.041,4.868,79.407,81.459,.02,.031,.67)
  b.prism('coolPlaster',f,-.024,f.w+.052,82.243,82.488,-.155,.65,.9)
  const next=frame(f.b,end.b)
  b.grid('squareWall',1,1,(u,v)=>next(u*next.w,mix(82.49,71.387,v)),
    (u,v)=>[mix(684,1028,u)/1052,mix(4,506,v)/556],1.03)
  b.panel('coolPlaster',next,0,next.w,69.69,71.387)
  b.face('coolPlaster',next(0,82.49),[-713.5,85.7,-483.],next(next.w,82.49),null)
  b.face('coolPlaster',next(0,82.49),corner(corner.w,82.49),[-713.5,85.7,-483.],null,.72)
  b.prism('coolPlaster',next,0,next.w,78.793,78.874,0,.055,1.13)
}

const westAxis=[3.534,8.777,12.67,17.012,21.247,24.96]
const longAxis=[1.27,4.56,7.86,11.15,14.48,17.8,21.11,24.44,27.57,30.88,34.24,37.63,41.034,44.44,47.73]
function elevation(b,key,f,start,stop,offset,tilt,left,right,axes,gain=1.) {
  const low=72.17,high=89.96
  const facade=(u,y,d=0)=>f(u,y,offset+tilt*u+d)
  const uv=(x,y)=>[mix(left,right,(x-start)/(stop-start)),(high-y)/(high-low)]
  const panel=(a,c,y,h,d=0,shade=gain)=>{
    b.grid(key,1,1,(u,v)=>facade(mix(a,c,u),mix(y,h,v),d),
      (u,v)=>uv(mix(a,c,u),mix(y,h,v)),shade)
  }
  function raised(a,c,y,h,d,shade=gain){
    panel(a,c,y,h,d,shade)
    for(const x of [a,c])b.face('plaster',facade(x,y),facade(x,h),facade(x,h,d),facade(x,y,d),.78)
    for(const k of [y,h])b.face('plaster',facade(a,k),facade(c,k),facade(c,k,d),facade(a,k,d),k===y?.57:1.05)
  }
  if(f===wing){
    // The recessed door is shaded by a real projecting balcony. Keep
    // the local contrast when the sun leaves it and large city shadows
    // are culled. The openings in the upper wall remain fully exposed.
    b.grid(key,62,29,(u,v)=>facade(mix(start,stop,u),mix(low,high,v)),
      (u,v)=>uv(mix(start,stop,u),mix(low,high,v)),(u,v)=>{
        const x=mix(start,stop,u),h=mix(low,high,v)
        const side=Math.min(1,Math.max(0,(10.5-Math.abs(x-39.12))*.592))
        const lowWall=Math.min(1,Math.max(0,(77.368-h)*1.68))
        const centre=Math.min(1,Math.max(0,(8.3-Math.abs(x-39.12))*.202))
        return gain*(1-side*lowWall*(.498+.297*centre))
      })
  }else panel(start,stop,low,high)
  const flat=frame(f.plan(start,offset+tilt*start),f.plan(stop,offset+tilt*stop))
  b.prism('plaster',flat,0,flat.w,70.55,low,-.076,0,.67)
  for(const [lo,h,d]of [[89.139,89.462,.154],[89.462,89.613,.209],[89.613,89.844,.341],
      [89.844,89.96,.473],[86.37,86.63,.139],[86.63,86.84,.203]])raised(start,stop,lo,h,d)
  // The dark return visible behind the angle on Q114 ends where
  // the pitched surface reaches the mitre. Keep the zinc apron above
  // the cornice, running along each independent eave in Y19.
  const tip=key==='courtLights'?.571:.86
  b.prism('plaster',flat,-.034,flat.w+.043,89.96,90.092,-.115,tip,.45)
  b.line('gutter',flat(0,90.082,tip),flat(flat.w,90.082,tip),.08,8,.637)
  if(key!=='oldCourt'&&key!=='turnCourt'){
    const p=(u,d,h)=>f(u,h,d)
    b.face('roofLead',p(start,.008,90.113),p(stop,.008,90.113),
      p(stop,-.376,90.424),p(start,-.376,90.424),[.72,1.14,1.17])
    b.line('iron',p(start,-.375,90.428),p(stop,-.375,90.428),.042,6,.682)
  }
  for(const u of axes){
    for(const [d,y,h,w]of [[.052,82.393,85.111,.758],[.063,77.458,80.69,.86],[.042,86.892,88.95,.732]]){
      const l=u-w,r=u+w
      raised(l,r,y,y+.098,d*2.12)
      for(const edge of [l,r-.076])raised(edge,edge+.076,y+.098,h,d)
      raised(l,r,h-.088,h,d)
    }
    // Shallow segmental window pediments, sampled in the same plate as
    // the lintels. Width varies notably between the longitudinal wings.
    const w=Math.min(key==='oldCourt'?1.224:1.313,u-start,stop-u)
    const pt=(i,j)=>[u+(i*2-1)*w,81.357+.224*Math.sin(i*Math.PI)+j*.173]
    b.grid(key,12,1,(i,j)=>facade(...pt(i,j),.209),(i,j)=>uv(...pt(i,j)),gain)
    for(const j of [0,1])b.grid('plaster',12,1,(i,k)=>facade(...pt(i,j),.209*k),null,j?.97:.58)
  }
  return flat
}

const atlas=(x,y)=>[x/1032,y/392]
const lineView=[-827.5587612,74.16984684,-387.45629904]
function statue(b,f,u,y,d,photo,w,h){
  const [x,t,r,k]=photo
  const rows=[[0,.104],[.112,.161],[.207,.278],[.278,.447],[.43,.478],[.509,.43],
    [.636,.492],[.757,.462],[.866,.423],[.94,.49],[1,.49]]
  b.grid('balcony',10,rows.length-1,(i,j,n,m)=>{
    const [v,half]=rows[m]
    return f(u+(i*2-1)*half*w,y+h*(1-v),d+half*w*.57*Math.sin(i*Math.PI))
  },(i,j,p,n,m)=>atlas(mix(x,r,.5+(2*i-1)*rows[m][1]),mix(t,k,rows[m][0])),1.23)
  b.lathe('darkStone',...f(u,y,d-.025),[[0,.36*w],[h*.19,.37*w],[h*.6,.32*w],[h*.82,.24*w],[h,.037]],10,.9)
}
function crossWing(b){
  // Retain the two returns of the old wing and their four actual corbels.
  const [cu,cd]=relative(front,lineView[0],lineView[2])
  const uv=([x,y,z])=>{
    const [u,d]=relative(front,x,z)
    const k=(cd+.744)/(cd-d)
    return [Math.min(.997,(cu+(u-cu)*k-.309)/26.058),
      (89.96-mix(lineView[1],y,k))/17.79]
  }
  const outline=[[10.803,-.747],[10.612,5.176],[14.724,5.32],[14.817,2.369],[19.153,2.518],
    [19.07,5.022],[23.318,5.124],[23.407,3.247],[26.719,3.193],[26.36,-.743]]
  const at=([u,d],y)=>front(u,y,d)
  for(let i=1;i<outline.length;i++){
    const a=outline[i-1],c=outline[i]
    const pts=[at(a,71.98),at(c,71.98),at(c,76.59),at(a,76.59)]
    if(i%2===0)b.face('oldCourt',...pts,1.02,pts.map(uv))
    else b.face('plaster',...pts,i===1?.92:.64)
  }
  b.prism('darkStone',front,10.34,26.74,76.577,76.693,-.75,5.384,.7)
  b.prism('darkStone',front,10.214,26.812,76.693,76.82,-.75,5.495)
  b.prism('darkStone',front,10.118,26.92,76.82,76.912,-.75,5.578,1.15)
  const plinths=[11.594,14.39,17.526,20.23,23.09,25.43]
  const photos=[[24,22,65,85],[141,24,180,84],[274,32,300,84],[383,22,423,85],[502,22,542,85],[610,31,639,84]]
  for(const [j,u]of plinths.entries()){
    const r=j%3===2?.279:.362
    b.prism('darkStone',front,u-r,u+r,76.91,77.788,4.77,5.471)
    b.prism('darkStone',front,u-r-.066,u+r+.066,77.767,77.872,4.72,5.54,.76)
    statue(b,front,u,77.87,5.2,photos[j],r*2.51,j%3===2?1.008:1.294)
  }
  for(const u of [11.53,14.332,20.125,22.939]){
    const p=front(u,75.405,5.292)
    b.lathe('darkStone',...p,[[0,.064],[.155,.204],[.315,.19],[.83,.224],[.956,.362],[1.193,.423]],10,.86)
  }
  // The perforated balustrade is open even in oblique views.
  for(const y of [76.976,77.747])b.prism('darkStone',front,10.32,26.804,y,y+.103,5.019,5.374,.87)
  for(let i=0;i<38;i++){
    const u=10.55+.429*i
    b.ring('darkStone',front,u,77.398,5.239,i%2?.185:.226,.052,11)
    if(i%2)b.line('darkStone',front(u,77.021,5.239),front(u,77.766,5.239),.049,5)
  }
  for(const u of [10.42,26.684]){
    for(const y of [77.022,77.78])b.line('darkStone',front(u,y,-.368),front(u,y,5.239),.073,6)
    for(let j=0;j<12;j++)b.line('darkStone',front(u,77.022,j*.458),front(u,77.78,j*.458),.047,5)
  }
}

// Axes fitted to the column pairs in C13, constrained by the 2023
// overhead image of the semicircular projection in the palace wing.
const columns=[
  [29.76,.52],[30.64,.54],[31.67,.58],[32.53,.61],
  [35.30,4.04],[36.19,4.117],[42.094,4.244],[43.052,4.175],
  [46.067,.469],[46.91,.501],[48.53,.441],[49.274,.412],
]
export function royalBarrier(x,z){
  if(blockedBench(x,z))return true
  if(x< -784||x> -750||z< -413||z> -389)return false
  const [u,d]=relative(wing,x,z)
  return columns.some(([a,b])=>(a-u)**2+(d-b)**2<.717**2)
}
function portico(b){
  for(const [u,d]of columns){
    b.prism('brownStone',wing,u-.467,u+.467,71.995,72.67,d-.477,d+.477,.86)
    const shaft=[[72.67,.42],[72.768,.45],[72.826,.37],[72.92,.359],[72.957,.333],
      [75.834,.285],[75.939,.319],[75.993,.312],[76.1,.42],[76.173,.442],[76.244,.452]]
    b.lathe('brownStone',...wing(u,0,d),shaft,14,1.16)
    for(const [y,r,h]of [[72.806,.44,.046],[72.943,.382,.054],[75.923,.335,.047],[76.126,.465,.053]])
      b.lathe('brownStone',...wing(u,y,d),[[0,r-.037],[h,r],[h+.042,r-.051]],14,1.276)
    b.prism('brownStone',wing,u-.476,u+.476,76.224,76.454,d-.47,d+.47,.94)
    b.prism('brownStone',wing,u-.532,u+.532,76.454,76.534,d-.532,d+.532,1.16)
  }
  // Height and breakpoints from the IPR 65 mm roof crop. C13 records
  // a continuous iron border on the curved edge, and five stone piers.
  const shape=[[28.92,1.024],[31.62,1.316],[33.44,2.92],[35.45,4.817],[37.119,5.191],
    [39.32,5.507],[41.11,5.25],[42.837,5.03],[43.76,4.228],[46.643,1.343],[49.505,1.17]]
  const h0=76.521,h1=76.997,h2=77.984
  for(let i=1;i<shape.length;i++){
    const [x,d]=shape[i-1],[x2,d2]=shape[i]
    const wall=frame(wing.plan(x,d),wing.plan(x2,d2))
    b.prism('brownStone',wall,-.047,wall.w+.047,h0,h1,-.24,.052,.65)
    b.prism('brownStone',wall,-.063,wall.w+.063,76.735,76.82,-.04,.135,.96)
    b.prism('roofLead',wall,-.032,wall.w+.034,76.624,76.774,-.064,.143,[.267,.528,.493])
    b.prism('darkStone',wall,-.04,wall.w+.04,76.93,77.044,-.1,.157,.83)
    b.face('brownStone',wing(x,h0,-.628),wing(x2,h0,-.628),wing(x2,h0,d2),wing(x,h0,d),.37)
    const deck=[[x,-.628],[x2,-.628],[x2,d2],[x,d]]
    b.face('courtTerrace',...deck.map(([u,z])=>wing(u,h1,z)),1.337,
      deck.map(([u,z])=>[(u-37.363)/5.077,(4.055-z)/3.12]))
    // Reproject the curlicues between consecutive stone plinths.
    const n=Math.max(1,Math.round(wall.w/1.92))
    for(let j=0;j<n;j++){
      b.grid('balcony',1,1,(u,v)=>wall((u+j)*wall.w/n,mix(h2,h1,v),-.14),
        (u,v)=>atlas(mix(278,478,u),mix(278,322,v)),.91)
    }
    for(const y of [77.071,h2])b.line('darkStone',wall(0,y,-.135),wall(wall.w,y,-.135),.062,7)
  }
  for(const [i,u,d,tx,ty,a,c,w,h]of [[0,29.85,.85,99,183,162,268,.88,1.27],
    [1,35.491,4.365,206,176,295,266,1.21,1.34],[2,42.523,4.482,494,180,588,267,1.24,1.34],
    [3,46.39,.932,782,181,848,267,.882,1.24],[4,49.06,.937,954,181,1022,267,.981,1.28]]){
    const half=i===1||i===2?.631:.426
    b.prism('brownStone',wing,u-half,u+half,76.956,h2,d-.45,d+.482,.69)
    b.prism('darkStone',wing,u-half-.059,u+half+.059,h2-.04,h2+.085,d-.53,d+.53,.91)
    statue(b,wing,u,h2+.084,d+.174,[tx,ty,a,c],w,h)
  }
  // The photograph shows a flag hung diagonally over the entrance.
  const f=frame(wing.plan(39.51,-.528),wing.plan(39.51,2.544))
  b.line('darkStone',f(0,78.955),f(3.33,81.204),.026,7)
  const edge=[[0,.00,.07],[.15,-.23,.04],[.32,-.557,.111],[.48,-.907,.193],
    [.58,-1.014,.21],[.83,-.826,.17],[1,-.56,.35]]
  b.grid('balcony',6,edge.length-1,(i,j,k,m)=>{
    const [v,l,r]=edge[m]
    return f(3.334+mix(l,r,i),81.169-2.971*v,.054*Math.sin(7*i+3*v))
  },(i,j,p,k,m)=>{
    const [v,l,r]=edge[m]
    return atlas(782-42*mix(l,r,i),.85+151*v)
  },1.2)
}
function tie(b,a,c){
  b.face('plaster',a(a.w,71.158),c(0,71.158),c(0,90.09),a(a.w,90.09),.77)
}
export function royalPalace(parent,maps,make,meshes,owner,query) {
  const group=new Group()
  group.name='Praha · III. nádvoří · 70087'
  const materials={}
  for(const name of [...Object.keys(royalPlates).filter(k=>!k.startsWith('granite')),'eastGate','oldCourt','newCourt','turnCourt','balcony','eastStreet','squareWall','palaceCorner','sideWall']){
    materials[name]=make(name,maps[name],0xffffff,true)
  }
  for(const [key,value]of Object.entries({iron:0x363238,roofLead:0x92a8a8,enamel:0xd8d8d1,stoneTrim:0x706360,gutter:0x655a40,
    coolPlaster:0xaba8ad,plaster:0xe1ce98,brownStone:0x6e604a,darkStone:0x423c35})){
    materials[key]=make(key,null,value,true)
  }
  const b=masonry(group,materials)
  gateway(b)
  nextWalls(b)
  const a=elevation(b,'oldCourt',front,.309,26.367,-.744,0,0,1,westAxis,1.07)
  const c=elevation(b,'turnCourt',side,0,side.w,-.11,0,.5,1,[],.98)
  const d=elevation(b,'turnCourt',turn,0,turn.w,-.32,0,0,.5,[4.109],1.07)
  const e=elevation(b,'newCourt',wing,-.065,49.125,-.877,.0102,0,1968/2874,longAxis,1.13)
  const g=elevation(b,'newCourt',tail,0,tail.w,-.375,0,1968/2874,1,[1.219,4.256,7.179,10.416,13.373,16.834,20.657],1.13)
  tie(b,a,c);tie(b,c,d);tie(b,d,e);tie(b,e,g)
  tie(b,frame(front.a.map(x=>x-.01),front.a),a)
  royalCourt(b,elevation,tie,g,query)
  crossWing(b)
  portico(b)
  royalRoof(b,maps,meshes,owner)
  b.finish()
  for(const mesh of group.children){
    mesh.castShadow=mesh.receiveShadow=true
    mesh.userData.municipalId='70087'
  }
  parent.add(group)
  return group
}

function nextWalls(b) {
  const s=frame(street.a,corner.plan(0,.042))
  b.grid('eastStreet',1,1,(u,v)=>s(s.w*u,mix(89.35,71.707,v)),
    (u,v)=>[mix(4,486,u)/948,v],1.07)
  b.prism('coolPlaster',s,0,s.w,70.52,71.707,-.08,.028,.69)
  b.prism('coolPlaster',s,0,s.w,85.212,85.329,-.05,.093,.868)
  for(const x of [5.632,13.124]){
    b.prism('stoneTrim',s,x-1.263,x+1.263,83.22,83.345,-.056,.158,.66)
    b.prism('stoneTrim',s,x-1.162,x+1.162,78.718,78.878,-.056,.106,.63)
  }
  b.face('coolPlaster',street(0,89.35),street(street.w,89.35),s(s.w,89.35),null,.73)
  b.face('coolPlaster',s(s.w,82.49),s(s.w,89.35),[-707.30,89.35,-485.15],[-707.30,85.66,-485.15])
  b.face('coolPlaster',s(s.w,89.35),street(street.w,89.35),[-707.30,89.35,-485.15],null,.61)
  b.grid('squareWall',1,1,(u,v)=>westHouse((1-u)*westHouse.w,mix(89.35,69.95,v)),
    (u,v)=>[mix(4,631,u)/1052,v],1.164)
  b.prism('plaster',westHouse,0,westHouse.w,65.33,69.95,-.15,.021,.62)
  for(const y of [77.539,79.054,85.259])
    b.prism('plaster',westHouse,0,westHouse.w,y,y+.113,-.032,.083,.74)
  // The foremost corner of the palace is set back from the bridge by a
  // shallow notch. Keep the portion visible above the tile ridge as well.
  const c=frame([-737.265,-467.731],cap.b)
  b.grid('eastStreet',1,1,(u,v)=>c(c.w*u,mix(89.74,72.162,v)),
    (u,v)=>[mix(493,945,u)/948,v],.833)
  b.prism('plaster',c,0,c.w,69.74,72.169,-.216,.016,.61)
  b.face('coolPlaster',cap(0,90.08),cap(cap.w,89.56),c(c.w,89.69),c(0,89.74),.82)
  const s0=frame(c.a,[-738.789,-467.813])
  const uv=([x,y,z])=>{
    const [u,v]=c0Pixel([x,y,z])
    return [Math.max(.012,Math.min(.557,(u-500)/336)),Math.max(.008,Math.min(.961,v/1254))]
  }
  for(const [f,start,stop]of [[c,0,1.63],[s0,0,s0.w]]){
    b.grid('palaceCorner',4,10,(u,v)=>f(mix(start,stop,u),mix(72.168,89.921,v),f===c?-.029:.028),
      (u,v,p)=>uv(p),1.08)
    for(const [a,h,d]of [[86.21,86.34,.111],[86.35,86.55,.141],[86.55,86.668,.177]]){
      b.prism('coolPlaster',f,start,stop,a,h,-.079,d,1.148)
    }
  }
  b.line('gutter',s0(.039,72.19,-.093),s0(.039,89.821,-.093),.068,9,.62)
  b.prism('coolPlaster',s0,0,s0.w,72.064,89.96,-.49,-.041,.78)
  const back=frame(front.a,s0.b)
  b.grid('sideWall',2,3,(u,v)=>back(back.w*u,mix(90.08,71.742,v)),(u,v)=>[u,v],.94)
  b.face('plaster',cap(0,90.08),back(0,90.08),back(back.w,90.08),c(0,89.928),.79)
  b.face('plaster',cap(0,90.08),c(0,89.928),c(c.w,89.718),null,.79)
  // Fill the roof corner of the cross-wing without disturbing the
  // original ceramic pitch behind it.
  b.prism('coolPlaster',c,0,c.w,89.684,89.935,-.18,.56,.85)
}
