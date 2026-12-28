// Roman relief on the two long sides of the mensa. Pixel coordinates
// on Dell'Orto's rectified 600 × 196 photograph (mensa.webp). Reverse
// face mirrored from the accessible front. Recess depths estimated.
// The original ten half-octagonal supports remain in sanctuary.js.
import {Color} from 'three'
const warmth=new Color(1.472,1.421,1.306)
const bell=(x,w)=>Math.max(0,1-(x/w)**2)
function carving(a,b){
  // The shafts run up to the spring of the small carved archivolt.
  const x=a-316,d=Math.abs(x)
  let p=0
  if(b>=48&&b<=174){
    const rib=Math.sqrt(bell(d-45,8.1))
    p+=rib*(.044+.0049*Math.cos(1.17*b+x*.834))
    p+=.032*bell(d-45,11)*Math.max(bell(b-164,7),bell(b-54,8))
  }
  if(b<57){
    const r=Math.hypot(x,b-57)
    p+=.042*bell(r-42,9)+.019*bell(r-52,4.3)
  }
  const hood=bell(a-318,10)*bell(b-52,14)
  const robe=bell(a-318-2*Math.sin(.09*b),20)*bell(b-111,54)
  const sleeve=bell(a-310,24)*bell(b-92+.3*x,8)
  const hand=bell(a-294,6)*bell(b-119,13)
  const folds=.0045*Math.sin(.74*a+1.92*Math.sin(b*.19))
  return p+.057*hood+(.068+folds)*robe+.024*sleeve+.031*hand
}

export function altarFront(k,x,y,side){
  // The most closely spaced samples are confined to the central relief.
  // Its flat neighbours only need samples across their light falloff.
  for(const [l,r,n,m] of [[0,252,1,24],[252,382,64,74],[382,600,1,24]]){
    k.grid('mensa',n,m,(u,v)=>{
      const a=l+(r-l)*u,b=196*(1-v)
      const lift=a>252&&a<382?carving(a,b):0
      // Light is reflected along the base under the projecting slab.
      const spill=Math.min(1,Math.max(0,(.241-v)*19))
      const field=Math.min(1,Math.max(0,(Math.abs(a-316)-58)/15))
      return [x+side*(1.063+lift),y+.039+.996*v,-side*(a/600-.5)*2.91,
        a/600,v,1+field*(.245-.959*v+3.805*spill)]
    },warmth)
  }
}

export function altarSlab(k,x,y){
  // The Fabbrica gives 3.40 m × 2.60 m. The narrow bevels are visible
  // at the ends of the monolith in Chor 6 and along the front in Chor 9.
  const profile=[[1.005,1.211,1.62,.52],[1.053,1.242,1.641,.64],
    [1.092,1.285,1.682,.78],[1.1,1.30,1.7,.91],[1.164,1.30,1.7,1.843],
    [1.18,1.289,1.692,2.55]]
  const light=new Color(5.551,4.877,3.493)
  for(const s of [-1,1])for(const a of [0,1]){
    k.grid('stone',1,profile.length-1,(u,v)=>{
      const [h,w,d,q]=profile[Math.round(v*(profile.length-1))],t=s*(2*u-1)
      return [x+(a?t:s)*w,y+h,(a?s:-t)*d,u,v*.074,q]
    },light)
  }
  k.box('stone',x,y+1.172,0,2.578,.013,3.384,new Color(4.732,4.381,3.936))
}
