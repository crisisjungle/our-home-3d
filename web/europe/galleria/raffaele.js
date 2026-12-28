// Chiesa di San Raffaele. The building is in the Piazza group (grade y=0).
// Its front is a sequence of disjoint orders, not a billboard. See the
// camera registration and public-domain historical photograph in the notes.
import {tone,LEAD,IRON} from './stone.js'
import {tile,photo,face,plaque,stock,track,mould,sand,milk,buff,joint,rust} from './carving.js'
import {terms} from './terms.js'
import {portals} from './portals.js'
import parcel from './via.json' with {type:'json'}

export function churchFrame(batch){
  const [x,z]=parcel.front[0],[u,v]=parcel.front[1]
  const a=(x+u)/2,b=(z+v)/2
  return batch.frame([a,b],[u,v])
}
const bronze=0x645846
function base(f){
  // Lower wall ends at the underside of the major cornice.
  for(const [a,b,y] of [[-6.155,-.895,.003],[.895,6.155,.003],[-.895,.895,3.628]])
    f.block(a,b,y,5.993,-.419,-.017,0xae8b6e,true)
  f.block(-.9,.9,.002,.438,-.624,.008,0xd5c9b5,true)
  for(const s of [-1,1]){
    const x=s*2.47
    mould(f,x,.819,5.994,6.083,-.378,.731,0xb78763)
    mould(f,x,.842,6.079,6.151,-.391,.754,buff)
    mould(f,x,.841,6.143,6.445,-.371,.742,sand,'fret')
    stock(f,x,.852,-.391,[[6.425,.747],[6.487,.82,.873],[6.535,.857,.889],[6.589,.942,.915],
      [6.657,.948,.917],[6.671,.592,.891]],milk)
    mould(f,x,.838,6.652,6.962,-.412,.753,buff)
    mould(f,x,.846,6.939,7.04,-.419,.778,0x786e5e)
    const start=s*4.576
    mould(f,start,1.585,5.893,6.028,-.408,.174,sand)
    mould(f,start,1.58,6.013,6.285,-.409,.229,sand,'fret')
    mould(f,start,1.604,6.266,6.398,-.413,.343,buff)
    mould(f,start,1.612,6.39,6.533,-.419,.379,milk)
    const end=5.787*s
    mould(f,end,.373,5.943,6.097,-.406,.706,0xab7d69)
    mould(f,end,.412,6.071,6.364,-.414,.765,buff,'fret')
    mould(f,end,.433,6.356,6.466,-.422,.907,buff)
    mould(f,end,.421,6.459,6.59,-.424,.972,milk)
    mould(f,end,.385,6.577,6.935,-.437,.534,0xc4ab93)
    mould(f,end,.409,6.911,6.971,-.448,.551,milk)
  }
  mould(f,0,1.812,5.906,6.05,-.369,.133,sand)
  mould(f,0,1.752,6.002,6.25,-.388,.159,sand,'fret')
  mould(f,0,1.801,6.244,6.381,-.397,.274,milk)
  mould(f,0,1.834,6.363,6.639,-.411,.323,buff)
  mould(f,0,1.773,6.632,7.205,-.43,.168,0xbba996)
}
function shoulder(f,s){
  // Concave stone ramp between the upper order and the small corner pier.
  const point=(u,z,offset=0)=>[s*(3.211+2.341*u),6.49+2.185*(1-u)**3.43+offset,z]
  const n=f.detail?24:8
  for(let i=0;i<n;i++){
    const a=i/n,b=(i+1)/n
    const A=point(a,.037),B=point(b,.037)
    f.q([[A[0],6.481,A[2]],[B[0],6.481,B[2]],B,A],null,buff)
    f.q([point(a,-.408),point(b,-.408),point(b,.129),point(a,.129)],null,0xb9ada0)
    f.q([point(a,.129,-.105),point(b,.129,-.105),point(b,.129),point(a,.129)],null,milk)
  }
}
function shaft(f,x,z,r,y,h,patch,col,capital=true){
  const n=f.detail?24:10
  const p=(i,v)=>{
    const a=(i*2/n-1)*Math.PI,R=r*(1.035-v*.142+.044*Math.sin(Math.PI*v))
    return [x+R*Math.sin(a),y+(h-y)*v,z+R*Math.cos(a)]
  }
  for(let i=0;i<n;i++){
    const a=(i*2/n-1)*Math.PI,b=a+2*Math.PI/n
    const shade=u=>.67+.304*Math.cos(u)
    const u=i%Math.ceil(n/4)/Math.ceil(n/4),v=u+1/Math.ceil(n/4)
    tile(f,patch,[p(i,0),p(i+1,0),p(i+1,1),p(i,1)],
      [[u,0],[v,0],[v,1],[u,1]],[shade(a),shade(b),shade(b),shade(a)])
  }
  const foot=capital?.164:.096
  f.pillar(x,z,[[y-foot,1.37*r],[y-.691*foot,1.37*r],[y-.541*foot,1.224*r],
    [y-.442*foot,1.331*r],[y-.221*foot,1.287*r],[y,1.061*r]],col,n)
  f.pillar(x,z,[[h-.052,r*.896],[h-.024,r*1.054],[h+.028,r*1.047],[h+.053,r*1.09]],col,n)
  if(!capital){
    f.pillar(x,z,[[h+.043,r],[h+.139,r*1.362]],milk,n)
    mould(f,x,.145,h+.12,h+.181,z-.147,z+.148,milk)
    return
  }
  // Profile of the Corinthian bell below the square abacus.
  const ring=(j,r,h)=>{
    const a=(j*2/n-1)*Math.PI
    const d=r+.018*Math.cos(a*8)
    return [x+d*Math.sin(a),h,z+d*Math.cos(a)]
  }
  const bell=[[.211,h+.016],[.238,h+.139],[.274,h+.194],[.243,h+.259],[.309,h+.371],[.33,h+.442]]
  for(let j=1;j<bell.length;j++)for(let i=0;i<n;i++){
    const p=[ring(i,...bell[j-1]),ring(i+1,...bell[j-1]),ring(i+1,...bell[j]),ring(i,...bell[j])]
    if(i>=n*.25&&i<n*.75)photo(f,'attic',p)
    else f.q(p,null,0x786f63)
  }
  if(f.detail){
    for(let k=0;k<8;k++){
      const a=k*Math.PI/4+.393,m=Math.sin(a),d=Math.cos(a)
      const A=[x+.209*m,h+.069,z+.209*d],B=[x+.284*m,h+.209,z+.284*d]
      const C=[x+.307*m,h+.32,z+.307*d]
      if(d>.1)continue
      track(f,A,B,.029,0x806e61,5)
      track(f,B,C,.022,0x72655a,5)
    }
  }
  mould(f,x,.322,h+.419,h+.487,z-.312,z+.318,0x8b8176)
}
function triangular(f,x,base,tip,r,back,front,inner,view){
  for(const s of [-1,1]){
    const a=[x,tip,front],b=[x+r*s,base,front],c=[x,base,front]
    const p=[x,tip,back],q=[x+r*s,base,back]
    photo(f,view,[c,a,b])
    f.q([p,q,b,a],null,0xb49f8b)
    for(const [h,d,col] of [[.025,.031,milk],[inner,.053,0xb6a796]]){
      const u=[x,tip-h,front+d],v=[x+r*s,base-h,front+d]
      f.q([a,b,v,u],null,col)
      f.q([[x,tip-h-.026,front],u,v,[x+r*s,base-h-.026,front]],null,tone(col,.69))
    }
  }
}
function windowOrder(f){
  // A single window with three lights and leaded panes set back from the
  // front order. Its sill is above the projecting angel and black tablets.
  mould(f,0,1.036,6.873,7.712,-.304,.159,buff)
  face(f,'attic',-1.001,1.001,6.912,7.653,.216,6,3)
  for(const s of [-1,1])mould(f,s*.586,.256,7.192,7.54,.19,.224,joint,'granite')
  const n=f.detail?16:6
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const p=(i,j)=>{
      const x=i/n*2-1,y=j/n*2-1
      return [.285*x,7.389+.282*y,.222+.146*Math.exp(-2.93*(x*x+y*y))]
    }
    photo(f,'attic',[p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1)])
  }
  mould(f,0,1.078,7.692,7.781,-.371,.276,milk)
  mould(f,0,1.112,7.771,7.85,-.386,.334,milk)
  for(const s of [-1,1]){
    const x=s*.814
    mould(f,x,.154,7.832,8.139,-.188,.273,milk)
    mould(f,x,.121,7.867,8.097,.214,.282,sand)
    shaft(f,x,.136,.106,8.214,10.064,'shaft',milk,false)
    mould(f,s*.56,.081,8.035,9.887,-.316,.028,milk)
    mould(f,s*.515,.024,8.052,9.895,.023,.072,buff)
  }
  mould(f,0,.591,7.859,8.185,-.332,.116,milk)
  plaque(f,'marble',-.484,.484,8.172,9.83,-.141)
  mould(f,0,.595,9.829,10.043,-.29,.115,milk)
  if(f.detail){
    for(let j=0;j<=6;j++){
      const h=8.174+j*.276
      f.block(-.485,.485,h-.012,h+.012,-.149,-.094,bronze)
    }
    for(const x of [-.481,-.162,.162,.481])mould(f,x,.011,8.172,9.836,-.153,-.099,bronze)
  }
  face(f,'finial',-.728,.728,9.794,10.272,.172,8,4)
  mould(f,0,1.042,10.231,10.43,-.288,.268,buff)
  mould(f,0,1.078,10.429,10.614,-.318,.309,milk)
  mould(f,0,1.126,10.594,10.689,-.345,.369,milk)
  triangular(f,0,10.675,11.106,1.107,-.317,.342,.117,'finial')
}
function upper(f){
  f.block(-3.297,3.297,6.792,11.686,-.467,-.199,0xaca193,true)
  for(const s of [-1,1]){
    shoulder(f,s)
    mould(f,2.44*s,.843,6.992,11.65,-.381,-.028,0x826758)
    plaque(f,'back',2.446*s-.221,2.446*s+.221,7.119,10.988,.005)
    mould(f,1.358*s,.187,6.779,10.798,-.408,.298,sand)
    mould(f,1.358*s,.207,6.831,7.172,-.315,.349,buff)
    mould(f,1.358*s,.25,10.744,11.232,-.312,.373,joint)
    face(f,'attic',1.358*s-.251,1.358*s+.251,10.747,11.223,.381)
    for(const x of [2.025*s,2.942*s]){
      mould(f,x,.332,6.977,7.131,.103,.779,buff)
      shaft(f,x,.494,.232,7.229,11.031,'red',0x8b806f)
    }
    mould(f,s*2.475,.831,11.481,11.657,-.37,.839,buff)
    mould(f,s*2.478,.856,11.642,12.049,-.384,.757,0xb6a092)
    mould(f,s*2.467,.925,12.039,12.156,-.413,.886,buff)
    mould(f,s*2.458,.974,12.132,12.306,-.434,.963,milk)
    const a=Math.min(s*1.539,s*3.406),b=Math.max(s*1.539,s*3.406)
    face(f,'attic',a,b,11.524,12.154,.845,6,3)
    if(f.detail)for(let k=0;k<17;k++)mould(f,a+.069+.108*k,.029,12.063,12.159,.797,.915,buff)
  }
  windowOrder(f)
  mould(f,0,1.693,11.218,11.464,-.364,.215,milk)
  mould(f,0,1.671,11.447,11.884,-.357,.265,buff)
  mould(f,0,1.701,11.868,12.037,-.368,.406,milk)
  mould(f,0,1.657,12.033,12.93,-.357,.094,sand)
  // The lettering is resampled from the close-up, not reset in a modern font.
  face(f,'finial',-1.21,1.21,12.053,13.173,.326,10,3)
  if(f.detail)for(let k=0;k<25;k++)mould(f,-1.3+k*.108,.035,11.823,11.94,.229,.361,buff)
  triangular(f,0,12.643,13.993,3.372,-.395,.619,.111,'finial')
  mould(f,0,.294,13.748,15.113,-.393,.184,buff)
  mould(f,0,.36,15.09,15.326,-.391,.218,milk)
  for(const s of [-1,1]){
    // Broken pediment. Forward returns stand proud of the central gable.
    const a=[s*1.442,13.45,1.039],b=[s*3.481,12.473,1.039]
    const c=[s*3.481,12.203,1.039],d=[s*1.442,12.203,1.039]
    photo(f,'attic',[a,b,c,d])
    f.q([a,[a[0],a[1],-.42],[b[0],b[1],-.42],b],null,buff)
    f.q([a,d,[d[0],d[1],.381],[a[0],a[1],.381]],null,0xa99378)
    f.q([b,[b[0],b[1],-.414],[c[0],c[1],-.414],c],null,0xbda88d)
    for(const [r,h] of [[.035,.051],[.158,.082],[.219,.049]]){
      const p=(m,i)=>[m[0],m[1]-r-i,m[2]+.031]
      f.q([p(a,0),p(b,0),p(b,h),p(a,h)],null,milk)
    }
  }
  const nx=f.detail?18:6,ny=f.detail?16:6
  const top=(i,j)=>{
    const a=i/nx*2-1,b=j/ny*2-1
    const d=.345+Math.exp(-2.4*a*a)*(.19+.116*Math.cos(4*b))
    return [.489*a,13.183+b*.469,d]
  }
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)photo(f,'finial',[top(i,j),top(i+1,j),top(i+1,j+1),top(i,j+1)])
}
export function raffaele(b,ground){
  const f=churchFrame(b)
  base(f)
  terms(f)
  portals(f,ground&&churchFrame(ground))
  upper(f)
}
