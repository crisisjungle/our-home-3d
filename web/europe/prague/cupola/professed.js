// Four faces of Prague survey parcel 75652. Local coordinates are
// horizontal distance from the IPR eave corner, height and setback.
// Surveys are in metres; a positive projection faces the street.
import {poleFans} from './fans.js'
import * as T from 'three'
import {frame,mix,masonry} from '../vitus/mesh.js'
import {shade} from '../roofline/slopes.js'
import {sections,size} from './professed.json'
import color from './professed.webp'
import {bollards,entrance} from './passage.js'

export const ramp=frame([-559.50,-181.35],[-558.90,-226.30])
const baseW=frame([-626.50,-229.50],[-626.75,-180.9])
const baseN=frame([-593.60,-229.25],[-626.50,-229.50])
const baseB=frame([-558.90,-226.30],[-593.50,-226.90])
const project=(f,u,y,d=0)=>f(u,y,d)
const shift=(f,base,slope=0)=>Object.assign((u,y,d=0)=>f(u,y,base+slope*u+d),{base,slope,f})
const W=shift(baseW,-1.284,.00966)
const C=shift(baseW,-1.023,.00966)
const N=shift(baseN,-.927,.005565)
const F=shift(baseB,-.536,-.005)
const E=shift(ramp,-1.141)
const U=7.462
export const door=(u,y,d=0)=>E(U+u,y,d)
export function doorXY(x,z){
  x-=ramp.a[0];z-=ramp.a[1]
  return [x*ramp.dx+z*ramp.dz-U, z*ramp.dx-x*ramp.dz+1.141]
}

const {sin,cos,min,max,abs,PI}=Math
const pale=shade(0xf8e2bb),bright=shade(0xf3ecdb),corn=shade(0xcbb597)
const cream=shade(0xf7e3b5),wood=shade(0x562c1d),brown=shade(0x4e291a)
const lead=shade(0x605a53),glass=shade(0x343538),shadow=shade(0x312820)
const beige=shade(0xc1b092),damp=shade(0x736963),ash=shade(0x7f7669)
const zinc=shade(0x6b6961),iron=shade(0x342d28),gold=shade(0xc89c43)
const tint=(a,b=1)=>typeof a==='number'?a*b:a.map(p=>p*b)
const scale=(a,b,c)=>[a,b,c]

function workshop(B){
  const uv=(name,u,v)=>{
    const p=sections[name]
    if(!p)throw Error('Missing professed house texture '+name)
    return [(p[0]+u*p[2])/size[0],(p[1]+v*p[3])/size[1]]
  }
  // Each material has one metric grid across windows, storeys and door
  // returns. Split at whole mirrored periods to prevent stretching
  // the same square patch to a different size on either side of a sill.
  const blocks={chalk:[4.131,3.16],westStucco:[3.674,2.886],lime:[3.62,2.99],heel:[1.931,1.658]}
  function stops(x,y){
    const a=[x]
    for(let n=Math.floor(x)+1;n<y-1e-5;n++)if(n>x+1e-5)a.push(n)
    return [...a,y]
  }
  const mirrored=t=>1-abs(t-2*Math.floor(t*.5)-1)
  function patch(name,f,l,r,b,t,d=0,tone=1){
    if(r-l<.0002||t-b<.0002)return
    if(blocks[name]){
      const [w,h]=blocks[name],a=f(l,b,d),e=f(r,b,d)
      const axis=abs(a[0]-e[0])>abs(a[2]-e[2])?0:2
      const along=axis===2?1:-1,s0=a[axis]*along/w,s1=e[axis]*along/w
      const X=stops(min(s0,s1),max(s0,s1)),Y=stops(b/h,t/h)
      const sample=(i,j)=>[s0<s1?X[i]:X[X.length-i-1],Y[j]]
      B.grid('photo',X.length-1,Y.length-1,(u,v,i,j)=>{
        const [x,y]=sample(i,j)
        return f(mix(l,r,(x-s0)/(s1-s0)),y*h,d)
      },(u,v,p,i,j)=>{
        const [x,y]=sample(i,j)
        return uv(name,mirrored(x),1-mirrored(y))
      },tone)
    }else B.grid('photo',1,1,(u,v)=>f(mix(l,r,u),mix(b,t,v),d),(u,v)=>uv(name,u,1-v),tone)
  }
  function block(f,l,r,b,t,lo,hi,tone){
    B.prism('stone',f,l,r,b,t,lo,hi,tone)
  }
  function bevel(f,l,r,profile,tone,back=0){
    for(let i=1;i<profile.length;i++){
      const [a,d,e=0,s=1]=profile[i-1],[b,h,z=0]=profile[i]
      B.face('stone',f(l-e,a,d),f(r+e,a,d),f(r+z,b,h),f(l-z,b,h),tint(tone,s))
      if(b-a<.0001)continue
      for(const x of [l,r]){
        const u=x===l?-1:1
        B.face('stone',f(x+u*e,a,d),f(x+u*e,a,back),f(x+u*z,b,back),f(x+u*z,b,h),tint(tone,.86*s))
      }
    }
  }
  const pipe=(points,r,c=lead,n=6)=>B.rail('stone',points,r,n,c)
  const line=(a,b,r,c=lead,n=6)=>B.line('stone',a,b,r,n,c)
  return {B,uv,patch,block,bevel,pipe,line}
}
function coat(K,f,l,r,b,t,d=0){
  if(t<=b||r<=l)return
  const north=f===N||f===F,gable=f===C||f===W
  const wash=gable?'westStucco':north?'lime':'chalk'
  const base=gable?19.385:14.389
  const tint=gable?[1.319,1.087,.728]:north?[1.08,.911,.689]:[1.24,1.182,1.147]
  if(b<base)K.patch('heel',f,l,r,b,min(base,t),d, gable?[.885,.66,.44]:[.787,.697,.62])
  K.patch(wash,f,l,r,max(b,base),t,d,tint)
}
function fascia(K,f,l,r,y,h=.112,d=.074,tone=bright){
  K.bevel(f,l,r,[[y-h,.014,0,.64],[y-h*.33,d,0,.92],[y,d],[y+.023,-.005]],tone,-.018)
}
// Window holes are open in the wall topology. The panes, transom
// and cames are set behind a four-sided splayed reveal.
function opening(K,f,u,y,w,h,name,style={}){
  const {B,block,patch}=K
  const {pair=false,lip=true,lintel=false,datum=false,open=0}=style
  const a=u-w/2,b=u+w/2,lo=y-h*.5,hi=y+h*.5
  const reveal=style.reveal??.168
  const color=f===E?bright:cream
  const shade=style.shade??1.
  const woodTone=style.base?iron:style.wood??brown
  const back=-reveal
  for(const x of [a,b]){
    const n=x===a?1:-1
    B.face('stone',f(x,lo),f(x+n*.043,lo+.04,back),f(x+n*.043,hi-.04,back),f(x,hi),tint(color,.63))
    block(f,min(x,x-n*.123),max(x,x-n*.123),lo-.044,hi+.112,-.019,.042,color)
    block(f,min(x-n*.126,x-n*.164),max(x-n*.126,x-n*.164),lo-.06,hi+.132,-.02,.061,tint(color,.86))
  }
  for(const [Y,z] of [[lo,1],[hi,-1]]){
    B.face('stone',f(a,Y),f(b,Y),f(b-.043,Y+z*.04,back),f(a+.043,Y+z*.04,back),tint(color,z>0?.88:.36))
  }
  if(lip){
    fascia(K,f,a-.203,b+.203,lo,.124,.174,color)
    block(f,a-.19,b+.19,lo-.052,lo+.01,.034,.189,tint(color,1.067))
  }
  block(f,a-.156,b+.156,hi,hi+.124,-.018,.053,color)
  const inner=back-.007
  patch(name,f,a+.032,b-.032,lo+.032,hi-.032,inner,shade)
  for(const x of [a+.057,b-.057])block(f,x-.025,x+.025,lo+.037,hi-.036,back-.013,back+.023,woodTone)
  for(const Y of [lo+.062,hi-.062])block(f,a+.088,b-.088,Y-.021,Y+.021,back-.013,back+.024,woodTone)
  block(f,u-.034,u+.034,lo+.075,hi-.074,back-.012,back+.038,woodTone)
  const n=style.base?4:h>2.61?4:3
  for(let j=1;j<n;j++){
    const m=j===n-1&&h>2.5?.035:.011
    const Y=mix(lo+.082,hi-.082,j/n)
    block(f,a+.078,b-.078,Y-m,Y+m,back-.013,back+.03,woodTone)
  }
  if(open){
    for(let i=0;i<2;i++){
      const x=i?b-.072:a+.072,s=(i?-1:1)*w*.375
      const v=(u,y,d)=>f(x+u*s,y,d+back-u*open*.47)
      patch(name,v,0,1,lo+.094,hi-.093,0,.32)
      block(v,0,.087,lo+.094,hi-.093,0,.029,woodTone)
      block(v,.941,1,lo+.094,hi-.093,0,.029,woodTone)
    }
  }
  if(style.base){
    for(let j=-2;j<=2;j++)block(f,u+.216*j-.012,u+.216*j+.012,lo,hi,-.096,-.079,iron)
    for(const Y of [y-.357,y+.357])block(f,a,b,Y-.013,Y+.013,-.098,-.065,iron)
  }
  if(datum){
    patch('q2ebase',f,a+.078,b-.078,lo-.833,lo-.181,.003,.51)
    for(let j=-2;j<=2;j++)block(f,u+.214*j-.012,u+.214*j+.012,lo-.833,lo-.159,0,.031,iron)
  }
  if(lintel)pediment(K,f,u,w*.5+.203,hi+.116,pair)
}
function pediment(K,f,u,s,y,wide=false){
  const c=f===N?corn:cream
  K.bevel(f,u-s,u+s,[[y-.036,.016,0,.69],[y+.204,.045,.02,.96],
    [y+.265,.138,.035,.85],[y+.319,.16,.05,.67],[y+.346,.249,.105,1.071],
    [y+.403,.267,.142],[y+.47,.031,.145]],c)
  if(wide)K.patch('firstcap',f,u-s,u+s,y+.04,y+.25,.058,.85)
}

function runs(K,f,marks,l,r,b,t){
  let n=0
  for(let i=0;i<marks.length;i++){
    const {u,holes}=marks[i]
    const x0=i?mix(marks[i-1].u,u,.5):l,x1=i+1===marks.length?r:mix(u,marks[i+1].u,.5)
    let y=b
    for(const a of holes){
      const [mid,w,h,tex,style]=a
      const low=mid-h*.5,hi=mid+h*.5
      coat(K,f,x0,x1,y,low)
      coat(K,f,x0,u-w/2,low,hi)
      coat(K,f,u+w/2,x1,low,hi)
      opening(K,f,u,mid,w,h,tex,style)
      y=hi
      n++
    }
    coat(K,f,x0,x1,y,t)
  }
  return n
}

function volute(K,f,u,y,d,r,dir=1){
  const pts=[]
  for(let j=0;j<=36;j++){
    const angle=(j/36*3.73-.5)*PI
    const a=r*(1-j/40)
    pts.push(f(u+dir*a*cos(angle),y+a*sin(angle),d+.022*sin(j*PI/36)))
  }
  K.pipe(pts,.0228,corn)
}
function pilaster(K,u,upper=false){
  const {block,bevel,patch,pipe}=K
  const f=C,k=.615,l=u-k,r=u+k
  if(upper){
    block(f,l+.14,r-.14,33.26,39.05,-.033,.19,cream)
    block(f,l+.172,r-.172,36.681,36.989,.184,.221,pale)
    block(f,l+.172,r-.172,33.204,33.54,.181,.243,pale)
    bevel(f,l+.15,r-.15,[[38.431,.183],[38.58,.316,.066],
      [38.826,.389,.094],[38.931,.563,.179]],cream,.11)
    return
  }
  block(f,l-.156,r+.156,18.389,22.224,-.034,.308,cream)
  bevel(f,l-.155,r+.155,[[21.71,.313],[21.911,.386,.019],[21.971,.494,.153],
    [22.097,.523,.172],[22.193,.309,.022],[22.328,.275,.012]],cream,.098)
  block(f,l,r,22.171,30.862,.01,.38,cream)
  block(f,l-.065,r+.065,22.179,22.395,.214,.452,cream)
  block(f,l-.112,r+.112,22.379,22.487,.267,.497,pale)
  patch('flute',f,l+.018,r-.019,22.528,30.331,.386,[1.01,.94,.86])
  for(const x of [l+.015,r-.015])block(f,x-.04,x+.04,22.381,30.381,.314,.433,pale)
  bevel(f,l,r,[[30.242,.372,0,.69],[30.344,.506,.086],[30.413,.534,.131],
    [30.61,.547,.06],[30.842,.601,.139],[30.968,.637,.172],
    [31.042,.719,.201],[31.13,.366,.21]],pale,.034)
  patch(u<2.5||u>9&&u<11?'q1cap':'q1lion',f,l-.142,r+.142,30.304,31.067,.641,1.)
  for(const s of [-1,1]){
    const x=u+s*.593
    pipe(Array.from({length:17},(_,j)=>f(x+.207*sin(j*PI/8),30.66+.216*cos(j*PI/8),.668)),.037,tint(corn,1.062),7)
    volute(K,f,x,30.662,.712,.19,s)
    pipe([f(x-s*.137,30.507,.669),f(x-s*.24,30.395,.7),f(u,30.316,.699)],.021,corn)
  }
  block(f,l-.173,r+.173,31.055,32.593,-.009,.371,cream)
  fascia(K,f,l-.202,r+.202,31.75,.147,.506,pale)
  fascia(K,f,l-.205,r+.209,32.49,.167,.589,pale)
}
function chapel(K){
  const {B,patch,block,pipe,line}=K
  const u=6.825,f=C
  const lo=26.052,spring=28.609,a=.957
  const left=.632,right=12.798
  const ti=38.818
  const n=26
  // Lower and top rectangles. The two adjacent buttress pairs have
  // their own projections at either side of the centreline.
  for(const [y,w,h,name]of [[20.99,1.22,2.866,'q1lower'],[34.996,1.566,2.698,'q1frame']]){
    const bot=y-h*.5,top=y+h*.5
    coat(K,f,left,u-w/2,bot,top)
    coat(K,f,u+w/2,right,bot,top)
    opening(K,f,u,y,w,h,name,{lintel:y<25,shade:y>25?.885:1.})
  }
  coat(K,f,left,right,18.172,19.557)
  coat(K,f,left,right,22.423,lo)
  coat(K,f,left,right,36.345,ti)
  coat(K,f,left,u-a,lo,30.016)
  coat(K,f,u+a,right,lo,30.016)
  coat(K,f,left,right,30.016,33.647)
  const curve=(t,y=0)=>[u-(a+y)*cos(PI*t),spring+(a+y)*sin(PI*t)]
  const rim=(t,size,d=0)=>f(...curve(t,size),d)
  const uv=(x,y)=>K.uv('q1arched',(x-u)/a*.5+.5,1-(y-lo)/(spring+a-lo))
  B.grid('photo',1,1,(t,v)=>f(u-a+t*2*a,mix(lo,spring,v),-.165),
    (t,v)=>uv(u-a+t*2*a,mix(lo,spring,v)),.86)
  B.grid('stone',n,1,(v,t)=>{
    const [s,h]=curve(v)
    return f(s,mix(h,30.016,t))
  },null,cream)
  const center=f(u,spring,-.165)
  for(let i=0;i<n;i++){
    const p=curve(i/n),q=curve((i+1)/n)
    B.face('photo',center,f(...p,-.165),f(...q,-.165),null,.86,[uv(u,spring),uv(...p),uv(...q)])
  }
  B.grid('stone',n,1,(t,v)=>rim(t,0,mix(-.172,.042,v)),null,tint(pale,.641))
  B.grid('stone',n,1,(t,v)=>rim(t,v*.156,.043),null,pale)
  for(const [r,d,radius,c]of [[.016,-.148,.04,brown],[.021,.069,.026,corn],[.181,.046,.036,pale]]){
    pipe(Array.from({length:n+1},(_,i)=>rim(i/n,r,d)),radius,c)
  }
  for(const s of [-1,1]){
    const x=u+a*s
    block(f,min(x,x+s*.165),max(x,x+s*.165),lo,spring,0,.048,pale)
    B.face('stone',f(x,lo,-.166),f(x,spring,-.166),f(x,spring,.049),f(x,lo,.049),tint(pale,.613))
    block(f,x-.037,x+.037,lo,spring,-.162,-.13,wood)
  }
  block(f,u-.191,u+.191,spring+a-.044,spring+a+.411,-.012,.095,pale)
  fascia(K,f,u-a-.283,u+a+.283,lo,.152,.165,pale)
  for(const s of [-1,1]){
    const x=u+s*.302
    block(f,x-.036,x+.036,lo,spring,-.193,-.115,brown)
    line(f(u,spring,-.122),rim(.5+s*.237,-.045,-.122),.022,brown)
  }
  block(f,u-a,u+a,spring-.048,spring+.046,-.155,-.095,brown)
  block(f,u-a,u+a,27.336,27.373,-.166,-.113,brown)
  pipe(Array.from({length:14},(_,i)=>rim(i/13,-.49,-.109)),.024,wood)
  for(const m of [1.624,3.193,10.126,11.727]){
    pilaster(K,m)
    pilaster(K,m,true)
  }
  for(const [y,h]of [[24.86,.13],[29.945,.084],[32.65,.194],[33.23,.146]]){
    fascia(K,C,left,right,y,h,y>=32?.408:.084,cream)
  }
  block(f,left,right,32.721,32.997,.137,.431,pale)
  block(f,left,right,33.078,33.227,.194,.597,cream)
  // Short rolled tiles over the projecting entablature as in Q1.
  for(let i=0;i<68;i++){
    const x=mix(left,right,(i+.5)/68)
    line(f(x,33.232,.637),f(x,33.306,.017),.0487,shade(0x97563c),6)
  }
  return 3
}
function drain(K,f,u,t,b,height=.176){
  const at=(x,y,d)=>f(u+x,y,d)
  K.pipe([at(0,b,.143),at(0,t-.803,height),at(.064,t-.5,.489),at(.049,t-.15,.935),at(.055,t,1.001)],.0641,iron,8)
  for(let y=b+.78;y<t-.81;y+=2.47){
    const x=at(0,y,.161)
    K.B.lathe('stone',x[0],x[1],x[2],[[-.04,.071],[-.014,.081],[.019,.081],[.04,.071]],8,lead)
  }
}
function west(K){
  const n=chapel(K)
  const xs=[15.04,19.935,24.82,29.754,34.60,39.48,44.42]
  const columns=xs.map((u,j)=>({u,holes:[
    [20.99,1.259,2.83,'q1lower',{datum:true,lintel:true,shade:j===0?.93:.617}],
    [27.209,1.285,2.34,'q1first',{lintel:true,shade:j===4?.81:.98}],
    [32.649,1.296,2.289,'q1casing',{lintel:true,shade:j%3?.91:1.17}],
    [37.69,1.305,1.993,'attic'+[0,2,1,2,3,4,2][j],{lip:false,shade:1.072}]]}))
  const count=runs(K,W,columns,12.798,48.598,17.192,38.917)
  for(const [l,r]of [[12.798,13.075],[46.367,48.59]]){
    K.block(W,l,r,17.71,38.81,-.026,.179,cream)
    K.block(W,l,r,18.07,19.317,.177,.225,corn)
  }
  for(const y of [24.88,30.32,36.649])fascia(K,W,12.763,48.596,y,y>35?.226:.114,.122,cream)
  K.block(W,12.731,12.81,18.216,38.93,-.022,.293,cream)
  drain(K,C,5.05,39.54,19.06)
  drain(K,W,14.516+1.479,39.665,18.91)
  drain(K,W,31.617,39.684,18.367)
  drain(K,W,46.14,39.777,18.063)
  return n+count
}

function north(K){
  // The taller wing steps 2.35 m back from the chapel. On Q1 the
  // oblique view nearly conceals the western half of each doublet.
  const centres=[5.314,11.297,17.136,22.953,28.414]
  const pairs=centres.flatMap((m,j)=>[-1,1].map(s=>({
    u:m+s*(j===4?.705:.794),
    holes:[
      [21.156,1.169,2.917,'q1sill',{shade:.842}],
      [27.224,1.175,2.36,'q1north',{shade:1.074}],
      [35.087,1.112,2.645,'pair'+(j*2+(s+1)/2),{lip:false,shade:1.43}],
    ]
  })))
  const count=runs(K,N,pairs,0,32.109,15.883,39.097)
  for(const [i,u]of centres.entries()){
    for(const y of [22.781,28.561])pediment(K,N,u,1.781,y,true)
    const a=N(u,31.496,.02)
    K.B.ring('stone',N,u,31.496,.026,.148,.029,12,corn)
    for(let j=0;j<12;j++){
      const edge=j=>N(u+.139*cos(PI*j/6),31.496+.139*sin(PI*j/6),.031)
      K.B.face('stone',a,edge(j),edge(j+1),null,shadow)
    }
    K.block(N,u-1.901,u+1.901,29.183,30.678,-.013,.063,pale)
    fascia(K,N,u-1.913,u+1.913,30.033,.059,.089,corn)
    K.patch('lime',N,u-1.777,u+1.777,19.17,19.541,.008,.84)
  }
  fascia(K,N,.014,32.004,33.648,.243,.124,cream)
  drain(K,N,30.494,39.58,18.631)
  const cols=[4.699,9.745,14.798,19.799,25.238,29.54,33.704].map((u,j)=>({u,holes:[
    [16.052,1.303,2.111,'q2ebase',{base:true,shade:.87}],
    [21.049,1.323,2.914,'q2elong',{shade:1.111}],
    [27.267,1.326,2.413,'q2emain',{shade:j===3?.61:.85}],
    [32.735,1.316,2.368,'q2emain',{shade:j===5?.54:.82}],
    [38.017,1.312,2.196,'q2ehigh',{shade:.778,lip:false}]]}))
  const count2=runs(K,F,cols,1.069,34.63,13.22,39.218)
  for(const y of [18.377,25.134,30.487,36.888])fascia(K,F,1.069,34.638,y,y<20?.271:.102,.108,y<20?ash:bright)
  K.block(F,1.061,1.96,13.593,38.961,-.013,.147,pale)
  drain(K,F,2.095,39.912,14.203)
  const step=frame(N(0,0).filter((_,i)=>i!==1),F(34.61,0).filter((_,i)=>i!==1))
  K.patch('chalk',step,0,step.w,15.595,39.805,.002,.957)
  for(const h of [18.327,30.313,36.847,39.356])fascia(K,step,0,step.w,h,.214,.203,cream)
  return count+count2
}
function east(K){
  const bays=[2.49,U,12.47,17.47,22.47,27.44,32.43,37.43]
  const cols=bays.map((u,j)=>({u,holes:[
    ...(j===1?[]:j===6?[[15.374,1.93,3.871,'eastdoor',{base:true,shade:.769,lip:false}]]:
       [[16.057,1.321,1.978,'q2ebase',{base:true,shade:j===3?.747:1.}]]),
    [21.035,1.329,2.944,j===1?'q24light':'q2elong',
      {shade:j===1?[.602,.62,.742]:1.043}],
    [27.241,1.302,2.391,'q2emain',{shade:j===2||j===6?.571:1.21}],
    [32.735,1.319,2.277,'q2emain',{shade:j===2?.487:1.265}],
    [37.861,1.331,1.978,'q2ehigh',{shade:j===4?.496:.987,open:[4,5].includes(j)?.734:0,lip:false}]]}))
  const n=runs(K,E,[cols[0]],-.005,4.19,11.95,39.067)
    +runs(K,E,[cols[1]],4.19,10.732,18.471,39.067)
    +runs(K,E,cols.slice(2),10.732,44.452,11.95,39.067)
  for(const y of [25.156,30.425,36.745])fascia(K,E,0,44.452,y,y>35?.227:.113,.147,bright)
  for(const [l,r]of [[0,4.64],[10.29,44.47]]){
    fascia(K,E,l,r,18.385,.234,.178,damp)
    K.block(E,l,r,18.223,18.396,.049,.178,ash)
  }
  K.block(E,42.77,44.459,13.49,38.978,-.02,.111,bright)
  drain(K,E,15.521,39.757,13.055)
  K.patch('q2plaque',E,24.074,25.637,15.462,16.319,.084,1.132)
  K.patch('q2plaque',E,30.197,30.958,16.009,16.343,.084,.91)
  K.block(E,31.041,33.701,17.234,17.491,.033,.115,ash)
  K.block(E,31.831,32.421,17.482,17.986,.044,.132,damp)
  for(const u of [12.47,17.47,22.47,27.44,36.94]){
    K.patch('q2plaque',E,u-.594,u+.594,13.848,14.034,.039,.818)
  }
  return n
}
function soffit(K,f,a,b,t0,t1){
  const {B,pipe}=K
  const D=u=>f.base+u*f.slope
  // Horizontal cornice follows the sloping measured edge, including
  // a small boxed gutter lip. Last segment tucks under the tiled roof.
  const profile=[
    [-1.088,-.02,0],[-.894,.029,0],[-.863,.173,0],[-.674,.273,0],[-.644,.437,0],
    [-.442,.531,0],[-.36,.761,0],[-.239,0,1],[-.052,.039,1],[.013,.015,1]]
  const count=profile.length-1
  for(let j=0;j<count;j++){
    const point=(i,v)=>{
      const [h,d,absolute]=profile[i]
      const u=mix(a,b,v)
      return f(u,mix(t0,t1,v)+h,absolute?d-D(u):d*min(1.,-D(u)/.98))
    }
    B.face('stone',point(j,0),point(j,1),point(j+1,1),point(j+1,0),
      j===8?zinc:tint(f===E?bright:pale,[.63,.88,.69,.93,.81,1.,.67,.91,.94][j]))
  }
  pipe([f.f(a,t0-.133,.09),f.f(b,t1-.133,.09)],.113,zinc,8)
}
function returns(K){
  const {B}=K
  soffit(K,W,0,48.6,39.6643,39.8486)
  soffit(K,E,0,44.954,39.6733,39.8781)
  soffit(K,F,0,34.6052,39.8781,39.931)
  soffit(K,N,0,32.9,39.9307,39.6643)
  for(const [a,u,b,v,lo,hi]of [[W,48.598,baseW,48.6,17.44,39.823],[C,.632,N,32.109,18.278,39.66],
    [E,0,ramp,0,11.944,39.674],[E,44.452,F,1.069,13.22,39.872]]){
    B.face('stone',a(u,lo),b(v,lo),b(v,hi),a(u,hi),a===E?bright:cream)
  }
  // At a change of the setback the western lower cornice has a solid return.
  K.block(C,.564,12.795,38.803,39.154,-.268,.012,cream)
  K.block(W,12.788,48.591,38.894,39.152,-.19,.004,cream)
  K.block(E,.011,44.456,39.011,39.284,-.047,.024,bright)
}

// The walkable threshold continues to the photographed grille. The
// gate has no animated opening, and the roof still blocks an overflight.
export const grille=-11.243
export function entryLevel(d){
  return 12.747+.86*max(0,min(1,-d/(-grille)))
}
export function entryWalk(x,z,walk){
  if(x< -572||x> -556||z< -192||z> -186)return null
  const [u,d]=doorXY(x,z)
  if(d<grille+.318||d>2.18||abs(u)>1.03)return null
  if(d<.09)return entryLevel(d)
  return mix(entryLevel(0),walk(x,z),min(1,(d-.09)/1.88))
}
export function entryBlocked(x,z){
  if(x< -562||x> -550||z< -193||z> -185)return false
  const [u,d]=doorXY(x,z)
  if(d>-.18&&d<1.79&&abs(u)>1.03&&abs(u)<3.439)return true
  if(d>.97&&d<2.66&&abs(abs(u)-1.63)<.62)return true
  return bollards.some(([a,b])=>(u-a)**2+(d-b)**2<.0888)
}
export function removeFacade(meshes,header){
  const who=header.features.findIndex(f=>f[0]==='75652')
  if(who<0)throw Error('Missing professed house')
  let removed=0
  for(const k of ['wall0','wall1']){
    const m=meshes[k]
    m.superseded??=new Uint8Array(m.owners.length)
    m.retired??=new Uint8Array(m.owners.length)
    for(let i=0;i<m.owners.length;i++){
      if(m.owners[i]!==who)continue
      const p=[0,1,2].map(j=>3*m.indices[i*3+j])
      const xs=p.map(i=>m.position[i]),zs=p.map(i=>m.position[i+2])
      if(k==='wall0'?min(...xs)>-560.1||max(...xs)<-626.2:max(...zs)<-226.22||max(...xs)<-626.2){
        m.superseded[i]=m.retired[i]=1
        removed++
      }
    }
  }
  if(removed!==11)throw Error('Recheck northern street walls of 75652 '+removed)
  return removed
}
export function professed(removed,walk){
  const group=new T.Group()
  group.name='Malostranské náměstí 25 · Profesní dům'
  const stone=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  const photo=stone.clone()
  const glowing=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})
  const B=masonry(group,{photo,stone,glowing})
  const K=workshop(B)
  const westWindows=west(K),northWindows=north(K),eastWindows=east(K)
  returns(K)
  const passage=entrance(K,door,grille,entryLevel,walk)
  B.finish()
  for(const m of group.children){
    poleFans(m.geometry)
    m.name=m.name.replace('Vitus','Malostranské náměstí 25')
    m.castShadow=m.receiveShadow=m.material!==glowing
    m.userData.municipalId='75652'
  }
  const triangles=group.children.reduce((n,m)=>n+m.geometry.index.count/3,0)
  group.userData.professed={removed,westWindows,northWindows,eastWindows,triangles,...passage}
  async function add(parent,state){
    const tex=await new T.TextureLoader().loadAsync(color)
    tex.flipY=false
    tex.colorSpace=T.SRGBColorSpace
    tex.anisotropy=12
    photo.map=glowing.map=tex
    for(const material of [stone,photo]){
      const picture=material===photo
      material.customProgramCacheKey=()=>picture?'q25-photo':'q25-cut'
      material.onBeforeCompile=s=>{
        s.uniforms.after=state.night
        s.uniforms.plateWeather=state.ridgeLight
        s.uniforms.plateLight=state.plateLight
        s.vertexShader='varying vec3 place;\n'+s.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\n place=position;')
        s.fragmentShader='varying vec3 place;uniform vec4 plateLight;uniform float after;uniform vec3 plateWeather;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
          vec3 local=place-vec3(-560.54,12.75,-188.83);
          float threshold=dot(local.xz,vec2(.99991,.01334));
          float side=dot(local.xz,vec2(.01334,-.99991));
          float courtyard=1.-smoothstep(1.98,2.68,abs(side));
          float opening=(1.-smoothstep(-.76,.27,threshold))*courtyard*(1.-smoothstep(4.9,5.9,local.y));
          float west=1.-smoothstep(-625.,-616.,place.x);
          float fall=1.-.174*smoothstep(38.207,39.4,place.y);
          float fill=${picture?'.58':'.38'};
          vec3 d=max(vec3(0.),diffuseColor.rgb);
          vec3 light=mix(outgoingLight,d*vec3(.928,.91,.916),fill);
          light*=fall*(1.+west*.028);
          vec3 sunlight=mix(light,d*vec3(.955,.881,.783),opening);
          if(plateLight.x==3.)sunlight=mix(sunlight,
            (.319*d+.378*reflectedLight.directDiffuse)*vec3(1.,.909,.893),plateLight.y);
          float cover=1.-.31*smoothstep(.06,3.5,abs(threshold));
          float warmth=.158+west*.164+.42*courtyard*cover;
          vec3 dusk=outgoingLight*.67+vec3(1.,.564,.234)*d*warmth;
          outgoingLight=mix(sunlight,dusk,after);
          #include <opaque_fragment>
        `)
      }
    }
    parent.add(group)
  }
  function dispose(){photo.map?.dispose()}
  return {group,add,dispose}
}
