import {frame,mix} from '../vitus/mesh.js'
import {iron,zinc} from './plate.js'

// LoD2 supplies the four corners and 69.64 roof datum. The photographed
// upper face is slightly lower at the western end. Fit the coping and the
// slim inner iron rail independently. They are not parallel to the eave.
const outer=u=>17.34-.1027*u
const inner=u=>12.089-.0936*u
const floor=u=>69.503+.0031*u
const sandstone=[.583,.511,.418]
function parapet(b,s,f){
  const a=.291,c=43.436
  const row=frame(f.plan(a,outer(a)),f.plan(c,outer(c))),n=32
  b.prism('work',row,0,row.w,69.259,70.168,-.844,-.046,sandstone)
  for(let j=0;j<n;j++){
    const u=row.w*j/n+.005,v=row.w*(j+1)/n-.005
    b.prism('work',row,u,v,70.154,70.333,-.937,.011,sandstone)
    const p=(x,z,h)=>row(x,h,z)
    const curve=[[-.955,70.325],[-.926,70.367],[-.851,70.393],[-.093,70.395],[-.009,70.374],[.016,70.32]]
    for(let i=1;i<curve.length;i++){
      const [d,y]=curve[i-1],[g,h]=curve[i]
      s.place('stucco',[p(u,d,y),p(v,d,y),p(v,g,h),p(u,g,h)],i===3?.923:.793)
    }
  }
  for(const u of [20.437,28.904]){
    const y=floor(u),d=outer(u)-1.064
    b.prism('work',f,u-.129,u+.129,y,y+.066,d-.271,d+.061,iron)
    b.face('work',f(u-.198,y+.069,d-.213),f(u+.198,y+.069,d-.213),
      f(u+.198,y+.396,d-.031),f(u-.198,y+.396,d-.031),zinc)
    for(const sign of [-1,1]){
      b.line('work',f(u+sign*.164,y,d-.189),f(u+sign*.164,y+.243,d-.091),.022,5,iron)
    }
  }
}

function grate(b,f,a,c,lo,hi,d,count){
  const gray=[.127,.131,.144]
  b.prism('work',f,a,c,hi-.039,hi+.015,d-.049,d+.049,zinc)
  b.prism('work',f,a,c,lo+.018,lo+.043,d-.039,d+.039,gray)
  for(let i=0;i<=count;i++){
    const u=mix(a,c,i/count),r=i%11===0?.026:.013
    b.prism('work',f,u-r,u+r,lo,hi-.024,d-.021,d+.021,gray)
  }
}

export function terrace(b,s,f){
  const a=.24,c=42.666
  const innerEdge=u=>11.492-(u-a)*.11992,outerEdge=u=>17.122-.11090*u
  // Both strips share the original sidewalls. At the eastern return
  // the IPR roof has a short additional edge towards the high terrace.
  const A=f(.24,69.64,11.492),B=f(.365,69.64,17.08),C=f(42.669,69.64,6.404)
  const D=f(42.871,69.64,8.024),E=f(43.48,69.64,12.299)
  const q1=f(a,floor(a),innerEdge(a)),q2=f(c,floor(c),innerEdge(c))
  const q3=f(c,floor(c),outerEdge(c)),q4=f(a,floor(a),outerEdge(a))
  const line=(u,t)=>f(u,floor(u),mix(innerEdge(u),outerEdge(u),t))
  for(const [s0,s1,u0,u1]of [[a,14.5,.79,0],[14.5,32.615,0,1],[32.615,c,1,.445]]){
    const inside=(u,g)=>f(u,floor(u),g(u))
    const left=u=>outer(u)-.879
    const right=u=>inner(u)-.093
    s.place('flags',[inside(s0,left),inside(s1,left),inside(s1,right),inside(s0,right)],.927,
      [[u0,0],[u1,0],[u1,.97],[u0,.97]])
    b.face('work',inside(s0,left),inside(s1,left),line(s1,1),line(s0,1),sandstone)
    b.face('work',inside(s0,right),inside(s1,right),line(s1,0),line(s0,0),[.211,.208,.201])
  }
  for(const pts of [[A,B,q4,q1],[A,C,q2,q1],[B,E,q3,q4],[D,E,q3,q2],[C,D,q2,null]]){
    b.face('work',...pts,sandstone)
  }
  parapet(b,s,f)
  const rail=frame(f.plan(.369,inner(.369)),f.plan(42.956,inner(42.956)))
  grate(b,rail,0,rail.w,69.506,70.435,0,468)
  const gate=frame(f.plan(3.149,16.306),f.plan(3.149,11.68))
  grate(b,gate,0,gate.w,69.414,70.418,0,23)
  b.prism('work',gate,0,1.437,69.408,70.119,-.515,.096,sandstone)
}
