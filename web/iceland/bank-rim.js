// Cross sections on the inside and outside of the bend. The drone
// footprint gives the wet edge. Individual joints and the thickness of
// the turf behind it are estimates, never a depth measurement.
import {MathUtils} from 'three'

const {lerp,smoothstep}=MathUtils
const {sin,cos,abs,floor,hypot}=Math
function joint(x){
  const k=x-floor(x)
  return 1-smoothstep(Math.min(k,1-k),.008,.104)
}

export function riverBrow(ground,course){
  const position=[],uv=[],indices=[]
  function strip(length,across,sample){
    const first=position.length/3
    for(let j=0;j<=across;j++)for(let i=0;i<=length;i++){
      const [e,n,h,plant,dry]=sample(i/length,j/across)
      const m=position.length/3
      position.push(-e,h,n)
      uv.push(-3-dry,plant)
      if(i&&j){
        const left=m-length-2
        indices.push(left,left+length+1,left+1,left+1,left+length+1,m)
      }
    }
    if(first+(length+1)*(across+1)!==position.length/3)throw Error('Incomplete river shoulder')
  }

  // Upstream, the water is only a few centimetres below the grass.
  // Offset the wet contour, finishing under the surveyed dry surface.
  strip(203,36,(u,v)=>{
    const e=46.62+11.14*u
    const d=e-51.5
    const line=-6.063+.219*d-.0068*d*d-.118*smoothstep(e,55.66,57.42)
    const water=9.343-.0449*d
    const lip=.071*cos(4.16*e)+.064*sin(7.9*e+.35)+.035*sin(19.6*e)
    const distance=-.69+2.04*v
    const n=line+lip-distance
    const site=ground.elevation(e,n)
    const gap=joint(e*1.91+.13*sin(e*6.5)+.39*n)
    const vein=joint(.71*e+.88*n+.12*sin(e*2.65))
    const dirt=.074*cos(e*2.03+5.64*n)+.048*sin(6.12*e-3.26*n)+.024*cos(11.64*e+13.8*n)
    const seat=smoothstep(distance,-.49,-.03)
    const cap=smoothstep(distance,-.04,.36)*(1-smoothstep(distance,.41,.89))
    const shape=.052+dirt-.078*gap-.043*vein+.047*cap
    const soil=smoothstep(distance,.13,.82)
    const y=lerp(water+shape-.32*(1-seat),site+.062+1.13*dirt,soil)
    const edge=smoothstep(Math.min(u,1-u),0,.061)*smoothstep(Math.min(v,1-v),0,.14)
    const scale=1-smoothstep(e,57.15,57.74)
    const h=lerp(Math.min(site-.19,water-.44),y,edge*scale)
    const top=.5+.32*cos(2.57*e+.74*n)+.19*sin(6.14*e-4.86*n)
    const green=seat*Math.max(.74*soil,smoothstep(h-water+.12*cap,.0,.19))*(.43+.57*top)
    return [e,n,h,green,smoothstep(distance+.14*cos(e*3.92)+dirt,.021,.72)]
  })

  // Follow the outer stream, whose tangent turns sharply towards the
  // lower shelf. The wet skirt is set below it. The face and cap can
  // project over that skirt, but stay outside the active lanes.
  strip(130,38,(u,v)=>{
    const [x,z,water]=course(u)
    const a=course(Math.max(0,u-.007)),b=course(Math.min(1,u+.007))
    const de=b[0]-a[0],dn=b[1]-a[1],r=hypot(de,dn)
    const line=10.73*u+.21*sin(17.3*u)
    const rib=joint(line+.43*v)+.48*joint(line*.54-1.26*v)
    const shelf=.57+.29*cos(39.1*u)+.16*sin(81.5*u)
    const tooth=.089*sin(25.1*u+.37)+.043*sin(76.4*u)-.035*joint(line)
    const d=.013+1.76*v+.076*sin(v*6.28)+tooth*smoothstep(v,0,.23)
    const e=x+dn*d/r,n=z-de*d/r
    const y=ground.elevation(e,n)
    const slope=.087*cos(16.7*v+16.43*u)+.043*sin(8.48*e+4.71*n)
    const climb=smoothstep(v,.051,.217)
    const shoulder=smoothstep(u,.026,.149)*(1-smoothstep(u,.652,.887))
    const rise=.18+.34*shelf+.17*cos(9.33*u)+slope-.112*Math.min(1.16,rib)
    // Leave the lower of the two rapids visible over the near shoulder.
    const hollow=.32*smoothstep(d,.43,.66)*(1-smoothstep(d,1.11,1.41))
      *smoothstep(u,.105,.21)*(1-smoothstep(u,.36,.53))
    const rock=water-.327+climb*(.31+shoulder*rise)-.31*smoothstep(v,.23,.69)-hollow
    const margin=smoothstep(Math.min(u,1-u),0,.111)*(1-smoothstep(v,.38,.91))
    const limit=water-.24+.055*shelf+.41*smoothstep(d,.184,.395)
    const front=lerp(Math.min(rock,limit),rock,smoothstep(d,.39,.49))
    const h=lerp(Math.min(y-.139,water-.47),front,margin)
    const green=smoothstep(h-water,.06,.39)*(.56+.44*shelf)
    return [e,n,h,green,smoothstep(d,.64,1.49)]
  })
  return {position:Float32Array.from(position),uv:Float32Array.from(uv),indices:Uint16Array.from(indices)}
}

function fissure(e,y){
  const z=y+.047*sin(e*6.73+y*2.66)+.024*sin(e*17.22)
  const a=1.47*e+.155*sin(3.41*e)+.16*z+.093*cos(z*5.19+e*3.16)
  const b=1.21*z+.23*cos(2.04*e+.37*z)-.12*e
  const rand=s=>{
    const x=4372.619*sin(s)
    return x-floor(x)
  }
  let nearest=8,second=8,value=0,overhang=0
  for(let j=floor(b)-1;j<=floor(b)+1;j++)for(let i=floor(a)-1;i<=floor(a)+1;i++){
    const k=i*57.417+j*11.773
    const x=a-i-.17-.66*rand(k),t=b-j-.12-.76*rand(k+3.95)
    const dist=Math.max(abs(x+.15*t),abs(t-.18*x))+.171*hypot(x,t)
    if(dist>=second)continue
    if(dist>=nearest){second=dist;continue}
    second=nearest;nearest=dist
    value=rand(k+7.823)
    overhang=smoothstep(t,-.23,.41)*(.29+.71*rand(k-2.379))
  }
  const face=smoothstep(second-nearest,.0,.19)
  return [value*face,overhang*face,1-face]
}

// At the downstream end of the measured face the cameras see different
// overlapping lips. Keep the fitted end intact. Build the hidden side
// in the heightfield's own frame and blend out before the path and rope.
export function outerBlocks(ground){
  const position=[],uv=[],indices=[]
  const nx=134,ny=123
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
    const e=66.41+5.59*i/nx,n=-8.54+5.69*j/ny
    const y=ground.elevation(e,n)
    const margin=smoothstep(Math.min(nx-i,i,j,ny-j),0,11)
    const shoulder=smoothstep(e+.24*(n+6),67.37,68.36)*(1-smoothstep(e,70.49,71.87))
    const rock=smoothstep(y,2.69,4.38)*(1-smoothstep(y,7.37,8.46))
    const mask=rock*shoulder*margin*smoothstep(n,-8.43,-7.34)
    const [plate,cap,seam]=fissure(e,y+.467*n)
    const variation=.074*cos(7.99*e+1.18*y)+.086*sin(e*3.82-n*1.76)
    const fine=.021*sin(e*15.67+n*7.43)+.018*cos(21.52*e-7.11*y)
    const slab=.17+.32*plate+.063*cap+variation+fine-.09*seam
    // Run a thin skin behind each block. A displaced upper edge alone
    // exposed a smooth strip of the coarse support between the two grids.
    const behind=smoothstep(e+.12*(n+6),66.42,66.89)*(1-smoothstep(e,70.87,71.93))
    const returnFace=behind*margin*smoothstep(y,2.63,3.68)*(1-smoothstep(y,7.83,8.74))
    const floor=returnFace*(.18+.036*plate+.014*sin(e*11.1+5*y))
    const edge=n+mask*(.07+.56*slab)
    const h=y-.135+Math.max(floor,mask*(.182+.43*slab))
    const damp=.57+.19*cos(4.18*e-.61*y)+.21*sin(e*5.12+y*2.77)
    const moss=smoothstep(y,3.7,7.61)*cap*damp+.61*smoothstep(y,6.61,7.89)
    const pressure=Math.min(1,Math.max(.58*returnFace,mask)*(.62+.41*plate-.33*seam))
    const m=position.length/3
    position.push(-e,h,edge)
    uv.push(-5-pressure,Math.min(1,moss*(1-.52*seam)))
    if(i&&j){
      indices.push(m-nx-2,m-nx-1,m-1,m-1,m-nx-1,m)
    }
  }
  return {position:Float32Array.from(position),uv:Float32Array.from(uv),indices:Uint16Array.from(indices)}
}

