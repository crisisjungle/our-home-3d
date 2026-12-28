// Velikovský dům, Malostranské náměstí 518/20. Keep the actual IPR
// roof and height queries. The ground-floor footprint is the surveyed
// ZPS detail 1000262664872, not the edge of the much coarser roof.
import {sideWalk,sideBlocked,doors,northGallery} from './tomasska.js'
import {frame,mix,lerp,TAU} from '../vitus/mesh.js'
export {default as velikovskyMap} from './velikovsky.webp'
const f=frame([-498.15,-229.75],[-483.3,-228.6])
const openings=[[.2705,3.6884],[4.8012,8.3941],[9.5265,13.2057]]
const piers=[[-.5015,.2705,-.176],[3.6795,4.7936,.194],[8.381,9.5112,.178]]
const corner=[[13.2057,-.2376],[13.79,.5667],[14.5085,.4821],[15.0774,-.1022],[15.1079,-.856],[14.3596,-1.379],[13.27,-1.208]]
const bay=[[12.36,-.138],[13.798,.978],[15.38,.292],[15.94,-.916],[15.18,-2.018],[13.74,-2.43],[12.47,-1.626]]
const axis=[14.109,-.718]
const inside=(x,z)=>x> -500&&x< -479&&z> -237&&z< -224
function coords(x,z){
  const a=x-f.a[0],b=z-f.a[1]
  return [f.dx*a+f.dz*b,f.dx*b-f.dz*a]
}

function passage(u,d){
  if(u<-.549||u>16.67||d< -4.389||d>-.225)return false
  if(u<.506&&(d> -1.812||d< -3.971))return false
  if(d> -1.72&&u>12.94&&u<15.33)return false
  if(d< -4.01&&u>14.39&&u<15.38)return false
  if(d> -1.399&&d<.45&&u<13.19)return openings.some(([a,c])=>u>a+.249&&u<c-.249)
  return true
}
export function velWalk(x,z,terrain){
  const side=sideWalk(x,z,terrain)
  if(side!=null||!inside(x,z))return side
  const [u,d]=coords(x,z)
  if(!passage(u,d)||u>15.44)return null
  return terrain(x,z)+.008
}
export function velBlocked(x,z){
  if(sideBlocked(x,z))return true
  if(!inside(x,z))return false
  const [u,d]=coords(x,z)
  if(d>-.222&&d<.202&&u>=.069&&u<=13.271)return true
  if(Math.hypot(u-8.021,d-.519)<.244)return true
  if(d> -1.51&&d<.441&&piers.some(([a,c])=>u>a-.18&&u<c+.18))return true
  return d> -1.589&&d<.734&&u>13.01&&u<15.235
}
export function velCrown(x,z){
  if(!inside(x,z))return null
  const [u,d]=coords(x,z)
  let h=-Infinity
  if(u>-.51&&u<14.91&&d<.18&&d> -1.13){
    h=23.68
    if(u>.88&&u<11.46){
      h=29.88-Math.abs(u-6.245)*.514
      if(Math.abs(u-6.245)<.31)h=30.952
      if([1.71,2.17,10.31,10.77].some(x=>Math.abs(x-u)<.231))h=Math.max(h,28.435)
    }
  }
  const r=Math.hypot(u-axis[0],d-axis[1])
  if(r<1.93)h=Math.max(h,r<.28?27.882:23.91+(1-r/1.93)*1.41)
  return Number.isFinite(h)?h:null
}
export function maskVel(meshes,header){
  const owner=header.features.findIndex(t=>t[0]==='75429')
  if(owner<0)throw Error('Missing 518/20')
  for(const name of ['wall3','wall4','wall5','wall6','surveyRelief','roofs','clayRidge']){
    if(!meshes[name]?.owners)continue
    const {owners,position,indices}=meshes[name]
    const m=meshes[name]
    for(let j=0;j<owners.length;j++){
      if(owners[j]!==owner)continue
      const ix=[0,1,2].map(k=>indices[j*3+k]*3)
      if(name==='wall6'&&!ix.every(k=>position[k]<-496.4))continue
      if(name!=='wall3'&&ix.every(k=>position[k+2]<(name==='surveyRelief'?-232.34:-231)))continue
      if(name==='roofs'&&ix.every(k=>position[k+1]<20))continue
      m.superseded??=new Uint8Array(owners.length)
      m.superseded[j]=1
    }
  }
}
const tex=(x,y)=>[x/1600,y/1536]
const facade=(u,h)=>tex((u+.35)*50,(31-h)*50)
function area(b,a,c,y,h,d=-.193,shade=1){
  b.grid('vel',Math.ceil((c-a)*.75),2,(s,t)=>f(mix(a,c,s),mix(y,h,t),d),
    (s,t)=>facade(mix(a,c,s),mix(y,h,t)),shade)
}
function plate(b,wall,a,c,y,h,d,x0,y0,x1,y1,light=1){
  b.grid('vel',3,3,(s,t)=>wall(mix(a,c,s),mix(y,h,t),d),
    (s,t)=>tex(mix(x0,x1,s),mix(y1,y0,t)),light)
}
function courses(b,a,c,y,d){
  for(const [h,k,r,t]of [[-.155,.068,.085,.696],[-.087,.063,.127,.893],[-.023,.058,.181,.997]]){
    b.prism('limestone',f,a-r*.614,c+r*.614,y+h,y+h+k,d-.054,d+r,t)
  }
}
function piersAndVaults(b,terrain){
  const floor=(u,d)=>terrain(...f.plan(u,d))+.008
  for(const [i,[a,c,d]]of piers.entries()){
    const s=i?'limestone':'ashlar',z=floor((a+c)/2,0)
    b.prism(s,f,a,c,8.65,15.32,-1.133,d,.919)
    b.prism(s,f,a-.039,c+.039,8.62,z+.284,-1.165,d+.069,.665)
    b.prism(s,f,a-.041,c+.041,12.412,12.606,-1.163,d+.055,.933)
    courses(b,a,c,15.438,d)
    if(i===1)plate(b,f,3.792,4.683,12.939,13.358,d+.042,360,1120,560,1197,1.34)
    if(i)b.prism('limestone',f,a+.076,c-.082,12.61,15.278,-.384,d+.015,.907)
  }
  const back=-5.26,spring=12.592
  for(const [j,[a,c]] of openings.entries()){
    const mid=(a+c)/2,r=(c-a)/2
    const seg=s=>mid-r*Math.cos(s*Math.PI), soffit=s=>spring+1.717*Math.sin(s*Math.PI)
    b.grid('stucco',32,3,(s,t)=>f(seg(s),mix(soffit(s),15.616,t),-.282),
      null,(s,t)=>.705+.113*t+.132*Math.sin(Math.PI*s))
    b.grid('vault',32,4,(s,t)=>f(seg(s),soffit(s),mix(-1.151,-.28,t)),null,(s,t)=>.159+.228*t)
    b.grid('vault',22,22,(s,t)=>f(seg(s),spring+.065+1.754*Math.max(Math.sin(Math.PI*s),Math.sin(Math.PI*t)),
      mix(back,-1.126,t)),null,(s,t)=>.117+.113*t+.064*Math.sin(Math.PI*s))
  }
  doors(b,f,terrain)
  for(const [a,c]of [[3.68,4.8],[8.38,9.53]]){
    b.grid('vault',22,2,(s,t)=>f(mix(a,c,t),spring+1.71*Math.sin(Math.PI*s),mix(back,-1.075,s)),null,.191)
    b.prism('stucco',f,a,c,spring,15.612,-1.161,-.264)
  }
  // Cadastral wall6 closed the joint with the Šternberg walk.
  // Keep its upper storeys and its full-depth rear return.
  const joint=frame([-498.15,-229.75],[-496.45,-246.45])
  b.panel('vault',joint,0,joint.w,14.473,23.59,-.004,.42)
  b.panel('vault',joint,5.292,joint.w,8.997,14.473,-.004,.255)
  b.grid('vault',18,2,(s,t)=>f(mix(-.577,.283,t),12.795+1.55*Math.sin(Math.PI*s),mix(-5.304,-1.16,s)),null,.209)
  northGallery(b,terrain)
}

// Do not place a second wall through the recessed panes. The co-ordinates
// of each panel come from the registered sill and cornice in v3.
function storey(b,base,cap,lights,low,high,attic=false){
  const end=attic?10.864:14.887,start=attic?1.594:-.488
  const plane=attic?-.155:-.191
  area(b,start,end,base,low,plane)
  area(b,start,end,high,cap,plane)
  let last=start
  for(const [i,[a,c]]of lights.entries()){
    area(b,last,a,low,high,plane)
    last=c
    const mid=(a+c)/2
    const recess=plane-(attic?.089:.146)
    area(b,a,c,low,high,recess,.944)
    // Sandstone surrounds, return into the wall and a narrow inner quirk.
    for(const [x,dir]of [[a,-1],[c,1]]){
      const w=attic?.119:.16
      b.prism('limestone',f,Math.min(x,x+dir*w),Math.max(x,x+dir*w),low-.096,high+.11,recess-.03,plane+.047,.859)
      b.prism('limestone',f,x-.027,x+.027,low-.042,high+.065,recess,plane+.068,1.037)
      b.prism('vault',f,x-.019,x+.019,low+.033,high-.034,recess-.023,recess+.036,.884)
    }
    for(const y of [low,high])b.prism('limestone',f,a-.139,c+.139,y-.067,y+.061,recess-.052,plane+.076,.945)
    if(i===1){
      b.prism('limestone',f,mid-.141,mid+.141,low-.004,high+.026,recess-.015,plane+.069,.907)
      b.prism('limestone',f,mid-.097,mid+.097,low-.004,high+.026,plane+.058,plane+.087,.981)
    }
    if(!attic){
      courses(b,a-.197,c+.203,high+.326,plane+.035)
      b.prism('limestone',f,a-.161,c+.172,low-.081,low+.041,plane+.012,plane+.147,1.029)
    }
    const panes=i===1?[[a,mid-.138],[mid+.138,c]]:[[a,c]]
    for(const [l,r]of panes){
      const middle=(l+r)/2
      b.prism('sash',f,middle-.029,middle+.029,low+.052,high-.04,recess-.017,recess+.035,.927)
      for(const h of (attic?[.329,.665]:[.386,.63,.708])){
        const y=mix(low,high,h),t=h===.63?.036:.013
        b.prism('sash',f,l,r,y-t,y+t,recess-.02,recess+.048,.981)
      }
    }
  }
  area(b,last,end,low,high,plane)
}
function sundial(b){
  // The four visible regions follow Baťha's close-up. Crop around the two
  // projecting window cornices. The rod is attached to the painted sun.
  const x=s=>2.182+s*3.71/960,y=t=>21.846-3.97*t/909
  for(const [a,c,l,h]of [[132,832,2,330],[1,958,330,713],[190,744,713,907]]){
    plate(b,f,x(a),x(c),y(h),y(l),-.174,810+a*.8,l*.799,810+c*.8,h*.799,.955)
  }
  const a=f(x(487),y(176),-.148),c=f(x(458),y(281),.212)
  b.line('iron',a,c,.017,7,.733)
  b.line('iron',f(x(487),y(245),-.16),lerp(a,c,.738),.011,6,.714)
  b.lathe('gold',c[0],c[1]-.027,c[2],[[0,.004],[.023,.028],[.053,.009]],8,.849)
}
function gable(b){
  const middle=6.24,L=1.158,U=11.13,top=29.801,y=27.199
  storey(b,23.36,y,[[3.225,4.235],[5.22,7.299],[8.316,9.319]],24.209,25.486,true)
  for(const [l,r]of [[1.598,2.096],[4.521,4.912],[7.641,8.02],[10.033,10.594]]){
    b.prism('limestone',f,l,r,23.44,27.12,-.241,-.089,1.044)
    b.prism('limestone',f,l-.034,r+.036,23.396,23.747,-.19,-.049,.962)
  }
  // The end scrolls are interrupted above the tiled eaves.
  for(const sign of [-1,1]){
    const shape=[[4.596,27.19],[4.87,27.19],[4.87,26.727],[4.927,26.415],
      [5.069,26.206],[5.342,26.017],[5.875,25.864],[6.066,25.741],[6.209,25.505],
      [6.287,25.26],[6.707,25.168],[6.707,23.413]]
    for(let i=1;i<shape.length;i++){
      const p=shape[i-1],q=shape[i]
      b.grid('vel',1,2,(s,t)=>f(middle+sign*mix(p[0],q[0],s),mix(23.347,mix(p[1],q[1],s),t),-.167),
        (s,t)=>facade(middle+sign*mix(p[0],q[0],s),mix(23.347,mix(p[1],q[1],s),t)))
      b.grid('stucco',1,2,(s,t)=>f(middle+sign*mix(p[0],q[0],s),mix(p[1],q[1],s),mix(-.911,-.168,t)),null,.918)
    }
    const centre=middle+sign*5.428
    b.rail('limestone',Array.from({length:32},(_,i)=>{
      const a=i*.247,r=.058+i*.013
      return f(centre+sign*.04+sign*Math.sin(a)*r*1.29,25.381+.648*r*Math.cos(a),-.113)
    }),.048,7,.915)
    const e=middle+sign*6.075,p=f(e,25.236,-.326)
    b.lathe('limestone',p[0],p[1],p[2],[[0,.155],[.146,.147],[.966,.032],[.98,.003]],4,.92,.72)
    for(const delta of [3.93,4.365]){
      const p=f(middle+delta*sign,top-delta*.512,-.304)
      b.lathe('limestone',p[0],p[1],p[2],[[0,.174],[.132,.155],[.169,.091],[.242,.159],[.356,.191],[.48,.152],[.543,.082],[.562,0]],14,.932)
    }
  }
  courses(b,L,U,y+.031,-.097)
  // The triangular panel is perforated at the actual oval oculus.
  const cy=28.229,rx=.405,ry=.249
  const at=t=>[middle+rx*Math.cos(t),cy+ry*Math.sin(t)]
  const edge=t=>{
    const x=rx*Math.cos(t),h=ry*Math.sin(t)
    const bottom=h<0?(y-cy)/h:Infinity
    const side=(top-cy)/(h+Math.abs(x)*(top-y)/(x<0?middle-L:U-middle))
    const r=Math.min(bottom,side>0?side:Infinity)
    return [middle+x*r,cy+h*r]
  }
  const angles=[...Array.from({length:56},(_,i)=>i*TAU/56),
    ...[L,U].map(x=>TAU+Math.atan2((y-cy)/ry,(x-middle)/rx)),TAU].sort((a,c)=>a-c)
  for(let j=1;j<angles.length;j++){
    const t=angles[j-1],q=angles[j]
    const pts=[at(t),at(q),edge(q),edge(t)]
    b.face('vel',...pts.map(([x,h])=>f(x,h,-.135)),1,pts.map(([x,h])=>facade(x,h)))
    const p=d=>f(...at(t),d),c=d=>f(...at(q),d)
    b.face('limestone',p(-.138),c(-.138),c(-.785),p(-.785),.49)
    b.face('iron',p(-.787),c(-.787),f(middle,cy,-.787),null,.31)
  }
  const ring=angles.map(t=>f(...at(t),-.102))
  b.rail('limestone',ring,.028,6,.863)
  for(const x of [L,U]){
    b.grid('stucco',9,1,(s,t)=>f(mix(x,middle,s),mix(y,top,s),mix(-.831,-.112,t)),null,.894)
    for(const [h,d,r,shade]of [[0,-.061,.09,.794],[-.073,-.011,.046,1.03],[.065,-.053,.049,1.011]])
      b.line('limestone',f(x,y+h,d),f(middle,top+h,d),r,7,shade)
    b.face('stucco',f(x,y,-.83),f(middle,top,-.83),f(middle,24,-.83),f(x,24,-.83),.851)
  }
  const peak=f(middle,top,-.306)
  b.lathe('limestone',peak[0],peak[1],peak[2],[[0,.241],[.249,.195],[.271,.26],[.326,.238],[.402,.104],
    [.467,.129],[.657,.235],[.79,.204],[.96,.119],[1.041,.016],[1.048,0]],14,1.012)
}

function oriel(b){
  const ring=(points,r,h)=>points.map(([x,z])=>f(mix(axis[0],x,r),h,mix(axis[1],z,r)))
  function hull(points,levels,key='limestone'){
    for(let j=1;j<levels.length;j++){
      const [y,r]=levels[j-1],[h,t,shade=1]=levels[j],a=ring(points,r,y),c=ring(points,t,h)
      for(let i=0;i<a.length;i++){
        const next=(i+1)%a.length
        b.face(key,a[i],a[next],c[next],c[i],shade)
      }
    }
  }
  hull(corner,[[8.71,1.047],[9.993,1.047,.735],[10.067,1],[12.427,1,.853],
      [12.456,1.024],[12.598,1.024,.898],[12.626,.994],[13.886,.994,.94],[13.963,1.066,.783],[14.03,1.056]])
  hull(bay,[[13.99,.661],[14.142,.712,.932],[14.19,.772,.734],[14.278,.786],[14.449,.966,.843],
    [14.777,.979],[14.798,1.025,.88],[14.893,1.067],[14.965,1.008,.924],[23.632,1.008],[23.694,1.07,.667]])
  for(const [y,h]of [[16.123,.065],[18.341,.171],[20.304,.112],[23.557,.112]]){
    hull(bay,[[y-h,1.004],[y-.012,1.048,.73],[y+h*.326,1.062],[y+h*.897,1.037,.945],[y+h,1.009]])
  }
  const corners=ring(bay,1.013,0).map(([x,,z])=>[x,z])
  for(let j=0;j<4;j++){
    const wall=frame(corners[j],corners[j+1]),w=wall.w
    if(j===0){
      plate(b,wall,.019,w-.017,18.503,23.547,.003,812,741,1080,1462,1.348)
      plate(b,wall,.018,w-.025,14.942,18.205,.006,10,1111,208,1515,.903)
      for(const [lo,hi]of [[16.086,18.189],[20.414,22.457]]){
        for(const p of [.11,.872]){
          const u=p*w
          b.prism('limestone',wall,u-.044,u+.04,lo-.059,hi+.086,0,.069,.925)
        }
        for(const y of [lo,hi])b.prism('limestone',wall,.107,w-.156,y-.047,y+.037,0,.062,1.043)
        b.prism('sash',wall,w*.482,w*.51,lo+.107,hi-.102,.006,.033,.89)
      }
    }else{
      plate(b,wall,.012,w-.017,18.46,23.541,.003,1096,748,1247,1481,1.134)
      plate(b,wall,.013,w-.017,14.949,18.191,.004,1096,748,1247,1481,1.308)
    }
    for(const end of [0,w])b.prism('limestone',wall,end-.024,end+.024,14.938,23.551,-.04,.033,1.08)
  }
  const rings=[[23.642,1.086],[23.821,.921],[24.103,.667],[24.464,.409],[24.921,.181]]
  for(let j=1;j<rings.length;j++){
    const [y,r]=rings[j-1],[h,t]=rings[j],a=ring(bay,r,y),c=ring(bay,t,h)
    for(let k=0;k<a.length;k++){
      const q=(k+1)%a.length
      b.face('pantiles',a[k],a[q],c[q],c[k],.987,[[0,(25-y)*.93],[r*1.134,(25-y)*.93],[t*1.134,(25-h)*.93],[0,(25-h)*.93]])
      b.line('tile',a[k],c[k],.042,7,.997)
    }
  }
  const p=f(axis[0],24.73,axis[1])
  b.lathe('oxide',p[0],p[1],p[2],[[0,.349],[.299,.164],[.373,.092],[.9,.036],[2.646,.012],[3.06,.004]],12,.872)
  for(const [h,r]of [[26.039,.175],[26.605,.073],[27.336,.048]]){
    b.lathe('gold',p[0],h-r,p[2],Array.from({length:11},(_,i)=>[r*(1-Math.cos(i*Math.PI/10)),r*Math.sin(i*Math.PI/10)]),15,1.145)
  }
  b.line('oxide',f(axis[0]-.224,27.311,axis[1]),f(axis[0]+.242,27.311,axis[1]),.013,6,.777)
}
// Trim the ridge end behind the measured pediment. Five surveyed
// triangles have their southern vertex re-seated, not the entire roof.
function eaves(b){
  const a=f(-.013,23.567,-.744),peak=f(6.236,29.456,-.889),r=f(14.888,23.881,-1.943)
  const p=[-496.45,23.94,-246.45],q=[-493.2,26.37,-246.5],m=[-492.7,26.35,-253.5],n=[-489.4,29.03,-248.95]
  const t=[-489.3,29.03,-250.1],k=[-488.65,29.03,-259.55],z=[-480.65,23.57,-258.75]
  for(const [x,y,c]of [[a,peak,p],[q,p,peak],[m,q,peak],[n,m,peak],[peak,r,n],[t,n,r],[k,t,r],[z,k,r]]){
    const uv=[x,y,c].map(([i,j,h])=>[h/2.039,-j/1.445])
    b.face('pantiles',x,y,c,null,.976,uv)
  }
  b.line('tile',peak,n,.117,9,.859)
  for(const [x,c,ys]of [[a,peak,23.449],[peak,r,23.421]]){
    b.face('stucco',x,c,[c[0],ys,c[2]],[x[0],ys,x[2]],.905)
  }
  b.face('stucco',f(-.024,23.41,-.121),a,p,[-498.15,23.57,-229.75],.887)
  b.face('stucco',r,f(14.897,23.941,-.137),[-480.65,23.57,-258.75],null,.897)
  for(const x of [1.27,11.17])b.face('stucco',f(x,27.131,-.157),f(x,27.13,-.947),peak,f(6.24,29.855,-.147),.919)
}
export function velikovsky(b,terrain){
  eaves(b)
  piersAndVaults(b,terrain)
  storey(b,15.413,19.315,[[1.384,2.525],[5.32,8.061],[10.653,11.884]],16.162,17.927)
  storey(b,19.315,23.538,[[1.436,2.406],[5.509,7.768],[10.826,11.818]],20.493,22.096)
  sundial(b)
  gable(b)
  oriel(b)
  courses(b,-.432,12.729,23.473,-.119)
  b.grid('pantiles',51,1,(s,t)=>f(mix(-.485,12.791,s),mix(23.452,23.789,t),mix(.151,-.284,t)),(s,t)=>[s*7.681,.317*(1-t)])
  const down=[[-.035,23.516,.153],[-.031,23.078,.168],[-.091,22.712,.04],[-.098,15.49,-.016],[.103,15.267,.032],[.124,9.566,.034]]
  b.rail('oxide',down.map(p=>f(...p)),.062,9,.843)
  const top=f(-.031,23.092,.163)
  b.lathe('oxide',top[0],top[1],top[2],[[0,.078],[.422,.189],[.627,.24],[.668,.207]],11,.867)
}
