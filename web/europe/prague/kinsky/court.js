// Eastern range of 78900, beyond the second court. U follows the
// registered ridge. D is positive towards the court. No other roofs
// share this 36 by 10 course plate. See kinsky_court.py and K36.
import {frame,mix,TAU} from '../vitus/mesh.js'
import {patch,tone} from './mapping.js'

const ridge=frame([767,-209.8],[782.45,-171.85])
const points=[
  [762.6,23.32,-198.35],[771.55,23.32,-175.75],
  [767,28.65,-209.8],[782.45,28.84,-171.85],
  [774.45,22.92,-213.4],[790.35,22.92,-175.1],
]
function local(x,z){
  x-=ridge.a[0]
  z-=ridge.a[1]
  return [x*ridge.dx+z*ridge.dz,z*ridge.dx-x*ridge.dz]
}

// Only the 8 ten-triangle uprights and 8 fourteen-triangle dormers
// in this range. Keep both adjoining firewalls and the IPR ridge caps.
export function oldCourtBlock(x,y,z){
  const [u,d]=local(x,z)
  return (Math.abs(d)<1.613&&u>2&&u<35.2&&y>27.12)||
    (Math.abs(d)>3.83&&Math.abs(d)<8.14&&y>22.4&&y<26.13&&u>=3.6&&u<37.62)
}

// 27,539 points in the 2023 scan give the free roof plane inside the
// court. Keep the surveyed eave, ridge and valley edges of the 2009
// shell so the lower course does not open onto the adjoining ranges.
const flat=(u,d)=>28.7549646-.003788954*u-.68123056*d
const inside=[[1.77,.85],[39.43,.85],[33.45,7.43],[8.93,7.43]]
  .map(([u,d])=>ridge(u,flat(u,d),d))
const outer=[2,3,1,0].map(i=>points[i])
const court=[[inside[0],inside[1],inside[2]],[inside[0],inside[2],inside[3]]]
for(let i=0;i<4;i++){
  const j=(i+1)%4
  court.push([outer[i],outer[j],inside[j]],[outer[i],inside[j],inside[i]])
}

function onRoof(u,d){
  if(d<=0)return Math.max(28.65+u*.00463703677+.693617604*d,28.6449757+.00475965827*u+.693001349*d)
  const [x,z]=ridge.plan(u,d)
  for(const [a,c,e]of court){
    const s=c[0]-a[0],t=c[2]-a[2],p=e[0]-a[0],q=e[2]-a[2]
    const v=((x-a[0])*q-(z-a[2])*p)/(s*q-t*p)
    const w=((z-a[2])*s-(x-a[0])*t)/(s*q-t*p)
    if(v>=-.0001&&w>=-.0001&&v+w<=1.0001)return a[1]+v*(c[1]-a[1])+w*(e[1]-a[1])
  }
  throw Error('Off Kinský rear roof '+[u,d])
}

function slope(b,entry,owner){
  const {indices,position:p,owners}=entry
  const mask=entry.superseded??=new Uint8Array(owners.length)
  let plates=0
  const east=[]
  for(let i=0;i<owners.length;i++){
    if(owners[i]!==owner)continue
    const refs=[0,1,2].map(k=>{
      const a=indices[3*i+k]*3
      return points.findIndex(([x,y,z])=>Math.max(Math.abs(x-p[a]),Math.abs(y-p[a+1]),Math.abs(z-p[a+2]))<.02)
    })
    if(refs.includes(-1))continue
    mask[i]=1
    plates++
    if(refs.includes(4))east.push(refs.map(j=>points[j]))
  }
  if(plates!==4||east.length!==2)throw Error('Recheck Kinský court plates '+plates)
  for(const faces of [court,east]){
    const west=faces===court
    for(const vertices of faces){
      const tex=vertices.map(([x,,z])=>{
        const [s,t]=local(x,z)
        // Inverse K36 lattice near (2200,579). On the steeper back
        // roof preserve physical tile length along the slope.
        const u=(west?s:-s)-18.69866,d=(west?t:-1.0058*t)-2.47918
        const i=5.7245948*u+.05652957*d,j=.00785063*u+3.77434771*d
        return [(14+i)/36,1-(5.5+j)/10]
      })
      b.face('court',...vertices,null,tone(west?.815:.984,0,.086),tex)
    }
  }
  return plates
}

// Crest positions and cap widths in metres. At U=30.06, 31.84 the
// 2023 overhead has a single high island, separated into two in K36.
const stacks=[
  [4.77,-.14,30.02,2.29],[8.54,-.10,30.02,2.12],[11.71,-.10,30.08,1.58],
  [15.79,-.05,29.94,.904],[19.19,-.13,30.01,1.62],[26.15,-.16,30.05,1.63],
  [30.06,-.17,30.04,1.57],[31.84,-.18,30.04,1.59],[34.04,-.20,29.95,1.90],
  [38.19,-.27,30.05,2.45],
]
function flue(b,u,d,y,w){
  const r=w/2,h=.503
  const box=(key,bottom,top,x,z,shade=1)=>{
    b.prism(key,ridge,u-x,u+x,y+bottom,y+top,d-z,d+z,shade)
  }
  // A separate stepped curb meets the clay on each side of the ridge.
  for(const sign of [-1,1]){
    const front=d+sign*(h+.038)
    const at=(s,t)=>ridge(u+s,y+t,front)
    const low=(s,z)=>ridge(u+s,onRoof(u+s,z)+.011,z)
    b.face('zinc',low(-r,front),low(r,front),at(r,-1.353),at(-r,-1.353),.691)
    const toe=front+sign*.125
    b.face('metal',low(-r-.037,toe),low(r+.037,toe),low(r+.037,front),low(-r-.037,front),.935)
    for(const edge of [-r,r]){
      b.face('zinc',low(edge,0),low(edge,front),at(edge,-1.353),ridge(u+edge,y-1.353),.618)
    }
  }
  box('cream',-1.422,-.969,r-.026,h)
  box('granite',-1.021,-.982,r+.02,h+.015,.72)
  box('cream',-.985,-.930,r+.047,h+.044,.938)
  for(const sign of [-1,1]){
    const face=(s,t)=>ridge(u+(s-.5)*2*mix(r+.026,r-.111,t),mix(y-.930,y-.068,t),d+sign*mix(h+.022,h-.109,t))
    b.grid('ornament',1,1,face,patch(u===30.06?'rearStain':u===26.15?'rearPlaster':'rearClean',u>15),tone(.94,0,.14))
    const side=(s,t)=>ridge(u+sign*mix(r+.026,r-.111,t),mix(y-.93,y-.068,t),d+(s-.5)*2*mix(h+.022,h-.109,t))
    b.grid('cream',1,1,side,null,.88)
  }
  box('cream',-.091,-.039,r-.063,h-.058,1.11)
  box('metal',-.043,0,r-.053,h-.047,.837)
  // Public-facing louvers are visible in K36 only on these openings.
  if([4.77,8.54,19.19,26.15,30.06,31.84].includes(u)){
    const width=u===8.54?1.37:u>26?1.21:.409
    const x=u+(u===4.77||u===19.19?-.61*r:-.06)
    b.grid('ornament',1,1,(s,t)=>ridge(x+(s-.5)*width,mix(y-1.403,y-1.046,t),d+h+.019),patch('rearLouvers'),tone(.921,0,.077))
    for(const a of [-1,1]){
      const c=x+a*width/2
      b.prism('granite',ridge,c-.012,c+.012,y-1.39,y-1.044,d+h+.013,d+h+.037,.854)
    }
  }
}

// K36 and the municipal overhead show four gable roofs on each side.
// The sash divisions on the eastern, hidden side repeat the visible one.
const lights=[
  [12.37,7.09,25.93],[19.79,7.01,25.87],[26.43,6.87,25.92],[31.17,6.91,25.82],
  [5.,-7.08,25.90],[15.30,-7.14,25.89],[26.35,-7.14,25.97],[35.78,-7.12,25.93],
]
function light(b,u,d,y){
  const sign=Math.sign(d)
  const f=(s,t,w=0)=>ridge(u+sign*s,y+t,d+sign*w)
  const box=(key,a,c,bottom,top,lo,hi,shade)=>b.prism(key,f,a,c,bottom,top,lo,hi,shade)
  const pitch=(s,w)=>onRoof(u+sign*s,d+sign*w)-y
  // The roof dies into the slope rather than ending at a vertical back.
  const tail=(s,t)=>{
    let near=0,far=-3.62
    for(let i=0;i<10;i++){
      const middle=.5*(near+far)
      if(pitch(s,middle)>t)far=middle
      else near=middle
    }
    return far
  }
  for(const k of [-1,1]){
    const a=.727*k
    b.face('cream',f(a,pitch(a,-.133),-.133),f(a,-.67,-.133),f(a,-.67,tail(a,-.67)),null,.79)
    const cover=(s,t)=>{
      const x=k*1.129*s,h=-.617*s-.077
      return f(x,h,mix(.095,tail(x,h)-.031,t))
    }
    b.grid('court',1,1,cover,(s,t)=>{
      const x=k*1.129*s,h=-.617*s-.077
      return [mix(0,tail(x,h)-.126,t)/(36*.17469),1-1.287*s/(10*.32059)]
    },tone(k<0?.718:.923,0,.084))
    b.face('wood',cover(0,0),cover(1,0),f(1.129*k,-.792,.097),f(0,-.175,.097),.824)
    b.line('metal',cover(0,0),cover(1,0),.057,5,.967)
    b.line('metal',cover(1,0),cover(1,1),.049,5,.832)
    box('wood',a-.055,a+.055,pitch(a,-.139)-.05,-.554,-.178,-.092,.81)
  }
  b.line('tileEnd',f(0,-.072,.092),f(0,-.072,tail(0,-.072)),.073,7,.843)
  b.face('cream',f(-.923,-.698,-.006),f(.923,-.698,-.006),f(0,-.152,-.006),null,.864)
  box('metal',-.739,.739,-.768,-.661,-.154,.018,.849)
  box('wood',-.734,.734,-1.785,-.758,-.176,-.112)
  box('bronze',-.614,.614,-1.733,-.81,-.137,-.083,.901)
  for(const s of [-1,1])for(const t of [0,1]){
    b.grid('ornament',1,1,(a,c)=>f(.284*s+.54*(a-.5),-1.73+t*.493+.43*c,-.079),
      patch('rearPane',s<0),tone(.92,.58,.035))
  }
  for(const x of [-.573,0,.573])box('sash',x-.022,x+.022,-1.751,-.82,-.101,-.061,.8)
  for(const h of [-1.726,-1.229,-.834])box('sash',-.594,.594,h-.017,h+.017,-.098,-.06,.888)
  box('zinc',-.818,.818,-1.856,-1.782,-.14,.056,1.27)
  for(const k of [-1,1]){
    b.face('metal',f(.791*k,-1.817),f(.791*k,pitch(.791*k,.057),.057),f(.791*k,-1.817,tail(.791*k,-1.817)),null,.85)
  }
  b.face('zinc',f(-.791,-1.81,.036),f(.791,-1.81,.036),f(.791,pitch(.791,.122),.122),f(-.791,pitch(-.791,.122),.122),.704)
}

// Five white dishes between the first two stacks in K36. Only this
// cluster can also be placed on the 2023 overhead. The single dish
// at the distant edge of the frame does not have a secure roof ID.
function receivers(b){
  // Centre (U,D,Y), radius and in-plane bearing. Tilt and bracket depth
  // are estimated from the ellipses, not part of the municipal scan.
  const plates=[
    [5.924,.616,29.409,.414,-.413],
    [6.438,.437,29.661,.398,-.052],
    [6.605,-.2,29.864,.401,1.131],
    [7.675,.666,29.223,.406,-.558],
    [7.696,1.517,28.437,.304,.415],
  ]
  // Shallow metal upstand just to the left of the lowest dish.
  // K36 at (1797,504), (1825,505), (1814,482), (1837,483).
  const curb=(u,d,h)=>ridge(u,onRoof(u,d)+h,d)
  const edge=(a,c)=>[curb(...a,.012),curb(...c,.012),curb(...c,.156),curb(...a,.156)]
  b.face('metal',...edge([6.18,.93],[7.02,.93]),.833)
  for(const x of [6.18,7.02])b.face('metal',...edge([x,.93],[x,.162]),.904)
  b.grid('zinc',1,3,(s,t)=>curb(mix(6.17,7.03,s),mix(.945,.151,t),.157),null,.862)
  for(const [u,d,y,r,a]of plates){
    const c=Math.cos(a),s=Math.sin(a),e=.172
    const point=(v,t,w)=>ridge(u+c*v+s*(w-e*t),y+t+e*w,d-s*v+c*(w-e*t))
    const ring=(v,t)=>point(r*t*Math.cos(TAU*v),r*t*Math.sin(TAU*v),.212*r*t*t)
    b.grid('sash',18,3,ring,null,(v,t)=>[.434+.24*t,.511+.272*t,.597+.324*t])
    b.rail('sash',Array.from({length:19},(_,i)=>ring(i/18,1)),.017,5,1.123)
    const tip=point(0,-.036,.256)
    for(const side of [-.063,.063])b.line('zinc',point(side,-r*.93,.054),tip,.009,4)
    b.line('sash',tip,point(0,-.017,.183),.033,6,.862)
    const foot=point(0,-.035,-.076)
    const [pu,pd]=local(foot[0],foot[2])
    b.line('metal',foot,ridge(pu,onRoof(pu,pd)-.048,pd),.022,5)
    b.line('zinc',foot,point(0,.003,.021),.046,6)
  }
}

export function courtRoof(b,entry,owner){
  const plates=slope(b,entry,owner)
  for(const values of stacks)flue(b,...values)
  for(const values of lights)light(b,...values)
  receivers(b)
  return plates
}
