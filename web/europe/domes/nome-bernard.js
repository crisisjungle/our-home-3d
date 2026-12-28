// Santissimo Nome, chapel 11 in the plan legend. Local u increases from the
// church floor toward the reredos; v runs from the viewer's left to right.
// The 35 mm exposure supplies the overall setting, the 69 mm the two works.
// Coordinates and photo controls are in scripts/europe/domes/bernardo.py.
import { Color } from 'three'
import { PI, tex, lit, frame } from './stonework.js'
import { barrel, pair } from './sanctuary.js'
import { prayerDesk,kneeling } from './nome-seats.js'
import { bernardVault, confessionals, confessionBlocked } from './nome-returns.js'
import ground from '../../../scripts/europe/domes/bernardo_floor.json'

const gold=0xc39a58,high=0xf4d294,bronze=0x79522e,dusk=0x48372b
const blanco=0xe5ded1,pearl=0xc8bdad,slate=0x494343,green=0x34403e,rosso=0x75453e
const face=(name,gain=1.28)=>tex(name,0xffffff,null,gain)

// The white returns carry individual gilt sconces. Their other side is
// occluded in 011. Use the white strip on the left for the matching stone.
function returns(b,s){
  const z=s*2.484,cap=face(s<0?'bernardCap':'bernardCapR')
  b.frame(1.635,z,s*(PI/2+.131),()=>{
    b.wall(-.027,.166,0,3.224,.932,0x95806a)
    for(let i=0;i<7;i++){
      const stone=tex('bernardCarrara',0xffffff,(_,k)=>{
        const v=(k<2?0:1),offset=((i+2)*7%11)/22
        return [i%2===Number(k===1||k===2)?0:1,offset+v*.53]
      },1.075)
      b.wall(-.028,1.091,(i-3)*.461,.461,5.104,stone)
    }
    b.wall(-.033,6.178,0,3.217,.739,0xbda48e)
    for(const [y,t,h,m] of [[.159,.141,.105,0x574839],[.874,.083,.112,slate],
      [.973,.124,.197,pearl],[1.087,.041,.093,blanco],[6.104,.062,.13,slate],
      [6.859,.088,.108,bronze],[6.932,.15,.148,pearl],
      [7.082,.204,.19,0xbaab98],[7.26,.066,.238,blanco],[7.315,.071,.257,pearl]]){
      b.box(-h*.5,y+t*.5,0,h,t,3.282,m)
    }
    // Return pilaster, visible immediately outside the white strip in 011.
    const k=s*1.041
    b.box(-.084,3.494,k,.211,6.604,.681,0x7f807a)
    const end=k+s*.349
    b.surface([[-.197,1.101,end],[.013,1.101,end],[.013,6.123,end],[-.197,6.123,end]],
      face('bernardRose',.93))
    b.wall(-.198,1.101,k,.676,5.038,face('bernardRose',.946))
    b.wall(-.238,6.139,k,.784,.731,cap)
    b.box(-.171,.971,k,.221,.129,.768,pearl)
    b.box(-.146,6.129,k,.197,.071,.728,green)
    // Narrow gilt stem, bowl and small lamp. Its reflection is local.
    const v=-.085*s,y=2.452
    b.box(-.042,y-.361,v,.068,.113,.087,bronze)
    b.disc(-.081,y-.361,v,.062,.107,bronze,10)
    let last
    for(let i=0;i<=8;i++){
      const a=i*PI/16,p=[-.062-.227*Math.sin(a),y-.355*Math.cos(a),v]
      if(i)b.beam(last,p,.031,gold)
      last=p
    }
    b.lathe(-.289,v,[[y-.147,.026],[y-.103,.055],[y-.074,.042],
      [y-.04,.083],[y-.028,.042],[y,.069]],bronze,10)
    b.bead(-.289,y+.047,v,.046,lit(0xffdb9f),9,.058)
  })
}

// Half-pilasters on either side of the red stone return. The two Composite
// capitals are separate crops. The photograph ends below the high vault.
function wall(b,w,spring,rise,d){
  const r=w/2
  b.wall(d,-.04,0,5.47,spring+rise+.09,0x95816c)
  for(const s of pair){
    returns(b,s)
    const z=2.033*s
    b.surface([[0,-.02,s*r],[d,-.02,s*2.728],[d,7.29,s*2.728],[0,7.29,s*r]],0xc4b6a7)
    b.frame(d/2,s*r,s*PI/2,()=>b.wall(0,7.202,0,d+.04,spring-7.132,0x998978))
    b.surface([[0,7.215,s*r],[d,7.215,s*2.728],[d,7.215,s*r]],pearl)
    b.box(3.305,3.59,z,.462,6.87,.704,0x767365)
    b.wall(3.068,1.052,z,.668,5.087,face(s<0?'bernardCurve':'bernardRose',1.13))
    for(const [y,h,depth,width,m] of [
      [.148,.613,.539,.733,pearl],[.761,.069,.559,.758,0x9a8a79],
      [.83,.04,.652,.823,blanco],[.87,.059,.587,.764,slate],
      [.929,.057,.646,.821,pearl],[.986,.027,.679,.841,blanco],
      [1.013,.04,.587,.795,slate],[1.053,.029,.544,.743,0x645e57],
      [6.112,.036,.488,.676,slate],[6.148,.709,.454,.663,bronze],
      [6.857,.074,.579,.886,0x997f5f]
    ]) b.box(d-depth/2,y+h*.5,z,depth,h,width,m)
    b.wall(3.023,.169,z,.729,.572,face('bernardCarrara',1.081))
    frame(b,3.014,.198,z,.611,.545,.019,.008,slate)
    b.surface([[3.045,6.139,z-.327],[3.045,6.139,z+.327],
      [2.967,6.902,z+.443],[2.967,6.902,z-.443]],face(s<0?'bernardCap':'bernardCapR'))
    b.box(3.284,3.997,s*2.548,.348,5.913,.376,pearl)
    b.wall(3.097,1.054,s*2.548,.372,5.084,face('bernardCarrara',1.13))
    b.wall(3.087,6.139,s*2.548,.372,.814,face('bernardCarrara',.91))
    b.wall(3.326,.146,s*1.537,.391,2.49,face('bernardStone'))
  }
  // The band at the top of 011 curves away from the viewer in the centre.
  const a=(v,h,off)=>[3.36-.063*v*v-off,h,v]
  const band=tex('bernardCrest',0xffffff,([,y,z])=>[.5+z/5,(y-7.082)/.249])
  for(const [lo,hi,offset,m] of [[6.95,7.001,.02,dusk],[7.001,7.082,.071,blanco],
    [7.082,7.331,.102,band],[7.331,7.379,.148,pearl],[7.379,7.426,.172,blanco]]){
    for(let i=0;i<16;i++){
      const z=-2.493+i*4.986/16,t=z+4.986/16
      b.surface([a(z,lo,offset),a(t,lo,offset),a(t,hi,offset),a(z,hi,offset)],m)
      b.surface([[d,lo,z],[d,lo,t],a(t,lo,offset),a(z,lo,offset)],pearl)
      if(hi===7.426)b.surface([a(z,hi,offset),a(t,hi,offset),[d,hi,t],[d,hi,z]],pearl)
    }
  }
  bernardVault(b,d,w)
  barrel(b,0,d,w,spring,rise,0x827464,0x9e8b70,2)
}

// Preserve the shoulder cut-outs in Ricciolini's 1751 canvas. The stepped
// frame and roses are projected from 011 onto the different depths. No part
// of the small Saint Vincent Ferrer panel is included in the upper picture.
function ricciolini(b){
  const wall=tex('bernardWall',0xffffff,([,y,z])=>{
    const k=1213.043/(14.107+.0936*(y-1.621))
    return [(502.4+2*z*k-202)/596,(880-978+2.009*k*(y-1.621))/797]
  },1.25)
  b.wall(3.388,2.321,0,3.438,4.644,wall)
  const p=tex('chapel1',0xffffff,([,y,z])=>[.5+z/1.966,(y-2.509)/3.89],1.23)
  b.wall(3.31,2.509,0,1.966,2.866,p)
  b.wall(3.31,5.375,0,1.728,.16,p)
  b.disc(3.31,5.535,0,.864,.864,p,36,0,PI)
  // Offsets along the right and left shoulders were read separately from
  // the two exposures. Only the projecting and recessed faces are joined.
  // The recess extends to the inner edge of the rebate, with no floating
  // image or freestanding columns in front of the canvas.
  const edge=([u,h,z,r,top,foot])=>{
    const y0=(top*top-h*h-r*r)/(2*(top-h))
    const alpha=Math.atan2(h-y0,r),width=top-y0
    const arc=Array.from({length:37},(_,i)=>{
      const a=alpha+i*(PI-2*alpha)/36
      return [u,y0+width*Math.sin(a),width*Math.cos(a)]
    })
    return [[u,foot,z],[u,h,z],...arc,[u,h,-z],[u,foot,-z]]
  }
  let prev
  for(const level of [
    [3.31,5.375,.983,.864,6.399,2.509],
    [3.266,5.401,1.014,.899,6.441,2.47],
    [3.285,5.493,1.095,.965,6.515,2.442],
    [3.238,5.542,1.132,.99,6.566,2.413],
    [3.206,5.573,1.177,1.023,6.599,2.381],
    [3.25,5.614,1.215,1.041,6.644,2.354],
    [3.315,5.682,1.298,1.142,6.723,2.321],
    [3.388,5.704,1.321,1.176,6.751,2.298],
  ]){
    const current=edge(level)
    if(prev)for(let i=0;i<current.length;i++){
      const j=(i+1)%current.length
      b.surface([prev[i],prev[j],current[j],current[i]],wall)
    }
    prev=current
  }

}

function reliquary(b){
  const y=1.924,x=2.235
  const frame=tex('bernardOvolo',0xffffff,([,h,z])=>[.5+z/.846,.5+(h-y)/.937],1.3)
  b.disc(2.27,y,0,.401,.446,dusk,36)
  b.disc(2.251,y,0,.316,.352,face('bernardFerrer',1.4),40)
  for(const [r,h,t,depth,m] of [[.414,.452,.046,.042,frame],[.368,.406,.039,.064,frame],
    [.329,.367,.016,.053,frame],[.313,.351,.008,.031,bronze]]){
    b.ring(2.277,y,0,r,h,t,depth,m,40)
  }
  for(const s of pair){
    b.ring(2.328,2.316,.192*s,.103,.135,.023,.073,gold,12,0,PI)
    b.bead(2.275,2.313,.269*s,.028,bronze,7)
    b.beam([2.281,2.432,.182*s],[2.281,2.366,.09*s],.018,high)
  }
  b.lathe(2.278,0,[[2.367,.081],[2.389,.096],[2.419,.091,bronze],
    [2.436,.057,high],[2.455,.034,bronze],[2.479,.047],[2.506,.022,high]],gold,10)
  for(let i=0;i<9;i++){
    const a=PI*(i+.5)/9
    b.bead(2.278-.076*Math.sin(a),2.411,.081*Math.cos(a),.014,i%2?gold:high,6,.027)
  }
  b.box(2.275,2.644,0,.033,.287,.03,gold)
  b.box(2.257,2.643,0,.012,.281,.01,high)
  b.box(2.274,2.712,0,.036,.026,.201,gold)
  b.close(()=>{
    for(let i=0;i<32;i++){
      const a=i*PI/16
      b.bead(x-.015,y+.431*Math.cos(a),.393*Math.sin(a),.009,high,5)
    }
  })
}

const wax=0xfffff2,flame=lit(0xffe1a2)
function taper(b,s,d){
  const x=2.594,z=s*d
  // Read the turned profile in the 1900 px original. Reuse the visible
  // relief on the backs of the six stems where the photograph has no data.
  const levels=[[2970,52],[2930,51],[2913,31],[2890,39],[2850,37],[2813,26],
    [2801,37],[2791,31],[2761,19],[2740,37],[2710,24],[2689,45],[2664,35],
    [2641,17],[2628,27],[2615,17],[2602,32],[2590,27],[2579,16],[2558,12],
    [2530,14],[2513,21],[2500,13],[2491,18],[2478,13],[2468,12],[2457,18],
    [2445,26],[2430,46],[2424,50],[2414,48]]
  const profile=levels.map(([y,r])=>[1.447+(2970-y)*.001447,.001579*r])
  const stem=tex('bernardTaper',0xffffff,([,y,v])=>[.5+(v-z)/.217,(y-1.447)/.815],1.57)
  b.lathe(x,z,profile,stem,10)
  b.cylinder(x,z,2.252,3.134,.0185,wax,9)
  b.bead(x,3.17,z,.023,flame,7,.038)
  b.close(()=>{
    for(const y of [1.607,1.675,1.928])for(const t of pair){
      b.bead(x-.047,y,z+.055*t,.019,high,5,.032)
    }
  })
}

function altar(b){
  // Two separate shelves, marble and inlaid panels below the altar cloth.
  b.box(3.207,1.256,0,.621,2.228,2.54,0x5b4940)
  b.box(2.687,.635,0,1.256,.943,2.531,rosso)
  b.wall(2.048,.158,0,2.434,.909,green)
  b.disc(2.035,.681,0,.326,.328,0x273435,26)
  b.ring(2.036,.681,0,.355,.357,.034,.044,gold,26)
  b.box(2.513,1.107,0,.861,.046,2.682,pearl)
  b.box(2.875,1.418,0,.91,.058,2.774,bronze)
  b.box(3.116,1.886,0,.423,.873,2.461,0x654840)
  b.box(3.052,2.341,0,.64,.051,2.572,pearl)
  b.box(3.052,2.286,0,.682,.055,2.608,bronze)
  for(let i=0;i<6;i++){
    b.wall(2.88,1.462,(i-2.5)*.401,.398,.782,face('bernardPavonazzetto'))
    b.wall(2.233,1.124,(i-2.5)*.426,.426,.291,face('bernardMensa'))
  }
  for(let i=0;i<10;i++){
    const v=(i-4.5)*.2656,h=1.124
    const m=tex('bernardLace',0xffffff,([,y,z])=>[(i%2+(z-v)/.2656+.5)/2,(y-h+.148)/.148],1.24)
    b.wall(2.026,h-.068,v,.2656,.068,m)
    b.disc(2.026,h-.068,v,.1328,.08,m,9,PI,PI*2)
  }
  for(const s of pair){
    b.wall(2.041,.163,s*1.024,.195,.839,rosso)
    frame(b,2.038,.163,s*1.024,.232,.839,.028,.031,gold)
    for(const d of [.529,.858,1.162])taper(b,s,d)
    b.cylinder(2.164,s*.659,1.136,1.384,.051,0x933637,9)
  }
  // The small cobalt vase is visible against the lace and oval frame.
  b.lathe(2.104,0,[[1.126,.053],[1.148,.052],[1.183,.071],[1.255,.068],
    [1.286,.032],[1.318,.035]],0x1c2a52,10)
  for(let i=0;i<9;i++){
    const a=i*2.336,z=.139*Math.sin(a),u=2.103+.093*Math.cos(a),y=1.441+i*.027
    b.beam([2.104,1.289,0],[u,y,z],.006,green)
    for(const t of pair)b.bead(u+t*.012,y,z,.028,t<0?0x8a4851:0x572639,6,.036)
  }
  reliquary(b)
}

// The rail is open between the two panelled pedestals. The turned marble
// stems have pale reflective ridges. The treads continue at either side.
function communionRail(b,w){
  const left=.896
  b.box(1.772,.054,0,3.512,.136,w,slate)
  b.box(1.77,.12,0,3.508,.04,w+.011,pearl)
  b.box(1.086,.177,0,.353,.058,2.641,blanco)
  b.box(1.068,.208,0,.31,.022,2.603,slate)
  b.box(1.09,.682,0,.294,.042,2.56,slate)
  b.box(1.087,.722,0,.337,.039,2.612,pearl)
  b.box(left+.179,.759,0,.358,.034,2.648,tex('stone',0xe0e7ff,null,1.08))
  for(const s of pair){
    for(const [off,v,t,q] of [[.036,1.218,.182,.024],[0,1.008,.25,.033]]){
      b.box(.916+off+.127,.435,v*s,.254,.472,t,pearl)
      frame(b,.916+off,.216,v*s,t,.453,q*.714,.018,blanco)
      b.wall(.908+off,.236,v*s,t-q*1.5,.412,face('bernardInlay'))
      frame(b,.908+off,.236,v*s,t-q*1.5,.412,.01,.007,slate)
    }
    if(s<0)continue
    b.cylinder(1.119,s*2.028,.156,.855,.019,bronze,7)
    b.bead(1.119,.88,s*2.028,.034,gold,8)
    for(let i=0;i<18;i++){
      const point=t=>[1.119,.524-.263*t*(1-t),s*(1.291+.737*t)]
      b.beam(point(i/18),point((i+1)/18),.009,i%2?high:gold)
    }
  }
  // In the full-size image, the bright central ridges stand about 69 px
  // apart. Ten stems fit the measured clear width. The top and bottom
  // mouldings with pale veining remain bright against the darker altar.
  // In the 1000 px reproduction the brightest ridge lies at row 1218.
  // Retain its narrow specular band without bleaching the rose stone.
  const light=tex('stone',0xe0cbd9,null,.94),flare=tex('stone',0xf1f1ff,null,2.06)
  const ridge=tex('stone',0xf4efff,null,1.23)
  const stone=0x805854,pink=0xb89385
  for(let i=0;i<10;i++){
    const z=(i-4.5)*.1687
    b.lathe(1.073,z,[[.214,.068],[.242,.069,light],[.271,.046,stone],
      [.286,.043,pink],[.309,.047,light],[.329,.052,ridge],[.358,.057,light],
      [.373,.044,stone],[.389,.042,rosso],[.413,.058,pink],[.428,.066,pink],
      [.449,.073,ridge],[.465,.073,flare],[.479,.064,light],[.502,.052,pink],
      [.544,.039,stone],[.561,.045,light],[.578,.041,rosso],[.589,.057,pink],
      [.605,.052,light],[.639,.054,stone],[.647,.068,pink],[.674,.072,light]],rosso,10)
  }

}

// The two oblique rows belong to the dated 2015 arrangement. They are
// independent chairs, facing the high altar. Leave the stone inlay visible.
const wood=0x8c6b4e
const chairs=[]
for(const [u,v] of [[-2.095,-1.228],[-2.234,.398]]){
  for(let i=0;i<5;i++)chairs.push([u+i*.332,v+i*.204,PI/2+.551])
}
export function bernardBlocked(u,v){
  if(kneeling(u,v)||confessionBlocked(u,v))return true
  if(u>-.62&&Math.abs(v)<1.189)return true
  return chairs.some(([a,c])=>Math.hypot(u-a,v-c)<.405)
}

function chiavari(b,x,z,y,a,h=.805,cushion=blanco){
  b.frame(x,z,a,()=>{
    b.lathe(0,0,[[y+.386,.166],[y+.401,.182],[y+.43,.18],[y+.443,.149]],cushion,18)
    for(const s of pair)for(const t of pair){
      const u=.139*s,v=.143*t
      b.cylinder(u,v,y,y+.421,.0092,wood,6,.015)
      b.close(()=>{
        for(const height of [.057,.193,.334])b.cylinder(u,v,y+height,y+height+.023,.0152,0xb3905c,6)
      })
    }
    for(const s of pair){
      const v=s*.143
      b.beam([-.139,y+.396,v],[-.191,y+h-.039,v],.024,wood)
      b.box(0,y+.186,v,.284,.017,.017,wood)
      b.box(.139*s,y+.135,0,.017,.017,.283,wood)
    }
    for(const s of pair){
      b.beam([-.169,y+.548,0],[-.169,y+.576,.143*s],.022,wood,.024)
      b.disc(-.215,y+h-.032,.138*s,.029,.031,wood,10)
    }
    b.box(-.191,y+h-.032,0,.027,.061,.282,wood)
    b.wall(-.209,y+h-.059,0,.276,.057,0x916d48)
  })
}
function seating(b){
  const cushion=tex('stone',0xe5e3f0,null,1.06)
  for(const [u,v,a] of chairs)chiavari(b,u,v,0,a,.805,cushion)
  for(let i=-2;i<=2;i++)chiavari(b,-.201,.386*i,0,PI,.765,cushion)
  prayerDesk(b)
  for(const s of pair){
    for(const x of [1.601,2.054]){
      chiavari(b,2.208,s*x,.148,PI,.847,x<1.8?0x862e31:blanco)
    }
    const v=s*.552
    b.box(1.609,.549,v,.394,.076,.452,0x691120)
    b.box(1.852,.837,v,.056,.58,.447,0x6d1625)
    b.wall(1.818,.581,v,.428,.493,face('bernardSeat'))
    b.disc(1.818,1.074,v,.216,.078,0x912339,18,0,PI)
    b.ring(1.824,1.074,v,.241,.104,.024,.037,high,16,0,PI)
    for(const t of pair){
      b.box(1.841,.831,v+t*.226,.067,.5,.031,gold)
      b.box(1.663,.818,v+t*.248,.43,.026,.046,gold)
      b.cylinder(1.469,v+t*.205,.149,.811,.021,bronze,7)
      b.cylinder(1.807,v+t*.205,.149,.581,.021,bronze,7)
    }
  }
}

// Dark chest below the left plinth and the shorter right-hand flower stand.
// The side and back of each are obscured, so use undecorated returns there.
function furnishings(b){
  b.box(1.831,.431,-1.859,.354,.564,.816,0x1b1513)
  b.box(1.826,.736,-1.859,.433,.045,.899,0x2a2422)
  b.box(1.816,.675,-1.859,.392,.031,.842,0x130f0d)
  b.box(1.811,.218,-1.859,.398,.115,.857,0x241917)
  frame(b,1.647,.279,-1.859,.746,.368,.038,.03,0x1d1512)
  for(const v of [-2.225,-1.483])b.box(1.613,.438,v,.05,.499,.022,0x1a1412)
  b.lathe(1.792,2.298,[[.151,.142],[.181,.14],[.215,.094],[.867,.069],
    [.947,.135],[.983,.161],[1.012,.161]],0x29201c,8)
  b.lathe(1.792,2.298,[[1.012,.067],[1.064,.105],[1.108,.093]],0x172520,9)
  for(let i=0;i<13;i++){
    const a=i*2.4,z=2.298+.094*Math.sin(a),u=1.792+.092*Math.cos(a),y=1.13+(i%4)*.023
    b.beam([1.792,1.079,2.298],[u,y,z],.01,0x284825)
    b.bead(u,y,z,.025,i%4===0?0xb34e62:0xe8e1d2,6,.033)
  }
}

// The ground is lit less strongly directly under the close-packed chairs.
// This falloff follows the leg locations so the shadows do not repeat the
// photographed silhouettes of the original congregation or pews.
function stonePanel(b,quad,y,m,n=1,k=1,shade=1){
  const {map,color,gain=1}=typeof m==='number'?{color:m}:m
  const rgb=new Color(color).toArray()
  const material={map,color,vertex:([u,,v])=>{
    let mask=1
    if(u<0){
      let dist=Infinity
      for(const [x,z]of chairs)dist=Math.min(dist,(u-x)**2+(v-z)**2)
      mask-=.413*Math.exp(-dist/.097)
    }else{
      const x=Math.max(0,Math.abs(v)-1.269)
      mask-=.31*Math.exp(-x*x/.179-(u-.696)**2/.418)
    }
    return rgb.map(c=>c*mask*gain*shade)
  }}
  const at=(i,j)=>{
    const s=i/n,t=j/k,weights=[(1-s)*(1-t),s*(1-t),s*t,(1-s)*t]
    const coord=a=>weights.reduce((p,r,h)=>p+quad[h][a]*r,0)
    return [[coord(0),y,coord(1)],[s,t]]
  }
  for(let i=0;i<n;i++)for(let j=0;j<k;j++){
    const pts=[at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1)]
    b.surface(pts.map(v=>v[0]),material,map?pts.map(v=>v[1]):null)
  }
}
function inset(distance){
  const pts=ground.outline
  const normals=pts.map(([x,z],i)=>{
    const [u,v]=pts[(i+1)%4],r=Math.hypot(u-x,v-z)
    return [(z-v)/r,(u-x)/r]
  })
  return pts.map(([x,z],i)=>{
    const [p,q]=normals[i],[u,v]=normals[(i+3)%4]
    const t=distance/(1+p*u+q*v)
    return [x+t*(p+u),z+t*(q+v)]
  })
}
function pavement(b){
  // Bound the insert by the dark oblique stone strips. They end the
  // neighbouring concentric bands without blank rectangular cut-offs.
  const zones=[[-3.397,.701],[-.855,2.063],[.017,2.224]]
  for(let i=1;i<zones.length;i++){
    const [x,v]=zones[i-1],[X,V]=zones[i]
    stonePanel(b,[[x,-v],[x,v],[X,V],[X,-V]],.002,0xb8babe,30,i===1?24:7)
  }
  const width=ground.bandWidth
  stonePanel(b,inset(width),.006,face('bernardBianco',1.57),16,8)
  for(const [a,c,plain]of [[0,.031,true],[.031,width-.032,false],[width-.032,width,true]]){
    const A=inset(a),C=inset(c)
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      const stone=plain?0x61565a:face(i%2?'bernardSenese':'bernardPeach',1.31)
      if(i%2)stonePanel(b,[A[i],C[i],C[j],A[j]],.006,stone,1,12)
      else stonePanel(b,[A[i],A[j],C[j],C[i]],.006,stone,12,1)
    }
  }
  const [alpha,beta,gamma]=ground.arc
  const bow=(v,i)=>[alpha*v*v+beta*v+gamma+i,v]
  for(let i=0;i<32;i++){
    const v=-1.572+i*.09825,c=v+.09825
    stonePanel(b,[bow(v,0),bow(v,.17),bow(c,.17),bow(c,0)],.006,0x706f74)
  }
  for(const s of pair){
    const edge=(u,i)=>[u,s*(u*ground.side[i][0]+ground.side[i][1])]
    const corner=[.017,s*1.998],end=[.017,s*2.236]
    stonePanel(b,[corner,end,edge(-.855,1),edge(-.855,0)],.009,0x777578,1,9)
    stonePanel(b,[edge(-.855,0),edge(-.855,1),edge(-3.397,1),edge(-3.397,0)],.009,0x777578,1,24)
  }
  // Close the two extrapolated ends at the head of the pews.
  stonePanel(b,[[-3.396,-.781],[-3.396,.781],[-3.265,.605],[-3.265,-.605]],
    .006,0x777578,18,1)
  stonePanel(b,[[-.212,-1.938],[-.212,1.938],[.016,1.978],[.016,-1.978]],
    .006,0x6c6c72,28,2)
  stonePanel(b,[[.017,-2.259],[.017,2.259],[3.57,2.702],[3.57,-2.702]],
    .148,0x999395,30,17)
}

export function bernardChapel(b,w,spring,rise,d){
  wall(b,w,spring,rise,d)
  ricciolini(b)
  altar(b)
  communionRail(b,w)
  pavement(b)
  seating(b)
  furnishings(b)
  confessionals(b)
}
