// Piazza delle Cinque Lune. Ground plans, street and door anchors in blocks.json
// and piazzas.json come from OSM. Vertical dimensions follow the photos in
// navona_sources.json and are estimates. In particular the passage is on
// layer 0, underneath 125988189 on layer 1.
import { PI, tex, cream, ivory, frame } from './stonework.js'
import { front, sides, run, cornice, envelope } from './urban.js'
import { navonaBlock } from './navona-roofs.js'
import squares from './piazzas.json'
import { hip } from './rome-roofs.js'

const ochre=0xc7a889, pale=0xd7c2a5, travertine=0xc8b9a5
const pair=[-1,1],darkIron=0x413937
const opening=4.56
// The closest walls on the three survey lines are 2.016, 1.981 and
// 1.990 m away. Reserve only the central band. This lets an oblique
// lintel and two projecting balconies clear the coarser overhead grid.
const street=(id,before,after,radius)=>{
  const {line:[[a,b],[c,d]]}=squares.agnese.ways.find(w=>w.id==='way/'+id)
  const length=Math.hypot(c-a,d-b)
  const dx=(c-a)/length,dz=(d-b)/length
  return (x,z)=>{
    const u=x-a,v=z-b,t=u*dx+v*dz
    return t>=-before&&t<=length+after&&Math.abs(u*dz-v*dx)<radius
  }
}
const tunnel=street(31981718,2.82,1.72,1.56)
const lane=street(125988147,1.64,.68,1.46)
const agonale=street(208980090,0,0,1.44)
export function underPassetto(x,z){
  if(x< -69||x> -41||z<141||z>173)return false
  const u=x+55.28,v=z-152.13
  if(u*u+v*v<2.55&&Math.abs(.6031*u+.7977*v)>1.205)return false
  return tunnel(x,z)||lane(x,z)||agonale(x,z)
}

function windowFrame(b,far,z,y,w,h,white=false){
  b.wall(-.064,y,z,w,h,white?0x555753:0x443b31)
  if(far)return
  const tint=white?cream:travertine
  frame(b,-.049,y-.114,z,w+.266,h+.23,.137,.099,tint)
  b.box(-.115,y-.121,z,.232,.091,w+.377,tint)
  b.close(()=>{
    const m=white?ivory:0x806b56
    b.box(-.086,y+h*.5,z,.045,h,.061,m)
    if(h>1.47)b.box(-.087,y+h*.702,z,.044,.051,w,m)
  },2)
}

// The even-numbered frontage is on 220589075, across Via Agonale. The four
// arches, numbers 2 to 8 and the street plaque are rectified as one strip.
function evenSide(b,far){
  front(b,[-40.04,142.8],[-41.2,172.5],w=>{
    const width=8.70,mid=(width-w)/2,storey=4.293
    b.wall(-.042,.111,mid,width,storey,tex('agonale'),.998)
    b.wall(-.028,.087,0,w,14.884,0xe0b79d)
    if(!far)run(width,4,(p,s)=>{
      const z=mid+p-.032
      b.ring(-.057,2.695,z,.845,.713,.105,.096,cream,15,0,PI)
      for(const side of pair)b.box(-.099,1.356,z+side*.798,.11,2.554,.09,cream)
      b.box(-.128,.106,z,.282,.149,1.838,travertine)
      b.box(-.087,1.98,z,.081,.084,1.53,0x5d514a)
    },0)
    // Only the later two entrance nodes are present in this OSM survey.
    for(const dist of [17.711,22.758]){
      const z=dist-w/2
      b.wall(-.059,.111,z,2.529,3.579,tex('nav76Gate'))
      if(!far)frame(b,-.046,.041,z,2.918,3.819,.143,.116,ivory)
    }
    // Side rows use the shuttered upper openings on this same building,
    // with the axes over the first four windows fixed by the street view.
    run(w,12,z=>{
      for(const [y,h]of [[4.83,1.716],[8.201,1.879],[11.839,1.52]]){
        b.wall(-.046,y,z,1.206,h,tex('navCorsiaNew',0xffffff,([,k,q])=>
          [.837+.041*(q-z),.14+.119*(k-y)/h]))
        if(far)continue
        frame(b,-.048,y-.089,z,1.381,h+.185,.084,.089,ivory)
        for(const side of pair){
          b.box(-.096,y+h/2,z+side*.981,.114,h,.535,0x4b3936)
          b.close(()=>run(h-.086,Math.round(h/.136),p=>
            b.box(-.151,y+h/2+p,z+side*.981,.043,.038,.476,0x644f4b)),2)
        }
      }
    },0)
    for(const y of [4.421,7.968,11.574,14.781])cornice(b,w,y,.18,.122,cream)
  })
}

// Ashlar base, paired pilasters and white framed windows on the three-bay
// Piazza delle Cinque Lune elevation. The north door at 33 is flanked by
// two wider shops. Other returns are less well photographed.
function base(b,far,w){
  b.wall(-.018,.029,0,w,4.871,travertine)
  if(far)return
  b.close(()=>{
    for(let j=0;j<9;j++){
      const y=.277+j*.491
      b.box(-.041,y,0,.081,.452,w-.02,0xc6b9a8)
      const n=Math.round(w/1.394),d=w/n
      for(let k=.5+(j%2)/2;k<n;k++)b.box(-.083,y,(k-n*.5)*d,.018,.461,.025,0x978979)
    }
  },2)
  cornice(b,w,4.709,.247,.344,ivory)
  cornice(b,w,.177,.181,.266,0xa29485)
}
function store(b,z,w,far,door=false){
  const h=door?3.795:3.368
  b.wall(-.109,.071,z,w,h,door?0x474441:0x464848)
  if(far)return
  const frameWidth=door?.313:.137
  frame(b,-.095,.018,z,w+2*frameWidth,h+frameWidth,frameWidth,.128,door?cream:0x8e8172)
  b.box(-.176,.079,z,.373,.141,w+.373,ivory)
  b.close(()=>{
    b.box(-.119,2.733,z,.044,.072,w,0x282920)
    for(const side of pair){
      b.box(-.123,1.394,z+side*w*.226,.043,2.583,.061,0x2e302d)
      if(door)continue
      for(let i=0;i<2;i++)b.beam([-.251,3.411,z+side*(w*.5-i*.37)],
        [-.248,4.494,z+side*(w*.5+.459-i*.37)],.046,0x837a6b)
    }
    b.box(-.161,3.13,z,.169,.413,w+.085,door?0x787064:0x544b40)
  },2)
}
function piazza(b,w,far,doors,shift=false){
  base(b,far,w)
  for(const [distance,width,door] of doors)store(b,distance-w*.5,width,far,door)
  run(w,doors.length,(z,d)=>{
    for(const [y,h]of [[6.037,2.565],[10.54,2.181],[14.655,1.527]])
      windowFrame(b,far,z,y,1.323,h,true)
    if(far)return
    for(const s of pair){
      const p=z+s*(d*.5-.576)
      b.box(-.075,10.987,p,.153,11.76,.953,ochre)
      for(const y of [5.127,6.017,9.77,16.597])
        b.box(-.138,y,p,.263,.176,1.045,ivory)
    }
    b.box(-.166,8.963,z,.29,.172,2.067,cream)
  },shift?.272:.081)
  for(const y of [6.011,9.741,16.556,17.194])
    cornice(b,w,y,y>16?.303:.193,.199,pale)
}

// Fiat 500e, August 2022. The visible walls are three separate planes.
// The right angle between the return and the upper bay of 125988189
// remains legible from the fountain. Do not stretch the corner across it.
const frieze=(lo,hi,z,width,y,h)=>tex('cinqueLune',0xffffff,([,k,p])=>
  [(lo+(hi-lo)*(.5+(p-z)/width))/1474,(k-y)/h])
function corner(b,far,centre,width,lo,hi){
  const y=3.279,h=13.966
  b.wall(-.052,y,centre,width,h,frieze(lo,hi,centre,width,y,h),1.21)
  if(far)return
  for(const s of [6.978,14.46,17.21])
    b.box(-.114,s,centre,.237,.129,width,travertine)
  const axes=lo===0?[.13,.471,.804]:[lo===300?.512:.386]
  for(const u of axes){
    const z=centre+(u-.5)*width,d=lo===0?width*.163:width*.402
    for(const v of [7.255,10.617])b.box(-.107,v,z,.205,.101,d+.253,ivory)
    if(lo!==0||u>.75)b.ring(-.052,15.591,z,d*.456,.697,.085,.067,pale,13,0,PI)
  }
}

function passetto(b,far,w,balcony){
  // Sailko, 2017, left-hand edge of n35-hi. The central French window,
  // balcony and arched window are on the same axis as the covered footway.
  const z=.532,half=1.286,spring=2.512,rise=1.136
  const point=a=>[-.028,spring+rise*Math.sin(a),z+half*Math.cos(a)]
  const n=far?8:24,depth=.623
  for(const s of pair){
    const width=w/2-s*z-half
    const p=z+s*(half+width/2)
    b.box(depth/2-.014,opening/2-.115,p,depth+.036,opening+.232,width+.021,ochre)
    if(far)continue
    const q=z+s*(half+.089)
    b.box(-.104,spring/2,q,.169,spring,.187,travertine)
    b.box(-.125,spring-.042,q,.244,.149,.327,pale)
    b.box(-.133,.194,q,.262,.389,.286,travertine)
    // The left wall has a drainpipe, and the arch is recessed into a
    // rectangular field behind the upper cornice.
    b.box(-.055,3.381,z+s*1.76,.059,1.734,.065,0x866f58)
  }
  for(let i=0;i<n;i++){
    const a=point(i*PI/n),c=point((i+1)*PI/n)
    b.surface([a,c,[a[0],opening,c[2]],[a[0],opening,a[2]]],ochre)
    b.surface([a,c,[depth,c[1],c[2]],[depth,a[1],a[2]]],0x827463)
  }
  b.ring(-.035,spring,z,half+.123,rise+.133,.119,.128,travertine,n,0,PI)
  b.wall(-.059,opening,z-.524,w,17.28-opening,frieze(802,1090,0,w,opening,17.28-opening),1.083)
  if(far)return
  b.box(-.061,4.243,z,.066,.075,3.58,0x946e51)
  for(const y of [5.692,13.864,17.158])cornice(b,w,y,.202,.15,pale)
  balcony(b,z,3.042,opening-.045,.729,far)
  b.cylinder(-.071,-w/2+.114,.208,17.211,.071,0x584538,9)
  b.box(-.11,9.405,z,.192,.102,1.715,ivory)
  b.ring(-.073,15.229,z,.586,.635,.109,.108,ivory,16,0,PI)
  b.close(()=>{
    for(const side of pair)b.box(-.126,5.963,z+side*.632,.119,3.191,.128,cream)
    for(let i=-1;i<=1;i++)b.box(-.109,10.339,z+i*.615,.099,1.379,.077,ivory)
    b.box(-.127,7.595,z,.206,.119,1.618,cream)
  },2)
}

// The changing angle of the end house can obscure part of the twin
// windows at Piazza Navona 58. Locate the door from the survey node
// and the junction between the two colours from n35-hi and npN_3.
function number58(b,far,balcony){
  const wall=0xab7156,stone=0xc48d67
  front(b,[-49.25,143.48],[-52.81,128.36],w=>{
    const extent=12.03,mid=(extent-w)/2
    const z=u=>mid+extent*(u/584-.5),y=v=>19.61-v*(19.61-.069)/873
    b.wall(-.088,.069,mid,extent,19.541,tex('palazzo58'),1.143)
    const other=w-extent
    b.wall(-.055,.088,extent*.5,other,19.525,0xd2a980)
    for(const v of [54,313,477,526])b.box(-.127,y(v),mid,.194,.136,extent,stone)
    // Smooth ochre return adjoining the school, visible to the right
    // of the red end bay on the 2017 photograph.
    for(const [v,h]of [[153,1.58],[303,1.628],[476,2.18]]){
      windowFrame(b,far,extent*.5,y(v),1.263,h)
    }
    if(far)return
    cornice(b,w,19.554,.344,.181,pale)
    balcony(b,z(501),2.239,y(520),.612,false)
    for(const [u,width]of [[110,2.043],[501,2.073]]){
      const at=z(u)
      frame(b,-.098,.084,at,width+.229,3.132,.112,.108,0xd2ac88)
      b.box(-.137,.118,at,.261,.113,width+.217,ivory)
      if(u===501)b.box(-.133,2.386,at,.073,.091,width,0x503d36)
      else b.close(()=>run(2.949,23,r=>b.box(-.112,1.618+r,at,.053,.036,width-.116,0x88644f)),2)
    }
    for(const u of [112,219,323]){
      const p=z(u)
      b.box(-.147,y(339),p,.26,.155,1.821,stone)
      b.ring(-.087,y(396),p,.61,.638,.088,.127,stone,16,0,PI)
      for(const v of [166,310,477,632])b.box(-.141,y(v),p,.227,.072,1.297,pale)
      if(u>300)continue
      b.box(-.119,y(433),p+1.088,.131,3.842,.194,wall)
    }
    for(const i of [471,528])for(const v of [168,310,632])b.box(-.12,y(v),z(i),.161,.072,.87,pale)
    b.close(()=>{
      run(extent,44,p=>b.box(-.156,19.368,p+mid,.279,.147,.134,stone))
      for(const v of [48,306,473,535])b.box(-.124,y(v),mid,.196,.055,extent,stone)
      // Three arched openings, each with a tall reveal.
      for(const u of [112,219,323])for(const s of pair)
        b.box(-.123,y(436),z(u)+s*.559,.123,1.804,.082,stone)
    },2)
  })
  // The wall to the right of Passetto was formerly covered by a row of
  // copies of an unrelated shop. Return the stone courses round the corner.
  front(b,[-52.55,147.53],[-49.25,143.48],w=>{
    b.wall(-.033,.02,0,w,19.625,wall)
    for(const y of [3.741,7.888,12.613,18.524,19.459])cornice(b,w,y,.183,.122,stone)
    if(far)return
    b.close(()=>{
      for(let i=0;i<16;i++)b.box(-.058,.249+i*.457,0,.051,.027,w,0x916047)
      for(let i=0;i<32;i++)b.box(-.093,.315+i*.58,w/2-.352,.142,.545,.703,stone)
    },2)
  })
}


// Open loggia above the roof. Leave actual sky between the arcade piers.
function belvedere(b,far){
  const ring=[[-50.03,158.82],[-56.85,158.45],[-57.23,164.11],[-50.4,164.52]]
  const sill=18.506,spring=20.021,top=21.156
  sides(b,ring,w=>{
    b.box(.135,18.069,0,.29,.885,w,ochre)
    b.box(.143,21.012,0,.326,.295,w,pale)
    cornice(b,w,21.154,.306,.169,0xa18a76)
    const count=w>6?3:2
    const d=w/count
    for(let i=0;i<=count;i++)b.box(.135,19.668,d*i-w/2,.3,2.428,.44,pale)
    run(w,count,(z,step)=>{
      const r=step*.5-.21
      const point=a=>[0,spring+.851*Math.sin(a),z+r*Math.cos(a)]
      const n=far?6:12
      for(let i=0;i<n;i++){
        const p=point(i*PI/n),q=point((i+1)*PI/n)
        b.surface([p,q,[0,top,q[2]],[0,top,p[2]]],ochre)
        if(!far)b.surface([p,q,[.267,q[1],q[2]],[.267,p[1],p[2]]],pale,null,.749)
      }
      if(!far)b.ring(-.014,spring,z,r+.10,.956,.106,.094,pale,12,0,PI)
    },0)
  })
  hip(b,ring,top,[-52.454,22.031,161.51],[-54.862,22.031,161.394],far,true)
}


// The painted shrine is between two short windows. Farther to the right
// there are four taller bays with shallow iron window guards on two floors.
function stadiumEnd(b,far){
  front(b,[-24.48,140.41],[-40.04,142.8],w=>{
    const z=u=>(u/560-.5)*w, y=v=>14.896-v*(14.896-.042)/530
    b.wall(-.049,.042,0,w,14.854,tex('navonaNorth'),1.052)
    for(const v of [346,20,4])cornice(b,w,y(v),v<21?.227:.111,.081,travertine)
    if(far)return
    for(const [u,half]of [[83,48],[202,25],[282,25],[361,18],[472,25]]){
      const p=z(u),width=w*(2*half)/560
      if(u===361)continue
      b.wall(-.062,y(522),p,width,y(459)-y(522),0x3a3030)
      b.box(-.106,y(522),p,.219,.148,width+.419,ivory)
      b.box(-.092,y(459),p,.139,.114,width,0x605247)
      for(const s of pair){
        b.box(-.069,y(490),p+s*(width/2+.054),.14,y(459)-y(522),.116,cream)
        b.box(-.091,y(490),p+s*width*.271,.047,y(459)-y(522),.052,0x887463)
      }
      if(u!==83)b.ring(-.067,y(429),p,width*.602,.773,.113,.084,cream,16,0,PI)
    }
    // The painted tablet and the projecting stone hood over it.
    b.box(-.098,y(252),z(81),.246,.109,1.871,0x796856)
    b.box(-.105,y(347),z(81),.231,.123,1.513,ivory)
    for(const s of pair)b.box(-.093,y(311),z(81)+s*.641,.12,1.637,.096,ivory)
    b.cylinder(-.091,z(409),y(362),14.925,.041,0x584338,7)
    b.close(()=>{
      for(const u of [201,280,360,470]){
        const p=z(u)
        for(const v of [117,245]){
          const h=y(v)
          b.box(-.121,h,p,.214,.084,1.378,cream)
          b.box(-.222,h+.697,p,.044,.047,1.171,darkIron)
          run(1.167,9,q=>b.beam([-.224,h+.691,p+q],[-.269,h+.058,p+q],.026,darkIron),0)
        }
        for(const v of [263,269])b.box(-.119,y(v),p,.248,.072,1.638,cream)
      }
    },2)
  })
}

export function northGate(b,far,balcony){
  stadiumEnd(b,far)
  number58(b,far,balcony)
  evenSide(b,far)
  const block=navonaBlock(125988192),pass=navonaBlock(125988189)
  envelope(b,block,block.roof.base,ochre,far)
  const source=b
  b=source.elevation([[0,0],[3.32,3.32],[17.276,block.roof.base]])
  const [a,c,d,e,f,g]=block.outer
  front(b,a,c,w=>{
    corner(b,far,0,w,300,546)
    store(b,0,2.635,far)
    balcony(b,0,3.427,3.346,.748,far)
  })
  front(b,c,d,w=>corner(b,far,0,w,546,802))
  front(b,e,f,w=>piazza(b,w,far,[[2.814,2.614],[7.346,2.182]]))
  front(b,f,g,w=>piazza(b,w,far,[[2.975,3.211],[8.054,1.593,true],[13.941,3.153]]))
  front(b,g,a,w=>{
    const width=w*.54
    front(b,[0,-w/2],[0,width-w/2],u=>piazza(b,u,far,[[2.609,2.562],[8.156,2.456]],true))
    b.wall(-.172,4.876,(width-w)/2,width,12.331,frieze(1090,1474,(width-w)/2,width,4.876,12.331),1.35)
    corner(b,far,width/2,w-width,0,300)
    store(b,w/2-2.798,2.417,far)
  })
  belvedere(b,far)
  // No ordinary envelope here. Both end walls stop at the soffit, so there
  // is a physical connection to Corso del Rinascimento in both LODs.
  sides(b,pass.outer,w=>b.wall(.004,opening,0,w+.019,17.276-opening,ochre))
  b.surface(pass.outer.map(([x,z])=>[x,opening,z]),travertine,null,.661)
  pass.roof.emit(source,far,ochre)
  front(b,pass.outer[0],pass.outer[1],w=>passetto(b,far,w,balcony))
  front(b,pass.outer[2],pass.outer[3],w=>{
    const z=-.042*w
    for(const [y,h]of [[7.37,1.612],[10.74,1.339],[14.719,1.613]])
      windowFrame(b,far,z,y,1.157,h)
    for(const y of [opening+.119,6.978,14.648,17.202])cornice(b,w,y,.227,.211,pale)
  })
}
