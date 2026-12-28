import {random} from '../outside-art.js'

export const minLift=6,maxLift=30,perBundle=88
export const canopyCapacity=maxLift*perBundle
// All distances in metres. Keep the original lift per bundle and shoulder
// width while supporting smaller envelopes on more closely spaced lines.
export const radius=.477,pitch=1.314
const spacing=2*radius+.071
export const tie=1.32 // distance to bottom of knot, in balloon radii
// Pigments span warm reds and yellows, cool blues and a smaller number
// of greens. Neighbouring values prevent identical repeats in large runs.
const colors=[
  0xea2941,0xf94c39,0xc72142,0xe43d22,0xff7733,0xff9c19,0xfcb927,
  0xffd629,0xffe758,0xf4e53b,0xb4d949,0x63c558,0x19b384,0x20bfb9,
  0x45bde6,0x2a9ee1,0x2976d8,0x455ac6,0x37469c,0x7552b7,0xa458be,
  0xd54492,0xf67891,0xe52d62
]
// Rest positions on a relaxed sunflower lattice. A lift command must always
// leave each balloon supported, even halfway through reinflation.
export function packing(){
  const randomFn=random(901755),columns=[],possible=[]
  const angle=Math.PI*(3-Math.sqrt(5))
  for(let i=0;i<510;i++){
    const a=i*angle,r=.568*spacing*Math.sqrt(i+.5)
    columns.push({x:r*Math.cos(a),z:r*Math.sin(a),levels:[],released:[]})
  }
  // Relax only neighbouring seeds. They cannot move a whole lattice step,
  // so there is no need to revisit the entire disc on every pass.
  const neighbours=columns.map((a,i)=>columns.slice(0,i).filter(b=>
    (a.x-b.x)**2+(a.z-b.z)**2<(1.75*spacing)**2))
  for(let pass=0;pass<85;pass++){
    let overlap=0
    for(let i=1;i<columns.length;i++){
      const a=columns[i]
      for(const b of neighbours[i]){
        const dx=a.x-b.x,dz=a.z-b.z,d2=dx*dx+dz*dz
        if(d2>=spacing**2)continue
        const d=Math.sqrt(d2),s=(spacing-d)/d*.5
        a.x+=dx*s;b.x-=dx*s;a.z+=dz*s;b.z-=dz*s;overlap=Math.max(overlap,s)
      }
    }
    if(overlap<.0001)break
  }
  for(const column of columns){
    const {x,z}=column,r2=x*x+z*z
    // The innermost strings carry balloons close to the chimney. Each
    // successive ring starts higher, rolling into the wide shoulder.
    const r=Math.sqrt(r2),bend=Math.max(0,r-5.3)
    const foot=2.38+.83*r+.058*r2+.057*bend*bend+randomFn()*.68*pitch
    // The long outside lines bow just clear of the lower, inner knots.
    column.flare=Math.min(1,r2/49)
    // A rounded cap, with small drifts along the rim. Order always grows
    // along a string, so removing any bundle still leaves a supported load.
    const flank=.046*Math.sin(x*.68+z*.46)+.038*Math.sin(z*1.21-x*.33)
    const crown=.17*Math.sin(x*.81-z*.39)+.13*Math.cos(z*1.07+x*.52)
    const side=r*Math.sqrt(1+flank)
    for(let j=0;j<21;j++){
      const y=foot+pitch*j
      // Find the smallest rounded dome which can contain this knot.
      // Its shoulder rises with its radius as the winch adds bundles.
      let lo=side,hi=side+y
      for(let k=0;k<13;k++){
        const mid=(lo+hi)*.5
        const cap=mid*(1-(side/mid)**2.32)**(1/2.32)
        if(y>2.55+1.61*mid+1.1*cap+crown)lo=mid
        else hi=mid
      }
      const order=hi+.012*j+randomFn()*.007
      const dye=colors[Math.floor(randomFn()*colors.length)]
      const size=(.655+.345*Math.cbrt(randomFn()))*radius
      possible.push({column,x,z,y,size,order,dye})
    }
  }
  const slots=possible.sort((a,b)=>a.order-b.order).slice(0,canopyCapacity)
  for(const [index,slot] of slots.entries()){
    slot.index=index;slot.scale=0;slot.delay=0;slot.below=slot.column.levels.at(-1);slot.column.levels.push(slot)
  }
  return {slots,columns:columns.filter(c=>c.levels.length)}
}

// Each column has one load-bearing guy; the higher balloons form a train.
// The knot fan bows below the bottom envelope and is constrained to its reel.
export function strand(s,u,out=[],up=null){
  const flare=s.column.flare,x=s.x*.032,z=s.z*.032
  const w=u*(1+(.11+.26*flare+.62*u)*(1-u))
  const knot=s.size*tie*(up?s.scale:1)
  const h=up?s.py-knot*s.uy:s.y-knot
  const y=h*u*(1-(.09+.1*flare)*(1-u))
  const fade=Math.max(0,Math.min(1,(y-3.7)/1.5))
  const sag=3.48*u*(1-u)**2*(1-fade*fade*(3-2*fade))
  out[0]=x+((up?s.px-knot*s.ux:s.x)-x)*w+(up?s.column.bowX*sag:0)
  out[2]=z+((up?s.pz-knot*s.uz:s.z)-z)*w+(up?s.column.bowZ*sag:0)
  // The windward line must clear the swivel even at maximum heel.
  out[1]=up?Math.max(y,(1.54*u-up.x*out[0]-up.z*out[2])/up.y):y
  return out
}

// The short ties start on the crown below and end at the next knot.
// After a cut each loose string belongs to the free balloon in world space.
export function ties(column,put){
  for(const s of column.levels){
    if(s.scale<=.001)break
    const b=s.below
    if(b)put((b.py??b.y)+1.12*b.size*b.scale*(b.uy??1),(s.py??s.y)-s.size*s.scale*tie*(s.uy??1),b,s)
  }
}
export function aerostat(onCut){
  const {columns,slots}=packing()
  const loose=[]
  let total=0,serial=0,changed=0
  function reset(){
    total=changed=serial=loose.length=0
    for(const c of columns){c.clearance=Infinity;c.released.length=0}
    for(const s of slots)s.fill=s.scale=s.delay=0
  }
  function setLift(bundles,instant=false){
    const next=Math.round(Math.max(minLift,Math.min(maxLift,bundles)))*perBundle
    if(instant){
      reset()
      for(let i=0;i<next;i++)slots[i].scale=slots[i].fill=1
    }else if(next!==total){
      serial++;changed=next-total
      for(let i=next;i<total;i++){
        const s=slots[i]
        if(s.scale>.001){
          onCut?.(s,serial)
          loose.push({s,scale:s.scale,y:s.y,age:0,serial})
        }
        s.scale=s.fill=0
      }
      for(let i=total;i<next;i++){
        const s=slots[i]
        s.delay=.084+.012*(s.y-5)+.08*Math.sin(s.index*7.77)
      }
    }
    total=next
  }
  function tick(dt){
    // Temporarily reserve the old knot while the free balloon clears it.
    // The reservation stays on the rack. The balloon itself never does.
    for(const c of columns){c.clearance=Infinity;c.released.length=0}
    let n=0
    for(const a of loose){
      a.age+=dt
      if(a.age>=.78)continue
      a.s.column.clearance=Math.min(a.s.column.clearance,a.y)
      a.s.column.released.push(a)
      loose[n++]=a
    }
    loose.length=n
    if(n)for(const c of columns)if(c.released.length>1)c.released.sort((a,b)=>a.y-b.y)
    let count=0
    for(let i=0;i<total;i++){
      const s=slots[i]
      if(s.fill===1){count++;continue}
      const time=Math.max(0,dt-s.delay)
      s.delay=Math.max(0,s.delay-dt)
      if(s.y>=s.column.clearance||s.below&&s.below.scale<.1)continue
      s.fill=Math.min(1,(s.fill||0)+time*(1.39+.16*Math.sin(4.61*i)))
      s.scale=s.fill*s.fill*(3-2*s.fill)
      if(s.scale===1)count++
    }
    return count
  }
  return {slots,columns,loose,setLift,tick,reset,get total(){return total},get serial(){return serial},get changed(){return changed}}
}
