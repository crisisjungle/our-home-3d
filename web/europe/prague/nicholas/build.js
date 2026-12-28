import * as T from 'three'
import {masonry} from '../vitus/mesh.js'
import {piers} from './plan.js'
import {relief,radial,half,arc,carving} from './architecture.js'
import {nave,pavement} from './nave.js'
import {crossing} from './crossing.js'

// Each photographed sculpture is attached to the actual pier. Its raised
// surface is a shallow curved relief. There is no camera-facing rotation
// and no claim to hidden surfaces or a scanned statue.
function fixtures(b){
  for(const {s,i,x,z} of piers){
    const a=s*half
    if(i===1||i===2){
      const w=s===1?(i===1?2.43:1.91):(i===1?2.08:2.09)
      const key=(s>0?'south':'north')+(i===1?'One':'Two')
      const f=radial(s*(i===1&&s<0?1.31:half),0,w,x-.015,z-s*1.041)
      carving(b,key,f,2.17,i===1?5.67:5.79,.012,.568,i===2?1.04:.961)
      const p=f.plan(w/2,.08)
      b.lathe('rose',p[0],2.11,p[1],[[0,.31],[.074,.436],[.148,.428],[.23,.385],[.28,.41],[.31,0]],18)
    }else if(i===0){
      const f=radial(a,Math.abs(z)-1.09,1.315,x,0)
      carving(b,s>0?'urn0':'urn1',f,2.09,4.73,.002,.343,1.11)
    }else{
      // North pulpit by Richard and Peter Práchner, crucifix on the
      // opposite south pier. The photographed top ends below the abacus.
      if(s<0){
        const f=radial(-.42,0,4.14,x-1.453,z+1.024)
        relief(b,'pulpit',f,1.19,12.49,(u,v)=>{
          const bowl=arc((v-.274)/.147)
          const canopy=arc((v-.636)/.1)
          return .012+(.48+bowl*.73+canopy*.88)*arc(2*u-1)-.18*Math.abs(2*u-1)
        },.788,78,88)
      }else{
        const f=radial(.41,0,2.32,x-1.453,z-.524)
        relief(b,'crucifix',f,2.10,9.93,(u,v)=>.08+.27*arc((u-.5)*3.8)*arc((v-.61)*5),1.02,24,43)
      }
    }
  }
}

export function structure(materials){
  const group=new T.Group()
  group.name='小城圣尼古拉教堂 · 内堂'
  const b=masonry(group,materials)
  pavement(b)
  nave(b)
  crossing(b)
  fixtures(b)
  b.finish()
  for(const obj of group.children)obj.name=obj.name.replace(/^Vitus/,'Malá Strana')
  return group
}
