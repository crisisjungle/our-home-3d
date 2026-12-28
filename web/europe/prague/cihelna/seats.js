import {axes} from './skin.js'
import {bottom} from './quay.js'
import seating from '../../tyn/cafe.json'

// 7/8 April 2026. Paired white squares (x,y,aligned working
// strip + 2 m x 4 m border) set the first two runs. Seats under tents
// use the terrace views. Occupation is staged with the existing scans.
const april=[[100,181],[100,204],[162,181],[162,204],[95,271],[95,293],[169,276],[169,296]]
const tables=april.map(([x,y])=>['R1',(x+.5)*.035-2,(y+.5)*.035-4])
const pavers=[
  ...tables,
  ['R1',5.865,5.856],['R1',8.12,2.184],['R1',8.021,5.708],
  ['R1',10.613,2.283],['R1',10.951,5.636],['R1',14.082,2.183],['R1',14.091,5.413],
  ['R1',16.414,2.121],['R1',16.209,5.261],['R1',18.461,5.156],
  ['R2',1.755,5.051],['R2',3.967,1.663],['R2',4.096,5.076],
  ['R2',6.651,4.959],['R2',7.193,1.662],['R2',9.775,5.146],
  ['R2',10.962,2.116],['R2',12.17,5.044],['R2',14.453,1.477],['R2',14.551,5.562]
]
const scanPairs={0:[41,11],10:[75,0],13:[51,61],21:[31,15],24:[85,21]}
// Reprojected table corners for the public terrace tour. Some pairs
// touch along the long side. The furthest row under the cloth is hidden.
const tourTables=[
  ...pavers.slice(0,13),
  ['R1',13.213,4.823],['R1',13.213,5.577],['R1',15.992,4.88],['R1',15.992,5.641],
  ['R1',18.15,1.317],['R1',18.58,4.302],['R1',18.58,5.083],
  ['R2',1.966,4.835],['R2',1.966,5.59],['R2',1.65,2.375],
  ['R2',4.679,2.556],['R2',4.908,4.915],
  ['R2',7.039,2.58],['R2',6.869,4.869],
  ['R2',9.741,1.907],['R2',9.741,2.668],['R2',10.057,5.271],
  ['R2',12.627,2.401],['R2',12.675,5.047],
  ['R2',15.686,2.352],['R2',15.686,3.107],['R2',15.217,5.045]
]
const layout=rows=>rows.map(([key,u,v],i)=>{
  const f=axes[key]
  const [x,z]=f.plan(u,v)
  const chairs=[-1,1].map((side,j)=>{
    const id=rows===pavers?scanPairs[i]?.[j]:undefined
    const d=seating.offsets[id]??.583
    const l=u+side*d
    const [x,z]=f.plan(l,v)
    const y=bottom(...f.plan(l-side*.366,v))
    return {id,x,z,y,u:l,side}
  })
  return {i,f,u,v,x,z,y:bottom(x,z),chairs}
})

export const service=layout(pavers),tour=layout(tourTables)
export function guests(){
  return service.flatMap(({f,i,chairs})=>chairs.flatMap(({x,z,y,id,side})=>{
    if(id===undefined)return []
    const yaw=Math.atan2(-f.dx*side,-f.dz*side)
    return [{x,y,z,yaw,kind:1000+id,room:null,square:null,scale:1,offset:i*3.177+side,
      stopped:true,seated:true,brickSeat:i,ink:.879}]
  }))
}

export function behindTable(x,z,extra=.17,list=service){
  if(x< -96||x> -55||z< -168||z> -135)return false
  return list.some(t=>{
    const dx=x-t.x,dz=z-t.z,f=t.f
    const a=Math.abs(dx*f.dx+dz*f.dz),c=Math.abs(dz*f.dx-dx*f.dz)
    return a<.37+extra&&c<.356+extra||a<.892+extra&&c<.271+extra
  })
}
