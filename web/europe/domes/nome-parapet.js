// SS. Nome di Maria, the two diagonal terraces flanking the west portal.
// d2_10 and m6_4 show a recessed pier on each side of the long opening.
// Coordinates here are upstream of the elevation map in createNome.
import { frame, tex } from './stonework.js'
import { figure } from './rome-reliefs.js'

const stone=0xe2dbce,edge=0xf6f1e7,aged=0x958771,soffit=0x574d41
const turning=[
  [14.904,.131],[14.964,.131],[14.992,.117],[15.041,.087,aged],
  [15.096,.087],[15.121,.109],[15.148,.106,aged],[15.168,.073,soffit],
  [15.209,.122],[15.266,.135],[15.324,.126],[15.412,.067],
  [15.441,.062],[15.459,.108,aged],[15.491,.108],[15.508,.073,soffit],
  [15.562,.108],[15.646,.111],[15.733,.062,aged],[15.776,.067,aged],
  [15.792,.127,soffit],[15.826,.127,aged]
]

function balustrade(b,z,w,n){
  // The handrail and sill return into the shoulders of the adjacent piers.
  for(const [y,h,d,m] of [[14.868,.092,.508,stone],[14.915,.032,.542,edge],
    [15.83,.046,.443,soffit],[15.879,.054,.502,soffit],[15.92,.034,.536,stone],
    [15.979,.086,.543,soffit],[16.041,.042,.607,edge]]){
    b.box(-.133,y,z,d,h,w+.019,m)
  }
  b.close(()=>{
    for(let i=0;i<n;i++)b.lathe(-.141,z+w*((i+.5)/n-.5),turning,stone,8,0,false)
  })
}

function pier(b,z,w,statue){
  const outer=statue!==undefined,x=outer?-.074:-.125,d=outer?.911:.669
  const front=x-d*.5
  b.box(x,15.369,z,d,.973,w,stone)
  frame(b,front+.002,14.912,z,w-.033,.904,.105,.093,edge)
  frame(b,front+.001,15.016,z,w-.241,.695,.038,.036,aged)
  for(const [y,h,t,s,m] of [[14.818,.063,.12,.107,aged],[14.883,.067,.178,.087,edge],
    [15.836,.056,.051,.029,soffit],[15.89,.054,.108,.079,aged],
    [15.978,.124,.183,.121,stone],[16.073,.069,.234,.139,edge]]){
    b.box(x,y,z,d+t,h,w+s,m)
  }
  if(outer){
    b.box(x,16.168,z,.936,.124,1.123,aged)
    b.frame(x,z,0,()=>figure(b,statue,16.23))
  }
}

// Close the 45-degree return onto the adjacent rail. A square end leaves
// a wedge visible from street level when looking past the statue.
function corner(b,s,z){
  const m=Math.SQRT2-1
  for(const [lo,hi,d,finish] of [[14.253,14.847,.549,aged],[14.847,15.823,.573,stone],
    [15.823,15.92,.607,soffit],[15.92,16.093,.652,edge]]){
    const p=y=>[[-d,y,s*(z-.043)],[-d,y,s*(z+m*d)],
      [(.53-d)/Math.SQRT2,y,s*(z+(.53+d)/Math.SQRT2)],[.17,y,s*(z-.217)]]
    const a=p(lo),c=p(hi)
    if(s<0){a.reverse();c.reverse()}
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      b.surface([a[i],a[j],c[j],c[i]],finish)
    }
    b.surface(a.reverse(),finish,null,.57)
    b.surface(c,finish)
  }
  b.frame(0,s*z,-s*Math.PI/4,()=>{
    frame(b,-.572,14.921,s*.163,.691,.893,.096,.076,edge)
    b.box(-.324,14.807,s*.154,.615,.114,.821,stone)
  })
}

export function nomeParapet(b,length,statues){
  // Only the lower eleven rows of the registered Jastrow fragment
  // (nomeBalcony, 210 x 82) show stone below the sill. Stop short of the
  // leaves at either end. Use the same exposed section for the other bay.
  b.box(-.047,14.513,0,.669,.627,length,aged)
  const width=length/3
  const row=[-length/2,-2.09,-.436,1.265,2.93,length/2]
  for(let i=1;i<row.length;i++){
    const a=row[i-1],c=row[i]
    b.box(-.067,14.424,(a+c)/2,.681,.478,c-a-.012,i%2?0xc9c0af:0xd4ccbd)
  }
  for(let i=-1;i<=1;i++){
    const z=i*width
    const facing=tex('nomeBalcony',0xfffefa,([,y,u])=>[
      .413+.418*(u-z)/width,.018+.099*(y-14.667)/.103],1.312)
    b.box(-.081,14.7185,z,.694,.103,width-.012,facing)
    b.box(-.098,14.794,z,.732,.048,width-.012,stone)
  }
  b.box(-.124,14.268,0,.846,.069,length+.143,soffit)
  balustrade(b,0,2.799,9)
  for(const s of [-1,1]){
    pier(b,s*1.837,.875)
    balustrade(b,s*2.59,.631,2)
    pier(b,s*3.494,1.178,statues[s<0?0:1])
    corner(b,s,length/2)
  }
}
