import plan from './vault.json'
import {line,crown,V} from '../stone.js'

const map='organVault'
const stone=[8,316,240,180],spandrel=[270,316,246,180]
const band=[544,8,96,336],foliage=[656,8,96,336]
const fold=t=>Math.abs(1-2*Math.abs(t-Math.floor(t)-.5))
const plate=([x,y,w,h],u,v)=>[(x+.5+(w-1)*u)/1024,1-(y+.5+(h-1)*v)/512]

// South choir opening in plate 73. Both circular runs finish at a
// mitre, including the bead and fillet on either side of the soffit.
export function organArch(k){
  const [X,Y,w,r]=plan.axis,profile=plan.profile,n=profile.length-1
  // Both lower ornamental lips sit below the surveyed 24 m spring.
  // Continue the smaller collars to the base of the upper shafts.
  for(const [x,y,r]of [[107.2,22.985,1.422],[116.8,23.481,1.239]]){
    k.lathe('stone',x,9.6,[[y,r],[y+.049,r*1.036],[y+.085,r],
      [24.032,r],[24.044,r*.81]],16,0xaba296)
  }
  for(const side of [-1,1]){
    const chart=[8,side<0?8:160,512,136]
    const path=(u,j)=>{
      const [dr,z]=profile[j],R=r+dr
      const a=u*Math.acos((r-w)/R)
      return [X+side*(R*Math.cos(a)-(r-w)),Y+R*Math.sin(a),z]
    }
    k.grid(map,48,n,(u,v)=>[...path(u,Math.round(v*n)),...plate(chart,u,.058+.846*v),1.19])
    k.grid(map,2,n,(u,v)=>{
      const [x,y,z]=path(0,Math.round(v*n))
      return [x,24+(y-24)*u,z,...plate(chart,.19*(1-u),v),.7+.19*u]
    })
    // The older jamb and the vault web spring at a wider span. Keep
    // those measured boundaries. Close the reveal between the two.
    const spring=x=>24+crown((x-112)/4.8,4.8,6.79)
    for(const j of [0,n]){
      k.grid(map,48,4,(u,v)=>{
        const [x,y,z]=path(u,j)
        const roof=Math.max(y+.036,spring(x)+.073)
        return [x,y+(roof-y)*v,z+(9.6-z)*v,...plate(chart,u,.18+.5*v),.55]
      })
    }
    k.grid(map,4,n,(u,v)=>{
      const [x,y,z]=path(0,Math.round(v*n))
      const outer=112+4.8*side
      return [x+(outer-x)*u,y,z,...plate(chart,u*.26,v),.64]
    })
  }
}

// Geometry follows the original stone arrises. The painted relief is on
// the soffit. Its narrow rolls project independently of the painted field.
const ribProfile=[[-1,.26],[-.99,.66],[-.92,.92],[-.81,.98],[-.72,.92],
  [-.66,.74],[-.55,.77],[-.53,.86],[0,.904],[.53,.86],[.55,.77],
  [.66,.74],[.72,.92],[.81,.98],[.92,.92],[.99,.66],[1,.26]]
function moulding(k,path,width,depth,chart,gain,period,grey=false){
  const n=path.length-1
  let length=0
  const frames=path.map((p,i)=>{
    const dir=path[Math.min(n,i+1)].clone().sub(path[Math.max(0,i-1)]).normalize()
    const across=new V(dir.z,0,-dir.x).normalize()
    const below=new V().crossVectors(across,dir)
    if(i)length+=path[i-1].distanceTo(p)
    return [across,below,length]
  })
  k.grid(map,ribProfile.length-1,n,(u,v)=>{
    const i=Math.round(v*n),[across,below,s]=frames[i]
    const [a,b]=ribProfile[Math.round(u*(ribProfile.length-1))]
    const p=path[i].clone().addScaledVector(across,width*a).addScaledVector(below,depth*b)
    const U=(a+1)*.5,V=fold(.5*s/period)
    const uv=grey?plate(chart,V,.062+.843*U):plate(chart,U,V)
    return [...p.toArray(),...uv,gain*(.19+.81*b)]
  })
}

export function choirWeb(k,surface,i){
  // The springing, the 45.6 m centre and all four diagonal intersections
  // stay on the measured grid. The pale field is brightest in the centre.
  k.grid(map,22,22,(u,v)=>{
    const [x,y,z]=surface(u,v)
    const a=1-.18*Math.abs(x-112)-.044*Math.abs(z+2)
    const light=1.24+(3.33+2.28*Math.max(.12,a))*Math.min(1,(y-31.2)*.115)
    return [x,y,z,...plate(stone,fold(x/6),fold(z/9)),light]
  })
  const path=line(54,t=>new V(...surface(0,t).slice(0,3)))
  moulding(k,path,.332,.443,i===0||i===2?band:foliage,3.13,5.87)
  // The transverse arch immediately east of the crossing is visible
  // just to the right of the diagonal pair in both 72 and 73.
  if(i===1){
    const arc=line(68,t=>{
      const s=Math.sin((t-.5)*Math.PI)
      return new V(116.8,31.2+crown(s,9.6,13.4),9.6*s)
    })
    moulding(k,arc,.481,.732,foliage,3.72,4.12)
  }
}
export function aisleMoulding(k,surface,i){
  const path=line(45,t=>new V(...surface(0,t).slice(0,3)))
  moulding(k,path,.365,.365,[8,i?160:8,512,136],1.185,5.214,true)
}
export function organWeb(k,surface){
  k.grid(map,18,18,(u,v)=>{
    const [x,y,z]=surface(u,v)
    const shoulder=Math.max(0,1-Math.abs(x-112)/2.62)
    const relief=.52*shoulder*Math.max(0,1-v*2.67)
    return [x,y+relief,z,...plate(spandrel,fold(x/5.62),fold(z/4.225)),1.68-.42*v]
  })
}

