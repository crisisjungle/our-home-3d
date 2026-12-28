import route from './ascent.json'
import {wireSpans} from './wire.js'
import {random} from '../outside-art.js'

// Narrow worn strip beside the farm fence, separate from the path on
// the high ridge. Points with a common northing can be a few metres
// apart at the turn. Measure the nearest actual segment in both axes.
const segments=new Map()
for(let i=1;i<route.track.length;i++){
  const [x,y,r]=route.track[i-1],[e,n,s]=route.track[i]
  const dx=e-x,dz=n-y,dr=s-r,inv=1/(dx*dx+dz*dz)
  for(let row=Math.floor((Math.min(y,n)-2)/4);row<=Math.floor((Math.max(y,n)+2)/4);row++){
    if(!segments.has(row))segments.set(row,[])
    segments.get(row).push({x,y,dx,dz,r,dr,inv})
  }
}
const limit=t=>Math.max(0,Math.min(1,t))
export function treadDistance(e,n){
  let d=2
  const list=segments.get(Math.floor(n/4))
  if(list)for(const s of list){
    const u=e-s.x,v=n-s.y,t=limit((u*s.dx+v*s.dz)*s.inv)
    const x=u-s.dx*t,y=v-s.dz*t
    if(x*x+y*y<6.25)d=Math.min(d,Math.sqrt(x*x+y*y)-s.r-s.dr*t)
  }
  return d
}

export function hillStand(e,n){
  const pad=((e+17.92)/1.42)**2+((n-417.24)/1.84)**2
  if(pad<.878)return 0
  const dx=e-8,dz=n-455
  const edge=Math.abs(.868*dx-.497*dz)
  const turn=.497*dx+.868*dz
  const grade=limit((e+24)/13)*limit((n-392)/23)*limit((178-turn)/46)*limit((62-edge)/19)
  if(!grade)return 0
  const d=treadDistance(e,n)
  const cover=limit((d+.168)/.321)*(.906+.194*Math.sin(.796*e+.308*n)+.162*Math.cos(.873*n-.442*e))
  return limit(grade*cover)*limit((pad-.878)/.32)
}

// Post sizes were inferred from a south-west approach view. The hidden
// spans on the far side of the knoll follow the same alignment. Split
// a wire where it would disappear into the shoulder of the hill.
export function climbingFence(b,scene,uniforms,ground,obstacle){
  const h=ground.elevation
  const wires=wireSpans(scene,uniforms,'山脚 · 牧栏细丝')
  let prev
  const rnd=random(51683)
  for(const [x,z,rise] of route.posts){
    const y=h(x,z)
    const r=.025+.009*rnd()
    const color=rnd()>.28?0x335867:0x4d6c76
    b.tube(-x,y-.18,z,r,r*.89,rise+.18,color,8,.12)
    b.tube(-x,y+rise-.034,z,r*1.07,r*.98,.038,0x768788,8,.05)
    obstacle(x,z,2.3*r,2.3*r,y+rise+.005)
    for(const height of [.43,.82]){
      b.tube(-x,y+rise*height-.016,z,r*1.24,r*1.25,.029,0x858c83,7,.63)
      if(!prev)continue
      let start=[-prev.x,prev.y+height*prev.rise,prev.z]
      for(let j=1;j<=8;j++){
        const t=j/8,e=prev.x+(x-prev.x)*t,n=prev.z+(z-prev.z)*t
        const mid=prev.y+(y-prev.y)*t+height*(prev.rise+(rise-prev.rise)*t)
        const end=[-e,Math.max(h(e,n)+.119,mid-.19*t*(1-t)),n]
        wires.add(start,end,.0038,0x7a756f)
        start=end
      }
    }
    prev={x,y,z,rise}
  }
  return wires.finish()
}

