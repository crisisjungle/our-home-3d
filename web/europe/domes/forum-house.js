// Palazzo at the market-side corner of OSM relation 2051718. Falk2's
// diagonal view resolves ten bays along the forum. Wilfredor's long lens
// resolves the return wall, roof, chimneys, shutters and slim end opening.
import { PI, tex } from './stonework.js'
import { hip } from './rome-roofs.js'

const trave=0xbdac94,edge=0xd4c4a9,iron=0x4a4137,black=0x3b3530
const salmon=0xd6a282,ash=0x8c8172
const p=[[-83.01,86.03],[-86.05,87.95],[-86.02,90.29],[-85.46,97.6],[-85.26,100.23],
  [-61.75,98.88],[-60.84,119],[-45.14,119.98],[-37.76,93.34],[-41.48,89.26],[-63.58,88.37]]
const frieze=9.744,cap=26.723,eaves=28.382,attic=30.397
function face(b,a,c,fn){
  const x=c[0]-a[0],z=c[1]-a[1]
  b.frame((a[0]+c[0])*.5,(a[1]+c[1])*.5,Math.atan2(-x,z),()=>fn(Math.hypot(x,z)))
}
function course(b,w,y,depth,height,m){
  b.box(-depth*.44,y,0,depth,height,w+depth*.69,m)
}
function courses(b,w,far){
  const stack=[[.246,.23,.44,trave],[5.664,.153,.215,edge],[9.623,.275,.287,trave],
    [9.84,.396,.146,edge],[13.721,.242,.214,trave],[13.904,.184,.082,edge],
    [19.61,.242,.177,trave],[19.739,.227,.07,edge],[23.743,.124,.173,trave],
    [24.003,.187,.294,trave],[24.241,.271,.131,edge],[26.705,.246,.154,trave],
    [26.872,.329,.125,ash],[27.14,.454,.423,trave],[27.394,.568,.096,edge],
    [27.663,.742,.466,trave],[28.018,.921,.256,trave],[28.23,1.038,.165,edge],
    [28.35,1.067,.09,ash]]
  for(const r of stack)if(!far||r[0]>27.5)course(b,w,...r)
}
function balcony(b,w,z=0){
  const d=.946,y=13.706
  b.box(-d*.48,y,z,d,.164,w,trave)
  b.box(-d*.51,y+.127,z,d+.104,.104,w+.113,edge)
  const n=Math.max(2,Math.round(w/1.704))
  for(let i=0;i<n;i++){
    const a=z+((i+.5)/n-.5)*w
    b.box(-.392,y-.24,a,.669,.307,.278,ash)
    b.box(-.491,y-.144,a,.854,.177,.355,trave)
    b.beam([-.119,y-.497,a],[-.765,y-.223,a],.135,trave,.267)
  }
  // The open ironwork runs continuously over three short returns.
  b.frame(0,z,0,()=>{
    for(const h of [.202,.36,.923,1.012])b.box(-d,y+h,0,.047,.043,w,iron)
    for(const side of [-1,1])for(const h of [.21,1.012]){
      b.box(-d*.5,y+h,side*w*.5,d,.044,.032,iron)
    }
    const bars=Math.max(4,Math.round(w/.211))
    for(let j=0;j<=bars;j++){
      const a=(j/bars-.5)*w
      b.box(-d,y+.608,a,.024,.82,.024,iron)
      if(j%2===0)b.bead(-d,y+.613,a,.061,iron,5,.087)
    }
    b.wall(-d-.026,y+.281,0,w,.064,tex('forumRail'))
  })
}
function windowHead(b,z,d,arch){
  const y=arch?18.131:23.179
  b.box(-.213,y,z,.378,.139,d*.687,trave)
  b.box(-.271,y+.094,z,.404,.058,d*.721,edge)
  if(arch){
    const w=.288*d
    b.ring(-.191,y+.122,z,w,.776,.129,.223,trave,16,0,PI)
    b.ring(-.239,y+.113,z,w+.042,.827,.045,.251,edge,16,0,PI)
  }
}
function lower(b,z,w,index,far){
  const portal=index===4
  b.wall(-.033,0,z,w+.008,frieze,tex(portal?'roseGate':index%2?'roseGround':'roseBlind'))
  if(portal){
    b.wall(-.064,1.074,z,w+.002,8.88,tex('forumKeystone',0xffffff,([,y,s])=>[
      .52+.483*(s-z)/w,.035+(y-1.074)*.092]))
  }else if(index===6){
    b.wall(-.052,.882,z,w,8.806,tex('forumBasement',0xffffff,([,y,s])=>[
      .713+.531*(s-z)/w,.043+(y-.882)*.102]))
  }
  if(far)return
  if(portal){
    b.ring(-.145,4.293,z,1.221,1.448,.128,.199,trave,24,0,PI)
    for(const side of [-1,1])b.box(-.096,2.196,z+1.174*side,.219,4.221,.144,trave)
    b.box(-.23,.117,z,.502,.214,2.48,edge)
  }else{
    b.box(-.139,5.737,z,.259,.114,w*.491,edge)
    b.wall(-.108,1.058,z,.939,2.891,tex('forumBlind'))
    // Keep the pale rusticated courses aligned along the entire run.
    // Recess the shutter between the projecting, chamfered jambs.
    for(let i=0;i<16;i++){
      const y=.469+(i+.5)*.555
      if(i===9)continue
      for(const sign of [-1,1]){
        b.box(-.053,y,z+sign*.914,.151,.525,.456,0xa59a86)
        b.box(-.079,y-.236,z+sign*.914,.152,.041,.425,0x897b68)
      }
    }
  }
}
function front(b,w,first,far){
  // The two OSM segments run in the same direction. Split the rectified
  // photo at surveyed bays so the downpipes and balcony supports line up.
  const cuts=[0,.118,.213,.331,.443,.545,.687,.769,.852,.925,1]
  const step=w/5
  for(let i=0;i<5;i++){
    const j=i+first,z=step*(i-2)
    const skin=tex('forumFront',0xf7ece2,([,y,s])=>[
      cuts[j]+(cuts[j+1]-cuts[j])*(.5+(s-z)/step),(y-frieze)/(cap-frieze)])
    b.wall(-.065,frieze,z,step+.006,cap-frieze,skin)
    lower(b,z,step,j,far)
    if(far)continue
    windowHead(b,z,step,true)
    windowHead(b,z,step,false)
    if([1,4,7,9].includes(j))b.cylinder(-.149,z-step*.477,.311,26.83,.058,iron,7)
  }
  if(!far){
    if(first===0){
      balcony(b,step*1.006,-step*2)
      balcony(b,step*1.997,step*1.5)
    }else{
      balcony(b,step,-step*2)
      balcony(b,step*.99,step*2)
    }
  }
  courses(b,w,far)
}
function corner(b,w,far){
  b.wall(-.062,frieze,0,w,cap-frieze,tex('forumCorner'))
  b.wall(-.041,0,0,w,frieze,tex('roseGround'))
  if(!far){
    b.wall(-.107,5.813,0,1.18,3.261,tex('forumWindow'))
    windowHead(b,0,w,true)
    windowHead(b,0,w,false)
    balcony(b,w+.921)
  }
  courses(b,w,far)
}
function flank(b,w,far){
  // The two upright returns use the same sightlines as the long shot.
  const offset=z=>Math.max(.006,Math.min(.994,1.168*(.5+z/w)-.157))
  b.wall(-.071,0,0,w,frieze,tex('forumBase',0xffffff,([,y,z])=>[offset(z),y/frieze]))
  b.wall(-.063,frieze,0,w,cap-frieze,tex('forumSide',0xfbf2eb,([,y,z])=>[
    offset(z),(y-frieze)/(cap-frieze)]))
  if(!far){
    const skin=(name,boost=1.471)=>tex(name,0xfffcf3,null,boost)
    // Lower pair of arched pediments, upper square pediments, integral
    // right shutter. The occupied window in the source is excluded.
    b.wall(-.095,14.34,0,w,5.244,skin('forumArches'))
    b.wall(-.102,19.782,0,w,4.062,skin('forumPlaster'))
    for(const side of [-1,1])b.wall(-.109,19.782,side*w*.451,.946,4.059,skin('forumStone'))
    for(const ratio of [.236,.583]){
      const z=(ratio-.5)*w
      b.wall(-.118,19.811,z,w*.318,4.012,skin('forumMid'))
      windowHead(b,z,3.663,true)
      windowHead(b,z,3.663,false)
    }
    b.wall(-.118,24.177,0,w,2.564,skin('forumPair'))
    b.cylinder(-.206,-.085*w,.147,26.772,.077,iron,8)
    balcony(b,w*.454,-w*.286)
  }
  courses(b,w,far)
}
function pots(b,x,z,y,h,open,far){
  b.box(x,y+h*.5,z,.657,h,.587,0x7c6756)
  if(far)return
  for(const r of [0,PI/2,PI,PI*1.5])b.frame(x,z,r,()=>{
    b.wall(-.342,y,0,.612,h,tex('forumChimney',0xfff1df,null,1.528))
  })
  b.box(x,y+h-.025,z,.728,.123,.698,0x8e7664)
  b.box(x,y+h+.051,z,.443,.049,.42,black)
  if(open)for(const s of [-1,1])b.beam([x,y+h+.082,z+.318*s],[x,y+h+.448,z],.057,iron,.406)
}
function upper(b,far,plate,floor){
  // Keep the stepped silhouette at the chamfer, the exposed terminal
  // slope and the three pots visible above the two square windows.
  const shape=[[-82.968,86.608],[-85.529,88.182],[-84.948,97.394],
    [-44.62,99.093],[-41.941,89.798],[-63.54,88.911]]
  plate(b,shape,attic,salmon,floor,null,27.76)
  for(let i=0;i<shape.length;i++){
    const a=shape[i],c=shape[(i+1)%shape.length]
    face(b,a,c,w=>{
      const m=['forumRound','forumRibbon','forumAttic','forumRound','forumAttic','forumAtticR'][i]
      if(i===2){
        for(let j=0;j<2;j++)b.wall(-.029,eaves,(j-.5)*w/2,w/2,attic-eaves,tex(m))
      }else b.wall(-.034,eaves,0,w,attic-eaves,tex(m,0xffffff,null,i===1?1.387:1.04))
      course(b,w,attic,.157,.138,0x685747)
    })
  }
  const roof=[[-84.975,87.84],[-41.919,89.685],[-44.345,99.31],[-85.12,97.548]]
  hip(b,roof,attic+.081,[-79.991,31.905,92.46],[-48.381,31.832,94.226],far,false,true)
  // The small brick stacks are set back from the drip line.
  for(const r of [[-84.572,89.109,30.593,1.12,false],[-84.358,92.153,30.684,1.358,false],
    [-84.276,94.564,30.656,1.198,true],[-80.802,87.332,30.608,1.121,true],
    [-71.831,88.346,30.551,1.283,true],[-62.029,89.392,30.492,1.096,false],
    [-54.337,89.683,30.555,1.16,true],[-46.307,89.986,30.602,1.14,true]]){
    pots(b,...r,far)
  }
}
function returnBay(b,w,start,end,far){
  const strips=[[0,.224,0,.237],[.224,.596,.339,.901],[.596,1,.339,.901]]
  for(const [l,r,u,v]of strips){
    const a=Math.max(start,l),d=Math.min(end,r)
    if(a>=d)continue
    const centre=w*((a+d-2*start)/(2*(end-start))-.5)
    const strip=name=>tex(name,0xffffff,([,y,z])=>[
      u+(v-u)*(start+(end-start)*(.5+z/w)-l)/(r-l),
      name==='forumBase'?y/frieze:(y-frieze)/(25.916-frieze)])
    b.wall(-.067,frieze,centre,w*(d-a)/(end-start)+.006,25.916-frieze,strip('forumYard'))
    b.wall(-.033,0,centre,w*(d-a)/(end-start)+.006,frieze,strip('forumBase'))
  }
  if(far)return
  for(const y of [5.676,9.742,13.815,19.653,23.779,25.943])course(b,w,y,.223,.198,trave)
  for(const u of [.109,.405,.783]){
    if(u<start||u>end)continue
    const z=((u-start)/(end-start)-.5)*w
    b.wall(-.092,19.866,z,1.793,3.718,tex('forumLantern',0xffffff,null,1.289))
    b.wall(-.087,24.002,z,1.437,1.837,tex('forumPort',0xffffff,null,1.368))
    if(u===.109)b.wall(-.113,24.06,z,.924,1.393,tex('forumShutter',0xfff6e7,null,1.22))
  }
  const rails=Math.max(3,Math.ceil(w/.312))
  for(let j=0;j<=rails;j++)b.box(.14,26.428,w*(j/rails-.5),.033,.931,.026,iron)
  b.box(.14,26.918,0,.031,.031,w,iron)
}
function neighbours(b,far,plate,floor){
  // The three attached OSM outlines behind the stepped return. The last
  // street-side bay is cut by the image boundary, as are the rear courts.
  const attached=[
    [[-79.31,99.88],[-84.5,100.19],[-83.33,113.13],[-85.54,115.11],[-84.58,120.99],
      [-76.68,119.57],[-75.27,119.33],[-75.88,107.15],[-79.28,107.53],[-80.2,102.8],[-78.97,102.58]],
    [[-79.31,99.88],[-74.93,99.64],[-74.75,100.92],[-73.47,101.01],[-72.24,107.08],
      [-75.88,107.15],[-79.28,107.53],[-80.2,102.8],[-78.97,102.58]],
    [[-74.93,99.64],[-67.23,99.2],[-66.63,106.98],[-72.24,107.08],[-73.47,101.01],[-74.75,100.92]],
  ]
  for(const ring of attached)plate(b,ring,25.948,salmon,floor)
  const end=attached[0]
  face(b,p[3],p[4],w=>returnBay(b,w,0,.22,far))
  face(b,end[1],end[2],w=>returnBay(b,w,.22,1,far))
  face(b,end[3],end[4],w=>returnBay(b,w,.28,.91,far))
  face(b,end[4],end[6],w=>returnBay(b,w,0,1,far))
  const deck=[[-80.948,99.85],[-79.23,111.09],[-76.983,110.25],[-76.745,100.58]]
  plate(b,deck,30.558,salmon,floor,null,25.939)
  face(b,deck[0],deck[1],w=>{
    b.wall(-.029,26.14,0,w,4.307,tex('forumAnnex'))
  })
  hip(b,deck,30.644,[-79.002,31.682,101.669],[-78.314,31.613,109.537],far,false,true)
}
export function forumHouse(b,far,plate,floor){
  plate(b,p,25.948,salmon,floor)
  const crown=[p[0],p[1],p[2],p[3],[-42.57,98.257],p[8],p[9],p[10]]
  plate(b,crown,27.918,salmon,floor,null,25.936)
  face(b,p[0],p[1],w=>corner(b,w,far))
  // The short OSM segment at p[2] projects 11 cm ahead of the chord.
  // Keep it for the footprint and set the facing just outside it.
  face(b,p[1],p[3],w=>b.frame(-.133,0,0,()=>flank(b,w,far)))
  face(b,p[9],p[10],w=>front(b,w,0,far))
  face(b,p[10],p[0],w=>front(b,w,5,far))
  // Rear faces keep the photographed bays, the same cornice height and
  // the non-rectangular plan. Their rhythm beyond the corner is inferred.
  for(let i=4;i<9;i++)face(b,p[i],p[i+1],w=>{
    const n=Math.max(1,Math.round(w/10.447))
    for(let j=0;j<n;j++){
      const z=((j+.5)/n-.5)*w
      b.wall(-.035,frieze,z,w/n+.001,25.933-frieze,tex(['rosePair','roseSide','roseBay','roseFront','roseSide'][i-4]))
      b.wall(-.034,0,z,w/n+.001,frieze,tex('forumBase'))
    }
    if(!far)for(const y of [5.676,9.742,13.815,19.653,23.779,25.943])course(b,w,y,.223,.198,trave)
  })
  upper(b,far,plate,floor)
  neighbours(b,far,plate,floor)
}
