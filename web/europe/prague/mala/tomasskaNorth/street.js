import {mix} from '../../vitus/mesh.js'
import {M,P,W,axes,bays,plane,stone,lime,white,shale,iron,dark,oak,base,rgb,
  uv,span,patch,panel,block,tint,mirror,taper,band,shell} from './stone.js'
import {sash} from './windows.js'

const archStone=rgb(0x8a7361),wire=rgb(0x282927),metal=rgb(0x414745)
const ledge=rgb(0xab9c87),glass=rgb(0xa8b1ac)

// D4 shows the central arch springing inside an ogee on each side.
// The storefront in the southern bay has a broader, lower outer ring.
function gate(b,f,x,key,floor){
  const shop=key==='arch',w=shop?1.055:.687
  const rise=shop?11.036:11.204,peak=shop?11.888:11.639
  const bottom=shop?10.08:floor,recess=shop?-.296:-.324
  const edge=shop?shale:archStone
  const inner=shop?[[0,peak],[.167,peak-.018],[.336,peak-.058],[.478,peak-.132],
    [.58,peak-.24],[.657,peak-.353],[.71,peak-.46],[.814,peak-.487],
    [.898,peak-.546],[.982,peak-.646],[1.033,peak-.767],[w,rise]]:
   [[0,peak],[.125,peak-.011],[.263,peak-.045],[.375,peak-.108],[.419,peak-.181],[.434,peak-.224],
    [.493,peak-.222],[.583,peak-.261],[.642,peak-.324],[w,rise]]
  const path=mirror(x,inner),l=x-w,r=x+w
  b.grid(P,path.length-1,3,(u,v,i)=>f(path[i][0],mix(rise-.042,path[i][1],v),recess),
    (u,v,p,i)=>{
      const s=(path[i][0]-l)/(2*w),t=1-(mix(rise-.042,path[i][1],v)-rise+.042)/(peak-rise+.042)
      return shop?uv('fan',s,t):uv('transom'+key,.101+.796*s,.471+.529*t)
    },shop?1.27:1.21)
  patch(b,f,key==='arch'?key:'door'+key,l,r,bottom,rise-.037,recess,1.21,4,5)
  if(shop){
    panel(b,f,l,r,floor,bottom,.002,base)
    patch(b,f,'flue',x-.48,x+.48,9.369,9.56,.037,1.23)
    for(const s of [-1,1]){
      block(b,f,x+s*w,.058,9.232,bottom,.005,.061,ledge)
      block(b,f,x+s*.5,.063,bottom,rise+.012,recess-.017,recess+.053,oak)
    }
    block(b,f,x,2*w,.009+bottom,bottom+.043,recess,.118,shale)
    block(b,f,x,2*w,9.224,9.272,-.004,.053,ledge)
    block(b,f,x,.057,rise,peak,recess-.007,recess+.033,oak)
    block(b,f,x,2*w,.469+bottom,bottom+.513,recess-.002,recess+.037,oak)
  }
  block(b,f,x,w*2+.012,rise-.079,rise-.024,recess-.029,recess+.046,dark)
  for(const s of [-1,1]){
    const u=x+w*s,c=u+s*(shop?.122:.155)
    b.face(M,f(u,bottom,recess),f(u,rise,recess),f(u,rise,.103),f(u,bottom,.103),shale)
    block(b,f,c,shop?.267:.317,floor,rise+.07,-.012,.125,edge)
    block(b,f,c,shop?.289:.347,floor-.022,floor+.272,-.021,.161,shale)
    if(!shop){
      patch(b,f,'groove',c-.153,c+.153,floor+.279,rise-.07,.128,1.18,2,4)
      b.ring(M,f,c,floor+.444,.134,.064,.011,10,shale)
      block(b,f,c,.333,10.902,10.983,.104,.151,ledge)
      block(b,f,c,.079,11.042,11.107,.13,.164,ledge)
      const grip=c-s*.102
      if(s>0)b.ring(M,f,grip,10.406,.136,.051,.009,10,wire)
    }
  }
  // The head is open between the photographed fanlight and the pavement.
  const n=path.length-1
  b.grid(M,n,1,(u,v,i)=>f(...path[i],mix(recess,.103,v)),null,shale)
  b.grid(M,n,1,(u,v,i)=>f(path[i][0],mix(path[i][1],12.448,v),-.003),null,lime)
  const out=shop?1.254:1.438
  const band=[[1,.0,.116],[1.039,.041,.148],[1.089,.083,.109],[out-.073,.247,.105],[out-.02,.293,.163],[out,.328,.152],[out,.331,-.017]]
  b.grid(shop?M:P,n,band.length-1,(u,v,i,j)=>{
    const [m,h,d]=band[j]
    return f(x+(path[i][0]-x)*m,path[i][1]+h,d)
  },shop?null:(u,v,p,i,j)=>{
    // Project the photographed rough granite band onto both profiled
    // arches. Only the narrow surround follows this cut, never the door.
    const [m,h]=band[j]
    const a=(path[i][0]-x)*m
    const y=path[i][1]+h
    return uv('lintel',.164+.043*a,.55+.108*(11.678-y))
  },shop?edge:.945)
  taper(b,f,x,[[peak-.054,.097,.172],[peak+.044,.112,.17],[12.422,shop?.203:.284,.314],
    [12.469,shop?.219:.293,.344]],.003,lime)
  if(!shop){
    for(const s of [-1,1]){
      const v=x+s*.665
      taper(b,f,v,[[11.707,.097,.149],[11.821,.133,.18],[12.102,.164,.271],[12.215,.19,.263]],.02,lime)
      patch(b,f,'bracket4',v-.144,v+.144,11.674,12.161,.277,.988,2,3)
    }
    if(key==='L'){
      block(b,f,x,.051,floor,rise-.069,recess,recess+.043,dark)
      for(let k=0;k<10;k++){
        const h=floor+.061+k*.18
        for(const s of [-1,1]){
          const c=x+s*.346
          b.rail(M,[f(c-.296,h,recess+.012),f(c,h+.079,recess+.024),f(c+.296,h,recess+.012)],.012,4,oak)
        }
      }
    }
    block(b,f,x,w*2-.008,floor-.06,floor+.018,recess-.018,.042,shale)
  }
}

export function lantern(b,f,u,y,sign){
  // Wrought iron bracket and the tapered lamp. Two installations are
  // visible facing one another across the entrance, in D3 and V22.
  const p=(s,h,d)=>f(u+s,h+y,d)
  for(const h of [-.29,-.011])b.line(M,p(0,h,.013),p(0,h,.232),.027,6,metal)
  block(b,f,u,.119,y-.405,y+.08,0,.073,metal)
  b.rail(M,[p(0,-.318,.079),p(0,-.285,.34),p(0,-.115,.68),p(0,-.089,.828),p(0,.058,.797)],.027,5,metal)
  b.line(M,p(0,.013,.07),p(0,.013,.915),.027,6,wire)
  for(const [d,h,r] of [[.261,-.169,.136],[.531,-.081,.079],[.744,-.027,.069]]){
    b.rail(M,span(14,t=>{
      const a=t*6.97
      return p(.008,h+r*Math.sin(a)*(1-.74*t),d+r*Math.cos(a)*(1-.74*t))
    }),.017,4,metal)
  }
  const [x,,z]=p(0,0,.821)
  b.lathe(M,x,y,z,[[.016,.056],[.071,.1],[.088,.065],[.153,.059],[.166,.142],[.19,.143]],8,metal)
  b.lathe('glassMilk',x,y,z,[[.185,.112],[.671,.184]],6,.797)
  b.lathe(M,x,y,z,[[.664,.206],[.69,.221],[.757,.101],[.792,.063],[.823,.078],[.876,.019]],8,metal)
  for(let k=0;k<6;k++){
    const a=k*Math.PI/3
    b.line(M,[x+.117*Math.cos(a),y+.181,z+.117*Math.sin(a)],[x+.188*Math.cos(a),y+.679,z+.188*Math.sin(a)],.013,5,wire)
  }
  if(sign){
    const c=14.73
    b.line(M,f(c,13.327,.027),f(c,15.423,.697),.014,5,metal)
    b.line(M,f(c,15.423,.697),f(c,15.453,.052),.022,5,metal)
    block(b,f,c,.177,13.245,13.403,.003,.055,dark)
  }
}

export function groundFloor(b,terrain){
  for(let k=0;k<4;k++){
    const f=plane(k),l=bays[k],r=bays[k+1],xs=axes.slice(2*k,2*k+2)
    const floor=x=>terrain(...W.plan(x,setbackAt(x)+.018))+.009
    const setbackAt=x=>{const p=f(x,0);return (p[2]-W.a[1])*W.dx-(p[0]-W.a[0])*W.dz}
    const y0=8.64,lo=k===0?10.136:10.08
    const gaps=k===1?xs.map(x=>[x,.687,8.64,12.448]):k===3?[[17.882,1.055,8.64,12.448]]:xs.map(x=>[x,k?.582:.551,lo,11.564])
    shell(b,f,l,r,y0,12.448,gaps,.986,0,'yellow')
    for(let i=0;i<10;i++){
      const y=9.255+i*.335
      let start=l
      for(const [x,w,a,c] of gaps){
        if(y<a||y>c)continue
        if(x-w>start)panel(b,f,start,x-w,y,y+.014,.005,shale,1,1)
        start=x+w
      }
      if(start<r)panel(b,f,start,r,y,y+.014,.005,shale,1,1)
    }
    if(k===3)gate(b,f,17.882,'arch',floor(17.882))
    else if(k===1){
      gate(b,f,xs[0],'L',floor(xs[0]))
      gate(b,f,xs[1],'R',floor(xs[1]))
      patch(b,f,'four',6.911,7.172,11.427,11.64,.038)
      patch(b,f,'bell',7.018,7.246,10.453,10.66,.031,1.09)
      patch(b,f,'plate',4.489,4.722,11.328,11.793,.139,1.11)
      // Signboard projects transversely. D3 shows its black edge,
      // and V22 the reverse of the same board over the right door.
      const at=(u,h,d)=>f(9.921+d,h,.377+u)
      b.line(M,f(9.945,12.069,.021),f(9.945,12.069,.802),.023,6,iron)
      block(b,at,0,.515,11.589,12.011,-.038,.037,iron)
      for(const s of [-1,1])patch(b,at,'bracket',-.247,.247,11.603,11.997,s*.04,.926)
    }else{
      for(const [j,x] of xs.entries()){
        sash(b,f,x,k?.582:.551,lo,11.564,k?'dark':'ground',k?'fence':'ground',k?2:3)
        if(k){
          for(let i=-2;i<=2;i++)block(b,f,x+i*.21,.015,lo,11.539,-.017,.009,iron)
          if(j===1)block(b,f,x,.416,9.318,9.71,0,.029,dark)
          else patch(b,f,'flue',x-.385,x+.385,9.484,9.718,.031,1.24)
        }
      }
      if(!k)lantern(b,f,.171,12.098)
      else lantern(b,f,14.087,12.098,true)
    }
    if(k!==1){
      const c=k===3?16.819:r
      block(b,f,(c+l)/2,c-l,8.66,9.362,-.014,.021,base)
      if(k===3)block(b,f,(18.979+r)/2,r-18.979,8.66,9.364,-.014,.024,base)
    }
    band(b,f,l,r,[[12.119,-.008],[12.148,.096],[12.187,.18],[12.237,.171],
      [12.282,.231],[12.331,.211],[12.364,.302],[12.446,.306],[12.449,-.009]],lime)
  }
}
