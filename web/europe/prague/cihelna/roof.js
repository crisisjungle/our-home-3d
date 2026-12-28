import {courtFace,roofLights} from './courtRoof.js'
import {rolls,breaks} from './covering.js'
import {anchor} from './survey.js'
import {topAt} from '../hill/mask.js'
import {lerp,mix} from '../vitus/mesh.js'
import {axes,caps,clay,glass,gutter,iron,lead,plaster,shadow,sill,tiles,timber,uv} from './skin.js'

// The cap and the two long sides are visible as separate bands around the
// five units in the 2023 scan. Only the northern terminal has small flues.
const stacks=[
  [2.76,6.365,-8.74,-7.34,25.80],
  [18.86,21.275,-8.63,-7.253,27.37],
  [25.93,29.87,-8.64,-7.20,27.42],
  [34.42,37.06,-8.69,-7.21,27.36],
  [42.05,44.08,-8.9,-7.76,26.814]
]
function shaft(b,f,[u,v,l,r,y],i){
  const low=i===0?22.41:i===4?24.35:25.12
  b.prism('solid',f,u+.091,v-.091,low,y-.071,l+.098,r-.098,sill)
  b.prism('solid',f,u+.057,v-.057,y-.294,y-.185,l+.055,r-.055,plaster)
  b.prism('solid',f,u,v,y-.12,y-.008,l,r,lead)
  tiles(b,'house',[f(u,y,l),f(u,y,r),f(v,y,r),f(v,y,l)])
  if(i===0)for(const a of [u+.214,v-1.404]){
    b.prism('solid',f,a-.092,a+1.254,y,y+.045,l+.175,r-.171,lead)
    b.prism('solid',f,a,a+1.157,y+.045,y+.054,l+.282,r-.278,iron)
  }
  if(i===4)for(let j=0;j<5;j++){
    const a=u+.24+.385*j
    b.prism('solid',f,a-.011,a+.26,y,y+.044,-8.55,-8.08,plaster)
    b.prism('solid',f,a+.039,a+.204,y+.044,y+.048,-8.501,-8.127,iron)
  }
}

function houseRoof(b,s){
  const deck=s.slopes.map(tri=>({tri}))
  const p=anchor(-86.95,26.44,-215.85),q=anchor(-86.35,26.86,-249.45)
  const f=axes.H1
  caps(b,p,q,.095)
  for(const k of ['H1','H3']){
    const a=axes[k]
    for(let j=0;j<2;j++)caps(b,a(j?a.w:0,22.031),j===(k==='H1'?1:0)?q:p,.097)
  }
  for(const [i,s]of stacks.entries())shaft(b,f,s,i)
  // Openings on the south hip and the neighbouring east slope.
  // Size, position and glazing all come from their own overhead strip.
  const lights=[[1.81,-6.46,.86,.85],[1.81,-5.554,.85,.93],[2.89,-5.57,.84,.88],[1.822,-4.438,.87,.94],
    [5.319,-1.819,.759,.758],[6.494,-1.86,.777,.73],[6.494,-2.872,.804,.832],
    [9.76,-1.819,.738,.747],[13.016,-1.616,.818,.747]]
  for(const [u,d,w,h]of lights){
    const at=(x,z,t)=>f(x,topAt(deck,...f.plan(x,z)) + t,z)
    const pts=(a,c,h)=>[at(u-a,d-c,h),at(u+a,d-c,h),at(u+a,d+c,h),at(u-a,d+c,h)]
    const lip=pts(w*.5,h*.5,.072),base=pts(w*.538,h*.534,-.03)
    for(let j=0;j<4;j++)b.face('solid',base[j],base[(j+1)%4],lip[(j+1)%4],lip[j],lead)
    b.face('solid',...lip,iron)
    tiles(b,'house',pts(w*.409,h*.413,.081))
  }
}

const dormers={
  R1:[4.68,9.48,13.24,18.32],R2:[6.49,12.26,17.03],R3:[5.89,10.13],R4:[3.024],
  R5:[4.49,6.73],Q1:[4.93,8.77,13.83]
}

function shed(b,f,u,k){
  const court=k[0]==='Q',d=court?-.55:-.647
  const low=court?10.198:10.15,high=low+.613
  const h=k==='R3'||k==='R4'?high+.14:high
  b.prism('solid',f,u-.458,u+.458,low,h,d-.729,d,timber)
  b.panel('solid',f,u-.37,u+.37,low+.07,h-.04,d+.011,glass)
  for(const a of [-.371,-.124,.124,.371])b.prism('solid',f,u+a-.021,u+a+.021,low+.061,h-.043,d+.011,d+.047,timber)
  b.prism('solid',f,u-.474,u+.474,low,low+.065,d-.133,d+.095,lead)
  const pts=[f(u-.537,h-.029,d+.146),f(u+.537,h-.029,d+.146),f(u+.49,h+.482,d-.76),f(u-.49,h+.482,d-.76)]
  tiles(b,'old',pts)
  b.line('solid',pts[0],pts[1],.036,7,clay)
  for(const i of [0,1]){
    const x=u+(i?.487:-.487)
    b.face('solid',f(x,h-.07,d+.08),pts[i],pts[3-i],f(x,low,d-.74),timber)
  }
}
function timberTower(b){
  const f=axes.T1
  for(let i=1;i<=4;i++){
    const k='T'+i,side=axes[k],n=Math.round(side.w/.166)
    const lo=[0,12.52,12.36,15.012,15.017][i],hi=[0,12.36,15.012,15.017,12.52][i]
    // Close the original opening under the smaller timber shell. The
    // shorter exterior walls intersect the lower of the two pitches.
    const depth=[0,-.457,-.22,.229,-.167][i]
    const ends=[[0,0],[.19,.22],[.46,-.229],[.156,.18],[-.229,.46]][i]
    const a=ends[0],c=side.w-ends[1]
    const base=t=>mix(lo,hi,t)
    const foot=t=>side(mix(a,c,t),base(t)-.131,depth)
    const panel=t=>side(mix(a,c,t),base(t)-.08,depth+.008)
    b.grid('plank',1,1,(s,t)=>lerp(panel(s),side(mix(a,c,s),17.979,depth),t),
      (s,t,p)=>uv(k,mix(a+.06,c-.06,s),Math.max(12.874,p[1])),i===1?1.43:1.91)
    b.face('solid',side(0,lo),side(side.w,hi),foot(1),foot(0),timber)
    b.face('solid',foot(0),foot(1),panel(1),panel(0),shadow)
    const strip=(h,d)=>b.line('solid',side(a,lo+h,d),side(c,hi+h,d),.044,6,lead)
    strip(.053,depth+.048)
    strip(-.024,depth+.023)
    for(let j=0;j<=n;j++){
      const x=mix(a,c,j/n)
      b.prism('solid',side,x-.008,x+.008,base(j/n)-.014,17.981,depth+.005,depth+.022,[.159,.055,.019])
    }
    for(const x of [a,c])b.prism('solid',side,x-.082,x+.082,(x===a?lo:hi)-.087,18.012,depth-.068,depth+.093,timber)
    b.prism('solid',side,a-.15,c+.15,17.75,18.03,depth-.177,depth+.38,shadow)
    b.prism('solid',side,a-.26,c+.26,17.92,18.03,depth-.001,depth+.481,timber)
    if(i!==3)b.prism('solid',side,a-.041,c+.041,14.61,14.718,depth-.01,depth+.122,lead)
    for(const j of i===1?[0,1]:[0]){
      const center=(a+c)/2,y=j?12.817:15.744,w=i%2?.485:.363,h=j?.908:1.033
      const x=center-w,z=center+w,d=depth+.039
      b.prism('solid',side,x-.06,z+.06,y-.044,y+h+.079,depth-.1,d,timber)
      b.panel('solid',side,x,z,y,y+h,d+.004,glass)
      for(const X of [x,center,z])b.prism('solid',side,X-.029,X+.029,y,y+h,d+.003,d+.078,sill)
      for(const Y of [y,y+h*.532,y+h])b.prism('solid',side,x-.028,z+.028,Y-.027,Y+.027,d+.009,d+.07,sill)
      b.prism('solid',side,x-.088,z+.085,y-.086,y-.029,d-.063,d+.135,plaster)
    }
  }
  // The hip caps extend a further 71 mm above the apex substrate.
  const p=[-62.838,19.698,-173.444]
  const rim=[f(-.166,18.018,-.027),f(5.067,18.018,-.027),f(5.067,18.018,-4.047),f(-.166,18.018,-4.047)]
  for(let i=0;i<4;i++){
    const a=rim[i],c=rim[(i+1)%4]
    tiles(b,'old',[a,c,p])
    caps(b,a,p,.086)
    b.line('solid',a,c,.076,7,timber)
    b.face('solid',a,c,lerp(rim[0],rim[2],.5),null,shadow)
  }
}

function oldRoof(b,s){
  if(s.id==='77645'){
    const p=anchor(-93.15,15.26,-150.95),q=anchor(-81.65,15.26,-157.40),r=anchor(-66.45,15.26,-169.85)
    caps(b,p,q)
    caps(b,q,r)
    caps(b,r,anchor(-65.35,15.21,-171.95))
    caps(b,anchor(-63.1,15.11,-176.25),anchor(-60.2,14.98,-181.8))
    caps(b,anchor(-98.45,12.31,-152.7),p)
    caps(b,anchor(-94.45,12.39,-145.15),p)
    timberTower(b)
    roofLights(b)
  }else{
    const p=anchor(-59.2,14.98,-183.7)
    caps(b,anchor(-60.2,14.98,-181.8),p)
    caps(b,anchor(-61.1,12.24,-189.15),p)
    caps(b,anchor(-53.9,12.33,-185.35),p)
    caps(b,anchor(-77.55,13.87,-198.6),anchor(-61.3,13.87,-182.9))
  }
  for(const k of new Set(s.eaves)){
    if(k==='T'||k[0]==='V')continue
    const f=axes[k]
    for(const u of dormers[k]||[])shed(b,f,u,k)
    gutter(b,f,0,f.w,9.429,.066,.086)
  }
}

export function roof(b,s){
  const house=s.id==='76402'
  for(const pts of s.slopes){
    if(s.id==='77645'&&courtFace(pts))continue
    tiles(b,house?'house':'old',pts)
  }
  if(!house){
    breaks(b,s)
    rolls(b,s)
  }
  if(house)houseRoof(b,s)
  else oldRoof(b,s)
}
