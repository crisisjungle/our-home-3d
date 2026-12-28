// Municipal belfry, no. 556, survey 77005. Local X is the outward
// observer's right, Z is the signed distance from the vertical axis.
// Levels in the belfry refer to the Vltava datum, not to the square.
import {bell,seq,lerp,profile,tau,medallion,wheel,revolve,white,dark,deep,gilt,seam,stone,shade,trim,green} from './moulding.js'
import {course,returns,chamfer} from './returns.js'
import {arched} from './drum.js'
import {glory} from './cap.js'
const {sin,cos,PI,abs}=Math
// Orthogonal sections through the middle of the shutters and the clock
// chamber. Below the parapet the deep chamfers are separated from the
// recessed middle part of each side by a projecting pair of pilasters.
const lower=[[0,4.47],[1.89,4.47],[2.07,4.73],[2.456,4.73],[2.48,5.02],
  [3.193,5.02],[3.259,4.933],[3.35,4.938],[3.43,4.806],[3.472,4.822],[4.169,4.169]]
const upper=[[0,3.22],[1.73,3.22],[1.812,3.374],[2.111,3.384],[2.18,3.524],[3.138,3.526],[3.26,3.41],[3.318,3.318]]
const plain=(g,f,a,b,lo,hi,r,col)=>{
  g.quad(f(a,lo,r),f(b,lo,r),f(b,hi,r),f(a,hi,r),col)
}
function shaft(m,f,x,r,bottom,top,width){
  // Stone corner pilaster with a narrowed shaft and a scrolled capital.
  const shape=[[bottom-.195,1.37],[bottom-.093,1.37],[bottom-.049,1.15],
    [bottom,1.191],[bottom+.074,1],[top-.535,.91],[top-.477,1.13],
    [top-.423,.96],[top-.131,1.36],[top+.027,1.47]]
  m.photo.lathe(f,x,r,shape.map(([y,w])=>[y,w*width,w*width*.876]),white,10,'stone',
    (u,v,i,j)=>[.5+.48*sin(u*tau),1-(shape[j][0]-bottom+.23)/(top-bottom+.27)])
  m.photo.grid(6,3,(u,v)=>f(x+(u-.5)*2.69*width,top+.061-.517*v,r+.996*width-.128*(u-.5)**2),
    0xe9ded4,'cloth',(u,v)=>[.029+.442*u,.239+.578*v])
  for(const d of [-1,1])m.stone.pipe(seq(10,t=>{
    const a=2.011*PI*t,h=.346*width*(1-.85*t)
    return f(x+d*(width*.91+h*cos(a)),top-.124+h*sin(a),r+1.107*width)
  }),.024,stone,4)
}
function base(m,f,i){
  course(m.stone,f,lower,[[41.706,-.069],[41.91,.252],[42.035,.252],[42.17,.151],
    [42.887,.119],[43.131,.011],[43.218,.19],[43.372,.19],[43.454,-.041]],stone)
  course(m.stone,f,lower,[[43.235,-.567],[50.865,-.567]],shade)
  // The lower west and north returns meet the roof of the church.
  // Keep the surveyed intersection instead of duplicating its wall.
  const window={photo:'entry',width:2.81,bottom:43.12,top:50.93,radius:1.124,sill:43.337,
    spring:47.948,rise:1.116,wall:4.55,back:4.114,
    sides:[1.124,1.242,1.486,1.706,1.818,2.04,2.117,2.379,2.802],
    rows:[50.93,50.36,50.205,49.73,49.204,48.22,48.045,47.94,47.86,47.62,47.089,44.1,43.45,43.13],
    relief:(x,y)=>abs(x)<1.82?.025:(abs(x)<2.098?.213:.278)}
  arched(m,f,window)
  for(const d of [-1,1]){
    const p=(x,y,z)=>f(d*x,y,z)
    m.photo.grid(4,3,(u,v)=>p(2.593+u*.723,50.87-v*7.442,4.94),
      white,'stone')
    m.stone.quad(p(2.63,43.406,4.789),p(2.63,50.938,4.789),p(2.611,50.938,4.986),p(2.611,43.406,4.986),stone)
    m.stone.quad(p(3.308,43.311,4.942),p(3.308,50.872,4.942),p(4.19,50.872,4.19),p(4.19,43.311,4.19),stone)
    shaft(m,p,2.352,4.815,43.579,50.28,.262)
    shaft(m,p,3.235,4.886,43.579,50.28,.217)
    m.stone.cornice((x,y,z)=>p(x+1.327,y,z),.301,47.923,4.562,
      [[-.242,.028],[-.103,.056],[-.053,.141],[.043,.158],[.104,.201]],trim)
  }
  const arch=seq(18,t=>f(1.231*cos(PI*t),47.96+1.194*sin(PI*t),4.621))
  m.stone.pipe(arch,.048,shade,5)
  m.stone.pipe(seq(12,t=>f((t-.5)*2.841,50.11+.25*sin(PI*t),4.711)),.085,stone,5)
  if(i!==3){
  // Recessed louvres with central mullion and the iron lintel.
  for(const y of [44.795,46.271,47.889])m.stone.pinch(f(-1.14,y,4.209),f(1.14,y,4.209),.029,.03,dark,4)
  m.stone.pinch(f(0,43.39,4.216),f(0,49.04,4.216),.061,.042,deep,4)
  for(let j=0;j<35;j++){
    const y=43.52+j*.157
    const span=1.124*Math.sqrt(Math.max(0,1-Math.max(0,(y-47.934)/1.117)**2))
    m.stone.quad(f(-span,y+.023,4.127),f(span,y+.023,4.127),f(span,y-.019,4.16),f(-span,y-.019,4.16),0x48443e)
  }
  }
  course(m.stone,f,lower,[[50.221,-.028],[50.253,.081],[50.374,.112],[50.649,.18],
    [50.785,.309],[50.853,.307],[50.919,.431],[51.049,.413],[51.294,.55],[51.441,.654],
    [51.543,.644],[51.601,.528],[51.601,-1.463]],(u,v,i,j)=>[2,7,10].includes(j)?trim:j===5||j===8?shade:stone)
  m.photo.panel(f,0,50.474,51.042,4.953,4.501,0xe3d6c0,'dentil')
}
function gallery(m,f){
  // The railing has two pierced panels in a single opening on each face.
  course(m.stone,f,lower,[[51.568,.126],[51.693,.111],[51.723,.207],[51.872,.126]],shade)
  course(m.stone,f,lower,[[53.148,-.071],[53.233,.114],[53.324,.134],[53.377,.09],
    [53.385,-.247],[53.155,-.241],[53.148,-.068]],stone)
  const front=(x,y)=>f(x,y,4.512+.034*x*x)
  for(const d of [-1,1]){
    m.cut.grid(6,1,(u,v)=>front(d*(.197+u*1.917),53.136-1.246*v),white,'screen')
    for(const y of [51.93,53.045])m.stone.pipe(seq(9,t=>front(d*(.211+t*1.98),y)),.029,deep)
    const anchor=(x,y,z)=>f(d*x,y,z)
    m.photo.panel(anchor,2.762,51.698,53.353,4.952,1.168,white,'stone')
    m.stone.quad(anchor(2.093,51.706,4.612),anchor(2.069,53.28,4.612),anchor(2.218,53.28,4.966),anchor(2.218,51.706,4.966),stone)
    m.stone.quad(anchor(3.31,51.7,4.957),anchor(3.31,53.27,4.957),anchor(4.274,53.27,4.274),anchor(4.274,51.7,4.274),stone)
    m.stone.cornice((x,y,z)=>anchor(x+2.743,y,z),.641,53.269,4.955,
      [[-.104,0],[.001,.187],[.137,.184],[.168,-.404],[.123,-.614]],stone)
  }
  m.photo.panel(f,0,51.715,53.31,4.536,.424,white,'stone')
  m.stone.cornice(f,.234,53.18,4.515,[[-.04,.063],[.03,.127],[.16,.127],[.17,-.321]],stone)
  // The two broad slot windows are not repeated on the north return.
  course(m.stone,f,upper,[[51.32,-.203],[54.73,-.102]],stone)
}
function bells(m,f,i){
  course(m.stone,f,upper,[[53.301,.039],[54.447,.026],[54.581,.123],[54.623,.177],[54.726,-.035],
    [56.442,.012],[56.527,.169],[56.685,.168],[56.748,.064]],stone)
  if(i===0||i===1){
    plain(m.stone,f,-.422,.422,53.68,54.592,3.37,shade)
    plain(m.stone,f,-.346,.346,53.77,54.491,3.398,0x2c3033)
    for(const x of [-.124,.124])plain(m.stone,f,x-.014,x+.014,53.772,54.478,3.407,shade)
    plain(m.stone,f,-.337,.337,54.011,54.054,3.407,shade)
  }
  arched(m,f,{photo:'arch',width:2.91,bottom:56.42,top:63.73,
    radius:1.157,sill:56.788,spring:61.116,rise:1.135,wall:3.171,back:2.744,
    sides:[1.157,1.24,1.406,1.783,1.82,2.11,2.167,2.82,2.91],
    rows:[63.73,63.32,62.94,62.46,61.42,61.11,61.,60.86,60.14,57.28,56.95,56.75,56.42],
    relief:(x,y)=>abs(x)<1.84?.014:abs(x)<2.18?.207:.342})
  for(const d of [-1,1]){
    const p=(x,y,z)=>f(d*x,y,z)
    m.stone.quad(p(2.88,56.67,3.489),p(2.88,63.727,3.489),p(3.305,63.727,3.305),p(3.305,56.67,3.305),stone)
    for(const x of [2.113,3.053])shaft(m,p,x,3.494,56.839,63.12,.244)
    m.stone.cornice((x,y,z)=>p(x+1.274,y,z),.208,61.094,3.229,[[-.142,0],[-.07,.128],[.048,.141],[.105,.04]],stone)
  }
  m.stone.pipe(seq(24,t=>f(1.218*cos(t*PI),61.101+1.216*sin(t*PI),3.198)),.031,shade)
  for(const x of [-.723,0,.723])plain(m.stone,f,x-.026,x+.026,56.803,61.088,2.786,dark)
  for(const y of [58.187,59.65,61.063])plain(m.stone,f,-1.146,1.146,y-.029,y+.028,2.793,dark)
  course(m.stone,f,upper,[[63.024,.014],[63.101,.141],[63.203,.161],[63.568,.141],
    [63.685,.262],[63.742,.223],[63.952,.378],[64.113,.415],[64.192,.303],[64.198,-.19]],stone)
}
export function belfry(m){
  for(let i=0;i<4;i++){
    const f=bell(i)
    base(m,f,i)
    gallery(m,f)
    bells(m,f,i)
    dial(m,f)
    hood(m,f)
    chamfer(m,i)
  }
  returns(m)
  crest(m)
  glory(m,true)
}

function dial(m,f){
  // The four sets of moving hands live in pointers.js, outside the
  // fixed masonry and its baked occlusion. Leave the fulcrum here.
  const z=3.426,y=66.232,a=1.603
  course(m.stone,f,upper,[[63.753,-.534],[68.421,-.522],[68.425,-1.032]],shade)
  m.photo.panel(f,0,63.812,68.369,3.24,6.466,0xdfd4c8,'clocks')
  for(const sign of [-1,1]){
    const p=(x,h,d)=>f(sign*x,h,d)
    m.stone.quad(p(3.198,63.87,3.231),p(3.198,68.374,3.231),p(3.29,68.374,3.29),p(3.29,63.87,3.29),stone)
    const rim=[[.0,64.06],[.506,64.116],[1.055,64.304],[1.488,64.514],
      [2.313,64.494],[2.587,64.584],[2.887,64.873],[3.145,65.305],[3.292,65.531],
      [3.542,65.677],[3.758,65.629],[3.84,65.537]]
    for(const [dy,hue,r] of [[-.26,shade,.071],[-.118,stone,.073],[0,trim,.075]]){
      m.stone.pipe(rim.map(([x,t])=>p(x,t+dy,3.503+dy*.48)),r,hue,5)
    }
    m.stone.pipe(seq(12,t=>p(1.493+1.873*t,64.259+.03*t,3.408)),.051,stone,5)
    m.stone.pipe(seq(15,t=>p(1.978+.235*cos(t*2.1*PI+.8),66.004+1.107*cos(PI*t),3.31)),.026,stone,4)
    for(const y of [65.92,66.527,67.137,67.742])m.stone.pinch(p(2.799,y,3.259),p(3.227,y,3.259),.013,.012,shade)
    m.stone.cornice((x,y,z)=>p(x+2.718,y,z),.646,68.255,3.282,
      [[-.14,-.051],[-.101,.06],[.029,.113],[.064,.196],[.157,.19],[.159,-.365]],shade)
  }
  medallion(m.stone,f,0,y,z,1,1,[[2.101,-.283],[1.986,-.134],[1.891,-.116],[1.793,-.067],[1.762,.029],[1.721,.013],[1.697,.085],[1.655,.088],[a,.054],[a,-.012]],(u,v,i,j)=>[shade,stone,shade,stone,trim,shade,stone,trim,shade,deep][j],64)
  wheel(m.photo,f,0,y,z+.03,a+.014,a+.014,white,'dial',72)
  medallion(m.gold,f,0,y,z+.145,.108,.108,[[1,-.061],[1,.027],[.04,.051]],gilt,14)
  for(const [e,hue,h] of [[2.104,stone,3.355],[2.17,trim,3.313]]){
    m.stone.pipe(seq(23,t=>f(e*sin((t-.5)*2.011),y+e*cos((t-.5)*2.011),h)),.055,hue,6)
  }
  for(const d of [-1,1]){
    m.stone.pipe(seq(12,t=>{
      const a=t*tau*1.067+.031,r=.183-.155*t
      return f(d*(1.634+r*cos(a)),67.398-r*sin(a),3.391)
    }),.048,stone)
  }
}
function finial(m,f){
  // Stone vase and its pierced metal star on each of the four corners.
  m.stone.lathe(f,0,4.262,[[68.218,.293],[68.561,.447],[68.684,.325],[68.825,.312],
    [68.988,.385],[69.298,.231],[69.384,.273],[69.467,.167],[69.733,.116],[69.884,.193],
    [70.09,.206],[70.174,.117],[70.234,.136],[70.307,.039]],shade,9)
  m.copper.pinch(f(0,70.1,4.262),f(0,71.077,4.262),.025,.022,seam,5)
  const p=(a,r)=>f(cos(a)*r,70.728+sin(a)*r,4.262)
  medallion(m.copper,f,0,70.728,4.262,.187,.198,[[1,-.041],[1,.015],[.656,.034]],green,12)
  for(let i=0;i<8;i++)m.copper.tri(p(i*PI/4-.31,.166),p(i*PI/4,.347),p(i*PI/4+.31,.166),green)
}
const roofShape=[[68.27,3.077,2.17],[68.472,3.163,2.18],[68.594,3.16,2.17],
  [68.68,3.031,2.161],[68.87,3.06,2.113],[69.476,2.957,2.084],[70.97,2.698,1.987],
  [72.245,2.643,1.871],[72.689,2.972,2.079],[72.807,3.044,2.17],[72.953,2.844,2.024],
  [73.309,2.511,1.817],[73.641,2.251,1.511],[74.086,1.913,1.358],[74.595,1.616,1.149],
  [75.059,1.432,.924],[75.851,1.25,.83],[76.611,1.155,.762],[77.235,1.154,.757],
  [77.547,1.237,.843],[77.805,1.335,.912],[77.942,1.441,.98],[78.083,1.392,.924]]
function hood(m,f){
  // Faceted square, chamfered corners. At each height the fold closes
  // onto the adjacent face at x=z=(apothem+half-width)/2.
  for(const sign of [-1,1]){
    const p=(r,w,t,y,d=0)=>{
      const a=lerp(w,(w+r)*.5,t),b=lerp(r,(w+r)*.5,t)
      return f(sign*a,y,b+d)
    }
    m.photo.grid(3,roofShape.length-1,(u,v,i,j)=>{
      const [y,r,w]=roofShape[j]
      return p(r,w,u,y)
    },0xbdcec9,'copper',(u,v)=>[u,1-v])
    m.copper.pipe(roofShape.map(([y,r,w])=>p(r,w,0,y,.023)),.036,seam,5)
    for(const [t,a,b] of [[.52,10,22],[.79,5,10]]){
      m.copper.pipe(roofShape.slice(a,b+1).map(([y,r,w])=>f(sign*t*w,y,r+.026)),.016,seam,4)
    }
  }
  for(const [a,b] of [[0,4],[4,8],[8,11],[11,16],[16,22]]){
    m.photo.grid(10,b-a,(u,v,i,j)=>{
      const [y,r,w]=roofShape[j+a]
      return f(w*(2*u-1),y,r)
    },(u,v,i,j)=>j+a<9?0x9eb7b3:0xd8e5db,'copper',(u,v)=>[u,1-v])
  }
  for(const j of [1,3,5,8,9,10,12,16,19,21]){
    const [y,z,r]=roofShape[j]
    const t=(z+r)*.5
    m.copper.pipe([f(-t,y,t),f(-r,y,z+.021),f(r,y,z+.021),f(t,y,t)],j===1||j===9?.058:.022,seam)
  }
  const h=70.58
  m.photo.grid(16,9,(u,v)=>{
    const x=(u-.5)*2.81,y=h+1.51-3.03*v
    const r=Math.hypot(x,(y-h)*.97)
    return f(x,y,profile(roofShape,y)+.046+.442*Math.max(0,1-(r/1.43)**1.75))
  },white,'vane',(u,v)=>[.067+.87*u,.086+.787*v])
  const arc=[]
  for(let i=0;i<=44;i++){
    const a=tau*i/44,r=1.079+.191*cos(4*a)
    arc.push(f(cos(a)*r,h+r*sin(a),3.152-.154*sin(a)))
  }
  m.copper.pipe(arc,.061,seam,7)
  for(const i of [-1,1]){
    m.copper.pipe(seq(11,t=>f(i*.429*sin(t*PI*.61),70.693+.989*t,3.372-.119*t)),.049,deep)
  }
  const surf=(x,y,z)=>f(x,y,z-(y-75.78)*.134)
  medallion(m.copper,surf,0,75.78,1.338,.541,.363,[[1,0],[1.077,.035],[.834,.085],[.76,.051],[.041,.04]],(u,v,i,j)=>j<3?seam:green,28)
}
function crest(m){
  const f=bell(0)
  for(let i=0;i<4;i++)finial(m,bell(i+.5))
  const lip=[[77.878,1.041],[78.054,1.343],[78.225,1.277],[78.363,1.138],
    [78.457,1.206],[78.754,1.206],[78.994,.986],[79.257,.664],[79.503,.559],
    [79.654,.687],[79.745,.629],[79.91,.73],[80.051,.654],[80.164,.536],[80.507,.483]]
  m.copper.lathe(f,0,0,lip,0x577769,32)
  for(let i=0;i<12;i++){
    const a=bell(i/3)
    m.copper.pipe(lip.map(([h,r])=>a(0,h,r)),.031,seam,4)
    m.copper.lathe(a,0,.491,[[79.83,.107],[80.156,.169],[80.341,.1],[80.479,.02]],green,6)
  }
}
