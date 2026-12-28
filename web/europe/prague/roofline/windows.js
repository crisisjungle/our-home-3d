import {mix,TAU} from '../vitus/mesh.js'
import {shade,tileWidth,tileHeight} from './slopes.js'

const graphite=shade(0x3a3732),flash=shade(0x66584b),rebate=shade(0x241f1c),pane=shade(0x283238)
const cap=shade(0x96442c),zinc=shade(0x87847a),lead=shade(0x554a44)

// Peak positions and front depths taken on the IPR overhead strip. The
// lower line of four dark-framed dormers is individually visible in V29.
// Four much lower openings on the street wing have single pitched tops.
export const windows=[
  ['east',11.675,6.065,27.34,1.52],['east',15.96,6.086,27.29,1.44],
  ['east',21.095,6.108,27.43,1.51],['east',24.19,6.105,27.42,1.51],
  ['north',9.255,4.83,27.36,1.38],
  ['street',6.28,6.24,27.45,1.54],['back',4.31,6.98,27.33,1.54],
  ['street',4.14,2.94,29.27,1.20,true],['street',8.34,3.31,29.19,1.22,true],
  ['back',3.285,3.87,29.12,1.21,true],['back',6.47,3.78,29.08,1.18,true]
]

function dormer(B,s,x,y,hi,width,vent){
  const p=(u,h,d=0)=>s.f(x+u,h,d+y)
  const face=(a,b,c,d,color)=>B.face('trim',a,b,c,d,color)
  const rail=(a,b,r,color,sides=5)=>B.line('trim',a,b,r,sides,color)
  const slab=(l,r,b,t,n,f,color)=>B.prism('trim',p,l,r,b,t,n,f,color)
  const w=width*.5,l=w-.124,top=vent?hi-.045:hi-.321
  const floor=s.surface(x,y),sill=floor+.051
  const depth=(u,H)=>{
    let a=-3.6,b=0
    for(let j=0;j<18;j++){
      const d=(a+b)/2
      if(s.surface(x+u,y+d)>H)a=d
      else b=d
    }
    return (a+b)/2
  }
  const meet=depth(0,hi)
  const slopeEnd=vent?meet-.312:meet
  const back=vent?s.surface(x,y+slopeEnd):hi
  const seat=-.097
  const pitch=vent?.13:.19
  for(const k of [-1,1]){
    const u=k*l,m=depth(u,top),v=k*w
    const foot=s.surface(x+u,y+seat)
    // Box cheeks must end in the incline. Their lower edges descend
    // just below the roof rather than projecting down into the court.
    face(p(u,top,m),p(u,top,seat),p(u,foot-.12,seat),p(u,top-.06,m),graphite)
    const capAt=(h,d)=>p(h,d<-.01&&vent?back:top+.028,d)
    const A=p(0,hi,pitch),D=p(0,back,slopeEnd-.038)
    const C=capAt(v,vent?slopeEnd-.038:depth(v,top)+.005),E=capAt(v,pitch)
    B.face('clay',A,E,C,D,1.05,[[0,0],[0,w/tileHeight],
      [(-depth(v,top)+pitch)/tileWidth,w/tileHeight],[(-slopeEnd+pitch)/tileWidth,0]])
    rail(C,E,.038,lead)
    rail(C,D,.046,flash)
    rail(A,E,.034,graphite)
    if(!vent){
      face(p(0,hi-.029,seat),p(k*l,top,seat),p(0,top,seat),null,graphite)
      rail(p(0,hi-.09,.01),p(k*l,top-.028,.01),.026,flash)
    }
    rail(p(u,top,m),p(u,foot-.012,seat),.046,lead)
    slab(k*l-.045,k*l+.045,sill,top+.006,seat-.03,.012,graphite)
  }
  if(!vent)rail(p(0,hi+.017,pitch+.034),p(0,hi+.017,meet-.079),.063,cap,8)
  slab(-l,l,sill,top,seat-.038,seat-.005,rebate)
  face(p(-l+.083,sill+.072,seat),p(l-.083,sill+.072,seat),
    p(l-.083,top-.083,seat),p(-l+.083,top-.083,seat),pane)
  slab(-l-.06,l+.06,top-.09,top+.02,seat-.04,.023,graphite)
  slab(-l-.049,l+.049,sill-.07,sill+.063,seat-.06,.078,lead)
  rail(p(-l-.06,sill-.014,.084),p(l+.06,sill-.014,.084),.018,zinc)
}

// The small oval receiver is visible on the second opening in both
// 2016 and 2017. This is a date-specific fitting, not part of the masonry.
function receiver(B,s){
  const p=(x,h,z)=>s.f(16.44+x,h,6.33+z)
  B.grid('trim',14,3,(u,v)=>p(.158*Math.cos(TAU*u)*(.01+.99*v),
    26.21+.298*Math.sin(TAU*u)*(.01+.99*v),.211*Math.cos(TAU*u)*v+.03*v*v),
    null,shade(0x636266))
  B.line('trim',p(-.03,26.25,-.35),p(0,26.21,-.01),.027,6,lead)
  B.line('trim',p(.08,25.96,.064),p(-.24,26.02,.24),.015,5,lead)
  B.line('trim',p(-.24,26.02,.24),p(-.194,26.055,.19),.038,7,zinc)
}

// One vertical arch on the roof plane. The arc is measured in horizontal
// run, so the vertical rise comes from the actual roof triangle beneath it.
function lantern(B,s){
  const left=4.708,right=9.39,c=(left+right)*.5,r=(right-left)*.5
  const bottom=4.44,shoulder=2.48,rise=1.909
  const crown=u=>shoulder-rise*Math.sqrt(Math.max(0,1-((u-c)/r)**2))
  const pane=(u,v,h=.13)=>s.pos(u,v,h)
  const at=(u,v)=>pane(mix(left,right,u),mix(crown(mix(left,right,u)),bottom,v))
  const frame=shade(0x787c77),stripe=shade(0xa4a697)
  // Glass, curb, battens and three transverse bars sit at different depths.
  B.grid('glass',36,8,at,null,(u,v)=>[.64+.21*u,.71+.2*u,.83+.1*v])
  const segment=(a,b,r,h,tone,n=8)=>{
    const points=Array.from({length:n+1},(_,j)=>pane(mix(a[0],b[0],j/n),mix(a[1],b[1],j/n),h))
    B.rail('trim',points,r,5,tone)
  }
  const border=Array.from({length:39},(_,i)=>{
    const angle=Math.PI*i/38
    return [c-r*Math.cos(angle),shoulder-rise*Math.sin(angle)]
  })
  border.unshift([left,bottom])
  border.push([right,bottom],[left,bottom])
  for(let i=1;i<border.length;i++){
    const a=border[i-1],b=border[i]
    B.face('trim',pane(...a,-.042),pane(...b,-.042),pane(...b),pane(...a),lead)
  }
  B.rail('trim',border.map(v=>pane(...v,.138)),.076,6,frame)
  for(let i=0;i<=12;i++){
    const u=mix(left+.086,right-.086,i/12)
    segment([u,crown(u)],[u,bottom],.017,.173,stripe)
  }
  for(const [v,thickness] of [[.927,.016],[1.721,.021],[2.433,.023],[3.104,.019],[3.82,.021]]){
    const w=r*Math.sqrt(Math.max(0,1-(Math.min(0,v-shoulder)/rise)**2))
    segment([c-w,v],[c+w,v],thickness,.142,frame)
  }
  for(const v of [1.772,3.123,4.297]){
    const w=r*Math.sqrt(Math.max(0,1-(Math.min(0,v-shoulder)/rise)**2))
    segment([c-w-.03,v],[c+w+.03,v],.028,.239,graphite,11)
    for(const u of [c-w+.04,c,c+w-.04])B.line('trim',pane(u,v),pane(u,v,.245),.022,5,frame)
  }
}

// Four small hatches measured on the roof photograph. Keep the north
// return's foreshortened pane on its own pitch.
function hatch(B,s,u,d,w,l,split){
  const a=u-w/2,b=u+w/2,t=d-l/2,k=d+l/2
  const p=(x,y,h=.105)=>s.pos(x,y,h)
  const corners=[[a,t],[b,t],[b,k],[a,k]]
  B.face('trim',...corners.map(q=>p(...q)),shade(split?0x454d50:0x827f78))
  for(let j=0;j<4;j++){
    const c=corners[j],e=corners[(j+1)%4]
    B.face('trim',p(...c,-.021),p(...e,-.021),p(...e),p(...c),graphite)
    B.line('trim',p(...c),p(...e),.053,6,graphite)
  }
  if(split)B.line('trim',p(u,t,.136),p(u,k,.136),.022,5,graphite)
}

export function glazing(B,slopes){
  for(const [key,...args] of windows)dormer(B,slopes[key],...args)
  receiver(B,slopes.east)
  lantern(B,slopes.east)
  hatch(B,slopes.east,3.013,1.178,.666,.588,false)
  hatch(B,slopes.east,10.284,1.253,.699,.636,true)
  hatch(B,slopes.east,27.803,1.421,.701,.635,true)
  hatch(B,slopes.north,4.46,1.796,.646,.595,true)
}
