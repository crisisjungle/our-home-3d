// Rebuild the exact same geometry in Node. The stub supplies names only.
// The JS builder is shared with the running Three.js scene.
import * as T from 'three'
import {masonry} from '../../../web/europe/prague/vitus/mesh.js'
import {columnPlan} from '../../../web/europe/prague/vitus/plan.js'
import {shell} from '../../../web/europe/prague/vitus/shell.js'
import {furnish} from '../../../web/europe/prague/vitus/interior.js'
import {art} from '../../../web/europe/prague/vitus/data/index.js'
import {fingerprint} from '../../../web/europe/prague/vitus/occlusion.js'

export function geometry(){
  const m=new Proxy({},{get:(p,k)=>({name:k})})
  const group=new T.Group()
  const b=masonry(group,m)
  shell(b,columnPlan())
  furnish(b)
  b.finish()
  return {hash:fingerprint(group),parts:group.children.map(mesh=>{
    const g=mesh.geometry,text=mesh.material.name
    return {text,xyz:g.attributes.position.array,normal:g.attributes.normal.array,index:new Uint32Array(g.index.array),
      glass:art[text]?.[1]==='glass'||text==='candle',
      floor:art[text]?.[1]==='floor',vault:text==='lime'}
  })}
}
