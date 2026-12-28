// The eight gilded bronze shafts seen in Zairon's Chor 9 and
// Chor Hochaltar 1 stand in four pairs. See scripts/europe/sanctuary/
// registration.py. Surface relief and occluded returns are estimated.
// All samples come from the existing choir atlas. Its silver highlights
// are already part of the photographs. Keep them local to these rows.
import {Color} from 'three'
import {tau,line} from './stone.js'

const {sin,cos}=Math
export const ciboriumX=120.30
const X=ciboriumX,brass=0xa87641,base=0x654631
const fluting=new Color(2.291,2.423,2.566)
const silver=new Color(3.395,3.809,4.812)
const gleam=new Color(1.45,1.582,1.607)
const trim=new Color(.978,.749,.387)
export const shafts=Array.from({length:8},(_,i)=>{
  const a=(45+90*Math.floor(i/2)+(i%2?1:-1)*13.239)*tau/360
  return [X-1.402*cos(a),1.402*sin(a)]
})

function capital(k,x,z){
  k.lathe('gold',x,z,[[6.265,.134],[6.298,.146],[6.331,.144],[6.345,.154],
    [6.376,.134],[6.518,.171],[6.547,.196],[6.61,.211],[6.641,.187],
    [6.653,.198],[6.686,.194]],24,0x3e372e)
  k.lathe('alloy',x,z,[[6.322,.137],[6.331,.159],[6.348,.154],[6.359,.135]],24,trim)
  for(let j=0;j<8;j++){
    const t=tau*j/8
    // The staggered leaves curl out at the angles of the abacus.
    for(let m=0;m<2;m++){
      const a=t+m*tau/16
      const h=m?.181:.169
      const y=m?6.424:6.35
      k.grid('gold',6,5,(u,v)=>{
        const q=u*2-1,b=a+q*(.296-.117*v)
        const turn=sin(v*Math.PI)
        const rho=.135+m*.027+.004*turn+.063*v*v+.009*cos(8.64*q)*turn
        return [x+rho*cos(b),y+h*v-.036*q*q-.037*Math.pow(v,8),z+rho*sin(b),
          u,v,.188+.5*v+.273*turn*cos(6.69*q)]
      },0xc8bba1)
    }
  }
}

export function bronzeColumns(k,uv){
  for(const [x,z] of shafts){
    k.lathe('gold',x,z,[[3.265,.237],[3.318,.241],[3.514,.233],[3.545,.216],
      [3.548,.156]],8,base,Math.PI/8,true)
    k.lathe('alloy',x,z,[[3.536,.191],[3.551,.194],[3.578,.177],[3.594,.166],
      [3.612,.172],[3.635,.171],[3.653,.154],[3.685,.145],[3.698,.135]],24,trim)
    // A single fluted skin. Concentric gold and photographic cylinders
    // several millimetres apart shimmer at the camera in the west nave.
    k.grid('choir',96,6,(u,v)=>{
      const t=tau*u
      const flute=.5+.5*cos(24*t)
      const r=.148-.0115*v-.007*flute*sin(Math.PI*(.034+.932*v))**.27
      const light=(1.074-.22*flute)*(.827+.35*sin(Math.PI*v))
      return [x-r*cos(t),3.669+2.622*v,z+r*sin(t),...uv('pillar',.5+.438*sin(t),.034+.922*v),light]
    },fluting)
    capital(k,x,z)
  }
}

// Horizontal courses of the pyx. The plate contains only the exposed
// sector of the engraved drum. The rear repeats that sector. Keep the
// lattice between the upper uprights readable at the oblique station.
export function pyx(k){
  k.lathe('gold',X,0,[[4.423,0],[4.49,.34],[4.551,.46],[4.634,.405],[4.757,.455],
    [5.15,.415],[5.218,.471],[5.32,.414],[6.018,.39],[6.12,.432],[6.236,.331],
    [6.371,.176],[6.53,0]],24,0x644426)
  // Suspended festoon above the little flight. Its arch and the
  // dark gaps behind it can be followed in the oblique detail.
  const drape=t=>[X-1.369-.197*sin(t*Math.PI),3.624-.25*sin(t*Math.PI),1.035*(t-.5)]
  k.rib('alloy',line(24,drape),.042,0x776d63,7)
  for(let i=0;i<=10;i++){
    const [x,y,z]=drape(i/10)
    const r=i===5?.078:.058
    k.grid('alloy',8,6,(u,v)=>{
      const a=tau*u,b=(v-.5)*Math.PI,t=r*cos(b)*(1+.194*cos(5*a))
      return [x-t*cos(a),y+.96*r*sin(b),z+t*sin(a),u,v,.618+.54*cos(2*a)+.382*v]
    },0xe0d8cb)
  }
  for(const t of [0,Math.PI]){
    k.grid('reliquary',28,7,(u,v)=>{
      const a=t+(u-.5)*Math.PI
      const radius=v<.43?.467:v<.57?.518:v<.85?.442:.467
      return [X-radius*cos(a),4.54+2.03*v,radius*sin(a),u,v,.95+.61*v]
    },gleam)
  }
  for(let i=0;i<12;i++){
    const t=tau*i/12
    k.lathe('gold',X-.464*cos(t),.464*sin(t),
      [[5.39,.021],[5.468,.031],[5.995,.021],[6.067,.03]],7,base)
  }
  for(const [y,r] of [[4.58,.486],[4.733,.482],[5.333,.524],[5.437,.494],[6.111,.477]]){
    k.lathe('gold',X,0,[[y-.038,r-.014],[y-.022,r+.013],[y+.014,r+.013],
      [y+.025,r-.021]],32,y===5.437?base:trim)
  }
}

function rosette(k,x,y,z,r){
  // Pierced trefoil terminals around the chased boss.
  for(let i=0;i<4;i++){
    const a=i*tau*.25
    const p=line(9,t=>{
      const q=.36+.563*sin(Math.PI*t),d=.302*sin(t*tau)
      return [x-.012*sin(Math.PI*t),y+r*(q*cos(a)-d*sin(a)),z+r*(q*sin(a)+d*cos(a))]
    })
    k.rib('alloy',p,r*.135,gleam,5)
  }
  k.grid('alloy',10,6,(u,v)=>{
    const a=u*tau,h=(v-.5)*Math.PI
    return [x-r*.478*cos(a)*cos(h),y+r*.434*sin(h),z+r*.418*sin(a)*cos(h),u,v,.77+.5*v]
  },gleam)
}

export const crossCentre={x:103.42,y:4.54}
export function suspendedCross(k){
  // Chor 6 separates the cross from the tabernacle. Dell'Orto's
  // iw44 also shows the two suspension wires. Their upper anchors
  // disappear against the masonry and are estimates.
  const {x,y}=crossCentre
  for(const s of [-1,1]){
    const p=[x,y+.049,s*.37]
    k.rib('iron',[p,[107.2,23.68,s*9.6]],.0041,0x554f4c,5)
    k.rib('alloy',line(9,t=>[x+.006,y+.048+.015*sin(t*tau),s*(.37+.014*cos(t*tau))]),.0045,gleam,4)
  }
  for(const [s,h] of [[0,.426],[1,.408],[2,.487],[3,.408]]){
    const a=s*tau*.25
    k.grid('alloy',10,12,(u,v)=>{
      const ang=tau*u,t=h*v
      const w=.031+.021*(2*v-1)**2
      return [x-.027*cos(ang),y+t*cos(a)-w*sin(ang)*sin(a),t*sin(a)+w*sin(ang)*cos(a),
        u,v,1+.225*cos(2*ang)]
    },gleam)
    rosette(k,x-.021,y+h*cos(a),h*sin(a),.074)
  }
  rosette(k,x-.032,y,0,.084)
}

function bossRelief(u,v){
  // Raised central quatrefoil and the smaller roundel above. Heights
  // are estimated. UVs refer to the rectified redemption panel.
  const ring=(x,y,a,b)=>{
    const d=Math.hypot((u-x)/a,(v-y)/b)
    return Math.max(0,1-d*d)+.587*Math.exp(-192*(d-1)**2)
  }
  const main=Math.max(ring(.5,.458,.193,.22),ring(.5,.61,.133,.119),
    ring(.5,.321,.149,.129),ring(.318,.472,.119,.118),ring(.682,.472,.119,.118))
  return .022*main+.012*ring(.5,.873,.163,.061)
}

export function embossedCupola(k,uv,figure){
  for(let j=0;j<8;j++){
    const theta=tau*j/8
    k.grid('choir',36,20,(u,v)=>{
      const a=(u-.5)*tau/8,t=theta+a,p=v*1.491
      const s=.5+.475*sin(a)/sin(tau/16)*cos(p),b=.015+.954*sin(p)
      const r=1.495+bossRelief(s,b)
      const light=(.741+.325*sin(p))*(1.06-.164*(2*u-1)**2)
      return [X-r*cos(p)*cos(t),7.931+(r+.107)*sin(p),r*cos(p)*sin(t),
        ...uv('redemption',s,b),light]
    },silver)
    const a=theta+tau/16
    k.rib('alloy',line(17,v=>[X-1.501*cos(a)*cos(v*1.473),
      7.93+1.604*sin(v*1.473),1.501*sin(a)*cos(v*1.473)]),.017,0xa69989,6)
    const x=X-1.459*cos(a),z=1.459*sin(a)
    k.lathe('alloy',x,z,[[7.818,.15],[7.982,.198],[8.017,.179]],8,0x795e42)
    figure('partner',x,7.991,z,.818,a,.71)
  }
  k.lathe('alloy',X,0,[[9.48,.223],[9.53,.245],[9.56,.208],[9.825,.204],
    [9.852,.247],[9.885,.261],[9.911,.224],[9.915,0]],24,0xaea89d)
  figure('crown',X,9.901,0,1.433)
}
