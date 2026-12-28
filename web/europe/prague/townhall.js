// Companion faces of the same building as the astronomical clock.
// Each wall follows the surveyed vertices of Prague object 80697.
import {frame,mix} from './vitus/mesh.js'

const west=frame([641.27,-47.3],[652.90,-53.25])
const red=frame([630.22,-41.19],[641.27,-47.3])
const chapel=frame([663.53,-58.18],[666.64,-59.45])
const upper=frame([654.75,-54.15],[661.53,-57.32])
const returns=[[652.90,-53.25],[652.97,-52.87],[653.47,-52.37],[654.16,-52.27],
  [654.42,-52.41],[654.85,-51.86]]
const clamp=x=>Math.max(0,Math.min(1,x))
const round=x=>Math.sqrt(Math.max(0,1-x*x))

function house(b){
  // Wire the lower and upper window courses to the same rectified
  // photo, retaining the photographed flags, plaques and door leaves.
  function surface(u,v){
    const p=u*332,q=(1-v)*416
    let relief=.054
    for(const centre of [62,144,221,309]){
      const x=Math.abs(p-centre)
      if(x>24)continue
      for(const [head,sill] of [[20,79],[130,201]]){
        if(q<head-3||q>sill+4)continue
        if(x<16&&q>head&&q<sill-6)relief=.028
        else if(x<20&&q<sill)relief=.085
        if(q>sill-6&&q<sill+3)relief=.146
      }
    }
    const door=Math.hypot(p-62,Math.max(346-q,0))
    if(door<46&&door>37&&q<415)relief=.14
    if(Math.abs(p-165)<38&&q>262&&q<380)relief=.099
    return west(u*west.w,mix(7.245,23.897,v),relief)
  }
  b.grid('wolflin',113,162,surface,null,1.09)

  // A second frontal source follows the visible carved stone only.
  // Pixel coordinates are local to the lower-right portal in q15.
  const gate=(x,y,d)=>west((515+x)*west.w/830,23.897-(432+y)*16.652/1040,d)
  function carved(nx,ny,tex){
    const y=mix(472,193,ny)
    const spread=clamp((y-195)/109)
    const w=Math.min(134,13+120*Math.sqrt(spread))
    const x=180+nx*w*1.98-w
    if(tex)return [x/315,1-y/520]
    const arch=Math.hypot(Math.abs(x-177)+31,Math.max(380-y,0))
    let d=.119
    for(const [r,t,h] of [[101,9,.084],[117,7,.083],[134,8,.11],[148,4,.088],[159,6,.092]]){
      d+=h*round((arch-r)/t)
    }
    if(arch>104)d+=.039
    return gate(x,y,d)
  }
  b.grid('wolflinGate',86,88,(x,y)=>carved(x,y,false),(x,y)=>carved(x,y,true),.985)
  b.grid('wolflinGate',23,37,(x,y)=>{
    const w=(x-.5)*2,p=184+w*clamp(1-y*.5)*23,q=mix(212,48,y)
    return gate(p,q,.159+.113*round(w))
  },(x,y)=>[(184+(x-.5)*2*clamp(1-y*.5)*23)/315,1-mix(212,48,y)/520],.989)
  for(const x of [56,304])b.grid('wolflinGate',9,22,(u,v)=>{
    return gate(x+(u-.5)*18,mix(301,185,v),.141+.11*round(u*2-1))
  },(u,v)=>[(x+(u-.5)*18)/315,1-mix(301,185,v)/520],.97)

  // The natural right edge of the adjacent ochre building is the
  // surveyed party line. Retain the original scan below the plaque.
  b.grid('councilHouse',66,58,(u,v)=>{
    const trim=round((v-.079)/.028)*.178+round((v-.489)/.021)*.125
    const crest=Math.hypot((u-.49)/.094,(v-.469)/.107)
    return red(red.w*u,mix(11.37,24.16,v),.054+trim+.169*round(crest))
  },null,1.03)
}

function clockReturn(b){
  // The corner is faceted in plan. Follow all five sides, including the
  // narrow face that joins the contiguous wall of the clock proper.
  const sections=returns.slice(1).map((point,i)=>frame(returns[i],point))
  const length=sections.reduce((w,f)=>w+f.w,0)
  let cursor=0
  for(const section of sections){
    b.grid('returnClock',4,13,(u,v)=>section(section.w*u,mix(7.238,22.384,v),.036),
      (u,v)=>[(cursor+u*section.w)/length,v],1.18)
    cursor+=section.w
  }
}

function chapelWall(b){
  b.grid('hallChapel',56,119,(u,v)=>{
    const x=Math.abs(u-.339)
    let depth=.063
    if(x<.228&&v>.32&&v<.832)depth=.038
    if(x<.208&&v>.32&&v<.785)depth=.025
    depth+=.079*round((u-.093)/.034)+.091*round((u-.686)/.035)
    depth+=.063*round((u-.358)/.016)*clamp((v-.251)/.2)*clamp((.821-v)/.13)
    depth+=.093*round((v-.326)/.012)
    return chapel(u*chapel.w,mix(13.47,23.61,v),depth)
  },null,1.04)
  b.panel('hallTablet',chapel,0,chapel.w,7.28,13.481,.053,1.19)
}

// The upper storeys are a separate IPR scan, displaced several centimetres
// from the older footprint. Retain its real masonry folds and clock recess.
function projectScans(b,meshes,header){
  const sides=new Map()
  function add(id,f,key,[x0,x1,y0,y1,near,far],[a,c,lo,hi],gain) {
    const i=header.features.findIndex(item=>item[0]===id)
    if(!sides.has(i))sides.set(i,[])
    sides.get(i).push({f,key,x0,x1,y0,y1,near,far,a,c,lo,hi,gain})
  }
  add('80697',upper,'hallTower',[-.88,upper.w+.88,24.1,48.51,-.38,.72],
    [-.89,upper.w+.89,23.11,48.59],1.14)
  const back=frame([146.35,30.25],[143.75,39.85])
  const front=frame([155.01,42.96],[157.65,33.33])
  add('81184',back,'oldTowerPlaque',[.1,back.w-.1,20.97,28.36,-1.24,.49],
    [0,back.w,21.08,28.72],1.19)
  add('81184',front,'oldTownSaints',[.04,front.w-.04,20.97,28.92,-.85,1.27],
    [0,front.w,20.981,28.86],1.23)
  add('78361',mala,'malaArcade',[-1.14,9.14,20.98,33.94,-.62,1.08],
    [-1.08,9.21,20.03,33.94],1.058)
  add('78361',malaSide,'malaSide',[-.62,malaSide.w+.62,23.89,33.92,-.85,.72],
    [-.73,malaSide.w+.69,23.97,33.99],1.064)
  for(const [name,{owners,indices,position:p}] of Object.entries(meshes)){
    if(!/^survey[0-9]+$/.test(name)||!owners)continue
    for(let i=0;i<owners.length;i++){
      const row=sides.get(owners[i])
      if(!row)continue
      for(const {f,key,x0,x1,y0,y1,near,far,a,c,lo,hi,gain} of row){
        const corners=[]
        for(let k=i*3;k<i*3+3;k++){
          const offset=3*indices[k],x=p[offset]-f.a[0],z=p[offset+2]-f.a[1]
          corners.push([x*f.dx+z*f.dz,p[offset+1],z*f.dx-x*f.dz])
        }
        const q=corners.reduce(([u,v,w],[x,y,d])=>[u+x/3,v+y/3,w+d/3],[0,0,0])
        if(q[0]<x0||q[0]>x1||q[1]<y0||q[1]>y1||q[2]<near||q[2]>far)continue
        const points=corners.map(([u,y,d])=>f(u,y,d+.035))
        const uv=corners.map(([u,y])=>[(u-a)/(c-a),(y-lo)/(hi-lo)])
        b.face(key,points[0],points[1],points[2],null,gain,uv)
      }
    }
  }
}

const mala=frame([-327.86,-85.77],[-327.77,-93.68])
const malaSide=frame([-336.99,-84.63],[-329.40,-84.54])
const judith=frame([-327.21,-65.46],[-328.06,-77.54])
const internal=frame([-328.06,-77.54],[-338.18,-76.93])
const saska=frame([-313.06,-70.86],[-327.98,-76.42])

function bridgeTowers(b){
  // Incised window, projecting sill and the two blind crenellations of
  // the east face. The lower courses were partly hidden by the statues.
  const course=(f,a,c,lo,hi,gain,period=[5.65,3.67])=>{
    b.panel('malaCourse',f,a,c,lo,hi,.043,gain,period,6,8)
  }
  b.panel('malaBase',mala,0,mala.w,6.65,13.64,.053,1.132,[4.93,4.61],9,8)
  b.panel('malaLower',mala,0,mala.w,13.56,18.13,.058,1.055,null,10,9)
  const windowEnd=5.62
  b.grid('malaWindow',62,23,(u,v)=>{
    const x=windowEnd*u,y=mix(18.02,21.011,v)
    const r=round((x-4.04)/1.146)*round((y-18.457)/.128)
    return mala(x,y,.086+.13*r)
  },(u,v)=>[u,.038+.756*v],1.16)
  b.panel('malaBand',mala,windowEnd,mala.w,18.11,21.02,.056,1.05,[2.75,2.953],4,4)
  for(const y of [12.29,18.13]){
    b.prism('malaCourse',mala,0,mala.w,y-.074,y+.117,.035,.139,.726,[2.28,2.61])
  }
  const bevel=[[-329.4,-84.54],[-328.81,-84.08],[-328.03,-84.12],
    [-327.51,-84.7],[-327.54,-85.48],[-327.86,-85.77]]
  for(let i=1;i<bevel.length;i++){
    const f=frame(bevel[i-1],bevel[i])
    b.panel('malaBase',f,0,f.w,7.29,17.997,.046,1.073,[4.93,4.61],2,11)
    b.panel('malaBand',f,0,f.w,18.11,21.02,.039,1.045,[2.74,2.952])
    b.prism('malaCourse',f,0,f.w,18.03,18.22,.035,.131,.709,[2.28,2.61])
  }
  course(malaSide,0,malaSide.w,7.07,18.07,.854)
  b.grid('malaDoor',34,32,(u,v)=>malaSide(2.19+u*3.22,mix(7.192,12.12,v),.072),null,1.458)
  b.panel('judithCourse',internal,0,internal.w,6.91,15.21,.037,.915,[2.533,2.029],10,12)
  b.panel('judithCourse',judith,3.89,judith.w,6.91,17.393,.041,.981,[2.533,2.029],13,12)
  // Lower tower roof and the adjacent pitched roof were digitised
  // separately. Omit the roof silhouette from the façade photograph.
  b.grid('judith',101,61,(u,v)=>{
    const x=3.829+(judith.w-3.829)*u
    const low=u<.44?17.395:mix(17.395,15.867,(u-.44)/.56)
    const y=mix(low,22.499,v)
    const profile=round((u-.341)/.102)+round((u-.755)/.107)
    const d=.061+profile*(.104*round((y-19.16)/.088)+.178*round((y-21.06)/.119))
    return judith(x,y,d)
  },(u,v,p)=>[u,(p[1]-15.49)/7.01],1.101)
  customs(b)
}

function customs(b){
  // Mostecká 56/1, prior to entering the Lesser Town gate. The TIN falls
  // by 60 cm across this 15.92 m façade. Y of the eaves is constant.
  const east=frame([-313.45,-63.72],[-313.06,-70.86])
  b.panel('saskaStone',east,0,east.w,6.744,9.342,.053,1.03,[1.08,3.15],8,4)
  b.grid('saskaSide',76,69,(u,v)=>{
    let d=.061
    for(const x0 of [.414,.767]){
      const x=Math.abs(u-x0)
      const r=Math.hypot(x,Math.max(.653-v,0)*.733)
      if(v>.553)d+=round((r-.087)/.018)*.067
      d+=round(x/.119)*round((v-.55)/.034)*.119
    }
    return east(east.w*u,mix(9.28,14.23,v),d)
  },null,1.079)
  function wall(x,y,d){
    const t=x/960
    const grade=mix(8.182,7.531,t)
    return saska(saska.w*t,mix(14.232,grade,y/393),d)
  }
  const upper=[[104,38],[289,36],[475,35],[655,34],[821,33]]
  const lower=[[100,58],[291,56],[655,54],[821,50]]
  b.grid('saskaWindows',261,111,(u,v)=>{
    const x=960*u,y=393*(1-v)
    const Y=y+x*.015
    let d=.063+.08*round((Y-211)/4.8)+.095*round((Y-15)/5.5)
    for(const [center,w] of upper){
      const l=Math.abs(x-center)
      if(l>w+17||Y>166||Y<29)continue
      const r=Math.hypot(l,Math.max(0,80-Y))
      d+=round((r-w)/6.2)*.061
      d+=round((Y-154)/4.65)*round(l/(w+13))*.188
      if(r<w-5&&Y<149)d-=.026
    }
    for(const [center,w] of lower){
      const l=Math.abs(x-center)
      if(l>w+15||Y<251)continue
      d+=round((Math.hypot(l,Math.max(0,310-Y))-w)/5.4)*.063
    }
    return wall(x,y,d)
  },null,1.087)
  // The original sandstone door frame surrounds the bookshop portal.
  // Its keystone, fanlight and two rosettes are from the frontal h8.
  b.grid('saskaDoor',77,117,(u,v)=>{
    const x=2*u-1
    const arch=Math.hypot(x,Math.max(0,v-.51)*2.53)
    let d=.115+(arch>.571?.084:.006)
    d+=round((arch-.589)/.065)*.044+.033*round((v-.958)/.044)
    for(const offset of [-.25,.25]){
      d+=.038*round(Math.hypot((x-offset)/.129,(v-.393)/.076))
    }
    return wall(mix(405,536,u),mix(387,226,v),d)
  },null,.943)
}

export function townHall(b,meshes,header) {
  house(b)
  clockReturn(b)
  chapelWall(b)
  projectScans(b,meshes,header)
  bridgeTowers(b)
}
