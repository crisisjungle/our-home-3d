// Outer covering of Brunelleschi's dome. Local X points away from the
// centre of a sail. The photograph looks towards the dome so U decreases
// with local Z. See scripts/europe/domes/vele.py for the Giotto solve.
import {PI,tex,ivory,cream,ash} from './stonework.js'
import {meridian} from './fiore-costole.js'
import {profile} from './cupole.js'

const C=Math.cos(PI/8),S=Math.sin(PI/8)
const radius=y=>profile((y-55.15)/35.76)[0]
const white=0xece7df,cotto=0x815039
// Raw seam crossings in vela_layers.py, back-projected on the survey arc.
// Rows at the outer marble lip and inside the gutter are partial courses.
const courses=[
  89.359,89.185,88.939,88.695,88.438,88.169,87.873,87.593,87.329,87.025,86.724,86.425,
  86.115,85.794,85.476,85.147,84.82,84.496,84.174,83.828,83.497,83.169,82.842,82.518,
  82.183,81.862,81.519,81.177,80.827,80.478,80.143,79.784,79.427,79.049,78.684,78.31,
  77.985,77.626,77.207,76.812,76.443,76.064,75.675,75.311,74.904,74.487,74.091,73.673,
  73.269,72.877,72.476,72.077,71.669,71.262,70.846,70.435,70.024,69.603,69.191,68.769,
  68.337,67.915,67.493,67.062,66.631,66.2,65.771,65.353,64.921,64.488,64.067,63.624,
  63.184,62.728,62.283,61.85,61.406,60.962,60.518,60.07,59.619,59.168,58.729,58.289,
]
const rowEnd=courses.length-1
const vents=[
  {band:20,y:83.504,spacing:2.763},
  {band:48,y:73.252,spacing:4.263},
  {band:72,y:63.242,spacing:5.306},
]
const cheek=.465
// Two separate sectors per page, 8-pixel bleed, 17 px per course.
function coordinates(side,y,z,row,sw=false){
  let u=.5-.5*z/(radius(y)*S-.8)
  if(sw&&row>73){
    // The lowest SW course in the rectified photograph has three small
    // openings at columns 121, 362 and 605 of 768. Bring these into
    // register over the ten courses below the last line of round vents.
    const target=.472+.96*(u-.5)
    u+=(target-u)*Math.min(1,(row-73)/10)
  }
  return [(side===2?(8+768*u)/784:(side*784+8+768*u)/1568),1-(8+17*row)/1427]
}

function footCourse(b,m){
  const low=courses[rowEnd],high=courses[rowEnd-1],sill=58.322,head=58.633
  const point=(y,z,d=.024)=>[radius(y)*C+d,y,z]
  const edge=y=>radius(y)*S-.744
  const uv=([,y,z])=>coordinates(1,y,z,rowEnd-(y-low)/(high-low),true)
  function strip(l,r,y,h){
    const p=[point(y,l??-edge(y)),point(y,r??edge(y)),point(h,r??edge(h)),point(h,l??-edge(h))]
    b.surface(p,m,p.map(uv))
  }
  let previous=null
  for(const z of [-6.286,0,6.286]){
    const a=z-.156,c=z+.156
    strip(previous,a,low,high)
    strip(a,c,low,sill)
    strip(a,c,head,high)
    const rim=[[sill,a],[sill,c],[head,c],[head,a]]
    const back=rim.map(([y,t])=>point(y,t,-.217))
    for(let i=0;i<4;i++){
      const k=(i+1)%4
      b.surface([point(...rim[i]),point(...rim[k]),back[k],back[i]],0x6c4330)
    }
    b.surface(back,0x1b1615)
    previous=c
  }
  strip(previous,null,low,high)
}

function opening(b,side,{band,y,spacing},m){
  const lo=courses[band+1],hi=courses[band-1]
  const slope=C*(radius(hi)-radius(lo))/(hi-lo)
  const x=radius(y)*C
  const factor=1/Math.hypot(1,slope)
  for(const z of [-spacing,0,spacing]){
    const point=(v,t,off)=>[x+v*slope+off,y+v,z+t]
    const rim=[[lo-y,-cheek],[lo-y,cheek],[hi-y,cheek],[hi-y,-cheek]]
    const uv=([,a,t])=>coordinates(side,a,t,band+(a-y)/(a<y?lo-y:y-hi))
    for(let i=0;i<4;i++){
      const a=rim[i],c=rim[(i+1)%4]
      b.surface([point(...a,-.064),point(...c,-.064),point(...c,.108),point(...a,.108)],0x645649)
    }
    // Square surrounds with genuinely recessed round openings. The
    // photographic stains continue below the lower lip on the tile skin.
    const center=point(0,0,-.264)
    let last
    for(let i=0;i<=16;i++){
      const a=PI*(i/8-.75)
      const edge=Math.floor(i/4)%4,u=(i%4)/4
      const ab=rim[edge],cd=rim[(edge+1)%4]
      const v=ab[0]*(1-u)+cd[0]*u,t=ab[1]*(1-u)+cd[1]*u
      const h=.282*factor*Math.sin(a),r=.238*Math.cos(a)
      const row=[point(v,t,.108),point(h,r,.11),point(h,r,-.264)]
      if(last){
        const surround=[last[0],row[0],row[1],last[1]]
        b.surface(surround,m,surround.map(uv),.987)
        b.surface([last[1],row[1],row[2],last[2]],0x44392f)
        b.surface([last[2],row[2],center],0x151413)
      }
      last=row
    }
  }
}

function covering(b,face,far){
  const side=face===5?2:face%2
  const m=side===2?tex('northwestF',0xfff4ee,null,.34):tex('sail',0xffffff,null,1.07)
  const step=far?7:1
  for(let i=0;i<rowEnd;i+=step){
    const j=Math.min(i+step,rowEnd)
    if(!far&&face===3&&j===rowEnd){footCourse(b,m);continue}
    const a=courses[i],c=courses[j],ra=radius(a),rc=radius(c)
    const lift=far?0:.024
    const band=!far&&vents.find(q=>i===q.band||j===q.band)
    const ranges=band?[[null,-band.spacing-cheek],[-band.spacing+cheek,-cheek],
      [cheek,band.spacing-cheek],[band.spacing+cheek,null]]:[[null,null]]
    for(const [l,r]of ranges){
      const z1=l??-rc*S+.744,z2=r??rc*S-.744,z3=r??ra*S-.744,z4=l??-ra*S+.744
      function skin(h1,h2,h3,h4,shade=1){
        const p=[[rc*C+lift,c,h1],[rc*C+lift,c,h2],[ra*C,a,h3],[ra*C,a,h4]]
        b.surface(p,m,p.map(([,v,z],k)=>coordinates(side,v,z,k<2?j:i,face===3&&!far)),shade)
        if(lift)b.close(()=>b.surface([p[0],p[1],[rc*C-.003,c,h2],[rc*C-.003,c,h1]],cotto),2)
      }
      if(face===4&&l===null){
        // At the Giotto station the raised W/SW rib shades the first
        // 0.7–1.0 m of each western course. The atlas generally lifts
        // this colour for reused faces, so put the contact strip back
        // on the original face alone. Keep the lip away from the vents.
        const w=y=>.69+.009*(89.36-y)
        const v=z1+w(c),u=z4+w(a)
        skin(z1,v,u,z4,.207)
        skin(v,v+.122,u+.122,u,.591)
        skin(v+.122,z2,z3,u+.122)
      }else skin(z1,z2,z3,z4)
    }
  }
  if(!far)for(const mark of vents)opening(b,side,mark,m)
}

function sill(b,face,far){
  // Access opening on the W sail. The S face in Dale Musselman's view
  // also has a pale hood. No extrapolation to the concealed N/E sides.
  if(far)return
  const hatch=face===4||face===2
  if(hatch){
    b.box(25.694,57.724,0,.4,2.253,1.127,0x2a261e)
    b.box(25.901,57.79,0,.026,2.116,.762,0x0b0a09)
    for(const s of [-1,1]){
      b.box(25.811,58.205,s*.509,.274,1.433,.218,white)
      b.box(25.777,57.202,s*.573,.331,1.094,.223,ash)
      b.beam([25.713,59.047,s*.711],[25.713,59.227,0],.151,white,.594,[1,0,0])
      b.beam([25.73,59.211,s*.74],[25.73,59.392,0],.089,ash,.647,[1,0,0])
    }
    b.box(25.76,58.963,0,.566,.213,1.305,cream)
  }
}

export function coveringVele(b,far=false){
  // The stone gutters stop the red covering about three metres above
  // the old analytical shell. Keep the drum caps closed under the lip.
  b.lathe(0,0,[[55.06,27.39],[56.567,27.41],[56.698,27.747,cream],
    [58.141,27.634,0xb7ae9c],[58.239,27.688,ash],[58.289,27.28,0x817567]],0xb99b77,8)
  for(let f=0;f<8;f++){
    b.frame(0,0,f*PI/4,()=>{
      covering(b,f,far)
      sill(b,f,far)
    })
    b.frame(0,0,(f+.5)*PI/4,()=>meridian(b,f,far))
  }
  b.lathe(0,0,[[89.285,8.16],[89.514,8.262,ash],[89.694,8.234,cream],
    [90.293,7.77,white],[90.418,7.778,0x9b9482],[90.58,7.59,white],
    [90.752,6.248,ivory]],cream,8)
}
