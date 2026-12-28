// The castle palace bends twice along the court. Every tile patch follows
// its own eave. Keep the full slopes, valleys and stack footprints from
// the original survey. The older mesh has no western dormers or flues.
import {RepeatWrapping} from 'three'
import {frame,mix} from './mesh.js'
import pitches from './royal/roof.json'

export const faces=[
  frame([-834.5,-401.45],[-864.45,-475.8]),
  frame([-790.05,-376.95],[-814.85,-373.1]),
  frame([-825.55,-381.5],[-834.5,-401.45]),
  frame([-814.85,-373.1],[-816.5,-380.35]),
  frame([-818.65,-383.75],[-825.55,-381.5]),
  frame([-773.05,-391.95],[-790.05,-376.95]),
  frame([-740.45,-428.70],[-773.05,-391.95]),
]
const pitchAxis={west:0,westRear:0,south:1,short:2,corner:4,tail:5,wing:6,low:6,lowRear:6}
const groupByCentroid=new Map(Object.entries(pitches).flatMap(([key,tris])=>
  tris.map(vertices=>[vertices.join(','),key])))
const positionIn=(f,x,z)=>{
  const a=x-f.a[0],b=z-f.a[1]
  return [a*f.dx+b*f.dz,b*f.dx-a*f.dz]
}

// Coordinates [along axis, height, depth] and top apertures from
// Q105/Q37. Y19 shows metal flashings on the caps above the splay.
// The two small stacks at the bend are absent from the early LoD2.
const stacks=[
  [6,11.74,96.03,-5.36,1.25,2.34],
  [6,16.82,96.03,-5.16,1.09,2],
  [6,25.42,98.14,-4.58,1.75,.99],
  [6,33.46,98.08,-4.51,1.56,1.10],
  [6,33.58,98.38,-11.81,1.20,2.24],
  [6,43.16,98.38,-5.63,1.12,2.57],
  [5,.38,98.35,-7.09,1.37,3.34],
  [5,18.31,99.1,-6.48,1.68,3],
  [1,3.29,98.03,-7.05,1.27,2.24],
  [1,6.31,98.07,-9.34,1.35,1.83],
  [1,14.8,98.02,-8.58,1.19,2.91],
  [1,39.51,99.36,-6.595,1.89,1.79],
]
const centres=stacks.map(([i,x,y,z])=>faces[i](x,y,z))
function stackIndex(tri){
  const high=Math.max(...tri.map(p=>p[1]))
  return high<=96?-1:centres.findIndex(([x,y,z])=>Math.abs(y-high)<.02&&
    tri.every(q=>(q[0]-x)**2+(q[2]-z)**2<4.23))
}
const cache=new WeakMap()
export function maskRoyalRoof(meshes,owner){
  if(cache.has(meshes))return cache.get(meshes)
  const deck=[]
  cache.set(meshes,deck)
  for(const key of ['roofs','wall7']){
    const mesh=meshes[key]
    if(!mesh?.owners?.includes(owner))continue
    const {indices,position,owners}=mesh
    const mask=mesh.superseded??=new Uint8Array(owners.length)
    for(let i=0;i<owners.length;i++){
      if(owners[i]!==owner)continue
      const tri=[0,1,2].map(j=>{
        const k=3*indices[3*i+j]
        return [position[k],position[k+1],position[k+2]]
      })
      const stack=stackIndex(tri)
      if(stack!==-1&&(key==='wall7'||tri.every(q=>Math.abs(q[1]-stacks[stack][2])<.02))){
        deck.push({name:key==='wall7'?'flue':'cap',tri,stack})
        mask[i]=1
        continue
      }
      if(key==='wall7')continue
      const signature=[20,100,20].map((s,k)=>Math.round(s*(tri[0][k]+tri[1][k]+tri[2][k]))).join(',')
      const name=groupByCentroid.get(signature)
      if(!name)continue
      const f=faces[pitchAxis[name]]
      const plane=tri.map(([x,y,z])=>[...positionIn(f,x,z),y])
      deck.push({name,tri,plane})
      mask[i]=1
    }
  }
  return deck
}
function topAt(deck,k,u,d){
  const [x,z]=faces[k].plan(u,d)
  let top=-1
  for(const {tri:[a,c,e],name} of deck){
    if(name==='flue'||name==='cap')continue
    const x1=c[0]-a[0],z1=c[2]-a[2],x2=e[0]-a[0],z2=e[2]-a[2]
    const det=x1*z2-x2*z1
    if(Math.abs(det)<1e-6)continue
    const p=((x-a[0])*z2-(z-a[2])*x2)/det
    const q=((z-a[2])*x1-(x-a[0])*z1)/det
    if(p>=-.0001&&q>=-.0001&&p+q<=1.0001)top=Math.max(top,a[1]+p*(c[1]-a[1])+q*(e[1]-a[1]))
  }
  return top
}

// Thin projections of the low, single-pitch roof lights. The white
// reveals and zinc head are visible from the courtyard in Y25.
function tiledWindow(b,deck,k,u,d,direction=1,length=3.74,width=1.45) {
  const a=topAt(deck,k,u,d),end=d-direction*length
  const roof=topAt(deck,k,u,end)
  if(a<90||roof<90)return
  const f=faces[k],w=width*.5,y=a+1.089,r=roof+.073
  const front=(x,h,delta=0)=>f(x,h,d+delta*direction)
  const back=(x,h=0)=>f(x,r+h,end)
  for(const s of [-1,1]){
    const x=u+s*w
    b.face('plaster',front(x,a-.21),front(x,y),back(x),back(x,-.37),s<0?.59:.71)
    b.line('roofLead',front(x,a-.065,.045),back(x,-.036),.054,5,.46)
    b.face('iron',front(x,a+.083),back(x,.026),back(x+s*.111,.026),front(x+s*.111,a+.083),.73)
    b.line('iron',front(x,a-.018,.046),front(x,y-.033,.045),.026,5)
  }
  b.prism('roofLead',f,u-w-.09,u+w+.09,a-.052,a+.071,d-.134,d+.134)
  b.grid('courtDormer',1,1,(t,v)=>front(mix(u-w,u+w,t),mix(y,a+.046,v)),null,.88)
  b.prism('iron',f,u-w-.054,u+w+.054,y-.083,y+.027,d-.142,d+.142)
  const l=u-w-.09,h=u+w+.09
  const uv=[[0,0],[(h-l)/1.388,0],[(h-l)/1.388,length/3.38],[0,length/3.38]]
  b.face('courtTile',front(l,y,.19),front(h,y,.19),back(h),back(l),direction>0?1.07:.83,uv)
  b.line('iron',front(l,y,.19),back(l),.037,5,.572)
  b.line('iron',front(h,y,.19),back(h),.037,5,.572)
  b.line('iron',front(l,y,.19),front(h,y,.19),.044,6,.636)
}
function oval(b,deck,k,u,d){
  const a=topAt(deck,k,u,d),f=faces[k]
  if(a<90)return
  const w=.577,y=a+.798
  const rect=(x,h,depth=0)=>f(x,h,d+depth)
  b.grid('courtEye',1,1,(t,v)=>rect(u+mix(-w,w,t),mix(y,a,v)),null,.916)
  b.prism('roofLead',f,u-w-.084,u+w+.084,a-.048,a+.058,d-.157,d+.144)
  for(const s of [-1,1]){
    const x=u+s*w,far=rect(x,a+1.024,-1.162)
    b.face('roofLead',rect(x,a-.22),rect(x,y-.1),far,rect(x,a+.73,-1.162),.54)
    b.face('roofLead',rect(x+.107*s,y-.075,.154),rect(u,y+.157,.154),
      rect(u,y+.536,-1.626),far,[.743,1.29,1.236])
    b.line('iron',rect(x+.107*s,y-.075,.154),rect(u,y+.157,.154),.041,6)
    b.line('roofLead',rect(x,a,.095),far,.036,5)
  }
}
// The survey contains an L-shaped plan at both 16.82 and 25.42.
// Use its actual top pieces and return edges so the metal collars do
// not bridge the concave corners. The photographs show the flashing
// following a slanted cut exactly where each shaft enters its roof.
function chimney(b,{tri,name,stack}){
  const [k,u,h,d,w,depth]=stacks[stack],f=faces[k]
  if(name==='cap'){
    b.face('roofLead',...tri,null,[1.49,1.424,1.32])
    return
  }
  const axes=tri.map(([x,y,z])=>[...positionIn(f,x,z),y])
  const range=i=>Math.max(...axes.map(p=>p[i]))-Math.min(...axes.map(p=>p[i]))
  const across=range(0)>range(1)
  const uv=axes.map(([x,z,y])=>[.5+.72*(across?(x-u)/w:(z-d)/depth),.027+(h-y)/5.198])
  b.face('courtPlaster',...tri,null,across?[1.01,1.06,1.07]:[.516,.615,.728],uv)
  const top=tri.filter(p=>p[1]>h-.03)
  const edge=top.length===2?top:tri.filter(p=>p[1]<=h-.03)
  if(edge.length!==2)return
  const [[x,y,z],[x1,y1,z1]]=edge
  if(Math.hypot(x1-x,z1-z)<.054)return
  const wall=frame([x,z],[x1,z1])
  if(top.length===2){
    b.prism('courtPlaster',wall,-.021,wall.w+.021,h-.237,h-.135,-.037,.037,.902)
    b.prism('roofLead',wall,-.056,wall.w+.056,h-.135,h-.056,-.069,.069,.692)
    b.prism('roofLead',wall,-.042,wall.w+.042,h-.056,h+.001,-.042,.042,1.392)
  }else{
    for(const dir of [-1,1]){
      const a=dir*.024,c=dir*.105
      b.face('iron',wall(0,y-.078,a),wall(wall.w,y1-.078,a),wall(wall.w,y1+.215,a),wall(0,y+.215,a),.738)
      b.face('iron',wall(0,y+.074,a),wall(wall.w,y1+.074,a),wall(wall.w,y1+.074,c),wall(0,y+.074,c),.819)
    }
  }
}
function openings(b){
  // Q37/Q105 show three separate black openings at the angle of
  // the main shaft, two on its right-hand neighbour and a white
  // plated cover on the short stack by the red and grey valley.
  const holes=[[[.02,.58],[.02,-.56]],[],[[-.314,-.692],[-.396,.103],[.511,.093]],
    [[-.338,-.069],[.384,.056]],[[.066,-.494],[-.096,.461]],
    [[-.092,.853],[0,.057],[.112,-.784]]]
  for(const [i,set]of holes.entries()){
    const [k,u,h,d]=stacks[i],f=faces[k]
    for(const [du,dd]of set){
      const [x,z]=f.plan(u+du,d+dd)
      b.post('iron',x,z,.196,h-.004,h+.027,12,.354)
    }
  }
}
function coping(b,f,u,h,d,width,depth){
  const a=width/2,c=depth/2
  b.prism('plaster',f,u-a-.044,u+a+.044,h-.269,h-.096,d-c-.057,d+c+.057,1.09)
  b.prism('roofLead',f,u-a-.083,u+a+.083,h-.096,h+.042,d-c-.068,d+c+.068,.84)
}

// Measured by vitus_royal_ipr.py. Top faces are bright in the aerial
// view. Y25 shows an open, dark louvred edge below the metal cover.
const covers=[
  [-1.05,-7.69,1.8,1.08,97.37],[2.66,-12.81,2.72,1.2,97.42],
  [6.02,-8.04,2.84,1.28,97.61],[12.26,-13.32,2.92,1.28,97.61],
  [15.5,-8.71,3,1.04,97.54],[22.23,-13.92,1.52,1.04,97.37],
  [24.87,-9.01,1.48,.96,97.47],[31.87,-9.43,2.12,1,97.58],
  [32.02,-14.44,1.84,1.12,97.64],[37.16,-14.52,1.84,1.08,97.71],
  [40.46,-9.43,2.04,1.12,97.65],[44.6,-14.5,2.12,1.08,97.65],
  [49.96,-9.32,2.04,1.12,97.58],[53.38,-14.46,2.24,1.04,97.69],
  [59.33,-9.43,1.92,1.04,97.64],[64.21,-14.32,2.48,1.16,97.71],
  [64.25,-9.5,2.32,1.32,97.6],[69.88,-9.57,2.36,1.28,97.64],
  [69.89,-14.4,2.28,1.12,97.77],[79.42,-13.92,2.44,1.24,97.8],
  [79.46,-9.16,2.64,1.12,97.77],
]
function vents(b,deck){
  const f=faces[0]
  for(const [u,d,width,depth,y]of covers){
    const w=width*.5,h=depth*.5
    const l=u-w+.084,r=u+w-.084,a=d-h+.054,c=d+h-.054
    b.prism('courtPlaster',f,l,r,y-3.838,y-.424,a,c,[.936,.924,.973])
    b.prism('iron',f,l,r,y-.424,y-.08,a,c,.75)
    for(const delta of [.171,.282,.393])
      b.prism('iron',f,l-.026,r+.026,y-delta-.021,y-delta+.021,a-.047,c+.047,1.66)
    b.prism('roofLead',f,u-w,u+w,y-.087,y,d-h,d+h,1.387)
  }
  openings(b)
  // K2 ridge. The cap is at [563,492] on Q114, the shaft projects
  // onto [578,324] in the 4 cm K2 plan. I3S smooths the tip away.
  const turn=faces[2],x=19.141,z=-10.072,h=99.657
  b.prism('courtPlaster',turn,x-.459,x+.459,h-3.054,h-.179,z-.452,z+.452,.965)
  b.prism('iron',turn,x-.328,x-.108,h-.888,h-.463,z+.431,z+.468,.663)
  coping(b,turn,x,h,z,.96,.96)
  for(const [u,h,d,w,c] of [[29.477,98.035,-7.089,.975,1],[33.114,98.04,-3.65,3.225,1.225]]){
    b.prism('plaster',faces[1],u-w/2,u+w/2,h-5.77,h-.174,d-c/2,d+c/2,.93)
    coping(b,faces[1],u,h,d,w,c)
  }
  // Three narrow pipe bases at pixels [990,242], [928,127] and
  // [957,120] in Q37. Q105 confirms the lower pipe between windows.
  for(const [u,d,h]of [[36.24,-3.876,.692],[35.5,-8.594,.557],[36.98,-8.607,.839]]){
    const y=topAt(deck,6,u,d)
    if(y<90)continue
    b.lathe('iron',...faces[6](u,y,d),[[-.14,.138],[.041,.138],[.114,.081],[h,.081]],8)
    b.lathe('roofLead',...faces[6](u,y+h,d),[[0,.127],[.084,.127],[.116,0]],8,1.41)
  }
  for(const u of [.2,9.52,18.36,28.2,38.28,47.12,57.,66.92,76.56])
    tiledWindow(b,deck,0,u,u<28?-3.412:-3.673,1,u<18?3.269:4.082)
  for(const u of [17.72,29.32,39.52,50.84,61.76,72.52])
    tiledWindow(b,deck,0,u,u<25?-18.839:-20.326,-1,3.766)
  for(const u of [3.884,13.08])tiledWindow(b,deck,2,u,-3.512)
  for(const u of [2.492,9.738])tiledWindow(b,deck,6,u,-2.245,1,1.998,1.07)
  for(const [k,u,d] of [[6,27.79,-2.11],[6,37.669,-2.007],[6,47.92,-1.86],
    [5,7.48,-1.89],[5,16.84,-1.73],[1,4.91,-2.43],[1,12.94,-2.23],[1,21.89,-2.14]])
    oval(b,deck,k,u,d)
}
// Rows of lights are roof fittings. No light source is inserted in
// the city illumination map by this module.
function lights(b,deck,k,u,d,count,width){
  const f=faces[k],base=topAt(deck,k,u,d),y=base+.617
  if(base<90)return
  const l=u-width*.5,h=u+width*.5
  b.prism('iron',f,l,h,y-.074,y+.072,d-.49,d+.168)
  for(const x of [l,h,u])b.line('iron',f(x,base-.994,d),f(x,y+.577,d),.032,5)
  b.line('iron',f(l,y+.627,d-.074),f(h,y+.627,d-.074),.021,5)
  for(let i=0;i<count;i++){
    const x=mix(l+.28,h-.28,i/(count-1))
    const p=f(x,y+.386,d+.093)
    b.line('iron',f(x,y,d),p,.037,5)
    b.line('iron',p,f(x,y+.24,d-.22),.227,10)
    b.line('roofLead',p,f(x,y+.428,d+.195),.221,10,2.21)
    for(let j=0;j<10;j++){
      const rt=t=>f(x+.207*Math.cos(t*.2*Math.PI),y+.427+.186*Math.sin(t*.2*Math.PI),d+.196-.082*Math.sin(t*.2*Math.PI))
      b.face('roofLead',rt(j),rt(j+1),f(x,y+.411,d+.169),null,j<4?1.86:2.44)
    }
  }
}

export function royalRoof(b,maps,meshes,owner){
  const deck=maskRoyalRoof(meshes,owner)
  if(!deck.length)return
  for(const k of ['courtTile','courtSlate','courtTerrace']){
    maps[k].wrapS=maps[k].wrapT=RepeatWrapping
    maps[k].needsUpdate=true
  }
  for(const entry of deck){
    const {name,tri,plane}=entry
    if(!plane){
      chimney(b,entry)
      continue
    }
    const red=['west','westRear','short','low','lowRear'].includes(name)
    const reverse=name==='westRear'||name==='lowRear'
    const step=red?1.388:4.37
    const pitch=red?4.212:3.078
    // Measure slope distance, not the orthographic footprint. Edges
    // between the two irregular courses share the measured roof valley.
    const slope=name==='westRear'?.65:name==='west'?.67:name==='tail'?.922:.79
    const uv=plane.map(([u,d,y])=>[u/step,
      ((reverse?-d:d)-(y-90.08)*slope)/Math.hypot(1,slope)/pitch])
    b.face(red?'courtTile':'courtSlate',...tri,null,
      red?(reverse?.757:name==='west'?.792:name==='short'?.918:1.152):[.655,.59,.541],uv)
  }
  vents(b,deck)
  for(const q of [[0,23.81,-2.33,4,4.45],[0,62.62,-2.25,6,6.27],[6,6.344,-1.987,2,2.968],
    [6,22.78,-1.55,6,6.122],[5,17.3,-1.37,9,6.222],[1,17.512,-1.753,4,3.88]])lights(b,deck,...q)
  for(const [a,c]of [
    [[-750.65,90.08,-417.25],[-750.15,94.5,-408.75]],[[-750.15,94.5,-408.75],[-749.95,97.67,-402.85]],
    [[-773.05,90.08,-391.95],[-767.4,97.6,-385.9]],[[-790.05,90.08,-376.95],[-791.55,97.67,-365.55]],
    [[-795.8,90.08,-375.4],[-798.85,92.61,-373.3]],[[-802.15,90.08,-374.75],[-798.85,92.61,-373.3]],
    [[-797.15,90.08,-376.6],[-798.85,92.61,-373.3]],[[-801.1,90.08,-376.15],[-798.85,92.61,-373.3]],
    [[-814.85,90.08,-373.1],[-822.8,95.74,-374.4]],[[-818.65,90.08,-383.75],[-822.8,95.74,-374.4]],
  ])b.line('roofLead',a,c,.121,8,1.21)
}
