// Independent silhouettes on the two sides of the entrance. Each row
// records y, left and right in Terragio67's 3550 × 5550 frame, then the
// approximate front depth and convexity in metres. The revealed sides
// are modelled marble. The photograph stays on the carved face.
import {TAU,PORTICO,CAND,CARVE,METAL,marble,lintel,trim} from './stone.js'
import atlas from './west-carvings.json' with {type:'json'}

const scrolls=[
  [[1963,1154,1196,1.53,.019],[1972,1135,1226,1.54,.02],
   [1994,1121,1251,1.57,.04],[2026,1114,1264,1.59,.06],
   [2051,1116,1269,1.585,.066],[2084,1128,1264,1.56,.061],
   [2107,1120,1248,1.514,.035],[2121,1134,1234,1.496,.017],
   [2133,1151,1204,1.46,.027]],
  [[1962,2341,2380,1.53,.018],[1974,2320,2404,1.54,.02],
   [1997,2299,2425,1.57,.04],[2022,2290,2433,1.59,.06],
   [2062,2281,2428,1.585,.066],[2094,2285,2434,1.56,.061],
   [2119,2296,2420,1.514,.035],[2133,2312,2395,1.496,.02],
   [2140,2334,2377,1.46,.027]]
]
const angels=[
  [[2099,1058,1094,1.56,.024],[2108,1049,1127,1.585,.061],
   [2135,1045,1155,1.592,.073],[2161,1046,1169,1.56,.069],
   [2182,1076,1170,1.554,.069],[2199,1068,1184,1.562,.093],
   [2218,1062,1198,1.599,.134],[2241,1063,1205,1.643,.201],
   [2261,1080,1210,1.662,.205],[2277,1092,1203,1.643,.18],
   [2295,1096,1171,1.628,.172],[2304,1100,1151,1.591,.14],
   [2315,1107,1141,1.548,.113],[2318,1111,1130,1.501,.059]],
  [[2103,2445,2489,1.56,.034],[2116,2413,2496,1.586,.061],
   [2135,2391,2496,1.598,.08],[2160,2381,2490,1.56,.07],
   [2180,2370,2478,1.552,.069],[2194,2356,2487,1.564,.088],
   [2210,2342,2483,1.6,.144],[2230,2336,2481,1.65,.184],
   [2249,2339,2474,1.662,.198],[2260,2343,2459,1.644,.189],
   [2279,2385,2455,1.629,.166],[2296,2395,2451,1.592,.141],
   [2304,2406,2448,1.554,.109],[2310,2418,2431,1.501,.04]]
]
const tails=[
  [[2259,1068,1104,1.567,.031],[2302,1071,1100,1.596,.055],
   [2346,1072,1101,1.58,.05],[2371,1076,1102,1.563,.036],
   [2381,1058,1110,1.537,.035],[2397,1049,1125,1.56,.048],
   [2412,1046,1119,1.59,.052],[2433,1054,1105,1.57,.047],
   [2444,1064,1094,1.53,.021],[2451,1044,1073,1.47,.034],
   [2484,1043,1090,1.421,.056],[2501,1044,1092,1.391,.053],
   [2541,1044,1066,1.329,.032],[2559,1046,1077,1.34,.035],
   [2576,1046,1067,1.304,.022]],
  [[2263,2450,2488,1.59,.026],[2311,2449,2478,1.597,.053],
   [2349,2444,2475,1.584,.039],[2362,2437,2475,1.55,.04],
   [2372,2422,2481,1.551,.037],[2389,2426,2498,1.57,.055],
   [2404,2434,2506,1.584,.058],[2421,2440,2497,1.576,.053],
   [2436,2462,2490,1.52,.021],[2443,2471,2502,1.47,.038],
   [2464,2458,2501,1.438,.057],[2484,2454,2501,1.417,.051],
   [2509,2464,2501,1.361,.05],[2541,2480,2501,1.325,.029],
   [2547,2463,2503,1.338,.041],[2562,2468,2504,1.309,.024]]
]
// Mane, eye sockets, muzzle, mouth and the two paws under each mask.
const masks=[
  [[1829,651,761,1.752,.076],[1846,620,786,1.791,.131],
   [1874,603,795,1.824,.208],[1913,611,808,1.862,.259],
   [1941,621,809,1.768,.196],[1972,622,814,1.824,.253],
   [2001,625,811,1.879,.303],[2022,626,808,1.851,.261],
   [2037,627,808,1.746,.123],[2052,624,805,1.683,.071],
   [2071,628,804,1.787,.124],[2087,623,806,1.793,.159],
   [2098,617,812,1.719,.109],[2112,613,816,1.674,.087]],
  [[1829,2755,2861,1.75,.083],[1848,2743,2895,1.791,.138],
   [1874,2723,2912,1.824,.198],[1913,2711,2902,1.861,.251],
   [1942,2715,2898,1.768,.201],[1978,2711,2890,1.818,.242],
   [2009,2712,2891,1.872,.317],[2029,2713,2891,1.84,.25],
   [2042,2712,2894,1.748,.126],[2058,2711,2896,1.685,.078],
   [2076,2711,2897,1.79,.129],[2094,2708,2899,1.79,.162],
   [2108,2704,2908,1.72,.114],[2116,2702,2909,1.67,.073]]
]

function point(u,v,z){
  return [(u/7.1-250)*5/202,(691-v*782/5550)*10.3/410,z]
}

function tile(key,u,v){
  const [x,y,w,h]=atlas.returns[key]
  return [x+u*w,y-v*h]
}

function surface(b,cols,rows,vertex,color=0xffffff){
  const first=b.uv.length,points=[],uv=[]
  for(let i=0;i<=rows;i++){
    const row=[]
    for(let j=0;j<=cols;j++){
      const [point,map]=vertex(j/cols,i/rows)
      row.push(point)
      uv.push(...map,PORTICO)
    }
    points.push(row)
  }
  b.skin(points,color,PORTICO,false)
  for(let i=0;i<uv.length;i++)b.uv[first+i]=uv[i]
}

function facing(b,project,rows,base,kind){
  const first=b.uv.length
  const steps=b.level===2?22:8
  const uv=[]
  const points=rows.map(([v,l,r,z,d])=>Array.from({length:steps+1},(_,i)=>{
    const s=i/steps,u=l+(r-l)*s
    let w=Math.sin(Math.PI*s)
    if(kind==='mask'){
      w=Math.pow(w,1.55)
      if(v>1900&&v<1960)w-=.317*Math.exp(-((s-.5)**2)/.061)*Math.sin(TAU*(s-.5))**2
    }
    if(kind==='paw')w=.44*w+.56*Math.abs(Math.sin(2*TAU*s))
    if(kind==='head'&&v<2201)w*=.879+.119*Math.cos(5*TAU*s)
    uv.push(...project(u/7.1,v*782/5550),PORTICO)
    if(kind==='mask'||kind==='paw'){
      // Project onto the larger measured shoulder. Each paw uses its
      // own crop, so the rings held between the jaws stay distinct.
      const s=u>1775?1:-1
      const x=s*3.49+(u-(s<0?714:2810))*.00323
      const h=9.039+(2216-v)*.003102
      const offset=kind==='paw'?.218:.258+.291*Math.min(1,Math.max(0,(2115-v)/246))
      return [x,h,z+offset-d*(1-w)]
    }
    const pt=point(u,v,z-d*(1-w))
    const a=kind==='volute'?.143:kind==='head'?.065:.04
    pt[0]=(u-1768.5)*.003292
    pt[1]=9.988+(1955-v)*.003223
    pt[2]+=a
    return pt
  }))
  b.skin(points,0xffffff,PORTICO,false)
  for(let i=0;i<uv.length;i++)b.uv[first+i]=uv[i]
  const volute=kind==='volute'
  const sign=Math.sign(points[0][0][0])
  const segments=b.level===2?8:4
  // The head is carved in the round. Roll the return back into the
  // jamb and under the chin, instead of extruding a straight silhouette.
  const turn=([x,y,z],t)=>{
    const shift=kind==='head'?.238:kind==='scroll'?.085:0
    const high=kind==='head'?Math.max(0,9.664-y):0
    return [x+sign*shift*t,y+high*t*.295,base+(z-base)*Math.cos(t*Math.PI*.5)]
  }
  const sides=line=>{
    const strips=line.map(p=>Array.from({length:segments+1},(_,i)=>turn(p,i/segments)))
    if(!volute){
      b.skin(strips,marble,CARVE,false)
      return
    }
    const key=sign<0?'northScroll':'southScroll'
    surface(b,segments,line.length-1,(u,v)=>{
      const [x,y,z]=strips[Math.round(v*(line.length-1))][Math.round(u*segments)]
      return [[x,y,z],tile(key,v,u)]
    })
  }
  sides(points.map(row=>row[0]))
  sides(points.map(row=>row[steps]))
  sides(points[0])
  sides(points.at(-1))
}

function reveals(b){
  const rows=b.level===2?134:24
  for(const sign of [-1,1]){
    const key=sign<0?'northReturn':'southReturn'
    surface(b,14,rows,(u,v)=>{
      const w=sign<0?1-u:u
      const depth=.274+w*1.374
      const width=2.388-.021*Math.sin(w*Math.PI)-.012*Math.sin(w*TAU*3)
      return [[sign*width,(1-v)*8.654,depth],tile(key,u*(sign<0?.925:.98),v)]
    })
    b.box(sign*2.44,4.35,.273,.063,8.694,.041,lintel,CARVE)
    b.box(sign*2.435,4.359,1.626,.066,8.712,.048,trim,CARVE)
    b.box(sign*2.452,4.92,1.682,.049,9.84,.121,marble,CARVE)
  }
  const depth=1.722
  surface(b,b.level===2?104:24,16,(u,v)=>{
    const ridge=Math.exp(-((u-.45)**2)/.012)*Math.sin(Math.PI*v)
    return [[(u-.5)*4.911,9.976+.269*v-.062*ridge-.013*Math.cos(TAU*5*u),depth-v*1.499],
      tile('lintel',v,u)]
  },0xe1d8ce)
}

// Dattola and Con-19111 both show a pale inset slab with two opposed
// dark arcs and a small square cover on the approach. Its proportions
// are taken from the sill width, not from construction measurements.
function threshold(b){
  b.box(0,.004,.736,5.012,.007,1.132,0xe1d6c2,CARVE)
  b.box(0,.003,2.277,5.031,.005,1.946,0xaca7a3,CARVE)
  for(const sign of [-1,1]){
    b.box(0,.008,.736+sign*.532,5.034,.011,.069,0x474134,METAL)
    b.box(0,.015,.736+sign*.496,5.032,.004,.009,0x887055,METAL)
    b.box(sign*2.49,.008,.736,.034,.01,1.079,0x463932,METAL)
    function rail(r,h,z){
      let last
      for(let i=0;i<=28;i++){
        const a=(i/28-.5)*2.327
        const x=sign*(.172+r*Math.cos(a))
        const p=[x,h,.736+.557*Math.sin(a)]
        if(last)b.rod(last,p,z,sign>0?0x79624d:0x80674f,5,z,METAL)
        last=p
      }
    }
    const p=(a,r)=>[sign*(.172+r*Math.cos(a)),.012,.736+.557*Math.sin(a)]
    for(let i=0;i<28;i++){
      const a=(i/28-.5)*2.327,c=a+2.327/28
      b.face(p(a,.473),p(a,.596),p(c,.596),p(c,.473),0x454641,METAL)
    }
    if(b.level===2)for(const r of [.478,.491,.579,.592])rail(r,.013,.0043)
  }
  b.box(.012,.007,2.163,.276,.006,.287,0x514a40,METAL)
  b.box(.012,.011,2.163,.242,.004,.248,0x816946,METAL)
}

export function portalCarvings(b,project){
  for(let i=0;i<2;i++){
    facing(b,project,scrolls[i],.691,'volute')
    facing(b,project,angels[i],.914,'head')
    facing(b,project,tails[i],.728,'scroll')
    facing(b,project,masks[i],1.715,'mask')
    for(const c of (i?[2734,2872]:[654,778])){
      const v=i?2101:2093
      facing(b,project,[[v,c-34,c+31,1.749,.061],[v+26,c-49,c+46,1.782,.082],
        [v+61,c-53,c+53,1.863,.078],[v+77,c-51,c+52,1.857,.061],
        [v+93,c-48,c+44,1.813,.08],[v+104,c-41,c+36,1.687,.05]],1.751,'paw')
    }
  }
  reveals(b)
  threshold(b)
}
