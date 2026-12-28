import {mix,TAU} from '../vitus/mesh.js'
import {axis,altar,rail} from './hallPlan.js'
import {bead,curve,image,profile,sheet} from './hallParts.js'

const front=x=>(u,h,d=0)=>[x-d,h,axis+u]
function candlestick(b,p,k){
  const [x,y,z]=p
  b.lathe('silver',x,y,z,[[0,.107],[.028,.118],[.057,.074],[.125,.05],
    [.262,.036],[.321,.059],[.367,.033],[.471,.044],[.513,.096],[.539,.096]],9,1.084)
  b.post('wax',x,z,.024,y+.539,y+.848,8,1.05)
  if(k)bead(b,'flame',[x,y+.884,z],.026,1,1.718)
}
function glory(b){
  // The control at X=29.95 is on the face of the cross. Set the base
  // behind it so the applied gilt strips stay on the control plane.
  const f=front(altar+.47)
  const low=8.337,peak=15.418
  // I29: the glass-coloured glory and the clouds are separate layers.
  const arc=s=>{
    const x=(s-.5)*2
    return 10.427+3.184*Math.sqrt(Math.max(0,1-x*x))+.552*(1-x*x)
  }
  b.grid('panels',64,12,(u,t)=>{
    const x=(u-.5)*6.89,y=mix(low,arc(u),t)
    const r=Math.hypot(x,y-11.3)
    return f(x,y,.127+.192*Math.exp(-.197*r*r))
  },(u,t,p)=>sheet('tribune',.5+(p[2]-axis)/7.912,(peak-p[1])/(peak-low)),1.052)
  // The cross itself extends beyond the rim of the semicircle.
  const beam=(x,w,y,z)=>{
    b.prism('brown',f,x-w,x+w,y,z,.36,.479,.945)
    b.prism('gilt',f,x-w+.013,x+w-.013,y+.008,z-.01,.473,.525,1.29)
  }
  beam(.013,.075,11.328,15.358)
  beam(.013,.579,14.733,14.875)
  for(let i=0;i<38;i++){
    const a=i*TAU/38
    const end=i%2?2.339:2.614
    const point=(r,s)=>f(r*Math.sin(a+s),11.314+r*Math.cos(a+s),.317+.029*Math.cos(i*4.52))
    if(Math.cos(a)<-.883)continue
    b.face('gilt',point(.12,-.023),point(.125,.026),point(end,.007),point(end,-.006),.922)
  }
  bead(b,'gilt',f(.011,11.325,.411),.149,1.24)
  b.grid('panels',33,9,(u,v)=>{
    const y=8.441+1.574*v
    const z=(2*u-1)*2.988
    return f(z,y,.27+.126*Math.sin(Math.PI*v)*Math.cos(z*2.33))
  },(s,t,p)=>sheet('tribune',.5+(p[2]-axis)/7.912,(peak-p[1])/(peak-low)),1.042)
}
function canvas(b){
  const f=front(30.516),h=7.725,x=1.495,base=3.126,r=1.249
  const top=u=>h-r+r*Math.sin(Math.PI*u)
  const at=(u,t,d)=>f(-x*Math.cos(Math.PI*u),mix(base,top(u),t),d)
  b.grid('panels',36,9,(s,t)=>at(s,t,.045),
    (s,t,p)=>sheet('stigmata',.5-(.5*Math.cos(s*Math.PI)),1.-(p[1]-base)/(h-base)),[1.182,0,.436])
  for(const [d,w,key]of[[.026,.143,'bruno'],[.158,.053,'gold'],[.197,.019,'gilt']]){
    const path=curve(39,u=>at(u,1,d))
    path.unshift(at(0,0,d))
    path.push(at(1,0,d),path[0])
    b.rail(key,path,w,8)
  }
}
function colonnade(b){
  const f=front(30.099)
  for(const s of [-1,1]){
    for(const [u,d,r]of[[1.866,.018,.237],[2.143,-.211,.192],[2.968,.036,.228]]){
      const z=axis+s*u,x=30.099-d
      b.lathe('bruno',x,2.89,z,[[0,.361],[.065,.361],[.097,.305],[.15,.291],[.208,r],[.26,r]],14,1.046)
      b.lathe('gold',x,3.003,z,[[0,.318],[.063,.309],[.095,.286],[.15,.303],[.19,.244]],14,.983)
      b.grid('panels',20,8,(v,t)=>{
        const angle=v*TAU
        const w=r*(1.-.071*t+.031*Math.sin(Math.PI*t))+.006*Math.sin(v*TAU*8)
        return [x-w*Math.cos(angle),mix(3.14,6.866,t),z+w*Math.sin(angle)]
      },(v,t)=>sheet('shaft',.5+.44*Math.sin(v*TAU),1.-t),
      v=>.935+.198*Math.cos(v*TAU))
      b.lathe('gold',x,6.814,z,[[0,r],[.09,r+.018],[.13,r+.043],[.226,r+.101],[.31,r+.126],[.356,r+.128]],14)
      image(b,'acanthus',f,s*u-.292,s*u+.292,6.772,7.21,d+.296,.975)
      b.prism('brown',f,s*u-.378,s*u+.378,7.16,7.445,d-.233,d+.361)
    }
    const z=axis+s*2.364
    b.lathe('gold',29.482,1.787,z,[[0,.04],[.111,.139],[.312,.139],[.604,.268],
      [.854,.407],[.97,.387],[1.013,.458],[1.103,.444]],16,.991,0,.893)
    b.box('bruno',29.492,2.884,z,.855,.064,.791,1.28)
  }
  image(b,'pediment',f,-3.342,3.342,7.38,8.941,.138,1.162)
  profile(b,'bruno',f,-3.327,3.327,[[8.187,.142],[8.241,.243],[8.298,.304],[8.351,.326]],-.136)
  image(b,'base',f,-3.356,3.356,.417,2.891,.224,1.07)
  b.prism('bruno',f,-3.415,3.415,.322,2.913,-1.768,.205,.9)
  image(b,'tabernacle',f,-.71,.71,1.219,3.581,1.049,[1.08,0,.47])
  b.prism('trim',f,-.686,.686,1.194,3.011,.194,1.023)
  b.prism('gilt',f,-.718,.718,1.226,1.339,.325,1.094,1.06)
  bead(b,'gilt',f(0,3.55,.991),.151,1.24)
  b.prism('brown',f,-2.233,2.233,.463,1.331,.288,1.268,.882)
  b.prism('white',f,-2.316,2.316,1.314,1.391,.771,1.311,1.084)
  for(const s of [-1,1]){
    for(const u of [.969,1.458,1.935])candlestick(b,f(u*s,1.39,.948),true)
  }
}
function table(b){
  const f=front(23.788),w=.89
  const profile=[[.17,.846],[.232,.851],[.276,.797],[.398,.774],[1.124,.886],
    [1.163,.903],[1.201,.898],[1.251,.949],[1.301,.944]]
  for(const end of [0,1]){
    b.grid('panels',11,profile.length-1,(s,t,i,j)=>f((2*s-1)*profile[j][1],profile[j][0],end?-.878:.123),
      (s,t,p)=>sheet('mensa',s,(1.301-p[1])/1.131),end?.678:1.108)
    b.grid('wood',2,profile.length-1,(s,t,i,j)=>f((end?1:-1)*profile[j][1],profile[j][0],mix(-.878,.123,s)),null,.795)
  }
  b.prism('white',f,-w-.082,w+.082,1.287,1.36,-.917,.173,1.06)
  b.prism('gold',f,-w-.06,w+.06,1.233,1.267,-.909,.155,.825)
  b.prism('black',f,-w,w,.154,.217,-.902,.149,.98)
  for(const s of [-1,1]){
    const [x,h,z]=f(s*.782,1.359,.036)
    b.post('wax',x,z,.031,h,h+.152)
    bead(b,'flame',[x,h+.168,z],.015,1,2)
  }
}
function balusters(b){
  const f=front(rail)
  b.prism('grey',f,-3.427,3.427,.005,.171,-.175,.108,.817,[2,2])
  b.prism('bruno',f,-3.398,3.398,.152,.226,-.147,.069,1.124)
  b.prism('trim',f,-3.414,3.414,.716,.778,-.157,.094,.967)
  for(let j=0;j<30;j++){
    const [x,,z]=f(mix(-3.241,3.241,j/29),0,-.011)
    b.lathe('grey',x,.212,z,[[0,.069],[.064,.069],[.096,.056],[.193,.097],
      [.282,.091],[.371,.054],[.399,.038],[.433,.046],[.475,.067],[.508,.069]],9,.751)
  }
}
export function highAltar(b){
  const f=front(31.828)
  b.prism('bruno',f,-3.435,3.435,.236,7.745,-.224,1.192,.877)
  glory(b)
  canvas(b)
  colonnade(b)
  table(b)
  balusters(b)
}
