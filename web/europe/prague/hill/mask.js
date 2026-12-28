// Keep the IPR ray index, eave heights and owner IDs intact. Exclude
// already-replaced courtyard faces. The decoder may have changed vertex
// indices while unwrapping the clay tiles. Match the integer XYZ sums.
import {frame} from '../vitus/mesh.js'
import survey from './survey.json'
export const frames=Object.fromEntries(Object.entries(survey.axes).map(([name,ends])=>[name,frame(...ends)]))
const ids=survey.planes.map(s=>s.owner)
const coverage=new WeakMap()
const signatures=survey.planes.map(({planes})=>new Map(planes.flatMap(([kind,angle,slope,rows])=>{
  const a=angle*Math.PI/180
  const axis={kind,x:Math.cos(a),z:Math.sin(a),slope}
  return rows.map(key=>[key.join(','),axis])
})))
const walls=Object.fromEntries(Object.entries(survey.wall).map(([key,rows])=>[key,new Set(rows.map(r=>r.join(',')))]))
const oldSites=Object.entries(survey.retired)
// Two ends of one 2024 terrain break are 0.44 and 0.15 m outside
// the S7 wall. The 2023 mesh shows a continuous court below it. Move
// both endpoints behind the wall by the same vector, preserving all
// elevations and the signs of the twelve affected projected triangles.
// Duplicates occur on several texture pages; never amend a changed mesh.
function closeBreak({position:p,geometry}){
  const rows=[
    [[27475,27478,27485,27490],-725.95,59.32,-424.95],
    [[27477,27482,27483,27486],-726.35,71.97,-425.05]
  ]
  for(const [ids,...xyz]of rows)for(const id of ids){
    if(xyz.some((n,k)=>p[id*3+k]!==Math.fround(n)))throw Error('Recheck the S7 terrain break')
  }
  for(const [ids,x,,z]of rows)for(const id of ids){
    p[id*3]=x-.387
    p[id*3+2]=z-.628
  }
  geometry.attributes.position.needsUpdate=true
}
function hit(f,x,z,r){
  const [[a,b,c],[d,,e],[g,,h]]=f.tri
  const det=(d-a)*(h-c)-(g-a)*(e-c)
  if(Math.abs(det)<1e-6)return false
  const i=((x-a)*(h-c)-(g-a)*(z-c))/det
  const j=((d-a)*(z-c)-(x-a)*(e-c))/det
  if(i< -r||j< -r||i+j>1+r)return false
  return b+i*(f.tri[1][1]-b)+j*(f.tri[2][1]-b)
}
export function topAt(deck,x,z,distance=.002){
  let y=-Infinity
  for(const p of deck){
    const h=hit(p,x,z,distance)
    if(h!==false)y=Math.max(y,h)
  }
  return y
}
export function maskHill(meshes,header){
  if(coverage.has(meshes))return coverage.get(meshes)
  const owners=ids.map(id=>header.features.findIndex(p=>p[0]===id))
  if(owners.some(i=>i<0))throw Error('Pražský hrad · missing palace owner')
  const retired=new Map(oldSites.map(([id,sets])=>[header.features.findIndex(p=>p[0]===id),
    Object.fromEntries(Object.entries(sets).map(([key,rows])=>[key,new Set(rows.map(r=>r.join(',')))]))]))
  const deck=[[],[]],result={owners,deck,walls:0,attics:0,retired:0}
  for(const key of [...Object.keys(walls),'wall7','surveyRelief']){
    const m=meshes[key]
    if(!m?.owners)continue
    const {position:p,indices:id}=m
    for(let i=0;i<m.owners.length;i++){
      const owner=m.owners[i]
      if(owner!==owners[0]&&owner!==owners[1]&&!retired.has(owner))continue
      if(m.superseded?.[i])continue
      const ix=+(owner===owners[1])
      const t=[0,1,2].map(j=>{
        const k=id[3*i+j]*3
        return [p[k],p[k+1],p[k+2]]
      })
      if(key==='surveyRelief'){
        const [x,y,z]=[0,1,2].map(j=>(t[0][j]+t[1][j]+t[2][j])/3)
        if(ix!==0||x< -721||x> -663||y<86.01)continue
        // The older automatic fittings marked two chimneys and the
        // broken white fleck above the balcony as solid textured cubes.
        if(![[-667.2,-458.7],[-698.4,-444.6],[-713.,-421.4],[-716.6,-440.2],[-689.5,-471.2]].some(([a,c])=>Math.hypot(x-a,z-c)<2.03))continue
        result.attics++
      }else{
        const k=[20,100,20].map((s,j)=>Math.round(s*(t[0][j]+t[1][j]+t[2][j]))).join(',')
        const f=key==='roofs'&&signatures[ix].get(k)
        if(retired.has(owner)){
          if(!retired.get(owner)[key]?.has(k))continue
          if(key==='roofs'){
            // An obsolete extrusion has no replacement roof. The ground
            // should win the survey in both modes, including in flight.
            m.retired??=new Uint8Array(m.owners.length)
            m.retired[i]=1
          }
          result.retired++
        }else if(f)deck[ix].push({tri:t,axis:f})
        else if(ix===0&&walls[key]?.has(k))result.walls++
        else continue
      }
      m.superseded??=new Uint8Array(m.owners.length)
      m.superseded[i]=1
    }
  }
  if(result.retired!==24||deck.some((d,i)=>d.length!==signatures[i].size)||result.walls!==Object.values(walls).reduce((n,set)=>n+set.size,0))
    throw Error('IPR 70087 / 71094 · re-register the southern slopes')
  closeBreak(meshes.terrain)
  coverage.set(meshes,result)
  return result
}
