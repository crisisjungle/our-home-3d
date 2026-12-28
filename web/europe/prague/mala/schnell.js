// U Schnellů, Tomášská 27/2 · OPL 1000424566336. The two vertical
// planes are registered to the street survey. The roof has a larger
// overhang on the south. Keep the northern and eastern survey walls.
import {frame,mix} from '../vitus/mesh.js'
export {default as schnellMap} from './schnell.webp'

const W=frame([-472.519,-247.662],[-473.036,-233.679])
const S=frame([-472.726,-233.046],[-460.631,-233.329])
const corner=[W.b,[-473.084,-233.592],[-473.11,-233.488],[-473.106,-233.387],[-473.083,-233.289],
  [-473.03,-233.196],[-472.948,-233.116],[-472.839,-233.06],S.a]
const end=[S.b,[-460.506,-233.447],[-460.403,-233.582],[-460.333,-233.733],[-460.295,-233.9],[-459.55,-233.93]]
const wx=[1.817,3.881,6.129,8.359,10.813,12.943]
const sx=[1.827,4.61,7.161,9.871]
const tables=[1.525,3.453,7.379,9.487,11.708]
const seats=[[.774,1],[2.213,-1],[2.815,1],[4.116,-1],[6.752,1],[8.078,-1],[8.851,1],[10.193,-1],[11.102,1],[12.401,-1]]
export const hotelLamp=[...S.plan(3.023,2.021),5.465,-468.389,-231.242]
hotelLamp[0]-=.491
const point=(f,x,z)=>[(x-f.a[0])*f.dx+(z-f.a[1])*f.dz,(z-f.a[1])*f.dx-(x-f.a[0])*f.dz]
const inBlock=(x,z)=>x>=-476&&x<=-458&&z>=-249&&z<=-229
export function schnellBlocked(x,z){
  if(!inBlock(x,z))return false
  const [u,d]=point(W,x,z)
  if(tables.some(p=>Math.abs(u-p)<.501&&Math.abs(.834-d)<.502))return true
  if(seats.some(([p])=>Math.abs(u-p)<.403&&Math.abs(.805-d)<.462))return true
  if(Math.hypot(u-12.955,d-1.206)<.379)return true
  if(Math.hypot(u-.377,d-1.67)<.374)return true
  if(Math.hypot(u-14.245,d-1.21)<.252)return true
  const [a,q]=point(S,x,z)
  return Math.hypot(a-3.023,q-2.021)<.313||Math.hypot(a-11.856,q-2.368)<.241
}
export function schnellWalk(x,z,terrain){
  if(!inBlock(x,z)||schnellBlocked(x,z))return null
  const [u,d]=point(W,x,z)
  if(u>-.037&&u<W.w+.404&&d>.251&&d<2.18)return terrain(x,z)
  const [a,q]=point(S,x,z)
  if(a>-.52&&a<S.w+.052&&q>.27&&q<3.181)return terrain(x,z)
  return null
}
export function maskSchnell(meshes,header){
  const owner=header.features.findIndex(r=>r[0]==='75723')
  if(owner<0)throw Error('Missing Tomášská 27/2')
  // The cadastral base of the south shop projects a spur up through
  // the ground floor (Y=10.24 amid the Y=8.74 curb). Hide only the
  // triangles inside the new wall, keeping the original height index.
  const ground=meshes.terrain,{position,indices}=ground
  const spike=new Set()
  for(let j=0;j<position.length;j+=3){
    if(position[j]===Math.fround(-469.1)&&position[j+1]===Math.fround(10.24)&&position[j+2]===Math.fround(-233.1))spike.add(j/3)
  }
  const faces=[]
  for(let j=0;j<indices.length;j+=3){
    if(spike.has(indices[j])||spike.has(indices[j+1])||spike.has(indices[j+2]))faces.push(j/3)
  }
  if(faces.length!==6)throw Error('Check the six triangles behind the Letenská sill')
  ground.superseded??=new Uint8Array(indices.length/3)
  for(const i of faces)ground.superseded[i]=1
  for(const k of ['wall4','surveyRelief']){
    const m=meshes[k]
    if(!m?.owners)continue
    for(let i=0;i<m.owners.length;i++){
      if(m.owners[i]!==owner)continue
      if(k==='wall4'&&[0,1,2].every(j=>m.position[m.indices[i*3+j]*3]>-460))continue
      m.superseded??=new Uint8Array(m.owners.length)
      m.superseded[i]=1
    }
  }
}
const coords=(x,y)=>[x/2048,y/2048]
const uvW=(u,h)=>coords(8+80*(u+.4),8+80*(23.2-h))
const uvS=(u,h)=>coords(8+80*(u+.36),1204+80*(16.38-h))
function slice(b,f,a,c,lo,hi,d,x,y,w,h,light=1){
  b.grid('schnell',2,3,(s,t)=>f(mix(a,c,s),mix(lo,hi,t),d),
    (s,t)=>coords(x+1+(w-2)*s,y+1+(h-2)*(1-t)),light)
}
function band(b,f,a,c,lo,hi,d,shade=1,ref=f===S?uvS:uvW){
  b.grid('schnell',Math.ceil((c-a)*.75),3,(s,t)=>f(mix(a,c,s),mix(lo,hi,t),d),
    (s,t)=>ref(mix(a,c,s),mix(lo,hi,t)),shade)
}
function rounds(b,path,h,k,d,name,t){
  const center=path===end?[-460.99,-233.924]:[-472.679,-233.478]
  for(let i=1;i<path.length;i++){
    const place=(p,y,dist)=>{
      const [x,z]=p,q=Math.max(.07,Math.hypot(x-center[0],z-center[1]))
      return [x+dist*(x-center[0])/q,y,z+dist*(z-center[1])/q]
    }
    const a=path[i-1],c=path[i]
    b.face(name,place(a,h,d),place(c,h,d),place(c,k,d),place(a,k,d),t)
    for(const y of [h,k])b.face(name,place(a,y,-.047),place(c,y,-.047),place(c,y,d),place(a,y,d),t)
  }
}
function storey(b,f,axes,start,finish,low,high,row){
  const isW=f===W
  let cursor=0
  const paint=(a,c,y,h,shade=.985)=>{
    if(c-a<=.005||h-y<=.006)return
    if(isW&&y>12.969)band(b,f,a,c,y,h,.003,shade*.893)
    else b.panel('chartreuse',f,a,c,y,h,.003,shade,null,3,3)
  }
  for(const [j,x] of axes.entries()){
    const w=row===2?.51:.536,a=x-w,c=x+w
    const pic=wx[isW?j:[0,2,3,5][j]]
    // Cuts in the plaster go all the way to the inset panes. No wall
    // is projected over the reveals, including the rebated upper row.
    paint(cursor,a,start,finish)
    paint(a,c,start,low)
    paint(a,c,high,finish)
    for(const u of [a,c]){
      b.prism('ivory',f,u-.098,u+.098,low-.065,high+.211,-.181,.055,.942)
      b.prism('ivory',f,u-.053,u+.053,low-.026,high+.108,-.194,.086,1.074)
    }
    const sample=(u,v)=>uvW(pic+.978*(u-x),v)
    band(b,f,a,c,low,high,-.164,.951,sample)
    const cross=high-.512
    for(const u of [a+.034,x,c-.034])b.prism('sash',f,u-.022,u+.022,low,high,-.173,-.112,1.053)
    b.prism('sash',f,a,c,cross-.03,cross+.029,-.174,-.105,1.06)
    b.prism('sash',f,a,c,high-.045,high,-.173,-.097,.965)
    if(row<2)for(let k=1;k<4;k++){
      const h=low+(cross-low)*k/4
      b.prism('sash',f,a,c,h-.012,h+.013,-.161,-.131,.908)
    }
    for(const [dy,dq,d1,d2,t]of [[-.121,.068,.183,.068,.796],[-.066,.067,.274,.146,.842],[0,.033,.292,.17,1.01]]){
      b.prism('ivory',f,a-d1,c+d1,low+dy,low+dy+dq,-.171,d2,t)
    }
    if(row===2){
      b.prism('ivory',f,a-.152,c+.152,high,high+.161,-.173,.064,.955)
      b.prism('ivory',f,a-.181,c+.181,high+.138,high+.205,-.078,.108,1.041)
    }else{
      b.prism('ivory',f,a-.178,c+.178,high,high+.652,-.173,.058,.953)
      for(const [dy,dq,r,x0,t]of [[.479,.088,.213,.093,.838],[.556,.105,.275,.156,.957],[.638,.064,.362,.225,.942],[.689,.065,.426,.264,1.045]]){
        b.prism('ivory',f,a-r,c+r,high+dy,high+dy+dq,-.039,x0,t)
      }
      if(!isW&&row===0&&(j===1||j===2)){
        band(b,f,x-.704,x+.704,high+.125,high+.502,.068,.993)
        band(b,f,x-.71,x+.71,12.478,12.961,.065,1.047)
      }
    }
    cursor=c
  }
  paint(cursor,f.w,start,finish)
}
function upper(b,f){
  const axes=f===W?wx:sx
  storey(b,f,axes,12.257,16.492,13.245,15.078,0)
  storey(b,f,axes,16.45,19.705,16.874,18.579,1)
  storey(b,f,axes,19.705,22.469,20.183,21.582,2)
  if(f===W)band(b,f,.215,13.566,16.248,16.816,.103)
  else for(let i=0;i<14;i++){
    const a=i/14*f.w,c=(i+1)/14*f.w
    band(b,f,a,c,16.248,16.816,.103,.975,(u,h)=>uvW(6.347+(u-a)*.956,h))
  }
  for(const [y,h,r,t]of [[12.097,.128,.13,.945],[12.209,.125,.209,1.016],[16.199,.078,.116,.966],
       [16.762,.091,.141,.925],[16.84,.061,.222,.842],[21.943,.091,.128,.971],
       [22.083,.198,.187,.904],[22.248,.134,.313,.983],[22.364,.111,.397,1.029]]){
    b.prism('ivory',f,0,f.w,y,y+h,-.046,r,t)
    if(f===W)for(const path of [corner,end])rounds(b,path,y,y+h,r,'ivory',t)
  }
  for(let u=.071;u<f.w-.06;u+=.151)b.prism('ivory',f,u-.043,u+.043,21.991,22.159,.096,.188,.944)
  const rim=f===W?.381:.758
  b.prism('ivory',f,0,f.w,22.467,22.623,-.18,rim,.762)
  b.prism('oxide',f,-.076,f.w+.094,22.556,22.646,rim-.107,rim+.078,.598)
}
function panelledGround(b,f,terrain){
  b.panel('chartreuse',f,0,f.w,8.11,12.228,-.276,.82,null,8,4)
  b.prism(f===W?'ivory':'foundation',f,0,f.w,8.18,f===W?9.27:9.195,-.271,.011,.823)
  // Staggered ashlar joints. Interrupt the courses at each actual opening.
  const openings=f===W?[[1.204,2.468,9.839,11.67],[3.124,4.391,9.856,11.67],[5.192,7.109,8.7,11.753],[9.116,11.989,9.36,11.236]]:
    [[.989,3.601,8.35,11.313],[4.103,5.319,9.32,11.008],[6.607,7.829,9.32,11.008],[8.234,10.819,8.35,11.313]]
  for(let j=0;j<8;j++){
    const y=9.151+j*.371,h=Math.min(12.123,y+.354)
    for(let x=.002-(j%2?.693:0);x<f.w;x+=1.422){
      let rect=[[Math.max(.002,x),Math.min(f.w,x+1.399),y,h]]
      for(const [l,r,m,n]of openings){
        const pieces=[]
        for(const [a,c,p,q]of rect){
          if(l>=c||r<=a||m>=q||n<=p){pieces.push([a,c,p,q]);continue}
          if(l>a)pieces.push([a,l,p,q])
          if(r<c)pieces.push([r,c,p,q])
          if(m>p)pieces.push([Math.max(a,l),Math.min(c,r),p,m])
          if(n<q)pieces.push([Math.max(a,l),Math.min(c,r),n,q])
        }
        rect=pieces
      }
      for(const [a,c,p,q]of rect){
        b.prism('chartreuse',f,a,c,p,q,-.048,.047,.828+((a*.426)%1)*.063)
        b.panel('oxide',f,a,c,q,Math.min(q+.017,12.138),.014,.424)
        b.panel('oxide',f,c,c+.021,p,q,.011,.463)
      }
    }
  }
  if(f===W){
    slice(b,f,5.248,7.067,8.871,11.781,.078,1262,402,308,532,1.38)
    slice(b,f,5.458,6.911,11.769,12.079,.08,1580,305,280,75)
    for(const x of [5.248,7.067]){
      b.prism('oxide',f,x-.073,x+.073,8.74,11.735,-.28,.14,.561)
      for(let y=9.126;y<11.366;y+=.351)b.prism('oxide',f,x-.079,x+.081,y,y+.312,.117,.164,.591)
    }
    for(const [a,c] of openings.slice(0,2)){
      slice(b,f,a,c,9.811,11.672,-.169,1582,403,278,489,.913)
      for(const u of [a,c])b.prism('ivory',f,u-.048,u+.05,9.805,11.708,-.239,.067,.879)
      b.prism('ivory',f,a-.065,c+.063,11.652,11.699,-.226,.062,.882)
      b.prism('timber',f,a-.085,c+.087,9.799,9.846,-.256,.162,.891)
    }
    b.prism('ivory',f,5.031,9.585,12.349,13.011,.009,.076,.883)
    slice(b,f,13.039-.406,13.039+.406,12.611,12.978,.064,1062,1204,317,154,1.)
    band(b,W,4.868,5.153,11.041,11.317,.12,1.251)
    band(b,W,7.223,7.561,11.031,11.335,.121,1.134)
    for(const a of [2.542,4.522,8.049,12.076]){
      const w=a===8.049?.926:.665
      b.prism('timber',f,a,a+w,9.216,11.01,.05,.123,.626)
      if(a===12.076)slice(b,f,a+.035,a+w-.03,10.443,10.933,.136,1723,1204,288,296)
      else slice(b,f,a+.028,a+w-.03,9.246,10.977,.132,1323,1691,197,264,.866)
    }
    // The 2023 open canvas projects over the first five axes.
    const xa=1.,xb=11.673
    const top=(s,t)=>f(mix(xa,xb,s),12.612-.969*t,.126+t*1.843)
    b.grid('schnell',12,4,top,(s,t)=>coords(1264+756*s,16+201*t),.948)
    b.grid('schnell',10,1,(s,t)=>f(mix(xa,xb,s),11.643-.191*t,1.969),(s,t)=>coords(1264+s*756,233+t*54))
    b.line('oxide',top(0,1),top(1,1),.029,7,.861)
    for(const u of [xa,xb,(xa+xb)/2]){
      b.line('iron',f(u,12.492,.126),f(u,11.61,1.942),.022,7,.772)
      b.line('ivory',f(u,11.78,.08),f(u,11.626,1.91),.024,7,.811)
    }
  }else{
    band(b,S,.471,1.391,12.589,12.997,.082)
    for(const [a,c]of openings.slice(1,3)){
      slice(b,f,a,c,9.317,10.984,-.148,1062,1691,247,264,.883)
      b.prism('timber',f,a-.035,c+.04,9.296,9.379,-.188,.11,.799)
      for(const u of [a,c])b.prism('timber',f,u-.041,u+.041,9.329,10.966,-.245,.032,.827)
      const u=(a+c)/2
      b.face('ivory',f(u-.154,10.957,.089),f(u+.152,10.957,.089),f(u+.271,11.502,.089),f(u-.261,11.502,.089),.997)
    }
    slice(b,f,5.373,6.543,9.671,10.994,.089,1323,1691,197,264,.998)
    for(const u of [.202,11.106])slice(b,f,u,u+.544,9.591,10.913,.113,1857,1691,150,266,.98)
    b.prism('iron',f,4.421,5.026,8.681,9.174,.01,.052,.509)
    b.prism('iron',f,6.674,7.36,8.629,8.933,.01,.052,.588)
  }
  for(const [a,c]of (f===W?[openings[3]]:[openings[0],openings[3]])){
    const x=(a+c)/2,spread=(c-a)/2-.245
    const top=s=>11.014+.224*Math.sin(s*Math.PI),y=f===W?9.395:9.302
    b.prism(f===W?'ivory':'foundation',f,a,c,8.246,y,-.199,.079,.772)
    b.prism('timber',f,a+.102,c-.131,y-.029,y+.052,-.203,.091,.777)
    for(const [l,r]of [[a,x-spread],[x+spread,c]])b.prism(f===W?'ivory':'foundation',f,l,r,y,11.092,-.231,.103,.934)
    slice(b,f,x-spread,x+spread,y,10.856,-.191,1391,1204,320,286,.783)
    slice(b,f,x-spread,x+spread,10.358,11.301,-.152,1062,1509,326,168,.876)
    b.prism('timber',f,x-spread,x+spread,10.329,10.394,-.195,-.103,.565)
    b.grid(f===W?'ivory':'foundation',16,2,(s,t)=>f(mix(a,c,s),mix(top(s),11.42,t),.088),null,.98)
    b.grid('ivory',16,3,(s,t)=>f(mix(a,c,s),top(s),mix(-.211,.088,t)),null,.788)
    const [X,Y,A,B]=f===W?[1260,952,532,167]:[1403,1513,604,143]
    b.grid('schnell',14,2,(s,t)=>f(x+(2*s-1)*mix((c-a)/2,(c-a)/2+.417,t),
      mix(11.098+.194*Math.sin(s*Math.PI),12.096,t),.113),(s,t)=>coords(X+A*s,Y+B*(1-t)),.989)
  }
}

const planes=[
  [frame([-472.55,-247.4],[-473.35,-232.3]),[4.15,10.43],.863],
  [frame([-473.35,-232.3],[-459.55,-232.65]),[5.252,8.434],.915],
  [frame([-459.55,-232.65],[-458.95,-247.7]),[4.666,10.708],.908],
  [frame([-458.95,-247.7],[-472.55,-247.4]),[5.542,8.518],1.134]
]
export function schnellCrown(x,z){
  if(!inBlock(x,z))return null
  let h=-Infinity
  for(const [f,centres]of planes){
    const [u,d]=point(f,x,z)
    if(d< -3.236||d>.111)continue
    for(const c of centres)if(Math.abs(u-c)<1.182)h=Math.max(h,25.126-.63*Math.abs(u-c))
  }
  if(!Number.isFinite(h)){
    const [a,d]=point(W,x,z)
    if(a>.939&&a<11.742&&d>.093&&d<2.029)h=12.69-.525*d
  }
  return Number.isFinite(h)?h:null
}
function attic(b){
  for(const [k,[f,centres,slope]]of planes.entries()){
    for(const c of centres){
      const w=k%2?.904:1.045,z=-.296
      b.prism('chartreuse',f,c-w,c+w,22.502,24.322,-2.264,z,.925)
      b.face('chartreuse',f(c-w,24.318,z),f(c+w,24.318,z),f(c,25.101,z),null,.967)
      b.grid('schnell',16,2,(s,t)=>f(c+.442*(s*2-1),22.726+t*(.769+.341*Math.sqrt(Math.max(0,1-(s*2-1)**2))),z+.013),
        (s,t)=>coords(1601+s*224,494+(1-t)*262),.733)
      for(const e of [-1,1]){
        b.prism('ivory',f,c+e*.446-.057,c+e*.446+.057,22.631,23.503,z,z+.086,.891)
        for(let y=22.745;y<24.291;y+=.231){
          const u=c+e*(w-.187)
          b.prism('ivory',f,u-.183,u+.182,y,y+.217,z,z+.049,.901)
        }
        for(const [v,r]of [[24.302,.075],[24.392,.031]]){
          b.line('ivory',f(c,v+.654,z+.066),f(c+e*(w+.096),v,z+.066),r,5,.989)
        }
        b.grid('pantiles',4,5,(s,t)=>f(c+s*e*(w+.136),25.149-.717*s,mix(z+.127,-3.102,t)),
          (s,t)=>[s*.51,t*1.401],.872)
      }
      b.prism('sash',f,c-.022,c+.022,22.706,23.802,z+.031,z+.094,.858)
      b.rail('ivory',Array.from({length:17},(_,j)=>f(c+.449*Math.cos(j*Math.PI/16),23.489+.354*Math.sin(j*Math.PI/16),z+.066)),.05,6,.938)
      b.prism('ivory',f,c-w-.081,c+w+.081,24.186,24.378,z-.067,z+.101,1.073)
    }
    const skylights=k===0?[6.416,10.232]:k===2?[4.583,8.31]:k===1?[6.82]:[6.85]
    for(const u of skylights){
      // The hip is below the dormer. The skylights lie in its plane.
      const xz=(x,t,v)=>f(x,22.62+slope*t+v,-t)
      const d=k%2===0?4.248:2.936
      const pts=[[-.401,d-.489],[.401,d-.489],[.401,d+.482],[-.401,d+.482]]
      b.face('windowBlue',...pts.map(([x,r])=>xz(u+x,r,.149)),.976)
      for(let j=0;j<4;j++){
        const [a,r]=pts[j],[c,q]=pts[(j+1)%4]
        b.line('oxide',xz(u+a,r,.143),xz(u+c,q,.143),.057,5,.882)
        b.face('oxide',xz(u+a,r,.143),xz(u+c,q,.143),xz(u+c,q,-.178),xz(u+a,r,-.178),.655)
      }
    }
  }
}
function lantern(b,f,u,y,d,r,sign=false){
  const [x,z]=f.plan(u,d)
  b.line('iron',f(u,y+.026,.053),f(u,y+.026,d),.026,6,.647)
  b.line('iron',f(u,y-.264,.049),f(u,y-.268,.123),.019,6,.819)
  b.rail('iron',[f(u,y-.291,.071),f(u,y-.278,d*.544),f(u,y-.168,d*.891),f(u,y+.071,d)],.018,6,.688)
  b.lathe('iron',x,y,z,[[.026,.04],[r*.585,.123],[r*.742,r*.724],[r*.755,r*.641]],6,.72)
  b.lathe('honey',x,y,z,[[r*.742,r*.646],[r*2.31,r*.951]],6,.968)
  b.lathe('iron',x,y,z,[[r*2.308,r*.99],[r*2.432,r*1.117],[r*2.86,r*.375],[r*3.056,r*.145],[r*3.405,.016]],6,.726)
  for(let j=0;j<6;j++){
    const a=j*Math.PI/3
    b.line('iron',[x+Math.cos(a)*r*.654,y+.739*r,z+Math.sin(a)*r*.654],[x+Math.cos(a)*r*.987,y+2.317*r,z+Math.sin(a)*r*.987],sign?.016:.012,5,.67)
  }
}
// The west awning plate shows pairs at the first and third tables.
// The chair, sitting scan and soles must share a datum on this grade.
const occupied=[[0,51],[1,21],[4,41],[5,85]]
const toe=(u,e)=>W.plan(u+e*(.073+.366),.829)
export function schnellPatrons(ground){
  return occupied.map(([j,scan])=>{
    const [u,e]=seats[j]
    const [x,z]=W.plan(u+e*.073,.829),y=ground(...toe(u,e))
    const yaw=Math.atan2(W.dx*e,W.dz*e)
    return {x,z,y,yaw,kind:1000+scan,coat:[0x242128,0x274238,null,null,0x9c3a37,0x422d27][j],
      square:null,room:null,scale:1,offset:x*3.17+z*.632,stopped:true,seated:true}
  })
}
function furniture(b,terrain){
  const at=(u,d)=>terrain(...W.plan(u,d))
  for(const u of tables){
    const y=at(u,.834)
    b.prism('oak',W,u-.369,u+.369,y+.734,y+.779,.505,1.159,.906)
    for(const d of [.542,1.122])for(const v of [-1,1]){
      b.line('oak',W(u-v*.241,y+.019,d),W(u+v*.241,y+.747,d),.034,5,.728)
    }
    b.line('iron',W(u,y+.381,.533),W(u,y+.381,1.121),.024,6)
    if(u<9){
      const [x,z]=W.plan(u+.219,.746)
      b.lathe('ivory',x,y+.778,z,[[0,.047],[.082,.055],[.094,.036]],7)
    }
  }
  for(const [j,[u,e]]of seats.entries()){
    const y=terrain(...toe(u,e)),color=[1,4,6,8].includes(j)?'chair':'timber'
    const f=frame(W.plan(u,.829-e*.23),W.plan(u,.829+e*.23))
    b.prism(color,f,.004,.456,y+.421,y+.469,-.208,.204,.874)
    for(const dx of [.044,.419]){
      b.line('iron',f(dx,y-.006,.239),f(dx,y+.46,.158),.016,6,.891)
      b.line('iron',f(dx,y-.006,-.23),f(dx,y+.456,-.159),.017,6,.888)
      b.line('iron',f(dx,y+.46,.158),f(dx,y+.953,.252),.017,6,.888)
    }
    b.grid(color,8,4,(s,t)=>f(.459*s,y+.466+t*(.496+.051*Math.sin(Math.PI*s)),.146+.084*t+.036*Math.sin(Math.PI*s)),null,.893)
  }
  for(const u of [.377,12.955]){
    const d=u<1?1.67:1.206,y=at(u,d)
    b.prism('ivory',W,u-.188,u+.188,y-.037,y+.372,d-.211,d+.204,.846)
    const [x,z]=W.plan(u,d)
    b.post('timber',x,z,.016,y+.269,y+1.168,6,.75)
    for(let i=0;i<8;i++){
      const a=i*2.41,q=x+.176*Math.cos(a),v=z+.16*Math.sin(a),h=y+1.003+i*.075
      b.line('timber',[x,y+.764,z],[q,h,v],.009,5,.641)
      b.lathe('chair',q,h,v,[[-.172,0],[-.047,.119],[.081,.104],[.162,0]],5,.515+(i%3)*.121)
    }
  }
  for(const u of [.775,4.864,7.682,13.851])lantern(b,W,u,11.147,.227,.106)
  for(const u of [.21,4.039,7.873,11.553])lantern(b,S,u,11.415,.202,.101)
  lantern(b,W,12.618,11.963,.754,.284,true)
  const [p,q]=S.plan(3.023,2.021),h=terrain(p,q)
  b.lathe('signalGreen',p,h,q,[[0,.147],[.117,.18],[.212,.131],[.516,.093],[.601,.137],[.693,.081],[.729,.096],[.806,.071],[3.63,.055],[3.72,.076],[3.86,.13],[4.021,.112],[4.205,.117],[4.267,.146],[4.341,.088],[5.567,.068],[5.735,.083],[5.869,.132],[5.938,.094],[6.104,.137],[6.188,.037]],10)
  b.rail('signalGreen',[[p,h+5.734,q],[p-.076,h+5.943,q],[p-.254,h+6.012,q],[p-.405,h+5.957,q],[p-.491,h+5.824,q]],.031,7)
  b.lathe('glassMilk',p-.491,h+5.332,q,[[0,.041],[.039,.119],[.164,.175],[.259,.184]],12,.966)
  b.lathe('signalGreen',p-.491,h+5.591,q,[[0,.265],[.081,.187],[.11,.166],[.224,.077],[.298,.05]],12)
  // The sign moved between the snowy winter plate and the terrace plate.
  // Retain the position nearest to the latter, with the tables.
  const atSign=W.plan(14.245,1.21)
  const sign=frame([atSign[0]-.267,atSign[1]+.028],[atSign[0]+.267,atSign[1]-.028])
  const [x,z]=sign.plan(sign.w*.5),y=terrain(x,z)
  b.post('zincPost',x,z,.029,y-.014,y+1.945,9,.944)
  b.line('zincPost',sign(.268,y+1.918,0),sign(.268,y+2.405,-.033),.021,7,.938)
  b.prism('sash',sign,.03,.508,y+2.122,y+2.2,.031,.039)
  for(let j=0;j<24;j++){
    const ring=(i,r,d)=>sign(.268+r*Math.cos(i*Math.PI/12),y+2.16+r*Math.sin(i*Math.PI/12),d)
    b.face('signalRed',sign(.268,y+2.16,.026),ring(j,.27,.026),ring(j+1,.27,.026))
    b.face('sash',ring(j,.27,.026),ring(j,.289,.026),ring(j+1,.289,.026),ring(j+1,.27,.026))
    b.face('zincPost',ring(j,.289,.026),ring(j,.289,.001),ring(j+1,.289,.001),ring(j+1,.289,.026))
    b.face('zincPost',sign(.268,y+2.16,.001),ring(j+1,.289,.001),ring(j,.289,.001))
  }
}
export function schnell(b,terrain){
  for(const f of [W,S]){
    upper(b,f)
    panelledGround(b,f,terrain)
    for(const edge of [0,f.w]){
      if(edge===0&&f===W)continue
      for(let j=0;j<20;j++){
        const width=j%2?.449:.205,h=8.71+j*.375
        b.prism('ivory',f,Math.max(0,edge-width),Math.min(f.w,edge+width),h,h+.356,.018,.069,.957)
      }
    }
  }
  for(const path of [corner,end]){
    rounds(b,path,8.277,22.565,-.001,'ivory',.921)
    for(let j=0;j<20;j++)rounds(b,path,8.71+j*.375,9.071+j*.375,.068,'ivory',.926)
  }
  b.prism('ivory',S,S.w-.013,S.w+1.056,8.21,22.63,-1.101,-.126,.874)
  b.prism('ivory',W,-.057,.134,8.4,22.585,-.353,.027,.85)
  b.rail('oxide',[W(.279,8.865,.192),W(.304,9.271,.169),W(.304,21.608,.169),W(.388,22.501,.348)],.074,9,.584)
  for(const y of [9.433,12.247,15.381,18.414,21.419])b.line('oxide',W(.304,y,.168),W(.304,y+.089,.17),.093,9,.692)
  attic(b)
  furniture(b,terrain)
}
