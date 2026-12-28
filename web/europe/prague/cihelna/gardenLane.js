import corner from './corner.json'
import {frame} from '../vitus/mesh.js'
import {axes,local} from './skin.js'
import {lerp,mix} from '../vitus/mesh.js'

// W7 chainage, street face and crown in metres. The step at the
// restaurant and the corner at the downpipe interrupt the tile courses.
export const front=[
  [10.211,5.919,10.536],
  [12.7,5.913,10.529],
  [17.778,6.076,10.61],
  [20.589,6.113,10.595],
  [22.951,6.225,10.583],
  [24.981,6.512,10.548],
  [28.1,6.506,10.54],
  [31.565,6.532,10.541],
  [31.584,6.519,10.176],
  [33.35,6.464,10.188],
  [35.17,6.292,10.197],
  [38.094,5.876,10.173],
  [39.408,6.286,10.204],
  [41.653,6.754,10.215],
  [42.78,7.422,10.217],
  [43.58,7.461,10.162],
  [44.819,8.392,10.061],
  [45.327,8.792,10.152],
  [45.599,10.243,10.306],
  [46.011,10.957,10.524],
  [46.906,12.578,10.52],
  [47.566,14.014,10.174],
  [48.753,16.952,10.239]
]
export function tracing(x,k=1){
  let j=1
  while(j<front.length-1&&x>front[j][0])j++
  const a=front[j-1],c=front[j]
  return mix(a[k],c[k],Math.min(1,Math.max(0,(x-a[0])/(c[0]-a[0]))))
}
const flight=(a,c)=>{
  const x=c[0]-a[0],y=c[1]-a[1],h=Math.hypot(x,y)
  return [-y/h,x/h]
}
// The raised pavement follows the turn. Store the local coordinates
// of each kerbstone in UV instead of quantising the curved edge in GLSL.
const strip=front.filter((p,i)=>i!==7)
let length=0
const curb=strip.map((p,i)=>{
  const left=flight(strip[Math.max(0,i-1)],strip[Math.max(1,i)])
  const right=flight(strip[Math.min(strip.length-2,i)],strip[Math.min(strip.length-1,i+1)])
  const gain=(i>=14?.785:i>=9?.744:.713)/(1+left[0]*right[0]+left[1]*right[1])
  const x=p[0]-(left[0]+right[0])*gain,z=p[1]-(left[1]+right[1])*gain
  return [x,z,0]
})
const outer=frame(...corner.eave.slice(1).map(i=>[corner.point[i][0],corner.point[i][2]]))
const bend=[[50.628,.13846],[47.43,.637],[39.636,.741],[35.488,.977],[30.892,1.202],[29.309,1.314],[26.2,1.341],[20.63,1.372],[9.19,1.352],[5.38,1.299],
  [1.274,1.325],[.07,1.317],[-.36,1.241],[-.725,.962],[-.918,.349]]
curb.splice(0,1,...bend.map(([u,v])=>local(axes.W7,outer(u,0,v))))
for(let i=0;i<curb.length;i++){
  if(i)length+=Math.hypot(curb[i][0]-curb[i-1][0],curb[i][1]-curb[i-1][1])
  curb[i][2]=length
}
const ray=([x,z])=>x+.493*z
function where(p){
  const [x,z]=local(axes.W7,p),s=x+.493*z
  if(s< -18.1){
    const [u,v]=local(outer,p)
    if(u>48.93)return [Math.max(.001,50.628-u),.13846-v+.15605*(50.628-u)]
  }
  let j=1
  while(j<curb.length-1&&s>ray(curb[j]))j++
  const a=curb[j-1],c=curb[j]
  const u=(s-ray(a))/(ray(c)-ray(a))
  const n=flight(a,c)
  return [mix(a[2],c[2],u),n[0]*(x-a[0])+n[1]*(z-a[1])]
}
export const gardenUV=p=>{
  const [a,d]=where(p)
  return [a-128,d]
}
const ramp=a=>Math.max(0,Math.min(1,a*.81,(length-a)*.83))
export function gardenPave(tri,slab,skins){
  const uv=tri.map(where)
  if(uv.every(([,v])=>v<0)||uv.every(([u])=>u<0)||uv.every(([u])=>u>length))return false
  const upper=[],ground=[],steps=[]
  const add=(p,u,v,cut=false)=>{
    const [x,y,z]=p
    const contact=u>4?0:Math.max(0.,Math.min(1.,(local(outer,p)[0]-47.712)/2.915))
    const rise=.103*ramp(u)*Math.max(0.,Math.min(1.,(2.6-v)*.78))
    const q=[x,y+mix(rise,.0446,contact),z]
    upper.push(q)
    if(cut)steps.push([p,q])
  }
  for(let i=0;i<3;i++){
    const j=(i+1)%3
    const [u,v]=uv[i],[s,t]=uv[j]
    if(v>=0)add(tri[i],u,v)
    else ground.push(tri[i])
    if((v<0)!==(t<0)){
      const r=v/(v-t),p=lerp(tri[i],tri[j],r)
      ground.push(p)
      add(p,mix(u,s,r),0,true)
    }
  }
  if(upper.length>2){
    const isPath=uv.some(([,v])=>v<1.56)&&uv.some(([u])=>u>.02&&u<length-.02)
    slab(upper,isPath?'pavement':'sett')
  }
  if(ground.length>2)slab(ground)
  if(steps.length===2)skins.push([steps[0][0],steps[1][0],steps[1][1],steps[0][1]])
  return true
}
