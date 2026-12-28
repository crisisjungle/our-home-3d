import * as T from 'three'
import {Carving,assemble,tex,ivory,cream,ash,TAU,PI} from '../domes/stonework.js'
import {neptune,neptuneMaps,neptuneWater} from './neptune.js'
import {movingWater} from '../domes/water.js'
import acqua from '../domes/acqua.webp'
import {moorGroup,portasanta,southRail,sculptureNormals} from './moor.js'
import moorSouth from './moorSouth.webp'
import moro from './moro.webp'
import tritone from './tritone.webp'
import delfini from './delfini.webp'
import maschera from './maschera.webp'
import street from './street-objects.json'

const maps={acqua,moorSouth,moro,tritone,delfini,maschera,...neptuneMaps}
const grigio=0x867877

function shell(b,loop,profile){
  const sample=(i,[y,r])=>[loop[i][0]*r,y,loop[i][1]*r]
  for(let k=1;k<profile.length;k++){
    for(let i=0;i<loop.length;i++){
      const j=(i+1)%loop.length
      b.surface([sample(i,profile[k-1]),sample(i,profile[k]),sample(j,profile[k]),sample(j,profile[k-1])],profile[k][2])
    }
  }
}
function water(b,p,y,scale,map='acqua'){
  const pts=p.map(([x,z])=>new T.Vector2(x*scale,-z*scale))
  const tri=T.ShapeUtils.triangulateShape(pts,[])
  const water=tex(map,map==='netPool'?0xfdfbf7:0xf4d6bf,([x,,z])=>[x*.185,z*.323])
  for(const face of tri)b.surface(face.map(i=>[pts[i].x,y,-pts[i].y]),water)
}
function jet(b,x,y,z,reach,wide,level){
  const height=y-level
  const at=(s,k)=>[x-reach*s,y-height*s*s,z+k*wide*(1.086-.32*s)]
  for(let j=0;j<12;j++){
    const a=j/12,c=(j+1)/12
    b.surface([at(a,-1),at(a,1),at(c,1),at(c,-1)],tex('acqua',0xc8edff),
      [[0,13+2*a],[.131,13+2*a],[.131,13+2*c],[0,13+2*c]],1.43)
  }
  b.close(()=>{
    for(let j=0;j<7;j++){
      const q=TAU*j/7
      b.beam([x-reach,level+.003,z],[x-reach+.12*Math.cos(q),level+.04*Math.sin(q*4),z+.132*Math.sin(q)],.017,cream)
    }
  },2)
}
function railing(b,path){
  const list=path.map(p=>new T.Vector2(...p).multiplyScalar(1.083))
  const outline=new T.CurvePath()
  for(let i=0;i<list.length;i++)outline.add(new T.LineCurve(list[i],list[(i+1)%list.length]))
  southRail(b,outline)
}
export async function fountains(){
  const b=new Carving()
  const bowls=street.agnese.filter(k=>k.kind==='fountain')
  const original=bowls.find(o=>o.id===5150432)
  const inner=original.inner[0].map(([u,v])=>[u+28.79,v-111.13])
  for(const [id,x,z] of [[5150432,-28.79,111.13],[262032514,-28.62,-76.49]]){
    const outside=bowls.find(o=>o.id===id).outer.map(([u,v])=>[u-x,v-z])
    b.frame(x,z,0,()=>{
      if(id===262032514){
        shell(b,outside,[[0,1.069],[.072,1.069,ash],[.103,1.054,cream],[.149,1.048,ivory],
          [.171,1.04,ash],[.175,.99,cream],[.102,.986,grigio]])
        water(b,outside,.156,.993)
        portasanta(b,inner)
        water(b,inner,.813,.971)
        railing(b,outside)
        b.frame(0,0,-PI*.5,()=>moorGroup(b,jet))
        return
      }
      shell(b,outside,[[0,1.069],[.056,1.069,ash],[.086,1.056,cream],
        [.124,1.036,ivory],[.154,1.014,cream],[.154,.99,ivory],[.088,.99,ash]])
      water(b,outside,.137,.997,'netPool')
    })
  }
  const hits=neptune(b,original.inner[0],water)
  const site=await assemble(b,maps,'纳沃纳广场 · 摩尔人与海神喷泉',[-39,-87,-18,122])
  sculptureNormals(site.group)
  return {...neptuneWater(movingWater(site),hits,original.outer),
    id:'agnese',bounds:[-39,-87,-18,122]}
}
