// CVMA gives the physical surround as 23.70 × 11.40 m at the central
// Raza window. The clear aperture is separate from its splayed jambs.
// Both splayed windows have separate frames above the inner plinths.
import {plinth,register} from './ambulatory/facets.js'
import {monument,splitSill} from './ambulatory/monument.js'
import opening from './ambulatory/opening.json'
import {testamentJambs} from './ambulatory/testament/figures/index.js'
import {oldTestament} from './ambulatory/testament/index.js'
import {surround} from './ambulatory/jambs.js'
import {lowerLights} from './ambulatory/visconti.js'
import {eastRose} from './ambulatory/eastRose.js'
import {gospelWindow} from './ambulatory/gospel/index.js'
import {gospelJambs} from './ambulatory/gospel/figures/index.js'
import {easternBends,eastTurnBlocks} from './ambulatory/returns.js'
import {southBay} from './ambulatory/rosario.js'
import {northBay} from './ambulatory/northBay.js'
import {cornerBlocks} from './ambulatory/corner.js'
import {crown,line} from './stone.js'
const slope=plinth.angle,sin=Math.sin(slope),cos=Math.cos(slope)
const thick=1.28,glass=opening.z
const X=150.964-thick,Z=13.6825-(thick+(X-144.724)*sin)/cos
const L=144.724-(thick+(19.2-13.6825)*cos)/sin
export const bend=L,end=X,span=Z
export function inAmbulatory(x,z){
  return x<X-.6&&!(x>X-.889&&Math.abs(z)<2.661)&&!eastTurnBlocks(x,z)&&!cornerBlocks(x,z)&&(x-144.724)*sin+(Math.abs(z)-13.6825)*cos < -thick-.6
}
export function glazing(k){
  easternBends(k)
  // The left-right order of the old and new testaments is as seen from
  // inside the church. The measured pixel columns anchor each mullion.
  greatWindow('testament',144.724,-13.6825,Math.PI-slope,
    [L,-19.2],[X,-Z])
  greatWindow('apocalypse',150.964,0,Math.PI/2,
    [X,-Z],[X,Z])
  greatWindow('gospel',144.724,13.6825,slope,
    [X,Z],[L,19.2])
  function greatWindow(key,x,z,a,left,right){
    const sn=Math.sin(a),cs=Math.cos(a)
    const point=(u,y,depth=glass)=>[x-depth*sn-u*cs,y,z-depth*cs+u*sn]
    const edge=([X,Z])=>(Z-z)*sn-(X-x)*cs
    const bottom=opening.sill,h=23.7,r=opening.width*.5,rise=7.12,root=bottom+h-rise
    const head=u=>root+crown(u,r,rise)
    const sideSign=key==='testament'?-1:key==='gospel'?1:0
    const frame=sideSign?((...args)=>register(sideSign,point(...args))):point
    // Keep each carved reveal in the same rigid frame as its lights.
    // Project its innermost rim back onto the surveyed plinth wall.
    const shoulder=u=>{
      if(!sideSign)return u
      const [X,,Z]=frame(u,0,thick)
      const face=(Z-z)*sn-(X-x)*cs
      const gap=thick-((x-X)*sn+(z-Z)*cs)
      // In plate 65 the line to the farthest upright just clears
      // the return. A square cut here hides one and a half lights.
      return face+gap*1.043*u/(r+w)
    }
    const inner=(u,y,d=thick)=>point(shoulder(u),y,d)
    const arch=(u,p=0,d=glass)=>frame(u*(r+p),head(u)+p,d)
    const stone=0x948980,flame=0x4a4038,side=0x6c5c4f
    const band=(u,v,y,Y,depth,col)=>k.quad('stone',point(u,y,depth),point(v,y,depth),point(v,Y,depth),point(u,Y,depth),col,(v-u)/3.23,(Y-y)/3.6)
    // Solid portions of wall around the pointed opening, never behind
    // the photo. Intersect the adjoining walls in plan, not in screen space.
    const A=edge(left),B=edge(right),w=.623
    const north=key==='testament',south=key==='gospel'
    const base=north?4.668:south?4.558:4.4231
    {
      const seat=north?4.616:south?4.393:4.321,feet=r+.779
      const depth=thick+(north?.153:.126)
      let bay
      if(north){
        northBay(k,a,point)
        k.grid('northAshlar',10,4,(u,v)=>{
          const s=A+(B-A)*u,y=seat*v
          return [...point(s,y,thick),s/10.4+.157,y/7.15+.062,1.075]
        })
      }else if(south)bay=southBay(k,a,point,A,B,seat)
      else monument(k,a,point,A,B,seat)
      // A single sloping reveal. Terminate the vertical stone at its
      // lower moulding; a slab reaching to the glass cuts through this slope.
      const slope=(u,v)=>[(2*u-1)*(r+(feet-r)*(1-v)),base+(bottom-base)*v,depth+(glass-depth)*v]
      const lip=(u,v)=>{
        const [a,y,d]=slope(u,v)
        const lo=inner(a,y,d),hi=frame(a,y,d)
        return lo.map((x,i)=>x+Math.min(v*2.5,1)*(hi[i]-x))
      }
      if(north)k.grid('stone',12,10,(u,v)=>[...lip(u,v),u*4.3,v*.219,
        (.54-.23*v**3)*(.839+.161*Math.sin(Math.PI*u))],0xd4deef)
      else if(!south){
        // The wall behind the bust is recessed. Split the ledge at
        // both cheeks so the sill cannot cross the curved niche.
        splitSill(-feet,feet,(l,h,recess)=>{
          k.grid('stone',6,6,(t,v)=>{
            const span=feet+(r-feet)*v
            const x=(l===-feet?-span:l)*(1-t)+(h===feet?span:h)*t
            const u=(x/span+1)*.5
            const [,y,z]=slope(u,v)
            return [...point(x,y,recess?Math.min(z,thick+recess):z),u*4.3,v*.219,1.491]
          })
          if(recess)for(const x of [l,h])k.grid('stone',2,6,(t,v)=>{
            const [,y,z]=slope(.5,v)
            return [...point(x,y,z+t*Math.min(0,thick+recess-z)),t*.065,v*.219,1.18]
          })
        })
      }
      else bay.drape('gospelLip',14,10,(u,v)=>{
        const [X,h,Z]=lip(u,v)
        return [(Z-z)*sn-(X-x)*cs,h,(z-Z)*cs+(x-X)*sn-thick,u,v,1.152]
      })
      const ribbon=north?[[4.51,.079,.107],[4.586,.059,.164],[4.639,.039,.161]]:
        south?[[4.355,.034,.018],[4.386,.05,.054],[4.435,.056,.089],[4.491,.04,.123],[4.531,.028,.142]]:
        [[4.267,.051,.036],[4.318,.031,.075],[4.349,.043,.123],[4.392,.032,.145]]
      for(const [y,h,t] of ribbon){
        const ledge=(lo,hi,d)=>k.box('stone',...point((hi+lo)*.5,y,thick+(d?d-t:.017)),hi-lo,h,2*t,0xd6c6b3,Math.PI-a)
        if(north||south)ledge(-6.42,6.42,0)
        else splitSill(-6.42,6.42,ledge)
      }
      // Vertical strips at the two ends and returns under each jamb.
      band(A,shoulder(-feet),seat,bottom-w,thick,stone)
      band(shoulder(feet),B,seat,bottom-w,thick,stone)
      for(const sign of [-1,1]){
        if(sideSign){
          const foot=sign*feet,edge=sign*(r+w)
          k.grid('stone',2,10,(t,v)=>{
            const s=lip((sign+1)*.5,v)
            const q=frame(edge,base+v*(bottom-base),thick)
            return [...s.map((x,i)=>x+t*(q[i]-x)),t*.25,v*.43,.79]
          },stone)
          k.grid('stone',2,2,(t,v)=>[...inner(foot+(edge-foot)*t,seat+v*(bottom-w-seat),thick-.003),t*.11,v*.317],stone)
          continue
        }
        k.grid('stone',3,2,(t,v)=>{
          const [x,y,z]=slope(sign<0?0:1,v)
          return [...point(x+t*((r+w)*sign-x),y+(bottom-w-y)*t,z+(thick-z)*t),t*.25,v*.43,.79]
        },stone)
        k.grid('stone',2,2,(t,v)=>[...point(sign*(feet+t*(r+w-feet)),seat+v*(bottom-w-seat),thick-.003),t*.11,v*.317],stone)
      }
    }
    band(A,shoulder(-r-w),bottom-w,32,thick,stone)
    band(shoulder(r+w),B,bottom-w,32,thick,stone)
    if(sideSign){
      const connect=(u,y,t)=>{
        const a=frame(u,y,thick),b=inner(u,y)
        return a.map((x,i)=>x+t*(b[i]-x))
      }
      for(const s of [-1,1]){
        const u=s*(r+w)
        k.grid('stone',5,17,(t,v)=>[...connect(u,base-.04+v*(root+w-base+.04),t),t*.45,v*6,.69+.22*t],stone)
      }
      k.grid('stone',80,5,(v,t)=>{
        const s=Math.sin((v-.5)*Math.PI)
        return [...connect(s*(r+w),head(s)+w,t),s*3.1,t*.45,.55+.19*t]
      },stone)
    }
    k.grid('stone',sideSign?80:40,3,(u,v)=>{
      const s=sideSign?Math.sin((u-.5)*Math.PI):2*u-1,y=head(s)+w+(32-head(s)-w)*v
      return [...inner(s*(r+w),y),u*3.1,y/3,.75+.2*v]
    },stone)
    if(north)oldTestament(k,frame,glass)
    else if(south)gospelWindow(k,frame,glass)
    else {
      lowerLights(k,point,glass)
      const start=bottom+1.2
      k.grid(key,72,12,(u,v)=>{
        const s=2*u-1,y=start+v*(head(s)-start)
        return [...point(s*r,y),u,(y-bottom)/h]
      })
      surround(k,point)
      eastRose(k,point,glass)
      return
    }
    if(south){
      gospelJambs(k,frame)
      k.rib('stone',[point(B-.11,0,thick),point(B-.11,24,thick)],.36,0x917e6c,10)
      return
    }
    testamentJambs(k,frame)
  }
}
