import {mix,lerp,TAU} from '../vitus/mesh.js'
import {world,segment,plate,round} from './frame.js'
import {finial} from './crown.js'

const foot=[[-1.211,9.23],[-1.22,10.651],[-.125,11.702],[1.397,11.691],[2.491,10.654],[2.503,9.25]]
const eave=[[-1.404,9.16],[-1.32,10.83],[-.16,11.93],[1.46,11.90],[2.60,10.73],[2.685,9.21]]

function base(b){
  // The arms project beyond the narrow support. The IPR outline at
  // pavement level follows the roof, so the rendered support tapers
  // back inwards beneath the window instead of sealing the corners.
  b.prism('limestone',world,-.016,1.268,7.332,13.365,9.178,10.654,.784)
  plate(b,'support',world,-.018,1.27,7.362,13.353,10.669,1.134)
  for(const x of [-.015,1.266]){
    const [X,,Z]=world(x,0,10.634)
    b.lathe('limestone',X,0,Z,[[7.392,.116],[7.587,.116],[7.69,.093],[13.086,.091],
      [13.154,.128],[13.287,.128],[13.376,.01]],8,.849)
  }
  b.prism('limestone',world,-.116,1.382,13.194,13.341,9.147,10.921,.92)
  const front=[[-.089,9.239],[-.079,10.038],[-.026,10.921],[1.308,10.931],[1.365,10.053],[1.375,9.247]]
  for(let i=0;i<5;i++){
    const f=segment(foot[i],foot[i+1])
    const p=segment(front[i],front[i+1])
    const frame=(x,y,d)=>{
      const t=Math.min(1,Math.max(0,(y-13.286)/1.284))
      return lerp(p(x*p.w,y,d),f(x*f.w,y,d),t)
    }
    if(i===2)plate(b,'arms',frame,0,1,13.302,14.576,(x,y)=>.08*round((y-14.203)/.446),1.08,22,19)
    else{
      const key=['block','leftCap','arms','rightCap','rightWing'][i]
      plate(b,key,frame,0,1,13.287,14.581,(x,y)=>.115*round((y-14.021)/.477),1.036,7,8)
    }
    plate(b,'cherub',f,0,f.w,14.572,15.21,(x,y)=>.034+.076*round((y-14.98)/.138),1.043,14,8)
  }
  b.prism('shadow',world,-.027,1.322,13.254,13.326,9.192,10.834,.43)
}

function oriel(b){
  base(b)
  for(let i=0;i<5;i++){
    const f=segment(foot[i],foot[i+1])
    const l=f.w
    const relief=(x,y,t)=>{
      const end=Math.min(x,l-x)
      const mid=Math.abs(x-l/2)
      let d=.024+.085*round(end/.096)
      if(y>17.15&&y<22.47){
        const r=Math.hypot(mid+.284,Math.max(0,y-20.815)*.653)
        if(r<.728&&y<21.96)d-=.069
        d+=.067*round((r-.735)/.051)
        d+=.061*round((r-.829)/.046)
        if(y<21.088)d+=.115*round(mid/.046)
      }
      const h=23.309-2.24*mid
      d+=.071*round((y-h)/.089)
      d+=.062*round((y-17.163)/.114)+.067*round((y-15.371)/.088)
      if(y>17.23&&y<18.88)d+=.136*round(end/.216)*round((y-18.055)/.841)
      if(y<17.17)d+=.081*round(Math.hypot((t-.5)/.21,(y-16.364)/.375))
      return d
    }
    plate(b,'bay'+i,f,0,l,14.61,24.61,relief,1.039,i===2?31:20,94)
    for(const y of [15.167,15.341,17.116,24.447])b.line('limestone',f(0,y,.088),f(l,y,.088),.034,5,.956)
    b.rail('sand',[f(.163,21.276,.087),f(l/2,23.354,.087),f(l-.163,21.276,.087)],.021,5,.817)
    for(const x of [0,l]){
      b.line('sand',f(x,18.84,.11),f(x,24.418,.111),.022,5,.803)
    }
    const end=segment(eave[i],eave[i+1])
    b.face('limestone',f(0,24.453,.041),f(l,24.453,.041),end(end.w,24.679),end(0,24.679),1.05)
  }
}

function hip(b){
  // IPR ridge stations with D=4.45 m against the body of the tower.
  // Principal pitch runs down to D=9.47 m. The southern and northern
  // hips have different spans because the chapel is off centre.
  const a=world(-5.067,24.837,9.49),c=world(4.467,24.837,9.49)
  const p=world(-1.372,30.644,4.413),q=world(1.363,30.644,4.413)
  const l=world(-5.067,24.837,4.413),r=world(4.467,24.837,4.413)
  b.face('slate',a,c,q,p,.989,[[0,0],[3.552,0],[2.396,2.16],[1.382,2.16]])
  for(const [A,B,C]of [[a,l,p],[c,r,q]]){
    b.face('slate',A,B,C,null,.891,[[0,0],[1.896,0],[1.896,1.871]])
    b.line('bronze',A,C,.055,7,.89)
    b.line('bronze',A,B,.076,7,.88)
    b.face('limestone',A,B,[B[0],24.13,B[2]],[A[0],24.13,A[2]],.87)
  }
  b.face('limestone',l,r,q,p,.789)
  b.line('bronze',a,c,.061,7,.868)
  b.face('limestone',a,c,[c[0],24.614,c[2]],[a[0],24.614,a[2]],.895)
}
function fleche(b){
  const top=[.608,9.998]
  const levels=[[24.652,1],[24.939,.912],[25.493,.797],[32.925,.061]]
  const poly=[...eave,[2.011,8.589],[.704,8.149],[-.81,8.562]]
  function pt(i,j){
    const [h,m]=levels[j]
    const [u,d]=lerp(top,poly[i%poly.length],m)
    return world(u,h,d)
  }
  for(let i=0;i<poly.length;i++){
    for(let j=0;j<levels.length-1;j++){
      const l=segment(poly[i],poly[(i+1)%poly.length]).w/2.69
      const cu=t=>(levels[t][0]-24.652)/3.566
      b.face('slate',pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1),.923,
        [[0,cu(j)],[l,cu(j)],[l,cu(j+1)],[0,cu(j+1)]])
    }
    b.rail('bronze',levels.map((_,j)=>pt(i,j)),.028,5,.77)
    b.line('bronze',pt(i,0),pt(i+1,0),.064,6,.84)
  }
  finial(b,top[0],top[1],34.974)
}

function flanks(b){
  const f=segment([-4.982,9.225],[4.38,9.311])
  function trim(x,y){
    const r=Math.min(Math.abs(x-.48),Math.abs(x-1.574),Math.abs(x-3.245),Math.abs(x-7.897))
    const window=Math.min(Math.abs(x-2.865),Math.abs(x-7.994))
    const arch=Math.hypot(window+.184,Math.max(0,y-19.726)*.617)
    let d=.022
    if(y>15.04&&y<20.986)d+=.082*round((arch-.936)/.097)
    if(y>15.301&&y<20.906)d+=.13*round(r/.173)
    if(y>22.311&&y<24.508)d+=.072*round(Math.cos(x*3.17))
    d+=.107*round((y-15.224)/.116)+.074*round((y-22.217)/.072)
    d+=.171*round((y-13.806)/.226)
    return d
  }
  plate(b,'chapel',f,0,f.w,7.335,24.968,trim,1.097,73,97)
  b.prism('limestone',f,0,f.w,7.328,24.698,-.285,.009,.729)
  // The reticulated stone band continues below the projecting returns.
  for(const [lo,hi]of [[0,3.628],[7.414,f.w]]){
    b.prism('bronze',f,lo,hi,13.666,13.741,.017,.251,.711)
    b.face('iron',f(lo,13.709,.25),f(hi,13.709,.25),f(hi,14.149,.04),f(lo,14.149,.04),.947)
    b.line('sand',f(lo,15.045,.125),f(hi,15.045,.125),.035,5,.784)
  }

  // The red range is the surviving end wall of the north wing. Its
  // projecting quoins, hood mould and jambs follow G62's converging grid.
  const r=segment([4.366,9.341],[12.098,9.461])
  function range(x,y,s,t){
    const p=s*338,q=(1-t)*1091
    let z=.067
    for(const h of [37,315,596,834])z+=.117*round((q-h)/6.31)
    const piers=q<339?[50,301]:[37,281]
    for(const h of piers){
      z+=.145*round((p-h)/19.36)
      z+=.076*round((p-h)/8.14)
    }
    const m=Math.abs(p-179)
    if(q>611){
      const arch=q<829?Math.hypot(Math.abs(m-34.1)+7,Math.max(0,695-q)*.571):
        Math.hypot(m+24,Math.max(0,961-q)*.569)
      z+=.098*round((arch-(q<829?38:91))/7.121)
    }else if(q>97&&m<94){
      z+=.085*round((m-82)/9.74)
      if(m<69&&q<573)z-=.046
    }
    return z
  }
  plate(b,'red',r,0,r.w,7.382,29.546,range,1.021,59,118)
  b.prism('limestone',r,0,r.w,7.339,29.416,-.297,.011,.642)
  b.prism('bronze',r,-.089,r.w+.031,29.462,29.561,-.123,.29,.965)
  for(const x of [1.084,6.736]){
    b.line('limestone',r(x,22.774,.227),r(x,26.186,.227),.063,6,1.049)
  }
}

export function chapel(b){
  flanks(b)
  northReturn(b)
  oriel(b)
  hip(b)
  fleche(b)
}

// North wall of the surviving red range. G62 and the orthogonal IPR
// sample agree on the stepped reveal, two tall recesses and third slit.
function northReturn(b){
  const f=segment([12.119,9.458],[12.489,-.17])
  b.prism('limestone',f,0,f.w,7.349,28.117,-.424,-.201,.989)
  const surface=(x,y,u,v)=>{
    const p=u*342,q=(1-v)*745
    let z=.09
    if(p<52)z+=.184
    if(p<75&&p>32)z+=.218*round((p-54)/17.4)
    for(const [l,c,a,h] of [[210,260,89,198],[210,260,282,392],[217,257,481,550],[77,129,469,563]]){
      if(p<l||p>c||q<a||q>h)continue
      z-=.211*Math.min(1,(p-l)/7,(c-p)/6,(q-a)/4,(h-q)/5)
    }
    if(p>81){
      z+=.041*round((q-210)/6)
      z+=.068*round((q-393)/6)
      z+=.06*round((q-607)/6)
    }
    return z
  }
  plate(b,'return',f,0,f.w,7.417,28.024,surface,1.006,54,75)
  plate(b,'cheek',f,-.11,1.27,27.987,29.48,.212,.891)
  b.prism('limestone',f,-.073,1.326,27.879,29.454,-.649,.204,.861)
  b.prism('bronze',f,1.28,f.w,27.885,27.987,-.017,.185,.787)
  b.prism('bronze',f,-.129,1.36,29.451,29.544,-.663,.298,.962)
  for(const [lo,hi]of [[17.18,17.267],[22.531,22.615]]){
    b.prism('sand',f,5.921,7.272,lo,hi,.016,.165,.854)
  }
  b.line('bronze',f(9.494,13.396,.125),f(9.494,27.94,.125),.057,6,.892)
}
