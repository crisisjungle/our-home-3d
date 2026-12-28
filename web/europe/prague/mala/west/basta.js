import {frame,mix,lerp} from '../../vitus/mesh.js'
import {top,main,piers} from './profile.js'
import {mint,relief,slot,patch} from './relief.js'

const uv=(u,h)=>slot('basta',(u+.31)/9.43,(31.52-h)/14.61)
const projection=.185
const centre=4.486
const cap=31.191
const pairs=[[.736,3.19,2],[4.995,8.536,3]]

function mouldings(b,F,a,c,y,round){
  const mid=(a+c)/2,half=(c-a)/2+.273
  const u=s=>mid+half*(s*2-1)
  const h=s=>y+(round?.653*(1-(s*2-1)**2):.341*Math.max(0,1-Math.abs(s*2-1)*1.394))
  for(const [z,k,d] of [[0,.105,.118],[.117,.04,.189]]){
    const height=(s,t)=>h(s)+z+k*t
    b.grid('westParts',12,1,(s,t)=>F(u(s),height(s,t),projection+d),
      (s,t)=>uv(u(s),height(s,t)),.992)
    b.grid('sandgold',12,1,(s,t)=>F(u(s),height(s,0),projection+d*t),null,.749)
    b.grid('sandgold',12,1,(s,t)=>F(u(s),height(s,1),projection+d*t),null,1.089)
  }
}

function upper(b){
  const r=relief(b,'westParts',top,uv,projection),w=top.w
  const low=17.374
  b.prism('plaster',top,0,w,16.217,16.945,-.11,projection,.792)
  r.panel(0,w,16.941,low)
  r.windows(0,w,low,19.623,pairs,.139)
  r.panel(0,w,19.623,22.012)
  r.windows(0,w,22.012,23.98,pairs,.139)
  r.panel(0,w,23.98,26.298)
  for(const [a,c] of pairs){
    mouldings(b,top,a,c,20.268,false)
    mouldings(b,top,a,c,24.286,true)
    for(const u of [a-.109,c+.11]){
      for(const [l,h] of [[low,19.789],[22,24.187]]){
        b.prism('sandgold',top,u-.04,u+.04,l,h,.183,.252,1.067)
      }
    }
  }
  for(const [l,h,d] of [[17.238,17.355,.082],[20.89,21.04,.187],[21.867,22.01,.158],
      [25.214,25.47,.093],[25.47,25.646,.225],[25.66,26.19,.32],[26.19,26.316,.492]]){
    r.plate(0,w,l,h,d)
  }
  b.line('tile',top(0,26.318,.632),top(w,26.318,.632),.064,6,.769)
  for(let i=0;i<14;i++){
    const y=16.98+i*.584
    b.prism('sandgold',top,0,.426,y,y+.565,.143,.222,1.126)
  }
  // The two short attic windows are under the triangular upper cornice.
  r.panel(1.068,7.998,26.298,27.036)
  r.windows(1.068,7.998,27.036,28.16,[[1.575,3.02,2],[6.13,7.568,2]],.108)
  r.panel(1.068,7.998,28.16,29.464)
  for(const [a,c] of [[1.068,1.432],[7.629,7.998]]){
    r.plate(a,c,26.397,28.897,.112)
  }
  for(const sign of [-1,1]){
    const U=centre+sign*3.408
    const u=s=>U+s*sign*1.054,h=s=>27.126+1.514*(1-Math.sqrt(1-(1-s)**2))
    b.grid('westParts',16,2,(s,t)=>top(u(s),mix(26.265,h(s),t),projection-.024),
      (s,t)=>uv(u(.268+.728*s),mix(26.265,h(s),t)),.96)
    b.grid('plaster',16,1,(s,t)=>top(u(s),h(s),mix(-.231,.17,t)),null,.934)
    b.grid('plaster',16,2,(s,t)=>top(u(s),mix(26.265,h(s),t),-.231),null,.91)
    b.prism('sandgold',top,Math.min(u(0),u(1)),Math.max(u(0),u(1)),27.051,27.157,.09,.222,.94)
    const x=s=>centre+sign*s*4.005,y=s=>cap-1.503*s
    b.grid('westParts',9,3,(s,t)=>top(x(s),mix(29.458,y(s),t),projection+.072),
      (s,t)=>uv(x(s),mix(29.458,y(s),t)))
    b.grid('plaster',9,2,(s,t)=>top(x(s),mix(29.45,y(s),t),-.221),null,.926)
    b.grid('tile',9,1,(s,t)=>top(x(s),y(s),mix(-.233,.404,t)),null,.84)
    b.line('sandgold',top(x(0),y(0)-.089,.353),top(x(1),y(1)-.089,.353),.104,7,1.065)
    b.line('tile',top(x(0),y(0),.407),top(x(1),y(1),.407),.06,6,.936)
  }
  b.prism('plaster',top,1.07,8.012,26.286,29.462,-.232,.012,.871)
  r.plate(.643,8.32,28.956,29.149,.144)
  r.plate(.559,8.384,29.149,29.532,.217)
  b.prism('sandgold',top,.518,8.403,29.334,29.5,-.213,.123,.871)
}

// The return in B0 is in the green colour scheme. The three outlines
// are blind. The two on the opposite return in T43 are glazed.
function returns(b){
  const L=frame([-526.1,-232.9],[-526,-236])
  const R=frame([-517.2,-235.5],[-517.4,-232.05])
  b.prism('stucco',L,-.419,L.w+.059,16.364,32.665,-.482,.083,.911)
  for(const [lo,hi] of [[17.338,19.672],[22.694,24.85],[26.175,28.196]]){
    b.prism('stucco',L,.546,1.872,lo,hi,.082,.101,.762)
    for(const u of [.494,1.932])b.prism('stucco',L,u-.057,u+.057,lo,hi,.05,.167,mint)
    b.prism('stucco',L,.406,2.022,hi,hi+.162,.053,.231,mint)
  }
  for(const y of [17.298,21.996,26.037,28.836,32.361]){
    b.prism('stucco',L,-.326,L.w,y,y+.122,.059,.232,mint)
  }
  b.prism('plaster',R,-.276,R.w+.156,16.027,26.266,-.138,.015,1.004)
  b.panel('vault',R,-.562,R.w,15.802,16.35,-.026,.231)
  for(const [lo,hi] of [[17.385,19.64],[21.974,23.921]]){
    const a=.626,c=2.938
    b.grid('westParts',3,3,(s,t)=>R(mix(a,c,s),mix(lo,hi,t),.033),
      (s,t)=>uv(mix(.735,3.19,s),mix(22.012,23.98,t)),.857)
    for(const u of [a,(a+c)*.5,c]){
      b.prism('sash',R,u-.036,u+.036,lo,hi,.023,.105,.933)
    }
    for(const u of [a-.122,c+.122]){
      b.prism('sandgold',R,u-.063,u+.063,lo,hi+.202,.008,.144,.995)
    }
    b.prism('sash',R,a,c,hi-.71,hi-.652,.033,.089,.923)
    b.prism('sandgold',R,a-.118,c+.118,lo-.127,lo,.003,.184,.963)
    b.prism('sandgold',R,a-.155,c+.156,hi+.223,hi+.358,.003,.227,1.039)
  }
  for(const y of [17.218,20.921,21.849,25.526,25.815,26.109]){
    b.prism('sandgold',R,-.239,R.w,y,y+.166,-.04,.214,1.018)
  }
  // The last short return is in front of the original windowless IPR
  // sliver. It is visible from below as well as from the terrace.
  const C=frame([-517.404,-232.058],[-517.45,-230.85])
  b.prism('plaster',C,-.086,C.w,10.754,26.427,-.149,.099,.912)
  for(const y of [17.231,20.922,21.852,25.528,25.817,26.111]){
    b.prism('sandgold',C,-.093,C.w,y,y+.173,-.051,.175,.964)
  }
  b.rail('oxide',[R(R.w,26.459,.189),R(R.w,17.349,.189),R(R.w+.292,16.912,.17),
    R(R.w+.292,11.191,.17)],.061,7,.711)
}

export const balcony=frame(piers[7][6],piers[9][1])
function parapet(b){
  const F=balcony
  const slab=(s,t,h)=>lerp(F(s*F.w,h),top(.847+(top.w-.847)*s,h),t)
  b.grid('ashlar',12,6,(s,t)=>slab(s,t,16.385),null,.672)
  b.grid('vault',12,6,(s,t)=>slab(s,t,16.158),null,.204)
  b.prism('ashlar',F,-.15,F.w+.016,16.239,16.374,-.426,.116,.842)
  patch(b,'baluster',F,-.152,F.w,16.268,16.418,.121,.846)
  // B0, B14 and B16 place the centre joint of the cap at 17.54 m.
  // The cap projects past the stones below it.
  b.prism('stucco',F,-.137,F.w,17.316,17.492,-.384,.174,.853)
  b.prism('iron',F,-.126,F.w,17.491,17.541,-.434,.236,1.024)
  for(const [a,c] of [[-.18,.226],[3.273,4.313],[7.317,F.w+.062]]){
    b.prism('ashlar',F,a,c,16.373,17.395,-.421,.069,.819)
    patch(b,'baluster',F,a+.01,c-.01,16.404,17.377,.075,.811)
  }
  // B16 shows eight complete turned stones in the eastern bay, plus
  // the half balusters engaged with the square piers at either end.
  for(const [a,c] of [[.228,3.26],[4.32,7.31]]){
    for(let i=0;i<=9;i++){
      const [x,z]=F.plan(mix(a,c,i/9),-.132)
      b.lathe('plaster',x,16.366,z,[[0,.124],[.115,.124],[.124,.072],[.172,.071],
        [.23,.117],[.301,.144],[.365,.141],[.438,.092],[.45,.095],[.463,.062],
        [.547,.067],[.602,.104],[.677,.139],[.75,.119]].map(([y,r])=>[y*1.279,r]),8,.859)
    }
    for(const s of [.17,.49,.818]){
      const u=mix(a,c,s)
      b.line('oxide',F(u,16.408,.091),F(u,16.355,.526),.066,7,.671)
      b.line('iron',F(u,16.355,.523),F(u,16.349,.545),.05,7,.307)
    }
  }
  b.grid('plaster',5,1,(s,t)=>lerp(main(0,16.26+s*1.28,-1.351),F(F.w,16.26+s*1.28),t),null,.738)
}

export function basta(b){
  upper(b)
  returns(b)
  parapet(b)
}
