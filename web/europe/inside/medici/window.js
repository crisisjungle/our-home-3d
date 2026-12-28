// San Giacomo Maggiore, V10 / s XI. U is positive to the visitor's
// right (west) and d is measured out from the glazing, not the altar.
// Values are in metres. The petal layout is traced in giacomo.webp.
import sizes from './sizes.json' with {type:'json'}
import {line,crown,tau} from '../stone.js'
import {respond} from '../bases.js'

const {p,step,marks}=sizes
const {recess,sill,edge}=p
const x0=83.2-p.light,width=3.93,h=22.54,r=width/2
const head=2.44,spring=sill+h-head,outer=2.535
const grey=0x695d4b,ivory=0xbba186,shadow=0x332c25,carbon=0x191618
const W=(x,y,d)=>[x0-x,y,38.4+recess-d]
const mix=(a,b,t)=>a+(b-a)*t
const arc=(a,v)=>spring+crown(v,a,head+a-r)
const lip=.157,full=recess+lip
const fall=d=>mix(sill,edge,d/full)

const splayGain=y=>.286+.714*Math.min(1,Math.max(0,(11.41-y)/6.33))
export function mediciWall(k,start,end,tint){
  const a=x0-outer,b=x0+outer
  const top=30.486
  for(const [l,L,y,Y]of [[start,a,0,45.6],[b,end,0,45.6],[a,b,0,edge],[a,b,top,45.6]]){
    // These four solids have a single front skin. A second coplanar
    // face shimmers against the jamb in long shots from the crossing.
    const z=38.4+recess+.115
    k.quad('ashlar',[L,y,z],[l,y,z],[l,Y,z],[L,Y,z],tint)
    if(l===start||L===end){
      const x=l===start?l:L
      k.quad('ashlar',[x,y,38.4],[x,y,z],[x,Y,z],[x,Y,38.4],tint)
    }
    k.grid('ashlar',13,18,(u,v)=>{
      const x=mix(l,L,u),h=mix(y,Y,v)
      const shade=.983-.236*Math.exp(-4.8*Math.max(0,Math.abs(83.2-x)-1.29)-3.4*Math.max(0,h-4.1))
      return [x,h,38.4,u,v,shade*splayGain(h)]
    },0xf0c59f)
  }
  k.grid('ashlar',52,2,(u,v)=>{
    const t=u*2-1,y=mix(arc(outer,t),top,v)
    return [...W(t*outer,y,recess),u*1.64,y/3.46,.321]
  },tint)
}
function returns(k,rod){
  // Sections through the sloping sill and the engaged shafts. The
  // darker arris at the back is level with the lowest painted panel.
  const profile=[
    [1.811,.002,.46],[1.839,.031,.61],[1.864,.06,.78],[1.876,.094,.74],
    [1.93,.137,.555],[1.967,.158,.714],[2.002,.201,.706],[2.018,.232,.812],
    [2.08,.294,.486],[2.123,.322,.413],[2.162,.382,.722],[2.187,.456,.81],
    [2.218,.543,.584],[2.247,.59,.62],[2.282,.646,.417],[2.337,.707,.76],
    [2.386,.756,.779],[2.426,.88,.609],[outer,1,.894]
  ]
  for(const s of [-1,1]){
    for(let i=1;i<profile.length;i++){
      const section=u=>{
        const [a,z,g]=profile[i-1].map((x,j)=>mix(x,profile[i][j],u))
        const d=z*recess
        return {a,d,g}
      }
      k.grid('ashlar',1,10,(u,v)=>{
        const {a,d,g}=section(u),y=mix(fall(d),spring,v)
        return [...W(s*a,y,d),(a+d)/3.16,y/3.81,g*splayGain(y)]
      },ivory)
      k.grid('ashlar',1,1,(u,v)=>{
        const {a,d,g}=section(u),y=mix(edge,fall(d),v)
        return [...W(s*a,y,d),(a+d)/3.16,y/3.81,g*.78]
      },ivory)
      k.grid('ashlar',26,1,(u,v)=>{
        const {a,d,g}=section(v),y=arc(a,u)
        return [...W(s*a*u,y,d),u*1.31,(a+d)/3.16,g*.422]
      },ivory)
    }
    for(const [i,w]of [[2,.051],[6,.066],[11,.074],[16,.081]]){
      const [a,z]=profile[i],d=z*recess
      rod([[s*a,fall(d)-sill],...line(20,t=>[s*a*(1-t),arc(a,1-t)-sill])],w,d,grey,8)
    }
  }
  const ramp=(t,v)=>W((t*2-1)*mix(1.811,outer,v),mix(sill,edge,v),mix(.001,full,v))
  k.grid('ashlar',24,6,(u,v)=>[...ramp(u,v),u*1.34,.663*v,.61+.343*v-.31*(2*u-1)**8],ivory)
  for(const v of [.218,.436,.614,.84])k.rib('dusk',[ramp(0,v),ramp(1,v)],.008,shadow,5)
  for(const [a,y,H,d,c]of [[3.07,-.197,.073,.136,grey],[3.085,-.132,.058,.183,ivory],
    [3.066,-.078,.049,.155,grey],[3.122,-.038,.049,.234,ivory]]){
    k.box('stone',83.2,edge+y,38.4-d/2,a*2,H,d,c)
  }
  for(const x of [78.4,88])respond({grid:(key,n,m,fn)=>{
    k.grid(key,n,m,(u,v)=>{
      const [X,y,z,U,V,g]=fn(u,v)
      const h=y+7.20*Math.min(1,Math.max(0,(y-1.243)/14.19))
      return [X,h,z,U,h/17.55,g*.744*splayGain(h)]
    },0xffdfbb)
  }},x,1,38.53,.938)
}

export function giacomo(k){
  const rod=(q,w,d,c=grey,n=6,mat='stone')=>k.rib(mat,q.map(([x,y])=>W(x,y+sill,d)),w,c,n)
  returns(k,rod)
  k.grid('giacomoLight',54,20,(u,v)=>{
    const a=2*u-1,y=mix(marks[1],arc(r,a)-sill,v)
    return [...W(a*r,y+sill,.003),u,y/h,1.492]
  })
  // Zairon's photograph looks past the left end of the pediment.
  // It supplies the full, previously occluded lowest bishop. Keep a
  // separate plate so the two photographic licences remain distinct.
  const L=-1.5*step-sizes.net/2,R=L+sizes.net
  for(const [a,b]of [[-r,L],[R,r]]){
    k.grid('giacomoLight',5,2,(u,v)=>{
      const x=mix(a,b,u),y=marks[1]*v
      return [...W(x,sill+y,.003),x/width+.5,y/h,1.492]
    })
  }
  k.grid('giacomoLeft',8,5,(u,v)=>[...W(mix(L,R,u),sill+marks[1]*v,.003),u,v,1.43])
  // Each member either hits the opening or closes on itself. Lead bars
  // are separate from the smaller stone arcs at the middle crossband.
  const circle=(x,y,a,n=24)=>line(n,t=>[x+a*Math.sin(t*tau),y+a*Math.cos(t*tau)])
  const cusp=(x,y,a,b)=>line(18,t=>{
    const s=2*t-1
    return [x+a*s,y+b*Math.sqrt(Math.max(0,(1-Math.abs(s))*(1+.156*Math.abs(s))))]
  })
  const mould=(x,y,a,b)=>{
    rod(cusp(x,y,a,b),.04,.122)
    rod(cusp(x,y,a-.033,b-.049),.017,.066,shadow,5)
  }
  for(const j of [-1,0,1]){
    const Y=j===0?19.614:20.492
    const x=step*j
    for(const [w,d,col]of [[.101,.109,shadow],[.048,.208,grey],[.017,.239,ivory]])
      rod([[x,-.106-d],[x,Y]],w,d,col,8)
  }
  for(const j of [-1.5,-.5,.5,1.5]){
    const x=j*step,inner=Math.abs(j)<1
    const bar=y=>rod([[x-.409,y],[x+.409,y]],.018,.05,carbon,5,'iron')
    for(const [i,y]of marks.entries()){
      if(i===0||i===6&&!inner||i===7&&inner)continue
      bar(y)
    }
    // The shields are higher than the two flanking panels marked
    // PIVS IIII and PONT MAX. The inner quatrefoils also sit higher.
    const y=inner?marks[6]:marks[5]
    rod([[x-.429,y],[x+.429,y]],.034,.114)
    for(const s of [-1,1])mould(x+.199*s,y,.196,.375)
    mould(x,y+.331,.411,1.773)
    rod(line(36,t=>{
      const a=t*tau,w=.351*(.849+.151*Math.cos(4*a))
      return [x+w*Math.sin(a),y+1.218+w*Math.cos(a)]
    }),.025,.115,grey,6)
    for(const s of [-1,1]){
      const v=x+s*.39
      rod([[v,y+.32],[v,y+1.703],[v-.083*s,y+1.974],[v-.21*s,y+2.19],[x,y+2.61]],.018,.088,shadow)
      rod([[x+s*.073,y+2.015],[x+s*.123,y+2.827],[x+s*.208,y+3.26],[x+s*.22,y+3.635]],.024,.126)
    }
    const top=inner?19.115:19.887
    for(const s of [-1,1])mould(x+s*.179,top-.116,.189,.314)
    mould(x,top-.054,.402,.664)
    rod(circle(x,top+.421,.205),.024,.138)
  }
  // Five roundels with paired putti and a separate central cherub.
  const origin=21.201
  for(const [a,w,d,col]of [[1.218,.063,.136,grey],[1.159,.04,.191,ivory],[1.112,.026,.08,shadow],[.356,.038,.14,grey]]){
    rod(circle(0,origin,a,48),w,d,col,8)
  }
  for(let i=0;i<5;i++){
    const a=i*tau/5,x=.744*Math.sin(a),y=origin+.744*Math.cos(a)
    rod(circle(x,y,.407,28),.043,.121,grey)
    rod(circle(x,y,.362,28),.022,.078,shadow)
    rod(line(32,t=>{
      const theta=t*tau+a
      const w=.309*(.855+.145*Math.cos(theta*3-a*3))
      return [x+w*Math.sin(theta),y+w*Math.cos(theta)]
    }),.019,.117)
    const pts=(w,t)=>[w*Math.sin(a+tau/10+t),origin+w*Math.cos(a+tau/10+t)]
    rod([pts(1.108,-.243),pts(.715,0),pts(1.108,.243)],.029,.127,grey)
  }
}
