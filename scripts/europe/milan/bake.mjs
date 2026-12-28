// Bake diffuse visibility into the individual carved bays. A Fibonacci sphere
// gives deterministic, near-uniform sampling. The renderer needs no AO pass
// and no second texture coordinate set. Call from the repository root with
// node scripts/europe/milan/bake.mjs.
import {writeFileSync} from 'node:fs'
import {deflateSync} from 'node:zlib'
import {bake} from "./occlude.mjs"
import {elements} from '../../../web/europe/milan/church.js'
import {fingerprint} from '../../../web/europe/milan/fingerprint.js'

const map={},data=[],levels=5
let count=0
for(let lod=1;lod<=2;lod++){
  const {templates:groups,chunks}=elements(lod)
  for(const [name,geometry] of chunks)groups.set(name,{geometry})
  for(const [key,{geometry:g}] of groups){
    const id=fingerprint(g)
    if(id in map)continue
    const b=bake(g,chunks.has(key),levels)
    map[id]=count
    count+=b.length
    data.push(b)
  }
  console.log('Level '+lod+', '+count+' vertices')
}
const pixels=Buffer.concat(data)
const packed=deflateSync(pixels,{level:9}).toString('base64')
const result=JSON.stringify({map,packed,levels})+'\n'
writeFileSync(new URL('../../../web/europe/milan/occlusion.json',import.meta.url),result)
console.log('Occlusion '+result.length+' bytes')
