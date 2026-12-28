// Mostecká, observed from the bridge tower in August 2019. Coordinates
// are from the measured shoe contacts, not the visitor scan photography.
// The two approaches to that instant are simulated. See walk19.py.
import cast from './cast19.json'
import roster from './walk19.json'
const {slope,centre,west,east,step,range,bend,time,speed}=roster
const length=east-west,half=length+Math.PI*bend,total=2*half
const norm=Math.hypot(1,slope)
const shift=(s,r)=>s*(Math.max(0,1-s/1.67)**2)*(r/bend-1)
function offset(points,axis,t){
  if(t<=1)return points[axis]*.001
  if(t>=2*range-1)return points[points.length-3+axis]*.001
  const k=Math.floor(t),u=t-k,v=1-u,i=k*3+axis
  return .001*(points[i-3]*(-.5*u*v*v)+points[i]*(1+u*u*(1.5*u-2.5))+
    points[i+3]*(.5*u*(1+u*(4-3*u)))-points[i+6]*(.5*v*u*u))
}
function path(start,r,points){
  function location(d){
    const laps=Math.floor((d+half)/total),t=(d-laps*total)/step+range
    const arc=Math.floor((d+start)/half),dir=arc%2===0?1:-1
    const p=d+start-arc*half,a=Math.min(length,p)
    const angle=(p-a)/bend
    // Both lanes turn on the same angular clock. Ease each walker to the
    // right tangential speed while still on the straight approach.
    const u=a+shift(a,r)-shift(length-a,r)
    const s=(dir>0?west:east)+dir*(u+r*Math.sin(angle))+offset(points,0,t)
    const l=centre+dir*r*Math.cos(angle)+offset(points,1,t)
    // The third component measures extra travel during side steps. Its
    // increment across the splice contributes once per completed circuit.
    const metres=arc*(length+Math.PI*r)+u+r*angle+
      offset(points,2,t)+laps*.001*points.at(-1)
    return {x:(s-slope*l)/norm,z:(s*slope+l)/norm,metres}
  }
  function sample(d){
    const q=location(d),a=location(d-.009),b=location(d+.009)
    const dx=b.x-a.x,dz=b.z-a.z,n=Math.hypot(dx,dz)
    return {...q,dx:dx/n,dz:dz/n}
  }
  return {sample,total}
}
// Group scans by their actual photographic poses, including the summer
// atlas. cast19.cjs spaces identical poses in the exposure. The generated
// order remains fixed throughout the loop, even when people pass.
const inkLevels={112:1.16,115:1.16,118:1.67,136:1.38,137:1.38,148:3.53,167:1.08,168:1.08,174:2.02,175:2.07,188:1.09,199:1.32}
export function mosteckaVisitors(){
  // Preserve the random seed shared by the other neighbourhoods.
  function dress([u,v,coat],i,index){
    const kind=cast[index]
    const scale=.944+.108*((i*37+u+v)%79)/78
    const offset=(i*.618034+.4271)%1
    return {read:[u,v],room:null,square:null,coat,kind,scale,offset,
      ink:inkLevels[kind]??1.61,dye:.878,sceneDate:'roof19'}
  }
  const walks=roster.walking.map((row,i)=>{
    const [,,,start,r,points]=row
    return {...dress(row,i,i),line:path(start,r,points),
      base:-time*speed,rate:speed,amplitude:0,side:0}
  })
  const stops=roster.standing.map((row,i)=>{
    const [,,,x,z,angle]=row
    return {...dress(row,i,i+walks.length),stopped:true,x,z,yaw:angle*Math.PI/180}
  })
  return walks.concat(stops)
}
