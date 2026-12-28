import {id,local} from './frame.js'

// The city builds its picking grid from indices. Keep those indices,
// their owner IDs and the terrain intact. Drop display triangles only
// where the closed IPR gallery, bay extrusion or gable are replaced.
function replace(key,points){
  const u=(points[0]+points[3]+points[6])/3
  const y=(points[1]+points[4]+points[7])/3
  const d=(points[2]+points[5]+points[8])/3
  if(key.startsWith('survey')){
    const high=Math.max(points[1],points[4],points[7])
    if(y>47.33&&high>47.911&&Math.abs(u)<7.1&&Math.abs(d)<6.9)return true
    if(y>47.829&&Math.abs(u)<7.1&&Math.abs(d)<6.9)return true
    if(d>8.94&&u>4.57&&u<12.876&&y<29.47)return true
    if(u>11.82&&u<13.02&&d>-.112&&d<10.091&&y<27.929)return true
    if(u>11.978&&u<12.795&&d>8.202&&d<10.09&&y<29.47)return true
    if(d>8.85&&u> -4.994&&u<4.578&&y<30.95)return true
    if(d>4.986&&u> -4.936&&u<4.314&&y>24.713&&y<30.721)return true
    if(d>8.74&&d<10.86&&u> -2.14&&u<3.38&&y>=30.95&&y<36.)return true
    return false
  }
  if(key==='wall2')return d>=9.15&&u> -5&&u<4.4
  if(key==='wall1')return (d>=9.2&&d<9.45&&u>4.28&&u<12.19)||
    (u>12.07&&u<12.458&&d>-.12&&d<9.41)
  return false
}

export function maskOldHall(meshes,header){
  const owner=header.features.findIndex(f=>f[0]===id)
  if(owner<0)throw Error('Missing Old Town Hall '+id)
  let n=0
  for(const key of ['wall1','wall2','survey1','survey2','survey3']){
    const item=meshes[key]
    if(!item?.owners?.includes(owner))continue
    const {owners,position,indices}=item
    for(let i=0;i<owners.length;i++){
      if(owners[i]!==owner)continue
      const points=[]
      for(let j=i*3;j<i*3+3;j++){
        const k=indices[j]*3
        points.push(...local(position[k],position[k+1],position[k+2]))
      }
      if(!replace(key,points))continue
      item.superseded??=new Uint8Array(owners.length)
      item.superseded[i]=1
      n++
    }
  }
  return n
}
