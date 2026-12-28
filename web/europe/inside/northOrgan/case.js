import {line,tau} from '../stone.js'
import {black,bronze,chalk,gold,shadow,stone,tip,umber,warm,wood} from './bench.js'
const {sin,cos,PI,abs}=Math

// Four fields are visible in the historical view. Both ends return
// towards the chamber, the centre pair sits considerably further back.
function balcony({slab,mould,front,boss,round}){
  for(const [y,h,w,d,c]of [[6.711,.112,7.617,11.799,stone],[6.82,.128,7.75,11.888,shadow],
    [6.939,.131,7.567,11.918,chalk],[7.047,1.158,7.512,11.699,stone],
    [8.187,.117,7.67,11.864,chalk],[8.301,.074,7.81,11.932,warm]]){
    slab(0,y,w,y+h,d,10.438,c)
  }
  for(const s of [-1,1]){
    const a=s*3.146
    for(const [y,t,w,d,c]of [[6.842,6.947,1.653,12.34,stone],[6.926,7.019,1.821,12.488,warm],
      [7.009,7.094,2.024,12.61,chalk],[7.083,8.244,1.912,12.411,stone],
      [8.238,8.314,1.985,12.599,chalk],[8.308,8.405,2.106,12.687,warm]]){
      slab(a,y,w,t,d,11.489,c)
    }
    for(const j of [0,1]){
      const x=j?a:s*1.057,w=j?1.636:1.972,d=j?12.417:11.703
      const y=j?7.659:7.627,r=j?.327:.368
      slab(x,y-.426,w,y+.426,d+.022,d-.155,warm)
      mould(x,y-.555,w+.138,y+.555,d+.027,.139,chalk)
      // A boss and opposed scrolls. The drawing resolves the four
      // main arms of each carving but cannot settle their undercuts.
      for(let n=0;n<4;n++){
        const side=n%2?1:-1,up=n<2?-1:1
        front('stone',11,5,(u,v)=>{
          const angle=2.78*u-.29,q=1.23-.26*u-.37*v
          const dx=.35+.99*sin(angle)*q+.325*u,dh=.64-.5*cos(angle)*q
          return [x+side*r*dx,y+up*r*dh,d+.014+.078*sin(PI*v)*sin(PI*u),
            .52+.46*sin(v*PI)]
        },chalk)
      }
      round('stone',x,y,.084,d+.09,[[.071,-.059,.76],[.047,.012],[.011,.031],[0,.007,.75]],chalk)
      boss('stone',x,y,d+.106,.097,.106,.072,warm)
    }
  }
}

// A turned pipe with its own tapered foot, nicked mouth and crown.
// The leading arris is flat at the aperture, rolled on all other arcs.
function rank({front,lathe,block},x,w,n,base,lip,peak,step,d){
  const gap=w/n,r=gap*.477,small=n>5
  for(let i=0;i<n;i++){
    const u=x+(i-(n-1)*.5)*gap,v=abs(i-(n-1)*.5)
    const h=lip+.0134*((n-1)*.5-v)
    const t=peak-v*step,z=d+.012*(1-v/n)
    const hue=small?0x9c9990:0xb8b4a9
    lathe('alloy',u,z,[[base,r*.226,.42],[base+.052,r*.291,.67],[h-.61*r,r*.859,.95],
      [h-.49*r,r,1.09],[h-.386*r,r*.981,.87]],10,hue)
    lathe('iron',u,z,[[h-.4*r,.95*r],[h+.45*r,.969*r]],10,0x383336)
    front('alloy',18,5,(a,b)=>{
      const q=(a-.5)*tau,core=Math.max(0,Math.cos(q)*1.71-.71)
      const y0=h+r*(.416*core-.429*(1-core))
      const y=b<.1?y0:b<.3?h+.702*r:b<.7?h+(t-h)*b:b<.9?t-.152*r:t
      const edge=cos(q+.346-.039*x)
      const sheen=.319+.212*cos(q)+1.54*Math.max(0,edge)**35+.323*Math.max(0,cos(q-.72))**14
      const fall=b<.12?.62:b>.91?.52:.99
      return [u+r*sin(q),y,z+r*(cos(q)-core*.24*(b<.3?1:0)),fall*sheen]
    },hue)
    lathe('alloy',u,z,[[t-.072*r,r*1.012],[t,r*1.012],[t+.009,r*.94]],10,0xc9c6b5)
    lathe('iron',u,z,[[t+.001,r*.949],[t-.036,0]],10,black)
  }
  block('iron',x,lip-.111,w+.044,lip-.087,d+r+.035,d+r+.006,0x544a3c)
}

function arcade({trim,front,rib},x,y,w,h,d,t){
  // A tall recessed round head with a horizontal upper field.
  const arc=u=>[x-.5*w*cos(PI*u),y+h*sin(PI*u),d]
  front('gold',22,3,(u,v)=>{
    const [a,b]=arc(u)
    return [a,b+v*(t-b),d+.021*cos(PI*v),.86+.12*sin(PI*v)]
  },gold)
  rib('gold',line(24,arc),.036,tip)
  rib('gold',line(24,u=>{
    const [a,b]=arc(u)
    return [a,b+.066,d+.015]
  }),.018,bronze)
  trim(x,t-.017,w+.014,t+.058,d+.04,d-.221,bronze)
}

function posts({trim,lathe,front,oak,striae}){
  for(const s of [-1,1]){
    const p=s*3.363
    oak(p,8.361,.934,9.423,11.552,10.248,wood)
    for(const [b,t,w,d,c]of [[8.363,8.497,1.018,11.716,bronze],[8.512,9.161,.821,11.644,gold],
      [9.155,9.291,.964,11.744,tip],[9.267,9.449,.876,11.674,bronze],
      [9.447,9.557,.818,11.644,gold],[15.814,15.991,.873,11.701,gold]]){
      trim(p,b,w,t,d,10.761,c)
    }
    const d=11.266
    lathe('gold',p,d,[[9.533,.397],[9.596,.405],[9.624,.369],[9.645,.355],
      [9.682,.374],[9.737,.357],[9.759,.315]],28,tip)
    lathe('gold',p,d,[[15.31,.264],[15.386,.318],[15.431,.321],[15.468,.285],
      [15.557,.331],[15.72,.385],[15.79,.42],[15.829,.416]],28,gold)
    front('gold',100,3,(u,v)=>{
      const a=u*tau,reed=sin(u*20*PI)**2,r=.314-.041*v-.012*reed
      return [p+r*cos(a),9.733+v*5.597,d-r*sin(a),(.94-.39*reed)*(.58+.94*Math.max(0,-sin(a+.37))**11)]
    },gold)
    for(const [q,w]of [[.673,.298],[1.81,.24],[2.845,.156]]){
      const x=q*s
      for(const [b,t] of [[9.226,11.921],[12.242,14.938]]){
        trim(x,b,w,t,11.118,10.523,bronze)
        striae('gold',x,b+.071,w-.026,t-.082,11.166,6,.033,gold)
        for(const y of [b,t-.136]){
          trim(x,y,w+.052,y+.142,11.242,10.887,gold)
          trim(x,y+.011,w+.077,y+.049,11.271,10.91,tip)
        }
        trim(x,t-.196,w+.052,t-.113,11.217,10.864,bronze)
      }
      trim(x,11.89,w+.035,12.243,11.126,10.614,gold)
    }
  }
}

function casing({trim,oak,frame,front,boss,rib}){
  oak(0,8.202,7.738,17.672,10.556,10.171,umber)
  oak(0,8.374,6.41,9.143,11.123,10.207,wood)
  for(const [b,t,w,d,c]of [[8.377,8.483,6.782,11.276,bronze],[9.047,9.126,6.819,11.191,gold],
    [9.128,9.233,5.841,11.155,tip],[14.926,15.179,5.786,11.162,bronze],
    [15.12,15.278,6.428,11.224,gold],[15.257,15.423,6.594,11.31,tip],
    [15.398,15.927,7.677,11.377,bronze],[15.906,16.021,7.948,11.605,gold],
    [16.006,16.122,8.259,11.711,tip],[16.866,17.047,8.073,11.777,bronze],
    [17.044,17.204,8.137,11.847,gold],[17.18,17.594,8.294,11.953,bronze],
    [17.591,17.718,8.384,12.041,tip],[17.711,17.79,8.417,12.093,gold]]){
    trim(0,b,w,t,d,10.393,c)
  }
  oak(0,16.086,7.863,16.963,11.584,10.372)
  for(const [x,w]of [[0,1.392],[-1.987,2.251],[1.987,2.251]]){
    frame('gold',x,8.461,w,9.003,[[0,11.112],[.049,11.217],[.092,11.189],[.118,11.112,.68]],gold)
    frame('gold',x,16.206,w*1.13,16.778,[[0,11.569],[.047,11.637],[.092,11.629],[.116,11.567]],gold)
  }
  // The two breaks in the curved cornice run back towards the octagonal
  // lantern. The existing lantern and its choir-facing casing stay put.
  for(const s of [-1,1]){
    const curve=(u,d)=>[s*(1.553+2.524*u),19.646-1.413*u**1.46,d]
    front('oak',24,2,(u,v)=>{
      const [x,y]=curve(u)
      return [x,17.754+(y-17.754)*v,11.366,.953-.184*v]
    },wood)
    for(const [offset,z,r,col]of [[0,11.762,.136,gold],[-.174,11.63,.073,bronze],[-.331,11.481,.046,tip]]){
      rib('gold',line(24,u=>{
        const [x,y]=curve(u)
        return [x,y+offset,z]
      }),r,col)
    }
    front('gold',24,3,(u,v)=>{
      const [x,h]=curve(u)
      return [x,h-.404*v,11.844-.516*v,.831+.169*cos(v*tau)]
    },gold)
    front('oak',24,2,(u,v)=>{
      const [x,h]=curve(u)
      return [x,h-.091*v,11.845-1.901*v,.68]
    },umber)
    for(const u of [0,1]){
      const [x,h]=curve(u)
      oak(x,17.632,.14,h,11.422,10.112,bronze)
    }
    boss('gold',s*1.563,19.473,11.69,.242,.217,.152,bronze)
    rib('gold',line(29,q=>{
      const r=.051+.168*q
      return [s*(1.563+r*cos(q*tau*1.61)),19.473+r*sin(q*tau*1.61),11.835]
    }),.037,tip)
  }
}

export function northCase(work){
  balcony(work)
  casing(work)
  posts(work)
  const {trim,oak}=work
  rank(work,0,1.027,5,9.223,9.844,14.363,.237,10.976)
  for(const s of [-1,1]){
    const wide=s*2.377,narrow=s*1.251
    rank(work,wide,.793,5,9.234,9.82,13.201,.326,10.995)
    rank(work,narrow,.806,9,9.786,10.228,11.526,.172,11.039)
    rank(work,narrow,.806,9,12.894,13.466,14.616,.171,11.031)
    arcade(work,narrow,11.401,.901,.342,11.207,11.959)
    arcade(work,narrow,14.256,.897,.481,11.205,14.942)
    arcade(work,wide,14.241,.921,.386,11.186,14.952)
    oak(narrow,9.171,.931,9.833,11.128,10.496)
    trim(narrow,9.252,.916,9.636,11.172,10.68,gold)
    trim(narrow,9.697,.944,9.811,11.236,10.73,tip)
    trim(narrow,11.904,1.298,12.852,11.17,10.578,bronze)
    trim(narrow,11.948,1.473,12.048,11.241,10.769,gold)
    trim(narrow,12.712,1.316,12.92,11.222,10.679,gold)
  }
  arcade(work,0,14.197,1.079,.58,11.229,14.932)
}
