// The centre of the four lower columns is the altar axis. Local x goes
// right in the photographed view, d points into the transept.
import {Color} from 'three'
import detail from './zairon.json' with {type:'json'}
import {line,tau} from '../stone.js'
import plates from './marble.json' with {type:'json'}
import sizes from './sizes.json' with {type:'json'}
export const {p}=sizes
export const P=(x,y,d)=>[83.2-x,y,38.4-d]
export const mix=(a,b,t)=>a+(b-a)*t
export const ivory=0xe2d3be,warm=0xccab8a,pink=0xb8937c,siena=0x774539
export const dark=0x382d29,slate=0x686659,brass=0xbd8648,maroon=0x925043
export const M='mediciMarble'
export const both=[-1,1]

// Local warm light on the stonework as photographed from the nave.
// Preserve the existing room shader and its day / night variation.
const colours=new Map()
const colour=(t,m)=>{
  const id=m+':'+t
  if(!colours.has(id)){
    const a=m==='gold'?1.844:m==='iron'?1.295:m==='baseCourse'?2.063:3.05
    colours.set(id,new Color(t).multiplyScalar(a))
  }
  return colours.get(id)
}
export function workshop(k){
  function at(tag,point,u,v,g=1){
    const [a,b,w,h]=detail[tag]||plates[tag]
    return [...P(...point),a+u*w,b+v*h,g*2.537]
  }
  const grid=(tag,n,m,fn)=>k.grid(detail[tag]?'zaironStone':M,n,m,(u,v)=>{
    const [x,y,d,S=u,T=v,g=1]=fn(u,v)
    return at(tag,[x,y,d],S,T,g)
  })
  const face=(tag,x,X,y,Y,d,g=1)=>grid(tag,1,1,(u,v)=>[mix(x,X,u),mix(y,Y,v),d,u,v,g])
  function slab(x,X,y,Y,d,D,t=warm,m='stone'){
    k.box(m,83.2-(x+X)/2,y,38.4-(d+D)/2,X-x,Y-y,D-d,colour(t,m))
  }
  const block=(w,y,Y,d,D,c,m)=>slab(-w,w,y,Y,d,D,c,m)
  const tablet=(tag,x,X,y,Y,d,D,col=warm,g=1)=>{
    slab(x,X,y,Y,d,D-.004,col)
    face(tag,x,X,y,Y,D,g)
  }
  const rod=(pts,w,c=warm,m='baseCourse',n=6)=>k.rib(m,pts.map(v=>P(...v)),w,colour(c,m),n)
  const turn=(x,d,rows,t=warm,m='baseCourse',n=14)=>k.lathe(m,83.2-x,38.4-d,rows,n,colour(t,m))
  const course=(w,y,h,D,col=ivory,tag,back=.01)=>{
    block(w,y,y+h,back,D,col)
    if(tag)face(tag,-w,w,y,y+h,D+.002)
  }
  function shaft(tag,x,d,y,Y,r,high=false){
    // The highlight and veining on the front of each shaft come from
    // its own plate. Side returns stay plain where the shot runs out.
    const R=v=>r*(1-.147*v+.03*Math.sin(v*Math.PI))
    grid(tag,17,5,(u,v)=>{
      const a=(u-.5)*Math.PI
      return [x+R(v)*Math.sin(a),mix(y,Y,v),d+R(v)*Math.cos(a),.5+.5*Math.sin(a),v,.76+.289*Math.cos(a)]
    })
    k.grid('baseCourse',9,2,(u,v)=>{
      const a=(u+.5)*Math.PI
      return [...P(x+R(v)*Math.sin(a),mix(y,Y,v),d+R(v)*Math.cos(a)),u,v]
    },high?slate:warm)
    const ring=high?maroon:dark
    turn(x,d,[[y-.042,r*1.37],[y-.032,1.395*r],[y-.023,1.244*r],[y-.015,1.166*r],
      [y-.007,1.187*r],[y+.003,r]],ring)
    turn(x,d,[[Y-.009,.87*r],[Y,.997*r],[Y+.009,1.018*r],[Y+.011,.921*r],
      [Y+.06,1.173*r],[Y+.091,r*1.427],[Y+.103,r*1.333]],ring,high?'stone':'iron')
    for(let j=0;j<9;j++){
      const t=tau*j/9
      const pos=(y,a)=>[x+r*a*Math.sin(t),Y+y,d+r*a*Math.cos(t)]
      rod([pos(.013,.895),pos(.047,1.31),pos(.083,1.59),pos(.068,1.703)],
        [.006,.019,.013,.004],ring,high?'stone':'iron',5)
    }
    for(const sign of both)rod(line(10,u=>{
      const a=u*tau*1.28,b=.031*(1-.88*u)
      return [x+sign*(r*1.182+b*Math.sin(a)),Y+.103-b*Math.cos(a),d+r*1.279]
    }),.008,ring,'baseCourse',5)
  }
  return {k,at,grid,face,slab,block,tablet,turn,rod,shaft,course}
}
