import {mix,lerp,frame,TAU} from '../vitus/mesh.js'
import {tone,patch,uv} from './mapping.js'
import {pitch} from './mansard.js'

// Ridge chainage starts at the northern hip. The courtyard is at -D
// here, the square at +D. Coordinates and sizes come from the 2023 DSM
// and fold profiles. See kinsky_roof.py for the independent K36 checks.
const crest=frame([726.95,-172.72],[732.62,-152.64])
const vents=[
  [2.75,4.92,30.042,1.613,2.53],[11.27,5.217,30.051,1.60,2.68],[19.615,5.139,30.012,1.561,2.58],
  [2.571,-5.412,29.891,1.57,2.79],[10.981,-5.445,29.83,1.59,2.77],[19.535,-5.49,29.915,1.58,2.75],
]
const stackData=[
  [727.911,33.45,-174.582,-12.53,3.172,1.414,4],
  [730.927,33.21,-164.158,80.54,1.96,1.23,2],
  [731.934,33.15,-160.861,72.90,2.406,1.229,3],
  [735.072,33.00,-150.504,-18.44,2.252,1.442,3],
]

function onRoof(point,rise=.015){
  const [x,,z]=point
  return [x,pitch(x,z)+rise,z]
}

// The vertical face has a two-light sash. On the courtyard side the
// sloping covers are measured but the sashes are obscured from K36.
function vent(b,[u,d,y,width,length]){
  const sign=Math.sign(d),half=(width-.292)/2
  const at=(x,h,v=0)=>crest(u+x*sign,h,d+sign*v)
  // Each hood meets a slightly different triangle. Meet the roof
  // along the entire rear edge, so the side flashing cannot poke
  // through the tiles a few centimetres further up the pitch.
  const top=(t,x=0)=>mix(y,onRoof(at(x,0,-length),.016)[1],t)
  const front=-.173
  const face=(x,h)=>at(x,h,front)
  const base=(x,t,e=0)=>onRoof(at(x,0,mix(front,-length,t)),e)
  for(const side of [-1,1]){
    const x=side*half
    b.grid('metal',7,1,(s,t)=>lerp(base(x,s,-.06),at(x,top(s,x),mix(front,-length,s)),t),null,.47)
    b.grid('metal',8,1,(s,t)=>base(x+.108*side*t,s,.056-.033*t),null,.84)
    b.line('metal',face(x,y-.029),at(x,top(1,x)-.034,-length),.043,5,.81)
    b.line('metal',base(x,0),face(x,y),.034,5,.79)
  }
  b.grid('metal',4,1,(s,t)=>lerp(base(mix(-half,half,s),0,-.15),face(mix(-half,half,s),y),t),null,.65)
  b.grid('metal',4,1,(s,t)=>lerp(base(mix(-half,half,s),1,-.15),at(mix(-half,half,s),top(1,mix(-half,half,s)),-length),t),null,.68)
  // A narrow zinc apron follows the actual slope under the window.
  b.grid('metal',9,1,(s,t)=>onRoof(at(mix(-half,half,s),0,mix(front,.17,t)),.055-.035*t),null,.801)
  for(let i=0;i<5;i++){
    const x=mix(-half+.086,half-.086,i/4)
    b.line('metal',onRoof(at(x,0,front),.063),onRoof(at(x,0,.163),.041),.018,5,.92)
  }
  const opening=(x,h,e=0)=>at(x,h,front+.014+e)
  const sill=Math.max(y-.984,base(0,0)[1]+.015)
  const hi=y-.228,r=.345
  if(sign>0){
    b.grid('ornament',3,2,(s,t)=>opening(mix(-half,half,s),mix(sill-.042,y-.029,t)),
      patch('ventSide'),tone(.728,.146,.071))
  }else{
    b.prism('bronze',opening,-r,r,sill,hi,0,.005,.686)
  }
  if(sign<0){
    for(const x of [-r,0,r])b.line('sash',opening(x,sill,.027),opening(x,hi,.027),.016,5,.664)
    for(const h of [sill,hi])b.line('sash',opening(-r,h,.026),opening(r,h,.026),.016,5,.68)
  }
  // The front of each eight-tile hood is visibly scalloped in K120.
  const cover=(s,t)=>{
    const x=(s-.5)*width
    return at(x,top(t,x)+.018+.03*Math.cos(TAU*8*s),-length*t)
  }
  b.grid('tiles',40,6,cover,(s,t)=>[s*8/18,t*length/(12*.3633)],tone(.814,0,.115))
  b.grid('tileEnd',40,1,(s,t)=>lerp(cover(s,0),at((s-.5)*width,y-.077),t),null,.74)
  for(const s of [0,1])b.line('tileEnd',cover(s,0),cover(s,1),.036,5,.881)
  b.line('zinc',cover(0,1),cover(1,1),.036,6,.788)
}

function stack(b,index,[x,y,z,degrees,width,depth,n]){
  const a=degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
  const at=(u,h,v)=>[x+u*c-v*s,h,z+u*s+v*c]
  const w=width/2,d=depth/2
  const h=y-(index===0||index===3?.464:.37)
  const u=w-.157,v=d-.139
  const foot=[[-u,-v],[u,-v],[u,v],[-u,v]]
  const walls=foot.map(([r,t])=>onRoof(at(r,0,t)))
  const low=Math.min(...walls.map(p=>p[1]))-.12
  for(let i=0;i<4;i++){
    const [r,t]=foot[i],[g,k]=foot[(i+1)%4]
    const south=index===3&&i===2
    const face=(a,height,e=0)=>at(mix(r,g,a)*(1+e/u),height,mix(t,k,a)*(1+e/v))
    b.grid('ornament',2,1,(p,q)=>face(p,mix(low,h+.03,q)),
      (p,q)=>uv(south?'southernStack':'limewash',i===2?1-p:p,1-q),tone(.938,0,.097))
    // The apron has both a vertical and a sloping leg. Neither extends
    // into the air at the transition between main slope and hip.
    b.grid('metal',8,1,(p,q)=>onRoof(face(p,0,.009),mix(.022,.126,q)),null,.68)
    b.grid('metal',8,1,(p,q)=>onRoof(face(p,0,.013+q*.169),mix(.057,.019,q)),null,.81)
    b.grid('ornament',2,2,(p,q)=>face(p,mix(h,y-.052,q),.014+.128*q),patch('clayStack'),tone(.853,0,.089))
  }
  // Real open throats: narrow pale partitions and dark interior walls,
  // not a dark rectangle laid across the entire chimney crown.
  const top=y-.072,edge=.114,spacing=(width-2*edge)/n
  for(const side of [-1,1]){
    const a=side<0?-d:d-edge
    b.prism('tileEnd',at,-w,w,top-.048,y,a,a+edge,.995)
    b.prism('cream',at,-w+.033,w-.033,y-.036,y+.006,a+.026,a+edge-.01,.891)
    b.prism('metal',at,-u-.012,u+.012,h-.044,h-.007,side*v-.029,side*v+.029,.719)
  }
  b.prism('tileEnd',at,-w,-w+edge,top,y,-d+edge,d-edge,.91)
  b.prism('tileEnd',at,w-edge,w,top,y,-d+edge,d-edge,.91)
  const z0=-d+edge,z1=d-edge
  for(let i=0;i<n;i++){
    const a=-w+edge+spacing*i
    const r=a+spacing-.081
    b.prism('bronze',at,a,r,top-.194,top-.18,z0,z1,.46)
    for(const z of [z0,z1]){
      b.face('bronze',at(a,top-.19,z),at(r,top-.19,z),at(r,top+.033,z),at(a,top+.033,z),.63)
    }
    for(const x of [a,r]){
      b.face('bronze',at(x,top-.19,z0),at(x,top-.19,z1),at(x,top+.046,z1),at(x,top+.046,z0),.69)
    }
    b.prism('cream',at,r,r+.081,top-.024,y-.012,z0,z1,.86)
  }
}

function hatch(b,u,v,width,depth){
  const at=(p,q,h)=>onRoof(crest(u+width*(p-.5),0,v+depth*(q-.5)),h)
  b.grid('metal',1,1,(p,q)=>at(p,q,.064),null,.688)
  for(let i=0;i<4;i++){
    const edge=(s,h)=>i%2?at(s,i<2?0:1,h):at(i<2?0:1,s,h)
    b.grid('metal',1,1,(s,t)=>edge(s,t*.081),null,.97)
    b.line('sash',edge(0,.081),edge(1,.081),.029,5,.533)
  }
}

export function fixtures(b){
  vents.forEach(v=>vent(b,v))
  stackData.forEach((v,i)=>stack(b,i,v))
  hatch(b,10.98,-.838,.557,.478)
  hatch(b,23.46,-6.167,.687,.743)
}
