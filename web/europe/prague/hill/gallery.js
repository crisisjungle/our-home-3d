import {frame,mix} from '../vitus/mesh.js'
import {sand,cream,iron,zinc,drain} from './plate.js'

// A24, with A27 as a reverse check. The west edge of the ironwork is
// higher than the east edge. Keeping the gallery horizontal moves the
// far end by 13–14 pixels and clips the bases of the two distant bays.
const floor=u=>73.553-.01357*u
const p=(f,x,y,d)=>f(x,floor(x)+y,d)
function promenade(b,s,f){
  const a=1.491,c=42.232,t=2.197
  const at=(u,v,d)=>p(f,u,v,d)
  const sill=(u,v,z)=>b.line('work',at(a,v,z),at(c,v,z),u,6,iron)
  b.face('work',at(a,0,.481),at(a,0,2.295),at(c,0,2.295),at(c,0,.481),[.415,.372,.321])
  b.face('work',at(a,-.225,.482),at(a,-.225,2.295),at(c,-.225,2.295),at(c,-.225,.482),[.131,.081,.053])
  for(const u of [a,c])b.face('work',at(u,-.225,.481),at(u,-.225,2.295),at(u,0,2.295),at(u,0,.481),sand)
  for(let i=0;i<35;i++){
    const start=mix(a,c,i/35),end=mix(a,c,(i+1)/35)
    s.place('railing',[at(start,0,2.298),at(end,0,2.298),at(end,-.225,2.298),at(start,-.225,2.298)],.863)
    const x=(start+end)*.5,r=.17
    const pts=[[.427,-.723],[.997,-.671],[1.551,-.541],[1.774,-.441],[1.795,-.38],[2.081,-.331],[2.134,-.223],[.461,-.214]]
    for(const dir of [-1,1]){
      const line=i=>at(x+dir*r,pts[i][1],pts[i][0])
      for(let j=2;j<pts.length;j++)b.face('work',line(pts.length-1),line(j-2),line(j-1),null,[.176,.132,.097])
    }
    for(let j=1;j<pts.length;j++){
      const [d,y]=pts[j-1],[e,h]=pts[j]
      s.place('support',[at(x-r,h,e),at(x+r,h,e),at(x+r,y,d),at(x-r,y,d)],j===5?1:.613)
    }
  }
  const n=314
  for(let i=0;i<=n;i++){
    const x=mix(a,c,i/n),h=floor(x)
    const r=i%10?.015:.027
    b.prism('work',f,x-r,x+r,h+.021,h+1.115,t-.02,t+.02,iron)
    if(i%10===0){
      b.rail('work',[at(x,.727,t),at(x,.174,2.398),at(x,-.083,2.454),at(x,-.129,2.428),at(x,-.129,2.272)],.022,6,iron)
      b.line('work',at(x,.718,t-.021),at(x,.718,t+.061),.046,6,zinc)
    }
  }
  sill(.031,.093,t)
  sill(.041,1.072,t)
  b.face('work',at(a,1.085,t+.054),at(a,1.173,t+.054),at(c,1.173,t+.054),at(c,1.085,t+.054),[.197,.158,.131])
  b.face('work',at(a,1.174,t-.068),at(a,1.174,t+.056),at(c,1.174,t+.056),at(c,1.174,t-.068),[.285,.264,.247])
  b.face('work',at(a,1.085,t-.068),at(a,1.173,t-.068),at(c,1.173,t-.068),at(c,1.085,t-.068),[.142,.101,.083])
  for(const x of [a,c]){
    for(let j=0;j<=12;j++){
      const z=mix(.62,t,j/12)
      b.prism('work',f,x-.02,x+.02,floor(x),floor(x)+1.134,z-.017,z+.017,iron)
    }
    b.prism('work',f,x-.056,x+.056,floor(x)+1.085,floor(x)+1.173,.6,t+.057,zinc)
  }
}

function hip(b,s,f){
  const a=8.406,c=15.647,h=70.978,peak=72.614
  const x=10.401,y=13.785
  const points=[[a,h,3.826],[c,h,3.826],[c,h,1.544],[a,h,1.544],[x,peak,2.063],[y,peak,2.063]]
  const xyz=points.map(p=>f(...p))
  for(const [face,side]of [[[0,1,5,4],0],[[1,2,5,null],1],[[3,0,4,null],-1],[[2,3,4,5],0]]){
    const uv=face.map(i=>{
      if(i==null)return [0,0]
      const [u,v,d]=points[i]
      return [side?d/3.402:u/3.402,Math.hypot(v-peak,side?1.908*(v-peak)/(h-peak):d-2.063)/1.376]
    })
    b.face('old',...face.map(i=>i==null?null:xyz[i]),[.879,.746,.66],uv)
  }
  for(const [i,j]of [[0,1],[1,2],[3,0],[0,4],[1,5],[4,5],[2,5],[3,4]]){
    b.line('work',xyz[i],xyz[j],.069,7,i<3&&j<3?zinc:[.252,.11,.056])
  }
  b.face('work',xyz[0],xyz[1],xyz[2],xyz[3],sand)
  b.prism('work',f,a+.148,c-.167,55.24,h-.013,.493,3.586,cream)
  const side=frame(f.plan(c-.167,3.577),f.plan(c-.167,.512))
  s.tile('stucco',side,0,side.w,55.25,h-.015,.012,2.126,2.317,[.797,.743,.71])
  s.tile('stucco',f,a+.149,c-.172,55.25,h-.014,3.601,2.239,2.38,.977)
  sideoverlay(b,side)
  drain(b,side,1.84,.076,71.042,56.55,.29)
}
function sideoverlay(b,side){
  const y=67.983,h=66.855
  b.prism('work',side,1.16,1.682,h,y,.01,.036,[.029,.019,.016])
  b.prism('work',side,1.395,1.428,h,y,.036,.065,[.181,.129,.079])
  for(const g of [h,h+.689,y])b.prism('work',side,1.137,1.701,g-.038,g,.021,.073,[.173,.119,.08])
  const x=1.342,r=.428,t=63.309
  b.panel('work',side,x-r,x+r,60.81,t,.026,[.028,.018,.013])
  for(let i=0;i<10;i++){
    const p=j=>side(x+r*Math.cos(j*Math.PI/10),t+r*Math.sin(j*Math.PI/10),.026)
    b.face('work',side(x,t,.026),p(i+1),p(i),null,[.028,.018,.013])
  }
  for(let i=0;i<10;i++)b.prism('work',side,0,i%2?.284:.497,64.14+.354*i,64.473+.354*i,.003,.041,
    i%3===1?[.432,.334,.236]:[.523,.411,.311])
}

function lean(b,s,f) {
  const a=26.424,c=30.62,h=70.964
  const p=f(a,72.398,2.346),q=f(c,72.398,2.474),r=f(c,h,4.379),v=f(a,h,4.213)
  const l=(c-a)/3.402,t=Math.hypot(1.902,72.398-h)/1.376
  b.face('old',p,q,r,v,[.886,.782,.702],[[0,0],[l,0],[l,t],[0,t]])
  for(const [x,y]of [[p,q],[p,v],[q,r],[r,v]]){
    b.line('work',x,y,.053,6,iron)
  }
  const u1=a+.145,u2=c-.139
  b.prism('work',f,u1,u2,55.078,h,.403,4.025,cream)
  s.tile('stucco',f,u1,u2,55.099,h,4.037,2.227,2.011,.93)
  s.tile('masonry',f,u1,u1+.416,57.49,69.493,4.051,2.282,2.342,.732)
  const side=frame(f.plan(u2,4.025),f.plan(u2,.584))
  s.tile('stucco',side,0,side.w,55.074,h,.013,2.309,2.038,.732)
  s.place('stucco',[side(0,h,.016),side(2.137,h,.016),side(2.137,72.245,.016),side(1.863,72.188,.016)],.732)
  for(const [x,d]of [[a,u1],[c,u2]]){
    b.face('work',f(d,h,4.086),f(d,72.259,2.307),f(d,72.478,.468),f(d,h,.468),cream)
    const top=x===a?p:q,foot=x===a?v:r
    b.face('work',top,foot,f(x,h-.115,x===a?4.213:4.379),f(x,72.247,x===a?2.346:2.474),iron)
  }
  b.face('work',v,r,f(c,h-.128,4.379),f(a,h-.128,4.213),iron)
  b.face('work',p,q,f(c,72.487,1.93),f(a,72.487,1.79),zinc)
  b.prism('work',f,a-.018,c+.026,70.949,72.74,.491,2.012,[.506,.435,.346])
  const returnWall=frame(f.plan(c+.027,2.018),f.plan(c+.027,.472))
  s.tile('stucco',returnWall,0,returnWall.w,70.937,72.754,.013,2.31,2.11,.72)
  drain(b,side,-.119,.077,h+.005,56.238,.776)
}

function bracket(b,s,f){
  // Short stone shelf and the two posts under the gallery beside the
  // brickwork. The soffit carries a shallow segmental arch in A24.
  const a=31.29,c=34.042
  s.tile('soffit',f,31.19,40.61,68.307,73.084,1.119,.78,.819,.854)
  s.tile('rubble',f,31.24,40.61,65.98,69.729,1.774,2.348,4.119,.779)
  s.tile('rubble',f,31.24,33.198,69.728,70.886,1.693,2.348,4.119,.717)
  for(let i=0;i<14;i++){
    const pt=(j,outer)=>{
      const e=Math.max(0,(j-9)/5)
      const z=outer?2.591-.317*e:1.092+.451*e
      return f(mix(a,c,j/14)-(outer?0:.476*e),70.341+.293*Math.sin(Math.PI*j/14),z)
    }
    const A=pt(i,true),B=pt(i+1,true),C=pt(i+1,false),D=pt(i,false)
    const end=x=>[x[0],70.817,x[2]]
    b.face('work',A,B,C,D,[.156,.115,.082])
    const u=i/14,v=(i+1)/14
    s.place('shelf',[end(A),end(B),B,A],.911,[[u,0],[v,0],[v,1],[u,1]])
    s.place('trim',[end(A),end(B),end(C),end(D)],.847,[[u,0],[v,0],[v,1],[u,1]])
    if(!i)b.face('work',A,D,end(D),end(A),sand)
    if(i===13)s.place('shelf',[end(C),end(B),B,C],.521)
  }
  for(const x of [32.337,33.502]){
    b.prism('work',f,x-.086,x+.086,70.812,71.964,1.572,1.781,sand)
    s.area('jamb',f,x-.086,x+.086,70.894,71.91,1.784,.948)
    for(const y of [70.814,71.867])b.prism('work',f,x-.131,x+.131,y,y+.118,1.529,1.826,[.511,.443,.364])
    for(const [r,lo,hi,d]of [[.155,71.955,72.269,1.868],[.181,72.251,72.641,1.967]]){
      b.prism('work',f,x-r,x+r,lo,hi,1.091,d,[.196,.153,.109])
      s.area('support',f,x-r,x+r,lo,hi,d+.002,.657)
      s.place('support',[f(x+r+.001,hi,d),f(x+r+.001,hi,1.09),
        f(x+r+.001,lo,1.09),f(x+r+.001,lo,d)],.619)
    }
  }
  s.area('ferrata',f,33.414,35.76,68.724,71.291,1.127,.529)
  for(let j=0;j<11;j++){
    const x=mix(33.437,35.784,j/10)
    b.line('work',f(x,68.711,1.171),f(x,71.382,1.171),.016,6,iron)
  }
  for(let j=0;j<8;j++){
    const y=mix(68.739,71.265,j/7)
    b.line('work',f(33.391,y,1.187),f(35.857,y,1.187),.014,5,iron)
  }
}

export function gallery(b,s,f){
  promenade(b,s,f)
  // The high back edge of the digital terrain is triangulated below
  // the former solid gallery. Close the measured masonry plinth over
  // that edge. No floor offsets or changes to the city DEM.
  b.prism('work',f,8.446,42.247,55.025,69.675,.482,1.75,cream)
  s.tile('stucco',f,.082,8.466,55.026,69.686,.528,4.246,4.947,[.663,.581,.49])
  s.tile('stucco',f,8.438,42.254,55.026,69.726,1.761,3.212,3.744,[.643,.546,.471])
  s.tile('sgraffito',f,15.083,26.832,68.864,72.83,1.768,1.569,1.576,.873)
  s.tile('sgraffito',f,.059,33.36,68.864,73.432,.564,1.569,1.576,.846)
  s.area('window',f,21.478,22.63,69.748,72.096,1.781,.783)
  b.prism('work',f,31.184,42.24,55.036,73.044,.47,1.109,[.447,.334,.217])
  hip(b,s,f)
  lean(b,s,f)
  bracket(b,s,f)
}
