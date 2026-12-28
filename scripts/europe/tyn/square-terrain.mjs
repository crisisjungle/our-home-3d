// From the Prague cache. Export the exact walkable slope for square.py.
import fs from 'node:fs'
import {decode,survey} from '../../../web/europe/prague/survey.js'
const {meshes,header}=decode(fs.readFileSync(new URL('../../../web/europe/prague/data/city.bin',import.meta.url)))
// The replacement mask belongs to the mixed city. No area is
// suppressed for the gradient calculation on the east side of the square.
globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>{}})})}
const s=survey(meshes,header,[])
const basis=Math.atan2(30.59,10.),x=Math.cos(basis),z=Math.sin(basis)
const rows=[]
for(let v=-5;v<=22;v+=.25){
  const row=[]
  for(let u=-55;u<=37;u+=.25){
    const y=s.ground(742.21+x*u-z*v,-126.66+z*u+x*v)
    row.push(+y.toFixed(3))
  }
  rows.push(row)
}
fs.writeFileSync('../zvon/grade.json',JSON.stringify(rows))
