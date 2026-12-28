import {writeFileSync} from 'node:fs'
import {Stone} from '../../../web/europe/milan/stone.js'
import {westFront} from '../../../web/europe/milan/west.js'
const b=new Stone(2)
westFront(b)
const faces=[]
for (let i=0;i<b.i.length;i+=3){
  const points=b.i.slice(i,i+3).map(t=>[b.p[t*3+2],b.p[t*3+1],-b.p[t*3]])
  if(points.every(p=>p[0]<-3||p[0]>18||p[1]>17||p[2]<-1.6))continue
  for(const p of points)faces.push(...p)
}
writeFileSync(process.argv[2],Buffer.from(Float32Array.from(faces).buffer))
console.log(faces.length/9)
