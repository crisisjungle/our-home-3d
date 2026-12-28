// Malostranské náměstí • 38884/1-461. Local east/south plan. The
// 33-vertex perimeter is ZPS_OPL 1000423761666, inner ring, in metres.
// Above it, profiles follow sections from the IPR 2023 integrated mesh.
// Figure silhouettes are sampled in Q30/V133/V149. Their backs, depth,
// lost details, mouldings and lamp profiles are estimates.
import {columnShade} from './daylight.js'
import {statue} from './chisel.js'
import {poleFans} from './fans.js'
import * as T from 'three'
import {masonry,lerp,mix} from '../vitus/mesh.js'
import {shade} from '../roofline/slopes.js'
import {parts,base,figures,size} from './trinity.json'
import atlas from './trinity.webp'
import fleck from './fleck.webp'

const {PI,sin,cos,min,max,abs,sqrt,hypot}=Math
const x0=-647.16,z0=-199.91,degrees=PI/180
const axes=[91.71,211.71,331.71]
const rock=shade(0x635e52),rim=shade(0x776f63),shadeStone=shade(0x413c36)
const umber=shade(0x4e4943),ochre=shade(0x938877),pale=shade(0xb9a38a)
const bronze=shade(0x514530),copper=shade(0x463c30),lead=shade(0x343129)
const aureate=shade(0xf6c24d),highlight=shade(0xffe28f)
const railIron=shade(0x272729)
const radii=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i))
const tint=(col,m)=>col.map(q=>q*m)
function frame(angle,off=0,x=x0,z=z0){
  const a=angle*degrees,c=cos(a),s=sin(a)
  return (u,y,d=0)=>[x+(off+d)*c+u*s,y,z+(off+d)*s-u*c]
}
const ox=(v,y)=>[x0+v[0],y,z0+v[1]]
function uv(name,u,v){
  const [x,y,w,h]=parts[name]
  return [(x+w*u)/size[0],(y+h*v)/size[1]]
}
export const squareLights=[[-646.757,-169.189,8.96,100695],[-647.116,-212.804,8.872,100698]]
const pins=[[-2.357,5.192],[2.006,5.358],[4.882,.248],[2.595,-4.552],[-2.221,-4.77],[-4.911,-.134]]
function limit(segment,x,z){
  const [a,b]=segment
  const s=b[0]-a[0],t=b[1]-a[1],u=x-a[0],v=z-a[1]
  const w=max(0,min(1,(u*s+v*t)/(s*s+t*t)))
  return (u-w*s)**2+(v-w*t)**2
}
function pairs(points){return points.map((a,i)=>[a,points[(i+1)%points.length]])}
const chains=pairs(pins)
export function trinityBlocked(x,z){
  if(x< -653.1||x> -640.9||z< -218.1||z> -166.2)return false
  if(squareLights.some(([a,b])=>(x-a)**2+(z-b)**2<.335))return true
  x-=x0;z-=z0
  if(abs(z)>6.1)return false
  if(chains.some(l=>limit(l,x,z)<.130))return true
  if(pins.some(([u,v])=>(x-u)**2+(z-v)**2<.348))return true
  return chains.every(([[a,b],[c,d]])=>(z-b)*(c-a)<(x-a)*(d-b))
}
const rings=pairs(base)
function stonework(B,walk){
  const lathe=(f,u,d,h,profile,c,sides=12)=>{
    const [x,y,z]=f(u,h,d)
    B.lathe('stone',x,y,z,profile,sides,c)
  }
  const pipe=(points,r,c,n=6)=>B.rail('stone',points,r,n,c)
  // Radial courses retain the small offsets on each of the six lobes.
  function border(seq){
    for(const [a,b]of rings){
      const f=(v,s)=>ox([s[0]*v[0],s[0]*v[1]],s[1])
      for(let i=1;i<seq.length;i++){
        const s=seq[i-1],t=seq[i]
        const c=tint(s[2],.949+.056*sin(a[0]*7.5+a[1]))
        B.face('stone',f(a,s),f(b,s),f(b,t),f(a,t),c)
      }
    }
  }
  border([[1.009,18.44,umber],[1.009,19.204,rim],[1.014,19.219,ochre],
    [1.014,19.267,ochre],[.936,19.267,umber],[.936,19.375,rim],[.941,19.385,rim],
    [.941,19.424,ochre],[.876,19.424,shadeStone],[.876,19.518,rock],[.881,19.544,ochre],
    [.881,19.581,rim],[.53,19.581,rim],[.001,19.582,rim]])
  // The six-sided walk stops at a loose chain with short stone posts.
  for(const [i,[a,b]] of chains.entries()){
    const start=ox(a,0),end=ox(b,0)
    start[1]=walk(start[0],start[2]);end[1]=walk(end[0],end[2])
    B.lathe('iron',...start,[[-.27,.142],[.051,.172],[.143,.162],[.651,.144],
      [.691,.152],[.722,.16],[.767,.132],[.772,.105],[.814,.131],[.856,.16],
      [.923,.142],[.992,.067],[1.002,.006],[1.004,0]],10,i%2?rim:rock,PI*.11)
    const line=t=>{
      const p=lerp(start,end,t)
      p[1]+=.746-.276*4*t*(1-t)
      return p
    }
    const n=Math.floor(hypot(a[0]-b[0],a[1]-b[1])/.066)
    const x=b[0]-a[0],z=b[1]-a[1],w=hypot(x,z)
    for(let j=2;j<n-1;j++){
      const c=line(j/n)
      B.rail('iron',radii(6,t=>{
        const u=.048*cos(2*PI*t),v=.024*sin(2*PI*t)
        return [c[0]+u*x/w-(j%2?0:v*z/w),c[1]+(j%2?v:0),c[2]+u*z/w+(j%2?0:v*x/w)]
      }),.0068,4,railIron)
    }
  }
  return {B,lathe,pipe}
}

function enclosure(K){
  const {B,pipe,lathe}=K
  const anchor=[1,8,13,18,24,30].map(i=>base[i].map(a=>a*.813))
  function pillow(f,k,w,h,y){
    const facade=(u,t,d)=>f(k+u,t,d)
    for(let i=0;i<4;i++){
      const turn=(u,v,d)=>{
        const a=PI*i/2
        return facade(u*cos(a)+d*sin(a),v,d*cos(a)-u*sin(a))
      }
      const rim=(r,dh,z)=>[turn(-r,y+dh,z),turn(r,y+dh,z),
        turn(r,y+h-dh,z),turn(-r,y+h-dh,z)]
      const paths=[rim(w-.042,.048,w+.003),rim(w-.057,.064,w+.023),rim(w-.083,.089,w+.018)]
      for(let i=0;i<2;i++){
        const a=paths[i],b=paths[i+1]
        for(let j=0;j<4;j++)B.face('stone',a[j],a[(j+1)%4],b[(j+1)%4],b[j],i?rock:ochre)
      }
      B.face('stone',...paths[2],tint(rimStone,.996))
    }
  }
  const rimStone=shade(0x736b5c)
  function support(f,k,w){
    const course=(v,y,h,c)=>B.prism('stone',f,k-v,k+v,y,y+h,-v,v,c)
    course(w+.053,19.546,.108,rock);course(w+.036,19.648,.052,rimStone)
    course(w+.014,19.69,.041,umber);course(w,19.729,.494,rim)
    pillow(f,k,w,.494,19.729)
    course(w+.022,20.203,.027,shadeStone);course(w+.033,20.228,.046,rim)
    course(w+.067,20.266,.064,ochre);course(w+.052,20.322,.023,rimStone)
  }
  function rail(axis,start,finish,n){
    B.prism('stone',axis,start,finish,19.56,19.686,-.157,.157,rock)
    B.prism('stone',axis,start,finish,19.684,19.731,-.174,.174,rim)
    B.prism('stone',axis,start,finish,20.192,20.235,-.149,.149,shadeStone)
    B.prism('stone',axis,start,finish,20.233,20.286,-.177,.177,rimStone)
    B.prism('stone',axis,start,finish,20.286,20.325,-.198,.198,ochre)
    for(let i=0;i<n;i++){
      const centre=mix(start,finish,(i+.5)/n)
      lathe(axis,centre,0,19.723,
        [[0,.109],[.035,.103],[.059,.079],[.087,.055],[.116,.047],[.159,.057],[.193,.09],
         [.229,.103],[.274,.091],[.291,.071],[.303,.078],[.328,.071],[.371,.043],
         [.408,.048],[.442,.073],[.453,.095],[.477,.099]],rock,10)
    }
  }
  function gate(axis,mid,r){
    // Mirror the two iron leaves at the central upright. Width and
    // perforations follow the straight-on photograph of the threshold.
    const at=(t,v,d=.018)=>axis(mid+r*t,19.61+.686*v,d)
    const line=(points,r=.013,tone=railIron)=>B.rail('iron',points,r,6,tone)
    const scroll=(s,x,y,m,n,a,h)=>line(radii(19,t=>{
      const phi=a+t*h,v=1-.82*t
      return at(s*(x+m*v*cos(phi)),y+n*v*sin(phi),.012)
    }),.011)
    for(const s of [-1,1]){
      B.prism('iron',axis,mid+s*.014-.016,mid+s*.014+.016,19.592,20.304,-.016,.044,railIron)
      for(const y of [0,.991])line([at(0,y),at(1.09*s,y)],.017)
      line([at(.992*s,0),at(.992*s,.992)],.014)
      const curve=(v,h,u,d=0)=>line(radii(22,t=>{
        const a=h+t*u
        return at(s*(.586+.416*cos(a)),v+.193*sin(a),d)
      }),.014)
      curve(.498,-.18,6.552,.032)
      for(const d of [-1,1]){
        const flip=v=>d>0?v:1-v
        const path=(nodes,width=.012,z=.044)=>line(nodes.map(([x,y])=>at(x*s,flip(y),z)),width)
        path([[.031,.033],[.211,.106],[.374,.116],[.503,.086],[.707,.052],
          [.895,.066],[.982,.129],[.969,.264],[.864,.343],[.683,.345]])
        path([[.093,.019],[.214,.128],[.296,.199],[.407,.229],[.588,.199],
          [.605,.147],[.596,.111],[.537,.104]])
        path([[.284,.05],[.407,.197],[.493,.378],[.519,.537]],.012,.053)
        path([[.069,.101],[.154,.191],[.211,.297],[.348,.393],[.499,.492]],.012,.011)
        for(const u of [.013,.067,.132]){
          path([[.193,.079+u],[.308,.147+u*.633],[.393,.196+u*.884]],.008,.051)
        }
        scroll(s,.824,flip(.243),.175,.113,-d*1.523,6.35*d)
      }
      line([at(.51*s,.498),at(.843*s,.499)],.013)
      for(const d of [-1,1])line([at(.711*s,.5),at(.759*s,.508+.023*d),at(.834*s,.50+.047*d)],.008)
      for(const y of [.098,.467,.968])lathe(axis,mid+s*.028,.046,19.61+.686*y,
        [[-.016,.015],[0,.021],[.014,.01]],bronze,7)
    }
    lathe(axis,mid,.021,20.287,[[0,.028],[.028,.034],[.051,.021],[.066,.008]],railIron,10)
  }
  for(const [j,[a,b]] of pairs(anchor).entries()){
    const [x,z]=a
    const phi=Math.atan2(z,x)/degrees
    const f=frame(phi,0,x+x0,z+z0)
    support(f,0,.273)
    lathe(f,0,0,20.319,[[0,.249],[.026,.247],[.066,.218],[.119,.183],
      [.155,.186],[.199,.209],[.212,.239],[.239,.247],[.258,.219]],rimStone,12)
    if(j===1||j===2||j===4||j===5){
      const a=j===1?77:j===2?108:phi
      statue(B,frame(a,0,x+x0,z+z0),j===1||j===4?'cherub':'child',.004,20.568,21.658,.539,.258)
    }else{
      lathe(f,0,0,20.558,[[0,.223],[.056,.183],[.096,.116],[.176,.095],[.237,.164],
        [.247,.189],[.347,.257],[.47,.236],[.633,.141],[.67,.192],[.702,.181],
        [.731,.137],[.77,.109],[.82,.067],[.879,.054],[.921,.011]],ochre)
      for(const u of [-1,1])pipe([f(u*.136,21.113),f(u*.267,21.188),
        f(u*.283,21.098),f(u*.226,20.977)],.028,rock)
    }
    const axis=B.frame([b[0]+x0,b[1]+z0],[x+x0,z+z0])
    const w=axis.w
    if(j===1){
      const mid=w/2
      for(const s of [-1,1])support(axis,mid+s*.701,.239)
      rail(axis,.236,mid-.938,2)
      rail(axis,mid+.938,w-.236,2)
      gate(axis,mid,.463)
    }else rail(axis,.238,w-.238,max(4,Math.round((w-.622)/.344)))
  }
}
function plinth(K){
  const {B,pipe,lathe}=K
  // Centre to lateral bevel in each sector. The granite band has
  // three lobes, its central cartouches face the street axes.
  const path=[[-1.851,1.129],[-1.355,1.497],[-1.164,1.434],[-1.017,1.249],
    [-.824,1.139],[-.631,1.095],[-.565,1.168],[-.465,1.211],
    [.465,1.211],[.565,1.168],[.631,1.095],[.824,1.139],
    [1.017,1.249],[1.164,1.434],[1.355,1.497],[1.851,1.129]]
  const section=[[19.568,1.238],[19.668,1.225],[19.71,1.167],[19.78,1.167],
    [19.867,1.131],[19.923,1.096],[20.751,1.096],[20.86,1.126],
    [20.974,1.115],[21.047,1.02],[21.104,1.001],[21.187,1.001],[21.23,.98],
    [23.503,.98],[23.599,1.004],[23.657,1.029],[23.716,1.026],[23.759,1.078],
    [23.817,1.08],[23.882,1.127],[23.939,1.144],[24.009,1.144],[24.034,.22]]
  for(const [i,a]of axes.entries()){
    const f=frame(a)
    const o=(p,j)=>{
      const [h,m]=section[j],[u,d]=p
      const rise=j>=13?.363*sqrt(max(0,1-(u/.625)**2)):0
      return f(u*m,h+rise,d*m)
    }
    function course(l,r){
      const n=hypot(l[0]-r[0],l[1]-r[1])>.79?22:3
      for(let j=1;j<section.length;j++){
        const h=j===13?'panel':j===6?'base':'mould'
        const tone=j===13?[.482,.457,.427]:j===6?.767:j===22?.94:j%3===0?1.094:.867
        B.grid('photo',n,1,(u,v)=>o(lerp(l,r,u),j-1+v),(u,v)=>uv(h,u,1-v),tone)
      }
    }
    for(let j=1;j<path.length;j++)course(path[j-1],path[j])
    const start=frame(a-120)(-1.851,0,1.129)
    const r=start[0]-x0,s=start[2]-z0
    course(path.at(-1),[r*sin(a*degrees)-s*cos(a*degrees),r*cos(a*degrees)+s*sin(a*degrees)])
    const inset=(f,w,lo,hi,deep,texture,light)=>{
      const at=(u,v,d=deep)=>{
        const x=u*2-1
        const k=sqrt(max(0,1-x*x))
        const centre=w>.41,arc=centre?sqrt(max(0,1-(x/.488)**2)):k
        return f(w*x,mix(lo+(centre?.231:.116)*arc,hi-(centre?.327:.182)*(1-arc),v),d)
      }
      B.grid('photo',22,9,(u,v)=>at(u,v),(u,v)=>uv(texture,u,1-v),light)
      for(const d of [deep+.009,deep+.036]){
        for(const u of [0,1])pipe([at(u,0,d),at(u,1,d)],d>deep+.02?.02:.046,rock,7)
        for(const v of [0,1])pipe(radii(22,t=>at(t,v,d)),d>deep+.02?.024:.051,umber,7)
      }
    }
    inset(f,.459,21.273,23.806,1.205,i===0?'sand':i===1?'nwInscription':'dedication',i===0?.811:1.143)
    // Central shield and guide ring of the spout inside the lower arch.
    B.ring('stone',f,0,21.303,1.242,.11,.021,18,bronze)
    pipe([f(0,21.318,1.213),f(0,21.291,1.388),f(0,21.229,1.417)],.027,bronze,8)
    for(const s of [-1,1]){
      pipe(radii(15,t=>f(s*(.076+.078*cos(2*PI*t)),21.262+.067*sin(2*PI*t),1.235)),.014,ochre,6)
    }
    B.prism('stone',f,-.342,.342,20.297,20.654,1.315,1.342,umber)
    const slate=shade(0xb1ab9e)
    B.prism('stone',f,-.32,.32,20.312,20.637,1.337,1.348,slate)
    // Slender rose-marble side panels and their raised arch rims.
    for(const s of [-1,1]){
      const n=f(s*1.565,0,1.285)
      const m=frame(a-36.545*s,0,n[0],n[2])
      inset(m,.239,21.328,23.443,.025,'panel',1.048)
      const edge=f(.64*s,0,1.085)
      B.lathe('stone',edge[0],0,edge[2],[[21.06,.106],[21.18,.092],
        [21.25,.072],[23.392,.072],[23.548,.106],[23.597,.123]],8,umber)
    }
    pipe(radii(34,t=>f((2*t-1)*.597,23.931+.373*sqrt(max(0,1-(2*t-1)**2)),1.398)),.051,ochre,9)
    if(i===0){
      // Front mensa, set between the balustrade returns.
      B.prism('stone',f,-.764,.764,19.551,19.696,1.18,2.207,rim)
      B.prism('stone',f,-.612,.612,19.693,20.158,1.162,2.033,rock)
      B.prism('stone',f,-.816,.816,20.155,20.256,1.153,2.252,ochre)
    }else{
      // The two shallow basins below the lettering.
      B.grid('stone',24,8,(u,v,i,j)=>{
        const a=u*PI
        const [h,t]=[[19.64,.68],[19.82,.81],[20.014,.952],[20.046,1.],[20.12,1.],
          [20.145,.819],[20.07,.756],[19.942,.698],[19.93,.013]][j]
        return f(.83*cos(a)*t,h,1.23+.843*sin(a)*t)
      },null,(u,v)=>v>.618?shadeStone:rock)
      pipe([f(0,20.622,1.187),f(0,20.622,1.547),f(0,20.523,1.62)],.052,bronze,9)
      B.ring('stone',f,0,20.604,1.342,.111,.032,20,bronze)
    }
  }
}

function figuresAndSpire(K){
  const {B,pipe,lathe}=K
  const gold=(points,r,n=8,c=aureate)=>B.rail('gilt',points,r,n,c)
  const triangle=(layers,stone)=>{
    for(const a of axes){
      const f=frame(a)
      for(let j=1;j<layers.length;j++){
        const [h,r]=layers[j-1],[y,d]=layers[j]
        const colour=tint(stone,r>d?.883:1.106)
        B.face('stone',f(-sqrt(3)*r,h,r),f(sqrt(3)*r,h,r),
          f(sqrt(3)*d,y,d),f(-sqrt(3)*d,y,d),colour)
      }
    }
  }
  triangle([[23.915,.808],[24.17,.797],[24.232,.723],[24.41,.738],[24.552,.657],
   [24.621,.553],[26.693,.553],[26.718,.599],[26.872,.61],[27.106,.733],[27.147,.789],
   [27.222,.789],[27.288,.861],[27.364,.864],[27.387,.001]],rock)
  for(const a of axes){
    const f=frame(a)
    B.grid('photo',5,5,(u,v)=>f((u-.5)*1.499,24.608+2.033*v,.561),
      (u,v)=>uv('tablet',u,1-v),1.37)
    for(const s of [-1,1])pipe([f(.794*s,24.63,.571),f(.794*s,26.67,.571)],.057,umber)
  }
  // Six distinct figures. Q30 looks in from the NW, V149 from the
  // south, V133 from the NE. The halo in V149 belongs to the Immaculata.
  const bay=frame(91.71)
  lathe(bay,0,1.169,24.13,[[0,.32],[.12,.334],[.187,.293],[.221,.316],[.284,.333],[.361,.344],[.433,.339],[.493,.317],[.561,.277],
    [.627,.213],[.681,.144],[.697,.083]],pale,24)
  pipe(radii(28,t=>bay(.326*cos(2.5*PI*t),24.313+.461*t,1.164+.33*sin(2.5*PI*t))),.034,ochre,7)
  statue(B,bay,'virgin',1.171,24.778,26.65,.951,.276)
  for(const [i,name] of ['mitre','staff','north'].entries()){
    const f=frame(31.71+i*120)
    lathe(f,0,1.759,23.978,[[0,.413],[.087,.409],[.167,.327],[.196,.322]],rock,14)
    const [x,,z]=f(0,0,1.772)
    const g=frame([49.2,148.9,271.71][i],0,x,z)
    statue(B,g,name,0,24.077,[26.626,26.298,26.539][i],.979,.368)

  }
  for(const [i,name]of ['northWest','northEast'].entries()){
    const f=frame(211.71+i*120)
    lathe(f,0,1.233,24.008,[[0,.476],[.131,.463],[.25,.398],[.312,.363]],rock,14)
    statue(B,f,name,1.214,24.22,26.72,.866,.317)
  }
  gold(radii(26,t=>bay(.291*cos(2*t*PI),26.501+.295*sin(2*t*PI),1.071)),.029)
  for(let i=0;i<12;i++){
    const a=PI*i/6
    gold(radii(10,(t,j)=>{
      const r=j%2?.024:.057
      return bay(.29*cos(a)+r*cos(2*PI*t),26.504+.294*sin(a)+r*sin(2*PI*t),1.083)
    }),.011,5,highlight)
  }
  // Upper sculptural group, cross to the viewer's left. The face
  // carrying the gilded dove is turned towards the lower square.
  const turned=(x,a)=>{const [u,,z]=bay(x,0,.032);return frame(a,0,u,z)}
  statue(B,turned(-.544,96.),'christ',.578,27.356,29.072,1.308,.351)
  statue(B,turned(.598,86.),'father',.559,27.355,29.347,1.362,.378)
  // Three-sided obelisk with a recessed, round-headed field on each face.
  const half=h=>.257-.067*(h-29.061)/(36.55-29.061)
  for(const a of axes){
    const f=frame(a)
    const at=(s,y,d=0)=>f(s*sqrt(3)*half(y),y,half(y)+d)
    B.grid('photo',10,16,(u,v)=>at(2*u-1,mix(27.332,36.714,v)),
     (u,v)=>uv('shaft',u,1-v),1.23)
    const end=(t,top)=>top?36.231+.251*sin(PI*t):29.63-.201*sin(PI*t)
    const window=(t,v,d)=>at((t*2-1)*.544,mix(end(t,false),end(t,true),v),d)
    B.grid('photo',11,24,(u,v)=>window(u,v,.012),(u,v)=>uv('shaft',u,1-v),.677)
    for(const v of [0,1])pipe(radii(21,t=>window(t,v,.038)),.028,rock)
    for(const t of [0,1])pipe([window(t,0,.031),window(t,1,.031)],.026,rock)
    B.face('stone',at(-1,36.714),at(1,36.714),f(0,37.221,0),null,pale)
  }
  // The 2023 upward view shows a dark, modelled dove in front of
  // a gilt sun, with the head turned toward the street on the left.
  function ray(y,d,a,r,w,b){
    const at=(m,e=0,q=0)=>bay(m*cos(a)-e*sin(a),y+m*sin(a)+e*cos(a),d+q)
    const tip=at(r,0,b)
    for(const s of [-1,1]){
      B.face('gilt',at(.127,w*s),at(r*.91,w*.566*s,b*.91),tip,at(.193,0,.028),
        s===1?aureate:highlight)
    }
  }
  for(let k=0;k<8;k++){
    for(let j=-2;j<=2;j++)ray(33.016,.323,PI/4*k+.052*j,
      (.73-.064*abs(j))*(k%2?.913:1),.016,.031)
    for(let j=-1;j<=1;j++)ray(33.016,.314,PI/4*(k+.5)+j*.111,
      .347-.041*abs(j),.015,.017)
  }
  const ell=(key,x,y,d,w,h,b,c)=>{
    B.grid(key,16,9,(u,v)=>{
      const a=2*PI*u,t=(v-.5)*PI
      return bay(x-w*cos(a)*cos(t),y+h*sin(t),d+b*sin(a)*cos(t))
    },null,c)
  }
  ell('gilt',0,33.016,.321,.222,.222,.038,highlight)
  const dark=shade(0x3d3527),bronzed=shade(0x564630)
  ell('stone',0,33.083,.488,.081,.166,.093,dark)
  ell('stone',-.029,33.222,.507,.064,.062,.065,bronzed)
  pipe([bay(-.062,33.221,.541),bay(-.124,33.199,.541)],v=>.023-.022*v,dark,6)
  for(const s of [-1,1]){
    for(let j=0;j<10;j++){
      const t=j/9
      const end=bay(s*(.23+.247*t),33.071+.202*t+.057*sin(PI*t),.541-.148*t)
      const root=bay(.046*s,33.073+.047*t,.493)
      const fold=bay((.166+.06*t)*s,33.132+.157*t,.477+.018*t)
      const point=u=>lerp(lerp(root,fold,u),lerp(fold,end,u),u)
      pipe(radii(6,point),v=>.004+.019*(1-v)+.023*sin(PI*v),j%3===0?bronzed:dark,6)
    }
    for(let j=0;j<4;j++)pipe([bay(0,33.029,.466),
      bay(j*.016*s,32.984,.451),bay((j+.5)*.029*s,32.838+.007*j,.525)],
      v=>.028-v*.01,bronzed,6)
  }
  // Gilt front plate and raised rims of the Eye of Providence.
  gold([bay(0,37.11),bay(0,37.383,-.015)],.026,7,bronze)
  const y=37.645
  const tri=(h,s)=>[bay(0,y+.439*s,h),bay(-.481*s,y-.283*s,h),bay(.481*s,y-.283*s,h)]
  B.face('gilt',...tri(0,1),null,aureate)
  for(const d of [-.026,.026]){
    for(const s of [.811,1.])for(const [l,r]of pairs(tri(d,s)))gold([l,r],.031)
    gold(radii(26,t=>bay(.157*cos(2*PI*t),y-.074+.069*sin(2*PI*t),d)),.018,7,highlight)
    gold(radii(18,t=>bay(.039*cos(2*PI*t),y-.074+.039*sin(2*PI*t),d)),.016,7,bronze)
  }
  ell('gilt',0,y-.071,.022,.041,.045,.019,bronze)
  for(const [l,r]of pairs(tri(0,1)))for(let i=0;i<=9;i++){
    const p=lerp(l,r,i/10)
    const v=p.map((q,k)=>q-[x0,y,z0][k])
    const ray=p.map((u,k)=>u+v[k]*(i%2?.249:.382))
    gold([p,ray],i%2?.012:.018,6,highlight)
  }
}


// 100695 and 100698, MHMP electric inventory. The beam field already
// uses the two inventory stations. These fittings provide near detail.
function lamps(K,walk){
  const {B,pipe}=K
  for(const [x,z,h,id] of squareLights){
    const y=walk(x,z)
    const f=frame(id===100698?300:106,0,x,z)
    const top=y+h
    B.lathe('iron',x,0,z,[[y-.258,.182],[y+.024,.241],[y+.128,.241],[y+.17,.215],
      [y+.54,.183],[y+.582,.225],[y+.646,.217],[y+.779,.16],
      [y+.898,.172],[y+1.062,.119],[y+1.107,.153],[y+1.163,.123],
      [y+1.38,.107],[y+1.409,.141],[y+1.452,.128],[y+1.57,.078],
      [top-2.49,.058],[top-2.439,.084],[top-2.398,.067],[top-2.324,.068],
      [top-2.288,.099],[top-2.193,.123],[top-2.156,.161],[top-2.093,.151],
      [top-1.994,.053]],16,railIron)
    B.lathe('iron',x,top,z,[[-1.103,.046],[-1.051,.115],[-.979,.103],
      [-.823,.024],[-.731,.044],[-.599,.039],[-.558,.128],[-.489,.084],
      [-.372,.021],[-.314,.035],[-.019,.008],[0,0]],12,railIron)
    const hint=(points,r,c=railIron)=>B.rail('iron',points.map(([u,a,d=0])=>f(u,top-a,d)),r,7,c)
    for(const s of [-1,1]){
      for(const d of [-.053,.053]){
        hint([[0,2.09,d],[.152*s,1.972,d],[.229*s,1.787,d],
         [.426*s,1.572,d],[.539*s,1.352,d],[.538*s,1.202,d],
         [.472*s,1.077,d],[.417*s,1.028,d],[.343*s,1.022,d],
         [.334*s,.872,d],[.246*s,.719,d],[.111*s,.621,d],[0,.599,d]],.025)
        hint([[0,1.985,d],[.18*s,1.785,d],[.299*s,1.542,d],[.344*s,1.397,d],
         [.335*s,1.265,d],[.218*s,1.133,d],[.206*s,.946,d],[.151*s,.894,d],[0,.845,d]],.02)
        for(const [dx,dy,r]of [[.472,1.217,.092],[.227,1.941,.091],[.116,.739,.083]]){
          hint(radii(19,t=>{
            const a=t*PI*2.66,b=r*(1-t*.772)
            return [(dx+b*cos(a))*s,dy+b*sin(a),d]
          }),.018)
        }
      }
      B.lathe('iron',...f(.515*s,top-1.178),[[-.046,.017],[0,.063],[.04,.051],[.083,.006]],9,bronze)
    }
    B.grid('opal',18,13,(u,v)=>{
      const a=2*PI*u,b=(v-.5)*PI,r=.172*cos(b)
      return f(r*cos(a),top-1.378+.246*sin(b),sin(a)*r)
    },null,[.86,.843,.752])
    for(let i=0;i<8;i++)B.rail('iron',radii(9,t=>{
      const b=(t-.5)*2.79,r=.174*cos(b),a=i*PI/4+.369*t
      return f(r*cos(a),top-1.378+.249*sin(b),sin(a)*r)
    }),.0067,4,railIron)
  }
}

// Index actual surfaces for flying. A 9 cm grid only selects candidates.
// The height is evaluated on the actual triangles at query time.
function grid(group){
  const cells=new Map()
  const key=(x,z)=>Math.floor((x-x0)*11)+256*Math.floor((z-z0)*11)
  let faces=0
  for(const piece of group.children){
    const {attributes,index}=piece.geometry
    const p=attributes.position.array,I=index.array
    faces+=I.length/3
    for(let i=0;i<I.length;i+=3){
      const a=3*I[i],b=3*I[i+1],c=3*I[i+2]
      const x=p[a],z=p[a+2],dx=p[b]-x,dz=p[b+2]-z,ex=p[c]-x,ez=p[c+2]-z
      const det=dx*ez-ex*dz
      if(abs(det)<1.e-9)continue
      const x1=Math.floor((x+min(0,dx,ex)-x0)*11),x2=Math.floor((x+max(0,dx,ex)-x0)*11)
      const z1=Math.floor((z+min(0,dz,ez)-z0)*11),z2=Math.floor((z+max(0,dz,ez)-z0)*11)
      const tri=[x,z,ez/det,-ex/det,-dz/det,dx/det,p[a+1],p[b+1]-p[a+1],p[c+1]-p[a+1]]
      for(let j=z1;j<=z2;j++)for(let n=x1;n<=x2;n++){
        const k=n+256*j
        if(!cells.has(k))cells.set(k,[])
        cells.get(k).push(tri)
      }
    }
  }
  function height(x,z){
    if(abs(x-x0)>5.8||z< -214||z> -167.96)return -Infinity
    const list=cells.get(key(x,z))
    if(!list)return -Infinity
    let top=-Infinity
    for(const [a,b,l,r,d,e,y,v,w]of list){
      const s=(x-a)*l+(z-b)*r,t=(x-a)*d+(z-b)*e
      if(s>=-1e-6&&t>=-1e-6&&s+t<1.000001)top=max(top,y+s*v+t*w)
    }
    return top
  }
  return {faces,height}
}

function rawColumn(walk){
  const group=new T.Group()
  group.name='Malostranské náměstí · Sloup Nejsvětější Trojice'
  const options={side:T.DoubleSide,vertexColors:true}
  const stone=new T.MeshLambertMaterial(options)
  const iron=stone.clone(),photo=stone.clone()
  const gilt=new T.MeshStandardMaterial({...options,metalness:.32,roughness:.414,
    emissive:0xae7925,emissiveIntensity:.244})
  const opal=new T.MeshLambertMaterial({...options,emissive:0xffbd64,emissiveIntensity:.08})
  const B=masonry(group,{stone,iron,photo,gilt,opal})
  const K=stonework(B,walk)
  enclosure(K)
  plinth(K)
  figuresAndSpire(K)
  lamps(K,walk)
  B.finish()
  for(const m of group.children){
    poleFans(m.geometry)
    m.name=m.name.replace('Vitus','Sloup Nejsvětější Trojice')
    m.castShadow=m.material!==opal
    m.receiveShadow=true
  }
  return {group,stone,iron,photo,gilt,opal}
}

export function columnParts(group=rawColumn(()=>19).group){
  // Lampposts use a locally sampled road elevation. Exclude them from
  // the stone relief bake so the calculation stays datum-independent.
  return group.children.map(m=>({g:m.geometry,id:0,key:m.name.split(' · ').at(-1)}))
    .filter(p=>['photo','stone','gilt'].includes(p.key))
}
export function trinity(walk){
  const {group,stone,iron,photo,gilt,opal}=rawColumn(walk)
  const occlusion=columnShade(columnParts(group))
  const {height,faces}=grid(group)
  group.userData.trinity={faces,occlusion,ring:base.length,figures:Object.keys(figures).length,chains:chains.length}
  let band
  async function add(parent,state){
    const loader=new T.TextureLoader()
    const [tex,grain]=await Promise.all([atlas,fleck].map(url=>loader.loadAsync(url)))
    band=grain
    band.wrapS=band.wrapT=T.RepeatWrapping
    band.anisotropy=8
    tex.colorSpace=T.SRGBColorSpace
    tex.anisotropy=8
    tex.flipY=false
    photo.map=tex
    for(const mat of [stone,photo,iron,gilt]){
      const glint=mat===gilt
      mat.customProgramCacheKey=()=>glint?'trinity-gilding':'trinity-stone'
      mat.onBeforeCompile=s=>{
        s.uniforms.uDusk=state.night
        s.uniforms.roughField={value:band}
        s.vertexShader='varying vec3 monument;\n'+s.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\nmonument=position;')
        s.fragmentShader='varying vec3 monument;uniform float uDusk;uniform sampler2D roughField;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
          float h=monument.y-19.;
          float ao=mix(.603,1.,smoothstep(-.02,.97,h));
          vec3 b=monument-vec3(-647.16,19.,-199.91);
          vec2 xy=vec2(b.x+b.z*.537+b.y*.22,b.y+b.z*.826-b.x*.231);
          vec2 st=vec2(b.z-b.y*.417,b.x*.906+b.z*.135+b.y*.463);
          float granite=texture2D(roughField,xy*vec2(1.163,1.172)).r*.498
            +texture2D(roughField,st*vec2(2.447,2.571)).r*.324
            +texture2D(roughField,(xy.yx-st)*vec2(.288,.329)).r*.178;
          ao*=clamp(1.+(granite-.501)*${glint?'.372':'1.289'},.613,1.511);
          vec2 dir=monument.xz-vec2(-647.16,-199.91);
          float d=length(dir);
          float glow=exp(-.043*h)*(.35+.685*max(0.,dot(normalize(dir+vec2(.002)),vec2(.066,.998))));
          vec3 day=diffuseColor.rgb*${glint?'.29':'.073'}+outgoingLight*${glint?'1.177':'.937'};
          vec3 evening=.692*outgoingLight+vec3(1.19,.596,.217)*glow*diffuseColor.rgb;
          outgoingLight=mix(day,evening,uDusk)*ao;
          #include <opaque_fragment>
        `)
      }
    }
    parent.add(group)
  }
  return {group,add,height,dispose(){photo.map?.dispose();band?.dispose()},
    update(t){opal.emissiveIntensity=.04+1.98*t;gilt.emissiveIntensity=.262+.469*t}}
}
