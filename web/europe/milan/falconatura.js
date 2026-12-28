// Six tall openings beneath the lower walk and the much slimmer palmettes
// of the upper balustrade. Measured courses and fitting cameras are in
// scripts/europe/milan/calibrate-screens.py. +Z is the exterior face.
import {TAU,curve,marble,trim,lintel,shade,CARVE,METAL} from './stone.js'
import {naveRail,railScale,eaveHeight} from './nave-frame.js'
import {highPost,highOpening,naveFlower} from './nave-tracery.js'
import {relief} from './screen-relief.js'

const step=1.274,joints=[-1,1],iron=0x514d49
const inside=0xc7bcae
const seam=0xa09589
const spring=1.96,neck=3.953,base=4.601
const square=Math.PI/4
const path=(b,line,width,c=marble,n=5)=>b.sweep(line,width,c,CARVE,n,1)

// A laurel leaf standing free of the arris. Each row has a rolled central
// vein, two thinner flanges and a narrow root on the reverse. Avoid a flat
// cutout when passing behind the screen.
function blade(b,x,y,z,dx,h,d,spread,side,c){
  const row=(r,t,width,fold,lean)=>[
    [x+dx*r-spread*width,y+h*t,z+side*d*lean],
    [x+dx*r,y+h*t,z+side*d*(lean+fold)],
    [x+dx*r+spread*width,y+h*t,z+side*d*lean],
    [x+dx*r,y+h*t,z+side*d*(lean-.31*fold)]
  ]
  b.skin([row(0,0,.12,.112,.08),row(.64,.44,.81,.36,.38),
    row(.995,.81,1,.467,.619),row(.981,1,.72,.244,.84),
    row(.677,.91,.22,.128,.91)],c,CARVE)
}

// The alternating buds are not all acanthus palms. The outer north
// terrace has a rounded three-lobed cross over a pair of volutes.
function cross(b,y,r){
  if(b.level===2){
    relief(b,'cross',y,r*1.565,r*2.128,.412*r)
    return
  }
  b.shaft(0,y,0,[[0,r*.392],[.57*r,r*.308],[.79*r,r*.741],[1.199*r,r*.746],
    [1.266*r,r*.267],[1.617*r,r*.282],[1.76*r,r*.46],[2.128*r,r*.167]],6,marble,0,CARVE)
}

function palm(b,y,r){
  if(b.level===2){
    relief(b,'palm',y,r*1.41,2.019*r,.448*r,'reverse')
    return
  }
  b.shaft(0,y,0,[[0,r*.255],[.331*r,r*.573],[1.33*r,r*.631],
    [1.974*r,r*.216],[2.019*r,.075*r]],6,lintel,Math.PI/6,CARVE)
}

function crown(b){
  b.shaft(0,neck,0,[[0,.196],[.19,.159],[.316,.131],[.456,.123],[.46,.149],
    [.503,.144],[.575,.247],[.604,.251],[.647,.146]],4,marble,square,CARVE)
  if(b.level===2){
    for(const s of joints)for(const k of joints){
      blade(b,s*.02,neck-.018,k*.091,.149*s,.301,.099,.072,k,lintel)
      blade(b,s*.034,neck+.108,k*.094,.126*s,.21,.112,.067,k,trim)
      b.band([[0,neck+.025],[s*.091,neck+.249],[0,neck+.431]],.104*k,.009,.036,trim,CARVE)
    }
  }
  palm(b,base,.43)
}

// Each aperture has two shallow shoulders, a round central eye, then a
// little pointed cusp. The cusps spring from inside the broad sloping
// frame, rather than a black backing board closing the free opening.
function opening(b){
  const apex=3.254
  const high=b.level===2
  for(const s of joints){
    const p=(x,y)=>[s*x,y]
    const edge=[p(.637,spring),p(.431,spring),p(0,apex),p(0,neck),p(.133,neck)]
    const shape=s>0?edge.slice().reverse():edge
    b.polygon(shape,0,.303,marble,CARVE)
    const line=curve(p(.431,spring),p(.383,2.097),p(.287,2.167),p(.132,2.196),high?5:3)
    line.push(p(.124,2.276))
    line.push(...curve(p(.124,2.276),p(.293,2.35),p(.287,2.633),p(.083,2.701),high?9:4).slice(1),
      p(.075,2.793),...curve(p(.075,2.793),p(.171,2.836),p(.131,2.938),p(.097,3.024),high?4:2).slice(1),
      p(0,apex+.005))
    b.band(line,0,.025,.119,trim,CARVE)
    if(!high)continue
    for(const d of joints){
      b.band([p(.433,spring+.025),p(0,apex+.037)],d*.14,.019,.052,lintel,CARVE)
      b.band([p(.601,spring+.111),p(.112,neck)],d*.157,.012,.025,trim,CARVE)
      for(let i=0;i<5;i++){
        const h=2.288+i*.343,x=.65-(h-spring)*.255
        const a=.81+.039*i
        const pt=(u,v,w)=>[s*(x+u*a),h+v*a,d*w]
        path(b,[pt(-.058,-.044,.088),pt(.051,.01,.119),pt(.103,.102,.147),
          pt(.055,.171,.166),pt(-.007,.146,.18),pt(-.002,.091,.167)],
          [.018,.027,.033,.046,.034,.009],i%2?marble:lintel)
        blade(b,s*(x-.083),h-.112,.124*d,s*.063,.203,.091,.038,d,trim)
        if(i%2===0&&d<0)b.at(s*(x-.02),h-.015,.151*d,s<0?Math.PI:0,
          v=>relief(v,'crocket',0,.168,.212,.053))
      }
    }
  }
}

function spirelet(b){
  b.shaft(0,1.133,0,[[0,.214],[.797,.214],[.865,.202],[1.034,.158],
    [2.728,.14],[2.757,.182],[3.166,.105],[3.64,.08],
    [3.691,.127],[3.72,.115],[3.776,.082]],8,marble,Math.PI/8,CARVE)
  if(b.level===2){
    for(const d of joints){
      const triangle=[[-.171,3.876],[0,4.297],[.171,3.876]]
      b.polygon(triangle,.119*d,.055,lintel,CARVE)
      b.band(triangle,.153*d,.019,.051,trim,CARVE)
      for(const s of joints){
        blade(b,0,2.218,d*.163,s*.108,.612,.051,.055,d,inside)
        blade(b,0,2.483,d*.151,s*.079,.328,.101,.048,d,lintel)
        for(let i=0;i<4;i++)blade(b,s*.052,4.119+i*.168,d*.059,
          s*(.112-.014*i),.11,.067,.036,d,i%2?marble:trim)
      }
      b.band([[-.13,1.841],[0,1.764],[.13,1.841]],.191*d,.012,.031,trim,CARVE)
    }
  }
  palm(b,4.901,.227)
}

function apron(b){
  if(b.level===2){
    relief(b,'apron',.097,.513,.947,.117)
    b.pin(0,.114,0,.929,.046,.034,lintel,5,CARVE)
    return
  }
  b.shaft(0,.127,0,[[0,.177],[.218,.055],[.296,.126],[.352,.119],
    [.714,.22],[.836,.118],[.892,.198]],6,inside,Math.PI/6,CARVE)
}

// The lower rail is more deeply folded than the ridge. The two
// slanting faces meet in a sharp arris. A narrow, free tracery band
// joins this stone at the shoulder, eye and crown of each opening.
// Measurements are local to the 1.274 m pitch (Zairon 2 and 3).
const railGrey=0xb9b0a8
const railPale=0xe0d9d0

// On the north face of Zairon 2 a rolled lip lies above a second
// rounded spur. Both spring from the arris. The reverse and the
// sheltered part of the neck are inferred from the other face.
function hook(b,x,y,s,d,scale){
  const p=(u,v,w)=>[s*(x+u*scale),y+v*scale,d*w]
  path(b,[p(-.072,-.192,.143),p(-.023,-.121,.168),p(-.05,-.078,.178),
    p(-.055,-.03,.173),p(.028,-.029,.174),p(.049,-.009,.171)],
    [.003,.018,.029,.023,.034,.016],railPale,6)
  path(b,[p(-.07,.037,.144),p(-.046,.091,.168),p(.019,.09,.171),
    p(.046,.06,.183),p(.022,.036,.202),p(.008,.052,.211)],
    [.005,.027,.034,.03,.024,.005],marble,6)
  path(b,[p(-.075,.061,.168),p(.003,.112,.184),p(.061,.087,.114),
    p(.022,.072,.038),p(-.064,.093,.027)],
    [.006,.015,.025,.039,.004],railPale)
}
function lowerOpening(b,seventh){
  const close=b.level===2
  // y, inner edge, seam, outer edge, depth at seam.
  const corners=[[1.96,.407,.503,.637,.218],
    [2.067,.375,.478,.624,.217],
    [2.893,.123,.246,.406,.213],
    [3.323,0,.122,.292,.201],
    [3.939,0,.009,.145,.185]]
  const edges=close?corners:[corners[0],corners[3],corners[4]]
  for(const s of joints){
    let prev
    for(const [y,a,x,d,r] of edges){
      const pair=sign=>[[a,a?.064:.159],[x,r],[d-.027,.14],[d,.119]].map(([u,z])=>[u*s,y,z*sign])
      const ring=pair(1).concat(pair(-1).reverse())
      if(prev)for(let i=0;i<ring.length;i++){
        if(i===7&&!prev[0][0]&&!ring[0][0])continue
        const j=(i+1)%ring.length
        let col=i===3||i===7?inside:i===2||i===4?railPale:marble
        if(y<2.1)col=trim
        b.face(...(s>0?[prev[i],prev[j],ring[j],ring[i]]:[prev[j],prev[i],ring[i],ring[j]]),col,CARVE)
      }
      if(!prev||y>3.9)for(let k=0;k<3;k++)
        b.face(ring[k],ring[k+1],ring[6-k],ring[7-k],lintel,CARVE)
      prev=ring
    }
    const p=(x,y)=>[s*x,y]
    const n=close?5:2
    // The two central foils of Moser c have their eyes lower than
    // Zairon's. Recover the local section about the centre of each bay.
    const limb=seventh?curve(p(.446,1.919),p(.364,2.085),p(.247,2.121),p(.133,2.134),n):
      curve(p(.416,1.983),p(.345,2.142),p(.229,2.223),p(.134,2.245),n)
    const sweep=(l,r,f,count=n)=>limb.push(...curve(limb.at(-1),l,r,f,count).slice(1))
    if(seventh){
      limb.push(p(.123,2.198))
      sweep(p(.172,2.225),p(.202,2.306),p(.202,2.395))
      sweep(p(.202,2.493),p(.143,2.557),p(.071,2.577))
      limb.push(p(.067,2.671))
      sweep(p(.115,2.687),p(.119,2.737),p(.097,2.786))
      limb.push(p(0,3.103))
    }else{
      limb.push(p(.122,2.341))
      sweep(p(.174,2.368),p(.201,2.446),p(.201,2.52))
      sweep(p(.201,2.603),p(.142,2.655),p(.071,2.681))
      limb.push(p(.066,2.805))
      sweep(p(.119,2.829),p(.12,2.873),p(.097,2.924))
      limb.push(p(0,3.316))
    }
    b.band(limb,-.058,.019,.061,railPale,CARVE)
    if(!close)continue
    // A stopped bevel follows both arrises of the small inner ribbon.
    for(const d of joints){
      b.band(limb,-.058+.031*d,.012,.009,trim,CARVE,false)
      b.band([p(.397,2.013),p(.012,3.318)],.077*d,.008,.02,railGrey,CARVE)
    }
    // Each sloping edge carries four large hooked buds, the uppermost
    // touching the neck, a smaller root and a thin secondary stem.
    for(const [i,y] of [2.804,3.164,3.515,3.862].entries()){
      const x=.637-.249*(y-spring)
      const k=1-.036*i
      b.at(s*(x-.028),y-.107,-.144,s<0?Math.PI:0,
        v=>relief(v,'crocket',0,.168,.203,.062),k,k,k)
      for(const d of joints){
        hook(b,x-.009,y,s,d,k)
      }
    }
    for(const d of joints){
      hook(b,.546,2.439,s,d,.512)
    }
  }
  // Close the pointed end without filling the openings to either side.
  if(seventh)b.polygon([[-.031,3.076],[0,3.366],[.031,3.076],[0,3.017]],-.058,.061,railPale,CARVE)
  else b.polygon([[-.031,3.28],[0,3.366],[.031,3.28],[0,3.257]],-.058,.061,railPale,CARVE)
}

function lowCrown(b){
  b.shaft(0,3.911,0,[[0,.192],[.029,.212],[.044,.207],[.067,.191],
    [.318,.108],[.525,.108],[.536,.128],[.552,.127],[.569,.114],
    [.598,.145],[.612,.259],[.631,.261],[.693,.128],[.693,0]],4,lintel,square,CARVE)
  if(b.level===2){
    for(const d of joints){
      for(const s of joints){
        b.at(.098*s,3.96,.112*d,s<0?Math.PI:0,
          v=>relief(v,'crocket',0,.154,.263,.07))
        hook(b,.094,4.18,s,d,.871)
        b.band([[0,4.248],[s*.06,3.974],[0,3.943]],.161*d,.007,.016,trim,CARVE)
      }
    }
  }
  cross(b,base,.364)
}

// A triangular hood projects between each pair of straight octagonal
// shafts. Beneath the hood the two small shields turn around the collar.
function lowPost(b){
  const close=b.level===2
  b.shaft(0,1.133,0,[[0,.243],[.608,.243],[.625,.247],[.802,.245],[.827,.236],
    [.911,.181],[1.602,.181],[1.719,.163],[2.779,.163],
    [2.811,.179],[3.226,.105],[3.236,.13],[3.251,.129],[3.26,.102],
    [3.651,.076],[3.698,.09],[3.708,.115],[3.722,.116],[3.777,.078],[3.777,0]],
    8,marble,Math.PI/8,CARVE)
  if(close)for(const d of joints){
    for(const s of joints){
      const at=(x,y,z)=>[s*x,y,d*z]
      const edge=[[0,1.797],[.018,1.805],[.057,1.822],[.058,1.841],[.04,1.856],
        [.048,1.872],[.08,1.871],[.094,1.905],[.091,1.943]]
      const plate=edge.map(([x,y])=>[x*s,y])
      for(const k of [-1,0,1])b.at(0,0,0,k*square,v=>{
        v.polygon([[0,1.943],...plate],d*.228,.012,railPale,CARVE)
        v.band(plate,d*.235,.005,.009,railGrey,CARVE,false)
      })
      const peak=[[0,3.919],[.102*s,4.255],[.185*s,3.952]]
      b.polygon(peak,.109*d,.081,railGrey,CARVE)
      b.band(peak,.148*d,.014,.038,trim,CARVE)
      for(const u of [.07,.81]){
        const x=.054+.117*u
        blade(b,s*x,3.926,d*.122,-.031*s,.073,.047,.022,d,railPale)
      }
      for(const y of [4.027,4.126,4.213]){
        const p=(4.28-y)*.316
        blade(b,s*(.097-p),y,d*.139,s*.019,.064,.043,.022,d,lintel)
        blade(b,s*(.094+p),y,d*.133,-s*.021,.049,.039,.021,d,trim)
      }
      for(const y of [4.451,4.606,4.784]){
        blade(b,s*.059,y,d*.048,s*.056,.078,.064,.029,d,marble)
        path(b,[at(.034,y-.016,.064),at(.077,y+.058,.126),at(.107,y+.049,.106)],
          [.009,.026,.014],railPale)
      }
      const twig=[at(.033,2.513,.127),at(.062,2.681,.154),at(.111,2.713,.176),at(.138,2.648,.175)]
      path(b,twig,[.003,.016,.026,.007],trim)
    }
    b.band([[0,2.09],[0,2.718]],d*.168,.008,.019,trim,CARVE)
  }
  cross(b,4.901,.221)
}

// The two curls at the sill are joined by the spine running up the
// centre of the leaf. No stone fills the open bed on either side.
function lowApron(b){
  apron(b)
  if(b.level!==2)return
  b.shaft(0,.429,0,[[0,.092],[.02,.101],[.048,.194],[.064,.194],[.174,.112]],
    4,lintel,square,CARVE)
  for(const d of joints){
    const spine=[[0,.155,.102*d],[0,.324,.127*d],[0,.442,.122*d],
      [0,.624,.101*d],[0,.764,.134*d],[0,.931,.144*d],[0,.992,.13*d]]
    path(b,spine,[.024,.022,.017,.019,.023,.022,.028],railPale)
    for(const s of joints){
      const q=(x,y,z)=>[x*s,y,z*d]
      path(b,[q(.018,.386,.075),q(.052,.212,.112),q(.153,.176,.107),q(.181,.218,.123),
        q(.156,.284,.127),q(.116,.281,.129),q(.105,.239,.138),q(.138,.231,.139)],
        [.013,.029,.027,.024,.023,.017,.012,.005],marble,6)
      path(b,[q(.127,.162,.071),q(.212,.165,.103),q(.274,.223,.098),
        q(.301,.206,.096),q(.346,.153,.091),q(.365,.182,.091)],
        [.022,.028,.023,.016,.017,.003],lintel)
      path(b,[q(.019,.928,.113),q(.106,.911,.122),q(.192,.862,.128),
        q(.212,.807,.117),q(.167,.772,.116),q(.124,.808,.126),q(.142,.846,.129)],
        [.006,.022,.025,.031,.026,.018,.005],marble,6)
    }
  }
}

// The fractional component distinguishes the photographed lower
// sections without changing their CARVE or SCREEN_CARVING source.
function tint(b,at,part){
  for(let i=at+2;i<b.uv.length;i+=3)b.uv[i]+=part
}
// In Moser c the dark stay skirts each octagonal shaft. Its paired
// ends and short bindings are visible against the bright street below.
// Keep the wire in front of the tracery and clear of the post corners.
function tie(b,x,pitch,first,last){
  const stay=0x39363a,twist=0x514943
  const rod=(a,c,r=.012)=>b.rod(a,c,r,stay,b.level===2?7:4,r,METAL)
  const path=[[.247,1.966,-.133],[.214,1.956,-.157],[.177,1.934,-.189],
    [.099,1.913,-.237],[0,1.905,-.247],[-.099,1.913,-.237],
    [-.177,1.934,-.189],[-.214,1.956,-.157],[-.247,1.966,-.133]]
    .map(([u,y,z])=>[x+u,y,z])
  for(let j=1;j<path.length;j++)rod(path[j-1],path[j],.011)
  if(!last){
    const mid=x+.5*pitch
    rod(path[0],[mid,1.953,-.146],.013)
    rod([mid,1.953,-.146],[x+pitch-.247,1.966,-.133],.013)
  }
  for(const sign of joints){
    if(first&&sign<0||last&&sign>0)continue
    const u=x+.268*sign
    b.box(u,1.962,-.131,.021,.061,.044,twist,METAL)
    if(b.level!==2)continue
    b.rod([u,1.961,-.121],[x+.215*sign,1.96,-.101],.008,iron,5,.008,METAL)
    b.sweep([[u-.013,1.926,-.128],[u-.012,1.979,-.124],[u,1.988,-.151],
      [u+.007,1.958,-.168],[u+.009,1.879,-.154],[u-.009*sign,1.843,-.144]],
      [.003,.004,.004,.005,.004,.002],twist,METAL,5,2)
    b.rod([u,1.933,-.147],[u+.023*sign,1.874,-.139],.003,iron,4,.002,METAL)
  }
}
function section(b,y,z,n,pitch,low,seventh,nave=false){
  const tier=nave?'中殿上层':low?'下层':'上层'
  const width=n*pitch
  const bed=low&&b.level?CARVE+.25:0
  const cap=low?CARVE+.25:CARVE
  b.box(0,y-.098,z,9.6,.214,.447,lintel,bed)
  b.box(0,y+.068,z,width+.362,.141,.411,inside,bed)
  if(b.level){
    b.box(0,y+1.084,z,width+.38,.171,.417,inside,cap)
    b.box(0,y+1.148,z,width+.423,.044,.463,low?shade:seam,cap)
    if(seventh){
      for(let j=0;j<=n;j++)tie(b,(j-n*.5)*pitch,pitch,j===0,j===n)
    }else if(!nave)b.rod([-.5*width,y+1.962,z-.17],[.5*width,y+1.962,z-.17],.019,iron,5,.019,METAL)
  }
  for(let j=0;j<=n;j++){
    const x=(j-.5*n)*pitch
    if(!b.level){
      if(j<n)b.band([[x,y],[x,y+spring],[x+pitch/2,y+neck],[x+pitch,y+spring],[x+pitch,y]],z,.136,0,marble)
      b.pin(x,y+spring,z,3.286,.107,.056,trim,4)
      continue
    }
    b.box(x,y+.585,z,.273,1.067,.394,lintel,cap)
    b.repeat(tier+'立柱石栏',x,y,z,0,v=>{
      if(nave)return v.at(0,0,0,0,highPost,step/pitch,1/railScale,1)
      if(!low)return spirelet(v)
      const at=v.uv.length
      lowPost(v)
      tint(v,at,.25)
    },pitch/step,1,1)
    if(nave)b.repeat('中殿松果 '+j%3,x,y,z,0,v=>naveFlower(v,j%3,true),1,1/railScale,1)
    if(j===n)break
    const middle=x+.5*pitch
    b.repeat(tier+'山花石栏'+(seventh?' 北七':''),middle,y,z,0,v=>{
      if(low){
        const at=v.uv.length
        lowApron(v)
        lowerOpening(v,seventh)
        lowCrown(v)
        tint(v,at,.125)
      }
      else if(nave){
        apron(v)
        v.at(0,0,0,0,highOpening,step/pitch,1/railScale,1)
      }else{apron(v);opening(v);crown(v)}
    },pitch/step,1,1)
    if(nave)b.repeat('中殿石花 '+j%3,middle,y,z,0,v=>naveFlower(v,j%3,false),1,1/railScale,1)
    if(b.level===2&&low){
      const h=y+4.551
      b.rod([middle,h,z-.126],[middle+.5*pitch,h-.067,z-.112],.009,iron,4,.009,METAL)
      b.rod([middle,h,z-.126],[middle-.5*pitch,h-.067,z-.112],.009,iron,4,.009,METAL)
    }
  }
}

export function falconatura(b,y,z,low=false,seventh=false){
  // The roof at the main ridge has a closer rhythm and different finials.
  // Its dimensions are scaled to the clear run between the clerestory piers.
  b.at(0,y+(low?.1:0),z,0,v=>section(v,0,0,low?6:8,low?step:.962,low,seventh),1,low?1:.87,1)
}

export function naveScreen(b){
  const {pitch,count,z}=naveRail
  b.at(0,eaveHeight,z-9.62,0,v=>section(v,0,0,count,pitch,false,false,true),1,railScale,1)
}
