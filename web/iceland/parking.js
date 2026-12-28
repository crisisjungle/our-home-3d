import {random} from '../outside-art.js'
import {parkingSurvey} from './parking-data.js'
import {angle,point,rows,local,fork,shift} from './parking-plan.js'
export {inParking,parkingMask,parkingLight} from './parking-plan.js'

import {vehicle} from './parking-vehicles.js'
const enamel=[0xe7e9e5,0x959b9e,0x232d34,0xedece5,0x524c46,0xcdd1ce,0x8e3832,0x354654,0xf0efe9]

function southernWalk(b,ground,shades,obstacle){
  // The tip of the fork continues eight metres beyond the terrain paint
  // atlas. Join the two arms here, below the existing narrow gravel trail.
  let last
  for(let i=1;i<fork.length;i++){
    const a=fork[i-1],d=fork[i].map((v,k)=>v-a[k])
    const count=Math.ceil(Math.max(Math.hypot(d[0],d[1]),Math.hypot(d[2],d[3]))/.8)
    for(let j=last?1:0;j<=count;j++){
      const [x,z,X,Z]=a.map((v,k)=>v+d[k]*j/count)
      const line=Array.from({length:9},(_,k)=>{
        const t=k/8,[e,n]=point(x+(X-x)*t,z+(Z-z)*t)
        return [-e,ground.elevation(e,n)+.026,n,t,0]
      })
      if(last)for(let k=1;k<line.length;k++){
        b.facet([last[k-1],last[k],line[k],line[k-1]],0x9e948b,.97,1.018)
      }
      last=line
    }
  }

  // Low stone edge on the grass island and four loose piles beside the
  // footpath. Reuse the pasture wall material and its radial normals.
  const rnd=random(828)
  function stone(x,z,r,h){
    const [e,n]=point(x,z)
    const y=ground.elevation(e,n),bearing=rnd()*Math.PI*2
    const color=[0x6e6c66,0x77726a,0x696961,0x807d76][Math.floor(rnd()*4)]
    const high=[],low=[]
    for(let i=0;i<6;i++){
      const a=bearing+i*Math.PI/3+.18*rnd(),w=.94+.13*rnd()
      const u=w*Math.cos(a),v=w*Math.sin(a)
      const t=.49+.32*rnd()
      low.push([-e+r*u,y-.076,n+r*v,1.11*u,1.11*v])
      high.push([-e+r*u*t,y+h*(.66+.34*rnd()),n+r*v*t,u*t,v*t])
    }
    for(let i=0;i<6;i++){
      const j=(i+1)%6
      b.facet([low[i],low[j],high[j],high[i]],color,.87,3.12)
    }
    b.facet(high,color,1,3.12)
    return y+h
  }
  for(const [x,z,X,Z] of [[-7.81,-32.39,-6.76,-25.97],[-6.76,-25.97,-13.28,-18.45],
    [-13.28,-18.45,-17.43,-15.23]]){
    const length=Math.hypot(X-x,Z-z)
    for(let a=0;a<length;a+=.45+.14*rnd()){
      stone(x+(X-x)*a/length+.23*(rnd()-.5),z+(Z-z)*a/length+.25*(rnd()-.5),
        .228+.068*rnd(),.115+.128*rnd())
    }
  }
  for(const [x,z] of [[-6.99,-39.16],[-1.44,-39.31],[-.01,-34.2],[5.4,-29.2]]){
    const [e,n]=point(x,z)
    let top=stone(x,z,.532,.658)
    const count=3+Math.round(2*rnd())
    for(let i=0;i<count;i++){
      const a=i*Math.PI*2/count+.69*rnd()
      top=Math.max(top,stone(x+.61*Math.cos(a),z+.62*Math.sin(a),.27+.29*rnd(),.22+.337*rnd()))
    }
    obstacle(e,n,2.36,2.39,top,1,0)
    shades.ambient(e,n,2.2,2.2,0,.87,.3)
  }
}

// Fee station, small dark enclosure and roadside furniture in the three
// winter views. Heights and colours are estimates. A visible pole or
// cabinet also raises the pilot's local clearance over its footprint.
function furniture(b,ground,shades,obstacle){
  function place(x,z,w,d,h,build,rot=0){
    const [e,n]=point(x,z),y=ground.elevation(e,n)
    const yaw=angle+rot,c=Math.cos(yaw),s=Math.sin(yaw)
    b.frame([-e,n],c,-s,()=>build(y))
    shades.project(e,n,w,d,yaw,h,false,true)
    obstacle(e,n,w,d,y+h,c,s)
  }
  const [,e,n]=parkingSurvey.ticketMachine
  const [x,z]=local(e,n)
  place(x-1.48,z-.17,.82,.69,1.81,y=>{
    b.slab(0,y-.16,0,.82,.23,.69,0x77756c,3.26)
    b.slab(0,y+.065,0,.622,1.645,.492,0x373c3f)
    b.slab(0,y+1.7,0,.746,.094,.624,0x474942)
    b.slab(0,y+1.06,.256,.405,.367,.05,0x18212c)
    b.slab(.149,y+.853,.26,.122,.132,.062,0x80939a)
    b.slab(0,y+1.474,.26,.496,.142,.057,0x23618a)
  },-.53)
  place(-18.32,-14.91,.96,.42,1.29,y=>{
    b.slab(0,y-.14,0,.94,.23,.42,0x77756c,3.26)
    b.slab(0,y+.074,0,.139,1.15,.122,0x8f816d,3.082)
    b.slab(0,y+.57,.073,.853,.71,.077,0x253a50)
    b.slab(0,y+1.132,.119,.853,.148,.021,0xd9dacd)
    for(let i=-1;i<2;i++)b.slab(i*.239,y+.804,.119,.152,.063,.029,0xd1d0c6)
  },-.53)
  place(-21.71,61.16,2.78,1.57,2.24,y=>{
    b.slab(0,y-.09,0,2.78,.24,1.57,0x827b6c,3.26)
    b.slab(0,y+.14,0,2.65,1.93,1.43,0x40352e,3.082)
    for(const k of [-1,1]){
      b.slab(k*1.276,y+.121,-.723,.113,1.98,.064,0x36302a,3.082)
      b.slab(k*1.125,y+1.865,-.772,.15,.136,.075,0xadaaa4)
      for(let j=0;j<=9;j++){
        b.slab(k*(j+.5)*.124,y+.149,-.72,.117,1.915,.028,0x443935,3.082)
      }
    }
    b.slab(0,y+2.057,0,2.85,.145,1.713,0x544f49,3.15)
    b.slab(0,y+2.182,0,2.878,.049,1.738,0x706e68)
  },-.03)
  // Leave the full width of the mapped west footpath open.
  place(-33.93,55.89,1.27,1.28,1.27,y=>{
    b.slab(0,y-.18,0,1.24,.28,1.27,0x625e58,3.26)
    b.slab(0,y+.078,0,1.036,1.108,1.113,0x969d9e)
    b.slab(0,y+1.168,0,1.12,.069,1.186,0x9ba7aa)
    b.slab(0,y+1.231,0,.427,.022,.677,0x52636c)
    b.slab(.523,y+.125,0,.018,.951,.873,0x7b898b)
    b.slab(.54,y+.538,.33,.025,.15,.048,0x3e4141)
  })
  // Spaced concrete posts mark the west verge. Two taller black masts
  // and two freestanding signs stand at opposite sides of the bend.
  const bollard=y=>{
    b.slab(0,y-.096,0,.485,.201,.45,0x77756a,3.26)
    b.slab(0,y+.078,0,.176,.802,.198,0xada99c,3.26)
    b.slab(0,y+.872,0,.186,.031,.206,0x868579)
  }
  for(let i=0;i<=10;i++)place(-20.54-.067*Math.sin(i),.88+5.59*i,.45,.45,.906,bollard)
  for(const [x,z] of [[-13.47,57.1],[-13.13,65.94],[-12.56,73.28]])place(x,z,.45,.45,.906,bollard)
  for(const [x,z] of [[-9.74,81.89],[4.41,89.8]]){
    place(x,z,.54,.54,3.45,y=>{
      b.tube(0,y-.21,0,.276,.242,.437,0x98938a)
      b.tube(0,y+.18,0,.087,.066,3.22,0x313234)
      b.slab(0,y+2.95,0,.166,.248,.178,0x292b2c)
      b.slab(0,y+3.11,-.184,.139,.12,.249,0x363836)
      b.slab(0,y+3.13,-.306,.098,.087,.019,0x15191b)
    },-.59)
  }
  for(const [x,z] of [[-5.46,86.96],[-.65,84.57]]){
    place(x,z,.71,1.32,1.43,y=>{
      b.slab(0,y-.161,0,.573,.271,1.18,0xb3a890,3.26)
      for(const k of [-1,1])b.tube(0,y-.123,k*.488,.325,.302,.236,0xc0b9aa,10)
      b.tube(0,y+.098,0,.046,.046,1.24,0x807f73)
      b.slab(0,y+.627,0,.457,.777,.071,0x1e3343)
      b.slab(0,y+1.177,.04,.449,.219,.018,0xd4dbcf)
      b.slab(0,y+.731,.04,.326,.035,.02,0x9faeb3)
    },-.581)
  }
}

// Summer occupancy is illustrative. Every vehicle is attached to a
// specific space. Keep both accessible stalls and the return loop clear.
export function carPark(b,ground,shades,obstacle){
  const rnd=random(688056330)
  // Rows west to east. Each tuple is a bay, vehicle class, paint and
  // direction. The first visible clusters preserve the January spacing
  // and colours. Additional cars are plausible summer visitors.
  const occupied=[
    [[0,1,1,1],[3,5,2,1],[5,0,3,-1],[9,1,0,1],[13,1,7,1],[14,4,6,1],[18,5,5,-1]],
    [[0,1,8,-1],[3,1,5,-1],[5,1,2,-1],[8,0,7,1],[9,5,1,-1]],
    [[0,4,0,-1],[3,1,7,1],[6,0,5,-1],[9,5,4,1]]
  ]
  for(const [j,spaces] of occupied.entries()){
    const [a,h,,pitch]=rows[j]
    for(const [i,kind,color,r] of spaces){
      const x=(a+h)*.5+.131*(rnd()-.5),z=(i+.5)*pitch+shift(x)+.126*(rnd()-.5)
      vehicle(b,ground,shades,obstacle,x,z,r*Math.PI*.5+.052*(rnd()-.5),kind,enamel[color])
    }
  }
  const [a,h,,step]=rows[3],x=(a+h)*.5
  vehicle(b,ground,shades,obstacle,x-.21,.5*step+shift(x),Math.PI-.024,2,0xe3e3df)
  vehicle(b,ground,shades,obstacle,x+.06,2.5*step+shift(x),.011,3,0xd2d4ce)
  furniture(b,ground,shades,obstacle)
  southernWalk(b,ground,shades,obstacle)
}
