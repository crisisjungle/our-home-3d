import {structure} from '../../../web/europe/prague/nicholas/build.js'
import {art} from '../../../web/europe/prague/nicholas/data/index.js'
import {fingerprint} from '../../../web/europe/prague/vitus/occlusion.js'

export function geometry(){
  const group=structure(new Proxy({},{get:(o,k)=>({name:k})}))
  return {hash:fingerprint(group),parts:group.children.map(mesh=>{
    const g=mesh.geometry,text=mesh.material.name
    return {text,xyz:g.attributes.position.array,normal:g.attributes.normal.array,index:new Uint32Array(g.index.array),
      glass:art[text]?.[1]==='glass'||text==='wick',
      floor:text==='paving'||text==='chapelStone',
      vault:['kracker','palko','lantern','westConch','conchNorth','conchSouth','spandrels','conchEast',
        'galleryBarrel','barbaraFresco','michaelVault','chapelFresco'].includes(text)}
  })}
}
