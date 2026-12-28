import {mix} from '../vitus/mesh.js'
import {rawUV,sheets,tone,wall} from './grid.js'

// E1-E5 from Paul Korecky, 13 August 2018. The outer timber doors
// are propped open. Each leaf has an arched tip, bearer and iron straps.
// The central door, plus the side piers, remain solid in the walk survey.
export const doors=[
  [120,220,690,728,803],[340,431,677,706,804],[552,647,690,727,805],
  [758,842,677,711,806],[957,1045,690,725,808],
]
function shutter(w,u,sign,top,toe,sourceU,sourceTop,g=1,half=47){
 const {f,b,line}=w
 const edge=x=>top-30+20*(1-x)**2-.93*x
 const pos=(x,t)=>f(u+sign*half*x,mix(toe,edge(x),t),.066+.153*x)
 const tex=(x,t)=>sheets.E.uv(sourceU+sign*half*x,mix(804,sourceTop-30+20*(1-x)**2-.93*x,t))
 b.grid('gromling',10,3,pos,tex,g)
 for(const t of [0,1]){
   const path=[]
   for(let j=0;j<=10;j++)path.push(pos(j/10,t))
   b.rail('stone',path,.018,5,tone.wood)
 }
 line([u+sign*half,edge(1),.22],[u+sign*half,toe,.22],.023,tone.wood)
 for(const j of [.16,.74]){
    const h=mix(toe,top,j)
    line([u,h,.078],[u+sign*half,h-3,.232],.018,tone.oxide)
 }
}
export function arch(w,box,source=w.f,src=box,lit='',width=7.43){
  const {b,f}=w
  const [a,c,tip,spring,toe]=box,[x,X,h,H,Y]=src
  const side=.029,back=source.key==='portal'?-.16:-.195
  const head=(a,c,tip,spring,t,rad=0)=>[(a+c)*.5+(.5*(c-a)+rad)*Math.cos(t*Math.PI),
     spring-(spring-tip+rad)*Math.sin(t*Math.PI)]
  const strip=(u,v)=>source.uv(...head(x,X,h,H,u,v*(X-x)/(c-a)))
  const tint=.958
  b.grid(lit||source.key,4,3,(s,t)=>f(mix(a,c,s),mix(toe,spring,t),back),
     (s,t)=>source.uv(mix(x,X,s),mix(Y,H,t)),tint)
  // Radial fan, not a rectangle painted over a solid shop wall.
  for(let i=0;i<24;i++){
    const u=i/24,v=(i+1)/24
    const p=t=>f(...head(a,c,tip,spring,t),back)
    b.face(lit||source.key,p(u),p(v),f((a+c)/2,spring,back),null,tint,
      [strip(u,0),strip(v,0),source.uv((x+X)/2,H)])
  }
  b.grid(source.key,24,1,(s,t)=>f(...head(a,c,tip,spring,s),mix(back,side,t)),
    (s,t)=>strip(s,t*3),.64)
  b.grid(source.key,24,2,(s,t)=>f(...head(a,c,tip,spring,s,width*t),side),
    (s,t)=>strip(s,width*t),1.04)
  b.grid(source.key,24,1,(s,t)=>f(...head(a,c,tip,spring,s,width),mix(-.016,side,t)),
    (s,t)=>strip(s,width+1-t),.78)
  for(const sign of [-1,1]){
    const m=sign<0?a:c,near=sign<0?x:X
    b.grid(source.key,1,2,(s,t)=>f(m,mix(toe,spring,t),mix(back,side,s)),
      (s,t)=>source.uv(near+sign*3*s,mix(Y,H,t)),.58)
    b.grid(source.key,1,3,(s,t)=>f(m+width*sign*s,mix(toe,spring,t),side),
      (s,t)=>source.uv(near+width*sign*s*(X-x)/(c-a),mix(Y,H,t)),1.061)
  }
  if(source.key!=='portal')w.solid(a-.16,c+.16,toe-.9,toe+1.41,back,.043,tone.marble)
}

// A flush eye-level frieze surrounds each illuminated opening. Split
// the masonry across the arch line to retain a real recessed reveal.
export function surround(w,l,h,spring,shade=1){
 const {f,b}=w
 const [a,c,tip]=spring
 b.grid(f.key,24,1,(s,t)=>{
   const z=Math.PI*s
   return f(mix(c,a,(1-Math.cos(z))*.5),mix(spring[3]-(spring[3]-tip)*Math.sin(z),h,t))
 },(s,t)=>{
   const z=Math.PI*s
   return f.uv(mix(c,a,(1-Math.cos(z))*.5),mix(spring[3]-(spring[3]-tip)*Math.sin(z),h,t))
 },shade)
 w.plate(a,c,spring[4],l,0)
}

function east(w){
 const {f,plate,step}=w
 let last=f.left
 for(const [i,box] of doors.entries()){
   const [a,c,tip,spring,toe]=box
   plate(last,a,650,826)
   surround(w,826,650,box)
   arch(w,box,sheets.E,box,'shop')
   const half=i===0?52:i===4?48:45
   shutter(w,a-7,-1,spring-5,toe,a-7,spring-5,1,half)
   const replaced=i===3
   shutter(w,c+7,1,spring-5,toe,replaced?654:c+7,replaced?723:spring-5,1,half)
   last=c
 }
 plate(last,f.right,650,826)
 // The photographed lettering above the northmost arch is retained
 // at its actual width, including the gap before COFFEE.
 step(934,1087,654,674,0,.022,1.094)
}

// The column advertising events hides door 5/28 in G1. The second
// Korecky exposure (S20) shows the wall lantern and two number plates
// at grid U=146 and U=251. The door itself is from Dobroš (S51).
const portal={key:'portal',uv:(u,v)=>[u/1920,v/2136]}
const picture={key:'returns',uv:rawUV}
function residence(w,box){
 const {b,f,line,plate,solid}=w
 const [a,c,tip,spring,toe]=box
 arch(w,box,portal,[285,1624,388,898,1941],'portal',14)
 // The red plaque is the conscription number, the blue one gives
 // the orientation number. Preserve their relative sizes and bevels.
 for(const [u,v,dx,dy,source]of [[144.6,650.9,11,9,[92,122,253,261]],
     [253.8,650.8,14,11,[1563,57,1783,230]]]){
   solid(u-dx/2,u+dx/2,v-dy/2,v+dy/2,.117,.157,tone.marble)
   plate(u-dx/2,u+dx/2,v-dy/2,v+dy/2,.159,1.162,portal,source)
 }
 // The centre panel and bent oak moulding are raised from the
 // surrounding leaves, with a separate iron handle left of the glass.
 plate(177,221.5,709,788,-.136,1.042,portal,[686,950,1211,1910])
 plate(197.69,200.4,669,703,-.122,.938,portal,[914,493,958,857])
 const arr=(s,t)=>{
   const theta=s*Math.PI
   return [199+(22.4-2*t)*Math.cos(theta),713-(10.6-1.61*t)*Math.sin(theta)]
 }
 b.grid('portal',26,3,(s,t)=>f(...arr(s,t),-.112+.034*Math.sin(t*Math.PI)),
   (s,t)=>portal.uv(942+(283-31*t)*Math.cos(s*Math.PI),1026-(170-32*t)*Math.sin(s*Math.PI)))
 const handle=[[181,727,-.133],[181.2,726,-.067],[181.9,726.2,-.014],
   [182.1,733,-.014],[181.4,735,-.081],[181,734,-.131]].map(q=>f(...q))
 b.rail('stone',handle,.014,7,tone.bronze)
 // Stone threshold with two splayed wheel guards. The bevels follow
 // the photographed bevel outlines and run back to the jambs.
 const px=portal.uv
 for(const sign of [-1,1]){
   const x=sign<0?a:c
   const pt=(u,y,d)=>f(x+u*sign,y,d)
   const face=(P,uv)=>b.face('portal',...P,1,uv.map(([m,n])=>px(sign<0?m:1910-m,n)))
   face([pt(-10,790,.091),pt(-1,781.4,.022),pt(13,783.8,.042),pt(16,795,.155)],
     [[415,1980],[299,1822],[48,1843],[30,2047]])
   face([pt(-10,790,.091),pt(-1,781.4,.022),pt(-1,781.4,-.161),pt(-10,790,-.161)],
     [[402,1963],[315,1825],[294,1838],[433,2002]])
 }
 b.face('portal',f(a+6,788.7,-.17),f(c-6,788.7,-.17),f(c-5,790.3,.225),f(a+5,790.3,.225),1,
    [px(458,1950),px(1496,1950),px(1522,2048),px(439,2050)])
 plate(a+5,c-5,790.3,797,.225,1,portal,[429,2034,1508,2060])
 // Bracket and four-sided glass lantern visible against the cornice.
 const u=266,p=f(u,650,.779)
 solid(u-2,u+2,651,669,.032,.085,tone.oxide)
 line([u,650,.053],[u,650,.923],.031)
 line([u,665,.053],[u,650,.64],.022)
 const loop=Array.from({length:27},(_,j)=>{
   const t=2*Math.PI*j/26
   return f(u,656+5.5*Math.sin(t),.309+.12*Math.cos(t))
 })
 b.rail('stone',loop,.017,6,tone.oxide)
 const loft=(key,profile,gain)=>b.lathe(key,...p,profile,4,gain,.7854)
 loft('lamp',[[.08,.152],[.488,.218]],tone.marble)
 loft('stone',[[-.054,.042],[.013,.082],[.052,.153],[.091,.169]],tone.oxide)
 loft('stone',[[.478,.231],[.533,.261],[.59,.146],[.694,.097],[.734,.023]],tone.oxide)
 for(const i of [-1,1])for(const j of [-1,1])line([u+4.9*i,646,.779+j*.11],[u+7*i,628,.779+j*.155],.016)
}

export const sideDoors={
 S:[[145.25,254.75,662.5,704.6,791.2],[307,396,675,713,795],[449,556,663,700,795]],
 N:[[110,211,681,717,807],[316,417,675,709,805],[510,610,674,717,800],
    [707,806,675,712,793],[938,1027,661,704,783]],
}
// Remove the crowd line under the north awnings. Reuse the same building's
// photographed timber and glass in the hidden lower portions only.
function returns(w,k){
 const {f,plate,solid,b}=w,side=k==='S'
 const opening=sideDoors[k]
 let last=f.left
 const pier=(lo,hi)=>{
   if(side)plate(lo,hi,650,826,0,.987,sheets.S,[618,686,675,809])
   else plate(lo,hi,650,826,0,1,sheets.E,[105,650,119,803])
 }
 for(const [j,box]of opening.entries()){
   const [a,c,tip,spring,toe]=box
   pier(last,a)
   surround(w,826,650,box)
   if(side&&j===0)residence(w,box)
   if(side&&j===1){
     arch(w,box,sheets.S,box)
     plate(342,369,711,765,-.162,1.028,sheets.S,[342,711,369,765])
   }
   if(side&&j===2){
     arch(w,box,picture,[1754,2012,967,1109,1392])
     plate(560,600,724,744,.234,1,picture,[1742,1400,2025,1537])
   }
   if(!side){
     const back=[4,4,3,4,3][j]
     arch(w,box,sheets.E,doors[back])
     const cut=j===4?685:Math.min(727,toe)
     // The protected news kiosk badge and the glazing above the valance.
     plate(a+4,c-4,spring,cut,-.181,1,sheets.N,[a+4,spring,c-4,cut])
     if(j===4){
       plate(961,1002,655,674,.041,1.091,sheets.N,[961,655,1002,674])
     }
   }
   if(j||!side){
     // One opposed pair between the residence and the exchange.
     for(const sign of [-1,1]){
       if(side&&j===1)continue
       const u=sign<0?a-7:c+7
       const width=side?Math.min(43,sign<0?u-last-5:f.right-u-6):
         Math.min(42,sign<0?(u-last)*.55:f.right-u-1)
       if(width>2)shutter(w,u,sign,spring-4,toe,sign<0?548:659,721,.97,width)
     }
   }
   last=c
 }
 pier(last,f.right)
 if(!side){
   plate(89,249,648,668,.019,.951,sheets.E,[932,654,1087,674])
   for(const [x,X,d]of [[226,487,1.23],[433,685,1.56],[665,903,1.23]]){
     const top=d>1.4?638:645
     b.face('stone',f(x,top,.165),f(X,top,.165),f(X,top+38,d),f(x,top+38,d),tone.white)
     solid(x,X,top+37,top+46,d-.023,d+.02,tone.marble)
     w.line([x,top+38,d],[X,top+38,d],.031,tone.oxide)
     for(const u of [x+3,X-3])w.line([u,top+35,d],[u,top+51,.143],.022,tone.oxide)
     if(d>1.4)plate(518,609,677,686,d+.025,1.134,sheets.N,[518,677,609,686])
   }
 }
}

export function shops(b){
 east(wall(b,sheets.E))
 for(const k of ['S','N'])returns(wall(b,sheets[k]),k)
}
