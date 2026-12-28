import {point,line,sill,step,pitch,circle} from './parts.js'
import {windowHead} from './surround.js'

const tau=2*Math.PI
const ash=0x665950,inner=0x483d38,light=0xa59a8b,lead=0x211d21
const columns=[-1.5,-.5,.5,1.5]
function lancet(x,y,r,h){
  return line(16,t=>{
    const p=2*t-1
    return [x+r*p,y+h*Math.sqrt(Math.max(0,1-.753*Math.abs(p)-.247*p*p))]
  })
}
function fillet(f,x,y,r,h){
  const p=lancet(x,y,r,h)
  f.relief('stone',p,.163,.054,ash)
  f.relief('stone',lancet(x,y,r-.057,h-.09),.105,.026,light,6)
}
function quatrefoil(f,x,y,r){
  const edge=line(28,t=>{
    const rho=r*(.828+.172*Math.cos(t*tau*4))
    return [x+rho*Math.sin(tau*t),y+rho*Math.cos(tau*t)]
  })
  f.relief('stone',edge,.111,.023,inner,5)
}
function middle(f,x,inside){
  // Alternating tall and short cusps at the centre of the Catherine window.
  // Reference bands and the two stacked bridge bars follow IT25 37.
  const y0=sill+(inside?7.346:6.11),top=sill+(inside?11.442:10.218)
  const q=y0+.665
  fillet(f,x,q,.421,1.226)
  quatrefoil(f,x,q+.398,.207)
  for(const s of [-1,1]){
    f.relief('stone',[[x+.412*s,q],[x+.314*s,q+.196],[x+.175*s,q+.213],
      [x+.207*s,q+.121]],.146,.038,inner)
    const upright=x+.394*s
    f.relief('stone',[[upright,q+.311],[x+.313*s,q+1.223],[x+.138*s,top-.542],[x+.102*s,top-.427]],
      .118,.031,ash)
    f.relief('iron',[[x+s*.355,top-.76],[x+s*.355,top+.054]],.061,.016,lead,5)
    f.relief('stone',[[x+s*.323,top-.187],[x+s*.152,top-.434],[x+s*.072,top-.43]],.137,.044,inner)
  }
  f.relief('stone',[[x-.379,y0],[x+.379,y0]],.118,.032,ash)
  f.relief('stone',[[x-.401,top],[x+.401,top]],.12,.037,ash)
}

// The rose is mostly occluded from ground level in Darafsh 213.
// The study by the Veneranda Fabbrica shows five six-lobed roundels
// around the centre. Only the measured shapes and colours are used here.
const petals=[
 [0xb0a18c,0x453748,0x988d9d,0xcdbaad,0x6d7393,0x6d4945],
 [0xc8b99f,0x846c78,0xb5b2ab,0x8b6867,0xd1c8ba,0x79648b],
 [0x4f4466,0x7a6688,0x675036,0x817365,0x977448,0x3c456b],
 [0x957b70,0x61639a,0x575676,0xb09b78,0x39395e,0x7a758a],
 [0x8b8aa2,0xb99f87,0x55506b,0xa88a74,0x69627c,0xc5b6ab]
]
function rose(f){
  const y=sill+21.018,R=1.172,critical=.648
  const ring=(u,v,r,b=.041,c=inner,d=.111)=>f.relief('stone',circle(u,v,r,r>.734?48:18),d,b,c)
  function bead(u,v,r,color){
    // Read the white margin in the same material as the four lancets
    // so the roundels dim with the rest of the window after dark.
    f.k.grid('exitCatherine',4,4,(s,t)=>{
      const a=2*s-1,b=2*t-1
      return [...point(u+r*a*Math.sqrt(1-b*b*.5),v+r*b*Math.sqrt(1-a*a*.5),.039),.014,.997]
    },color)
    f.relief('iron',circle(u,v,r,11),.063,.013,lead,5)
  }
  ring(0,y,R,.079)
  ring(0,y,R+.073,.034,light,.184)
  ring(0,y,R-.09,.036,ash,.089)
  ring(0,y,.198)
  bead(0,y,.092,0x9b846f)
  for(let j=0;j<5;j++){
    const a=tau*(j+.5)/5
    const X=Math.sin(a),Y=Math.cos(a),x=critical*X,h=y+critical*Y
    ring(x,h,.341,.039,ash,.158)
    ring(x,h,.298,.023,inner,.107)
    bead(x,h,.076,[0x665553,0x4c487f,0x96785f,0x5d5269,0x4b4453][j])
    for(let i=0;i<6;i++){
      const t=tau*i/6+a
      bead(x+.188*Math.sin(t),h+.188*Math.cos(t),.083,petals[j][i])
    }
    const b=a+Math.PI*.2,p=(r,t)=>[r*Math.sin(b+t),y+r*Math.cos(b+t)]
    f.relief('stone',[p(.938,-.205),p(.689,0),p(.938,.205)],.151,.043,ash)
    f.relief('stone',[p(.359,-.422),p(.483,0),p(.359,.422)],.153,.042,inner)
    bead(...p(.903,0),.065,0xb4a492)
    bead(.159*X,y+.159*Y,.041,0x716761)
  }
}

export function catherine(f){
  const {k,relief}=f
  k.grid('exitCatherine',56,12,(u,v)=>{
    const h=(windowHead(2*u-1)-sill)*v
    return [...point((u-.5)*3.93,sill+h,.001),u,h/22.54,1.09]
  })
  for(let j=-1;j<=1;j++){
    const x=j*step
    const y=sill+(j===0?19.707:19.986)
    relief('stone',[[x,sill-.094],[x,y]],.096,.108,inner,9)
    relief('stone',[[x,sill-.191],[x,y-.04]],.19,.053,ash,7)
    relief('stone',[[x,sill-.233],[x,y-.123]],.232,.016,light,5)
  }
  for(const offset of columns){
    const x=offset*step,inside=Math.abs(offset)<1
    const bar=y=>relief('iron',[[x-.405,sill+y],[x+.405,sill+y]],.052,.023,lead,6)
    for(let j=1;j<=(inside?6:5);j++)bar(pitch*j)
    for(const l of [10.218,11.442,12.659,13.88,15.101,16.323,17.544,18.768])
      if(!inside||l>10.22)bar(l)
    middle(f,x,inside)
    const y=sill+(inside?18.758:19.498)
    fillet(f,x,y,.428,inside?.947:.717)
    for(const sign of [-1,1]){
      const p=x+sign*.197
      relief('stone',lancet(p,y+.057,.179,.341),.097,.024,ash,5)
    }
    quatrefoil(f,x,y+.431,.118)
  }
  rose(f)
}
