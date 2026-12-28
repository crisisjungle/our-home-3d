// Staroměstské náměstí 605/13. Mask only the measured north-west tower
// of house 79642. Retain the palace, courtyard, gallery and spiral stair.
import * as T from 'three'
import {assemble} from '../../domes/stonework.js'
import {Workshop} from '../../tyn/masonry.js'
import {groundFloor,returns} from './ground.js'
import {tiers} from './tracery.js'
import {roof} from './roof.js'
import bellFront from './facade.webp'
import bellSlates from './slates.webp'
import bellDetail from './details.webp'
import bellReturn from './returns.webp'
const angle=Math.atan2(5.1,10.85),s=Math.sin(angle),c=Math.cos(angle)
const east=(x,z)=>(x-737.35)*c-(z+145.6)*s
const south=(x,z)=>(x-737.35)*s+(z+145.6)*c
export function maskStoneBell(meshes,header){
  const owner=header.features.findIndex(f=>f[0]==='79642')
  if(owner<0)return 0
  let n=0
  for(const [key,m]of Object.entries(meshes)){
    if(!m.owners||!key.startsWith('wall')||!m.owners.includes(owner))continue
    const {owners,position:p,indices}=m
    for(let i=0;i<owners.length;i++){
      if(owners[i]!==owner)continue
      const pts=Array.from(indices.slice(i*3,i*3+3),j=>[
        east(p[j*3],p[j*3+2]),p[j*3+1],south(p[j*3],p[j*3+2])
      ])
      if(!pts.some(q=>q[1]>37.5)&&!pts.every(q=>Math.abs(q[0])<.08)&&
         !pts.every(q=>Math.abs(q[2]-11.989-.04086*q[0])<.079&&q[0]<13.44))continue
      if(!m.superseded)m.superseded=new Uint8Array(owners.length)
      m.superseded[i]=1;n++
    }
  }
  return n
}
export async function stoneBell(group){
  const B=new Workshop()
  B.flood=`
    vec3 facadeWash(vec3 p,vec3 n){
      float stone=.81-.57*smoothstep(26.3,28.87,p.y);
      float top=.10+.36*abs(sin((p.z+.24)*.96));
      float window=1.-.47*max(smoothstep(0.,.26,p.x)*(1.-smoothstep(.28,.48,p.x)),n.y);
      float ground=1.-smoothstep(7.2,16.5,p.y);
      return vec3(1.,.783,.538)*max(.032,(stone*.72+top*.36+.12*ground)*window)*
        (1.-.77*smoothstep(28.,29.2,p.y));
    }
  `
  roof(B);groundFloor(B);tiers(B);returns(B)
  const model=await assemble(B,{bellFront,bellSlates,bellDetail,bellReturn},'Dům U Kamenného zvonu · 79642',[-2,-2,16,15])
  model.group.position.set(737.35,0,-145.6)
  model.group.rotation.y=angle
  model.group.updateMatrixWorld()
  group.add(model.group)
  for(const mesh of model.group.children){
    mesh.userData.municipalId='79642'
    const m=mesh.material
    if(m.name.endsWith('bellSlates')){
      m.map.anisotropy=12
      m.map.wrapS=T.RepeatWrapping
      m.bumpMap=m.map;m.bumpScale=.012
    }
    if(m.name.endsWith('bellFront')||m.name.endsWith('bellReturn')){m.bumpMap=m.map;m.bumpScale=.009}
  }
  return {
    update:model.update,
    height(x,z){
      if(x<735||x>757||z< -153||z> -133)return -Infinity
      return model.height(east(x,z),south(x,z))
    },
    dispose(){group.remove(model.group);model.dispose()}
  }
}
