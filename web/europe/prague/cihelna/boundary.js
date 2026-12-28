import {frame,mix,lerp} from '../vitus/mesh.js'
import {axes,local,shadow,lead,iron,timber,oak,ash,glass,sill} from './skin.js'
import {front,tracing} from './gardenLane.js'
import {courtPoint} from './court.js'
import {wallLamp} from './museum.js'
import {words} from './eastWalls.js'

const f=axes.W7
const cream=[.811,.632,.46],peach=[.741,.452,.275],clay=[.354,.105,.046]
const walnut=[.161,.057,.028],brown=[.297,.13,.072],bronze=[.228,.167,.113]
const dark=[.039,.028,.021],pale=[.595,.476,.357],ink=[.036,.03,.019]
const reverse=(u,y,d)=>wall(-u,y,-d)
const wall=(u,y,d=0)=>f(u,y,tracing(u)+d)
const floor=u=>courtPoint(...f.plan(u,tracing(u)-.183))??7.37
const lip=u=>tracing(u,2)-.047
export function boundaryTop(x,z,pad=0){
  if(x> -102.8||x< -129.74||z< -209.56||z> -171.2)return -Infinity
  const [u,v]=local(f,[x,0,z])
  if(u<10.185-pad||u>48.751+pad)return -Infinity
  const k=Math.max(10.185,Math.min(48.755,u))
  const d=tracing(k)
  const step=k>18.51&&k<27.958?.164:0
  const w=pad*(k>45?3.21:k>42?1.4:1.01)
  if(v>=d-w-step&&v<=d+.374+w)return lip(k)+.104
  return -Infinity
}
function stucco(b,a,c,y,h,depth,skin){
  const A=wall(a,y(a),depth),C=wall(c,y(c),depth),B=wall(a,h(a),depth),D=wall(c,h(c),depth)
  const coord=(u,y)=>[u,y-floor(u)]
  b.face('gardenWall',C,A,B,D,skin,[coord(c,C[1]),coord(a,A[1]),coord(a,B[1]),coord(c,D[1])])
}
function courses(b,a,c,base,top,d=.314){
  const skin=c<=25.301&&a>=21.55?peach:cream
  stucco(b,a,c,base,top,0,skin)
  b.face('render',wall(a,base(a),d),wall(c,base(c),d),wall(c,top(c),d),wall(a,top(a),d),pale)
}
function cap(b,a,c,h){
  const L=Math.hypot(c-a,tracing(c)-tracing(a))
  const m=Math.max(1,Math.round(L/.207))
  const edge=(u,v,x)=>{
    const bow=.027*Math.cos(6.283185*x)-.042*v
    return wall(u,h(u)+.086+bow,mix(-.063,.381,v))
  }
  b.face('solid',wall(a,h(a)-.012,-.036),wall(c,h(c)-.012,-.036),
    wall(c,h(c)+.025,.041),wall(a,h(a)+.025,.041),shadow)
  for(let j=0;j<m;j++){
    const tint=.61+.37*(Math.sin(137.31*a+197*j)*.5+.5)
    const g=(s,t)=>edge(mix(a,c,(s+j)/m),t,s)
    b.grid('solid',8,1,g,null,clay.map(v=>v*tint))
    for(const d of [0,1]){
      b.grid('solid',8,1,(s,v)=>{const [x,y,z]=g(s,d);return [x,y-v*.022,z]},null,clay.map(v=>v*tint*.616))
      b.grid('solid',8,1,(s,v)=>{const [x,y,z]=g(s,d?.942:.075)
        return [x,mix(y-.02,h(mix(a,c,(s+j)/m))-.024,v),z]},null,dark)
    }
  }
}
const L=29.017,R=30.805,U=29.911
const y0=9.087
const arch=x=>10.351-.255*((x-U)/.907)**2
function aperture(b){
  const count=18,nut=[.668,.558,.421]
  courses(b,L,R,()=>6.4,()=>y0)
  for(let j=0;j<count;j++){
    const a=mix(L,R,j/count),c=mix(L,R,(j+1)/count)
    courses(b,a,c,arch,lip)
    const rim=(u,d)=>wall(u,arch(u),d)
    b.face('render',rim(a,0),rim(c,0),rim(c,.315),rim(a,.315),pale)
    b.face('solid',rim(a,-.018),rim(c,-.018),wall(c,arch(c)+.062,-.018),wall(a,arch(a)+.062,-.018),nut)
    b.face('solid',wall(a,y0,.284),wall(c,y0,.284),rim(c,.284),rim(a,.284),[.095,.081,.067])
  }
  for(const u of [L,R]){
    b.face('render',wall(u,y0),wall(u,arch(u)),wall(u,arch(u),.314),wall(u,y0,.314),pale)
    b.prism('render',wall,u-.031,u+.031,y0,arch(u)+.061,-.022,.028,nut)
  }
  b.prism('render',wall,L-.104,R+.104,y0-.071,y0,-.083,.318,nut)
  for(let i=0;i<=12;i++){
    const u=mix(L+.042,R-.042,i/12)
    b.line('solid',wall(u,y0,.044),wall(u,arch(u)+.006,.044),.015,6,ash)
    if(i%3===0)b.prism('solid',wall,u-.022,u+.022,y0,arch(u),.218,.284,nut)
  }
  for(const y of [9.222,9.499,9.928]){
    b.prism('solid',wall,L,R,y-.018,y+.017,.042,.073,ash)
    for(let i=0;i<6;i++){
      const x=L+.107+.306*i
      b.prism('solid',wall,x-.022,x+.022,y-.025,y+.025,.021,.077,bronze)
    }
  }
  // Two folded panels seen through the lower bars.
  b.prism('solid',wall,L+.02,R-.02,y0+.016,9.82,.188,.193,[.42,.329,.237])
}
function fence(b){
  const ends=[10.211,21.618,25.177,28,L,R,31.565,31.584,33.35,35.17,38.094,39.408,41.653,42.78,43.58,44.819,45.327,45.599,46.011,46.906,47.566,48.753]
  const base=()=>5.821
  for(let j=0;j<ends.length-1;j++){
    const a=ends[j],c=ends[j+1]
    const points=[a,...front.map(p=>p[0]).filter(u=>u>a&&u<c),c]
    for(let i=1;i<points.length;i++){
      const A=points[i-1],C=points[i]
      if(a!==L&&a!==21.618)courses(b,A,C,base,lip)
      if(a!==21.618)cap(b,A,C,lip)
    }
  }
  aperture(b)
  for(const x of [10.211,21.618,25.177,48.753]){
    b.face('render',wall(x,5.778),wall(x,lip(x)),wall(x,lip(x),.315),wall(x,5.778,.315),pale)
  }
  const u=41.643,y=floor(u)
  b.prism('dress',wall,u-.16,u+.16,y-.133,y+.392,-.066,.032)
  b.prism('solid',wall,u-.127,u+.129,y-.021,y+.341,-.074,-.061,[.125,.103,.088])
  b.prism('solid',wall,u-.17,u+.17,y+.344,y+.402,-.091,.019,ash)
  for(const v of [u-.075,u+.075])b.line('solid',wall(v,y+.294,-.075),wall(v,y+.294,-.094),.015,7,iron)
  // Conductor on the change of angle, beside the street sign.
  const pipe=(y,d)=>wall(38.104,y,d)
  b.rail('solid',[pipe(10.232,.077),pipe(10.149,-.078),pipe(7.634,-.078),pipe(7.508,-.129)],.028,7,lead)
  for(const y of [7.811,9.712])b.prism('solid',wall,38.055,38.167,y,y+.033,-.105,.042,iron)
}
export function gardenBoundary(b){
  fence(b)
  portal(b)
  deck(b)
}

function menu(b,u,w,y,h,d,columns=3){
  const x=u-w/2,z=u+w/2
  b.prism('solid',wall,x,z,y,y+h,d,.013,walnut)
  b.prism('solid',wall,x+.037,z-.037,y+.033,y+h-.042,d-.003,d,shadow)
  b.prism('solid',wall,x-.022,z+.023,y+h-.027,y+h+.037,d-.057,.019,brown)
  for(let i=0;i<columns;i++){
    const a=mix(x,z,i/columns),s=mix(x,z,(i+1)/columns)
    const c=(i+3*columns)%2?[.563,.497,.424]:[.651,.526,.369]
    b.prism('solid',wall,a+.053,s-.053,y+.067,y+h-.062,d-.012,d,c)
    for(const u of [a+.01,s-.02])b.prism('solid',wall,u-.012,u+.013,y,y+h,d-.035,d+.01,brown)
    for(let j=0;j<12;j++){
      const v=y+.128+(h-.221)*j/12
      // The lettering is unresolved. Retain columns and line weights.
      b.prism('solid',wall,a+.073,s-.105-(j%3)*.011,v,v+(j%4?.009:.018),d-.015,d-.011,j%4?ash:walnut)
    }
  }
}
function panelDoor(b,a,c){
  b.prism('solid',wall,a,c,6.927,10.079,.449,.493,timber)
  b.prism('solid',wall,a+.016,c-.015,7.211,10.019,.404,.452,brown)
  for(let i=0;i<2;i++)for(const [y,h]of [[7.328,.573],[8.093,1.141],[9.419,.458]]){
    const v=mix(a,c,(i+.5)/2),w=(c-a)/4-.062
    for(const [inset,tint,d]of [[0,walnut,.39],[.023,oak,.377],[.054,brown,.362]]){
      b.prism('solid',wall,v-w+inset,v+w-inset,y+inset,y+h-inset,d,d+.023,tint)
    }
  }
  const u=mix(a,c,.644)
  b.prism('solid',wall,u-.133,u+.132,8.031,9.32,.302,.358,iron)
  b.prism('solid',wall,u-.095,u+.096,8.086,9.199,.294,.303,ash)
  for(let j=0;j<9;j++){
    const y=8.167+j*.117
    b.prism('solid',wall,u-.078,u+.071,y,y+.017,.288,.297,pale)
  }
  b.line('solid',wall(u,9.392,.341),wall(u,9.392,.27),.052,9,bronze)
}
function portal(b){
  const x=23.421,L=21.86,R=24.982
  for(const [u,s]of [[21.608,L],[R,25.186]]){
    b.prism('render',wall,u,s,6.742,10.729,-.028,.598,peach)
    b.prism('solid',wall,u-.018,s+.019,10.634,10.747,-.09,.654,ash)
  }
  for(const a of [L,R])b.prism('solid',wall,a-.12,a+.122,7.044,10.163,.312,.579,walnut)
  panelDoor(b,L+.109,x-.006)
  panelDoor(b,x+.006,R-.106)
  b.prism('solid',wall,L-.027,R+.024,10.035,10.184,.227,.558,timber)
  b.prism('solid',wall,L,R,10.176,10.769,.181,.429,[.679,.364,.131])
  b.prism('solid',wall,L-.036,R+.035,10.721,10.778,.136,.458,walnut)
  words(b,reverse,18,-x,10.568,-.174,2.264,.221)
  words(b,reverse,19,-x,10.319,-.174,2.121,.237)
  for(const u of [22.633,23.413,24.246]){
    const arch=(v)=>wall(u,10.788+.226*Math.sin(v*2.876),.204-.482*v)
    for(let j=0;j<9;j++)b.line('solid',arch(j/9),arch((j+1)/9),.013,5,dark)
    const [a,,c]=arch(1)
    b.lathe('solid',a,10.769,c,[[0,.088],[.058,.064],[.091,.022]],7,dark)
    b.post('lamp',a,c,.062,10.751,10.772,7,pale)
  }
  menu(b,26.88,1.472,8.262,1.258,-.149)
  menu(b,20.477,1.724,8.209,1.314,-.139)
  menu(b,28.423,.522,8.857,.752,-.048,1)
  for(const u of [26.867,23.442]){
    const v=u===26.867?10.019:10.826
    for(let i=0;i<3;i++){
      const c=u+.551*i
      const s=t=>wall(c+.526*t,v+.179*Math.sin(t*3.142),.066)
      for(let j=0;j<8;j++)b.line('solid',s(j/8),s((j+1)/8),.011,5,iron)
    }
  }
  b.prism('solid',wall,26.217,27.462,9.53,10.456,-.101,.023,walnut)
  b.prism('solid',wall,26.28,27.418,9.61,10.386,-.114,-.099,shadow)
  const dial=t=>wall(26.856+.443*Math.cos(t),10.239+.187*Math.sin(t),-.119)
  for(let i=0;i<22;i++){
    const a=dial(i*Math.PI/11),c=dial((i+1)*Math.PI/11)
    b.face('solid',a,c,wall(26.856,10.239,-.12),null,[.774,.481,.124])
    b.line('solid',a,c,.017,5,bronze)
  }
  words(b,reverse,19,-26.856,10.205,.126,.877,.151)
  wallLamp(b,reverse,-21.351,9.977,.024)
}

const bottle=[.029,.131,.074],sunflower=[.818,.527,.078]
const back=[.108,.072,.054]
function yellow(b,z,r){
  // Two squares, successive masts along the railing. Both share a
  // valley. The positions of their feet are concealed behind the parapet.
  const u=29.711,h=14.249
  const hubs=[f(u,12.558,z),f(u,h-.214,z)]
  const [x,,v]=hubs[0]
  b.post('solid',x,v,.048,10.595,h+.06,9,timber)
  const corners=[[-2.243,-r],[2.243,-r],[2.243,r],[-2.243,r]]
  const at=([s,t],y)=>f(u+s,y,z+t)
  for(let i=0;i<4;i++){
    const a=corners[i],c=corners[(i+1)%4]
    const wing=(s,t)=>{
      const [l,d]=lerp(a,c,s),slack=.099*Math.sin(Math.PI*s)*Math.sin(Math.PI*t*.69)
      return f(u+l*t,h-.716*t-slack,z+d*t)
    }
    b.grid('cloth',8,5,(s,t)=>wing(s,.013+.987*t),null,sunflower)
    for(const t of [0,.5]){
      const tip=wing(t,1);tip[1]-=.041
      const [l,y,d]=wing(t,.613)
      b.line('solid',hubs[1],tip,.017,6,timber)
      b.line('solid',hubs[0],[l,y-.136,d],.014,5,timber)
      b.line('solid',[l,y-.136,d],tip,.015,5,timber)
    }
    b.grid('cloth',8,1,(s,t)=>{const [l,y,d]=wing(s,1);return [l,y-.051*t,d]},null,[.86,.756,.532])
    b.line('solid',at(a,13.365),at(c,13.365),.009,4,iron)
  }
}
function rail(b,g,a,c,z,boxes){
  const n=Math.round((c-a)/.129)
  for(let j=0;j<=n;j++){
    const u=mix(a,c,j/n)
    b.prism('solid',g,u-.009,u+.009,10.667,11.726,z-.012,z+.012,iron)
  }
  for(const y of [10.832,11.439,11.69]){
    b.prism('solid',g,a,c,y,y+.025,z-.016,z+.016,iron)
  }
  b.prism('joinery',g,a-.028,c+.028,11.683,11.768,z-.063,z+.065,walnut)
  const m=Math.ceil((c-a)/1.648)
  for(let j=0;j<=m;j++){
    const u=mix(a,c,j/m),[x,,v]=g(u,11.74,z)
    b.prism('joinery',g,u-.042,u+.043,10.561,11.779,z-.033,z+.034,timber)
    b.lathe('solid',x,11.738,v,[[0,.058],[.047,.038],[.066,.031],[.105,.027],[.123,.048],[.154,.036],[.175,.01]],8,bronze)
    b.lathe('lamp',x,11.91,v,[[0,.037],[.083,.06]],5,pale)
    b.lathe('solid',x,11.993,v,[[0,.074],[.016,.075],[.041,.026],[.071,.005]],7,dark)
  }
  for(const i of boxes){
    b.prism('solid',g,i-.403,i+.402,11.314,11.491,z+.026,z+.182,dark)
    b.prism('solid',g,i-.412,i+.411,11.481,11.507,z+.016,z+.191,lead)
    for(let j=0;j<12;j++){
      const v=i-.352+j*.064,y=11.54+Math.cos(11*v)*.051
      const tip=g(v,y+.064,z+.148),p=g(v,11.443,z+.107)
      b.line('solid',p,tip,.026,5,j%3?[.077,.149,.023]:[.136,.198,.03])
      for(const k of [-1,1])b.face('solid',tip,g(v+.063*k,y+.031,z+.21),g(v+.076*k,y-.015,z+.22),
        g(v+.023*k,y-.034,z+.136),[.098,.196,.039])
      if(j%3===0)b.line('solid',tip,g(v+.018,y+.101,z+.167),.031,5,j%2?[.646,.027,.013]:[.76,.58,.388])
    }
  }
}
function deck(b){
  const wide=frame(f.plan(32.435,6.726),f.plan(32.435,14.809))
  const near=frame(f.plan(32.435,6.726),f.plan(25.69,6.726))
  const side=frame(f.plan(25.69,14.809),f.plan(25.69,6.726))
  b.prism('render',f,25.666,32.51,6.967,10.463,6.868,15.428,cream)
  b.prism('joinery',f,25.57,32.522,10.483,10.631,6.757,15.599,walnut)
  b.prism('solid',f,25.541,32.533,10.613,10.724,6.668,15.537,ash)
  for(let i=0;i<45;i++){
    const u=25.562+.1546*i
    b.prism('joinery',f,u,u+.149,10.718,10.742,6.711,15.512,timber)
  }
  // The span over the barred window and the two returns are separate
  // elements. Lamps and flower boxes repeat between larger piers.
  rail(b,near,0,near.w,0,[.497,1.591,4.42,5.415,6.25])
  rail(b,wide,0,wide.w,0,[.547,1.383,3.114,4.055,6.025,7.315])
  rail(b,side,0,side.w,0,[])
  b.prism('solid',near,2.042,4.021,11.146,11.619,.022,.113,bottle)
  b.prism('solid',wide,1.658,3.473,11.09,11.446,.038,.125,[.611,.379,.152])
  words(b,wide,20,2.567,11.28,.132,1.775,.271)
  yellow(b,9.256,1.97)
  yellow(b,13.237,1.97)
  const wire=t=>f(31.907,13.391-.261*Math.sin(3.14159*t),7.316+7.58*t)
  for(let j=0;j<15;j++){
    const a=wire(j/15),c=wire((j+1)/15)
    b.line('solid',a,c,.007,4,iron)
    const [x,y,z]=a
    b.post('solid',x,z,.014,y-.053,y,5,walnut)
    b.lathe('lamp',x,y-.107,z,[[0,.014],[.023,.037],[.056,.018]],7,[.603,.432,.234])
  }
}
export function creeper(b){
  // Traced ends of the longest pendant sprays in both outward views.
  // Individual leaves are a procedural approximation.
  let seed=7789
  const next=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const palette=[[.057,.125,.024],[.119,.178,.021],[.128,.22,.038],[.041,.093,.009],[.098,.146,.018]]
  const drop=(u,y,z,r)=>{
    const v=next()*6.283,h=.026+.021*next(),d=.023+.03*next()
    const p=(s,t,a)=>wall(u+r*s,y+t*h,z+a*r+.034*s*Math.cos(v))
    const base=p(0,1,.7),tip=p(Math.sin(v)*.464,-1.069,-d/r)
    const k=Math.floor(next()*5)
    b.face('solid',base,p(1,.424,-.18),tip,p(-1,.121,-.021),palette[k])
  }
  for(const [x,l,h,width,n]of [
    [32.815,7.991,10.925,.256,11],[32.339,8.136,11.614,.263,11],
    [31.961,9.421,11.957,.273,9],[31.258,9.051,11.908,.299,11],
    [30.719,10.156,11.819,.227,5],[28.95,9.861,11.396,.183,6],
    [28.15,10.406,11.37,.224,7],[27.482,9.712,11.349,.147,7],
    [25.521,9.31,11.34,.109,5]]){
    for(let i=0;i<n;i++){
      const u=x+width*(2*next()-1),d=-.088-.206*next()
      const low=l+next()*.6
      const at=t=>[u+.063*Math.sin(t*5+i)+.06*Math.cos(t*11+i),mix(low,h,t),d+.034*Math.sin(t*7+i)]
      const path=Array.from({length:7},(_,j)=>wall(...at(j/6)))
      b.rail('solid',path,.006,4,[.058,.097,.013])
      for(let j=0;j<(h-low)*22;j++){
        const [a,y,v]=at(next())
        drop(a+(next()-.5)*width*.79,y,v,.037+.038*next())
      }
    }
  }
  for(let i=0;i<1779;i++){
    const u=25.606+9.662*next()
    const q=Math.max(0.,Math.min(1,(u-31.35)/1.573))
    const y=10.677+.317*next()+.093*Math.cos(u*6)-q*.398
    drop(u,y,.267*next()-.099,.031+.042*next())
  }
}
