// Týn School. The shadow line, screen and furniture are measured from
// different visits. Each seat and its occupant must use the same origin
// on the sloping ground. The number of patrons is staged.
import furnishing from './cafe.json'
import {pavingY} from './paving.js'
const yaw=Math.atan(.313),s=Math.sin(yaw),c=Math.cos(yaw)
const point=(x,z)=>[777.05+c*x+s*z,-127.30-s*x+c*z]
export const tables=furnishing.tables
export const level=(ground,x,z)=>ground?ground(...point(x,z)):pavingY(x,z)
export function chairs(row,ground){
  const [x,z]=row
  return [-1,1].map((side,i)=>{
    const scan=row[2+i],a=z+side*(furnishing.offsets[scan]||.513)
    // The feet come below the leading edge of the seat.
    const y=level(ground,x,a-side*.366)
    return {x,z:a,side,scan,y}
  })
}
export function patrons(ground){
  const rows=[]
  for(const row of tables){
    for(const chair of chairs(row,ground)){
      const {side,scan,y}=chair
      if(scan==null)continue
      const [x,z]=point(chair.x,chair.z)
      rows.push({x,z,y,yaw:yaw+(side>0?Math.PI:0),kind:1000+scan,id:null,
        square:null,room:null,scale:1,offset:x*3.17+z*.632,stopped:true,seated:true})
    }
  }
  return rows
}
