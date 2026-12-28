import {BufferAttribute} from 'three'
import {axes,ids,local} from './frame.js'
const records=new WeakMap()
// Same thresholds as storch_roof.envelope. The original roof, its
// UVs and its ownership stay in the height/selection data. Only its
// display indices change. Keep the clay ridge measured by IPR.
const depths=[12.93,18.256,22.603,18.237,10.976,24.244]
const eaves=[28.14,27.11,26.61,25.707,23.61,25.234]
function conceal(m,n){
  m.superseded??=new Uint8Array(m.owners.length)
  m.superseded[n]=1
}
function slope(i,q){
  if(!q.every(([x,y,z])=>{
    const t=-local(axes[i],x,z)[1]
    return y>eaves[i]&&t>=-.254&&t<=depths[i]
  }))return false
  const [a,b,c]=q
  const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2]
  const l=c[0]-a[0],h=c[1]-a[1],r=c[2]-a[2]
  const y=w*l-u*r
  return Math.abs(y)>.106*Math.hypot(v*r-w*h,y,u*h-v*l)
}
function frontage(m){
  const {position:p,indices}=m
  const keep=[]
  for(let n=0;n<indices.length;n+=3){
    const a=indices[n],b=indices[n+1],c=indices[n+2]
    const x=(p[a*3]+p[b*3]+p[c*3])/3
    const z=(p[a*3+2]+p[b*3+2]+p[c*3+2])/3
    if(x>696&&x<782&&z> -94&&z< -54&&axes.some((f,i)=>{
      const [u,d]=local(f,x,z)
      return u>(i===0?-.16:-.83)&&u<f.w+(i===4?.61:.71)&&d> -1.12&&d<(i===5?4.65:11.15)
    }))continue
    keep.push(a,b,c)
  }
  const count=(indices.length-keep.length)/3
  if(count){
    // streets/city.bin is a display-only surface. It has no link to
    // survey(), and no owners. Do not change the index of city.bin.
    m.indices=Uint32Array.from(keep)
    m.geometry.setIndex(new BufferAttribute(m.indices,1))
  }
  return count
}
export function maskStorch(meshes,header,fronts){
  if(records.has(meshes))return records.get(meshes)
  const owners=ids.map(id=>header.features.findIndex(f=>f[0]===id))
  if(owners.some(i=>i<0))throw Error('Staroměstské náměstí 552–548 · missing owner')
  const result={owners,walls:ids.map(()=>0),roof:[],flues:[],returns:[],pitches:ids.map(()=>0),relief:0,cafe:0}
  const index=new Int8Array(header.features.length).fill(-1)
  owners.forEach((owner,i)=>index[owner]=i)
  for(const [key,m]of Object.entries(meshes)){
    if(!m.owners||(!/^wall\d+$/.test(key)&&key!=='roofs'&&key!=='clayRidge'&&key!=='surveyRelief'))continue
    const {position:p,indices}=m
    for(let n=0;n<m.owners.length;n++){
      const i=index[m.owners[n]]
      if(!(i>=0))continue
      const q=[0,1,2].map(k=>{
        const j=indices[3*n+k]*3
        return [p[j],p[j+1],p[j+2]]
      })
      // Original 550 chimney bank is a single L, including vertical
      // returns at the two slopes. Its measured envelope is retained
      // and resurfaced on those exact triangles in roofs.js.
      if(key==='clayRidge'){
        if(i===2&&q.every(([x,y,z])=>{
          const [u,d]=local(axes[i],x,z)
          return y>33.65&&u>2.33&&u<6.892&&d< -9.23&&d> -14.44
        }))conceal(m,n)
        continue
      }
      if(i===2&&q.some(([,y])=>Math.abs(y-33.88)<.007)){
        conceal(m,n)
        result.flues.push(q)
        if(key==='roofs'&&slope(i,q))result.pitches[i]++
        continue
      }
      if(i===0&&key!=='surveyRelief'&&
         q.some(([x,y,z])=>Math.abs(x-763.25)<.01&&Math.abs(y-34.57)<.01&&Math.abs(z+69.2)<.01)&&
         (key!=='roofs'||!slope(i,q))){
        conceal(m,n)
        result.returns.push(q)
        continue
      }
      if(key==='roofs'){
        if(slope(i,q)){
          const layer=m.geometry.attributes.roofUV
          const coords=layer&&q.map((_,j)=>{
            const k=indices[3*n+j]
            // The shared course sample is 9 x 5, ours is 18 x 6.
            return [layer.getX(k)*.5,layer.getY(k)*5/6,layer.getZ(k)]
          })
          result.roof.push({i,q,coords})
          result.pitches[i]++
          conceal(m,n)
        }
        continue
      }
      if(key==='surveyRelief'){
        // Survey attachments form separate components in each house.
        // Exclude only the front units. In particular leave the rear
        // return of 548 untouched behind its first transverse firewall.
        if(q.every(([x,,z])=>-local(axes[i],x,z)[1]<(i===4?9.48:depths[i]))){
          conceal(m,n)
          result.relief++
        }
        continue
      }
      const f=axes[i]
      if(q.every(([x,,z])=>{
        const [u,d]=local(f,x,z)
        return u>-.08&&u<f.w+.08&&Math.abs(d)<.14
      })){
        conceal(m,n)
        result.walls[i]++
      }
    }
  }
  for(const [name,mesh]of Object.entries(fronts||{})){
    if(name.startsWith('frontage')&&!mesh.owners)result.cafe+=frontage(mesh)
  }
  records.set(meshes,result)
  return result
}
