import {thomasFront,thomasFrontMaps,thomasFrontPigments,maskThomasFront} from './thomasFront/index.js'
import {schnell,schnellMap,maskSchnell} from './schnell.js'
import {tomasskaNorth,tomasskaNorthMaps,tomasskaNorthPigments,maskTomasskaNorth} from './tomasskaNorth/index.js'
import {junction,dialTexture} from './junction.js'
import {cornerMap} from './tomasska.js'
import {west,westMaps,maskWest} from './west/index.js'
import {thomas,thomasMap,thomasPigments,maskThomas} from './thomas.js'
import * as T from 'three'
import {frame,masonry,mix,lerp,TAU} from '../vitus/mesh.js'
import {velikovsky,velikovskyMap,maskVel} from './velikovsky.js'
import {portalMap} from './stern-portal.js'
import {sternberg,sternMap,maskStern} from './sternberg.js'
import photoB from './beseda.webp'
import photoA from './flavin.webp'
import fresco from './koruna.webp'
import detail from './hallParts.webp'
import glass from './passage.webp'

// Malostranská beseda, Praha 1 ZPS 1000424566328. Positive along the
// public frontage from Letenská to U Flavínů (1000278698361).
export const front=frame([-482.476,-218.074],[-484.765,-185.807])
export const beside=frame([-483.905,-185.432],[-487.067,-163.675])
function local(f,x,z){
  const a=x-f.a[0],b=z-f.a[1]
  return [f.dx*a+f.dz*b,-f.dz*a+f.dx*b]
}
const archesB=[[1.94,5.88],[6.78,10.76],[11.82,16.11],[17.16,21.39],[22.45,26.24],[27.27,31.10]]
const archesA=[[1.186,5.055],[6.282,10.211],[11.427,15.347],[16.563,20.443]]
// Highest dimensions are photographic estimates on the IPR altitude datum.
// The small western lantern was incomplete in the textured survey.
const peaks=[
  [2.3373,-2.1444,38.7937,31.31,2.085],
  [16.4694,-2.6674,45.2886,35.318,2.468],
  [30.3585,-1.9702,39.0683,31.395,2.06]]
const archive=new WeakMap()
const crown=[
  [0,.94],[.062,.963],[.121,1.022],[.206,1.051],[.279,1.04],
  [.339,.982],[.388,.852],[.428,.665],[.451,.482],
  [.466,.419],[.476,.458],[.493,.452],[.504,.359]]
const cap=[[.655,.381],[.671,.428],[.689,.429],[.696,.381],[.735,.364],[.772,.316],[.794,.219],[.812,.118],[.822,.058]]
export function malaClearance(x,z){
  if(x< -488||x> -474||z< -220||z> -183)return null
  const [u,d]=local(front,x,z)
  let y=-Infinity
  for(const [s,t,h,seat,r]of peaks){
    const du=Math.abs(u-s),dv=Math.abs(d-t)
    if(Math.max(du,dv)<r+.26)y=Math.max(y,seat+.06)
    const reach=Math.hypot(du,dv)/r
    if(reach<.158)y=Math.max(y,h+.896)
    else if(reach<.49)y=Math.max(y,mix(seat,h,.834))
    else if(reach<1.12)y=Math.max(y,mix(seat,h,.487))
  }
  if(d<.42&&d> -4.7){
    for(const s of [9.07,23.72])if(Math.abs(u-s)<2.63)y=Math.max(y,33.61)
  }
  return Number.isFinite(y)?y:null
}

// Keep the original city owner and survey index. Cut only display faces
// which project ahead of the measured pilasters. Any retained rear piece
// of a side triangle is copied to the closing cheek, never left open.
function clip(f,pts,d0){
  const out=[]
  for(let j=0;j<3;j++){
    const a=pts[j],b=pts[(j+1)%3]
    const u=local(f,a[0],a[2])[1]-d0,v=local(f,b[0],b[2])[1]-d0
    if(u<=0)out.push(a)
    if((u<0&&v>0)||(v<0&&u>0))out.push(lerp(a,b,u/(u-v)))
  }
  return out
}
export function maskMala(meshes,header){
  maskVel(meshes,header)
  maskStern(meshes,header)
  maskWest(meshes,header)
  maskThomas(meshes,header)
  maskThomasFront(meshes,header)
  maskSchnell(meshes,header)
  maskTomasskaNorth(meshes,header)
  const ids=['76178','76714'].map(k=>header.features.findIndex(f=>f[0]===k))
  if(ids.some(v=>v<0))throw Error('Missing Malostranské náměstí city owners')
  const rim=[],counts=[0,0]
  for(const key of ['roofs','wall2','wall4','wall5','wall6','wall7']){
    const item=meshes[key]
    if(!item?.owners)continue
    const {position,indices,owners}=item
    for(let i=0;i<owners.length;i++){
      const host=owners[i]===ids[0]?0:owners[i]===ids[1]?1:-1
      if(host<0)continue
      const f=host?beside:front,points=[]
      for(let j=0;j<3;j++){
        const k=indices[i*3+j]*3
        points.push([position[k],position[k+1],position[k+2]])
      }
      const uv=points.map(([x,y,z])=>local(f,x,z))
      const ds=uv.map(p=>p[1]),us=uv.map(p=>p[0]),hs=points.map(p=>p[1])
      const high=Math.max(...hs),low=Math.min(...hs),nearest=Math.max(...ds)
      if(high<11.)continue
      const centre=us.reduce((a,b)=>a+b)/3
      const dormer=host&&low>19.4&&centre>8&&centre<14&&nearest>-.91
      if(nearest<(host?.307:.088)&&!dormer)continue
      const top=low>19.61&&host&&key==='wall5'
      const span=Math.max(...us)-Math.min(...us)
      const face=span>14&&Math.min(...ds)>.0
      if(!face&&!top&&!(key==='roofs'&&!host)&&!dormer){
        const keep=clip(f,points,-.319)
        if(keep.length>=3)rim.push(keep)
      }
      item.superseded??=new Uint8Array(owners.length)
      item.superseded[i]=1
      counts[host]++
    }
  }
  archive.set(header,{rim,counts})
}

const uv=(x,y)=>[x/1536.,y/1024.]
const parts={
  tiles:[1,2,1534,302],bay:[1,313,526,702],copper:[542,314,1050,510],clay:[1066,314,1534,510],
  pier:[542,523,826,1021],sand:[838,523,1078,1021],door:[1091,524,1533,1021],cream:[10,727,516,1014]
}
function patch(b,k,f,a,c,lo,hi,d,shade=1){
  const [x,y,r,l]=parts[k]
  b.grid('parts',1,1,(s,t)=>f(mix(a,c,s),mix(lo,hi,t),d),
    (s,t)=>uv(mix(x,r,s),mix(l,y,t)),shade)
}
function photo(b,f,a,c,lo,hi,d=0,shade=1){
  const A=f===beside
  b.grid(A?'flavin':'beseda',Math.ceil((c-a)/1.1),Math.ceil((hi-lo)/1.12),
    (s,t)=>f(mix(a,c,s),mix(lo,hi,t),d),
    (s,t)=>A?[mix(a,c,s)/f.w,(21.976-mix(lo,hi,t))/7.594]:
      [(mix(a,c,s)+1)*56/1920,(36-mix(lo,hi,t))*56/1344],shade)
}
function strips(b,f,a,c,y,rings,key='ashlar'){
  for(const [offset,height,depth,light]of rings){
    b.prism(key,f,a,c,y+offset,y+offset+height,-.515,depth,light)
  }
}

function arcade(b,f,arches){
  const A=f===beside,w=f.w
  const y0=A?10.:9.39, spring=A?11.8:12.543,top=A?13.53:14.404,lintel=A?14.423:15.342
  const start=A?-.16:-.442,end=w+.18,depth=A?-3.68:-4.29
  const body=A?'plaster':'ashlar',tone=A?'pier':'sand'
  let cursor=start
  for(let i=0;i<=arches.length;i++){
    const next=i===arches.length?end:arches[i][0]
    const low=A?9.44:8.95
    b.prism(body,f,cursor,next,low,lintel,-.96,-.195,.828)
    const mid=(cursor+next)*.5
    b.prism(body,f,cursor+.07,next-.07,low,spring+.013,-1.38,-.02,.914)
    patch(b,tone,f,cursor+.076,next-.076,low,spring,.003,A?.953:1.)
    for(const [h,d,r]of [[y0+.105,.052,.316],[spring-.128,.072,.136],[spring-.197,.04,.063]]){
      b.prism(body,f,cursor-.026,next+.026,h,h+r,-1.302,d,.842)
    }
    if(i&&i<arches.length){
      const width=(next-cursor)*.414
      b.prism(body,f,mid-width,mid+width,spring+.01,lintel,-.304,-.034,.972)
      patch(b,tone,f,mid-width+.017,mid+width-.017,spring+.022,lintel,-.017,.981)
    }
    if(i===arches.length)break
    const [a,c]=arches[i],r=(c-a)/2,m=(a+c)/2
    const intrados=s=>spring+(top-spring)*Math.sin(Math.PI*s)
    const u=s=>m-r*Math.cos(Math.PI*s)
    b.grid(body,24,2,(s,t)=>f(u(s),mix(intrados(s),lintel,t),-.295),null,.989)
    b.grid(body,24,3,(s,t)=>f(u(s),intrados(s),mix(-1.02,-.295,t)),null,.728)
    // The street-side soffit joins a transverse vault in B11.
    b.grid('vault',18,14,(s,t)=>{
      const g=Math.sin(Math.PI*t),a=(s-.5)*Math.PI
      return f(u(s),spring+.19+(top-spring)*Math.sqrt(Math.max(Math.cos(a)**2,g*g)),mix(depth,-.998,t))
    },null,(s,t)=>.57+.34*t)
    const q=depth+.018
    b.prism('vault',f,a-.412,c+.412,low,lintel,depth-.20,depth,.522)
    if(A&&i===1)patch(b,'door',f,a+.21,c-.21,y0,y0+2.86,q,.434)
    else{
      b.panel('glass',f,a+.33,c-.33,y0+.12,y0+2.96,q,A?.253:.306)
      b.prism('timber',f,m-.035,m+.035,y0+.095,y0+3.02,q+.005,q+.089,.724)
    }
    b.grid('floor',3,2,(s,t)=>f(mix(a-.55,c+.55,s),A?10.04:9.56+.008*m,mix(depth,-.56,t)),
      (s,t)=>[s*3.75,t*2.5],.417)
    if(!A){
      const p=f(m,13.136,-2.077)
      b.line('iron',p,[p[0],14.574,p[2]],.019,6,.744)
      b.lathe('opal',p[0],p[1]-.262,p[2],[[0,.01],[.041,.097],[.126,.125],[.206,.094],[.255,.019]],10,.79)
    }
    cursor=c
  }
  strips(b,f,start,end,lintel,[[-.224,.152,.024,.871],[-.084,.089,.106,1.]],body)
  for(const x of [start+.059,end-.038])b.prism(body,f,x-.09,x+.089,y0-.66,lintel,depth,-.21,.804)
}

function onion(b,u,d,h,base,r,index){
  const [x,z]=front.plan(u,d)
  const portion=s=>mix(base,h,s)
  function curved(list){
    // Four corners broaden gently above the square seat. Use the measured
    // height profile, with the seam lines on the surface of each meridian.
    const p=(a,j,extra=0)=>{
      const phi=(a+.125)*TAU
      const [s,k]=list[j]
      return [x+Math.sin(phi)*(r*k+extra),portion(s),z+Math.cos(phi)*(r*k+extra)]
    }
    const [a,c,e,g]=parts.copper
    b.grid('parts',48,list.length-1,(u,v,i,j)=>p(u,j),(s,t)=>uv(mix(a,e,s),mix(g,c,t)),.782)
    for(let i=0;i<12;i++)b.rail('iron',list.map((q,j)=>p(i/12,j,.011)),.014,5,.901)
  }
  curved(crown)
  const bottom=portion(.504),top=portion(.658)
  for(let j=0;j<8;j++){
    const t=TAU*j/8
    b.post('oxide',x+Math.sin(t)*.304*r,z+Math.cos(t)*.304*r,.066*r,bottom-.038,top+.044,7,.759)
  }
  b.post('iron',x,z,.048,bottom,top)
  b.lathe('oxide',x,top-.083,z,[[0,r*.294],[.074,r*.367],[.11,r*.422]],12,.86)
  curved(cap)
  b.post('iron',x,z,.039,portion(.806),h+.825,8)
  b.lathe('gold',x,h-.129,z,[[0,.015],[.041,.102],[.128,.141],[.221,.096],[.26,.01]],12,1.08)
  b.post('gold',x,z,.017,h+.16,h+.55,6,.841)
  const a=[x,h+.55,z]
  const f=frame([x,z],[x+.339,z-.128])
  b.face('gold',a,f(.36,h+.616),f(.31,h+.755),f(0,h+.714),.967)
}

function facadeB(b){
  const f=front
  const a=-.396,c=f.w+.154
  arcade(b,f,archesB)
  photo(b,f,a,c,15.301,26.395,-.264,1.034)
  // Project each relief strip in the same wall coordinates as its windows.
  for(const [x,r]of [[.09,.573],[6.34,.385],[11.28,.396],[16.627,.394],[21.92,.382],[26.718,.331],[31.858,.531]]){
    for(const [lo,hi]of [[15.357,20.65],[21.09,25.563]]){
      b.prism('ashlar',f,x-r,x+r,lo,hi,-.29,-.125,.886)
      photo(b,f,x-r,x+r,lo,hi,-.108,.937)
    }
  }
  for(const [l,r]of archesB){
    const x=(l+r)/2
    for(const y of [16.155,21.881]){
      b.prism('ashlar',f,x-1.554,x+1.554,y-.085,y+.049,-.283,-.084,.896)
    }
  }
  strips(b,f,a-.013,c+.013,20.822,[[-.115,.18,.029,.85],[.04,.103,.131,1.],[.136,.116,.05,.843]])
  strips(b,f,a-.051,c+.051,26.2,[[-.455,.097,-.056,.736],[-.26,.18,.013,.864],[-.089,.099,.301,1.03]])
  b.prism('tile',f,a-.087,c+.087,26.204,26.311,-.675,.445,.96)
  for(let i=0;i<77;i++){
    const p=mix(a+.137,c-.124,i/76)
    b.prism('ashlar',f,p-.075,p+.075,25.836,26.14,-.128,.149,.96)
  }
  photo(b,f,a+.227,c-.102,26.257,27.945,-.318,1.01)
  b.prism('ashlar',f,a+.18,c-.052,27.715,27.807,-.341,-.155,.895)
  for(const [id,[u,d,h,seat,r]]of peaks.entries()){
    const wide=id===1
    const width=wide?2.292:1.908
    b.prism('ashlar',f,u-width,u+width,26.32,seat-.087,d-.89*r,-.361,.947)
    photo(b,f,u-width,u+width,27.808,seat-.1,-.213,.969)
    // Both exposed tower flanks retain a single upper casement.
    for(const side of [-1,1]){
      const k=u+side*(width+.012)
      const g=frame(f.plan(k,side<0?d-.89*r:-.31),f.plan(k,side<0?-.31:d-.89*r))
      b.grid('beseda',3,5,(s,t)=>g(g.w*s,mix(27.835,seat-.175,t),0),
        (s,t)=>[(u+1+(s-.5)*2*width)*56/1920,(36-mix(27.835,seat-.175,t))*56/1344],.856)
    }
    for(const level of wide?[31.318,seat]:[seat]){
      for(const [dy,spread]of [[-.317,.118],[-.184,.267],[-.069,.312]]){
        b.prism('ashlar',f,u-width-spread,u+width+spread,level+dy,level+dy+.145,d-.89*r-spread,-.117+spread,.879)
      }
      b.prism('oxide',f,u-width-.332,u+width+.332,level+.048,level+.101,d-.89*r-.257,.221,.877)
    }
    onion(b,u,d,h,seat,r,id)
  }
  for(const u of [9.07,23.72]){
    const w=2.24
    photo(b,f,u-w,u+w,27.759,31.127,-.297,.976)
    b.prism('ashlar',f,u-w,u+w,27.82,31.113,-2.921,-.372,.792)
    b.prism('ashlar',f,u-w-.143,u+w+.143,30.93,31.12,-3.006,-.01,.934)
    // Traced top silhouette of the scroll pediment on the two smaller bays.
    const crest=[[0,33.395],[.112,33.523],[.23,33.334],[.458,33.014],[.702,32.929],[1.018,32.531],[1.302,32.443],[1.548,32.508],[1.744,32.396],[1.832,32.11],[2.028,31.768],[2.23,31.609]]
    for(const side of [-1,1]){
      const top=i=>f(u+side*crest[i][0],crest[i][1],-.286)
      b.grid('beseda',crest.length-1,3,(s,t,i)=>lerp(f(u+side*crest[i][0],31.1,-.286),top(i),t),
        (s,t,p,i)=>[(u+1+side*crest[i][0])*56/1920,(36-p[1])*56/1344],.984)
      b.rail('ashlar',crest.map((a,i)=>top(i)),.068,7,.968)
      b.face('tile',f(u,33.28,-.411),f(u+side*w,31.092,-.411),f(u+side*w,31.092,-3.38),f(u,33.28,-3.93),.893)
    }
    for(const s of [-1,1]){
      const edge=u+s*w
      const reach=s===-1&&u<15?2.89:s===1&&u>15?2.647:2.959
      const y=t=>28.045+1.664*Math.pow(2*t-1,2)
      b.grid('beseda',16,4,(t,v)=>f(edge+s*t*reach,mix(27.671,y(t),v),-.354),
        (t,v,p)=>[(edge+s*t*reach+1)*56/1920,(36-p[1])*56/1344],.947)
    }
  }
}

function facadeA(b){
  const f=beside
  arcade(b,f,archesA)
  photo(b,f,0,f.w,14.371,21.976,-.039,1.066)
  strips(b,f,-.112,f.w+.11,21.955,[[-.307,.161,.086,.79],[-.151,.127,.212,.913],[-.02,.107,.352,1.01]],'plaster')
  for(const x of [5.815,15.868]){
    b.prism('plaster',f,x-.263,x+.263,14.58,21.679,-.054,.031,.864)
    photo(b,f,x-.263,x+.263,14.58,21.679,.044,.896)
  }
  const l=9.723,r=12.19,lo=15.423,ring=18.82
  b.grid('koruna',30,5,(s,t)=>{
    const y=ring+1.277*Math.sqrt(1.-Math.pow(2*s-1,2))
    return f(mix(l,r,s),mix(lo,y,t),.014)
  },(s,t,p)=>[s,(20.16-p[1])/4.753],.97)
  const slope=(s,t)=>f(mix(-.119,f.w+.09,s),mix(22.046,mix(24.72,25.08,s),t),mix(.347,mix(-1.91,-2.12,s),t))
  b.grid('parts',26,8,slope,(s,t)=>uv(mix(1,1534,s),mix(301,3,t)),1.043)
  const left=8.937,right=13.19
  b.prism('plaster',f,left+.71,right-.72,22.859,25.631,-2.183,-.804,.907)
  const contour=t=>25.604+.445*Math.pow(Math.sin(t*Math.PI),2)
  b.grid('parts',24,8,(s,t)=>{
    const w=.5-.181*blendEdge(t)
    return f(mix(left,right,.5+(2*s-1)*w),mix(22.268,contour(s),t),-.734)
  },(s,t)=>uv(8+514*(.5+(2*s-1)*(.5-.181*blendEdge(t))),mix(701,323,t)),1.043)
  b.face('tile',f(left+.658,25.71,-.659),f(right-.714,25.71,-.659),f(right-.714,25.71,-2.362),f(left+.658,25.71,-2.362),.895)
}
function blendEdge(t){return 1-Math.pow(1.-Math.min(1,t*2.1),2)}

function shell(b,rim){
  for(const q of rim)b.face('ashlar',q[0],q[1],q[2],q[3],.788)
  // Exact endpoints of three retained rear triangles of the 2008 roof.
  const A=front(-.442,26.301,-.44),B=front(32.524,26.301,-.44)
  const C=[-481.15,29.32,-185.15],D=[-477.85,33.34,-187.7],E=[-479,29.56,-218.25]
  function roof(a,c,d){
    b.face('pantiles',a,c,d,null,.92,[a,c,d].map(p=>[p[2]/2.21,-p[1]/1.81]))
  }
  roof(A,B,E);roof(B,D,E);roof(B,C,D)
  b.face('ashlar',front(32.5,19.2,-.325),B,C,front(32.765,19.2,-3.655),.852)
  b.face('ashlar',front(-.44,19.2,-.329),A,E,front(-.44,19.2,-3.5),.844)
  b.prism('ashlar',front,-.446,-.18,15.275,26.257,-.535,.035,.92)
  b.prism('ashlar',front,32.11,32.536,15.275,26.264,-.814,.007,.93)
  b.prism('plaster',beside,-.241,.09,14.378,22.023,-1.226,.035,.926)
  b.prism('plaster',beside,beside.w-.139,beside.w+.09,14.378,22.023,-.794,.035,.925)
}
const pigments={
  ...thomasPigments,...thomasFrontPigments,...tomasskaNorthPigments,
  foundation:0x939d98,chartreuse:0xb9ba78,ivory:0xf1e9d3,windowBlue:0x54616e,chair:0x82923b,oak:0x855233,honey:0xffdd8a,
  fern:0x586441,ember:0xff5121,zincPost:0x999f9e,signalGreen:0x162923,glassMilk:0xddd1b1,signalRed:0xb93022,
  sandgold:0xc9975e,stucco:0xe0d6c4,limestone:0xb9a38c,sash:0xd6d2c9,plaster:0xe6c99e,ashlar:0xcebea5,vault:0xd2c8b7,timber:0x45372e,
  iron:0x453e39,oxide:0x544d52,tile:0x984637,opal:0xd4cfbe,gold:0xdabd63}
export async function hall(group,header,state,terrain){
  const loader=new T.TextureLoader()
  const materials={}
  const sources={...westMaps,...thomasFrontMaps,...tomasskaNorthMaps,palaceDoor:portalMap,schnell:schnellMap,tomas:cornerMap,thomas:thomasMap,stern:sternMap,vel:velikovskyMap,beseda:photoB,flavin:photoA,koruna:fresco,parts:detail,glass}
  const face=new T.CanvasTexture(dialTexture())
  face.colorSpace=T.SRGBColorSpace;face.flipY=false;face.anisotropy=8
  const maps={streetDial:face}
  await Promise.all(Object.entries(sources).map(async([key,url])=>{
    const t=await loader.loadAsync(url)
    t.anisotropy=12
    t.flipY=false
    t.colorSpace=T.SRGBColorSpace
    maps[key]=t
  }))
  function extract(key,origin,r){
    const canvas=document.createElement('canvas')
    canvas.width=r[2]-r[0];canvas.height=r[3]-r[1]
    canvas.getContext('2d').drawImage(maps[origin].image,-r[0],-r[1])
    const t=new T.CanvasTexture(canvas)
    t.colorSpace=T.SRGBColorSpace
    t.flipY=false
    t.wrapS=t.wrapT=T.RepeatWrapping
    t.anisotropy=12
    maps[key]=t
  }
  extract('pantiles','parts',parts.clay)
  extract('floor','parts',parts.pier)
  for(const key of [...Object.keys(pigments),...Object.keys(maps)]){
    const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,
      map:maps[key]||null,color:pigments[key]??0xffffff})
    mat.onBeforeCompile=shader=>{
      shader.uniforms.stationNight=state.night
      shader.fragmentShader='uniform float stationNight;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',
        'outgoingLight=mix(.675*outgoingLight+.403*diffuseColor.rgb,.37*outgoingLight+vec3(.19,.136,.089)*diffuseColor.rgb,stationNight);\n#include <opaque_fragment>')
    }
    if(key==='honey'||key==='glassMilk'){
      mat.customProgramCacheKey=()=>'Mala-bulb-'+key
      const opaque=mat.onBeforeCompile
      mat.onBeforeCompile=shader=>{
        opaque(shader)
        shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
          'outgoingLight+=vec3(1.42,.702,.216)*stationNight;\n#include <opaque_fragment>')
      }
    }
    if(key==='ember')mat.emissive.setRGB(1.712,.084,.013)
    if(key==='streetDial'){
      mat.emissiveMap=face
      mat.emissive.setRGB(.314,.332,.296)
    }
    if(maps[key])mat.addEventListener('dispose',()=>maps[key].dispose())
    materials[key]=mat
  }
  const {masonryGroup,mask}=stationGeometry(header,terrain,materials)
  group.userData.overwritten=mask.counts
  group.add(masonryGroup)
  return masonryGroup
}

// The offline sky visibility pass uses the same indexed solids, including
// the wires, shop canopy and furniture. Keep one geometry builder.
export function stationGeometry(header,terrain,materials){
  const masonryGroup=new T.Group()
  masonryGroup.name='Malostranská beseda · 35/21 · U Flavínů 36/22'
  const b=masonry(masonryGroup,materials)
  const mask=archive.get(header)
  if(!mask)throw Error('Missing station display mask')
  shell(b,mask.rim)
  facadeB(b);facadeA(b);velikovsky(b,terrain);sternberg(b,terrain);west(b);schnell(b,terrain);junction(b,terrain);thomas(b);thomasFront(b)
  tomasskaNorth(b,terrain)
  b.finish()
  for(const m of masonryGroup.children){
    m.name=m.name.replace('Vitus','Beseda')
    m.castShadow=m.receiveShadow=true
  }
  return {masonryGroup,mask}
}
