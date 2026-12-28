// Šternberský palác. The four-bay entrance is surveyed separately from
// its recessed neighbour. The old cadastral group also contains the court.
import {stoneDoor} from './stern-portal.js'
import {ironFence} from './tomasska.js'
import {frame,mix} from '../vitus/mesh.js'
export {default as sternMap} from './sternberg.webp'
const F=frame([-517.45,-230.85],[-498.15,-229.4])
const bays=[[1.87,4.797],[5.8,8.731],[10.746,13.867],[14.955,18.074]]
const mapping=(u,h)=>[36*u/1200,(34-h)*36/1080]
export function maskStern(meshes,header){
  const i=header.features.findIndex(f=>f[0]==='75106')
  for(const name of ['wall2','wall3','wall6','roofs','clayRidge']){
    const m=meshes[name]
    if(!m?.owners)continue
    for(let j=0;j<m.owners.length;j++){
      if(m.owners[j]!==i)continue
      const pts=[0,1,2].map(s=>m.indices[3*j+s]*3)
      if(name==='wall3'){
        if(!pts.every(k=>m.position[k+2]<=-232.04))continue
      }else if(pts.every(k=>m.position[k+2]<-231.04))continue
      if(name==='wall6'&&pts.every(k=>m.position[k+2]<-230.46))continue
      if(name==='roofs'||name==='clayRidge'){
        // Only the two inclined shoulders that bridged across the
        // scrolls. Retain the central pediment and the actual rear roof.
        if(pts.some(k=>m.position[k+1]<25.96||m.position[k+1]>31.07||m.position[k+2]<-232.25))continue
        if(pts.every(k=>m.position[k+1]<27.1))continue
      }
      m.superseded??=new Uint8Array(m.owners.length)
      m.superseded[j]=1
    }
  }
}
export function sternWalk(x,z,terrain){
  if(x< -518||x> -497||z< -237||z> -228)return null
  const u=F.dx*(x+517.45)+F.dz*(z+230.85),d=F.dx*(z+230.85)-F.dz*(x+517.45)
  if(d< -4.188||d>.622||u>19.456)return null
  if(u<.624&&(u<-.08||d< -4.18||d> -2.35))return null
  if(u>18.648&&(d< -4.11||d> -2.15))return null
  if(d>-.431&&d<.122&&u>14.91)return null
  if(d> -1.61&&!bays.some(([a,c])=>u>a+.215&&u<c-.215))return null
  return terrain(x,z)+.008*Math.max(0,Math.min(1,1-4*d))
}
function patch(b,a,c,lo,hi,d=.059,shade=1){
  b.grid('stern',Math.ceil((c-a)*.96),Math.ceil((hi-lo)*.51),(s,t)=>F(mix(a,c,s),mix(lo,hi,t),d),
    (s,t)=>mapping(mix(a,c,s),mix(lo,hi,t)),shade)
}
function belt(b,a,c,y,d,width=.118){
  for(const [h,r,q,k] of [[-.166,.081,.032,.817],[-.087,.058,.074,1.04],[-.029,.092,.127,.896],[.052,.059,.153,1.106]]){
    b.prism('sandgold',F,a-q,c+q,y+h,y+h+r,d-.114,d+q*width/.118,k)
  }
}
function marble(b,floor,a,c,back,d,light){
  const y=17.215,lo=9.291
  b.prism('ashlar',F,a,c,lo,y,back,d-.019,.485)
  for(const x of [a,c]){
    b.grid('stern',1,8,(p,t)=>F(x,mix(lo,y,t),mix(back,d,p)),
      (p,t)=>[(312+59*p)/1200,mix(839,612,t)/1080],(p,t)=>.341+.465*p)
  }
  b.grid('stern',3,6,(p,t)=>F(mix(a,c,p),mix(lo,y,t),d),
    (p,t)=>[(312+59*p)/1200,mix(859,615,t)/1080],light)
  b.prism('ashlar',F,a-.03,c+.029,floor(a,d)-.12,floor(a,d)+.148,back,d+.022,.487)
}
function passage(b,terrain){
  const floor=(u,d)=>{const [x,,z]=F(u,0,d);return terrain(x,z)+.008}
  const back=-5.425,lip=17.272
  let cursor=.043
  for(const [i,[a,c]]of bays.entries()){
    marble(b,floor,cursor,a,-1.385,.062,[.903,.981,.935,1][i])
    const top=15.704,spring=top-(c-a)*.495
    const x=s=>mix(a,c,.5-.5*Math.cos(s*Math.PI))
    const arch=s=>mix(spring,top,Math.sin(Math.PI*s))
    b.grid('stern',20,3,(s,t)=>F(x(s),mix(arch(s),lip,t),.04),
      (s,t)=>mapping(x(s),mix(arch(s),lip,t)),.963)
    b.grid('vault',20,2,(s,t)=>F(x(s),arch(s),mix(-1.402,.04,t)),null,(s,t)=>.149+.197*t)
    b.grid('vault',20,18,(s,t)=>F(x(s),spring+.16+(top-spring)*Math.max(Math.sin(Math.PI*s),Math.sin(Math.PI*t)),mix(back,-1.373,t)),
      null,(s,t)=>.177+.091*t+.055*Math.sin(Math.PI*s))
    cursor=c
  }
  ironFence(b,F,14.943,18.089,-.16,terrain)
  marble(b,floor,cursor,19.226,-1.474,.059,.845)
  // The first recessed doorway and the continuation of the wall
  // follow KR 100025194666 and 100025196910. Carry it all the way to
  // the lower vault of the next house. No break behind the two steps.
  const returnWall=frame([-512.581,-235.965],[-496.773,-235.023])
  b.prism('vault',F,-.176,2.679,9.52,16.131,-5.69,-5.461,.377)
  b.prism('vault',returnWall,-.076,returnWall.w+.083,9.437,16.312,-.216,-.024,.387)
  for(const [x,d]of [[2.637,-5.426],[4.438,-5.458]]){
    b.prism('vault',F,x-.049,x+.039,10.959,15.619,-5.886,d,.342)
  }
  b.panel('vault',F,.019,19.151,15.32,17.338,-5.314,.344)
  stoneDoor(b,F)
  backDetails(b,returnWall,terrain)
  b.grid('vault',22,2,(s,t)=>F(19.821*s,15.941,mix(-5.741,-5.261,t)),null,.296)
  // Opening to the recessed wing. KR 100025207174 locates the
  // return of the pier, 100025219912 the continuation of the back wall.
  b.grid('vault',6,1,(s,t)=>F(.03,15.998-6.37*t,mix(-2.09,-1.27,s)),null,.163)
  b.grid('vault',19,2,(s,t)=>F(.03,mix(14.22+1.28*Math.sin(Math.PI*s),16.072,t),mix(back,-2.09,s)),null,.211)
  b.grid('vault',19,2,(s,t)=>F(.03+.592*t,14.22+1.28*Math.sin(Math.PI*s),mix(back,-2.09,s)),null,.188)
  // KR 100025196910 continues behind the two façades. The change
  // of level is in the vault, not a wall closing the pedestrian path.
  b.grid('vault',20,3,(s,t)=>F(19.04,mix(13.1+1.29*Math.sin(Math.PI*s),16.135,t),mix(back,-1.81,s)),null,.167)
  b.grid('vault',20,2,(s,t)=>F(19.04+.638*t,13.1+1.29*Math.sin(Math.PI*s),mix(back,-1.81,s)),null,.18)
  b.prism('vault',F,18.31,19.976,9.48,16.114,-5.754,-5.207,.211)
  b.grid('vault',18,2,(s,t)=>F(19.09*s,16.037,mix(back,-1.05,t)),null,.204)
  b.prism('stucco',F,18.984,19.347,9.213,26.548,-1.821,-.131,.943)
}
function backDetails(b,g,terrain){
  // The 2012 oblique includes a small plaque, a recessed grille and
  // two dark segmental heads. They are offset from the arcade piers.
  for(const [m,w,base,high,round,grille] of [
    [3.664,1.216,11.247,13.628,.438,true],
    [8.08,.924,10.536,13.236,.234,false],
    [12.48,.927,10.196,13.195,.271,false]]){
    const point=s=>m+w*s
    const top=s=>high+round*(1-s*s)
    b.grid('timber',24,5,(s,t)=>g(point(2*s-1),mix(base,top(2*s-1),t),.02),null,grille?.444:.756)
    b.rail('timber',Array.from({length:19},(_,i)=>g(point((i-9)/9),top((i-9)/9),.055)),.089,6,.895)
    for(const e of [-1,1])b.prism('timber',g,m+w*e-.068,m+w*e+.067,base-.096,high,-.05,.108,.697)
    b.prism('iron',g,m-.021,m+.017,base,top(0),.046,.066,.556)
    if(grille){
      for(let k=-3;k<=3;k++){
        const x=m+k*.315
        b.prism('sash',g,x-.021,x+.018,base,top(k*.26),.021,.048,.452)
      }
      for(let y=base+.63;y<high;y+=.664)b.prism('sash',g,m-w,m+w,y,y+.045,.029,.049,.498)
      for(const sign of [-1,1])for(let j=-5;j<18;j++){
        const ends=[]
        for(let i=0;i<=88;i++){
          const s=(i-44)/44,y=base+.265*j+sign*w*s*1.24
          if(y>base&&y<top(s))ends.push(g(point(s),y,.079))
        }
        if(ends.length>1)b.line('iron',ends[0],ends[ends.length-1],.013,5,.687)
      }
      b.prism('ashlar',g,m-w-.066,m+w+.066,base-.141,base+.018,-.063,.186,.553)
    }else{
      for(let j=-7;j<8;j++){
        const s=j/8
        b.prism('timber',g,point(s)-.005,point(s)+.007,base,top(s),.015,.042,.367)
      }
      for(const y of [base+.211,base+.57,high-.329])b.prism('iron',g,m-w,m+w,y,y+.041,.048,.076,.665)
      b.line('iron',g(m-.167,base+1.196,.128),g(m-.036,base+1.196,.128),.023,6,1.07)
      const [x,z]=g.plan(m,.198),floor=terrain(x,z)
      b.prism('ashlar',g,m-w-.082,m+w+.082,floor-.176,base+.025,-.111,.226,.482)
    }
  }
  for(const [u,w,y,h]of [[1.091,.704,12.365,1.192],[5.686,.298,11.106,.491],[11.034,.535,10.565,.439]]){
    b.prism('iron',g,u-w*.5,u+w*.5,y,y+h,-.047,.024,.548)
    if(u>10)for(let i=0;i<6;i++)b.prism('iron',g,u-w*.5,u+w*.5,y+i*h/6,y+i*h/6+.03,.019,.056,.935)
  }
}
function rail(b,x0,x1,y,depth,q){
  b.line('sandgold',F(x0,y,depth),F(x1,y,depth),q,7,.921)
}
function windows(b){
  const pairs=[[2.13,4.543],[6.112,8.622],[11.159,13.618],[15.401,17.86]]
  for(const [row,[lo,hi]]of [[17.327,19.655],[21.969,23.972]].entries()){
    for(const [i,[l,r]]of pairs.entries()){
      const mid=(l+r)/2,arch=(i===0||i===3)===!row
      for(const x of [l,mid,r]){
        b.prism('sash',F,x-.041,x+.041,lo,hi,.067,.126,.971)
        b.prism('sash',F,x-.023,x+.023,lo,hi,.103,.159,1.057)
      }
      for(const x of [l-.11,r+.11]){
        b.prism('sandgold',F,x-.064,x+.064,lo,hi+.194,.061,.164,.992)
      }
      b.prism('sash',F,l,r,hi-.767,hi-.696,.068,.135,.986)
      belt(b,l-.089,r+.094,hi+.111,.094,.089)
      // Alternating segmental and triangular pediments, reversed upstairs.
      const left=l-.256,right=r+.256,y=hi+.764
      const path=Array.from({length:19},(_,j)=>{
        const u=j/18
        return F(mix(left,right,u),y+(arch?Math.sin(Math.PI*u)*.417:(1-Math.abs(2*u-1))*.451),.203)
      })
      b.rail('sandgold',path,.075,7,.862)
      b.rail('sandgold',path.map(([x,y,z])=>[x,y-.085,z+.037]),.031,6,1.084)
      patch(b,l-.131,r+.14,hi+.233,hi+.652,.154)
    }
  }
  // The votive image, its sculpted frame and lamp stand forward of the rustication.
  b.prism('oxide',F,9.062,10.646,17.64,19.84,.067,.197,.893)
  b.grid('stern',4,6,(s,t)=>F(mix(9.023,10.699,s),mix(17.517,19.927,t),.21),
    (s,t)=>[mix(731,1185,s)/1200,mix(902,337,t)/1080],.888)
  for(const x of [9.027,10.71])b.rail('oxide',[F(x,17.535,.22),F(x,19.919,.22)],.052,7,.764)
  b.line('iron',F(9.807,17.389,.197),F(9.807,17.893,1.17),.032,7,.562)
  b.line('iron',F(9.83,17.718,.144),F(9.807,17.893,1.17),.023,6,.562)
  const p=F(9.81,17.87,1.174)
  b.lathe('iron',p[0],p[1],p[2],[[0,.055],[.076,.152],[.151,.134],[.443,.178],[.498,.221],[.643,.064],[.706,.02]],6,.709)
  b.lathe('opal',p[0],p[1],p[2],[[.129,.132],[.421,.186]],6,.759)
}
export function sternberg(b,terrain){
  passage(b,terrain)
  patch(b,.064,19.245,17.238,26.538,.067,1.023)
  for(const y of [17.258,21.042,21.926,25.477,26.275])belt(b,.11,19.109,y,.085,y>25?.219:.094)
  for(const x of [.816,5.298,14.388,18.31]){
    for(let y=17.303;y<25.33;y+=.473){
      const a=x-.288,c=x+.289
      b.prism('sandgold',F,a,c,y,y+.46,.051,.105,.967)
      patch(b,a,c,y+.021,y+.448,.113)
    }
  }
  // The rectified western edge intersects the return of the terrace.
  // Cover that strip with the corner blocks and the downpipe in S16.
  b.prism('sandgold',F,.021,.588,17.05,26.467,-.279,.131,1.017)
  for(let y=17.33;y<26.18;y+=.464)b.prism('sandgold',F,.034,.52,y,y+.448,.129,.153,.97)
  b.rail('oxide',[F(.247,11.209,.144),F(.216,11.614,.163),F(.216,25.845,.163),F(.295,26.368,.292)],.071,9,.758)
  for(const y of [12.123,15.6,19.63,21.153,25.114])b.line('iron',F(.216,y,.161),F(.216,y+.055,.163),.092,9,.671)
  windows(b)
  // Preserve the original ridge heights. Trace the narrowing sides of
  // the attic instead of projecting a piece of sky onto a rectangle.
  for(const [a,c,d]of [[.195,4.994,-1.151],[14.586,19.197,-1.075]]){
    b.prism('sandgold',F,a,c,26.415,27.144,d,.056,.934)
    b.prism('sandgold',F,a,c,27.144,27.321,d,.16,.796)
    b.prism('iron',F,a,c,27.279,27.337,d-.032,.164,.819)
    const x=a<1?c-.342:a+.334
    b.prism('sandgold',F,x-.409,x+.409,27.08,30.765,d,.024,.98)
    b.grid('sandgold',13,2,(s,t)=>F(x+(a<1?-1:1)*1.38*(1-Math.cos(s*Math.PI*.5)),29.34-2.181*Math.sin(s*Math.PI*.5),mix(d,.071,t)))
  }
  patch(b,4.887,14.731,26.384,30.738,.074,1.027)
  for(const side of [-1,1]){
    const x=9.828+side*4.906
    b.grid('stern',16,3,(s,t)=>{
      const q=Math.cos(s*Math.PI*.5),u=x+side*(1-q)*1.435
      return F(u,mix(26.474,29.312-1.936*Math.sin(s*Math.PI*.5),t),.084)
    },(s,t)=>mapping(x+side*(1-Math.cos(s*Math.PI*.5))*1.435,mix(26.474,29.312-1.936*Math.sin(s*Math.PI*.5),t)))
    b.grid('stern',12,2,(s,t)=>F(9.828+side*5.925*s,mix(30.676,32.869-2.047*s,t),.087),
      (s,t)=>mapping(9.828+side*5.925*s,mix(30.676,32.869-2.047*s,t)))
    b.face('sandgold',F(x,29.125,.049),F(9.828+side*5.891,30.773,.053),F(x,30.773,.054),null,.942)
    b.line('sandgold',F(9.828,32.86,.226),F(9.828+side*5.989,30.784,.238),.107,7,.894)
    b.line('tile',F(9.828,32.96,.157),F(9.828+side*5.989,30.871,.163),.049,7,.954)
  }
  belt(b,4.13,15.578,30.542,.084,.207)
  for(const x of [7.214,12.231]){
    for(const j of [-1,0,1])b.prism('sash',F,x+1.114*j-.038,x+1.114*j+.038,27.1,28.451,.062,.133,.932)
    rail(b,x-1.19,x+1.19,27.097,.183,.045)
  }
  b.rail('oxide',[F(18.866,26.519,.39),F(18.731,25.963,.164),F(18.875,10.162,.164)],.071,8,.711)
}
