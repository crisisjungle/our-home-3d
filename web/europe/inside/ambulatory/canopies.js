import {line,tau,crown} from '../stone.js'
import control from './canopies.json'
import opening from './opening.json'

// East wall, engaged half-piers on both returns. Five projecting colonnettes
// are visible on the front negative; the first disappears behind the wall
// in the oblique. The visible plinth and neck of each form one vertical.
const [u0,d0,radius,initial,pitch,neck,foot,belt]=control
const lip=149.684
const mix=(a,b,t)=>a+(b-a)*t
const sat=t=>Math.max(0,Math.min(t,1))
const smooth=t=>sat(t)**2*(3-2*sat(t))
const p=(s,n,h,r=0)=>{
  const a=initial+pitch*n
  return [lip-d0-(radius+r)*Math.sin(a),h,s*(u0-(radius+r)*Math.cos(a))]
}
const uv=(s,n,h,l=1)=>[(s<0?10:860)/1720+.376163*sat((n+.684)/5.337),1-(12+120*(24.18-h))/2294,l]
const milk=0xe3cfae,ivory=0xb8a792,gold=0xad885b,dark=0x6d5442
// Blend smoothly from the measured lower courses (Arendt) into the
// upper profile. The inset plinths stay on the top, clear of the shaft.
export function highRespond(k,s,surface){
  const beginning=6.676,bottom=opening.sill-.623
  function outline(t,y,r=0){
    const q=t*5
    const fluting=Math.pow(Math.abs(Math.sin(q*Math.PI)),.616)
    const centre=mix(-.404,4.055,t)
    return p(s,centre,y,-.462+.242*fluting+r)
  }
  // Carry the outside ends into their respective planes. Gently recess
  // the lower six flutes where they divide into the five top shafts.
  k.grid('canopies',144,43,(t,v)=>{
    const y=mix(beginning,foot,v)
    const former=surface(t,y,107,1,s)
    const next=outline(t,y)
    const delta=smooth((y-beginning)/5.46)
    const gap=.729+.252*Math.pow(Math.abs(Math.sin(Math.PI*t*5)),.445)
    const ambient=gap*(.89-.26*smooth((v-.85)/.16))
    return [...former.map((a,i)=>mix(a,next[i],delta)),...uv(s,mix(-.392,4.064,t),y,ambient)]
  })
  const sweep=(rows,flute,light=1)=>{
    k.grid('canopies',110,rows.length-1,(t,v)=>{
      const [h,r]=rows[Math.round(v*(rows.length-1))]
      const n=mix(-.54,4.38,t),y=h
      const f=(1-Math.cos(n*tau))*.5
      return [...p(s,n,y,r-(1-f)*flute),...uv(s,n,y,light*(.68+.28*f))]
    })
  }
  sweep([[foot-.51,-.335],[foot-.063,-.242],[foot+.305,-.206],
    [19.67,-.163],[20.59,-.083],[21.19,-.055],[21.76,.017],[22.56,.108]],.051,1.11)
  sweep([[21.81,.079],[21.86,.175],[21.933,.203],[22.105,.168],[22.43,.203],[22.58,.186],
    [22.85,.215],[22.934,.291],[22.984,.287],[23.083,.25],[23.182,.352],
    [23.231,.393],[23.42,.396],[23.488,.44],[23.615,.442],[23.689,.19],[24.141,.09]],.074,1.31)
  const rib=(path,r,c=ivory,n=7)=>k.rib('stone',path,r,c,n)
  for(let j=0;j<5;j++){
    const t=initial+pitch*j
    const post=(angle,r,z,y)=>{
      const a=p(s,j,y,z+r*Math.cos(angle))
      return [a[0]-r*Math.sin(angle)*Math.cos(t),y,a[2]+s*r*Math.sin(angle)*Math.sin(t)]
    }
    const drum=(steps,tint)=>{
      k.grid('canopies',8,steps.length-1,(a,v)=>{
        const [y,r,l=1]=steps[Math.round(v*(steps.length-1))]
        const angle=(a-.5)*tau+.3927
        const exposure=(.74+.26*Math.cos(angle))*l
        return [...post(angle,r,0,y),...uv(s,j+Math.sin(angle)*r/.763,y,exposure)]
      },tint)
    }
    drum([[foot-.549,.016,.63],[foot-.397,.095,.72],[foot-.22,.144,.69],
        [foot-.11,.236,.81],[foot-.048,.271,1.16],[foot,.279,1.23],[foot+.076,.197],
        [foot+.146,.137],[belt-.073,.14],[belt-.028,.202],[belt,.214,1.24],[belt+.076,.169],
        [belt+.114,.135],[neck-.113,.134],[neck-.077,.196],[neck-.027,.242],[neck,.241,1.22],
        [neck+.041,.181],[neck+.126,.136],[neck+.272,.117],[neck+.341,.143,1.15],[neck+.442,.046]],0xfff7ec)
    const finial=(h,r,delta=0)=>{
      rib([p(s,j,h,delta),p(s,j,h+.204,delta)],r,ivory)
      rib([p(s,j,h+.191,delta),p(s,j,h+.318,delta)],r*.662,milk)
      for(const dir of [-1,1]){
        rib([p(s,j,h+.068,delta),p(s,j+dir*.104,h+.152,delta+.042),
          p(s,j+dir*.126,h+.234,delta+.063)],r*.448,ivory)
      }
    }
    finial(20.277,.063,.122)
    if(j<4){
      for(const [y,r,h,d]of [[18.442,.465,.572,.126],[20.457,.481,.649,.238]]){
        const curve=u=>[j+.5+(u-.5)*2*r,y+(1-Math.pow(Math.abs(2*u-1),.536))*h,d]
        for(const [dh,dr,R,c]of [[0,0,.037,ivory],[.078,.024,.032,milk],[-.081,-.093,.025,gold]]){
          rib(line(24,a=>{
            const [n,H,D]=curve(a)
            return p(s,n,H+dh,D+dr)
          }),R,c)
        }
        for(const d0 of [-1,1])rib(line(13,a=>{
          const x=(1-Math.cos(a*Math.PI))*.192
          return p(s,j+.5+d0*x,y-.129+h*.327*Math.sin(a*Math.PI*.73+.32),d-.041)
        }),.026,ivory)
        const root=y+h
        rib([p(s,j+.5,root-.11,d),p(s,j+.5,root+.195,d)],.042,milk,8)
        for(const shift of [-.143,.143])rib(line(7,a=>p(s,j+.5+shift*Math.sin(a*Math.PI*.653),
          root+.128*a,d+.058*a)),.023,ivory,6)
      }
      for(const [h,y,t]of [[18.789,19.197,.074],[21.34,21.898,.107]]){
        for(const a of [-.09,.09]){
          const n=j+.5+a
          rib([p(s,n,h,t),p(s,n,y,t+.063)],.035,ivory,6)
          for(let g=0;g<3;g++){
            rib(line(6,v=>p(s,n+Math.sign(a)*.138*Math.sin(v*2.21),h+.154*g+.153*v,t+.065*v)),.033,ivory,6)
          }
        }
      }
    }
    for(const dir of [-1,1]){
      const n=j+.18*dir
      rib([p(s,n,20.23,.04),p(s,n,21.507,.133),p(s,n,21.904,.156)],.034,ivory)
      rib([p(s,n,20.279,.069),p(s,n,20.379,.102)],.057,milk)
    }
  }
  // Inboard ashlar strip with the two shields cut back under the
  // projecting consoles. The outside is overlapped by the respond.
  const panel=(s<0?678:1528)
  const r=opening.width*.5+.623
  k.grid('canopies',16,37,(u,v)=>{
    const x=r+1.414*u,y=mix(bottom,24.148,v),l=.76+1.02*smooth(v)
    return [lip-.005,y,s*x,(panel+(x-5.401)*116.)/1720,1-(12+(24.18-y)*120)/2294,l]
  })
  for(const x of [5.89,6.278]){
    for(const [w,z,gain] of [[.205,.027,.82],[.192,.062,1.36]]){
      k.grid('canopies',13,12,(u,v)=>{
        const t=2*u-1
        const U=x+t*w
        const y=mix(19.356+.142*Math.abs(t)**1.51,19.747-.014*t*t,v)
        const d=z+.036*Math.sqrt(1-t*t)*Math.sin(v*Math.PI)
        return [lip-d,y,s*U,(panel+2+158*(U-5.608)/1.033)/1720,
          1-(2176+(19.877-y)*96/.81)/2294,gain]
      })
      rib(line(15,a=>pShield(2*a-1)),.019,ivory)
      function pShield(t){return [lip-z,19.351+.142*Math.abs(t)**1.51,s*(x+w*t)]}
    }
  }
}

// Two pairs of small fixed luminaires on the impost and an angled one on
// the projection toward the aisle. The lamp heads are points on both
// negatives, with an unmeasured stand and bracket between them.
export function uplights(k){
  for(const s of [-1,1]){
    for(const [j,n]of mounts.entries()){
      const a=initial+pitch*n
      const [x,,z]=p(s,n,23.632,.364)
      const q=h=>[x,h,z]
      k.rib('iron',[q(23.55),q(24.097)],.031,0x483b33)
      k.box('iron',x,23.592,z,.275,.083,.211,0x534039,s*a)
      const end=bulb(s,n)
      k.rib('iron',[q(23.964),end],.112,0x413d39,9)
      k.rib('lit',[[end[0]+.009,end[1]+.018,end[2]+s*.01],end],j<2?.138:.111,0xfff8ed,10)
      k.grid('lit',12,6,(u,v)=>{
        const a=u*tau,t=(v-.5)*Math.PI,r=.103*Math.cos(t)
        return [end[0]+r*Math.sin(a),end[1]+.104*Math.sin(t),end[2]+r*Math.cos(a),u,v,5.15]
      })
    }
    const wire=line(7,u=>[lip-1.224+u*.605,23.743-.084*Math.sin(Math.PI*u),s*(8.841-2.608*u)])
    k.rib('iron',wire,.012,0x55402b,5)
  }
  const fixture=(a,b,h,r=.11)=>k.rib('iron',[a,b],r,h,10)
  // Spotlight racks on the two choir piers. The narrow brackets come
  // into view on the oblique photographs, not on the frontal axis.
  function rail(s,x0,z0,dirs){
    let prev
    for(const [y,dx,dz,pitch] of dirs){
      const b=[x0,y,s*z0],c=[x0+dx,y+pitch,s*(z0+dz)]
      fixture([x0-.984,y,s*(z0+.08)],b,dark,.038)
      if(prev)fixture(prev,b,0x554a41,.026)
      fixture(b,c,0x211e1d)
      const d=c.map((v,i)=>.075*b[i]+.925*v)
      fixture(d,c,0x302f30,.127)
      fixture(b,[x0+.096,y+pitch*.07,s*(z0+dz*.07)],0x423b34,.126)
      prev=b
    }
  }
  rail(1,141.075,4.83,[[12.04,.724,.328,.261],[11.495,.743,.308,.004],[10.301,.693,.364,-.228]])
  rail(-1,141.032,3.213,[[13.746,.663,-.389,.37],[13.255,.718,-.422,.193],
    [12.905,.682,-.497,.104],[12.082,.752,-.321,-.022],[11.423,.701,-.444,-.236],[10.785,.624,-.585,-.464]])
}
export const mounts=[.349,.852,1.488,3.559,4.011]
export function bulb(s,n){
  const a=p(s,n,24.108,.511)
  return [a[0],a[1],a[2]]
}
