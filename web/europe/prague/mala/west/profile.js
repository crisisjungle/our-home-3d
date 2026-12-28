// The cadastral mesh records the rear face of Bašta and the forward
// face of the neighbouring palace. Keep those two datums independent.
// Inner and outer edges of each pier follow ZPS KR 299 and 310.
// All plan positions are in the original city coordinate system.
import {frame,mix} from '../../vitus/mesh.js'

export const top=frame([-526,-236],[-517.2,-235.5])
export const main=frame([-517.45,-230.85],[-498.15,-229.4])
export const turrets=[[-563.85,-234.4,1.673],[-526.1,-231.4,1.604]]
// X,Z around the perimeter of each support. Retain the narrow lateral
// rebates and both stepped returns at the yellow corner. The intrados, cornice and impost levels come from
// the registered S23, B14, B0 and B16 images.
export const piers=[
  [[-563.374,-234.007],[-562.791,-233.956],[-562.738,-234.377],[-562.246,-234.323],[-562.119,-235.522],[-563.933,-235.797]],
  [[-559.908,-233.616],[-558.459,-233.432],[-558.275,-235.103],[-559.713,-235.278]],
  [[-555.126,-233.053],[-552.704,-232.771],[-552.543,-234.459],[-554.95,-234.713]],
  [[-547.478,-232.208],[-544.548,-232.047],[-544.459,-233.594],[-547.391,-233.775]],
  [[-541.279,-231.912],[-540.111,-231.86],[-540.024,-233.427],[-541.213,-233.485]],
  [[-536.867,-231.691],[-535.682,-231.663],[-535.635,-233.224],[-536.793,-233.276]],
  [[-532.441,-231.514],[-531.275,-231.472],[-531.224,-233.014],[-532.374,-233.078]],
  [[-527.998,-231.358],[-527.896,-231.352],[-527.399,-230.381],[-526.119,-230.174],
    [-525.15,-231.054],[-525.322,-232.303],[-524.813,-232.201],[-524.814,-232.352],
    [-524.559,-232.337],[-524.507,-233.132],[-526.443,-233.259],[-526.468,-233.003],
    [-527.519,-233.08],[-527.533,-232.816],[-527.951,-232.849],[-528.048,-231.644],[-527.997,-231.571]],
  [[-521.493,-231.992],[-520.523,-231.914],[-520.513,-232.056],[-520.299,-232.045],
    [-520.273,-232.806],[-521.66,-232.908],[-521.713,-232.123],[-521.48,-232.115]],
  [[-517.472,-231.819],[-517.247,-231.799],[-517.273,-231.624],[-517.242,-232.941],
    [-517.273,-232.573],[-517.404,-232.575]]
]
const corners=[
  [16.301,17.484],[16.188,17.496],[14.853,16.864],[15.30,16.492],
  [15.251,16.508],[15.159,16.493],[15.17,16.461],[14.256,15.951],[14.274,15.916]
]
export const bays=corners.map(([spring,crown],i)=>{
  const l=piers[i],r=piers[i+1]
  // The two yellow arches bear on broad footings behind their narrow
  // projecting pilasters. Preserve the extra returns on both jambs.
  const [a,c,p,q]=[
    [1,0,4,3],[1,0,2,3],[1,0,2,3],[1,0,2,3],[1,0,2,3],
    [1,0,2,3],[1,0,2,14],[8,6,9,5],[3,0,4,3]
  ][i]
  return {left:l[a],right:r[c],backL:l[p],backR:r[q],spring,crown}
})

export function behind(x){
  if(x< -554.616)return -238.444+.072*(x+554.616)
  if(x< -550.025)return -238.444+.109*(x+554.616)
  if(x< -545.704)return -237.945+.0678*(x+550.025)
  if(x< -532.172)return -237.652+.051*(x+545.704)
  return -236.962+.04925*(x+532.172)
}
export const rear=(x,h,d=0)=>[x,h,behind(x)+d]
export const face=(x,h,d=0)=>{
  const k=x< -555.126?0:x< -547.478?1:2
  const a=k===0?piers[0][1]:piers[k===1?2:3][0]
  const c=piers[k===0?2:k===1?3:7][0]
  return [x,h,mix(a[1],c[1],(x-a[0])/(c[0]-a[0]))+d]
}

const east=(x,z)=>[(x+517.45)*main.dx+(z+230.85)*main.dz,
  (z+230.85)*main.dx-(x+517.45)*main.dz]
const edge=(x,[ax,az],[cx,cz])=>mix(az,cz,(x-ax)/(cx-ax))

// Only the centre zone behind the piers and the nine physical openings
// admit pedestrians. Filter the two bollards flanking the red gateway.
export const bollards=[[-535.514,-231.476],[-532.578,-231.332]]
export function westObstacle(x,z){
  if(x< -565||x> -517.13||z< -236.25||z> -229.69)return false
  for(const [u,v] of bollards)if(Math.hypot(x-u,z-v)<.314)return true
  if(Math.hypot(x+563.96,z+234.52)<.916)return true
  if(Math.hypot(x+526.50,z+231.676)<1.671)return true
  for(const polygon of piers){
    let inside=false
    for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
      const [a,b]=polygon[j],[c,d]=polygon[i]
      if((b>z)!==(d>z)&&x<a+(c-a)*(z-b)/(d-b))inside=!inside
    }
    if(inside)return true
  }
  return false
}
export function westWalk(x,z,terrain){
  if(x< -562.13||x> -516.98||z< -239.14||z> -230.76)return null
  const [u,d]=east(x,z)
  const rearMargin=x> -537.209&&x< -534.97?.692:.473
  if(u>.065||z<behind(x)+rearMargin||westObstacle(x,z))return null
  const seam=x> -518.1
  if(seam&&u>-.296&&(d< -4.18||d> -2.35))return null
  const line=x< -527.961?face(x,0)[2]:x< -524.498?-232.247:-232.223+(x+524.79)*.06
  if(z>line+.345)return null
  const unobstructed=x< -527.95?line-1.809:x< -524.5?-233.57:line-1.381
  if(z>unobstructed&&!bays.some(({left,right,backL,backR})=>
    x>Math.max(left[0],backL[0])+.19&&x<Math.min(right[0],backR[0])-.19&&z<edge(x,left,right)+.433))return null
  return terrain(x,z)+.008
}

export function westCrown(x,z){
  if(x< -566||x> -517.07||z< -238.87||z> -229)return null
  for(const [tx,tz,r] of turrets){
    const d=Math.hypot(x-tx,z-tz)/r
    if(d<.138)return 40.403
    if(d<.502)return 37.812
    if(d<1.082)return 35.862
  }
  // A walkable opening has its own terrain height. The roof query
  // covers the cornice and projecting balustrade for descent from above.
  if(x>=-562.807&&x<=-527.981){
    const d=z-face(x,0)[2]
    if(d<.186&&d>-.801){
      const u=Math.abs((x+562.5)*22.47+59.65-449.5)/181.5
      if(u<.263)return 36.02
      if(u<1)return Math.max(33.381,35.151-2.569*u**1.61)
      return 33.381
    }
  }
  for(const [i,[u,v]] of bollards.entries()){
    if(Math.hypot(x-u,z-v)<.29)return i?13.282:13.514
  }
  if(x> -524.75&&x< -517.243){
    const depth=z+232.201-.05306*(x+524.813)
    if(depth<.244&&depth>-.436)return 17.541
    if(depth<=-.436&&depth>-3.948)return 16.385
  }
  return null
}

// Visibility only. Leave the original triangle and owner arrays intact.
// The adjoining four arches and its side wall are handled by sternberg.js.
export function maskWest(meshes,header){
  const smir=header.features.findIndex(f=>f[0]==='75003')
  const small=header.features.findIndex(f=>f[0]==='75106')
  if(smir<0||small<0)throw Error('Missing north frontage in Prague survey')
  for(const name of ['wall2','wall7','roofs','clayRidge']){
    const m=meshes[name]
    if(!m?.owners)continue
    for(let i=0;i<m.owners.length;i++){
      const owner=m.owners[i]
      if(owner!==smir&&owner!==small)continue
      const pts=[0,1,2].map(j=>3*m.indices[3*i+j])
      const match=fn=>pts.every(k=>fn(m.position[k],m.position[k+1],m.position[k+2]))
      let replace=false
      if(owner===small){
        replace=name==='wall2'&&match((x,y,z)=>x<=-517.18&&x>=-526.01&&z<=-235.47&&z>=-236.01)
      }else{
        const side=name==='wall2'&&match((x,y,z)=>x>=-526.12&&x<=-525.99&&z>=-236.01&&z<=-232.88)
        const frontage=name.startsWith('wall')&&match((x,y,z)=>z>=-233.73&&x>=-563.26&&x<=-527.79)&&
          pts.some(k=>m.position[k]<-561)&&pts.some(k=>m.position[k]>-528)
        const turret=turrets.some(([a,c])=>match((x,y,z)=>
          Math.hypot(x-a,z-c)<1.934&&(name.startsWith('wall')||y>=34.33)))
        // The east turret's horizontal base rises through the actual
        // kerb at (-525.45, -229.90). Hide only the three faces sharing
        // this low corner, retaining the survey indices and picking IDs.
        const footing=name==='roofs'&&match((x,y,z)=>Math.abs(y-11.61)<.001)&&
          pts.some(k=>Math.abs(m.position[k]+525.45)<.001&&Math.abs(m.position[k+2]+229.9)<.001)
        replace=side||frontage||turret||footing
      }
      if(!replace)continue
      m.superseded??=new Uint8Array(m.owners.length)
      m.superseded[i]=1
    }
  }
}
