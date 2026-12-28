import plan from './plan.json'
// Local transverse coordinate u goes south across the west façade. Depth d
// increases towards the square. Same survey origin as the main church floor.
export const x0=-625.27,z0=-163.36,y0=18.55,yaw=1.65*Math.PI/180
const co=Math.cos(yaw),si=Math.sin(yaw)
export const section=(x,z)=>[(z-z0)*co-(x-x0)*si,(x0-x)*co+(z0-z)*si]
export const world=(u,d)=>[x0-d*co-u*si,z0-d*si+u*co]

// The input terrain includes a low-resolution scan of the stair tops. Remove
// just that bulge. Keep the upper storeys and ID of the municipal survey.
const prepared=new WeakSet()
export const westPrepared=header=>prepared.has(header)
export function westBase(meshes,header){
  const owner=header.features.findIndex(id=>String(id[0])==='76469')
  if(owner<0)return
  prepared.add(header)
  const p=meshes.terrain.position
  for(let i=0;i<p.length;i+=3){
    if(p[i]< -634||p[i]> -621||p[i+2]> -146||p[i+2]< -181)continue
    const [u,d]=section(p[i],p[i+2])
    if(Math.abs(u)>16.2||d< -3.4||d>6.25)continue
    const grade=17.066-.046*u - .169*Math.max(0,Math.min(1,(-u-4)/4))
    const weight=Math.min(1,6.25-d,16.2-Math.abs(u))
    p[i+1]+=Math.min(0,grade-p[i+1])*weight
  }
  for(const [name,m] of Object.entries(meshes)){
    const flat=name.startsWith('wall')
    if(!(flat||name.startsWith('survey'))||!m.owners?.includes(owner))continue
    const {geometry,position:p,indices,owners,slots}=m
    const keep=new Uint8Array(owners.length).fill(1)
    for(let i=0;i<owners.length;i++){
      if(owners[i]!==owner)continue
      const a=3*indices[3*i],b=3*indices[3*i+1],c=3*indices[3*i+2]
      if(flat){
        if(Math.max(p[a],p[b],p[c])< -626.73&&Math.min(p[a+2],p[b+2],p[c+2])> -179.01)keep[i]=0
      }else{
        const y=Math.max(p[a+1],p[b+1],p[c+1])
        if(y>=29.66)continue
        const [u,d]=section((p[a]+p[b]+p[c])/3,(p[a+2]+p[b+2]+p[c+2])/3)
        if(d> -.14&&Math.abs(u)<15.34)keep[i]=0
      }
    }
    if(!flat){
      // Fold the original low density front behind the new section, leaving
      // the surveyed roof, bell tower and both sides joined to its backing.
      const marked=new Set()
      for(let i=0;i<owners.length;i++){
        if(owners[i]!==owner)continue
        for(let j=3*i;j<3*i+3;j++){
          const a=indices[j]*3
          if(marked.has(a))continue
          marked.add(a)
          const [u,d]=section(p[a],p[a+2])
          if(Math.abs(u)>15.42||d< -1.125)continue
          const [px,pz]=world(u,-1.154+.037*d)
          p[a]=px;p[a+2]=pz
        }
      }
    }
    if(!keep.includes(0))continue
    m.owners=owners.filter((_,i)=>keep[i])
    m.indices=indices.filter((_,i)=>keep[Math.floor(i/3)])
    if(slots)m.slots=slots.filter((_,i)=>keep[i])
    geometry.setIndex(new geometry.index.constructor(m.indices,1))
  }
}

// Přes bariéry counts 10 + 1 at the visitor entrance and 9 at the exit.
// See scripts/europe/prague/westgate/plan.py for the ZPS plan and which
// sections were interpolated. The old south fall is the limit used by
// restoreFoot on eight terrain stations. Keep this datum independent of
// the apron at the new, more distant bottom step.
export const landings=[
 {x:-10.71,w:.95,n:9,lip:0,apron:17.39,slope:.046,limits:[-14.859,-7.79]},
 {x:0,w:1.32,n:9,lip:.09,apron:17.07,slope:.048,limits:[-3.8,5.24]},
 {x:10.71,w:1,n:10,lip:.135,apron:16.606,slope:.052,limits:[8.11,12.9],fall:1.889}
]

// Distribute the crossfall between the flat threshold and the sloping
// paving. End the fall at the level stone under the guard. One short
// lateral course below it runs out into the pavement, off the door axis.
export function level(s,j,u){
  const [left,right]=s.limits
  const foot=s.apron-s.slope*(Math.max(left,Math.min(u,right))-s.x)
  return -s.lip-(y0-foot-s.lip)*j/s.n
}
function depth(points,u){
  let lo=0,hi=points.length-1
  if(u<points[lo][0]||u>points[hi][0])return -Infinity
  while(hi>lo+1){
    const k=(lo+hi)>>1
    if(points[k][0]<=u)lo=k
    else hi=k
  }
  const [x,d]=points[lo],[X,D]=points[hi]
  return d+(D-d)*(u-x)/(X-x)
}
for(let k=0;k<landings.length;k++){
  const s=landings[k]
  s.rows=plan[k].map((path,j)=>{
    const points=path.slice()
    for(const u of s.limits){
      const d=depth(path,u)
      if(Number.isFinite(d)&&!path.some(p=>p[0]===u))points.push([u,d])
    }
    points.sort((a,b)=>a[0]-b[0])
    return {points,d:depth(points,s.x),y:level(s,j,s.x),back:s.x?.58:.147}
  })
}
export const step=(s,j)=>s.rows[j]
export const edge=(s,r,width)=>depth(r.points,s.x+width)
export function doorstep(x,z){
  if(x< -632||x> -624||z< -179.1||z> -147.5)return null
  const [u,d]=section(x,z)
  if(d<0||d>5.91)return null
  for(const s of landings){
    const a=Math.abs(u-s.x)
    if(a>5.8)continue
    if(d<(s.x?1.022:.477)||d<1.1&&a>s.w-.025)continue
    if(d<1.45&&a>s.w+.61||a>2.29&&d<1.76||s.x&&a>3.07&&d<2.23)continue
    if(a<s.w+.03&&d<(s.x?1.102:.651))return y0
    for(let i=0;i<s.rows.length;i++){
      if(d<=depth(s.rows[i].points,u))return y0+level(s,i,u)
    }
  }
  return null
}


// Eight hexagonal stone troughs, digitised from the Prague aerial mosaic.
// The lamp heights and rail profiles follow Láscar and the 2025 photograph.
export const troughs=[[-633.76,-178.55],[-633.781,-175.568],[-633.84,-172.27],[-633.93,-169],[-634.029,-165.56],[-634.001,-162.08],[-634.036,-158.36],[-634.05,-154.85]]
// Two twin burners, not four individual poles. The MHMP pole locations
// match the two narrow shadows in the 5 cm aerial image of the diamond walk.
export const lamps=[section(-632.24,-169.06),section(-632.42,-157.98)]
export function obstacle(x,z){
  if(x< -635.34||x> -617||z< -181.3||z> -146.87)return false
  if(troughs.some(([X,Z])=>(x-X)**2+(z-Z)**2<1.077))return true
  const [u,d]=section(x,z)
  if(lamps.some(([X,Z])=>(u-X)**2+(d-Z)**2<.113))return true
  if(Math.abs(u)>15.58)return false
  // The outer cheek ends in a vertical wall above the south walk.
  if(u>14.956&&u<15.23&&d<5.18)return true
  if(doorstep(x,z)!=null)return false
  const a=Math.abs(u)
  if(d<2.24)return true
  return a>3.59&&a<6.874&&d<2.521
}
