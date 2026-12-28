// The last seven windows beside the state balcony, measured along
// the eave. Positions, including the canted bay and the copper fall,
// are registered on Q67. The Y19 angle is useful for the corner above.
import {westernCourt} from './royal_west.js'
import {faces} from './royal_roof.js'
import {frame,mix} from './mesh.js'
const corner=[
  [-790.05,-376.95],[-795.8,-375.4],[-797.15,-376.6],[-801.1,-376.15],
  [-802.15,-374.75],[-814.85,-373.1],[-816.5,-380.35],[-817.65,-380.25],[-818.65,-383.75],[-825.55,-381.5],
]
const covered=corner.slice(1).map((v,i)=>frame(corner[i],v))
export function royalWalls(key){
  return key==='wall0'?[faces[0]]:key==='wall3'?[...covered,faces[2]]:[]
}

const facade=faces[1]
const breaks=[[0,-.513],[5.63,-1.08],[6.73,-.311],[7.19,.015],[10.95,.015],[12.52,-.928],[facade.w,-.383]]
function profile(u){
  let i=1
  while(i<breaks.length-1&&u>breaks[i][0])i++
  const [a,depth]=breaks[i-1],[c,high]=breaks[i]
  return mix(depth,high,(u-a)/(c-a))
}
const south=(x,y,d=0)=>facade(x,y,profile(x)+d)
const bend=frame(faces[3].plan(0,-.524),faces[3].plan(faces[3].w,-.524))
const lights=frame(faces[4].plan(0,-.535),faces[4].plan(faces[4].w,-.535))
const squareSeats=[
  [faces[5],21.904,.487],[facade,5.24,.066],[facade,8.96,.661],
]
export function blockedBench(x,z) {
  if(x< -830||x> -785||z< -396||z> -371)return false
  for(const [f,u,d] of squareSeats){
    const [a,c]=f.plan(u,d)
    if(Math.abs(f.dx*(x-a)+f.dz*(z-c))<1.321&&Math.abs(f.dx*(z-c)-f.dz*(x-a))<.591)return true
  }
  return false
}

function bench(b,f,u,d,ground){
  const y=ground(...f.plan(u,d))
  // The light horizontal rods and rounded cast-iron ends are visible
  // below the centre window in Q67 and the later tower photograph.
  for(const i of [-1,1]){
    const x=u+i*.921
    const end=(v,h)=>f(x,y+h,d+v)
    for(const dir of [-1,1]){
      b.rail('enamel',[end(dir*.269,.013),end(dir*.203,.149),end(dir*.194,.322),
        end(dir*.253,.446),end(dir*.29,.593),end(dir*.228,.677),end(0,.67)],.033,7)
    }
    b.rail('enamel',[end(.228,.677),end(-.206,.676),end(-.348,.802),end(-.395,.927)],.03,7)
  }
  for(let j=0;j<5;j++){
    const v=d-.203+j*.103
    b.prism('enamel',f,u-1.013,u+1.013,y+.438,y+.483,v-.041,v+.041)
  }
  for(let j=0;j<3;j++){
    const h=y+.648+j*.107,v=d-.296-.047*j
    b.prism('enamel',f,u-1.021,u+1.021,h,h+.086,v-.024,v+.024)
  }
}
function detailedBay(b){
  const axes=[1.449,6.165,8.987,12.946,15.878,18.867,21.835]
  const uv=(x,y)=>[x/facade.w,(89.96-y)/17.79]
  const strips=(l,r,fn)=>{
    const xs=[l,...breaks.map(v=>v[0]).filter(x=>x>l&&x<r),r]
    for(let i=1;i<xs.length;i++)fn(xs[i-1],xs[i])
  }
  function raised(l,r,lo,hi,d,shade=1.025){
    strips(l,r,(a,c)=>{
      b.grid('courtSouth',1,1,(u,v)=>south(mix(a,c,u),mix(lo,hi,v),d),(u,v)=>uv(mix(a,c,u),mix(lo,hi,v)),shade)
      if(d)for(const h of [lo,hi]){
        b.face('plaster',south(a,h),south(c,h),south(c,h,d),south(a,h,d),h===lo?.54:.907)
      }
    })
    if(d)for(const x of [l,r])b.face('plaster',south(x,lo),south(x,hi),south(x,hi,d),south(x,lo,d),.728)
  }
  raised(0,facade.w,72.17,89.96,0)
  for(const [y,h,d] of [[86.262,86.522,.091],[86.522,86.742,.179],[89.227,89.546,.162],
    [89.546,89.791,.259],[89.791,89.96,.424]])raised(0,facade.w,y,h,d)
  for(const [i,x] of axes.entries()){
    for(const [w,a,c,d] of [[.69,86.91,88.864,.046],[.69,82.472,85.029,.05],[.813,77.459,80.633,.068]]){
      raised(x-w,x+w,a,a+.103,d*2.24)
      for(const u of [x-w,x+w-.092])raised(u,u+.092,a+.103,c,d)
      raised(x-w,x+w,c-.086,c,d)
    }
    const bend=(t,v)=>[x+mix(-1.092,1.092,t),81.276+.203*Math.sin(t*Math.PI)+v*.174]
    b.grid('courtSouth',10,1,(t,v)=>south(...bend(t,v),.201),(t,v)=>uv(...bend(t,v)),1.022)
    for(const v of [0,1])b.grid('plaster',10,1,(t,s)=>south(...bend(t,v),s*.201),null,v?1.02:.58)
    if(i===0||i===3){
      raised(x-.844,x+.833,75.099,75.192,.125)
      for(const z of [-.799,.71])raised(x+z,x+z+.084,72.347,75.099,.069)
    }
  }
  strips(0,facade.w,(a,c)=>{
    const at=frame(facade.plan(a,profile(a)),facade.plan(c,profile(c)))
    b.prism('stoneTrim',at,0,at.w,71.138,72.17,-.11,0,.89)
    b.prism('plaster',at,-.029,at.w+.034,89.96,90.083,-.262,.949,.875)
    b.line('gutter',at(0,90.066,.897),at(at.w,90.066,.897),.081,8)
  })
  b.rail('gutter',[south(11.89,90.048,.918),south(11.89,89.322,.168),south(11.89,72.453,.146)],.072,8,.716)
  for(const s of [-1,1]){
    const x=8.969+s*1.821
    b.prism('plaster',facade,x-.096,x+.096,72.423,89.413,-.178,.083,.856)
  }
}

export function royalCourt(b,elevation,tie,tail,query) {
  detailedBay(b)
  // Narrow returns. Lower parts of the two windows behind the horse
  // and the setback itself are hidden in Y19. Retain the neighbouring
  // two-storey source detail where the view does not expose a sill.
  const c=elevation(b,'courtSouth',faces[3],0,faces[3].w,-.524,0,.572,.865,[1.53,4.44],.901)
  const d=elevation(b,'courtLights',faces[4],0,faces[4].w,-.535,0,0,1,[3.72],1.047)
  const joint=frame(bend.b,[-817.73,-380.318])
  const next=frame(joint.b,lights.a)
  for(const f of [joint,next]){
    b.grid('courtLights',1,1,(u,v)=>f(u*f.w,mix(89.96,72.17,v)),(u,v)=>[mix(.175,.347,u),v],.849)
    b.prism('plaster',f,0,f.w,70.106,72.17,-.26,.038,.577)
    for(const y of [86.633,89.784,89.936])b.prism('plaster',f,0,f.w,y,y+.157,-.17,.37)
  }
  const first=frame(facade.plan(0,profile(0)),facade.plan(facade.w,profile(facade.w)))
  tie(b,tail,first)
  tie(b,first,c)
  westernCourt(b,tie,d,query)
  for(const q of squareSeats)bench(b,...q,query.ground)
}
