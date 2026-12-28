// The height datum belongs to the ambulatory. Units along the elevation
// are arc length at the unprojected face, before adding the mouldings.
import {Color} from 'three'
import {tau} from '../stone.js'
export const crown=0xe6d6c5,ivory=0xd4c3ae,cream=0xb7a697,
  shade=0x927864,ebony=0x302923,black=0x111017,bar=0x433431
const paint=new Map()
function color(hex,g){
  const id=hex+'_'+g
  if(!paint.has(id))paint.set(id,new Color(hex).multiplyScalar(g))
  return paint.get(id)
}
export function cutter(k,place,light){
  const mat=(c,m='stone')=>color(c,m==='iron'?1.52:m==='retroStone'?light:light*2.167)
  const steps=w=>Math.max(1,Math.ceil(Math.abs(w)*3.21))
  function surface(m,n,h,point,c){
    k.grid(m,n,h,(u,v)=>{
      const [x,y,d,f=1]=point(u,v)
      const p=place(x,y,d)
      // Follow the bend continuously through the mitres.
      // The supports are made of dressed blocks. Restrict their texture
      // to one continuous band of Candoglia stone without brick joints.
      return [...p,.481+(x+d*.21)*.087,.576+.0278*Math.sin(y*3.2+d*1.73),f]
    },mat(c,m))
  }
  function run(x,w,profile,c=ivory,m='stone',caps=true){
    surface(m,steps(w),profile.length-1,(u,v)=>{
      const [y,d,g]=profile[Math.round(v*(profile.length-1))]
      return [x+(u-.5)*w,y,d,g]
    },c)
    if(!caps)return
    const back=profile[0][1]
    for(const s of [-1,1]){
      surface(m,1,profile.length-1,(u,v)=>{
        const [y,d]=profile[Math.round(v*(profile.length-1))]
        const r=s>0?1-u:u
        return [x+s*w*.5,y,back+(d-back)*r,.61+r*.29]
      },c)
    }
  }
  function slab(x,b,w,t,d,bk,c=ivory,m='stone',caps=true){
    run(x,w,[[b,bk,.4],[b,d,.69],[t,d,1],[t,bk,.57]],c,m,caps)
  }
  function trim(x,y,w,h,profile,c){
    for(let side=0;side<4;side++){
      surface('stone',steps(side%2?h:w),profile.length-1,(u,v)=>{
        const [s,d,f]=profile[Math.round(v*(profile.length-1))]
        return [x+(w*.5-s)*[2*u-1,1,1-2*u,-1][side],
          y+(h*.5-s)*[-1,2*u-1,1,1-2*u][side],d,f]
      },c)
    }
  }
  function boss(x,y,d,w,h,z,col,n=10){
    surface('stone',n,7,(u,v)=>{
      const t=(v-.5)*Math.PI,r=Math.cos(t),a=u*tau
      return [x+w*r*Math.cos(a),y+h*Math.sin(t),d+z*r*Math.sin(a),.7+.3*r*Math.sin(a)]
    },col)
  }
  function line(points,r,c,m='stone',n=6){
    k.rib(m,points.map(p=>place(...p)),r,mat(c,m),n)
  }
  return {k,place,light,mat,surface,slab,run,trim,boss,line}
}
