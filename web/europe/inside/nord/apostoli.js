// V31 faces the west wall. The three calibrated double-height scenes are
// Paolo 2c/3c, Giuda Taddeo 4b/5b and Mattia 4c/5c. The monochrome pair
// stays monochrome. Other scenes remain empty pending documentation.
import records from './apostoli.json' with {type:'json'}
import {tracery} from '../aisles/register.js'
export const step31=1.17,clear31=.81

export function apostles(k,b,p,stone,iron){
  const {width:w,step,bottom,height:h}=b
  const level=i=>bottom+step31*i
  const measure=i=>1-i*step31/h
  const opening={...b,outer:measure(5),inner:measure(6),head:measure(15)}
  // Keep the shared jamb and head. Override the regular saddle-bar
  // interval for the measured panels using the dimensions for n XII.
  tracery(opening,stone,(pts,d,r)=>{
    if(pts.length===2 && pts[0][1]===pts[1][1] && Math.abs(pts[1][0]-pts[0][0])>2.6)return
    iron(pts,d,r)
  })
  for(const j of [-1,0,1]){
    const centre=j*step,q=clear31*.5
    const a=centre-q,e=centre+q
    for(let i=0;i<=14;i++){
      if((i===6&&j)||(i===7))continue
      iron([[a,level(i)],[e,level(i)]],.056,i===0?.027:.017)
    }
    for(const d of [-1,1]){
      const x=centre+d*q
      iron([[x,level(0)],[x,level(5)]],.041,.011)
      iron([[x,level(8)],[x,level(15)]],.041,.011)
    }
  }
  for(const {cell,bars,plate} of records){
    const col=cell[1]==='c'?1:0,row=Number(cell[0])-1
    const x=col*step,a=x-clear31*.5,e=x+clear31*.5
    for(const side of [0,1]){
      const y=level(row+side)
      k.grid('apostoliLights',8,8,(u,v)=>{
        const point=p(a+clear31*u,y+step31*v,.062)
        return [...point,plate[0]+plate[2]*u,plate[1]+plate[3]*(v+side)*.5,.97]
      })
    }
    // Fine leading follows the measured seams, with the central saddle
    // bar left separate to span the divide between the two originals.
    for(const dy of bars){
      const y=level(row)+dy
      iron([[a,y],[e,y]],.051,.0037)
    }
  }
}
