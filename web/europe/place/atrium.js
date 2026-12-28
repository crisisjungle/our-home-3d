// Pařížská pool hall. The 2009 IPR shell is still present in the Prague
// model. Its underside floats above a more recent construction pit and
// the aerial texture depicts a building site. Use the survey facets and
// their own masonry atlas. Do not modify the source Prague mesh.
import * as T from 'three'
import {workshop} from '../inside/stone.js'
import {plantedBed,shadeTree} from './bed.js'
import shape from './atrium.json'

const {base,walls,facets,vertices}=shape
const local=([x,,z])=>[(x-482.05)*.92084301-(z+594.65)*.38993352,
  -(x-482.05)*.38993352-(z+594.65)*.92084301]
const uv=vertices.map(local)
const add=(a,b,u)=>a.map((v,i)=>v+(b[i]-v)*u)
const overlay=([x,y,z])=>[x,y+.032,z]

// Clip each mullion to the original facet in plan. The two short
// arcs at the crest are not a flat image across the sloped glazing.
function grille(carving,face){
  for(const [axis,pitch,origin]of [[0,1.3365,.61],[1,1.2097,.237]]){
    for(let i=0;i<16;i++){
      const line=origin+pitch*i
      const ends=[]
      for(let k=0;k<3;k++){
        const a=face[k],b=face[(k+1)%3],u=uv[a][axis],v=uv[b][axis]
        if((u<=line)===(v<=line))continue
        ends.push(overlay(add(vertices[a],vertices[b],(line-u)/(v-u))))
      }
      if(ends.length!==2||Math.hypot(...ends[1].map((a,j)=>a-ends[0][j]))<.006)continue
      carving.rib('bars',ends,axis?.039:.052,axis?0xaeb9b6:0xd1d6d4,5)
    }
  }
}

export function poolHall(group,prague){
  const localStone=prague?.replacementStone
  if(!localStone?.hasPool||!localStone.gable)return
  localStone.paving.restoreRelief(shape.relief)
  const support=new T.MeshLambertMaterial({map:localStone.gable,vertexColors:true,side:T.DoubleSide})
  const bars=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const b=workshop({support,bars},'Pařížská · 71428')
  for(const [x,z,X,Z,u0,u1,v0,v1]of walls){
    const w=Math.hypot(X-x,Z-z),n=Math.ceil(w/.551)
    b.grid('support',n,1,(u,v)=>{
      const a=x+(X-x)*u,c=z+(Z-z)*u
      const bottom=Math.min(base-.01,localStone.paving.terrain(a,c)-.172)
      return [a,v?base+.006:bottom,c,u0+(u1-u0)*u,v?v0:v1,v?1.039:.707]
    })
  }
  const positions=[]
  const outer=new Map()
  for(const f of facets){
    for(const id of f)positions.push(...overlay(vertices[id]))
    for(let k=0;k<3;k++){
      const pair=[f[k],f[(k+1)%3]].sort((a,b)=>a-b),hash=pair.join('-')
      if(outer.has(hash))outer.delete(hash)
      else outer.set(hash,pair)
    }
    grille(b,f)
  }
  for(const [a,c]of outer.values())b.rib('bars',[overlay(vertices[a]),overlay(vertices[c])],.081,0xc5cdca,6)
  b.finish(group)
  const glass=new T.BufferGeometry()
  glass.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  glass.computeVertexNormals()
  // The centre of the 2009 photograph measures RGB 78,110,110. The
  // 2018 leaf-off flight has a cooler cast. Neither image is distributed.
  const skin=new T.MeshStandardMaterial({color:0x4d6e72,roughness:.357,metalness:.076,side:T.DoubleSide})
  const panes=new T.Mesh(glass,skin)
  panes.name='Pařížská · Fitness Club · 2009'
  group.add(panes)
}

// The old piazza was planted on both sides of the path to the pool.
// Plan coordinates come from the 2009 summer and 2018 leaf-off
// orthophotos. Crown diameters are visual, stem heights approximate.
const court=[[468.18,-621.61],[481.32,-627.35],[483.33,-622.47],
  [477.91,-615.27],[474.2,-612.95],[471.32,-613.7],[469.82,-616.3]]
const hedge=[[478.68,-605.61],[480.16,-609.29],[488.03,-619.16],[489.72,-616.72],
  [479.09,-602.13]]
const trees=[
  [470.6,-621.5,4.53,2.15],[472.68,-616.62,5.6,2.49],
  [476.66,-615.92,4.12,1.97],[480.4,-622.21,5.35,2.25],
  [479.8,-605.52,2.78,1.61],[482.46,-609.26,2.52,1.4],
  [485.13,-612.91,3.02,1.49],[487.27,-616.29,2.69,1.26],
  [489.85,-623.73,7.29,3.59],[494.31,-623.4,8.15,3.43],
  [494.62,-630.16,7.88,3.67],[509.79,-635.16,4.67,2.41],
  [515.72,-632.07,6.08,2.99],[520.52,-638.12,6.02,2.86],
]
export function poolGarden(group,prague,mats){
  const parcel=prague?.replacementStone
  if(!parcel?.hasPool)return
  const paving=parcel.paving,origin={x:0,y:0,z:0}
  const b=workshop(mats,'Pařížská · předprostor')
  const planting={h:.096,curb:.14,soil:'stone',width:.167,tint:0x435235,colour:0xb7ac9e}
  for(const ring of [court,hedge])plantedBed(b,paving,origin,ring,planting)
  const trunks=[]
  for(const [i,[x,z,h,r]]of trees.entries()){
    const y=prague.ground(x,z)
    shadeTree(b,x,y,z,h,r,[0x4c6839,0x4b632e,0x607853,0x4b7036][i%4])
    trunks.push([x,z,y+h,r*.118+.126])
  }
  b.finish(group)
  return function trunk(x,z){
    if(x<467||x>522||z< -640||z> -601)return -Infinity
    for(const [a,c,h,r]of trunks)if((a-x)**2+(c-z)**2<r*r)return h
    return -Infinity
  }
}
