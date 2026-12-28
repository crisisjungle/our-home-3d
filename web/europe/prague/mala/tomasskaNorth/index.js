// Dům U Zlatého jelena · Tomášská 26/4, Malá Strana
// IPR 75336 and ZPS OPL 1000262664925. See the registration and source
// notes under scripts/europe/prague/tomasskaNorth.
import {W,M,local,plane,bays,stone,wall,shale} from './stone.js'
import {rooms} from './windows.js'
import {groundFloor} from './street.js'
import {crown} from './crown.js'
import {hubert} from './hubert.js'
import {pair,maskPair,post} from './pair.js'
import {walk} from './pavement.js'
import details from './details.webp'
export {tomasskaDormer} from './pair.js'
export {tomasskaNorthCrown} from './crown.js'
export const tomasskaNorthMaps={deerDetail:details}
export const tomasskaNorthPigments={deerStone:0xffffff}

export function tomasskaNorthBlocked(x,z){
  if(z< -288&&z> -288.74&&Math.hypot(x-post[0],z-post[2])<.224)return true
  if(x< -473.24||x> -470||z< -268.4||z> -247.53)return false
  const [u,d]=local(x,z)
  return u>=0&&u<=W.w&&d>-.36&&d<(u>4.67&&u<10.29?.301:.226)
}

export function maskTomasskaNorth(meshes,header){
  const owner=header.features.findIndex(x=>x[0]==='75336')
  if(owner<0)throw Error('Missing Tomášská 26/4')
  const counts={}
  for(const key of ['wall5','roofs','surveyRelief','clayRidge']){
    const m=meshes[key]
    if(!m)continue
    let n=0
    for(let i=0;i<m.owners.length;i++){
      if(m.owners[i]!==owner)continue
      const v=[0,1,2].map(j=>{
        const a=3*m.indices[3*i+j],p=m.position
        const [u,d]=local(p[a],p[a+2])
        return [u,d,p[a+1]]
      })
      // Only the street elevation is retired. The loft's old triangle
      // reached through the centre sash. The mansard behind it remains.
      if(key==='wall5'&&!v.every(([,d])=>d>-.36))continue
      if(key==='roofs'&&!(v.every(([u,d,h])=>u>4.93&&u<10.27&&d> -3.59&&h>23.25)&&v.filter(([,d])=>d>0).length===2))continue
      if(key==='surveyRelief'&&!v.every(([u,d])=>u>6&&u<13.64&&d> -3.17))continue
      if(key==='clayRidge'&&!v.every(([u,d])=>u>1.3&&u<13.64&&d> -3.17))continue
      m.superseded??=new Uint8Array(m.owners.length)
      m.superseded[i]=1
      if(key==='surveyRelief'){
        m.retired??=new Uint8Array(m.owners.length)
        m.retired[i]=1
      }
      n++
    }
    counts[key]=n
  }
  if(counts.wall5!==11||counts.roofs!==1)throw Error('Check Tomášská 26/4 street mask '+JSON.stringify(counts))
  counts.pair=maskPair(meshes.wall5,header)
  return counts
}
export function tomasskaNorth(b,terrain){
  groundFloor(b,terrain)
  rooms(b)
  hubert(b)
  crown(b)
  walk(b)
  pair(b,terrain)
  // Follow the measured change in depth of the two inner piers.
  for(let k=1;k<3;k++){
    const u=bays[k],l=plane(k-1),r=plane(k)
    b.face(M,l(u,8.68),r(u,8.68),r(u,20.443),l(u,20.443),wall)
  }
  for(const k of [0,3]){
    const u=k?W.w:0,f=plane(k)
    const end=k?[-472.55,-247.4]:[-471.25,-268.1]
    const back=h=>[end[0],h,end[1]]
    b.face(M,f(u,8.61),back(8.61),back(20.438),f(u,20.438),stone)
  }
}
