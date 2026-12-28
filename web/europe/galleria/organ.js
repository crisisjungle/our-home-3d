// A measured elevation of the 1996 organ, taken from Michele.zanella's
// 2021 photograph. The pipes stand in front of the case and turn with
// the two projecting towers. y=0 is the tile floor at the instrument.
import {tone} from './stone.js'
import {rim,mould,panel,surface,track,gild,wood,candle,bronze,brown,umber,white} from './hall-stone.js'
const old=0x9b642d,honey=0xca8e47,gold=0xd9a253
function tube(f,x,z,y,h,w,m,key,l,r){
  // Cylindrical metal wall above the mouth, conical foot below. Map
  // the visible silver from its own fraction of the correct rank.
  const v=m/(h-y)
  for(let i=0;i<10;i++){
    const point=(k,t)=>{
      const a=(k*.2-1)*Math.PI,r=t<v?w*.145:w
      return [x+r*Math.sin(a),y+t*(h-y),z+r*Math.cos(a)]
    }
    const u=k=>.5+.5*Math.sin((k*.2-1)*Math.PI)
    const col=k=>l+(r-l)*u(k)
    for(const [a,b] of [[0,v],[v,1]]){
      const pts=[point(i,a),point(i+1,a),point(i+1,b),point(i,b)]
      const uv=[[col(i),a],[col(i+1),a],[col(i+1),b],[col(i),b]]
      if(i>=2&&i<8)surface(f,key,pts,uv,null,white,24)
      else f.q(pts,null,0x877c69)
    }
  }
  const b=y+m
  f.q([[x-w*.841,b,z+w],[x+w*.841,b,z+w],[x,b+w*2.097,z+w]],null,0xffd675)
  f.q([[x-w*.845,b-.004,z+w],[x+w*.845,b-.004,z+w],[x,b-w*.651,z+w]],null,0xe7b65a)
}
function rank(f,key,n,r,y,h,z,w,start,variation){
  rim(f,key,0,r,y,h,z-.096,z+.001,0x493523,1.26)
  for(let j=0;j<n;j++){
    const t=(j+.5)/n,x=(t*2-1)*r,a=variation(t)*.5
    tube(f,x,z+w*.571,y,h,w,start+a,key,j/n,(j+1)/n)
  }
  // The gilded pipe shades stand proud of the metal, also at the foot.
  for(let i=0;i<24;i++){
    const t=i/24,u=(i+1)/24
    const p=(t,a)=>[(t*2-1)*r,y+a*(h-y),z+w*1.73]
    for(const b of [0,1]){
      const edge=t=>{
        const q=1-Math.abs(2*t-1)
        if(key==='pipes')return b?1-(.031+.094*q):.016+.227*q*q
        const slope=key==='flatPipe'?t:1-q
        return b?1-.019-.173*slope:.013+(key==='flatPipe'?.037:.125)*slope
      }
      const l=edge(t),v=edge(u)
      surface(f,key,[p(t,b),p(u,b),p(u,v),p(t,l)],[[t,b],[u,b],[u,v],[t,l]],[1.32,1.32,1.29,1.29])
    }
  }
}
function crown(f,x,r,h,z){
  for(const [y,w,v,col] of [[-.074,.0,.012,old],[-.021,.009,.022,bronze],[0,.019,.037,honey],
    [.022,.024,.045,old],[.043,.039,.064,gold],[.062,.058,.079,old]]){
    mould(f,x,r+w,h+y,h+y+(y<-.04?.059:.027),z-.176,z+v,col)
  }
}
export function instrument(f){
  const a=f.child(-4.596,-19.784,-3.596,-19.784)
  a.block(-.774,.774,.004,1.988,-.252,.021,old,true)
  a.block(-.884,.884,.021,.11,-.29,.353,bronze,true)
  for(const s of [-1,1]){
    const x=s*.674
    rim(a,'organWood',x,.181,.102,2.394,-.273,.236,old)
    // Faceted returns are separate so the two flanking groups are
    // visible obliquely from the left aisle.
    for(const k of [-1,1]){
      const u=a.child(x+(k<0?-.178:0),k<0?.212:.367,x+(k<0?0:.178),k<0?.367:.212)
      const w=u.w
      u.block(0,w,.092,2.386,-.044,.01,old,true)
      u.block(0,w,.744,2.236,.009,.045,0x2f2420)
      u.block(0,w,.694,.733,-.057,.098,old)
      u.block(0,w,.717,.741,.047,.109,honey)
      u.block(0,w,2.226,2.34,-.037,.061,honey)
      u.block(0,w,2.268,2.289,.041,.084,old)
      u.block(0,w,2.356,2.413,-.015,.086,old)
      if(k===s)panel(u,'side',.004,w-.006,.135,.672,.019,1.163)
    }
    a.block(x-.167,x+.167,.137,.685,.228,.376,old,true)
    panel(a,'carved',x-.119,x+.119,.147,.664,.379,1.37)
    for(const k of [-1,1])mould(a,x+k*.147,.022,.115,.705,.201,.407,honey)
    rank(a.child(x,0,x+1,0),'wingPipe',5,.142,.752,2.231,.351,.027,.276,t=>Math.abs(t-.5)*.298)
    const k=s*.43,u=a.child(k,0,k+1,0)
    rank(u,'flatPipe',7,.092,1.361,1.907,.13,.012,.091,t=>s*t*.221+.144)
    crown(a,k,.101,1.998,.166)
    for(const x of [.289,.524,.845])mould(a,x*s,.023,.116,x>.505?2.39:2.295,.022,x>.505?.349:.195,honey)
    for(let j=0;j<6;j++){
      const y=.891+j*.054,k=s*.393
      mould(a,k,.039,y+.012,y+.026,.121,.196,0xecd799)
      track(a,[k,y,.175],[k,y,.234],.012,0x2e1c11)
      a.pillar(k,.233,[[y-.013,.011],[y,.017],[y+.015,.013]],0x37251a,6)
    }
  }
  a.block(-.312,.312,1.248,2.428,-.284,.122,old,true)
  rank(a,'pipes',11,.268,1.361,2.294,.162,.024,.236,t=>.483*(.5-Math.abs(t-.5)))
  crown(a,0,.314,2.428,.214)
  for(const y of [.083,.685,1.281,1.341])a.block(-.53,.53,y,y+.036,.042,.239,honey,true)
  rim(a,'case',0,.349,.074,1.288,.004,.179,old,1.469)
  a.block(-.327,.327,1.203,1.246,.159,.232,honey)
  a.block(-.269,.269,1.191,1.203,.211,.229,0xffcf63,true,null,candle)
  a.block(-.392,.392,.691,.738,.113,.365,0x482819,true)
  rim(a,'manual',0,.352,.741,.872,.163,.211,brown,1.429)
  for(let i=0;i<33;i++){
    const x=(i-16)*.0192
    mould(a,x,.0089,.749,.771,.191,.334,0xf6cb86)
    if(i%7!==2&&i%7!==6)mould(a,x+.009,.0059,.77,.794,.197,.291,umber)
  }
  a.block(-.554,.554,.013,.087,.267,.918,old,true)
  a.block(-.581,.581,.029,.121,.841,.947,honey,true)
  surface(a,'pedals',[[-.53,.089,.869],[.53,.089,.869],[.53,.089,.225],[-.53,.089,.225]],undefined,[1.39,1.39,.817,.817])
  for(let i=-9;i<=9;i++){
    const x=i*.057
    mould(a,x,.018,.085,.124,.217,.831,honey)
    if((i+10)%7!==2&&(i+10)%7!==6)mould(a,x+.027,.013,.114,.151,.205,.531,umber)
  }
}
