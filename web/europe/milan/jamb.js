// West portal, in metres from the sill. South has the surveyed carving.
// North has independent photographic relief on the common moulding profile.
// Pixel coordinates refer to Terragio67's uncropped 3550 × 5550 plate.
import data from './jamb.json' with {type:'json'}
import {PORTICO,CAND,trim,marble,lintel,shade} from './stone.js'
const decode=s=>Uint8Array.from(atob(s),v=>v.charCodeAt(0))
const panels=[decode(data.N),decode(data.S)]

function garland(b,s,uv){
  const {n,m}=data
  const z=panels[+(s>0)]
  const cols=[3,12,n][b.level],rows=[13,74,m][b.level]
  const first=b.uv.length,rings=[],map=[]
  for(let i=0;i<=rows;i++){
    const row=[],t=i/rows
    for(let j=0;j<=cols;j++){
      const k=s>0?j/cols:1-j/cols
      const x=3.082+.81*k
      const idx=Math.round(m*t)*(n+1)+Math.round(n*k)
      row.push([s*x,9.049-7.296*t,1.62+z[idx]*.002])
      const u=s>0?2812+2*t+(x-3.486)*298.3:719-5*t-(x-3.486)*298.3
      const v=s>0?2219+2165*t:2233+2145*t
      map.push(...uv(u,v),PORTICO)
    }
    rings.push(row)
  }
  b.skin(rings,0xffffff,PORTICO,false)
  for(let i=0;i<map.length;i++)b.uv[first+i]=map[i]
  // Returns are part of the carving, including the underside of the paws.
  for(let i=0;i<rows;i++)for(const j of [0,cols]){
    const a=rings[i][j],d=rings[i+1][j]
    const c=[a[0],a[1],1.562],e=[d[0],d[1],1.562]
    b.face(...(j?[d,a,c,e]:[a,d,e,c]),lintel,CAND)
  }
  for(const r of [rings[0],rings.at(-1)])for(let j=0;j<cols;j++){
    const a=r[j],d=r[j+1]
    b.face(a,d,[d[0],d[1],1.645],[a[0],a[1],1.645],marble,CAND)
  }
}

// Each profile records x, z, right photo column, left photo column.
// The two jambs have separate strips of egg-and-dart and acanthus.
const inner=[
  [2.421,1.182,2490,1056],[2.429,1.66,2501,1044],[2.468,1.721,2509,1034],
  [2.512,1.748,2523,1024],[2.523,1.739,2528,1019],[2.548,1.759,2533,1014],
  [2.605,1.784,2551,996],[2.627,1.811,2558,990],[2.637,1.832,2561,986],
  [2.676,1.839,2571,976],[2.691,1.818,2576,969],[2.8,1.842,2608,937],
  [2.817,1.867,2613,932],[2.851,1.877,2623,922],[2.881,1.856,2631,913],
  [2.971,1.901,2660,887],[2.988,1.93,2667,879],[3.022,1.946,2678,866],
  [3.046,1.934,2685,860],[3.089,1.932,2696,846]
]
const base=[
  [2.417,1.164,2493,1052],[2.417,1.748,2500,1045],[2.518,1.799,2531,1014],
  [2.824,1.908,2621,928],[2.961,1.924,2665,880],[2.997,1.969,2671,874],
  [3.025,2.107,2686,851],[3.949,2.107,2980,558],[4.107,1.899,3018,517],
  [4.208,1.858,3030,498],[4.338,1.767,3049,479],[4.338,1.386,3051,477]
]
const shoulder=[
  [3.821,1.922,2916,619],[3.895,1.894,2935,596],[3.975,1.79,2959,574],
  [4.017,1.77,2971,556],[4.105,1.631,2986,536],[4.216,1.584,3007,518],
  [4.216,1.476,3013,512]
]

// Read the rising members by their own front-facing course. Avoid
// stretching the shadow cast by the projecting cap over the stone face.
export function doorFrame(b,project){
  const uv=(u,v)=>project(u/7.1,v*782/5550)
  mitres(b,uv)
  for(const s of [-1,1]){
    const plane=(quad,coords)=>{
      const rev=s<0
      b.face(...(rev?quad.reverse():quad),0xffffff,PORTICO,(rev?coords.reverse():coords).map(a=>uv(...a)))
    }
    const strip=(list,y0,y1,v0,v1,retreat=0)=>{
      for(let i=1;i<list.length;i++){
        const [x,z,u,n]=list[i-1],[X,Z,U,N]=list[i]
        const a=s>0?u:n,c=s>0?U:N
        plane([[s*x,y0,z],[s*X,y0,Z],[s*X,y1,Z-retreat],[s*x,y1,z-retreat]],
          [[a,v0],[c,v0],[c,v1],[a,v1]])
      }
    }
    // The inner jamb is returned all the way to the recessed bronze.
    // A narrow underlay prevents light leaks at grazing angles.
    b.box(s*3.223,5.37,.662,1.54,10.74,1.49,marble,CAND)
    b.box(s*2.449,5.03,.854,.063,10.06,.92,lintel,CAND)
    strip(base,-.007,.779,4886,4681)
    strip(inner,.775,9.064,4681,2223,.04)
    strip(shoulder,.775,9.081,4681,2221,.025)
    garland(b,s,uv)
    consoles(b,s,uv)
    // Front, end returns and horizontal ledges for surfaces visible from
    // the side. Dimensions are the changes of section in the scan.
    function course(list,back){
      let last
      for(const [y,l,r,z,vl,ls,rs,ln,rn] of list){
        const a=s>0?ls:ln,c=s>0?rs:rn
        const row=[[s*l,y,back],[s*l,y,z],[s*r,y,z],[s*r,y,back]]
        if(last){
          const [p,u,v,h]=last
          plane([p[1],p[2],row[2],row[1]],[[u,h],[v,h],[c,vl],[a,vl]])
          for(const k of [0,2]){
            const q=[p[k],p[k+1],row[k+1],row[k]]
            b.face(...(s>0?q:q.reverse()),k?marble:lintel,CAND)
          }
        }else b.face(...(s>0?row.slice().reverse():row),shade,CAND)
        last=[row,a,c,vl]
      }
      const [p]=last
      b.face(...(s>0?p:p.reverse()),trim,CAND)
    }
    course([
      [.764,3.038,3.962,2.106,4682,2681,2958,852,573],
      [.798,3.055,3.943,2.066,4678,2686,2952,848,578],
      [1.365,3.055,3.943,2.066,4506,2685,2952,849,578],
      [1.375,3.043,3.962,2.098,4500,2683,2956,850,574],
      [1.402,3.032,3.971,2.117,4493,2681,2959,853,571],
      [1.448,3.033,3.969,2.113,4479,2681,2959,853,571],
      [1.489,3.055,3.948,2.064,4465,2684,2956,849,573],
      [1.504,3.088,3.919,2.035,4462,2693,2945,839,582],
      [1.553,3.088,3.919,2.031,4444,2693,2945,839,582],
      [1.57,3.121,3.885,1.984,4441,2707,2930,826,599],
      [1.637,3.157,3.854,1.943,4420,2717,2922,817,608],
      [1.683,3.157,3.854,1.946,4405,2717,2922,817,608],
      [1.741,3.191,3.814,1.918,4385,2725,2911,806,620],
      [1.761,3.232,3.772,1.857,4379,2735,2901,798,628]
    ],1.288)
    for(const [x,z,d] of [[3.106,1.825,.206],[3.86,1.824,.166]]){
      b.box(s*x,5.349,z-.158,d,7.226,.458,marble,CAND)
    }
    // Lion masks and claws on top of the two stone consoles are separate
    // surfaces. This stone behind them is recessed to leave the jaws open.
    b.box(s*2.964,9.447,1.46,.32,.832,.533,lintel,CAND)
    strip(shoulder,9.071,10.671,2225,1751,.117)
    b.box(s*3.501,9.663,1.46,.837,1.259,.636,marble,CAND)
    course([
      [9.022,3.142,3.821,1.869,2237,2704,2915,824,616],
      [9.067,3.089,3.897,1.977,2214,2693,2932,837,603],
      [9.093,3.079,3.905,2.028,2202,2692,2935,840,600],
      [9.135,3.079,3.905,2.043,2189,2692,2935,840,600]
    ],1.421)
    course([
      [10.221,3.163,3.838,2.273,1831,2723,2932,807,588],
      [10.424,3.163,3.838,2.282,1772,2721,2934,808,585],
      [10.451,3.121,3.879,2.323,1762,2713,2941,815,578],
      [10.483,3.112,3.889,2.347,1745,2707,2950,821,569],
      [10.491,3.071,3.923,2.388,1740,2701,2957,829,560],
      [10.592,3.044,3.956,2.4,1703,2697,2966,833,551],
      [10.608,3.028,3.973,2.441,1694,2690,2972,842,544],
      [10.644,3.028,3.973,2.441,1689,2690,2972,842,544]
    ],1.278)
  }
}

// The three mitres in the carved surround are visible from the ground.
// Offsets follow the stone beads around the two stepped lower corners.
function mitres(b,uv){
  const rows=[
    [0,1.675],[13,1.738],[19,1.747],[23,1.789],[34,1.778],
    [40,1.731],[53,1.75],[68,1.749],[74,1.817],[89,1.854],
    [96,1.828],[128,1.822],[134,1.867],[141,1.858],
    [154,1.889],[162,1.923],[175,1.93],[184,1.907],[190,1.946]
  ]
  const strip=path=>{
    const v=path.map(([u,p,z])=>[(u-1768.5)*.003292,9.988+(1955-p)*.003223,z])
    b.face(...v,0xffffff,PORTICO,path.map(([u,p])=>uv(u,p)))
  }
  let previous
  for(const [off,z] of rows){
    const h=1956-off,s=2068-off
    const path=[
      [1032-off*.944,2246,z],[1032-off*.944,s,z],
      [1105-off,s,z],[1105-off,h,z],
      [2437+off,h,z],[2437+off,s,z],
      [2511+off*.944,s,z],[2511+off*.944,2246,z]
    ]
    if(previous)for(let i=0;i<7;i++)
      strip([previous[i],previous[i+1],path[i+1],path[i]])
    previous=path
  }
  function fascia(y0,y1,l0,l1,z0,z1,v0,v1){
    const lt=1768.5-l1/.003292,lb=1768.5-l0/.003292
    b.face([-l0,y0,z0],[l0,y0,z0],[l1,y1,z1],[-l1,y1,z1],0xffffff,PORTICO,
      [uv(lb,v0),uv(3537-lb,v0),uv(3537-lt,v1),uv(lt,v1)])
    for(const sign of [-1,1])b.face([sign*l0,y0,1.094],[sign*l0,y0,z0],
      [sign*l1,y1,z1],[sign*l1,y1,1.094],lintel,CAND)
  }
  // The broad central lintel is set forward of the bronze and has a
  // narrow return along its underside. Cornice projects further again.
  const cornice=[
    [10.591,2.884,1.754,1763],[10.704,2.884,1.782,1745]
  ]
  for(let i=1;i<cornice.length;i++){
    const [y,l,z,v]=cornice[i-1],[h,r,t,w]=cornice[i]
    fascia(y,h,l,r,z,t,v,w)
  }
  recessedLedge(b,uv)
  b.box(0,10.495,.812,5.544,.475,1.565,lintel,CAND)
  for(const sign of [-1,1]){
    // Leave the first step open for the actual spiral, to avoid a square
    // cut across the curl when viewing it from below.
    b.face([0,9.984,1.661],[sign*2.294,9.984,1.661],[sign*2.294,10.472,1.661],[0,10.472,1.661],lintel,CAND)
    b.box(sign*2.674,9.863,.889,.454,1.64,1.554,marble,CAND)
    b.box(sign*2.332,9.927,.896,.267,.52,1.506,marble,CAND)
    b.box(sign*2.955,10.301,.941,.322,1.478,1.484,lintel,CAND)
  }
}

// Two opposing scrolls roll out of each side console. The S profile is
// read in the oblique Dattola view. The front of each strip uses its own
// acanthus pattern from the 2022 photograph.
function consoles(b,s,uv){
  const n=[8,15,36][b.level],m=[12,22,60][b.level]
  const start=b.uv.length,tex=[],rings=[]
  const mid=s>0?2770:700
  for(let i=0;i<=m;i++){
    const t=i/m,row=[]
    const y=12.267-1.64*t
    const crest=2.126-.209*Math.sin(2*Math.PI*t-.167)+.119*Math.cos(4*Math.PI*t)
    const radius=.319+.044*t+.013*Math.cos(t*2*Math.PI)
    const width=(s>0?95:97)+t*11
    for(let j=0;j<=n;j++){
      const u=j/n*2-1
      const lip=Math.exp(-((Math.abs(u)-.902)**2)/.004)
      const rope=Math.exp(-u*u/.014)
      const leaves=Math.cos(Math.PI*18*t+Math.sin(Math.PI*Math.abs(u))*1.4)
      const z=crest+.054*lip+.037*rope+.018*leaves-.077*(u*u)**4
      row.push([s*3.483+u*radius,y,z])
      tex.push(...uv(mid+u*width,1154+t*529),PORTICO)
    }
    rings.push(row)
  }
  b.skin(rings,0xffffff,PORTICO,false)
  for(let i=0;i<tex.length;i++)b.uv[start+i]=tex[i]
  for(const j of [0,n]){
    for(let i=0;i<m;i++){
      const a=rings[i][j],d=rings[i+1][j]
      const c=[a[0],a[1],1.434],e=[d[0],d[1],1.434]
      b.face(...(j?[d,a,c,e]:[a,d,e,c]),marble,CAND)
    }
    for(const [h,z,r] of [[12.038,1.854,.212],[10.91,2.023,.242]]){
      const sign=j?1:-1
      const p=[]
      for(let k=0;k<=n;k++){
        const q=k/n,a=q*8.7+sign*1.275
        const radial=(.064+.935*q)*r
        p.push([s*3.483+sign*(.365-.026*(h-10.91)),h+Math.sin(a)*radial,z+Math.cos(a)*radial])
      }
      if(b.level)b.sweep(p,p.map(()=>.022),trim,CAND,6,1)
    }
  }
  for(const [h,w,z,dep] of [[12.301,.682,2.23,.124],[12.423,.862,2.338,.129],[12.543,1.018,2.452,.127],[12.656,1.256,2.531,.103]]){
    const v=1138-(h-12.301)*330
    const u=s>0?2770:703
    const x=s*3.487
    b.box(x,h,1.028+(z-1.028)*.5,w,dep,z-1.028,marble,CAND)
    const front=z+.004
    b.face([x-w/2,h-dep/2,front],[x+w/2,h-dep/2,front],[x+w/2,h+dep/2,front],
      [x-w/2,h+dep/2,front],0xffffff,PORTICO,[uv(u-133*w,v+18),uv(u+133*w,v+18),uv(u+133*w,v-18),uv(u-133*w,v-18)])
  }
}

// The lower edge looks raised in the frontal photograph. The two
// oblique rays agree on a depth step: the end blocks project farther
// toward the piazza than the middle block. Lower faces share a level.
function recessedLedge(b,uv){
  // y, centre and wing depths, inner and outer half spans, original
  // verticals in the Terragio67 plate for the centre and northern end.
  const course=[
    [10.704,1.782,1.782,2.015,2.884,1745,1745],
    [10.721,1.875,1.875,2.015,2.884,1734,1734],
    [10.721,2.061,2.267,2.015,2.884,1698,1674],
    [10.752,2.061,2.267,2.015,2.884,1687,1661],
    [10.813,2.058,2.267,2.015,2.884,1671,1647],
    [10.841,2.134,2.319,2.038,2.674,1654,1631],
    [10.879,2.137,2.321,2.032,2.654,1644,1621],
    [10.899,2.114,2.314,2.033,2.631,1631,1614],
    [11.05,2.168,2.346,2.031,2.606,1594,1572],
    [11.073,2.186,2.354,2.019,2.556,1586,1564],
    [11.073,2.334,2.553,1.612,2.556,1566,1536],
    [11.101,2.341,2.559,1.612,2.556,1558,1529],
    [11.251,2.341,2.559,1.612,2.556,1511,1482],
    [11.269,2.306,2.524,1.594,2.554,1509,1479],
    [11.286,2.294,2.512,1.588,2.54,1504,1475],
    [11.326,2.305,2.522,1.572,2.536,1491,1460],
    [11.348,2.328,2.545,1.573,2.541,1483,1453],
    [11.368,2.33,2.56,1.571,2.55,1476,1445],
    [11.38,2.327,2.565,1.571,2.555,1471,1441],
    [11.382,2.244,2.368,1.571,2.555,1470,1440],
    [11.415,2.237,2.247,1.571,2.555,1463,1438],
    [11.519,2.113,2.113,1.571,2.555,1436,1436],
    [11.703,1.824,1.824,1.571,2.555,1436,1435],
    [11.703,1.368,1.368,1.571,2.555,1436,1435]
  ]
  function section([y,d,e,u,w,v,t]){
    const at=(x,z,V)=>[x,y,z,1769+x/.00329,V]
    return [at(-w,e,t),at(-u,e,t),at(-u,d,v),at(u,d,v),at(u,e,t),at(w,e,t)]
  }
  ledgeReturns(b,uv)
  let low
  for(let i=0;i<course.length;i++){
    const high=section(course[i])
    if(low){
      for(let j=0;j<5;j++){
        const a=low[j],d=low[j+1],c=high[j+1],q=high[j]
        const ri=j===1||j===3
        if(ri){
          if(a[2]===d[2]&&q[2]===c[2])continue
          if(a[2]===d[2])b.face(a,c,q,null,marble,CAND)
          else if(q[2]===c[2])b.face(a,d,c,null,marble,CAND)
          else b.face(a,d,c,q,marble,CAND)
        }else if(i===2||i===10||i>=course.length-2||i>=21&&j!==2){
          b.face(a,d,c,q,lintel,CAND)
        }else{
          b.face(a,d,c,q,0xffffff,PORTICO,[a,d,c,q].map(t=>uv(t[3],t[4])))
        }
      }
      for(const j of [0,5]){
        const [x,y,z]=low[j],[X,Y,Z]=high[j]
        const row=[[x,y,z],[X,Y,Z],[X,Y,1.327],[x,y,1.327]]
        b.face(...(j?row:row.reverse()),marble,CAND)
      }
    }
    low=high
  }
}

// The jamb over each of the two projecting corners. Each inside edge
// follows its own source column, including the narrow run of egg-and-dart.
function ledgeReturns(b,uv){
  for(const sign of [-1,1]){
    const north=sign<0
    const u=north?1051:2477
    const outer=north?990:2553
    const inner=north?2.359:2.307
    const visible=(positions,coords)=>{
      const p=sign>0?positions.reverse():positions
      const q=sign>0?coords.reverse():coords
      b.face(...p,0xffffff,PORTICO,q.map(([a,v])=>uv(a,v)))
    }
    const ribs=[[2.556,2.531,outer],[inner+.019,2.531,u+5*sign],
      [inner+.013,2.55,u+4*sign],[inner,2.563,u],[inner-.015,2.539,u-5*sign],
      [inner-.024,2.506,u-8*sign],[inner-.031,2.506,u-11*sign],
      [inner-.051,2.504,u-17*sign],[inner-.05,2.474,u-18*sign]]
    for(let i=1;i<ribs.length;i++){
      const [x,d,U]=ribs[i-1],[X,D,W]=ribs[i]
      visible([[sign*x,11.374,d],[sign*X,11.374,D],[sign*X,12.943,D],[sign*x,12.943,d]],
        [[U,1440],[W,1440],[W,967],[U,967]])
    }
    const x=(inner-.05)*sign
    b.face([x,11.374,2.474],[x,12.943,2.474],[x,13.029,1.39],[x,11.374,1.39],lintel,CAND)
    const X=sign*2.556
    b.face([X,11.374,1.39],[X,13.029,1.39],[X,12.943,2.531],[X,11.374,2.531],marble,CAND)
    const layers=[[12.943,2.524,967],[12.973,2.55,957],[12.987,2.563,952],
      [13.004,2.57,948],[13.025,2.592,941],[13.04,2.592,937]]
    for(let i=1;i<layers.length;i++){
      const [y,d,v]=layers[i-1],[Y,D,V]=layers[i]
      visible([[X,y,d],[x,y,d],[x,Y,D],[X,Y,D]],
        [[outer,v],[u-sign*16,v],[u-sign*16,V],[outer,V]])
    }
    b.face([x,13.04,2.592],[X,13.04,2.592],[X,13.04,1.415],[x,13.04,1.415],trim,CAND)
  }
}
