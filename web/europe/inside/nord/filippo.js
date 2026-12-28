import field from './filippo.json' with {type:'json'}
import {portraits} from './archprofile.js'
import {candlestick} from './branch.js'
import {line,tau} from '../stone.js'

const {centre,sizes:p,eye,atlas}=field
const front='filippoMarble'
const stone=0xf7f1e8,cream=0xfffef2,red=0xac8072,deep=0xb49e91,dark=0x2c241f,leaf=0x2c271f
const mix=(a,b,t)=>a+(b-a)*t
export const P=(x,y,d)=>[78.4+d,y,centre-x]

export function filippoBlocks(x,z){
  const d=x-78.4,u=centre-z
  if(d<0||d>1.414||Math.abs(u)>1.718)return false
  return (Math.abs(u)<1.606&&d<.945)||
    (Math.max(0,Math.abs(u-.053)-.844)**2+(d-.95)**2<.389**2)
}

function frame(k){
  // Return points to the measured photographic rays. The d=.28 plane
  // was used only for tracing. At other depths there is real parallax.
  const pointAt=(x,y,d)=>{
    const t=(eye[2]-d)/(eye[2]-.28)
    return [mix(eye[0],(x-448)/320,t),mix(eye[1],4.8-y/320,t),d]
  }
  function tex(key,point,u,v,g=1.38){
    const [a,b,w,h]=atlas[key]
    return [...point,a+w*u,b+h*v,g]
  }
  const imageAt=(x,y,d,g=1)=>tex('carving',P(...pointAt(x,y,d)),(x-32)/832,1-(y-48)/1072,g*3.26)
  const slab=(x,X,y,Y,d,D,t=stone,mat='stone')=>{
    k.box(mat,78.4+(d+D)/2,y,centre-(x+X)/2,D-d,Y-y,X-x,t)
  }
  const block=(w,y,Y,d,D,t,m)=>slab(-w,w,y,Y,d,D,t,m)
  const lathe=(x,d,profile,c=stone,m='baseCourse',n=18)=>k.lathe(m,78.4+d,centre-x,profile,n,c)
  const rod=(points,r,t=stone,m='stone',n=6)=>k.rib(m,points.map(q=>P(...q)),r,t,n)
  function arch(a,h,r,d,t,m){
    rod(line(32,u=>[-a*Math.cos(u*Math.PI),p.arc+h*Math.sin(u*Math.PI),d]),r,t,m,8)
  }
  return {k,P,pointAt,imageAt,tex,slab,block,lathe,rod,arch}
}

function piers(f){
  const {k,slab,block,lathe,rod,tex}=f
  const {pitch,d,bank,neck,foot,r,radius,cap}=p
  // The old plan records two projecting positions on the front edge.
  // The tablet below the waist course is only partially photographed.
  block(1.233,.012,.155,-.012,.532,stone)
  block(1.172,.148,bank,-.011,.293,stone)
  block(.713,.464,1.257,.252,.354,cream)
  for(const s of [-1,1]){
    const X=s*pitch
    const plinth=(a,y,Y,D,t,m)=>slab(X-a,X+a,y,Y,.095,D,t,m)
    plinth(.254,.114,.219,.553,cream)
    plinth(.209,.207,bank,.501,stone)
    plinth(.254,bank-.092,bank,.569,cream)
    plinth(.235,bank+.063,foot-.099,.529,deep)
    plinth(.212,foot-.123,foot-.073,.493,0x57433a)
    slab(X-.173,X+.173,foot-.093,cap+.132,-.002,.143,stone)
    lathe(X,d,[[foot-.092,.201],[foot-.056,.212],[foot-.039,.184],[foot-.036,.158],
      [foot-.019,.174],[foot+.004,.176],[foot+.019,radius]],0x46332d)
    const R=v=>mix(radius,r,v)+.004*Math.sin(Math.PI*v)
    k.grid('baseCourse',12,4,(u,v)=>{
      const a=(u+.5)*Math.PI
      return [...P(X+R(v)*Math.sin(a),mix(foot+.019,neck,v),d+R(v)*Math.cos(a)),u,v]
    },red)
    k.grid(front,18,5,(u,v)=>{
      const a=(u-.5)*Math.PI
      return tex(s<0?'shaftL':'shaftR',P(X+R(v)*Math.sin(a),mix(foot+.019,neck,v),d+R(v)*Math.cos(a)),
        .5+.5*Math.sin(a),v,2.59+.466*Math.cos(a))
    })
    lathe(X,d,[[neck-.022,r],[neck-.014,r+.012],[neck,r+.015],[neck+.012,r],
      [neck+.029,r+.012]],cream)
    lathe(X,d,[[neck+.029,r+.004],[cap-.177,.154],[cap-.109,.196],[cap-.064,.212],
      [cap-.043,.234],[cap-.021,.219]],dark,'dusk')
    // Turned leaves and volutes at each corner, the two capital fronts
    // retaining their own shadows and unequal highlights on the carving.
    for(const [row,n,t]of [[0,9,.152],[1,11,.18]]){
      for(let i=0;i<n;i++){
        const theta=(i+row*.37)/n*tau
        const pts=[[0,.119],[.036,.155],[.083,t+.016],[.121,t+.056],[.105,t+.069]]
        rod(pts.map(([y,R])=>[X+Math.sin(theta)*R,neck+.018+row*.127+y, d+Math.cos(theta)*R]),
          [.008,.029,.031,.023,.009],leaf,'dusk',5)
      }
    }
    for(const t of [-1,1]){
      rod(line(16,u=>{
        const a=u*2.8*Math.PI,r=.074*(1-u*.93)
        return [X+t*(.134+r*Math.sin(a)),cap-.089-r*Math.cos(a),d+.193]
      }),.016,leaf,'dusk',6)
    }
    for(let j=0;j<10;j++){
      k.grid('dusk',6,6,(u,v)=>{
        const a=(j+.82*(u-.5)*Math.sin(.26+2.74*v))*tau/10
        const R=.151+.067*v+.026*Math.sin(Math.PI*v)+.015*Math.cos(u*5*Math.PI)
        const h=neck+.059+v*(.214+.016*Math.cos(u*tau))
        return [...P(X+Math.sin(a)*R,h,d+Math.cos(a)*R),u,v,.65+v]
      },0x45352c)
    }
    plinth(.246,cap-.034,cap+.027,.518,dark)
    plinth(.238,cap+.021,cap+.072,.512,stone)
  }
  block(1.214,bank-.038,bank+.043,.044,.413,cream)
  block(1.193,bank+.044,bank+.067,.042,.421,stone)
  // Rounded coloured stone of the architrave.
  block(1.195,cap+.026,p.head-.038,-.009,.398,stone)
  block(1.156,p.head-.034,p.head+.179,-.013,.369,red)
  k.grid(front,16,12,(u,v)=>tex('frieze',P((u-.5)*2.317,p.head-.021+.18*v,
    .376+.066*Math.sin(Math.PI*v)),u,v,3.61))
  for(const [y,Y,w,D,t]of [
    [cap+.016,cap+.037,1.196,.452,cream],[cap+.07,cap+.114,1.16,.439,stone],
    [cap+.119,p.head-.028,1.179,.453,cream],[p.head+.158,p.height,1.192,.451,stone],
    [p.height,p.height+.027,1.224,.483,cream]
  ])block(w,y,Y,.042,D,t)
}

function recess(f){
  const {k,block,slab,lathe,rod,arch,imageAt,tex}=f
  const {pf,arc,apex,overT,over,plaque,plaqueB,plaqueH,plaqueD}=p
  const B=apex-arc
  block(.882,p.bank,arc,-.009,.077,deep)
  block(.87,apex+.06,p.cap+.055,-.011,.144,stone)
  for(const s of [-1,1]){
    const x=s*(pf+.054)
    slab(x-.044,x+.044,p.bank,arc,-.009,.154,stone)
    rod([[x,p.bank,.173],[x,arc,.173]],.046,stone)
    slab(x-.094,x+.094,arc-.055,arc+.029,.089,.284,cream)
    slab(x-.083,x+.083,arc-.093,arc-.041,.083,.253,stone)
  }
  // A semicircular recess with a separately projecting corbel. Keep a
  // plain unphotographed lining behind the cloak and head.
  k.grid('stone',38,8,(u,v)=>{
    const a=(u-.5)*Math.PI,x=pf*Math.sin(a),d=.154-.067*Math.cos(a)
    return [...P(x,mix(p.bank,arc,v),d),u,v,.69+.21*v]
  },stone)
  k.grid(front,38,14,(u,v)=>{
    const a=(u-.5)*Math.PI,t=v*1.564
    const d=.173-.086*Math.cos(a)*Math.cos(t)
    const x=pf*Math.sin(a)*Math.cos(t),y=arc+B*Math.sin(t)
    return tex('lining',P(x,y,d),.5+x/1.58,(y-2.925)/.906,3.14)
  })
  k.grid(front,36,2,(u,v)=>{
    const a=u*Math.PI,x=-Math.cos(a)*(pf+.099*v),y=arc+Math.sin(a)*(B+.096*v)
    return tex('carving',P(x,y,.166+.058*v),(416+x*320)/832,1-(1488-y*320)/1072,3.68)
  })
  k.grid('stone',32,2,(u,v)=>{
    const y=arc+(B+.084)*Math.sin(Math.PI*u)
    return [...P(-Math.cos(u*Math.PI)*(pf+.097),mix(y,p.cap+.075,v),.171),u,v]
  },stone)
  arch(pf,B,.039,.191,cream)
  arch(pf+.097,B+.085,.024,.207,stone)
  for(const [y,r,t]of [[arc-.117,.035,stone],[arc-.069,.024,deep],[arc-.024,.027,cream]]){
    rod(line(22,u=>{
      const a=(u-.5)*Math.PI
      return [pf*Math.sin(a),y,.209-.069*Math.cos(a)]
    }),r,t)
  }
  // Narrow pier and ledge carrying the portrait. Each moulding is
  // independent so its light and its shadow change as the visitor turns.
  block(over-.039,p.bank,overT-.073,.048,.214,stone)
  block(plaque+.031,plaqueB-.048,plaqueH+.045,.199,plaqueD-.008,cream)
  k.grid(front,3,3,(u,v)=>tex('epitaph',P(plaque*(2*u-1),mix(plaqueB,plaqueH,v),plaqueD),u,v,4.27))
  for(const s of [-1,1]){
    const x=s*(plaque+.019)
    slab(x-.021,x+.021,plaqueB-.035,plaqueH+.047,.164,.296,stone)
    rod([[x,plaqueB,.293],[x,plaqueH,.293]],.014,cream)
  }
  for(const [y,w,h,d,t]of [
    [plaqueB-.084,.392,.043,.321,stone],[plaqueB-.042,.367,.054,.305,cream],
    [plaqueH,.342,.043,.29,stone],[plaqueH+.039,.365,.028,.311,cream],
    [plaqueH+.068,.371,.042,.316,stone],[plaqueH+.107,.387,.034,.334,cream],
    [overT-.057,over,.057,.356,stone]
  ])block(w,y,y+h,.054,d,t)
  k.grid(front,9,5,(u,v)=>imageAt(mix(320,569,u),mix(738,684,v),.364-.039*(1-v),1.06))
  lathe(-.012,.169,[[overT-.009,.127],[overT+.027,.118],[overT+.037,.096],[overT+.079,.116],[overT+.163,.114]],stone,'stone')
  rod(line(20,u=>[(u-.5)*.74,overT+.138+.48*(u-.48)**2,.256+.055*Math.sin(u*Math.PI)]),.033,dark,'stone',9)
  for(const s of [-1,1]){
    const x=s*.367-.013
    const middle=s<0?352:532
    k.grid(front,12,8,(u,v)=>{
      const a=(u-.5)*Math.PI,w=mix(12,42,Math.sin(v*Math.PI*.75))
      return imageAt(middle+w*Math.sin(a),mix(675-9*Math.sin(a)**2,590+20*Math.cos(a),v),
        .209+.078*Math.cos(a),.94)
    })
    rod(line(18,u=>{
      const a=tau*u
      return [x+.034*Math.sin(a),overT+.202+.039*Math.cos(a),.317]
    }),.009,stone)
  }
  // The pointed folds rise separately behind the two attendants.
  for(const L of [true,false]){
    const mid=L?273:620
    k.grid(front,16,18,(u,v)=>{
      const t=2*u-1
      const y=mix(804-18*t*t,627+13*Math.max(0,L?u:1-u),v),r=mix(48,46,v)
      // Continue only the plain cloth behind the head. Keep the
      // photographed face on the protruding figure, once.
      const x=mid+t*r,d=.154+.021*Math.sin(u*tau*2.36)
      const R=Math.max(0,y-742)
      const source=742-R*.254
      const a=imageAt(x,Math.min(y,742),d,.98)
      const b=imageAt(x,source,d,.98)
      return y<=742?a:[...P(...f.pointAt(x,y,d)),...b.slice(3)]
    })
  }
}
export function filippo(k){
  const f=frame(k)
  piers(f)
  recess(f)
  portraits(f)
  candlestick(f)
}
