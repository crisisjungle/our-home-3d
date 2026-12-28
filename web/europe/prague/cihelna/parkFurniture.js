import {footprint} from './shade.js'
import {trunks} from './parkTrees.js'
import layout from './gardenSurvey.json'
import {frame} from '../vitus/mesh.js'
import {iron,lead} from './skin.js'
import {standard} from './museum.js'
import {lawnHeight} from './parkGround.js'
import {pathAt} from './parkPath.js'

// Praha MHMP lamp post register, 107241–107248, project-local metres.
const lampFeet=[[-69.26,-268.56],[-53.21,-262.16],[-34.71,-263.95],[-28.31,-280.82],
  [-42.46,-289.18],[-26.24,-299.21],[-23.11,-316.42],[-18.26,-331.44],[-37.59,-321.95]]
const lampScale=4.55/4.063
export const parkBulbs=lampFeet.map(([x,z])=>[x,lawnHeight(x,z)+3.538*lampScale,z])
const black=[.018,.021,.023],timber=[.459,.216,.074],light=[.617,.372,.179]
const xz=(s,d)=>{const [x,,z]=pathAt(s,0,d);return [x,z]}
const pathSeat=(s,d)=>frame(xz(s-.93,d),xz(s+.93,d))
const fromDSM=(x,z,r)=>frame([x-.85525*Math.sin(r),z+.85525*Math.cos(r)],
    [x+.85525*Math.sin(r),z-.85525*Math.cos(r)])
const measured=layout.centres.map(v=>fromDSM(...v))
// Direction follows the three longitudinal boards in the TaK photograph.
// On the two nearest seats DSC 5754 resolves the feet and the end caps.
export const benches=[
  measured[0],measured[1],
  fromDSM(-23.654,-272.584,.13),fromDSM(-24.493,-269.12,.326),
  fromDSM(-25.648,-265.979,.489),pathSeat(58.11,4.62),
  pathSeat(55.776,4.63),pathSeat(53.574,4.638),pathSeat(51.31,4.65),
  fromDSM(-21.503,-294.193,.156),measured[3],measured[2],measured[4],
  pathSeat(86.062,-2.484),pathSeat(90.154,-2.434),pathSeat(94.406,-2.43)
]
const bins=[[-27.451,-264.187],[-22.26,-285.713],[-30.572,-288.449],[-31.885,-317.202]]
const obstacles=[]
const add=(f,h,width,extra=0)=>obstacles.push({f,h,width,extra})
const post=(x,z,h,r)=>add(frame([x-.001,z],[x+.001,z]),h,r,r)
export function parkTop(x,z,pad=.04){
  if(x< -111||x> -12||z< -319||z> -250.9)return -Infinity
  let h=-Infinity
  for(const t of obstacles){
    const {f}=t
    const dx=x-f.a[0],dz=z-f.a[1],u=dx*f.dx+dz*f.dz
    if(u< -pad-t.extra||u>f.w+pad+t.extra||Math.abs(dx*f.dz-dz*f.dx)>pad+t.width)continue
    h=Math.max(t.h,h)
  }
  return h
}
function seat(b,f,i){
  const h=lawnHeight(...f.plan(f.w*.5))+(measured.includes(f)?.5059:.481)
  const c=i%2?timber:light
  for(let j=0;j<3;j++){
    const d=(j-1)*.147
    b.prism('joinery',f,-.009,f.w+.009,h-.044,h,d-.069,d+.069,j===1?timber:c)
    for(const v of [-1,1]){
      const r=d+v*.066
      b.line('solid',f(0,h-.003,r),f(f.w,h-.003,r),.003,4,timber)
    }
  }
  for(const j of [0,f.w]){
    b.prism('solid',f,j-.025,j+.025,h-.062,h+.001,-.2449,.2449,black)
    for(const v of [-1,1]){
      const d=.22045*v
      const y=lawnHeight(...f.plan(j,d))
      b.prism('solid',f,j-.024,j+.024,y-.015,h-.023,d-.024,d+.024,black)
      b.prism('solid',f,j-.028,j+.028,y-.012,y+.012,d-.027,d+.027,lead)
      b.line('solid',f(j-.025,h-.034,d*.67),f(j+.025,h-.034,d*.67),.011,6,lead)
    }
  }
  for(const d of [-.152,.152])b.prism('solid',f,0,f.w,h-.071,h-.045,d-.027,d+.027,iron)
  if(i>=13){
    // Bench backs face the flower beds, across the asphalt from the river.
    for(let k=0;k<9;k++){
      const d=-.213-k*.008
      b.prism('joinery',f,-.003,f.w+.003,h+.072+k*.038,h+.102+k*.038,d-.014,d+.014,timber)
    }
    for(const u of [0,f.w*.5,f.w])b.line('solid',f(u,h-.009,-.235),f(u,h+.427,-.321),.017,5,black)
    add(f,h+.433,.306,.039)
  }else add(f,h+.002,.246,.025)
}
export function parkFurniture(b){
  obstacles.length=0
  for(const [i,f]of benches.entries())seat(b,f,i)
  for(const [x,z]of lampFeet){
    const y=lawnHeight(x,z)
    standard(b,[x,y-.013,z],lampScale)
    b.post('solid',x,z,.168,y-.071,y+.01,10,iron)
    post(x,z,y+4.55,.151)
  }
  for(const [x,z]of bins){
    const h=lawnHeight(x,z)
    const bin=frame([x-.155,z-.017],[x+.155,z+.017])
    b.prism('solid',bin,0,.312,h-.052,h+.932,-.154,.154,[.021,.023,.032])
    b.prism('solid',bin,-.012,.324,h+.91,h+.951,-.168,.168,iron)
    b.prism('solid',bin,.041,.275,h+.951,h+.953,-.121,.121,black)
    b.prism('solid',bin,.017,.289,h+.873,h+.909,.155,.157,[.117,.173,.149])
    post(x,z,h+.954,.212)
  }
}

export function parkShadow(){
  const {splat,map}=footprint(1536,116,-116,-340,true)
  for(const f of benches){
    splat(f,.5*f.w,0,1.236,.375,.363)
    for(const u of [0,f.w])for(const v of [-.22,.22])splat(f,u,v,.119,.092,.794)
  }
  const disk=(x,z)=>frame([x,z],[x+1,z])
  for(const [x,z]of lampFeet)splat(disk(x,z),0,0,.31,.287,.814)
  for(const [x,z]of bins)splat(disk(x,z),0,0,.39,.42,.686)
  for(const [x,z,r,h]of trunks){
    const f=disk(x,z)
    splat(f,0,0,r*2.31,r*2.39,.674)
    if(h>9)splat(f,-1.372,1.342,(h-2.16)*.474,(h-3.16)*.531,.657,1)
  }
  return map
}
