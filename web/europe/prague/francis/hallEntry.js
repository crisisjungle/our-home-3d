// Same opening as front.js, measured in metres from the upper step.
// Only the front face is photographed. Retain its diamond grid and a
// plain return through the wall. No conjectural rear carvings.
import {mix} from '../vitus/mesh.js'
import {capital,walls} from './hallPlan.js'
import {curve,sheet} from './hallParts.js'

export function entrance(b,f,dado,entablature){
  const w=1.024,top=u=>3.442-.438*(u/w)**2,depth=walls.front
  const u=f.w/2-.034
  const at=(a,h,d=0)=>f(u+a,h,d)
  const a=u-w,z=u+w
  for(const [l,r]of [[0,a],[z,f.w]]){
    b.panel('wall',f,l,r,0,capital,.001,.932,null,5,12)
    dado(b,f,l,r)
  }
  b.grid('wall',28,7,(s,t)=>{
    const x=mix(-w,w,s)
    return at(x,mix(top(x),capital,t),.002)
  },null,.938)
  entablature(b,f)
  b.grid('grey',28,5,(s,t)=>{
    const x=mix(-w,w,s)
    return at(x,top(x),-depth*t)
  },(s,t)=>[s,t],.81)
  for(const sign of [-1,1]){
    b.grid('grey',6,8,(s,t)=>at(sign*w,t*top(w),-s*depth),
      (s,t)=>[s*.927,t],.784)
    b.grid('dado',6,3,(s,t)=>at(sign*(w-.035),t*1.831,-s*depth),
      (s,t)=>[s*1.2,t*1.263],.758)
  }
  const back=(x,y,d=0)=>at(x,y,d-depth)
  b.grid('panels',28,11,(s,t)=>{
    const x=mix(-w,w,s)
    return back(x,top(x)*t,.003)
  },(s,t,p)=>sheet('innerDoor',1-s,(3.462-p[1])/3.474),.925)
  for(const x of [-w+.021,-.021,.021,w-.021]){
    b.line('black',back(x,.013,.032),back(x,top(x),.032),.023,7,.817)
  }
  b.line('black',back(-w,2.25,.024),back(w,2.25,.024),.027,7,.929)
  b.rail('black',curve(28,s=>{
    const x=mix(-w,w,s)
    return back(x,top(x)-.02,.023)
  }),.031,7,.932)
  for(const m of [-1.243,1.243]){
    for(let j=-4;j<12;j++){
      const y=x=>-.035+.465*j+m*x
      const inside=x=>y(x)>.013&&y(x)<top(x)-.035
      let a=null,z=null
      for(let k=0;k<=180;k++){
        const x=mix(-w,w,k/180)
        if(inside(x)){a??=x;z=x}
      }
      if(a!==null&&z-a>.01)b.line('black',back(a,y(a),.019),back(z,y(z),.019),.009,5,.949)
    }
  }
}
