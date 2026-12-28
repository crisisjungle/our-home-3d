// The meridian and first-bay floor share the same physical cuts. Ground
// coordinate D is measured north from I and X east of the adjusted line.
import blocks from './blocks.json' with {type:'json'}
import {axis,leo,meridian as m} from './profile.js'
const {x:X,z:Z,edge,inner,brass,tablet:[r,w,h]}=m
const b=brass/2,hex=.274,crown=-hex+.039
const lerp=(a,b,s)=>a+(b-a)*s
const smooth=(p,a,b)=>{
  const s=Math.min(1,Math.max(0,(p-a)/(b-a)))
  return s*s*(3-2*s)
}
const withEdge=d=>d<=0?lerp(.165,.32,1+d/hex):d<hex?lerp(.32,edge,d/hex):edge
const borders=(d)=>d<hex?withEdge(d)-.0432:inner
const signs=[]
for(const [d,east,west] of m.markers){
  signs.push({d,left:d,right:d+h,key:east,side:1})
  if(west)signs.push({d,left:d-h,right:d,key:west,side:-1})
}
// Samples located at the arrises of the six-sided end, the eleven tablet
// edges and each station in Tav. 2.11. Always split where the stone changes.
const brassStart=.033,pinRadius=m.pin*.5
const pinWidth=d=>(2*brassStart-Math.abs(d))/Math.sqrt(3)
const boreSteps=24
function bore(k,d,half,hexagon){
  // Map one annulus onto a square (F) or the hexagonal stud (I).
  // There is an actual opening in the brass, only 1 mm in diameter.
  const outer=a=>{
    const arc=hexagon?Math.PI/3:Math.PI/2
    const t=hexagon?a%arc-arc/2:(a+arc*.5)%arc-arc*.5
    return half/Math.cos(t)
  }
  k.grid('alloy',boreSteps,1,(u,v)=>{
    const a=u*Math.PI*2,r=lerp(outer(a),pinRadius,v)
    return at(r*Math.cos(a),d+r*Math.sin(a),.0002*v)
  },hexagon?0xab8259:0xc4ac79)
  k.grid('iron',boreSteps,1,(u,v)=>{
    const a=u*Math.PI*2
    return at(pinRadius*Math.cos(a),d+pinRadius*Math.sin(a),.0002-v*.002)
  },0x201817)
  for(let i=0;i<boreSteps;i++)k.grid('iron',1,1,(u,v)=>{
    const a=(i+v)*Math.PI*2/boreSteps
    return [...at(u*pinRadius*Math.cos(a),d+u*pinRadius*Math.sin(a),-.0018),0,0,!u&&v?0:1]
  },0x17130e,true)
}

const [,scallop]=blocks.scallop
const seams=[-hex,crown,-brassStart,0,brassStart,hex,m.north,m.stationF-b,m.stationF+b,
  ...m.stations.map(a=>a[0]),...signs.flatMap(k=>[k.left,k.right]),
  leo-2.5,leo+.7,leo+5.12,leo+.28,leo+1.44,leo+2.5]
// The full photographic samples cover only the south end. Keep that
// pitch up to the first repeat north of Libra. At Sagittarius the photo
// shows pale, quiet stone and amber metal, not the dark transverse vein
// and silver reflection. Align the clear parts of the same two samples.
// Periods here are texture repeats only, never observed slab lengths.
const repeats={}
for(const [key,first,period] of [['grain',4,3.36],['brass',6,2.90]]){
  const [,,a,c]=blocks[key][1]
  const base=a+leo,step=c-a,start=base+first*step
  repeats[key]={base,step,first,start,period}
  for(let i=0;i<first;i++)seams.push(base+i*step)
  for(let n=start;n<m.north;n+=period)seams.push(n)
  for(let n=base-step;n>0;n-=step)seams.push(n)
}
const breaks=[...new Set(seams)].sort((a,b)=>a-b)
function strips(a,b,visit){
  let prev=a
  for(const d of breaks)if(d>a+1e-7&&d<b-1e-7){
    visit(prev,d,(prev+d)/2)
    prev=d
  }
  if(b-prev>1e-7)visit(prev,b,(prev+b)/2)
}
const source=d=>d<leo-2.50||d>leo+5.12?'grain':d<leo+.7?'ala':'kam'
function uv(key,x,d,mid=d){
  const [[p,q,width,height],[l,r,a,b]]=blocks[key]
  let v=d-leo
  if(repeats[key]){
    const {base,step,first,start,period}=repeats[key]
    const later=mid>=start,span=later?period:step,zero=later?start:base
    const i=Math.floor((mid-zero)/span),index=later?first+i:i
    const t=(d-zero-i*span)/span
    // Match adjacent repeats at the same end of the sample.
    const fold=index>=2&&index%2===(key==='brass'?1:0)
    v=lerp(a,b,fold?1-t:t)
  }
  if(key==='plate')v=d
  return [p+width*(x-l)/(r-l),q+height*(v-a)/(b-a)]
}
function at(x,d,raise=0){
  const [xx,y,z]=axis(d)
  return [xx+x,y+raise,z]
}

// The centreline heights come from 1976. The rest of the bay blends back
// to the shared, flat corridor at its two long edges. There is no level
// survey of either wall in the sources.
export function meridianField(k,x,z,floor,tint){
  const runner=z.band&&Math.abs(z.lo-9)<.01
  const frame=Math.abs(z.c-14.4)<.01&&!z.band
  // Stop registration at the existing runner on all four sides. These
  // pitches apply only to the two first-bay fields in Due passi 4 and 7.
  const panel=!z.band&&Object.values(m.inlayFields).find(([d])=>Z-d>z.lo&&Z-d<z.hi)
  const station=zz=>Math.abs(zz-10.2)<.001?leo+5.095:Z-zz
  const south=station(z.hi),north=station(z.lo)
  const up=(d,u)=>{
    // Shift the photographed runner against Virgo only in this bay.
    const weight=1-smooth(Math.abs(u),2.69,u<0?X-x.lo:x.hi-X)
    const runnerDelta=.14946*Math.max(0,1-Math.abs(d-leo-5.095)/1.04)
    const [xx,y,zz]=axis(d)
    return [xx+u,y*weight,zz+runnerDelta*(1-weight)]
  }
  function layout(u,d,pos){
    if(runner)return [...pos,(leo+5.095-d)/(leo+5.095-north)+1,.25+(u+.218)/1.778,1]
    if(!z.band&&Math.abs(z.c-24)<.01){
      // The south plate cuts the point of a red shell. Its round heart
      // remains visible on the west side of the brass (hexagon.py).
      const [x0,d0,px,pz,angle]=m.southernField
      const U=u-x0,V=d0-d,sn=Math.sin(angle),cs=Math.cos(angle)
      return [...pos,.75+(V*cs+U*sn)/(2*pz),.25+(U*cs-V*sn)/(2*px),1]
    }
    if(panel){
      const [station,U,V,repeatZ,repeatX]=panel
      return [...pos,U+(station-d)/repeatZ,V+u/repeatX,1]
    }
    if(!frame)return floor(pos)
    const a=m.fields[0],c=m.fields[1]
    const t=smooth(d-leo,.28,2.5)
    const [x0,d0,px,pz,angle]=a.map((v,i)=>lerp(v,c[i],t))
    const U=u-x0,V=d0-(d-leo),sn=Math.sin(angle),cs=Math.cos(angle)
    return [...pos,.75+(V*cs+U*sn)/(2*pz),.25+(U*cs-V*sn)/(2*px),1]
  }
  strips(south,north,(a,b,mid)=>{
    const active=mid>=-hex&&mid<m.north
    const key=source(mid)
    const real=active&&frame&&key!=='grain'
    const [west,east]=blocks[key][1]
    for(const side of [-1,1]){
      const bound=d=>(side<0?x.lo:x.hi)-axis(d)[0]
      const div=d=>active?side*withEdge(d):0
      const end=()=>side<0?west:east
      const part=(from,to,photo)=>{
        k.grid(photo?'dialStone':z.band?'runner':'floor',1,1,(u,v)=>{
          const d=lerp(a,b,v)
          const off=lerp(from(d),to(d),side>0?u:1-u)
          const pos=up(d,off)
          return photo?[...pos,...uv(photo,off,d),1]:layout(off,d,pos)
        },tint)
      }
      const shoulder=()=>side*2.69
      if(real){
        // The visible east scallop straddles the two photo rectangles.
        // Cut the field only, leaving the metal and its fillets intact.
        if(side>0&&mid>leo+scallop[2]&&mid<leo+scallop[3]){
          const edge=()=>scallop[1]
          part(div,edge,'scallop')
          if(east>edge())part(edge,end,key)
        }else part(div,end,key)
        part(end,shoulder)
      }else part(div,shoulder)
      part(shoulder,bound)
    }
  })
}

export function brassPavement(k){
  strips(-hex,m.north,(a,b0,mid)=>{
    const table=source(mid)
    const hexagon=mid<hex
    const short=mid<crown
    function fill(left,right,key,kind='photo',gain=1){
      const marker=kind==='tablet'?signs.find(s=>s.key===key):null
      k.grid('dialStone',1,1,(u,v)=>{
        const d=lerp(a,b0,v),x=lerp(left(d),right(d),u)
        const pos=at(x,d)
        if(marker){
          // These spans may be split by another survey or material seam.
          // Preserve tablet coordinates across every one of those cuts.
          const t=(d-marker.left)/h
          const [[p,q,du,dv]]=blocks[key]
          return [...pos,p+u*du,q+t*dv,1]
        }
        if(kind==='border')return [...pos,...uv('grain',.163+.010*u,13.03+.31*(d-mid)),1]
        return [...pos,...uv(key,x,d,mid),gain]
      })
    }
    const both=(side,lo,hi,...other)=>fill(side<0?d=>-hi(d):lo,side<0?d=>-lo(d):hi,...other)
    if(short){
      fill(d=>-withEdge(d),withEdge,'grain','border')
      return
    }
    const stem=d=>mid>=brassStart?b:mid> -brassStart?pinWidth(d):0
    for(const side of [-1,1]){
      if(hexagon){
        both(side,stem,borders,'plate')
        both(side,borders,withEdge,'grain','border')
        continue
      }
      const mark=signs.find(q=>side===q.side&&mid>q.left&&mid<q.right)
      if(mark){
        both(side,stem,()=>r,table)
        both(side,()=>r,()=>r+w,mark.key,'tablet')
        // Both black fillets stop at the edges of each tablet.
        both(side,()=>r+w,withEdge,'grain','border')
      }else{
        both(side,stem,borders,table)
        both(side,borders,withEdge,'grain','border')
      }
    }
    if(mid>=brassStart&&Math.abs(mid-m.stationF)>b)fill(()=>-b,()=>b,'brass','photo',1.12)
  })
  bore(k,0,brassStart,true)
  bore(k,m.stationF,b,false)
}
