// North of the nave. The more distant cluster in ZN48 is the one
// seen against the lancets in ZN49. See milan/flank/lamps.py.
import {TAU} from './stone.js'

export const northPosts=[[4.1047,-46.1227,-45.9586],[37.2403,-46.3659,-44.3491]]
const iron=0x26272b,lip=0x3e3c39,lead=0x444145,burnish=0x6a5943
const opal=24,centre=7.92762,span=1.20419
const pair=[-1,1]
const {cos,sin,PI}=Math

// A path in the vertical meridian of one arm. Use a radial frame
// along the tangent so each bend in the cast tube has a round return.
function tube(f,points,r,col=iron){
  const sides=f.detail?8:5
  let prev
  for(let j=0;j<points.length;j++){
    const [x,y,z=0]=points[j]
    const a=points[Math.max(0,j-1)],c=points[Math.min(points.length-1,j+1)]
    const theta=Math.atan2(c[1]-a[1],c[0]-a[0])
    const ring=[]
    for(let k=0;k<sides;k++){
      const phi=k*TAU/sides,q=r*cos(phi)
      ring.push([x-q*sin(theta),y+q*cos(theta),z+r*sin(phi)])
    }
    if(prev)for(let k=0;k<sides;k++){
      const t=(k+1)%sides
      f.q([prev[k],prev[t],ring[t],ring[k]],null,col)
    }
    prev=ring
  }
}
function globe(f){
  const slices=f.detail?24:12,bands=f.detail?14:9,r=.236
  const point=(i,j)=>{
    const a=i*TAU/slices,t=j*PI/bands
    return [span+r*cos(a)*sin(t),centre-r*cos(t),r*sin(a)*sin(t)]
  }
  for(let j=0;j<bands;j++)for(let k=0;k<slices;k++){
    const row=[point(k,j),point(k+1,j),point(k+1,j+1),point(k,j+1)]
    if(!j)row.splice(1,1)
    if(j===bands-1)row.pop()
    f.q(row,null,0xe0e6f5,opal)
  }
  f.pillar(span,0,[[8.115,.157],[8.13,.151],[8.149,.146],[8.159,.113],
    [8.192,.077],[8.201,.052],[8.294,.047],[8.304,.061],[8.339,.028]],iron)
}
function yoke(f){
  const crown=[]
  const n=f.detail?20:10
  for(let i=0;i<=n;i++){
    const a=i*PI/n
    crown.push([.661-.543*cos(a),8.674+.6202*sin(a)])
  }
  tube(f,[[.126,7.022],[.126,7.491],[.112,7.945],...crown,[span,8.4],[span,8.284]],.028)
  tube(f,[[.059,7.152],[.091,7.612],[.103,7.946],[.121,8.637]],.019,lip)
  if(f.detail){
    tube(f,[[.106,7.32],[.098,7.552],[.134,7.61],[.163,7.96],
      [.154,8.232],[.097,8.309],[.093,8.451]],.013,iron)
    for(const y of [7.575,7.919,8.298]){
      f.pillar(.127,0,[[y-.021,.044],[y-.017,.056],[y+.018,.056],[y+.031,.044]],lip)
    }
    tube(f,[[.13,8.853],[.189,8.934],[.222,8.949],[.278,8.931],[.303,8.96],
      [.264,9.004],[.241,8.968]],.017)
    tube(f,[[.547,9.281],[.599,9.219],[.699,9.191],[.749,9.204],
      [.769,9.247],[.731,9.263],[.693,9.239]],.018)
    tube(f,[[.239,9.043],[.377,9.051],[.424,9.109],[.405,9.189]],.014,lip)
    tube(f,[[.172,8.753],[.233,8.882],[.383,9.035],[.644,9.125]],.011,lead)
  }
  globe(f)
}

// The lamps have four white hanging globes and four small rectangular
// projectors high on an independent crosspiece. Keep the two systems apart.
function projector(f,s,outer){
  // Centre positions from ZN49 / ZN48. The angle of each reflector
  // and the returns on its small mounting fork are estimates.
  const x=s*(outer?.7906:.415),a=s*(outer?.06:.137),z=.0115
  const pitch=outer?.179:.258
  function box(w,h,d,level,col){
    const u=w/2,v=h/2
    const p=(i,j,k)=>{
      const r=cos(pitch)*j+sin(pitch)*k
      return [x+i*cos(a)-r*sin(a),9.5637+i*sin(a)+r*cos(a),z+k*cos(pitch)-j*sin(pitch)]
    }
    const rect=t=>[p(-u,-v,t),p(u,-v,t),p(u,v,t),p(-u,v,t)]
    const front=rect(level-d/2),back=rect(level+d/2)
    f.q(front.slice().reverse(),null,col)
    f.q(back,null,col)
    for(let j=0;j<4;j++){
      const i=(j+1)%4
      f.q([front[j],front[i],back[i],back[j]],null,col)
    }
  }
  box(.292,.282,.091,0,lead)
  box(.178,.162,.038,-.052,iron)
  box(.051,.024,.018,-.076,burnish)
  box(.25,.24,.011,.048,lip)
  if(f.detail){
    for(const t of pair){
      const y=x+t*.158
      f.block(y-.008,y+.008,9.346,9.571,-.028,.047,iron,true)
    }
    f.block(x-.156,x+.156,9.345,9.368,-.025,.043,lip,true)
    f.pillar(x,.012,[[9.317,.022],[9.363,.021]],iron)
  }
}
function beam(f){
  tube(f,[[-.818,9.335],[.818,9.335]],.021)
  for(const s of pair){
    tube(f,[[s*.041,9.024],[s*.233,9.105],[s*.474,9.292],[s*.644,9.336]],.024)
    tube(f,[[s*.067,9.269],[s*.194,9.336],[s*.251,9.354]],.011,lead)
    for(const outer of [true,false])projector(f,s,outer)
  }
}

export function northLampPosts(b){
  // OpenStreetMap 13845975301 and 13845975401. The finish and taper
  // follow the dark bin visible in the foreground of ZN48.
  const piazza=b.frame([0,0],[1,0])
  for(const [x,z] of [[6.61,-53.13],[-3.95,-52.65]]){
    piazza.pillar(x,z,[[.002,.303],[.157,.283],[.79,.301],[.804,.338],
      [.856,.336],[.898,.241],[.842,.213],[.725,.175],[.71,0]],iron,b.detail?24:10)
    if(b.detail)for(let k=0;k<15;k++){
      const a=TAU*k/15
      piazza.pillar(x+.291*cos(a),z+.291*sin(a),[[.141,.009],[.794,.018]],lip,4)
    }
  }
  for(const [x,z,angle] of northPosts){
    const f=b.frame([x,z],[x+1,z])
    f.pillar(0,0,[[-.027,.291],[.11,.287],[.13,.273],[.148,.27],[.19,.214],
      [.26,.204],[.471,.201],[.506,.174],[1.194,.173],[1.235,.196],[1.263,.183],
      [1.289,.175],[1.319,.126],[1.611,.113],[1.732,.087],[6.295,.065],[6.331,.083],
      [6.376,.079],[6.421,.066],[7.206,.062],[7.81,.047],[8.626,.04],
      [8.735,.069],[8.811,.078],[8.84,.062],[8.922,.033],[9.334,.034],[9.39,.041],[9.448,.003]],iron,b.detail?18:10)
    if(b.detail){
      for(const y of [.185,.338,1.21,1.291,1.515,3.21,5.93,6.366,7.835,8.672]){
        const r=y<.5?.213:y<1.3?.191:y<1.7?.12:y<4?.099:.08
        f.pillar(0,0,[[y-.022,r],[y-.019,r+.011],[y+.017,r+.011],[y+.02,r]],lip)
      }
      for(let a=0;a<TAU-.001;a+=TAU/12)f.pillar(.169*cos(a),.169*sin(a),
        [[.452,.014],[1.186,.011]],lead,5)
    }
    beam(f)
    for(let i=0;i<4;i++){
      const a=angle*PI/180-i*TAU/4
      yoke(b.frame([x,z],[x+cos(a),z+sin(a)]))
    }
  }
}

// The overhanging arms occupy the skyline. Walking beneath the globes is
// possible on the paving, except at the actual foot and its clearance.
export function northPostFloor(x,z){
  if(z< -48.28||z> -44.221)return undefined
  for(const [u,v] of northPosts){
    const d=Math.hypot(x-u,z-v)
    if(d<1.881)return d<.481?null:0
  }
}
