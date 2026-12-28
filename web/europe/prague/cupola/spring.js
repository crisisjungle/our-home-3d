// Eastern front, 12 April 2007. Branch traces in Q2 at 960 px.
// Position is estimated from that single projection and the 2023 canopy
// summit (-525,-212). Out-of-plane offsets are inferred.
import * as T from 'three'
import {masonry,lerp} from '../vitus/mesh.js'
import {shade} from '../roofline/slopes.js'
import views from '../../../../scripts/europe/prague/cupola/professed.json'

const limbs=[
 [536,-.3,[846,524,827,496,807,466,796,436,789,413]],
 [518,.5,[876,506,893,481,899,445]],
 [491,-.76,[840,479,820,469,794,449,771,426]],
 [476,.78,[875,458,893,450,908,421,918,384]],
 [455,.09,[836,440,814,414,793,383,790,353]],
 [441,-.35,[880,419,900,393,907,358]],
 [410,-.62,[835,394,814,381,808,353,801,318]],
 [389,.69,[839,371,824,342,812,318,813,294]],
 [379,.39,[869,363,885,341,890,302]],
 [360,-.59,[830,338,819,320,812,285,810,275]],
 [347,.58,[865,334,873,308,883,290]],
 [332,.23,[830,308,822,284,823,266]],
 [314,-.36,[857,300,868,277,869,253]],
 [303,.08,[835,278,836,250,831,242]]]
export function springSapling(parent,state,walk){
  const q=views.find(x=>x.key==='prof2')
  const c=new T.PerspectiveCamera(q.fov,4/3,.15,4930)
  c.position.fromArray(q.eye)
  c.up.fromArray(q.up)
  c.lookAt(...q.target)
  c.setViewOffset(960,720,q.hShift*480,q.shift*360,960,720)
  c.updateMatrixWorld()
  const eye=c.position.clone()
  const pt=(x,y,depth)=>{
    const v=new T.Vector3(x/480-1,1-y/360,.5).unproject(c).sub(eye)
    return v.multiplyScalar((depth-eye.x)/v.x).add(eye).toArray()
  }
  const group=new T.Group()
  const wood=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const bark=shade(0x564737),tip=shade(0x847764)
  const B=masonry(group,{bark:wood})
  const trunk=[[641,865],[547,862],[511,862],[458,859],[410,857],
               [377,856],[328,851],[297,848],[260,847],[236,845]]
  const root=pt(865,662,-525.03)
  root[1]=walk(root[0],root[2])-.039
  const path=trunk.map(([v,u],i)=>pt(u,v,-525.03+i*.017))
  B.rail('bark',[root,...path],u=>.076*(1.-u)+.009,7,bark)
  for(const [y,delta,coords] of limbs){
    const i=Math.max(1,trunk.findIndex(p=>p[0]<y))
    const start=lerp(path[i-1],path[i],(trunk[i-1][0]-y)/(trunk[i-1][0]-trunk[i][0]))
    const branch=[start]
    const m=coords.length
    for(let j=0;j<m;j+=2){
      const p=pt(coords[j],coords[j+1],start[0]+delta*(j+2)/m)
      branch.push(p)
      if(j>0){
        // Fork thickness and occluded ends estimated, the main visible
        // turns of each branch are traced above.
        const dir=Math.sign(coords[j]-856)
        const end=pt(coords[j]+dir*(6+j),coords[j+1]-13-j,p[0]-delta*.37)
        B.line('bark',p,end,.0085,4,tip)
      }
    }
    B.rail('bark',branch,t=>.022*(1-t)+.006,5,bark)
  }
  B.finish()
  const mesh=group.children[0]
  mesh.name='Praha · 2007 · Malostranské náměstí'
  mesh.visible=false
  parent.add(mesh)
  return camera=>{
    const on=camera?.userData?.ridge==='prof2'
    state.april.value=mesh.visible=on
  }
}
