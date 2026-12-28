import * as T from 'three'
import {makeReef} from './reef.js'
import {makeFish} from './fish.js'
import {makeDeep} from './deep.js'
import {drifter} from './medusae.js'
import {humpback} from './pod.js'
import {makeBottom} from './benthos.js'
import {seeded} from './chart.js'
import {releasePatch} from './habitat.js'

// Explicit matches keep the camera and source aligned for secondary subjects.
// These films illustrate shape and motion. Some are related species or sites.
const subjects={
  1:[[/鳃冠|管虫/,2],[/珊瑚/,1]],2:[[/鲀/,1]],
  3:[[/刺尾/,1],[/鹦嘴/,2],[/珊瑚/,3]],
  4:[[/海金|花鮨|花鲈|拟花鮨/,1],[/珊瑚/,2]],
  5:[[/俯看/,1]],6:[[/海扇/,5],[/脑珊瑚/,2],[/海绵/,6],[/蓝光鳃鱼/,7]],
  7:[[/巨藻/,1],[/海獭/,2],[/海胆/,3],[/海星/,6]],8:[[/座头鲸/,1],[/头颈/,2]],
  9:[[/金鳞/,1],[/鳐/,2],[/薄片珊瑚/,4]],13:[[/离底/,0],[/章鱼/,1]],
  19:[[/虾/,2]],20:[[/幼蟹/,1]]
}
export function sourceFor(id,label){
  return subjects[id]?.find(([test])=>test.test(label))?.[1]??0
}
function migrant(root,targets){
  const clock={value:0},calfTime={value:0}
  const flukes={value:new T.Vector4(1,0,0,0)}
  const whale=humpback(clock),calf=humpback(calfTime,flukes)
  whale.name='座头鲸 · 母鲸'
  calf.name='座头鲸 · 幼鲸'
  calf.scale.setScalar(.44)
  root.add(whale,calf)
  targets.push({focus:whale,label:'座头鲸母子 · 远望',radius:9.66,far:true})
  function swim(t){
    clock.value=t;calfTime.value=t*1.34+1.16
    flukes.value.set(1,0,0,0)
    const a=.052*t-.24
    whale.position.set(23*Math.sin(a),3.29+1.15*Math.sin(t*.13),-43+20*Math.cos(a))
    whale.rotation.set(.059*Math.sin(.62*t+.84),a,.067*Math.cos(.13*t),'YZX')
    // Keep the little one on the seaward side, above its mother's pectoral fin.
    const lag=1.67+.63*Math.sin(t*.24)
    calf.position.set(-lag,3.31+.34*Math.sin(.57*t),-3.09-.57*Math.cos(t*.26))
      .applyQuaternion(whale.quaternion).add(whale.position)
    calf.rotation.set(.07*Math.sin(t*.83),a+.062*Math.cos(.22*t),.11*Math.sin(t*.52),'YZX')
  }
  return {swim,calf,calfTime,flukes,whale}
}

export function populate(scene,sea,mark){
  const station=mark.leg,opts={continuous:true}
  const {id}=station
  const root=new T.Group()
  root.name=station.title
  const random=seeded(419*id),bottomSeed=seeded(713*id)
  const bed=id<=9?makeReef(root,id,bottomSeed,opts):station.bottom?makeBottom(root,id,bottomSeed,opts):null
  const hero=id<=9?makeFish(root,id,random):
    station.bottom||id===11?makeDeep(root,id,random):drifter(root,id,random,sea.uniforms)
  const targets=[{...hero,label:hero.label||station.subject},...hero.extras||[]]
  if(bed?.focus&&station.reef)targets.push({...bed,label:bed.label||station.reef,reef:true})
  if(bed?.brain)targets.push({...bed.brain,spawn:true,reef:true})
  if(bed?.extras)targets.push(...bed.extras)
  const whale=id===8?migrant(root,targets):null
  // Append close-ups last to keep existing reef and whale links stable.
  if(hero.details)targets.push(...hero.details)
  targets.forEach(o=>{
    o.source=sourceFor(id,o.label)
    if(o.elevation==null)o.elevation=station.bottom&&id!==22?.32:o.reef?.22:.065
    if(/鳐|^绿海龟$/.test(o.label))o.elevation=.45
  })
  sea.coat(root)
  root.position.copy(mark.point)
  root.updateMatrixWorld(true)
  root.visible=false
  scene.add(root)
  const eye={position:new T.Vector3()}
  return {
    root,mark,targets,pod:whale,shade:bed?.shade,ground:bed?.ground||(()=>-Infinity),crests:bed?.crests,
    observe(index,enabled=false,start){bed?.spawn?.(!!targets[index]?.spawn&&enabled,start)},
    tick(t,camera){
      eye.position.subVectors(camera.position,root.position)
      bed?.tick(t,eye);hero.tick(t,eye);whale?.swim(t)
    },
    dispose(){releasePatch(root)}
  }
}
