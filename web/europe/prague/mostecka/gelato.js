// Bank, west face (38/24). E2, October 2016, 3840 × 2560.
// The awning is rolled up. Read the fascia, transom, open leaf,
// glass, joinery and displays independently. Never project the
// outdoor pedestrians onto the reveals hidden behind them.
import {frame,mix} from '../vitus/mesh.js'
import {cornerLines} from './square.js'

const edge=frame(cornerLines.bank.slice(0,2),cornerLines.bank.slice(2))
const base=10.212,ledge=13.307
const tone=[1.161,.04,.647],black=[.041,.016,.012],brown=[.167,.088,.055]
const wood=[.207,.111,.074],bronze=[.067,.055,.04]
const uv=(x,y)=>[x/690,1-(y-1476)/778]

export function october(b){
  function panel(l,r,a,h,depth,box,shade=tone){
    const [x0,y0,x1,y1,X=x0,Y=x1]=box
    const sample=(s,t)=>uv(mix(mix(X,Y,s),mix(x0,x1,s),t),mix(y1,y0,t))
    b.grid('gelato',6,4,(s,t)=>edge(mix(l,r,s),mix(a,h,t),depth),sample,shade)
  }
  const strip=(l,r,y,h,d,shade)=>b.prism('joinery',edge,l,r,y,h,.21,d,shade)
  strip(9.034,13.538,base,14.819,.228,black)
  strip(9.06,13.512,base+.016,ledge+.528,.239,brown)
  // E2 projects the west sign between x=0 (cropped) and 682.
  // The left return is outside the photograph.
  panel(9.128,13.552,14.094,14.932,.344,[3,1514,681,1653],[1.21,.094,.6])
  strip(9.12,13.553,14.893,14.977,.406,bronze)
  strip(9.128,13.556,14.065,14.094,.399,brown)
  panel(9.224,13.391,13.723,14.071,.417,[21,1641,662,1708],[1.19,.04,.589])
  // Triangular iron folding arms and their hook plates.
  for(const u of [10.049,12.341]){
    b.line('joinery',edge(u,12.916,.364),edge(u,14.062,.448),.018,7,bronze)
    b.line('joinery',edge(u,13.735,.432),edge(u,13.801,.293),.018,7,bronze)
    b.prism('joinery',edge,u-.031,u+.031,12.91,12.993,.301,.391,bronze)
  }
  panel(9.146,13.419,ledge,13.845,.256,[3,1686,639,1767],[.911,.14,.708])
  panel(10.118,11.119,10.434,ledge,.249,[164,1779,303,2215,124,277],[.986,.112,.822])
  panel(11.119,12.108,10.436,ledge,.307,[307,1779,456,2202,285,427],[1.195,.023,.663])
  panel(9.121,9.887,10.412,ledge,.294,[7,1776,101,2205,7,76])
  panel(12.319,13.107,12.134,ledge,.294,[521,1784,608,1933,518,593])
  // The passing group hides the lower right door panel. Use only
  // painted timber and the uncovered left-hand glass on this portion.
  panel(12.319,13.107,11.269,12.134,.294,[15,1897,74,2061,12,66])
  for(const u of [9.056,9.951,12.193,13.239]){
    strip(u-.081,u+.081,base,14.062,.328,brown)
    strip(u-.046,u+.046,11.36,13.971,.35,wood)
    for(const y of [11.156,11.248,11.716,11.822,13.317])
      strip(u-.1,u+.1,y,y+.042,.379,wood)
  }
  strip(9.14,13.484,13.281,13.356,.334,brown)
  for(const [a,c] of [[9.099,9.916],[11.122,12.117],[12.286,13.153]]){
    strip(a,c,10.306,11.169,.31,wood)
    strip(a-.018,c+.018,11.146,11.203,.365,brown)
    strip(a+.057,c-.057,10.493,11.045,.328,brown)
    panel(a+.083,c-.083,10.519,11.019,.333,[331,2129,416,2183])
  }
  strip(12.301,13.152,11.183,11.288,.314,wood)
  strip(11.048,11.13,10.419,13.317,.316,brown)
  b.prism('joinery',edge,10.103,12.14,10.376,10.446,.225,.411,bronze)
  for(const u of [11.237,11.273])b.line('joinery',edge(u,11.41,.328),edge(u,11.681,.329),.01,7,bronze)
}
