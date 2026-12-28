// The four blind tribunes by Brunelleschi. Measured on the three exposed
// caps in the Florence 2023 DSM. The SE one is partly covered in the scan.
// The positions are symmetric about our model's crossing, not raw grid east.
import { PI, TAU, tex, cream, ivory } from './stonework.js'
import { exedraPanel } from './flanks.js'

const marble=0xf2e8d8, plinth=0xcfc1aa, green=0x676653
const shell=tex('morteShell',0xf9f8f1), back=tex('morteBack',0xe8dfd5)
const capital=tex('morteCap',0xfffdf7), beam=tex('morteBeam',0xfff7ee)
const spring=34.174, toe=31.735, clear=1.174
const r0=6.58, top=42.419, slope=.813
const y=r=>top-r*slope

// Five shell-headed niches are cut into the semicylinder. The shells
// recede into the wall, so the curved returns remain visible along the
// terrace. Keep the barred aperture from the plate at floor level.
function niche(b){
  const arch=a=>[clear*Math.cos(a),clear*Math.sin(a)]
  const xy=(a,t)=>[.879*Math.cos(t),spring+clear*Math.sin(t)*Math.sin(a),clear*Math.cos(a)*Math.sin(t)]
  const uv=([,h,z])=>[.5+.493*z/clear,.013+.949*(h-spring)/clear]
  const n=16
  for(let i=0;i<n;i++){
    const a=i*PI/n,c=(i+1)*PI/n
    const wall=(t,h)=>[.883*Math.sin(t),h,clear*Math.cos(t)]
    const panel=[wall(a,toe),wall(c,toe),wall(c,spring),wall(a,spring)]
    b.surface(panel,back,panel.map(([,h,z])=>[.5+.5*z/clear,(h-toe)/(spring-toe)]))
    for(let k=0;k<4;k++){
      const t=k*PI/8,v=t+PI/8
      const fan=[xy(a,t),xy(a,v),xy(c,v)]
      if(k)fan.push(xy(c,t))
      b.surface(fan,shell,fan.map(uv))
    }
    const [u,v]=arch(a),[w,h]=arch(c)
    b.surface([[0,spring+v,u],[0,spring+h,w],[0,36.014,w],[0,36.014,u]],marble)
  }
  b.ring(.011,spring,0,1.308,1.299,.148,.087,cream,16,0,PI)
  b.close(()=>{
    b.ring(-.071,spring,0,1.272,1.264,.054,.059,ivory,16,0,PI)
    b.bead(.772,spring+.068,0,.136,plinth,8,.092)
  })
  for(const s of [-1,1]){
    b.box(.392,33.789,1.566*s,.782,4.448,.788,marble)
    b.box(-.043,32.895,1.236*s,.09,2.571,.153,cream)
    b.surface([[-.009,35.242,1.287*s],[-.009,35.603,1.287*s],[-.009,35.603,.918*s]],green)
  }
}

function twinColumns(b){
  for(const s of [-1,1]){
    const z=s*.278
    b.lathe(0,z,[[31.554,.279],[31.836,.279],[31.95,.214],[35.04,.198],[35.123,.235,ivory]],cream,10)
    b.box(.002,35.56,z,.576,.901,.553,marble)
    b.wall(-.291,35.078,z,.557,.94,capital)
    b.close(()=>{
      b.lathe(0,z,[[31.753,.263],[31.819,.285],[31.858,.228],
        [31.884,.252],[31.972,.241],[31.987,.203]],ivory,10,0,false)
      for(const d of [-1,1])b.bead(-.289,35.61,z+d*.174,.072,plinth,6)
    })
  }
}
function cap(b,far){
  const strip=(m,n,h,r,w,s)=>{
    const point=(u,t)=>[Math.cos(u)*t,y(t),Math.sin(u)*t]
    for(let i=0;i<n;i++){
      const a=i*TAU/n,c=(i+1)*TAU/n,f=i%w
      b.surface([point(a,h),point(c,h),point(c,r),point(a,r)],m,
        [[f/w,0],[(f+1)/w,0],[(f+1)/w,1],[f/w,1]],s)
    }
  }
  // Separate crops of the low, middle and high tile courses from
  // Rhododendrites 61451p. Decrease the count around the smaller rings.
  const k=far?1:3
  strip(tex('morteRim'),15*k,r0,4.466,k,.983)
  strip(tex('morteRoof'),12*k,4.466,2.308,k,.948)
  strip(tex('morteEdge'),7*k,2.308,.908,k,1.045)
  b.cylinder(0,0,y(.908)-.026,y(.908)+.045,.933,0xb7835b,18,.899)
}
export function blindTribunes(b,x,far=false){
  b.around(x,0,26.544,4,()=>{
    if(far){
      b.lathe(0,0,[[.33,7.66],[30.01,7.66,tex('marquetry')],[31.573,6.712],
        [36.03,6.152],[y(r0),r0,beam]],cream,12)
      cap(b,true)
      return
    }
    b.cylinder(0,0,.33,29.822,7.661,cream,24)
    exedraPanel(b.elevation([[0,0],[21.69,21.69],[33.911,30.104]]))
    b.lathe(0,0,[[29.869,8.294],[30.119,8.184,ivory],[30.139,6.874],[30.247,6.874],
      [30.334,6.719,plinth],[31.439,6.674],[31.508,6.826,ivory],[31.634,6.772],
      [31.741,6.762,marble]],cream,32)
    b.cylinder(0,0,31.685,36.132,4.812,ivory,24)
    b.around(0,0,5.868,10,i=>{
      if(i>=3&&i<=7)niche(b)
    })
    b.around(0,0,6.151,10,i=>{
      if(i>=2&&i<=7)twinColumns(b)
    },PI/10)
    b.lathe(0,0,[[35.963,6.327],[36.087,6.398],[36.858,6.423,beam],
      [36.933,6.588,plinth],[y(r0),r0,ivory]],cream,24)
    cap(b,false)
  },PI/4)
}
