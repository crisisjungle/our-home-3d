// Exposed mantle of the central island separating the two upper falls.
import {MathUtils} from 'three'
import {inflateMap} from './decode.js'
import mantle from './cap-rim.json'

const {lerp,smoothstep,clamp}=MathUtils
const bell=(x,w)=>Math.exp(-((x/w)**2))

// Two rills turn around the weathered plates. Register their forks
// in plan, with the inlet and the exit kept fixed in each water stage.
const meander=e=>.165*bell(e-.56,.35)-.093*bell(e-1.48,.28)-.14*bell(e+.58,.287)
const reach=e=>-.17*bell(e-.21,.49)+.247*bell(e-2.02,.591)-.084*bell(e-2.93,.216)
export function followFlutes(e,n,u){
  const left=bell(n-.671,.521)*meander(e)
  const right=bell(n-1.988,.643)*reach(e)
  return (left+right)*smoothstep(u,.0,.13)*(1-smoothstep(u,.84,.989))
}

// This narrow channel curves around the high centre spur. The bed, rim
// and water share its position, so no horizontal sheet hangs in midair.
export function notch(s,side){
  // The last few centimetres before the ballistic jet have the same
  // sideways speed as the first airborne parcel. Keep the surveyed
  // release point, the exposed boulder and the landing plume fixed.
  const bend=smoothstep(s,.394,.915)
  const toe=(s-1)*smoothstep(s,.774,1)
  const width=.41-.168*s+.046*Math.sin(6.2*s)+.053*Math.sin(14.87*s)*(1-s)
  const bendIn=smoothstep(s,.05,.39)*(1.-smoothstep(s,.51,.749))
  const n=4.51-1.16*bend+side*width-.283*bendIn+1.21776*toe
  const e=1.24+3.63*s+.1*side*bend-.43*smoothstep(s,.54,.976)-1.53*toe
  const z=19.66-.04*s-.125*Math.max(0,s)**8+.039*Math.sin(4.86*side)*s
  return [e,n,z]
}

// Compress the upper part of each column along the winding channel.
// It cuts both the old strike lip and the new mantle. The last several
// rows of each bank still meet the vertical face. Keep the local slope
// positive to avoid a folded face where the current emerges.
export function notchBed(e,n,h){
  if(n<2.62||n>5.29||h<18.97||e<-.81||e>4.7)return h
  let s=(e-1.24)/3.63
  for(let j=0;j<5;j++)s+=(e-notch(s,0)[0])/3.63
  const [,a,z]=notch(s,0)
  const w=notch(s,1)[1]-a
  const slope=(notch(s-.018,0)[1]-notch(s+.018,0)[1])/.13
  const width=w+.12*Math.abs(slope)+.033*Math.cos(11.1*e+14.19*n)
  const run=(1-smoothstep(Math.abs(n-a),width*.77,width+.136))*smoothstep(s,-.53,-.19)
  const bed=z-.153+.034*Math.sin(n*9.71+2.81*e)
  return h-.88*run*Math.max(0,h-bed)
}

// The orthophoto fixes the irregular outline in plan. Only the eastern
// face has stereo height. Estimate the top and the two shallow flutes,
// keeping the actual release heights and the measured vertical edge.
export function crownSurface(){
  const {west,north,nx,ny,step,mask}=mantle
  const raw=new Int8Array(inflateMap(mask).buffer)
  if(raw.length!==2*nx*ny)throw Error('Island survey dimensions')
  return (e,n,edge,rise,chip)=>{
    const x=clamp((e-west)/step,0,nx-1.001),y=clamp((north-n)/step,0,ny-1.001)
    const i=Math.floor(x),j=Math.floor(y),k=(j*nx+i)*2
    const row=o=>lerp(raw[k+o],raw[k+o+2],x-i)
    const at=o=>lerp(row(o),row(o+2*nx),y-j)
    const d=at(0)/160,flake=at(1)*.00038
    const pore=.043*Math.sin(3.8*e+1.3*n)+.022*Math.cos(2.6*e-5.21*n)+.116*chip
    const distance=Math.max(0,edge-e)
    const left=.479+.212*smoothstep(e,-1.41,2.86)+meander(e)
    const right=1.666+.314*smoothstep(e,-.68,3.86)+reach(e)
    const northFlute=bell(n-right,.244+.054*Math.sin(e*4.17)+.047*Math.cos(7.23*e))
    const southFlute=bell(n-left,.176+.061*Math.cos(e*3.06))
    const groove=bell(n+1.39+.029*distance,.119)
    const deck=19.861+.087*smoothstep(n,-1.41,2.28)-.261*smoothstep(-n,1.64,3.51)
    const aloft=deck+pore+flake-.461*northFlute-.39*southFlute-.254*groove
    const h=lerp(19.26+.15*chip,aloft,smoothstep(d,-.26,.271))
    // Fold down into the bed outside the western contour. Near the
    // measured face join the original vertex before rising onto the cap.
    const rim=lerp(rise,h,smoothstep(distance,.0,.423))
    return rim-.58*(1-smoothstep(d,-.47,-.166))*smoothstep(distance,.26,.85)
  }
}
