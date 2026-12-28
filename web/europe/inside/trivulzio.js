import emboss from './emboss.bin'
// Elevation from Humann plate 2. The arms have three collars, two and one
// respectively. The seven drip pans in Dall'Orto's photographs also have
// paired side cups. Units in the following control nets are pixels in the
// 676 px engraving, levelled to the seven central axes and then made metric.
import {workshop,line,tau,V} from './stone.js'
import {uv} from './reliefs.js'
import atlas from './candles.json'
import {CatmullRomCurve3} from 'three'

const X=97.6,Z=-29.5
const base=.966,metre=4/632,Y=py=>base+(704-py)*metre
const brass=0xa39782,bronze=0x766963,rim=0xd6b67f,shadow=0x514841
const color=[0x973d28,0xeeae5d,0x3a7777,0x7e3528,0xe7d8bf,0x393a79]
const ss=Math.sin,cs=Math.cos
const stamps=['openwork','arabesque','lion','faces','head','tuft','boy','collar','goldStone']
function stamp(k,key,p,depth=.02,tint=0xffffff){
  const offset=stamps.indexOf(key)*37*37
  k.grid('candles',36,36,(u,v)=>{
    const r=emboss[offset+Math.round((v*37+u)*36)]/255
    return [...p(u,v,r*depth*ss(u*Math.PI)*ss(v*Math.PI)),...uv(atlas,key,u,v),.76+.42*r]
  },tint)
}
function sculpt(k){
  function point(y,r,t){return [X+r*cs(t),y,Z+r*ss(t)]}
  function bead([x,y,z],r,c,ry=r,n=7){
    k.lathe('alloy',x,z,[[-1,0],[-.53,.84],[.26,1],[.82,.62],[1,0]].map(([h,u])=>[y+h*ry,r*u]),n,c)
  }
  function gem(p,r,j){
    bead(p,r,brass,r*1.03)
    bead([p[0]+(p[0]-X)*.046,p[1],p[2]+(p[2]-Z)*.046],r*.77,color[j%color.length])
  }
  // Skin the central spindles and their cast collars. The back of a
  // circular casting is not photographed, repeat the visible portion.
  function spool(key,x,z,profile,reps=3,n=10,tint=0xffffff){
    for(let i=0;i<reps;i++)k.grid('candles',n,profile.length-1,(u,v)=>{
      const [y,r,b=1]=profile[Math.round(v*(profile.length-1))],a=tau*(i+.5-u)/reps+Math.PI/2
      return [x+r*cs(a),y,z+r*ss(a),...uv(atlas,key,u,v),b]
    },tint)
  }
  const axis=[[582,28],[575,15],[510,12.9],[484,11.6],[425,10.8],[308,9.1],[199,8],[75,5.95],[44,5.8]]
  for(let i=0;i<axis.length-1;i++){
    const [a,r]=axis[i],[b,s]=axis[i+1],r0=r*metre,r1=s*metre
    spool('reed',X,Z,[[Y(a),r0],[Y(b),r1]],4,6)
    for(let j=0;j<12;j++){
      const d=tau*j/12
      k.rib('alloy',[point(Y(a),r0,d),point(Y(b),r1,d)],.0036,j%3===0?rim:brass,5)
      if(j%3===0)for(let l=0;l<3;l++){
        const t=(l+.42)/3
        gem(point(Y(a+(b-a)*t),r0+(r1-r0)*t+.006,d),.011*(i>5?.7:1),i*3+l+j)
      }
    }
  }
  for(const [yp,w,h,pattern]of [[584,28.1,18],[506,26,18,1],[429,22.5,15],[307,19.8,13],[196,17.8,11],[75,16.5,9]]){
    const y=Y(yp),r=w*metre,R=h*metre
    spool(pattern?'collar':'drum',X,Z,[[-1,.56],[-.85,.78],[-.45,.94],[.05,1],[.46,.93],[.84,.76],[1,.55]].map(([dy,rr])=>[y+dy*R,r*rr]),3,10)
    for(const s of [-1,1])k.lathe('alloy',X,Z,[[-1,.59],[0,.679],[1,.64]].map(([d,t])=>[y+s*.925*R+d*.009,t*r]),30,rim)
    k.lathe('alloy',X,Z,[[y-.005,r],[y,r+.005],[y+.005,r]],30,pattern?bronze:brass)
    if(yp!==584)for(let j=0;j<12;j++)gem(point(y+.008,r,tau*j/12),r*(pattern?.134:.088),j+yp)
  }
  for(const [py,width,rr] of [[567,51,13],[487,49,12],[412,47,11],[294,42,9],[183,35,8],[63,24,6]]){
    for(let j=0;j<8;j++){
      const a=j*tau/8,rad=width*metre*(j%2?.58:1),y=Y(py)
      const p=(u,v)=>{
        const h=u*.48+.278*ss(u*Math.PI*1.8)+.068*v*v
        const theta=a+.42*v*(1-.57*u)
        return point(y+h*rad,rr*metre+rad*u*.70,theta)
      }
      k.grid('candles',9,5,(u,v)=>[...p(u,v*2-1),...uv(atlas,'leaf',1-u,1-v)])
      k.rib('alloy',line(9,u=>p(u,0)),line(9,u=>.003+(.011-.007*u)*width/50),brass,5)
      if(j%2===0)k.rib('alloy',line(9,u=>{
        const angle=u*5.99
        return point(y+rad*(.408-.116*cs(angle)),rr*metre+rad*(.74+.11*ss(angle)),a)
      }),.009,rim,6)
    }
  }
  function cup(x,y,z,s){
    const r=.174*s
    spool('tray',x,z,[[-1,.19],[-.71,.31],[-.4,.62],[-.27,.89],[-.07,.94],[.04,1],[.12,.93]].map(([dy,f])=>[y+r*dy,r*f]),3)
    k.lathe('alloy',x,z,[[y+.08*r,r*.95],[y+.112*r,r],[y+.133*r,r*.83],[y+.092*r,0]],28,brass)
    for(let i=0;i<8;i++){
      const a=tau*i/8
      k.rib('alloy',line(6,t=>[x+cs(a)*r*(.2+.73*t),y-r*(.958-.746*ss(t*1.62)),z+ss(a)*r*(.2+.73*t)]),.009,rim,5)
    }
    for(const dir of [-1,1]){
      const t=dir*r*1.57
      k.rib('alloy',line(10,u=>[x+t*u,y+r*(-.76+.49*ss(u*Math.PI)-.155*ss(1.56*u)+1.16*u**12),z]),.012,brass,6)
      k.lathe('alloy',x+t,z,[[y-.03,.008],[y+.029,r*.267],[y+.041,r*.274],[y+.045,.025],[y+.091,.012],[y+.099,0]],12,brass)
      for(const i of [-1,1])k.rib('alloy',[[x+t+.009*i,y+.084,z],[x+t+.015*i,y+.127,z]],.0037,rim,4)
    }
    k.lathe('alloy',x,z,[[y,.055],[y+.13,.025],[y+.14,.034],[y+.15,.022]],9,brass)
    for(const [h,d]of [[.115,.58],[.189,.278]])k.rib('alloy',line(21,u=>[x+r*d*cs(u*tau),y+h*s,z+r*d*ss(u*tau)]),.0075,rim,6)
    for(let i=0;i<4;i++){
      const a=i*tau/4
      k.rib('alloy',line(9,u=>[x+r*(.22+.36*ss(u*Math.PI*.975))*cs(a),y+(.01+.183*u)*s,z+r*(.22+.36*ss(u*Math.PI*.975))*ss(a)]),.0057,rim,5)
    }
  }
  cup(X,Y(39),Z,1.01)
  const arms=[
    [[[2,401],[12,369],[36,337],[64,321],[105,315],[143,321],[186,335],[208,338],[229,332],[245,316],[255,293],[257,265]],[.261,.535,.786],.038,1.04],
    [[[3,283],[12,257],[28,236],[54,220],[84,214],[114,215],[139,216],[157,205],[165,188],[166,162]],[.31,.66],.031,.80],
    [[[2,173],[11,151],[33,134],[59,129],[74,121],[80,110],[81,89]],[.371],.026,.69]
  ]
  for(const [pairs,joins,r,s]of arms)for(const dir of [-1,1]){
    const spline=new CatmullRomCurve3(pairs.map(([x,y])=>new V(X+metre*x*dir,Y(y),Z)))
    const n=46,centre=t=>spline.getPointAt(t),tangent=t=>spline.getTangentAt(t)
    function axis(t,r,a){
      const p=centre(t),d=tangent(t)
      return [p.x-d.y*r*cs(a),p.y+d.x*r*cs(a),p.z+r*ss(a)]
    }
    for(let d=0;d<3;d++)k.grid('candles',5,n,(u,v)=>[
      ...axis(v,r*(1.08-.39*v),tau*(u+d)/3),...uv(atlas,'cord',u,v)])
    for(let d=0;d<7;d++){
      k.rib('alloy',line(n,t=>axis(t,r*(1.09-.39*t),tau*d/7)),.0036,d%3?brass:rim,4)
      if(d===2||d===5)for(let j=1;j<n/3;j++){
        const t=j*3/n
        bead(axis(t,r*(1.12-.39*t),tau*d/7),.006,j%2?rim:color[j%6],.007,5)
      }
    }
    for(const jt of joins){
      const d=tangent(jt),axisAt=(u,rr,theta)=>{
        const p=axis(jt,rr,theta)
        return [p[0]+d.x*u,p[1]+d.y*u,p[2]]
      }
      const R=r*(1.21-.44*jt)
      const enc=[[-1.63,1],[-1.33,1.79],[-.94,2.19],[-.27,2.3],[.2,2.22],[.89,1.66],[1.11,1.81],[1.47,1]]
      for(const k0 of [0,1])k.grid('candles',9,enc.length-1,(u,v)=>{
        const [p,rr]=enc[Math.round(v*(enc.length-1))]
        return [...axisAt(p*R,rr*R,Math.PI*(k0+u)),...uv(atlas,'armlet',u,v)]
      })
      for(const s0 of [-1,1]){
        const a=s0===1?0:Math.PI
        k.rib('alloy',line(15,t=>{
          const q=t*1.86*Math.PI
          return axisAt((.38+1.9*t+.81*ss(q))*R,(1.81+3*t+.73*ss(1.4*q))*R,a)
        }),line(15,t=>R*(.33-.18*t)),brass,6)
      }
    }
    const p=centre(1)
    cup(p.x,p.y+.158*s,p.z,s)
  }
  return {spool,bead,gem}
}
// Four flying creatures on jewelled footrests flank openwork panels.
// Build one radial frame per foot with its own image on the outward side.
function dragons(k,{spool,bead,gem}){
  const skin=(key,n,m,p,tint)=>k.grid('candles',n,m,(u,v)=>[...p(u,v),...uv(atlas,key,u,v)],tint)
  k.lathe('alloy',X,Z,[[base,.152],[1.132,.186],[1.437,.169],[1.584,.138],[1.671,.095],[1.735,.161]],24,shadow)
  for(let i=0;i<4;i++){
    const a=tau*i/4,c=cs(a),s=ss(a)
    const loc=(x,y,z)=>[X+c*x+s*z,base+y,Z-s*x+c*z]
    const off=loc(0,0,.484)
    spool('foot',off[0],off[2],[[0,.13],[.014,.143],[.061,.133],[.066,.111],[.069,.059]].map(([h,r])=>[base+h,r]),3)
    const plate=i%2?'faces':'lion'
    stamp(k,plate,(u,v,h)=>{
      const t=(u-.5)*2,r=Math.sqrt(1-t*t)
      return loc(.138*t,.039+.104*v-.051*(1-r)*v,.468+(.148-.091*v*v)*r+h)
    })
    stamp(k,'head',(u,v,h)=>{
      const t=2*u-1,w=.65+.35*ss(v*Math.PI)
      return loc(.061*t*w,.094+.096*v,.514+.055*Math.sqrt(1-t*t)*w+h)
    },.021)
    for(const f of [-1,1]){
      stamp(k,plate==='lion'?'tuft':'boy',(u,v,h)=>{
        const t=2*u-1,angle=Math.PI*.5*t,r=.042*(.77+.23*ss(v*Math.PI))
        return loc(f*(.083-r*ss(angle)),.057+.096*v,.529+r*cs(angle)+h)
      },.012)
      k.rib('alloy',line(12,t=>loc(f*(.012+.092*t),.172+.034*ss(t*Math.PI),.496+.044*ss(t*3.92))),line(12,t=>.011-.0098*t),brass,6)
    }
    for(let g=0;g<6;g++){
      const b=(g-2.5)*.986
      gem(loc(.131*ss(b),.041,.484+.131*cs(b)),.015,g+i)
    }
    for(const side of [-1,1]){
      k.rib('alloy',[[.057,.091,.52],[.082,.162,.504],[.092,.211,.487],[.063,.296,.453]].map(([x,y,z])=>loc(side*x,y,z)),[.016,.019,.024,.03],bronze,9)
      const wing=(u,v)=>loc(side*(.067+.102*ss(u*1.55)+.042*u*v),.276+.113*u+.163*v*(.18+.82*u),.428+.037*ss(u*1.93)+.027*v)
      k.grid('candles',13,10,(u,v)=>[...wing(u,v),...uv(atlas,'wing',u,v)])
      k.grid('candles',13,9,(u,v)=>{
        const p=wing(u,v)
        return [p[0],p[1]-.005,p[2]-.008,...uv(atlas,'feathers',u,v)]
      })

      for(let j=0;j<=10;j++){
        k.rib('alloy',line(9,t=>wing(t,j/10)),.0024,j===10?rim:brass,5)
      }
      // The raised S returns to the top of the capital.
      const spine=new CatmullRomCurve3([[.051,.331,.377],[.092,.411,.264],[.136,.48,.149],[.117,.599,.088],[.069,.704,.076],[0,.727,.127]].map(([x,y,z])=>new V(...loc(side*x,y,z))))
      k.rib('alloy',line(21,t=>spine.getPointAt(t).toArray()),line(21,t=>.012+.028*(1-t)**2),brass,10)
    }
    // Breast, back and neck follow the centreline of the body; wing
    // profiles in the two photographs differ on the transverse pair.
    const levels=[[.084,.462,.027],[.158,.453,.05],[.233,.425,.083],[.317,.398,.114],[.369,.338,.097],[.393,.241,.044],[.54,.154,.032],[.622,.172,.027],[.723,.13,.018]]
    for(const f of [-1,1])k.grid('candles',13,levels.length-1,(u,v)=>{
      const [y,z,r]=levels[Math.round(v*(levels.length-1))],b=Math.PI*(u-.5)
      return [...loc(r*ss(b)*f,y,z+cs(b)*r*f),...uv(atlas,'chest',u,v)]
    })
    bead(loc(0,.716,.143),.041,brass,.034)
    for(const f of [-1,1])bead(loc(f*.026,.725,.164),.0082,rim)
    // The scrolls lie on a diagonal between two bodies. Punch out the
    // negative spaces with separate spirals and arches at the bottom.
    const corner=(x,y,z)=>loc(.707107*(x+z),y,.707107*(z-x))
    stamp(k,'openwork',(u,v,h)=>{
      const t=(u-.5)*2
      return corner(t*(.312-.187*v),.119+.316*v+.064*ss(Math.abs(t)*Math.PI*(1-v)),.357-.211*v+.01*ss(v*17+u*10)+h)
    },.048,0xfaf5f3)
    stamp(k,'arabesque',(u,v,h)=>{
      const b=(u-.5)*2,t=(v-.5)*2
      return corner(b*.129*Math.sqrt(1-.963*t*t),.527+.126*t,.178+.035*b*b+h)
    },.042)
    k.rib('alloy',line(34,t=>corner(.128*cs(t*tau),.527+.129*ss(t*tau),.185+.031*cs(t*tau)**2)),.014,brass,8)
    k.rib('alloy',line(24,t=>corner(.152*cs(t*Math.PI),.518+.223*ss(t*Math.PI),.167)),.009,brass)
    skin('neck',11,17,(u,v)=>loc(.029*(u-.5),.368+.328*v,.422-.265*v+.036*ss(u*Math.PI)))
    for(const sign of [-1,1]){
      k.rib('alloy',line(20,t=>corner(.314*sign*t,.072+.116*ss(t*Math.PI),.354-.024*ss(t*Math.PI))),.017,brass)
      k.rib('alloy',line(16,t=>{
        const b=t*tau*1.12,r=.080*(1-.69*t)
        return corner((.126+r*ss(b))*sign,.251+r*cs(b),.322+.042*cs(b))
      }),.009,rim,5)
    }
    skin('knot',10,5,(u,v)=>corner((u-.5)*.149,.051+v*.095,.363+.031*ss(u*Math.PI)*ss(v*Math.PI)))
    for(let j=0;j<3;j++)gem(corner(.05*ss(j*2),.17+j*.119,.34-.061*j),.017,j+i*3)
  }
}
function pedestal(k){
  const p=[[0,.706],[.051,.719],[.086,.716],[.108,.68],[.132,.667],[.188,.655],[.236,.626],[.26,.598],[.729,.598],[.769,.619],[.813,.636],[.87,.693],[.886,.706],[.938,.706],[base,.688],[base,0]]
  k.lathe('baseCourse',X,Z,p,8,0xf0ddbd,tau/16,true)
  for(let i=0;i<8;i++){
    const a=i*tau/8
    const pt=(x,y,z)=>[X+cs(a)*x+ss(a)*z,y,Z-ss(a)*x+cs(a)*z]
    stamp(k,'goldStone',(u,v,h)=>{
      const r=(u-.5)*2,t=(v-.5)*2
      return pt(r*.227,.489+.232*t,.554+.047*Math.max(0,1-r*r-t*t)+h)
    })
    k.grid('candles',1,1,(u,v)=>[...pt((u-.5)*.532,.862+v*.066,.654),...uv(atlas,'edge',u,v)])
    for(const f of [-1,1])k.rib('baseCourse',line(10,t=>pt(.21*f*cs(t*Math.PI),.495+f*.167*ss(t*Math.PI),.602)),.011,0xe1cbaa,6)
  }
  const pt=(i,y,r=1.586)=>[X+r*cs((i+.5)*tau/8),y,Z+r*ss((i+.5)*tau/8)]
  for(let j=0;j<8;j++){
    const [x,,z]=pt(j,0)
    k.lathe('iron',x,z,[[.008,.085],[.03,.085],[.048,.046],[.113,.036],[.847,.026],[.873,.044],[.934,.037],[.951,.012]],10,0x443c36)
    for(const [y,r,col]of [[.092,.019,0x302c28],[.861,.022,0x342f23],[.922,.032,0x655338],[.944,.008,0xbaa268]])
      k.rib('iron',[pt(j,y),pt(j+1,y)],r,col)
    k.quad('caseGlass',pt(j,.104),pt(j+1,.104),pt(j+1,.906),pt(j,.906),0x93b4ba)
  }
}
export function candleFootprint(x,z){
  const a=Math.abs(x-X),b=Math.abs(z-Z)
  return Math.max(a,b)<1.763&&a+b<2.49
}
export function trivulzio(group,mats){
  const k=workshop(mats,'北横厅 · 特里武尔齐奥七枝烛台')
  pedestal(k);dragons(k,sculpt(k))
  k.finish(group)
}
export const candlePosition=[X,Z]
