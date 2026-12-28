import {BufferGeometry} from 'three'
import {axes,local} from './skin.js'
import heights from './heights.json'

// Match all three survey coordinates in centimetres. The two roofs at
// the joint reuse vertices. Compute new elevations only once per corner.
export function anchor(x,y,z){
  const key=[x,y,z].map(k=>Math.round(k*100)).join(',')
  return [x,(heights[key]??y*1000)*.001,z]
}

const ids=['77645','77297','76402']
const match=(key,tri)=>{
  const f=axes[key]
  return tri.every(p=>{
    const [u,v]=local(f,p)
    return Math.abs(v)<.037&&u>=-.04&&u<=f.w+.04
  })
}
// Three short wall returns form the recess around the service gate.
// The cheek triangles at each dormer have no useful photograph in the
// 2009 atlas. Keep their exact geometry including nonplanar end points.
function wingPart(tri){
  const a=tri.map(p=>local(axes.V1,p))
  if(a.every(([u,d])=>u> -2.03&&u<.018&&d> -3.851&&d<=.022))return 'recess'
  if(tri.every(p=>p[1]>9.95&&p[1]<11.49)&&a.every(([u,d])=>u>=2.383&&u<=12.42&&d> -3.39&&d<-.699)){
    return a.every(([,d])=>d> -1.01)?'dormer':'cheek'
  }
}
const fronts=[['R1','R2','R3','Q1','Q2','Q3','Q4'],['R4','R5','V1','V2','V3','V4','V5','V6','V7'],['H1','H2','H3','H4','H5','H6']]

// Restrict the replacement to the 2009 street shell. The hidden bottom
// plates below the ground and the unmeasured return walls are retained.
// Existing dormers are superseded as well, including in the flight index.
export function surveyShell(meshes,header){
  const owners=ids.map(k=>header.features.findIndex(p=>p[0]===k))
  if(owners.some(id=>id<0))throw Error('Cihelná object missing in Prague survey')
  const deck=ids.map((id,i)=>({id,owner:owners[i],faces:[],slopes:[],ends:{},wing:[],flues:[],returns:[],eaves:[],ridge:0,attic:0}))
  for(const [key,m] of Object.entries(meshes)){
    if(!m.owners||!(/^(roofs|wall\d|clayRidge|surveyRelief)$/.test(key)))continue
    const {indices,position,owners:objects}=m
    const joins=new Map()
    const mapping=Object.fromEntries(owners.map((id,j)=>[id,j]))
    for(let i=0;i<objects.length;i++){
      const j=mapping[objects[i]]
      if(j==null||m.superseded?.[i])continue
      const record=deck[j]
      const tri=[0,1,2].map(c=>{
        const k=indices[i*3+c]*3
        return [position[k],position[k+1],position[k+2]]
      })
      if(key.startsWith('wall')){
        for(const [c,p]of tri.entries()){
          const corrected=anchor(...p)
          if(Math.abs(corrected[1]-p[1])>.0002)joins.set(indices[i*3+c]*3+1,corrected[1])
        }
      }
      const lo=Math.min(...tri.map(p=>p[1])),hi=Math.max(...tri.map(p=>p[1]))
      if(key==='clayRidge')record.ridge++
      else if(key==='surveyRelief'){
        if(j===1)record.flues.push(tri)
        else if(j===2)record.attic++
        else continue
      }
      else if(hi>17&&j===0)record.eaves.push('T')
      else if(key==='wall7'&&j===0&&lo>9.3&&hi<11.6&&tri.every(([x,,z])=>x>=-70.71&&x<=-67.44&&z<=-172.39&&z>=-179.46)){
        // One complete 4.316 m² roof facet on the return is stored as
        // a wall in 2009. Include the original three edges in both rays.
        record.slopes.push(tri.map(p=>anchor(...p)))
      }
      else if(key==='roofs'&&lo>9){
        record.slopes.push(tri.map(p=>anchor(...p)))
      }else if(key.startsWith('wall')){
        const k=fronts[j].find(s=>match(s,tri))
        const piece=j===1&&wingPart(tri)
        if(k&&hi>8.9&&(lo<7||k==='V2')){
          if(k==='V2'||k==='V3'||k==='V4')record.returns.push({k,points:tri.map(p=>anchor(...p))})
          record.eaves.push(k)
          if(k[0]==='V'){
            const y=record.ends[k]??=[0,0]
            for(const p of tri){
              const i=local(axes[k],p)[0]>.5?1:0
              y[i]=Math.max(y[i],anchor(...p)[1])
            }
          }
        }
        else if(piece)record.wing.push({kind:piece,points:tri.map(p=>anchor(...p))})
        else if(j!==2&&lo>9.34&&hi<12.6&&hi-lo>.36){
          // The return at the mansard break. Its two ledges have
          // identical plan coordinates, so top projection is singular.
          const f=fronts[j].filter(s=>s[0]!=='V').find(s=>tri.every(p=>{
            const [u,v]=local(axes[s],p)
            return v>=-1.88&&v<=-.85&&u>(s==='Q3'?-3.72:-1.62)&&u<axes[s].w+1.22
          }))
          if(!f)continue
          record.faces.push([f,tri.map(p=>anchor(...p))])
        }else continue
      }else continue
      m.superseded??=new Uint8Array(objects.length)
      m.retired??=new Uint8Array(objects.length)
      m.superseded[i]=m.retired[i]=1
    }
    // Align the unmodified rear gables with the corrected eaves.
    for(const [index,level]of joins)position[index]=level
    if(joins.size)m.geometry.attributes.position.needsUpdate=true
  }
  for(let i=0;i<3;i++){
    const record=deck[i]
    for(const key of fronts[i])if(!record.eaves.includes(key))throw Error('Missing Cihelná wall '+key)
    if(!record.slopes.length)throw Error('Missing Cihelná roof '+record.id)
  }
  return deck
}

// Register the visible slopes, eaves and fittings in both modes of the
// municipal surface lookup. The same vertex arrays back the renderer.
export function flightIndex(groups){
  let n=0,count=0
  const source=[]
  for(const [owner,part]of groups){
    for(const m of part.children){
      const g=m.geometry
      source.push([owner,g])
      n+=g.attributes.position.count
      count+=g.index.count
    }
  }
  const position=new Float32Array(n*3),indices=new Uint32Array(count),owners=new Uint16Array(count/3)
  let start=0,ptr=0
  for(const [owner,g]of source){
    position.set(g.attributes.position.array,3*start)
    const raw=g.index.array
    owners.fill(owner,ptr/3,(ptr+raw.length)/3)
    for(let i=0;i<raw.length;i++)indices[ptr++]=raw[i]+start
    start+=g.attributes.position.count
  }
  const geometry=new BufferGeometry()
  geometry.userData.attachment=true
  geometry.setIndex([])
  return {geometry,position,indices,owners,cells:{x:-144,z:-333,size:2,cols:56,rows:98}}
}
