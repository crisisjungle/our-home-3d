import {mix,lerp} from '../../vitus/mesh.js'
import {rear,main} from './profile.js'
import {slot,patch} from './relief.js'

// The sill and jamb positions from KR 100025205305 step down the hill.
// Widths in the adjoining lower, two-bay wing come from B16 and B14.
const entries=[
  ['sash',-560.411,-559.013,14.806,16.437,16.964],
  ['gate',-556.363,-554.292,13.647,15.869,16.852],
  ['sash',-550.042,-548.682,13.941,15.526,16.156],
  ['sash',-545.713,-544.307,13.92,15.5,16.102],
  ['arcWindow',-542.516,-541.106,14.297,15.679,16.349],
  ['arcWindow',-540.135,-538.69,14.265,15.608,16.316],
  ['gate',-534.65,-532.138,12.778,15.127,16.287],
  ['square',-529.749,-528.702,13.846,15.46,15.46],
  ['deep',-524.755,-522.837,12.913,14.217,14.896],
  ['grille',-520.436,-518.581,12.589,14.111,14.639]
]

function gate(b,a,c,lo,spring,hi){
  const center=(a+c)*.5,half=(c-a)*.5
  for(let i=0;i<13;i++){
    const theta=s=>Math.PI*(i+.018+.963*s)/13
    const arc=(s,t,d)=>rear(center-(half+t)*Math.cos(theta(s)),spring+(hi-spring+t)*Math.sin(theta(s)),d)
    const w=i%2?.324:.281
    b.grid('ashlar',2,1,(s,t)=>arc(s,w*t,.092),null,i%2?.526:.484)
    b.grid('ashlar',2,1,(s,t)=>arc(s,w,.092*t),null,.413)
    b.grid('ashlar',2,1,(s,t)=>arc(s,0,.098*t),null,.395)
  }
  for(const [u,v] of [[a-.307,a],[c,c+.307]]){
    for(let j=0;j<5;j++){
      const w=j%2?.011:.017
      b.prism('limestone',rear,u-w,v+w,mix(lo,spring,j/5),mix(lo,spring,(j+1)/5)-.011,-.01,j%2?.121:.147,.48)
    }
  }
  b.prism('timber',rear,center-.022,center+.022,lo,hi-.022,-.319,-.228,.447)
  for(const sign of [-1,1]){
    const x=center+sign*half*.518
    for(const [y,h] of [[lo+.395,.102],[spring-.172,.107]]){
      b.prism('timber',rear,x-half*.421,x+half*.421,y,y+h,-.287,-.252,.258)
    }
    // Paired diamond escutcheons, with the handles proud of the door.
    const h=lo+1.182
    b.face('iron',rear(x-.068,h,-.229),rear(x,h+.102,-.229),
      rear(x+.068,h,-.229),rear(x,h-.103,-.229),.482)
    b.line('iron',rear(x,h,-.268),rear(x,h,-.178),.029,7,.493)
    b.ring('iron',rear,x,h-.057,-.179,.047,.011,9,.541)
  }
}

// S29 through the glass and S23 from the square show the narrow
// guards behind the white sash. The two windows in Bašta instead
// have an outer diamond grille, resolved separately below.
function guard(b,a,c,lo,hi,spring,d){
  const glass=d>0
  const tint=glass?[.186,.229,.321]:.515
  const key=glass?'opal':'iron'
  const x=t=>mix(a,c,t)
  const y=t=>spring+(hi-spring)*Math.sqrt(Math.max(0,4*t*(1-t)))
  for(let j=1;j<=7;j++){
    const u=x(j/8)
    b.prism(key,rear,u-.009,u+.009,lo+.058,y(j/8)-.037,d+.005,d+.024,tint)
  }
  for(let j=1;j<=5;j++){
    const h=mix(lo,spring,j/5)
    b.prism(key,rear,a+.034,c-.034,h-.009,h+.009,d+.003,d+.022,tint)
  }
  b.rail(key,Array.from({length:15},(_,i)=>rear(x(i/14),y(i/14)-.056,d+.018)),.017,5,tint)
}

function sideArch(b,a,c){
  const mid=(a+c)*.5,h=15.106
  for(const sign of [-1,1]){
    const x=mid+sign*1.13
    b.prism('timber',rear,x-.078,x+.078,12.226,h,.001,.053,.656)
  }
  b.grid('timber',22,1,(s,t)=>rear(mid-(1.05+.16*t)*Math.cos(Math.PI*s),
    h+(1.008+.17*t)*Math.sin(Math.PI*s),.045),null,.563)
}

function barred(b,a,c,lo,hi,spring){
  for(let j=0;j<=6;j++){
    const h=spring+(hi-spring)*Math.sqrt(1-(j/3-1)**2)
    const x=mix(a,c,j/6)
    b.prism('iron',rear,x-.014,x+.014,lo,h,-.146,-.095,.461)
  }
  for(const y of [lo+.37,lo+.868,lo+1.317]){
    b.prism('iron',rear,a,c,y-.016,y+.016,-.121,-.091,.443)
  }
  // Diamond grilles, cut off at the springing of the curved transom.
  for(const sign of [-1,1])for(let i=-5;i<=5;i++){
    const m=sign*1.428,center=(a+c)*.5+i*.372
    const f=x=>m*(x-center)+(lo+spring)*.5
    const z=y=>(y-(lo+spring)*.5)/m+center
    const left=Math.max(a,z(sign<0?spring:lo)),right=Math.min(c,z(sign<0?lo:spring))
    if(left>=right)continue
    b.line('iron',rear(left,f(left),-.056),rear(right,f(right),-.056),.009,4,.451)
  }
}

function openings(b){
  let cursor=-563.785
  // White plaster in S29 receives light through the outer arch. The
  // wall above the spring line is shaded by the transverse vault.
  const lime=(s,t,[x,y])=>{
    const near=Math.max(0,Math.min(1,(y-14.82)/1.51))
    const out=.54+.46*Math.max(0,Math.min(1,(-x-525.86)/4.58))
    return [mix(1.167,.528,near),mix(1.339,.669,near),mix(1.805,.853,near)].map(q=>q*out)
  }
  function wall(a,c,y,h){
    b.panel('vault',rear,a,c,y,h,0,lime,null,Math.max(1,Math.ceil((c-a)/1.28)),7)
    if(a< -527.2&&(c<=-540.135||a>=-532.138)&&h>15.32&&y<15.18){
      b.panel('ashlar',rear,a,Math.min(c,-526.47),15.133,15.271,.016,.672)
    }
  }
  for(const [key,a,c,lo,spring,hi] of entries){
    const door=key==='gate',square=key==='square',close=key==='arcWindow'
    const sash=key==='sash'||square||close
    const depth=door?-.288:close?.144:square?.016:-.185
    const x=s=>mix(a,c,square?s:.5-.5*Math.cos(Math.PI*s))
    const y=s=>spring+(hi-spring)*Math.sin(Math.PI*s)
    const top=a< -526?17.695:16.301
    wall(cursor,a,10.884,top)
    wall(a,c,10.884,lo)
    b.grid('vault',16,3,(s,t)=>rear(x(s),mix(y(s),top,t)),null,lime)
    b.grid('vault',16,1,(s,t)=>rear(x(s),y(s),depth*t),null,.201)
    for(const u of [a,c]){
      b.grid('vault',1,2,(s,t)=>rear(u,mix(lo,spring,t),depth*s),null,close?lime:.222)
    }
    b.grid('ashlar',1,1,(s,t)=>rear(mix(a,c,s),lo,depth*t),null,.369)
    b.grid('westParts',16,4,(s,t)=>rear(x(s),mix(lo,y(s),t),depth),
      (s,t)=>slot(key,(x(s)-a)/(c-a),1-t*(y(s)-lo)/(hi-lo)),close?1.261:1.102)
    if(door)gate(b,a,c,lo,spring,hi)
    else if(sash){
      if(square)sideArch(b,a,c)
      else guard(b,a,c,lo,hi,spring,depth)
      const h=mix(lo,hi,close?.684:.637)
      for(const u of [a,(a+c)/2,c]){
        b.prism('sash',rear,u-.026,u+.026,lo,u===a||u===c?spring:hi,depth-.006,depth+.058,close?.598:.419)
      }
      b.prism('sash',rear,a,c,h-.034,h+.034,depth,depth+.064,close?.592:.417)
      b.prism('sash',rear,a-.052,c+.052,lo-.059,lo+.011,depth,Math.max(depth+.108,.074),.602)
      b.rail('sash',Array.from({length:17},(_,i)=>rear(x(i/16),y(i/16),depth+.069)),.033,5,.516)
    }else barred(b,a,c,lo,hi,spring)
    cursor=c
  }
  wall(cursor,-516.986,10.735,16.177)
  // The next wall starts at u=.91 in the frame of the four eastern
  // arches. Continue up to that return without narrowing the passage.
  b.prism('vault',main,-.107,.939,10.116,16.229,-5.582,-4.751,.277)
  b.grid('vault',4,4,(s,t)=>main(mix(-.227,1.087,s),16.022,mix(-4.923,-1.23,t)),null,.198)
  patch(b,'six',rear,-557.034,-556.851,16.514,16.658,.012,.611)
  patch(b,'eighteen',rear,-557.026,-556.86,16.296,16.438,.012,.58)
  patch(b,'tablet',rear,-557.573,-557.034,14.936,15.16,.013,.618)
}

function basement(b){
  // On the sloping cellar entry in S29 the base protrudes about 0.5 m
  // from the doorway. These are the four KR corners of that projection.
  const top=[[-537.062,14.671,-236.977],[-535.067,14.708,-236.886]]
  const slope=[[-537.062,15.101,-237.136],[-535.067,15.046,-237.017]]
  b.face('vault',top[0],top[1],slope[1],slope[0],[1.009,1.201,1.791])
  const base=[[-537.035,12.712,-236.645],[-535.135,12.704,-236.483]]
  b.face('limestone',base[0],base[1],top[1],top[0],.372)
  for(let j=0;j<=1;j++){
    const [x,y]=base[j]
    b.face('vault',base[j],rear(x,y,-.022),slope[j],top[j],.57)
  }
  const panel=(s,t,d=.018)=>{
    const p=lerp(lerp(...base,s),lerp(...top,s),t)
    p[2]+=d
    return p
  }
  // Dressed block returns follow the incline of the cellar door. The
  // right cheek, obscured in S29, repeats the left-hand stone.
  for(const s of [0,1]){
    const front=s?.888:.112
    b.grid('westParts',1,6,(u,t)=>{
      const p=panel(s,t,-.185*(1-u)+.006)
      p[0]+=(2*s-1)*.004
      return p
    },
      (u,t)=>slot('jamb',u,1-t),.972)
    b.grid('westParts',1,6,(u,t)=>panel(mix(s,front,u),t,.008),
      (u,t)=>slot('jamb',u,1-t),1.148)
    for(let j=1;j<7;j++){
      const t=j/7
      b.line('ashlar',panel(s,t,.01),panel(front,t,.011),.005,4,.281)
    }
  }
  b.grid('westParts',8,1,(u,t)=>panel(mix(.109,.892,u),mix(.892,.999,t),.012),
    (u,t)=>slot('lintel',u,1-t),1.038)
  b.grid('westParts',4,4,(s,t)=>panel(mix(.112,.888,s),.894*t),
    (s,t)=>slot('cellar',s,1-t),.867)
  for(const t of [.166,.709])for(const u of [.116,.88]){
    b.line('iron',panel(u,t,.036),panel(mix(u,.5,.509),t,.036),.018,5,1.132)
  }
  for(const [x,y,w,h,d] of [[-547.936,13.28,.647,1.062,.027],
      [-541.81,12.942,.706,1.322,.049],[-539.412,12.898,.719,1.342,.048],[-530.41,12.566,.336,.999,.019]]){
    const a=x-w,c=x+w
    const plane=(s,t,q=0)=>rear(mix(a,c,s),mix(y-.08,y+h,t),mix(.353,d,t)+q)
    b.grid('vault',2,2,(s,t)=>plane(s,t),null,[1.184,1.432,2.049])
    for(const s of [0,1]){
      const x=mix(a,c,s)
      b.face('vault',rear(x,y-.08,0),plane(s,0),plane(s,1),rear(x,y+h,0),[.945,1.16,1.653])
    }
    b.face('vault',plane(0,1),plane(1,1),rear(c,y+h,0),rear(a,y+h,0),.608)
    const slab=(s,t,q)=>plane(.5+(.5-s)*.394/(2*w),.317+t*.361,q)
    b.grid('westParts',2,2,(s,t)=>slab(s,t,.009),(s,t)=>slot('grate',s,1-t),1.154)
    for(const u of [.31,.694]){
      b.line('iron',slab(u,0,.017),slab(u,1,.017),.011,5,.53)
    }
    for(const t of [.177,.445,.746]){
      b.line('iron',slab(0,t,.017),slab(1,t,.017),.012,5,.487)
    }
  }
}

export function interior(b){
  openings(b)
  basement(b)
}
