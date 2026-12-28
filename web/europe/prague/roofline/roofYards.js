// Courtyard elevation visible between the two roof slopes, 20 July 2016.
// The old survey had only a single pale strip beneath the long gutter.
// The new layer stops where the adjoining roof obscures the photograph.
import {frame,mix,lerp} from '../vitus/mesh.js'
import {july,tarnish,zinc,mv} from './apron.js'
import {shade} from './slopes.js'

const brown=shade(0x623c2f),black=shade(0x1d1818)
const clay=shade(0x915640),stone=shade(0xb3927a)
const long=frame([-364.6,-93.05],[-363.15,-115.1])
const short=frame([-373.75,-102.65],[-373.2,-108.55])

// The wall returns are aligned with their own IPR edge. The transfer
// follows the non-uniform spacing of the plank ends in the perspective.
export function court10(b){
  const f=long
  const x0=7.78,x1=14.622
  const low=u=>Math.max(18.125,18.301+.032*(u-12))
  b.grid('fore',35,7,(s,t)=>f(mix(.152,x0,s),mix(18.125,19.922,t),.019),
    (s,t)=>[8+s,1-t],.986)
  b.grid('fore',63,14,(s,t)=>{
    const x=mix(x0,x1,s)
    return f(x,mix(low(x),19.923,t),.019)
  },(s,t,q)=>[5+s,(19.925-q[1])/1.8],1.096)
  b.prism('trim',f,7.675,15.442,19.753,19.933,.016,.077,black)
  b.line('trim',f(7.677,19.884,.091),f(14.969,19.884,.091),.038,7,tarnish)
  b.line('trim',f(7.677,19.94,.081),f(14.971,19.94,.081),.018,6,zinc)
  // Two black vents near the plate edge, an isolated slit, then a
  // divided and barred casement beside the aerial. Their lower ends
  // disappear behind 52/6. Retain only the exposed span.
  for(const [x,r,y,bottom,bars] of [[8.747,10.07,18.593,18.249,0],
       [11.511,12.181,18.599,18.311,0],[13.417,14.62,19.106,18.481,1]]){
    const center=(x+r)*.5
    b.prism('trim',f,x,r,bottom,y,.022,.032,black)
    for(const u of [x-.037,r+.037]){
      b.prism('trim',f,u-.037,u+.037,bottom,y+.055,.015,.109,stone)
      b.prism('trim',f,u-.012,u+.012,bottom,y+.057,.11,.121,brown)
    }
    b.prism('trim',f,x-.129,r+.125,y,y+.061,.017,.134,brown)
    if(r-x>1)b.prism('trim',f,center-.043,center+.043,bottom,y,.026,.106,clay)
    if(bars)for(const v of [.077,.236,.356,.625,.751,.907]){
      const u=mix(x,r,v)
      b.line('trim',f(u,bottom,.144),f(u,y+.055,.144),.011,5,zinc)
    }
  }
  // Missing tile in the row along the gutter. A narrow metal bracket
  // remains visible between the two red halves.
  const outer=f(13.914,19.93,.061)
  b.face('trim',f(13.834,19.973,-.032),f(13.976,19.973,-.032),
    f(13.987,20.126,-.139),f(13.833,20.126,-.139),tarnish)
  b.line('trim',outer,f(13.914,20.125,-.141),.017,5,zinc)
}
export function court12(b){
  const f=short
  const end=f.w
  b.grid('fore',10,5,(s,t)=>f(s*end,mix(20.656,22.446,t)+.044*s,.024),
    (s,t)=>july(1089+31*s,2384+13*(1-t)-7*s),[1.69,1.459,1.352])
  b.rail('trim',[f(0,22.414,.045),f(end,22.467,.045)],.051,7,tarnish)
  // The narrow wall window partly covered by the three-flue chimney.
  const x0=4.078,x1=5.184
  b.prism('trim',f,x0,x1,21.504,22.016,.025,.057,black)
  for(const u of [x0-.032,(x0+x1)*.5,x1+.032])
    b.prism('trim',f,u-.033,u+.033,21.469,22.038,.023,.113,stone)
  b.prism('trim',f,x0-.098,x1+.098,22.004,22.092,.021,.118,stone)
  b.prism('trim',f,x0-.112,x1+.105,21.441,21.511,.018,.15,stone)
  const pipe=[f(5.741,22.578,.28),f(5.75,22.397,.184),f(5.747,22.259,.064),
    f(5.76,22.073,.077),f(5.76,20.74,.077)]
  b.rail('trim',pipe,.056,8,tarnish)
  b.line('trim',pipe[0],mv(pipe[0],-.084),.077,7,zinc)
  // The white cheek below the transverse roof, only down to the main
  // roof line. Keep its triangular outline at both ends.
  const left=[-374.486,20.352,-102.371],right=[-376.736,22.311,-102.873]
  const high=[-373.74,22.452,-102.619]
  b.face('fore',left,right,high,null,1.086,[july(1082,2373),july(1093,2374),july(1086,2362)])
  const q=lerp(left,high,.925)
  b.line('trim',q,high,.024,6,tarnish)
}
