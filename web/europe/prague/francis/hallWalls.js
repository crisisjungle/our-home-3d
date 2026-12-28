import {frame,mix,TAU} from '../vitus/mesh.js'
import {arm,arms,axis,capital,crossing,diagonal,dx,nave,piers,shoe,arch,spring,walls} from './hallPlan.js'
import {profile,sheet,skin,image,curve,bead} from './hallParts.js'
import {oval} from './hallDome.js'
import {entrance} from './hallEntry.js'
import {presbytery} from './hallChoir.js'

// The double fillet at y=1.88 and the deep projecting upper cornice
// run around the piers and through each of the four arms.
function dado(b,f,u,z){
  b.prism('dado',f,u,z,.024,1.731,-.026,.083,1.01,[1.64,1.24])
  profile(b,'bruno',f,u,z,[[0,.137],[.116,.137],[.147,.086],[.183,.091],[.221,.054]])
  profile(b,'trim',f,u,z,[[1.655,.086],[1.702,.115],[1.74,.127],[1.767,.098],
    [1.825,.098],[1.858,.141],[1.917,.142],[1.943,.084],[1.971,.017]])
}
function entablature(b,f){
  const U=-.007,V=f.w+.007
  b.prism('grey',f,U,V,capital-.04,spring+.012,-.147,.013,.976,[3.8,3.04])
  // Fourth ordinate references the marble courses on I6. Sample
  // exactly at the horizontal joints, preserving the physical returns.
  profile(b,'bruno',f,U,V,[[8.184,.072,0,1],[8.232,.131,0,.982],[8.293,.162,0,.962],
    [8.345,.162,0,.941],[8.379,.093,0,.928],[8.452,.092,0,.893],[8.479,.131,0,.881],
    [8.533,.131,0,.856],[8.542,.142,0,.851],[8.645,.142,0,.816],[8.686,.106,0,.802],
    [8.761,.114,0,.773],[8.794,.161,0,.758],[8.837,.179,0,.727],[8.839,.129,0,.719],
    [9.383,.129,0,.426]],-.02,1.046,'order')
  profile(b,'trim',f,U,V,[[9.334,.132,0,.463],[9.365,.166,0,.445],[9.408,.199,0,.416],
    [9.452,.217,0,.403],[9.49,.206,0,.371],[9.541,.295,0,.343],[9.598,.296,0,.321],
    [9.651,.343,0,.29],[9.687,.379,0,.269],[9.71,.38,0,.258]],.01,1.028,'order')
  const count=Math.max(4,Math.round(f.w/.229)),pitch=f.w/count
  for(let j=0;j<count;j++){
    const x=(j+.5)*pitch
    b.prism('brown',f,x-pitch*.27,x+pitch*.27,9.572,9.72,.281,.417,.763)
  }
  profile(b,'bruno',f,U,V,[[9.69,.339,.083,.259],[9.76,.43,.085,.231],[9.825,.461,.105,.209],
    [9.876,.577,.154,.173],[9.93,.63,.185,.15],[9.96,.638,.188,.132],[10.098,.636,.185,.079],
    [10.151,.681,.206,.047],[10.239,.683,.219,.003],[10.251,-.137,.219,0]],-.067,1.072,'order')
}
function pilaster(b,f,u,w,key='slivenec',depth=.116){
  const a=u-w/2,z=u+w/2
  const d=depth
  b.prism('dado',f,a,z,0,1.895,.064,d+.133,.862,[1.31,.81])
  for(const [low,high,e]of[[0,.134,.199],[.138,.21,.164],[1.591,1.723,.18],[1.805,1.935,.211]]){
    b.prism('trim',f,a-.042,z+.042,low,high,d+.116,d+e,.984)
  }
  b.prism(key,f,a,z,1.932,capital-.079,.006,d,1.18,[1.27,4.97])
  profile(b,'brown',f,a,z,[[1.917,d+.121,.081],[1.969,d+.162,.092],[2.,d+.147,.087],
    [2.064,d+.142,.069],[2.095,d+.079,.032],[2.172,d+.047,.01],[2.212,d+.032,.001]],.041,.947)
  profile(b,'bruno',f,a,z,[[7.932,d+.014],[7.976,d+.097,.045],[8.032,d+.157,.093],
    [8.092,d+.139,.093],[8.139,d+.186,.142],[8.228,d+.184,.142],[8.255,d+.109,.123]],.03)
  image(b,key==='grey'?'ionic':'volute',f,a-.137,z+.137,7.78,8.237,d+.189,.966)
  for(const side of [-1,1]){
    const m=u+side*w*.478
    const path=curve(22,t=>{
      const r=.159-.131*t,s=TAU*(1.44*t-.223)
      return f(m+side*r*Math.cos(s),7.936+r*Math.sin(s),d+.201)
    })
    b.rail('trim',path,.023,6,.844)
  }
}
export function marbleWall(b,f,windows=false){
  b.panel('wall',f,-.006,f.w+.006,0,capital,.001,.951,null,Math.ceil(f.w/.54),14)
  dado(b,f,0,f.w)
  entablature(b,f)
  if(windows){
    for(const u of [.492,f.w-.492])pilaster(b,f,u,.688,'grey',.172)
  }
}
function sconce(b,f,u,y,z){
  b.line('gold',f(u,y-.235,z),f(u,y-.131,z+.324),.021,7)
  b.line('gold',f(u,y-.26,z+.284),f(u,y+.036,z+.376),.023,7)
  for(const k of [-1,1]){
    b.line('gold',f(u,y-.175,z+.295),f(u+.093*k,y,z+.331),.015,6)
    bead(b,'flame',f(u+.093*k,y+.018,z+.331),.054,.94,1.29)
  }
}
export function niche(b,f,u,k,side=false){
  const r=side?.681:.758,base=side?2.738:shoe,lip=arch-r
  const a=u-r,z=u+r
  const at=(q,y,d)=>f(u-r*Math.cos(q),y,d)
  // Leave a proper cut in the wall. The half-round back and semi-dome
  // allow oblique views past the figure into the recess.
  for(const [v,w,bot,top]of[[0,a,0,capital],[z,f.w,0,capital],[a,z,lip+r,capital],[a,z,0,base]]){
    b.panel('wall',f,v,w,bot,top,.002,.939,null,4,8)
  }
  b.grid('wall',32,2,(s,t)=>at(Math.PI*s,mix(lip+r*Math.sin(Math.PI*s),lip+r,t),.003),null,.968)
  b.grid('niche',32,5,(s,t)=>at(Math.PI*s,mix(base,lip,t),-.637*Math.sin(Math.PI*s)),null,.794)
  b.grid('niche',32,11,(s,t)=>{
    const a=Math.PI*s,q=Math.PI*t*.5
    return f(u-r*Math.cos(a)*Math.cos(q),lip+r*Math.sin(q),-.637*Math.sin(a)*Math.cos(q))
  },null,.744)
  b.grid('grey',32,1,(s,t)=>at(Math.PI*s,base,mix(-.637*Math.sin(Math.PI*s),.175,t)),null,.749)
  const edge=[[0,.009],[.032,.052],[.051,.052],[.064,.092],[.081,.097],[.119,.096],[.143,.131],[.167,.079],[.196,.027]]
  b.grid('slivenec',32,edge.length-1,(s,t,i,j)=>{
    const [g,d]=edge[j],v=Math.PI*s
    return f(u-(r+g)*Math.cos(v),lip+(r+g)*Math.sin(v),d)
  },(s,t)=>[s*3.164,t*.5],.936)
  for(const sign of [-1,1]){
    b.grid('slivenec',edge.length-1,4,(s,t,i)=>f(u+sign*(r+edge[i][0]),mix(base,lip,t),edge[i][1]),
      (s,t)=>[s*.74,t*.82],.938)
  }
  profile(b,'slivenec',f,a-.194,z+.194,[[base-.212,.059],[base-.178,.137,.041],
    [base-.137,.176,.053],[base-.111,.207,.086],[base-.076,.234,.092],[base,.227,.09]],.003,.81)
  // Keep the little scrolls and the dark shadow below the plaque.
  const contour=[[0,.209],[.094,.366],[.133,.626],[.183,.786],[.36,.845],
    [.465,.994],[.628,1.],[.726,.963],[.88,.746],[.919,.492],[1.,.216]]
  b.grid('panels',14,contour.length-1,(s,t,i,j)=>{
    const [v,w]=contour[j]
    return f(u+(s-.5)*.986*w,5.909-v*.637,.183+.031*Math.sin(s*Math.PI))
  },(s,t,p,i,j)=>sheet('name'+k,.5+(s-.5)*contour[j][1],contour[j][0]),.914)
  if(!side){
    b.prism('dado',f,u-.755,u+.755,.006,1.896,.039,.147,.849,[1.36,1.42])
    b.prism('grey',f,u-.755,u+.755,1.896,base-.165,.049,.146,.898,[1.384,1.44])
    image(b,'nichePanel',f,u-.732,u+.732,1.897,base-.193,.151,.929)
    profile(b,'trim',f,u-.759,u+.759,[[1.661,.142],[1.723,.194],[1.798,.192],
      [1.842,.214],[1.88,.196],[1.904,.152]],.071,.917)
    for(const sign of [-1,1])sconce(b,f,u+sign*.972,2.588,.102)
  }
}
function diagonalBay(b,p){
  const f=diagonal(p),u=f.w/2-p.s*p.t*.117
  const k=p.s>0?p.t>0?7:11:p.t>0?10:12
  niche(b,f,u,k)
  dado(b,f,0,u-.746)
  dado(b,f,u+.746,f.w)
  entablature(b,f)
  for(const [j,x] of [.435,f.w-.435].entries()){
    pilaster(b,f,x,.726,(j===0)===(p.t<0)?'slivenec':'grey',.198)
  }
  const key=p.s>0?p.t>0?'doctorR':'doctorL':p.t>0?'doctorRear':'doctorBackL'
  b.prism('bruno',f,u-.827,u+.827,5.861,8.087,.001,.079)
  image(b,key,f,u-.802,u+.802,5.887,8.065,.086,1.055)
}

function faceFront(b,a){
  const {s,t,span,depth,rise,key}=a
  const f=arm(s,t)
  const at=(u,v,k=0)=>f(span-span*Math.cos(Math.PI*u),spring+rise*Math.sin(Math.PI*u)-k,depth*(1-v))
  if(s===1){
    presbytery(b)
  }else{
    const end=(u,h)=>f(span-span*Math.cos(Math.PI*u),mix(spring,spring+rise*Math.sin(Math.PI*u),h))
    b.grid('plaster',56,8,end,null,.857)
    b.grid('cream',56,12,(u,v)=>at(u,v),null,.906)
    b.grid('panels',48,13,(u,v)=>at(mix(.159,.841,u),mix(.222,.918,v),.033),
      (u,v)=>sheet(key,u,v),1.023)
    for(const [start,stop]of [[0,.065],[.165,.219],[.915,.969]]){
      b.grid('slivenec',54,1,(u,v)=>at(u,mix(start,stop,v),.052),
        (u,v)=>[u*6.061,v*.371],1.125)
      for(const w of [start,stop])b.rail('gold',curve(47,u=>at(u,w,.061)),.018,5,.824)
    }
    const w=1.285
    b.prism('trim',f,span-w-.162,span+w+.162,spring+.058,spring+4.489,.028,.123)
    image(b,'sideLunette',f,span-w,span+w,spring+.18,spring+4.304,.142,[1.036,.947,.001])
    for(const u of [span-w,span+w]){
      b.prism('brown',f,u-.078,u+.078,spring+.05,spring+4.441,.144,.271)
    }
  }
  // Above the arch the shoulder is a closed surface up to the stone ring.
  const front=u=>at(u,0)
  const crown=(u,v)=>{
    const p=front(u),t=Math.atan2((p[2]-axis)/6.073,(p[0]-crossing)/7.315)
    const q=oval(t,18.174,.074)
    return p.map((x,i)=>mix(x,q[i],v))
  }
  b.grid('cream',56,14,crown,null,.882)
  const strip=s>0?0:t>0?1:s<0?2:3
  const apron=(u,v)=>{
    const lower=.68-.439*Math.sin(Math.PI*u)
    const p=crown(u,mix(lower,1,v))
    return [p[0]-.013*s,p[1]-.034,p[2]-.013*t]
  }
  b.grid('panels',56,6,apron,(u,v)=>sheet('garland'+strip,.5-.485*Math.cos(Math.PI*u),1-v),
    strip===1?.578:.877)
  b.rail('trim',curve(56,u=>apron(u,0)),.048,7,.926)
  b.rail('gold',curve(56,u=>apron(u,.071)),.021,6,.829)
  b.grid('slivenec',56,1,(u,v)=>{const p=crown(u,.026+v*.109);return [p[0]-.023*s,p[1],p[2]-.023*t]},
    (u,v)=>[u*7.763,v*.437],.879)
  for(const k of [0,1])b.rail('gold',curve(40,u=>crown(u,.031+k*.111)),.027,5,.858)
}
function pendentive(b,p){
  const f=diagonal(p)
  const key=(p.s>0?'choir':'door')+(p.t>0?'R':'L')
  const point=(s,t,d=0)=>{
    const a=f(f.w*s,spring,d)
    const ang=Math.atan2((a[2]-axis)/6.073,(a[0]-crossing)/7.315)
    const z=oval(ang,18.174,.074-d)
    return a.map((x,i)=>mix(x,z[i],t))
  }
  b.grid('panels',20,24,(u,t)=>point(u,t),skin(key),1.008)
  for(const u of [.038,.962]){
    b.rail('gold',curve(25,t=>point(u,t,.054)),.039,6,.899)
  }
}
// I6 records a door under each medallion, on the narrow returns facing
// the nave. I28 shows the recessed panels in the right-hand door.
function galleryReturn(b,f,t){
  const u=f.w*.5+.357*t
  const w=.536
  b.prism('wood',f,u-w,u+w,.138,2.274,.035,.178,.872)
  for(const s of [-1,1]){
    const c=u+s*.262
    image(b,'sacristy',f,c-.261,c+.261,.165,2.17,.193,.729,2,3,s<0)
    const post=u+s*w
    b.prism('dado',f,post-.086,post+.086,.155,2.248,.054,.258,.897,[.937,1.81])
    const x=u+s*.041
    b.prism('bruno',f,x-.019,x+.019,.16,2.211,.146,.207)
  }
  profile(b,'bruno',f,u-w-.083,u+w+.083,
    [[2.139,.231],[2.214,.291,.028],[2.256,.294,.069],[2.309,.337,.096]],.057,.929)
  // These two portraits are distinct. Their irregular cartouches
  // are visible in full above the dark cornice of each door.
  const plaque=t>0?'medal':'medalL'
  const widths=[.069,.364,.482,.752,.877,.962,.981,.978,.924,.878,.748,.532,.236]
  b.grid('panels',14,widths.length-1,(s,v,i,j)=>{
    const q=(s*2-1)*widths[j]
    return f(u+.577*q,4.423-v*1.437,.119+.043*Math.sin(Math.PI*s))
  },(s,v,p,i,j)=>sheet(plaque,.5+(s-.5)*widths[j],v),1.122)
  b.rail('bronze',curve(32,v=>f(u+.289*Math.sin(v*TAU),3.617+.403*Math.cos(v*TAU),.173)),.015,6,1.036)
  for(const s of [-1,1]){
    const [x,,z]=f(u+s*.569,2.308,.214)
    b.lathe('gold',x,2.308,z,[[0,.058],[.036,.061],[.093,.027],[.126,.051],
      [.243,.026],[.308,.006]],9,.929)
  }
}
function choirGalleryWall(b,t){
  // Recesses in the black outline on the two sides of the presbytery.
  // Their mouth, not the rear wall, follows the main axis of the nave.
  const a=22.634,z=28.255,outer=5.536
  const at=(x,d)=>[x,axis+t*d]
  const points=[at(crossing+dx,nave),at(a,nave),at(a,outer),at(z,outer),at(z,nave),at(walls.back,nave)]
  if(t>0)points.reverse()
  for(let j=0;j<points.length-1;j++){
    const w=frame(points[j],points[j+1])
    marbleWall(b,w,false)
    if(j===0||j===4){
      const end=j===0?.551:w.w-.551
      pilaster(b,w,end,.913,'grey',.239)
      if(w.w>2.31)pilaster(b,w,j===0?w.w-.563:.563,.747,'grey',.178)
    }else if(j===1||j===3){
      if((j===1&&t===1)||(j===3&&t===-1)){
        galleryReturn(b,w,t)
        const step=t<0?1:-1
        pilaster(b,w,w.w*.5+step*.564,.739,'grey',.21)
      }else pilaster(b,w,w.w*.5,w.w-.412,'grey',.233)
    }else if(j===2){
      const u=w.w*.5
      image(b,'sideLunette',w,u-1.159,u+1.159,6.708,9.458,.267,[1.041,.924,0])
      b.prism('brown',w,u-1.223,u-1.15,6.719,9.482,.006,.277)
      b.prism('brown',w,u+1.15,u+1.223,6.719,9.482,.006,.277)
      b.prism('brown',w,u-1.238,u+1.238,9.447,9.527,.039,.28)
      b.prism('dado',w,-.166,w.w+.166,4.819,5.127,-.106,.246,.98,[2.31,1.21])
    }
  }
  b.grid('red',7,4,(s,v)=>[mix(a,z,s),.165,axis+t*mix(nave,outer,v)],null,.884)
}
function wallsOfArm(b,a){
  const f=arm(a.s,a.t)
  for(const side of [-1,1]){
    if(a.s===1){choirGalleryWall(b,side);continue}
    const x=side<0?0:f.w
    const L=f.plan(x,a.depth),R=f.plan(x,0)
    const w=side<0?frame(L,R):frame(R,L)
    if(a.t!==0&&side===-a.t){
      const u=w.w/2
      niche(b,w,u,a.t===1?8:9,true)
      entablature(b,w)
      for(const x of [.506,w.w-.506])pilaster(b,w,x,.683,'slivenec',.155)
      for(const [p,q]of [[0,u-.829],[u+.829,w.w]])dado(b,w,p,q)
      image(b,'window',w,u-.723,u+.723,5.927,8.057,.064,.916)
      image(b,'smallDoor',w,u-.774,u+.774,.008,2.435,.043,.718)
    }else{
      marbleWall(b,w,true)
    }
  }
  if(a.s===-1)entrance(b,f,dado,entablature)
  else marbleWall(b,f,false)
  for(const x of [.403,f.w-.403])pilaster(b,f,x,.686,'grey',.186)
  faceFront(b,a)
}
export function wallsAndVaults(b){
  for(const a of arms)wallsOfArm(b,a)
  for(const p of piers){
    diagonalBay(b,p)
    pendentive(b,p)
  }
}
