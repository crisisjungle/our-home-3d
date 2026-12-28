// Elevations outside the two Portici. Each edge lies on the municipal
// UN_VOL survey. The number and spacing of bays come from the views
// listed in the photo atlas, never from a random street façade generator.
import {IVORY,IRON,BRIGHT,INSIDE,SHOP,TAU,tone,cornice,WASH,VENT} from './stone.js'
import {storeRoof} from './roofs.js'
import {Stone} from '../milan/stone.js'
import {figure} from '../milan/statues.js'

const limestone=0xccb9a4
function balcony(f,a,b,y,col=limestone,depth=.8){
  const rail=col===IRON
  f.block(a,b,y-.145,y,.01,depth,limestone,true)
  f.block(a,b,y+.9,y+1,.02+depth-.15,depth,col,true)
  if(!f.detail)return
  const n=Math.ceil((b-a)/(rail?.16:.29))
  for(let j=0;j<=n;j++){
    const x=a+(b-a)*j/n,r=rail?.018:(j===0||j===n?.139:.054)
    f.block(x-r,x+r,y,y+.91,depth-.091-r,depth-.091+r,col,true)
  }
  for(const x of [a,b]){
    f.block(x-.055,x+.055,y+.9,y+1,.02,depth,col,true)
    f.block(x-.115,x+.115,y-.345,y-.145,.02,depth*.77,tone(limestone,.86))
  }
}

function westGate(f,g){
  const h=26.46,c=28.12,r=2.97,y=6.09
  const area=(x,y)=>[x/f.w,y/h]
  f.opening(0,f.w,-.03,h,c,y,r,.06,-.54,0xffffff,'carminati',area)
  f.arch(c,y,r,r+.138,-.08,.182,limestone)
  for(const d of [-1,1]){
    const u=c+r*d
    f.block(u-.092,u+.092,0,y,.016,.2,limestone)
    f.band(y-.17,.27,.29,.4,limestone,u-.35,u+.35)
  }
  f.band(6.58,.093,.14,.18,limestone,0,c-r-.19)
  f.band(6.58,.093,.14,.18,limestone,c+r+.19,f.w)
  cornice(f,9.36,.23,.216)
  cornice(f,18.28,.31,.31)
  cornice(f,23.28,.68,.43)
  for(const p of [0,4.54,8.89,12.97,17.2,21.34,24.98,31.24,35.99,40.05,44.19,48.23,52.33,56.42]){
    const right=p>56
    const a=Math.max(.01,p-.211),b=p+(right?.65:.228)
    f.block(a,b,10.81,18.04,.024,.208,0xc7b8a8)
    if(f.detail){
      f.block(a,b,18.54,22.71,.03,.179,0xd0bcab)
      for(const y of [10.71,17.88,18.59,22.84])f.band(y-.107,.208,.291,.31,limestone,a-.149,b+.149)
    }
  }
  for(const [a,b] of [[.06,4.62],[8.66,17.39],[21.29,25.74],[26.1,30.71],[31.43,36.18],[39.65,48.6],[52.05,57.28]]){
    balcony(f,a,b,9.68)
  }
  balcony(f,26.33,30.72,18.46)
  const rear=31.65
  const floor=g?.frame(f.base(0),f.base(f.w))
  floor?.floor(c-r,c+r,-rear,.81,.069,'ivory',0xaaa298)
  // These two end blocks span the covered passage, separated by a
  // rectangular open court. Only the end blocks carry a soffit.
  for(const [a,b] of [[-.52,-8.74],[-30.12,-rear]]){
    f.floor(c-r-.16,c+r+.16,b,a,9.16,'coffer',0x716450,INSIDE)
  }
  f.block(c-.041,c+.041,7.43,9.19,-.53,-.425,IRON,true)
  f.block(c-.757,c+.757,5.87,7.47,-.53,-.36,0xffffff,true,'carminatiClock',BRIGHT)
  for(const d of [-1,1]){
    const x=c+d*(r+.15)
    const side=f.child(x,0,x,-rear)
    for(let i=0;i<6;i++){
      const l=i*rear/6,u=(i+1)*rear/6
      side.panel(l,0,u,6.5,.0,'display2',0x9c9890,SHOP)
      side.panel(l,6.5,u,9.22,.0,null,0x86796d)
    }
  }
  if(!f.detail)return
  // The sunken shopfronts have one arch per window. The two smaller
  // rectangular doors flank the giant central opening.
  for(const p of [2.32,6.69,10.97,15.09,19.25,38.04,42.05,46.09,50.07,54.53]){
    f.arch(p,4.56,1.536,1.686,.065,.19,0xb3a292)
    for(const d of [-1,1])f.block(p+d*1.603-.074,p+d*1.603+.074,.12,4.57,.049,.162,0xac9987)
  }
  for(const p of [1.16,7.2,12.68,18.89,24.89,31.25,37.02,42.61,48.72,55.18]){
    f.block(p-.107,p+.107,23.36,h+.085,-.28,.167,limestone,true)
    f.band(h,.19,.29,.694,limestone,p-.261,p+.261)
  }
}

export function carminati(b,g){
  const f=b.frame([-173.23,28.31],[-173.32,-29.08])
  westGate(f,g)
  const bevel=b.frame([-179.08,35.09],[-173.23,28.31])
  bevel.panel(0,0,bevel.w,26.42,.03,'carminatiEnd',0xffffff,BRIGHT)
  for(const y of [6.58,9.36,18.28,23.28])cornice(bevel,y,y===23.28?.63:.227,.33)
  balcony(bevel,.58,bevel.w-.58,9.72)
  balcony(bevel,.68,bevel.w-.89,14.69,IRON)
  const amber=b.frame([-173.32,-29.08],[-173.34,-48.04])
  amber.panel(0,0,amber.w,27.88,.026,'westGold',0xffffff,BRIGHT)
  cornice(amber,24.53,.42,.36)
  balcony(amber,.29,amber.w-.37,20.66,IRON)
  for(const [i,y] of [[0,7.71],[1,12.46],[2,7.71],[2,16.13],[3,12.46],[4,7.71]]){
    balcony(amber,(i+.12)*amber.w/5,(i+.88)*amber.w/5,y)
  }
  // Across Via Torino the block bends towards the north-west. Keep
  // these two parcel edges and the projecting entrance distinct.
  const corner=[-173.39,75.64]
  const main=b.frame([-173.43,96.16],corner)
  const flank=b.frame(corner,[-189.05,69.84])
  const a=main.base(main.w-1.86),v=flank.base(1.86)
  const cap=b.frame(a,v)
  for(const [face,key,count] of [[main,'orefici',5],[flank,'oreficiSide',3]]){
    face.panel(0,0,face.w,28.57,.042,key,0xffffff,BRIGHT)
    for(const y of [9.19,17.93,26.46])cornice(face,y,.41,.46)
    if(face.detail){
      for(let i=0;i<count;i++){
        const x=(i+.5)*face.w/count
        face.arch(x,6.78,1.39,1.5,.037,.21,0xb1a08d)
      }
    }
  }
  cap.block(-.136,cap.w+.136,0,28.57,0,1.46,0xf4eeed,true,'oreficiGate',BRIGHT)
  for(const y of [9.19,17.93,26.46])cornice(cap,y,1.82,.46)
  for(const x of [0,cap.w]){
    cap.pillar(x,1.245,[[28.51,.257],[28.68,.22],[28.92,.3],[29.17,.039]],limestone)
  }
}

// Polygon-contoured photographs of the two reclining figures beside the
// clock. The relief follows the contour of the figure, keeping the sky
// outside of the original photograph out of the atlas projection.
function ornament(f,x,y,w,h,d,name,points){
  const [cx,cy]=[.48,.16]
  for(let i=0;i<points.length;i++){
    const uv=[points[i],points[(i+1)%points.length],[cx,cy]]
    f.q(uv.map(([s,t])=>[x+w*s,y+t*h,d]),name,0xfefefe,BRIGHT,uv)
  }
}
function fabbricaClock(f){
  const c=f.w*.5,r=2.32,y=25.62,wall=0xd5cab9
  f.block(c-2.52,c+2.52,23.29,y,-1.42,.212,wall,true)
  for(let j=0;j<26;j++){
    const p=(k,z)=>[c+2.464*Math.cos(k*Math.PI/26),y+2.464*Math.sin(k*Math.PI/26),z]
    f.q([[c,y,.218],p(j,.218),p(j+1,.218)],null,wall)
    f.q([p(j,.218),p(j,-2.425),p(j+1,-2.425),p(j+1,.218)],null,0x79968c)
  }
  f.arch(c,y,r,r+.17,.186,.491,limestone,28)
  f.arch(c,y,1.723,1.937,.201,.45,limestone,28)
  for(let j=0;j<44;j++){
    const coords=[j*TAU/44,(j+1)*TAU/44].map(t=>[Math.cos(t)*.5+.5,Math.sin(t)*.5+.5])
    coords.push([.5,.5])
    f.q(coords.map(([u,v])=>[c+(u-.5)*3.45,y+(v-.5)*3.45,.476]),'fabbricaClock',0xffffff,BRIGHT,coords)
  }
  f.pillar(c,-.05,[[28.05,.31],[28.19,.4],[28.37,.13],[28.41,.014]],limestone)
  for(const d of [-1,1]){
    const x=c+d*2.36
    f.block(x-.194,x+.194,23.79,25.64,-1.47,.41,wall,true)
    f.block(x-.308,x+.308,25.61,25.79,-1.48,.472,limestone,true)
  }
  ornament(f,c-7.67,24.08,5.12,2.96,.172,'fabbricaLeft',
    [[.04,.084],[.33,.43],[.56,.35],[.66,.48],[.68,.72],[.76,.77],[.87,.684],[.868,.51],[.986,.47],[.996,.01]])
  ornament(f,c+2.52,24.09,5.39,3.09,.173,'fabbricaRight',
    [[.027,.02],[.03,.52],[.13,.6],[.224,.79],[.37,.71],[.429,.54],[.43,.41],[.62,.33],[.87,.25],[.971,.33],[.792,.07],[.94,.018]])
}

function gateArcade(b,g){
  const front=b.frame([182.55,39.22],[221.98,38.34])
  const ret=b.frame([182.49,32.93],[182.55,39.22])
  const floor=g?.frame(front.base(0),front.base(front.w))
  const h=8.77
  floor?.floor(0,front.w,-6.19,.51,.062,'ivory',0xb1aaa3)
  for(const [f,y] of [[ret,25.29],[front,29.48]]){
    const side=f===ret
    const count=side?1:7
    for(let i=0;i<count;i++){
      const a=i*f.w/count,c=(i+1)*f.w/count
      const top=side||!i?25.28:i===count-1?26.78:y
      f.panel(a,h,c,top,.032,'fabbricaWing',0xede6dd,BRIGHT)
      cornice(f,top-.25,.44,.49,IVORY,a,c)
    }
    cornice(f,h,.5,.48)
    if(side){
      f.opening(0,f.w,-.01,h,f.w/2,5.36,1.99,.05,-1.21,0xbfae99)
      continue
    }
    for(let i=0;i<=8;i++){
      const x=1.41+(f.w-2.82)*i/8
      f.pillar(x,-.755,[[0,.899],[.22,.899],[.42,.737],[8.16,.653],[8.41,.782],[8.61,.853],[8.89,.87]],0xb6a798)
      f.block(x-.95,x+.95,8.57,8.82,-1.71,.23,limestone,true)
      if(i<8)f.panel(i*f.w/8,0,(i+1)*f.w/8,h,-5.86,'fabbricaPane',0xa7a09a,SHOP)
    }
    f.floor(0,f.w,-6.24,.06,h,'coffer',0x8f857c,INSIDE)
    f.band(h-.21,.41,.19,.44,limestone)
  }
}

export function fabbrica(b,g){
  const f=b.frame([176.21,-32.74],[176.13,32.98])
  const count=13,w=f.w/count
  for(let j=0;j<count;j++){
    const a=j*w,c=a+w/2
    f.panel(a,8.81,a+w,24.12,.036,j===6?'fabbrica3':j%2?'fabbrica1':'fabbrica2',0xf3f1f1,BRIGHT)
    const gate=Math.abs(j-6)<=1,shop=j<5
    const lower=gate?j===6?'fabbricaGate':'fabbricaBar':shop?'fabbricaShop':'fabbricaPane'
    f.opening(a,a+w,0,8.82,c,5.38,1.481,.06,-.312,0xf6f7f7,lower,
      (x,y)=>[(x-a)/w,y/8.82])
    f.panel(a+.89,.0,a+w-.89,7.05,-.51,lower,0xcbc5c1,gate?BRIGHT:SHOP,[.178,0,.822,.807])
    f.arch(c,5.38,1.495,1.668,.029,.212,0xc7bdae)
    f.band(5.22,.225,.28,.253,limestone,a,a+.943)
    f.band(5.22,.225,.28,.253,limestone,a+w-.943,a+w)
    if(f.detail){
      f.band(6.94,.43,.312,.31,0xdacbb9,c-.175,c+.175)
      f.band(7.06,.15,.391,.25,0xdacbb9,c-.251,c+.251)
      for(let l=0;l<8;l++){
        const x=a+(l+.5)*w/8
        f.block(x-.116,x+.116,22.22,22.66,.18,.63,0xb3a08e)
      }
      for(const d of [-1,1]){
        const x=c+1.002*d
        f.block(x-.052,x+.052,10.13,13.41,.03,.218,IVORY)
      }
    }
  }
  for(let i=0;i<=count;i++){
    const x=i===0?.447:i===count?f.w-.447:i*w
    f.block(x-.719,x+.719,8.78,9.78,-.102,.939,0xcec2b0)
    f.band(9.88,.17,1.038,1.03,0xbbafa0,x-.8,x+.8)
    f.pillar(x,.398,[[9.72,.69],[10,.678],[10.19,.61],[10.38,.552],[17.17,.451],[17.38,.509],
      [17.51,.432],[18.16,.673],[18.34,.749]],0xc5b8a5)
    f.block(x-.727,x+.727,18.28,18.56,-.074,1.03,IVORY,true)
    f.panel(x-.73,17.26,x+.73,18.35,1.047,'fabbricaCarving',0xffffff,BRIGHT)
    if(f.detail&&i<count){
      f.block(x+.6,x+w-.6,9.64,9.737,.075,.51,0xbdae9d)
      for(let j=0;j<11;j++){
        const u=x+.709+(w-1.5)*j/10
        f.block(u-.042,u+.042,8.966,9.689,.293,.438,0xccbfad)
      }
    }
  }
  f.band(0,.32,.17,.148,0x857c72)
  cornice(f,8.79,.766,.428)
  cornice(f,18.76,.75,.356)
  cornice(f,22.49,.841,.54)
  cornice(f,24.08,.28,.194)
  for(const [a,z] of [[[176.13,32.98],[182.49,32.93]],[[182.5,-32.75],[176.21,-32.74]]]){
    const side=b.frame(a,z)
    side.panel(0,0,side.w,8.8,.114,'fabbricaPane',0xffffff,BRIGHT)
    side.panel(0,8.8,side.w,24.09,.114,'fabbrica2',0xffffff,BRIGHT)
    for(const y of [8.78,18.76,22.49,24.08])cornice(side,y,.53,.31)
  }
  fabbricaClock(f)
  gateArcade(b,g)
}

export function archbishop(b){
  const f=b.frame([181.74,59.56],[119.48,60.95])
  f.panel(0,.0,f.w,15.87,.154,'archbishop',0xf5f1ee,BRIGHT)
  f.block(0,f.w,0,.374,-.146,.248,0x766e67)
  cornice(f,15.75,.54,.331,0xae957d)
  for(const x of [9.51,21,33.13,45.24,55.7]){
    f.block(x-.353,x+.353,15.43,17.19,-.971,.05,0xc4bcb2,true)
    f.block(x-.428,x+.428,17.19,17.38,-1.09,.168,0x777068,true)
    if(f.detail)for(const d of [-1,1])f.pillar(x+d*.2,-.46,[[17.29,.126],[17.67,.13],[17.72,.215]],0x776756)
  }
  const p=47.75
  for(const d of [-1,1]){
    const x=p+d*2.02
    f.block(x-.144,x+.144,0,7.28,.071,.462,0x89827c)
  }
  f.block(p-2.37,p+2.37,7.18,7.52,.04,.563,0x8c847b)
  f.block(p-2.67,p+2.67,7.52,7.74,.052,.787,0xa49887)
  if(b.detail){
    for(const x of [10.96,23.1,33.76,42.91,50.82]){
      f.pillar(x,.218,[[0,.056],[15.71,.056]],0x343330,5)
    }
  }
  // Piazza Fontana side. The separate levels and the offsets of the
  // two front edges correspond to two distinct surveyed volumes.
  for(const [a,t,n,h] of [[[219.4,108.5],[216.8,75.5],8,20],[[222.34,76.56],[220.91,58.33],4,19.64]]){
    const east=b.frame(a,t)
    for(let i=0;i<n;i++){
      const u=east.w/n
      east.panel(i*u,0,(i+1)*u,h,.064,n===8&&i===4?'archbishopDoor':i%2?'archbishopA':'archbishopB',0xf5efdf,BRIGHT)
    }
    cornice(east,h-.179,.591,.412)
    east.band(h*.411,.186,.237,.25,limestone)
  }
}

function windowPane(f,c,y,w,h,trim=false){
  const a=c-w/2,b=c+w/2
  if(trim){
    const terra=0x774639
    f.block(a-.29,b+.29,y-.14,y+h+.396,-.032,.181,terra)
    for(const k of [-1,1]){
      const x=c+k*(w/2+.15)
      if(f.detail)for(let i=0;i<7;i++){
        const v=y+.296+i*h/7
        f.block(x-.088,x+.088,v-.212,v+.222,.16,.249,0x94604b)
      }
    }
  }
  const d=trim?.214:.113
  f.block(a,b,y,y+h,.016,d,0x77665b)
  f.panel(a+.108,y+.121,b-.108,y+h-.135,d+.012,'glassPane',0x55656e,BRIGHT)
  if(f.detail){
    f.block(a-.067,b+.067,y-.081,y+.04,.026,d+.12,limestone)
    f.block(c-.028,c+.028,y+.145,y+h-.134,d,d+.042,0x48433b)
  }
}

// Reggiori's Candoglia marble frontage and the five large terracotta
// window surrounds, between Via Santa Radegonda and Via San Raffaele.
export function rinascente(b,g){
  const f=b.frame([63.57,-66.55],[122.77,-66.92])
  const count=11,w=f.w/count,h=10.36,d=5.76
  const marble=0xb6aaa0
  const floor=g?.frame(f.base(0),f.base(f.w))
  f.panel(0,h,f.w,27.325,.08,null,0xe3d9c9,WASH,[0,h,f.w,27.325])
  f.panel(0,27.21,f.w,30.53,-.42,null,0x9b9187,VENT,[0,0,f.w,3.32])
  storeRoof(f)
  f.floor(0,f.w,-d,0,h,'coffer',0x766c60,INSIDE)
  for(let i=0;i<count;i++){
    const x=i*w,c=x+w/2
    f.opening(x,x+w,-.042,h,c,5.92,1.68,.083,-1.09,marble)
    if(i%2)windowPane(f,c,h+.21,2.21,3.86,true)
    // The two upper rows are individually glazed in loggia.js.
    if(b.detail){
      for(const s of [-1,1])f.block(c+s*2.13-.317,c+s*2.13+.317,0,5.93,-1.02,.097,marble)
      f.pillar(c,-2.81,[[9.36,.19],[9.41,.26],[9.54,.085],[10.37,.031]],0x35312f)
      f.pillar(c,-2.81,[[9.19,.028],[9.29,.19],[9.371,.18]],0xdaaf76)
    }
    f.panel(x,0,x+w,h,-d+.07,i%2?'corsoShop':'display2',0x978e86,SHOP)
    floor?.floor(x,x+w,-d,.68,.065,'ivory',0xaaa296)
    floor?.floor(x,x+w,-d+.24,-d+.65,.073,null,0x766c62)
    floor?.floor(x,x+w,-.75,-.3,.073,null,0x766c62)
  }
  for(const x of [0,f.w]){
    const a=x?f.child(x,0,x,-d):f.child(x,-d,x,0)
    a.opening(0,d,0,h,d*.5,5.93,1.65,.053,-.62,marble)
    a.panel(0,h,d,27.32,.043,null,0xb8ac9c)
    cornice(a,27.21,.44,.267)
    cornice(a,h,.29,.26)
    windowPane(a,d*.5,h+.21,2.21,3.86,true)
    for(const y of [20.48,24.15])for(const s of [-1,1])windowPane(a,d*.5+s*1.28,y,1.34,2.04)
  }
  cornice(f,27.21,.47,.3)
  cornice(f,h,.29,.29)
  f.band(h+.18,.041,.29,.167,0xe5b78f)
  f.band(30.41,.164,.078,.75,0x787167)
}

// Civic figures along the balustrade. Reuse only the anatomical mesh
// generator, without icons, wings, metalwork or ecclesiastical attributes.
function civic(f,x,j){
  const v=new Stone(+f.detail)
  const [u,t]=f.base(x,.501)
  const pose=['folded','robe','draped','hand','guard'][j%5]
  figure(v,u,22.97,t,2.64,-Math.atan2(f.az,f.ax),'robe',pose)
  const start=f.b.v.length/3
  f.b.v.push(...v.p)
  for(let i=0;i<v.p.length/3;i++){
    f.b.c.push(161,131,101)
    f.b.code.push(0)
    f.b.uv.push(0,0)
  }
  for(const i of v.i)f.b.faces.push(start+i)
  f.block(x-.61,x+.61,22.69,22.99,.08,.781,limestone,true)
}

// No. 31 bends from Piazza del Duomo into Corso Vittorio Emanuele II.
// Surveyed projections divide the front into 1/3/1/5/1/3/1 modules.
const course=[
  [133.65,-67.44],[138.98,-67.13],[143.9,-67.38],[148.82,-67.45],[153.73,-67.26],
  [158.61,-67.46],[163.32,-67.84],[168.03,-68.42],[172.74,-69.35],[177.36,-70.61],
  [181.92,-71.73],[186.3,-73.56],[190.77,-75.36],[195.25,-76.98],[199.89,-78.49],[204.32,-80.29]
]
export function corso(b,g){
  const marble=0xb7a896,clay=0x9a897d
  const pier=i=>[0,4,10,14].includes(i)
  for(let j=0;j<course.length-1;j++){
    const f=b.frame(course[j],course[j+1]),w=f.w,c=w/2
    const floor=g?.frame(course[j],course[j+1])
    const h=9.3,d=5.41
    floor?.floor(-.11,w+.11,-d-.83,.87,.068,'corsoPavers',0xada99d)
    const p=pier(j)
    const offset=p?.161:.039
    f.panel(-.12,h,w+.12,p?28.2:26.985,offset,null,marble,WASH,[-.12,h,w+.12,p?28.2:26.985])
    f.panel(-.61,0,w+.51,h,-d,'corsoShop',0xbcb2a5,SHOP)
    f.floor(-.26,w+.26,-d,.03,h,'coffer',0x887e76,INSIDE)
    if(p){
      for(const x of [.74,w-.74]){
        f.block(x-.715,x+.715,0,h,-1.17,.18,clay,true)
        if(f.detail)for(let i=0;i<15;i++)f.band(i*.527+.46,.059,.194,.135,0x796558,x-.738,x+.738)
      }
      f.band(5.67,.48,.271,.723,clay)
      f.band(8.35,1.09,.26,.615,clay)
      for(const x of [.153,w-.124]){
        f.block(x-.146,x+.146,h,28,.12,.323,marble)
      }
    }else{
      f.opening(-.073,w+.071,0,h,c,6.13,w*.356,.113,-.632,clay)
      f.arch(c,6.13,w*.356,w*.419,.11,.212,0xbcac9d)
      for(const x of [.445,w-.445]){
        f.pillar(x,-.242,[[0,.405],[.24,.405],[.37,.315],[5.31,.289],[5.5,.369],[5.73,.471],[6.15,.473]],0x88796d)
        f.block(x-.411,x+.411,5.73,6.09,-.723,.209,0x9e8a78)
      }
    }
    if(j<1||j===14){
      const end=j===0?f.child(0,-6.47,0,0):f.child(w,0,w,-5.62)
      end.opening(0,end.w,0,h,end.w*.5,6.12,1.683,.081,-.65,clay)
    }
    for(const [y,window,height] of [[10.43,2.25,3.47],[15.35,1.76,1.89],[18.52,1.59,2.71],[23.24,p?1.21:3.25,2.16]]){
      const anchor=f.child(0,offset,w,offset)
      windowPane(anchor,c,y,window,height)
    }
    for(const u of [9.51,14.31,22.71,26.54])cornice(f,u,u>26?.966:.369,.316)
    if(!p)civic(f,.007,j)
    if(!p){
      for(let i=0;i<9;i++){
        const x=c+(i-4)*w*.108
        if(f.detail)f.pillar(x,.266,[[26.936,.126],[27.163,.095],[27.396,.145],[27.719,.076],[27.901,.121]],0xb9aa9b,5)
        else f.panel(x-.079,26.913,x+.079,27.948,.276,null,0xa5917b)
      }
      for(const x of [0,w])f.block(x-.167,x+.167,26.89,28.095,-.061,.446,marble,true)
    }
    f.band(27.87,.274,.419,.497,marble)
    if(b.detail){
      f.band(14.099,.48,.431,.424,0xc3b7a7,c-.313,c+.313)
    }
  }
}
