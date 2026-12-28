// The centre line and retaining walls follow OSM as projected from Loreto.
// Local u points towards the Column. The two rows of shafts run along v.
// The lifted south-east corner is the 2023 intervention. Its limits and the
// interrupted front are set against the 2024 oblique view and Falk2's later
// daylight plate. The scattered blocks are estimates from those views.
import { PI, tex, cream, lit } from './stonework.js'

const axis=-.2135,ox=-66.5,oz=42.9,c=Math.cos(axis),s=Math.sin(axis)
const marble=0xd3c6ae,grey=0x7f7a72,basalt=0x4b4741
const slab=tex('calciteT',0xe4d9cc)
const block=tex('quoinT',0xffffff,null,1.55)
const clay=tex('shaftClay',0xffede3,([x,y,z],i)=>[.263+.197*z+.159*x,i<2?.047:.64],1.69)
const grout=tex('brickT',0xf2e5da,([x,y,z],i)=>[.49+.45*x+.29*z,i<2?.08:.96],1.32)
const turf=([x,,z])=>{
  const u=c*(x-ox)+s*(z-oz),v=c*(z-oz)-s*(x-ox)
  // Broad grass bands between the rows with an exposed gravel threshold.
  // Keep the former excavation and the area around the plinth separate.
  // Values are linear reflectance ratios to the dry soil photograph.
  const f=Math.sin(.837*u+.54*v)*Math.sin(.47*v-.55*u)
  const g=Math.sin(.34*u-1.33*v)+.61*Math.cos(.57*u+.69*v)
  const h=Math.sin(.157*u-.23*v)+.39*g
  let green=u>32?.28:u>21?.44:u>6?.76:u>-15?.94:u>-24?.26:.42
  const ridge=Math.min(Math.abs(u-14),Math.abs(u+12.37))
  if(u<-34)green+=.28*Math.sin(.17*u-.44*v)
  if(u<24&&u>-17&&v<5)green+=.097
  if(v>7&&u<18&&u>-29)green-=.29
  if(v>18||v<-23||u>46)green-=.24
  if(ridge<1.45||Math.abs(v+4.86)<.72||(u>-26&&u<-21))green-=.5
  if(u<-28&&u>-34.1)green-=.61
  green=Math.max(0,Math.min(1,green+.24*f+.18*g+.18*h))
  let light=1.055+.172*f+.139*g+.104*h
  if(u>26&&u<45)light*=1.23
  if(u>-27&&u<-22.1)light*=.763
  if(v<-24||v>21)light*=.85
  return [light*(1.11-.55*green),light*(1.2-.19*green),light*(1.39-1.04*green)]
}

// Longest-edge bisection gives neighbouring triangles the same boundary
// samples while preserving the concave retaining-wall outline exactly.
export function strata(b,faces,pit,y,far){
  const bed=tex('soilT',0xffffff,([x,,z])=>[
    (x+.336*z)/4.214+.27*Math.sin(.44*x+.29*z),
    (z-.353*x)/2.768+.24*Math.cos(.31*z-.33*x),
  ])
  bed.vertex=turf
  const a=pit.map(([x,z])=>[x,y-.064,z])
  const sq=(p,q)=>(q[0]-p[0])**2+(q[2]-p[2])**2
  function cut(p,q,r){
    const d=sq(p,q),e=sq(q,r),f=sq(r,p),max=Math.max(d,e,f)
    if(max<(far?122:6.89)){
      b.surface([p,q,r],bed)
      return
    }
    if(e===max)[p,q,r]=[q,r,p]
    else if(f===max)[p,q,r]=[r,p,q]
    const m=[(p[0]+q[0])*.5,y-.064,(p[2]+q[2])*.5]
    cut(p,m,r)
    cut(m,q,r)
  }
  for(const [i,j,k]of faces)cut(a[i],a[j],a[k])
}

// Re-used Roman shafts retain differing bands of brick and lime fill.
// Sequence from the view across the long southern side, then back towards
// the Markets. Each record is [lower m, upper m, material, iron band].
const fills=[
  [[.84,1.6,clay]],[[2.08,2.67,clay],[4.13,4.27,grey]],[[1.09,2.41,clay],[5.08,6.63,grout]],
  [[3.08,3.67,clay],[5.74,6.86,clay]],[[.79,1.33,clay],[3.86,5.39,clay]],
  [[1.8,2.41,grout],[5.71,8.19,clay]],[[.83,1.22,clay],[6.98,8.83,clay]],
  [[.76,3.944,grout],[5.92,6.31,clay],[8.08,8.42,clay]],
  [[2.62,4.09,clay],[5.41,6.13,grout]],[[.89,1.43,clay],[5.32,6.47,clay]],
  [[2.6,3.42,marble],[6.02,6.38,grout]],[[1.52,3.01,clay],[4.59,5.01,marble],[6.11,6.43,clay]],
  [[.87,1.63,clay],[4.3,4.59,grout]],[[2.82,3.27,clay],[4.71,5.49,cream]],
  [[.8,2.95,clay],[5.62,5.87,grout]],[[.72,2.32,grout]],[[.83,1.77,clay]],
  [[3.38,4.05,grout],[6.38,7.04,grout]],[[1.11,1.98,grout],[4.55,5.77,grout]],
  [[2.06,3.07,clay],[7.82,8.99,grout]],
]
export function repairs(b,id,base,h,r){
  for(const [lo,hi,finish]of fills[id]||[]){
    const a=base+lo,d=base+Math.min(h,hi)
    if(d-a<.042)continue
    const width=t=>r*(1.037-.122*(t-base)/h)
    b.cylinder(0,0,a,d,width(a),finish,14,width(d))
  }
  const straps=({5:[4.33],7:[3.94,8.08],8:[2.68],10:[6.15],11:[1.54,5.36],16:[3.13,4.35],17:[3.43,5.55],19:[6.34]})[id]
  for(const lift of straps||[]){
    if(lift>h)continue
    b.cylinder(0,0,base+lift,base+lift+.084,r*(1.07-.122*lift/h),basalt,14)
  }
  if(id>=20||h<2.9)return
  const sign=id<10?1:-1
  for(const z of [-1,1]){
    b.box(sign*.882,base+.005,z*1.085,.391,.137,.312,basalt)
    b.box(sign*.897,base+.089,z*1.085,.297,.043,.212,lit(0xffeba9))
  }
}
export const shaftMaterial=tex('shaftPatina',0xffffff,([x,,z],i)=>[.5+.54*x+.31*z,i<2?.08:.95])
export const restoredTop=tex('capitalU')
export function corniceFrieze(b,y,w){
  for(const side of [-1,1]){
    b.frame(0,0,side<0?0:PI,()=>b.wall(-.873,y+2.178,w/6* -side,w*.667+1.342,.58,tex('plaqueU')))
  }
}

function drum(b,y,u,v,length,azimuth,r,finish){
  b.frame(u,v,azimuth,()=>{
    const n=12
    const pt=(x,i,ratio=1)=>[x,y+r*(.94+Math.sin(i*PI*2/n)*ratio),r*Math.cos(i*PI*2/n)*ratio]
    const a=-length/2,d=-a
    // Align the grain with a fallen column's axis. The standing shafts
    // project around Y, while the fragments lie along their local X.
    const skin=finish===shaftMaterial
      ?tex('shaftPatina',0xffffff,([x,h,z])=>[.5+.43*z+.29*(h-y-r*.94),.5+.8*x/length])
      :finish
    for(let i=0;i<n;i++){
      b.surface([pt(a,i),pt(d,i),pt(d,i+1),pt(a,i+1)],skin)
      for(const x of [a,d])b.surface([[x,y+r*.94,0],pt(x,i),pt(x,i+1)],grey)
    }
    for(const x of [a-.002,d+.002])b.wall(x,y+r*.806,0,.131,.123,basalt)
  })
}
function fragment(b,y,u,v,angle,sx,sz,h,finish){
  // Spolia seen from above generally have broken rather than rectangular
  // returns. The cut follows the visible corners in the south-west view.
  b.frame(u,v,angle,()=>{
    const outline=[[-.5,-.36],[-.335,-.5],[.5,-.5],[.5,.34],[.15,.5],[-.48,.414]]
    const heights=[.69,.84,1,.97,.66,.81]
    for(let i=0;i<6;i++){
      const j=(i+1)%6
      const p=(k,f)=>[sx*outline[k][0]*(1-.09*f),y+.035+h*heights[k]*f,sz*outline[k][1]*(1-.13*f)]
      b.surface([p(i,0),p(j,0),p(j,1),p(i,1)],finish)
      b.surface([[0,y+h,0],p(i,1),p(j,1)],slab,null,1.13)
    }
  })
}
function paving(b,y){
  // Scattered surviving squares along the marble floor grid. These are
  // individual plates, with the soil still visible between their edges.
  const patches=[
    [-13.01,-19.91,1.72,1.42],[-12.87,-18.13,1.59,1.61],[-13.26,-12.12,1.16,1.1],
    [-9.31,-20.57,2.34,1.814],[-5.45,-20.13,1.8,1.96],[4.06,-20.21,2.04,1.91],
    [7.85,-20.16,1.91,1.82],[14.24,-18.44,2.33,2.4],[15.2,-12.4,1.61,2.02],
    [13.26,-10.01,2.38,1.73],[14.86,-2.7,2.079,1.382],[14.156,5.412,2.782,2.413],
    [15.792,14.418,1.92,1.89],[16.03,10.997,1.77,1.05],[13.04,12.32,2.4,2.06],
    [20.31,15.33,2.19,1.18],[22.09,14.85,1.261,1.97],[23.01,10.521,1.12,1.32],
    [29.12,10.03,2.61,1.03],[32.28,12.52,1.84,1.91],[32.41,15.4,1.94,1.66],
    [31.25,-7.19,1.69,1.5],[29.73,-8.83,1.52,1.95],[27.749,-4.1,1.79,1.98],
  ]
  for(const [u,v,w,d] of patches)b.box(u,y-.023,v,w,.164,d,slab)
  for(const [x,z,len] of [[-12.26,-10,27.41],[14.07,-2.01,42.34],[1.6,-1.81,43.77],[-5.4,-.41,42.04]]){
    b.box(x,y-.013,z,.12,.026,len,grey)
  }
  for(const [z,x,len]of [[-8.97,-2.7,32.13],[9.27,.68,34.53],[3.42,6.17,20.24],[-19.34,.1,29.69]]){
    b.box(x,y-.011,z,len,.022,.21,grey)
  }
  for(let k=0;k<2;k++)b.box(23.2+.721*k,y+.063*k,9,.768,.215+k*.107,22.65,marble)
}
function landing(b,y,far){
  // Rows 997422640, 641, 781 and the edge 997422784 locate the two
  // returns to within the limits of the outline survey. Actual rises,
  // joints, and the shape at the open end are inferred from photographs.
  const gold=0xeab77b,cream=0xf1c790
  const x0=-29.49,x1=-6.08,z0=4.817,z1=23.053
  b.box((x0+x1)*.5,y+.408,(z0+z1)*.5,x1-x0,.985,z1-z0,gold)
  const deck=tex('ulpiaFloor',0xfff9e9,([x,,z])=>[x/2.551,z/3.41])
  b.surface([[x0,y+.924,z0],[x0,y+.924,z1],[x1,y+.924,z1],[x1,y+.924,z0]],deck)
  b.box(-28.692,y+.205,-5.07,1.486,.53,8.04,grey)
  b.box(-28.692,y+.208,3.08,1.478,.53,3.39,grey)
  for(const [a,d,x,n]of [[-19.34,-13.17,-29.52,2],[-13.17,8.28,-32.59,2],[8.28,19.6,-29.49,5],[19.6,23.05,-29.49,5]]){
    for(let j=0;j<n;j++){
      const elev=.182*(j+1)
      b.box(x-.54*(n-j-.5),y+elev/2-.023,(a+d)*.5,.556,elev+.063,d-a,cream)
      if(!far)b.box(x-.54*(n-j)+.06,y+elev-.022,(a+d)*.5,.149,.056,d-a,0xf7cf97)
    }
  }
  b.box(-31.061,y+.052,-5.626,3.098,.21,14.998,0xaa855b)
  b.box(-30.978,y+.318,3.884,3.182,.724,4.889,0xedc58d)
  b.box(-29.768,y+.58,7.041,2.851,.681,2.48,0xf3c887)
  b.box(-30.881,y+.117,-16.221,2.722,.312,6.179,0xbd9d78)
  // The projecting end has two flights turning at right angles.
  for(let i=0;i<5;i++){
    const rise=.181*(i+1)
    b.box(-31.01,y+rise*.5-.01,8.113-(4-i)*.485,3.06,rise+.054,.496,cream)
    b.box(-28.82,y+rise*.5-.01,4.563-(4-i)*.499,1.55,rise+.053,.505,cream)
    b.box(-27.93+i*.47,y+rise*.5-.006,-.437,.487,rise+.069,10.503,gold)
  }
  if(far)return
  b.wall(-29.508,y+.519,-5.07,7.98,.452,tex('ulpiaSteps'))
  b.box(-28.968,y+.913,13.981,1.014,.095,18.009,grey)
  b.wall(-29.516,y+.787,13.983,17.976,.194,tex('greyU'))
  for(const u of [-23.87,-18.57,-13.31,-8.066]){
    b.box(u,y+.929,13.984,.313,.049,18.024,0xf4f1e8)
  }
  for(const v of [6.04,8.664,11.33,13.994,16.66,19.307,21.986]){
    b.box(-17.287,y+.928,v,22.152,.043,.369,0xf4ecd9)
  }
  // The darker bell-shaped remnant and the fluted bases near the steps.
  for(const [u,v,h,r]of [[-28.46,16.12,2.39,.651],[-28.475,5.39,1.64,.533],[-22.41,5.43,1.224,.51],[-23.44,11.07,2.03,.593]]){
    const dark=v>15,low=y+.962,finish=dark?block:slab
    b.box(u,low+.096,v,2.49*r,.194,2.49*r,marble)
    b.lathe(u,v,[[low+.16,r*1.35],[low+.23,r*1.38],[low+.38,r],[low+.48,r*.959],
      [low+h-.29,r*(dark?1.137:.917),finish],[low+h-.09,r*(dark?1.32:.892)],[low+h,r*(dark?1.33:.83)]],dark?grey:marble,14)
  }
  b.frame(-23.13,20.27,0,()=>b.cylinder(0,0,y+.94,y+5.16,.611,shaftMaterial,14,.554))
  b.box(-23.13,y+1.068,20.27,1.71,.248,1.72,marble)
  // Earlier masonry under the surviving edge and the line of stones
  // extending left of the newer pale stairs.
  b.box(-22.786,y+.178,-10.032,1.218,.584,28.097,grey)
  b.wall(-23.405,y-.033,-10.032,28.097,.533,tex('plinthT',0xffffff,null,2.23))
  for(const [v,len,ang]of [[-20.77,2.71,.08],[-16.81,2.41,.13],[-13.78,2.04,-.13],[-11.17,1.31,.21],[-8.41,2.23,-.17],[-6.123,1.74,-.25],[-3.54,2.53,.11],[-.43,2.79,.18],[2.239,1.91,.23]]){
    fragment(b,y+.412,-22.88,v,ang,.897,len,.79,slab)
  }
}
export function remains(b,y,far){
  b.frame(ox,oz,axis,()=>{
    landing(b,y,far)
    if(far)return
    paving(b,y)
    b.close(()=>{
      // The large lateral drums, three fragments crossing the nave, and
      // the white frieze are located from opposite ends of the ruin.
      for(const [u,v,len,az,r]of [[5.32,21.74,5.82,.01,.629],[11.12,21.74,4.91,.01,.608],[18.22,21.681,3.92,.06,.583],
        [10.13,-4.02,3.06,.391,.648],[6.084,4.179,2.665,-.121,.539],[1.914,-12.514,2.5,1.125,.607],
        [-19.73,2.527,3.085,1.551,.678],[19.384,17.26,2.468,-.18,.595],[-5.301,-10.25,1.893,-.401,.632]]){
        drum(b,y,u,v,len,az,r,r>.62?shaftMaterial:block)
      }
      for(const data of [
        [3.6,8.972,.061,6.544,1.57,1.48],[1.981,12.43,.517,2.211,.983,.846],
        [17.443,-7.611,.046,2.042,1.09,1.013],[11.271,17.227,-.384,2.521,1.104,.841],
        [-33.163,12.021,.15,.791,4.451,.723],[-36.288,9.66,.392,1.37,1.56,1.08],
        [-37.861,6.962,-.379,1.971,1.391,1.396],[-39.824,13.256,.218,1.318,3.279,.953],
        [-42.821,16.711,-.395,1.479,1.121,.803],[-44.77,18.64,.37,1.14,2.832,1.052],
        [-44.511,11.149,-.21,1.156,1.942,1.778],[-41.53,4.517,.019,1.449,1.251,.954],
        [-33.568,7.18,.29,.76,1.372,.72],[-36.88,2.485,.08,1.141,.628,.75],
        [-36.04,-4.342,.021,.83,2.31,.8],[-36.131,-16.336,.053,1.34,3.461,.526],
        [20.543,-6.413,.298,1.449,1.742,.748],[19.691,-7.386,-.062,1.36,1.541,.686],
        [15.532,4.224,.13,1.46,1.413,.474],[9.529,-14.84,-.427,1.366,1.41,.891],
        [21.118,18.408,.33,1.313,1.044,.821],[25.743,8.133,.018,.929,1.518,.945],
      ])fragment(b,y,...data,tex('blockT',0xffffff,null,1.48))
      for(const v of [-17,-14,-11,-8,-5,-2,1,4]){
        b.box(-34.103,y+.042,v,.17,.147,1.224,basalt)
        b.box(-34.09,y+.121,v,.088,.023,1.107,lit(0xffebbe))
      }
    })
  })
}
