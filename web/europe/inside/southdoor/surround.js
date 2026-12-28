import {respond} from '../bases.js'
import {point,uv,edge,ledge,sill,run,wall,top,span,line,mix} from './parts.js'

// Intrados of the measured 3.93 m opening. The dimensions include the
// jambs. The 0.74 m panes end at the inner arris, not at the wall face.
export const apex=sill+22.54
const spring=apex-3.182
const section=[
 [1.807,.008,.446],[1.828,.055,.64],[1.838,.135,.84],
 [1.903,.192,.761],[1.925,.235,.316],[1.957,.249,.39],
 [1.977,.379,.702],[2.051,.423,.921],[2.086,.474,.531],
 [2.106,.5,.499],[2.125,.617,.53],[2.231,.699,.78],
 [2.245,.745,.77],[2.28,.766,.442],[2.311,.792,.513],
 [2.348,.846,.929],[2.42,.932,.646],[2.481,.97,.416],
 [2.526,1.037,.477],[ledge,wall,.914]
]
function shape(a,w){
  const h=3.182+(w-1.965)*.996
  const R=(w*w+h*h)/(2*w),delta=R-w+w*Math.abs(a)
  return spring+Math.sqrt(Math.max(0,R*R-delta*delta))
}
export function windowHead(a){return shape(a,1.965)}

// The sloping sill has four joints. Two narrow, unequal bays are
// visible between the central upright and the foot of each light.
function inclined({k}){
  const rows=[0,.211,.365,.538,.817,1]
  const p=(u,v,d=0)=>{
    const r=mix(ledge,1.965,v)
    return [...point((2*u-1)*r,mix(edge,sill,v),run*(1-v)+d),
      ...uv('sill',u,v),1.31-.273*Math.pow(2*u-1,8)]
  }
  for(let i=1;i<rows.length;i++){
    const a=rows[i-1],b=rows[i]
    k.grid('exitPortal',12,1,(u,v)=>p(u,mix(a,b,v)),0xfff9f5)
    if(i>1)k.rib('dusk',[p(0,a,.004).slice(0,3),p(1,a,.004).slice(0,3)],.0046,0x6b6361,5)
  }
}
function reveals({k,relief}){
  // The moulded arch turns down each side of every true aperture.
  // An extra flat return below the jamb closes the gap over the lintel.
  const course=(r,d)=>Math.max(edge,sill-(sill-edge)*d/run)
  for(const side of [-1,1]){
    for(let i=1;i<section.length;i++){
      const [a,b,c]=section[i-1],[A,B,C]=section[i]
      const interpolate=u=>[mix(a,A,u),mix(b,B,u),mix(c,C,u)]
      k.grid('ashlar',1,16,(u,v)=>{
        const [r,d,g]=interpolate(u),y=mix(edge,spring,v)
        return [...point(side*r,y,d),.217+(r+d)*.235,y/4.21,g]
      },0xb7a69b)
      k.grid('stone',36,1,(u,v)=>{
        const [r,d,g]=interpolate(v),h=shape(u,r)
        return [...point(side*r*u,h,d),1.41*u,(r+d)*.268,g]
      },0xc6b4a7)
    }
    for(const [r,d,t] of [[1.87,.163,.069],[2.017,.408,.075],[2.229,.687,.066],[2.392,.894,.092]]){
      const curve=line(21,t=>[side*r*(1-t),shape(1-t,r)])
      relief('stone',[[side*r,course(r,d)],...curve],d,t,0x9c897c,9)
    }
    // Stone cheeks grow out to the arch as the window widens.
    const junction=side<0?span[0]:span[1]
    const u=side*ledge
    k.grid('ashlar',1,10,(p,v)=>{
      const x=mix(u,junction,p),y=mix(edge,top,v)
      return [...point(x,y,wall),x/3.87,y/4.21,.94]
    },0xbdaea3)
  }
  k.grid('ashlar',68,3,(u,v)=>{
    const x=(2*u-1)*ledge
    const y=mix(shape(2*u-1,ledge),top,v)
    return [...point(x,y,wall),x/3.87,y/4.21,.82]
  },0xbdaea3)
}
export function masonry(f){
  inclined(f)
  reveals(f)
  // The photograph labelled IT25 15 confirms the engaged shaft west
  // of the exit. The opposite corner shaft is built with the altars.
  respond({grid:(key,n,m,points)=>{
    f.k.grid(key,n,m,(u,v)=>{
      const [x,y,z,s,t,g]=points(u,v)
      const shift=7.2*Math.min(1,Math.max(0,(y-1.243)/14.19))
      return [x,y+shift,z,s,(y+shift)/17.55,.907*g]
    })
  }},107.2,1,38.4)
}
