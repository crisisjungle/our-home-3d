// Solari's Cristo alla colonna. Coordinates up to the top of the shaft
// are measured from the underside of the signed slab, in metres.
import body from './solari.bin'
import {frame,rectangle,stone} from './frame.js'
import {signedFigure,octagon} from './apostle.js'
import {line,tau} from '../stone.js'

const front=frame(113.75,28.87,-1.5959)
const datum=1.825
const x=-.041,z=-.218
const white=0xfaf8f3,marble=0xf0f0ed
export function solariBlocks(X,Z){
  return Math.abs(X-front.x)<1&&Math.abs(Z-front.z)<1&&rectangle(front,X,Z,.477,.418,.336)
}

function disc(k,p){
  // The metal nimbus leans above the head. The three fitted ellipses
  // give a radius of 134 mm, yaw 18.6 degrees and inclination -39.7.
  const s=Math.sin(.325),c=Math.cos(.325),a=Math.sin(-.693),b=Math.cos(-.693)
  function local(u,v,d){
    return p(-.18+c*u-s*a*v+s*b*d,1.773+b*v+a*d,.183-s*u-c*a*v+c*b*d)
  }
  function circle(r,t,d){return local(r*Math.cos(t),r*Math.sin(t),d)}
  for(const side of [-1,1])k.grid('alloy',48,1,(u,v)=>circle(v*.132,tau*u,side*.00155),side<0?0x897460:0x71342a)
  for(let j=0;j<4;j++){
    const dir=j*Math.PI/2
    k.grid('alloy',9,1,(u,v)=>circle(.131*v,dir+(u-.5)*.52,.00194),0xb4a481)
  }
  k.rib('alloy',line(48,u=>circle(.1325,tau*u,0)),.0035,0x45372f,7)
  k.rib('iron',[local(0,0,-.012),local(0,0,.074)],.003,0x433734,6)
  k.rib('iron',[local(0,0,-.009),local(0,0,-.004)],.006,0x4d4139,7)
}
function straps(k,p){
  function arc(rows,r,col=white){k.rib('solariStone',rows.map(q=>p(...q)),r,col,8)}
  const knot=-2.23
  // Two thin loops and the trailing end can be seen on the back of the
  // shaft. Keep the gap below the wrist between the two loops open.
  for(const [h,r] of [[1.11,.007],[1.156,.004]]){
    arc(line(38,t=>[x+.089*Math.sin(t*tau),h+.003*Math.sin(3*t*tau),z+.089*Math.cos(t*tau)]),r)
  }
  for(const s of [-1,1]){
    const side=s>0?.043:-.083
    arc(line(22,t=>[side+.013*Math.cos(t*tau),1.135+.038*Math.sin(t*tau),-.099+.034*Math.cos(t*tau)]),.006)
    arc([[x+s*.084,1.124,z],[x+s*.078,1.124,-.157],[side,1.137,-.127]],.006)
    arc([[x+s*.085,1.096,z+.014],[x+s*.087,1.092,-.155],[side,1.108,-.118]],.006)
  }
  const s=Math.sin(knot),c=Math.cos(knot)
  const off=(u,y,r)=>[x+s*r+c*u,y,z+c*r-s*u]
  arc(line(25,t=>off(.019+.021*Math.cos(tau*t),1.08+.041*Math.sin(tau*t),.103+.009*Math.cos(tau*t))),.007)
  arc(line(23,t=>off(-.012+.021*Math.cos(tau*t),1.104+.021*Math.sin(tau*t),.112+.01*Math.sin(tau*t))),.008)
  arc([[-.021,1.108,.096],[-.04,1.094,.109],[-.037,1.078,.117],[-.022,1.057,.118],
    [-.012,1.024,.113],[-.032,.993,.121],[-.026,.962,.114],[-.019,.936,.102],[-.04,.901,.106],
    [-.047,.872,.115],[-.039,.831,.12]].map(a=>off(...a)),[.007,.007,.009,.007,.008,.008,.007,.007,.008,.007,.009])
  arc([[-.015,1.094,.107],[-.021,1.068,.115],[-.009,1.049,.114],[.002,1.019,.105],
    [-.012,.985,.102],[-.008,.952,.102],[-.002,.934,.104]].map(a=>off(...a)),.006)
}
function column(k,p){
  const center=-.054,d=-.18
  // The two Latin inscriptions belong to separate stone planes.
  function text(u0,u1,y0,y1,dist,y,Y){
    k.grid('solariCut',1,1,(u,v)=>[...p(u0+(u1-u0)*u,y0+(y1-y0)*v,dist),
      (1296.5+367*u)/1664,1-(Y-(Y-y)*v)/1280,1.09])
  }
  octagon(k,p,[[0,.371,.299,.009,.52],[.006,.375,.305,.008,.92],
    [.062,.375,.305,.006,.94],[.067,.37,.301,.005,1.2]],'solariStone',white)
  text(-.367,.367,.004,.063,.3056,501,563)
  const post=(a,y,e)=>p(a+center,y,e+d)
  octagon(k,post,[
    [.065,.17,.123,.006,.53],[.071,.17,.123,.005,.97],[.112,.17,.123,.005,.96],
    [.119,.17,.123,.003,1.2],[.124,.163,.116,.004,.68],[.153,.138,.09,.004,1.24],
    [.158,.138,.09,.003,.8],[.568,.138,.09,.003,.82],[.573,.138,.09,.003,.61],
    [.593,.155,.105,.002,1.01],[.605,.173,.119,.003,.6],[.612,.178,.122,.004,1.12],
    [.636,.178,.122,.005,.97],[.642,.172,.119,.003,1.32]
  ],'solariStone',marble)
  text(center-.134,center+.134,.158,.566,d+.0907,16,496)
  const [X,,Z]=p(x,0,z)
  const rows=[
    [.641,.129,.58],[.649,.129,.97],[.657,.12,1.14],[.664,.117,.71],
    [.668,.108,.68],[.675,.115,1.12],[.681,.118,1.12],[.685,.114,.86],[.69,.105,.83],
    [.694,.109,1.24],[.698,.107,.89],[.707,.09,1.05],[.724,.087,.85],[.91,.086,.83],
    [1.126,.085,.76],[1.365,.083,.82],[1.924,.078,1.04],[1.932,.078,.64],[1.935,.081,.88],
    [1.939,.082,1.22],[1.941,.085,.76],[1.944,.087,.97],[1.948,.087,1.13],[1.95,.084,1.21],[1.95,0,1.12]]
  k.lathe('solariStone',X,Z,rows.map(([y,r,a])=>[y+datum,r,a]),36,marble)
  straps(k,p)
}
export function solari(k,group,mats){
  // 33:18 and 33:38 in the 2026 walking tour. The two recessed dark
  // courses are visible on both faces. The part below the second one
  // runs past the lower edge of the shot and is left unornamented.
  const {block}=stone(k,front)
  const plain=mats.solariCut.clone(),map=plain.map.clone()
  map.offset.set(.785,.008)
  map.repeat.set(.207,.411)
  plain.map=plain.emissiveMap=map
  mats.solariStone=plain
  const deck=(y,Y,w,d,color,key='dusk')=>block(-w,w,y,Y,-d,d,color,key)
  deck(.001,1.185,.4765,.4175,0xe1dbd2)
  deck(1.184,1.215,.462,.402,0x272522)
  deck(1.214,1.679,.4765,.4175,0xeee6d9)
  deck(1.678,1.71,.461,.402,0x211e1b)
  deck(1.709,datum,.4765,.4175,0xf3ebdd)
  const p=(u,y,d)=>front.point(u,y+datum,d)
  signedFigure(group,mats.solariCut,'克里斯托福罗·索拉里 · 受缚基督',body,front,datum,1.55,.64)
  disc(k,p)
  column(k,p)
}
