// Basilica of St George. Use only the survey display index for the
// replacement, so the terrain query retains 70151 and its measured roof.
import {Group,MirroredRepeatWrapping} from 'three'
import {frame,masonry} from './mesh.js'
import {chapelReturn} from './basilica_court.js'
import {eastApse,apseHeight,apseFace} from './basilica_apse.js'
import {belfries,spireHeight} from './castle_towers.js'
import {churchWest,chapelWest} from './basilica_front.js'
const id='70151'
export const basilicaOwner=header=>header.features.findIndex(f=>f[0]===id)

function vertices(record,i) {
  const {indices,position}=record
  return [0,1,2].map(j=>{
    const k=indices[3*i+j]*3
    return [position[k],position[k+1],position[k+2]]
  })
}
const drum=t=>t.some(([x,y,z])=>y>81.86&&y<86.42&&x>=-653.83&&x<=-651.32&&z>=-509.68&&z<=-507.15)
function slope(t){
  return t.every(p=>p[1]>79.19)
}
export function maskBasilica(meshes,header) {
  const owner=basilicaOwner(header)
  if(owner<0)return
  for(const [key,mesh]of Object.entries(meshes)){
    if(!(key==='roofs'||/^wall\d+$/.test(key))||!mesh.owners?.includes(owner))continue
    const mask=mesh.superseded??=new Uint8Array(mesh.owners.length)
    for(let i=0;i<mesh.owners.length;i++){
      if(mesh.owners[i]!==owner)continue
      const t=vertices(mesh,i)
      if(key==='roofs'){
        if(slope(t))mask[i]=1
        continue
      }
      if(t.some(p=>p[1]>97)||drum(t)||apseFace(key,t))mask[i]=1
    }
  }
}

const roofUv=([x,y,z])=>[(x+668)/59,(z+545)/45]
const ridge=frame([-660.25,-516.85],[-619.8,-532.7])
function slopes(b,record,owner) {
  // All triangles below are exact IPR stations. The two stone pyramids
  // above the belfries have separate meshes and are excluded here.
  for(let i=0;i<record.owners.length;i++){
    if(record.owners[i]!==owner)continue
    const t=vertices(record,i)
    if(!slope(t)||drum(t)||t.some(p=>p[1]>97))continue
    // The convent's west pitch extends across the first two small
    // triangular faces on the church parcel (see convent.js).
    if(t.every(([x,y,z])=>x< -659&&z< -521&&y>84.24&&y<84.3))continue
    b.face('basilicaRoof',...t,null,1,t.map(roofUv))
  }
  b.line('brick',ridge(0,89.532),ridge(ridge.w,89.532),.088,9)
  // Roof windows, measured at the centre of each IPR plan opening. All
  // seven are on the north slope and two sit at the higher station.
  const lights=[
    [237,509,88.547],[259,460,86.793],[367,418,86.803],[510,363,86.837],
    [658,310,87.034],[758,306,88.572],[793,252,86.786],
  ]
  for(const [u,v,y]of lights){
    const z=-545+.05*v,x=-668+.05*u
    const f=frame([x,z],[x+ridge.dx,z+ridge.dz])
    const corner=(i,d=0)=>{
      const q=i===0||i===3?-.35:.35,k=i<2?-.363:.363
      return f(q,y+.938*k+d,k)
    }
    for(let k=0;k<4;k++){
      const i=(k+1)%4
      b.face('lead',corner(k,-.012),corner(i,-.012),corner(i,.106),corner(k,.106),.87)
    }
    const panel=[0,1,2,3].map(j=>corner(j,.106))
    b.face('basilicaRoof',...panel,1.04,panel.map(roofUv))
  }
}

export function basilicaClearance(x,z) {
  if(x< -660||x> -615.9||z< -543||z> -506.8)return null
  if(x< -650.50){
    if(Math.hypot(x+658.211,z+517.652)<1.02)return 95.82
    if(Math.hypot(x+652.758,z+508.654)<1.49)return 86.86
    return null
  }
  return spireHeight(x,z)??apseHeight(x,z)
}

export function basilica(parent,maps,make,meshes,owner) {
  const group=new Group()
  group.name='Praha · bazilika sv. Jiří · 70151'
  const materials={}
  for(const name of ['rubble','ashlar','spireBlocks','basilicaRoof','gables','westDoors','westFoot','apseBlocks','apsePaving','apseCourt']){
    const map=maps[name]
    if(['ashlar','rubble','spireBlocks'].includes(name))map.wrapS=map.wrapT=MirroredRepeatWrapping
    materials[name]=make(name,map,0xffffff,true)
  }
  const colours={
    joints:0xd4c6a6,lead:0x677275,shade:0x18161c,louvre:0x343139,
    redReturn:0x964949,green:0x609287,brass:0xb39a5d,statue:0x4c4a48,
    patina:0x403a35,brick:0x9e5846,
  }
  for(const [key,colour]of Object.entries(colours))materials[key]=make(key,null,colour,true)
  const b=masonry(group,materials)
  slopes(b,meshes.roofs,owner)
  belfries(b)
  eastApse(b)
  chapelReturn(b)
  churchWest(b)
  chapelWest(b)
  b.finish()
  for(const mesh of group.children){
    mesh.castShadow=mesh.receiveShadow=true
    mesh.userData.municipalId=id
  }
  parent.add(group)
  return group
}
