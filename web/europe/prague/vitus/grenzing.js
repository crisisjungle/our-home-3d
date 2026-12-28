// The Olah / Grenzing instrument is removable for comparison with 2022.
// The 49 visible mouths were picked in Skot's frontal O0 and checked in
// O2. One side plus the middle pipe is tabulated in O0's 1920 px raster.
// These are the exposed front pipes, not a stop list of the instrument.
import {frame,mix,TAU} from './mesh.js'

// Mouth x, head y, mouth y, toe y, visible pipe radius, head x.
const face=[
  [428,37,775,998,17,425],[455,122,770,953,14.2,459],
  [491,181,755,937,16.2,487],[517,231,787,951,13.4,518],
  [553,302,764,916,13.4,550],[578,291,714,880,12.1,577],
  [606,339,756,909,11.7,606],[628,331,737,890,11.4,628],
  [656,351,766,902,10.7,654],[679,376,741,884,10.3,679],
  [706,404,726,873,11.6,705],[728,437,742,874,10.1,727],
  [750,410,711,851,9.2,750],[771,437,714,845,9.2,770],
  [792,449,748,866,8.2,792],[812,453,719,853,8.6,811],
  [830,461,736,862,8.4,830],[850,455,717,846,8.6,849],
  [869,474,702,824,7.2,868],[885,471,696,822,7.2,885],
  [903,480,715,839,7.0,903],[919,490,706,823,6.3,919],
  [933,495,724,838,6.2,933],[945,488,706,822,6.0,945],
  [959,493,700,811,6.4,959],
]
const uv=(x,y)=>[(x-390)/1136,(1020-y)/1000]
const height=y=>22.30-(y-37)*.00978
const width=x=>(959-x)*.01017

function pipe(b,row,sign,index){
  const [x,head,mouth,tip,r,top]=row
  const z=sign*width(x),radius=r*.0101
  const x0=7.29+(index%2===0?.084:-.084)
  const X=p=>959+(p-959)*sign
  // The flue, curved lip, tapered foot and top rim are separate rings.
  // The plate is sampled around the actual cylinder instead of pasted
  // on the front of a closed rectangle across the window.
  const profile=[
    [tip,.022],[tip-3,.077],[mouth+2.25*r,.688],[mouth+1.85*r,.845],
    [mouth+1.76*r,1],[mouth+1.52*r,1],[mouth+1.35*r,.925],
    [mouth-1.17*r,.925],[mouth-1.34*r,1],[mouth-1.82*r,1],
    [mix(mouth,head,.46),1],[mix(mouth,head,.76),1],[head+.24*r,1],[head,.984],[head-.05*r,0],
  ]
  b.grid('grenPipes',14,profile.length-1,(u,v,i,j)=>{
    const a=(u-.5)*TAU,[py,rad]=profile[j]
    const ry=radius*rad
    const lip=j===6||j===7
    const d=ry*(lip?Math.min(.673,Math.cos(a)):Math.cos(a))
    return [x0+d,height(py),z-ry*Math.sin(a)]
  },(u,v,p,i,j)=>{
    const [py,rad]=profile[j]
    const fx=mix(x,top,Math.max(0,(mouth-py)/(mouth-head)))
    return uv(X(fx)+Math.sin((u-.5)*TAU)*r*.865*rad,py+Math.cos((u-.5)*TAU)*(j===12?1:0))
  },(u,v)=>.85+.28*Math.max(0,Math.cos((u-.5)*TAU)))
}

function crystals(b,row,next,sign,index){
  const [a,ha,ma]=row,[d,hd,md]=next
  // Between exposed pipes, the faceted glass strips break at different
  // heights. The ends stay within the silhouette traced in the close-up.
  const lo=Math.min(ma,md)-24,hi=Math.max(ha,hd)-10
  const t=[0,.055,.29,.51,.83,.972,1]
  const dr=[0,.58,1,.67,.91,.45,.06]
  const depth=[.008,.052,.008,.064,.03,.058,.012]
  b.grid('grenPipes',4,6,(u,v,i,j)=>{
    const x=mix(a,d,.5+(u-.5)*dr[j])
    return [7.166+depth[j]*(1-Math.abs(2*u-1)),height(mix(lo,hi,t[j])),sign*width(x)]
  },(u,v,p,i,j)=>uv(959+sign*(mix(a,d,.23+u*.54)-959),mix(lo,hi,t[j])),
  (u,v,i,x,j)=>.94+((x+j+index)%3)*.21)
}

export function grenzing(b){
  const f=frame([6.94,5.68],[6.94,-5.68])
  b.prism('grenBody',f,0,f.w,9.97,15.51,-1.92,.041,.94)
  // Narrow vertical reveals at the front. Avoid the lighter console bay.
  for(let i=-34;i<=34;i++) {
    const u=f.w*.5+i*.164
    b.prism('grenLouvre',f,u-.027,u+.023,Math.abs(i)<7?12.02:10.02,15.56,.037,.155,.91)
  }
  const c=f.w*.5
  b.prism('grenWood',f,c-1.017,c+1.017,11.02,12.05,.054,.203,.9)
  b.grid('grenAmber',18,6,(u,v)=>f(c+(u-.5)*1.939,11.07+v*.87,.28-.071*Math.cos(Math.PI*(u-.5))),
    null,(u,v)=>(.31+.69*Math.sin(Math.PI*u)**.33)*(.48+.67*Math.sin(v*Math.PI)**.62))
  for(const y of [11.04,11.98])b.line('grenWood',f(c-1.01,y,.23),f(c+1.01,y,.23),.035,6)
  for(let i=0;i<face.length;i++)for(const s of [-1,1]){
    if(i===face.length-1&&s<0)continue
    pipe(b,face[i],s,i)
    if(i<face.length-1)crystals(b,face[i],face[i+1],s,i)
  }
}
