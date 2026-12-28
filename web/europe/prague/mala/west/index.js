import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import smirPhoto from './smir.webp'
import westParts from './westParts.webp'
import floor from './westFloor.bin'
import {slot} from './relief.js'
import {arcade} from './arcade.js'
import {basta} from './basta.js'
import {smir} from './smir.js'
import {westRoof} from './roof.js'
import {turretsWest} from './turrets.js'
import {interior} from './interior.js'

export {maskWest,westCrown,westWalk,westObstacle} from './profile.js'
export {westStreet} from './street.js'
export const westMaps={smir:smirPhoto,westParts}

// The two materials are clipped to the original terrain triangles
// offline. Both meet the walk of the eastern neighbour at terrain +8 mm.
function paving(b){
  const bytes=unzlibSync(floor)
  const data=new Float32Array(bytes.buffer,bytes.byteOffset,bytes.length/4)
  const counts=new Uint32Array(bytes.buffer,bytes.byteOffset,bytes.length/4)
  let n=0
  for(const name of ['flag','setts']){
    const count=counts[n++]
    if(n+count*18>data.length)throw Error('West arcade paving count')
    for(let i=0;i<count;i++){
      const points=[],uv=[]
      let light=0
      for(let j=0;j<3;j++){
        const [x,y,z,s,t,q]=data.subarray(n,n+6)
        n+=6
        points.push([x,y,z])
        uv.push(slot(name,s,1-t))
        light+=q/3
      }
      b.face('westParts',...points,null,[light*.979,light*1.022,light*1.099],uv)
    }
  }
  if(n!==data.length)throw Error('West arcade paving length')
}

export function west(b){
  smir(b)
  westRoof(b)
  turretsWest(b)
  basta(b)
  arcade(b)
  interior(b)
  paving(b)
}
