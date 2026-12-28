// The pulpit is fixed to the north face of the south pier. The stair wraps
// its east side. Photographic panels remain in the original order on the rail.
import { PI,TAU,tex } from '../domes/stonework.js'
import { signs,mix,pale,iron,archPoint } from './masonry.js'
import { traced,bronze,gold,bright } from './carving.js'
import { axes,centrePier } from './plan.js'

const slate=0x7c7161,base=0x655642,r=.557,cx=axes[3],cz=3.853

function stair(b){
  const radius=1.621,at=(a,w,h)=>[
    cx+w*Math.cos(a),h,centrePier+w*Math.sin(a)]
  const start=.704,end=-1.33
  const path=(u,w,h)=>at(mix(start,end,u),w,1.907*u+h)
  const steps=11
  for(let j=0;j<steps;j++){
    const u=j/steps,a=mix(start,end,(j+.5)/steps)
    const [x,y,z]=path(u,radius,0)
    b.frame(x,z,a,()=>{
      b.box(0,y+.096,0,.694,.141,.376,slate)
      b.box(-.021,y+.171,0,.732,.038,.401,base)
    })
  }
  b.grid(22,1,(u,v)=>path(u,radius+.336,-.068+v*.984),slate)
  b.grid(24,1,(u,v)=>path(u,radius+.343,.069+v*.699),
    tex('stairSaints',0xffffff,null,1.424))
  for(const h of [-.091,.026,.814,.943]){
    b.rail(20,t=>path(t,radius+.331,h),h<0?.134:.049,h<0?base:gold,.056)
  }
  for(let j=0;j<7;j++){
    b.beam(path(j/7,radius+.346,.038),path(j/7,radius+.344,.806),.032,gold)
  }
  b.grid(19,1,(u,v)=>path(u,radius+(v-.5)*.695,-.159),base)
}

function basket(b){
  b.lathe(0,0,[[-.021,.314],[.078,.326],[.156,.292],[.887,.289],
    [.948,.32],[.994,.336,gold],[1.063,.393],[1.111,.386,bronze],[1.142,.425],
    [1.189,.451],[1.212,.473,gold],[1.268,.502],[1.307,.521],
    [1.344,.571,gold],[1.385,.589],[2.541,.596],[2.606,.604,gold],
    [2.646,.662],[2.689,.668,gold],[2.721,.621],[2.756,.616,0x792932]],slate,8)
  // Gilt fleurons on the eight sides. Retain the painted surface between
  // projecting ornaments instead of placing a large flat facade at the rail.
  b.around(0,0,.565,8,()=>{
    b.wall(-.008,1.378,0,.459,1.177,tex('carvedGold',0xffffff,null,.807))
    for(const h of [1.471,2.445]){
      for(const k of [-1,0,1]){
        b.ring(-.027,h,k*.147,.078,.066,.013,.021,gold,7,0,PI)
        b.bead(-.033,h-.037,k*.148,.022,gold,6,.031)
      }
    }
    for(let j=0;j<3;j++){
      b.bead(-.022,1.891+j*.163,0,.031,gold,5,.039)
      b.bead(-.024,1.829+j*.165,.172,.021,bright,5,.027)
    }
    b.rail(10,t=>{
      const [x,y]=archPoint(t,.142,.196,.38)
      return [-.026,1.585+y,x]
    },.017,gold,.022,[1,0,0])
  })
  b.box(.587,3.196,0,.202,1.137,.568,0xa07642)
  for(const sign of signs)b.cylinder(.508,sign*.246,2.579,3.633,.037,gold,7)
  b.box(.611,3.616,0,.689,.192,.698,base)
  b.wall(.483,2.709,0,.469,.721,'preacherWood')
  b.wall(.594,2.728,0,.478,.645,'glory')
}

function spire(b,z,y,h,w,finish=bright){
  b.lathe(0,z,[[y,w*.88],[y+h*.176,w],[y+h*.246,w*.653],
    [y+h*.739,w*.491],[y+h*.776,w*.914],[y+h*.842,w*.571],
    [y+h*.923,w*.347],[y+h,w*.106]],finish,5)
  b.bead(0,y+h,z,w*.591,gold,6)
  b.box(0,y+h*.873,z,w*.53,.024,w*1.889,bronze)
}
function canopy(b){
  b.lathe(0,0,[[3.497,.181],[3.552,.451],[3.611,.597],
    [3.681,.636,bronze],[3.788,.682,gold],[3.857,.708],[3.902,.724,bright]],base,8)
  b.around(0,0,.664,8,i=>{
    b.wall(-.021,3.616,0,.511,.226,'ciborium')
    for(const t of [-1,1]){
      b.ring(-.046,3.53,t*.112,.119,.123,.021,.026,gold,10,0,PI)
    }
    b.bead(-.044,3.508,0,.034,gold,7,.052)
    for(const [r,h]of [[.246,.453],[.188,.374]]){
      b.rail(11,u=>{
        const [x,y]=archPoint(u,r,h,.718)
        return [.057,3.866+y,x]
      },.02,gold,.028,[1,0,0])
    }
    spire(b,-.248,3.882,i%2?1.266:1.023,.047)
  })
  // Central figure and the peripheral painted figures sit below the bird
  // finial. The surround remains open between the slender spires.
  b.lathe(0,0,[[3.819,.142],[4.242,.085],[4.346,.151],[4.441,.129,0x647585]],bronze,7)
  const center=traced(b,'smallChrist',74,142,-.024,4.452,0,.004983,0xd5c29c)
  center.statue([[14,32,40],[21,24,46],[32,28,47],[49,21,58],
    [57,14,61],[67,6,62],[77,19,58],[96,23,57],[121,27,51],[134,22,51]],.09,.031,0xcdbc9d)
  for(const side of signs){
    b.frame(0,.481*side,0,()=>{
      const fig=traced(b,'brownSaint',46,175,-.061,4.069,0,.003256,0x8e6443)
      fig.statue([[26,21,27],[47,14,32],[58,19,31],[77,6,34],[94,4,41],
        [115,9,40],[149,8,39],[167,7,41]],.064,.037,0x876149)
      spire(b,0,4.608,.711,.036)
    })
  }
  for(const s of signs)for(const t of signs){
    b.frame(s*.172,t*.21,0,()=>spire(b,0,4.214,1.51,.041))
  }
  spire(b,0,5.179,1.313,.081)
  const tip=traced(b,'pulpit',500,1322,0,.055,0,.00492,gold)
  tip.statue([[18,258,271],[26,217,270],[34,227,257],[51,238,250],
    [103,237,251],[148,227,261],[204,211,262],[242,212,276],[314,202,281]],.045,0,bronze)
}
export function pulpit(b){
  stair(b)
  b.frame(cx,cz,PI/2,()=>{
    basket(b)
    canopy(b)
  })
}
