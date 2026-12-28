import {photo,tile,stock,mould,plaque,track,sand,buff,joint,milk} from './carving.js'
import {tone} from './stone.js'

import {heads,portraitGrid,bump} from './term-profiles.js'

function portrait(f,id){
  const sides=f.detail?40:16
  const {rings,weights}=portraitGrid(id,sides,f.detail)
  for(let j=1;j<rings.length;j++){
    const a=rings[j-1],b=rings[j]
    for(let i=0;i<sides;i++){
      const k=(i+1)%sides
      const arc=t=>.5+.5*t*(1.81-.81*Math.abs(t))
      const u=arc(2*i/sides-1),v=arc(2*(i+1)/sides-1),y=weights[j-1],h=weights[j]
      tile(f,'herm'+id,[a[i],a[k],b[k],b[i]],[[u,y],[v,y],[v,h],[u,h]])
    }
  }
  const cap=rings[0].map(()=>[0,0])
  f.q(rings[0].slice().reverse(),null,joint,0,cap)
  f.q(rings.at(-1),null,buff,0,cap)
}
function bracket(f,x,sign,source,small){
  // The lateral faces on the smaller terms look across each opening,
  // almost at right angles to the six major figures. Cheek, ear, nose
  // and chin are separate transverse sections measured in the obliques.
  const n=f.detail?16:8
  const profile=[
    [5.116,-.14,.056,.149],[5.192,-.183,.084,.178],
    [5.242,-.181,.163,.191],[5.291,-.197,.196,.212],
    [5.374,-.212,.198,.225],[5.424,-.219,.216,.235],
    [5.473,-.225,.236,.261],[5.541,-.225,.258,.277],
    [5.582,-.24,.228,.283],[5.672,-.249,.212,.299],
    [5.754,-.255,.235,.302],[5.84,-.259,.22,.336],
    [5.918,-.232,.173,.321],[5.993,-.225,.142,.247]]
  let prev
  for(const [h,left,right,front] of profile){
    const ring=[]
    for(let i=0;i<=n;i++){
      const a=(i/n-.5)*Math.PI,u=Math.sin(a)*sign,v=Math.cos(a)
      const t=(left+right)*.5+u*(right-left)*.5
      const y=small?h:5.56+(h-5.56)*.904
      ring.push([x+sign*t,y,.019+v*front+.015*Math.cos(9*a)*v])
      if(i&&prev){
        const tilt=(i/n-.5)*sign
        const v=[prev[i-1],prev[i],ring[i],ring[i-1]]
        if(source==='outerMask'&&tilt<-.023)photo(f,'outerBack',v)
        else photo(f,source,v,null,source==='outerMask'?0xecceb7:0xffffff)
      }
    }
    prev=ring
  }
  mould(f,x,.212,5.925,6.009,-.161,.244,sand)
  mould(f,x,.183,5.06,5.126,-.151,.191,buff)
}
function lion(f,x,key,side){
  const y=side?3.487:3.474
  const l=x-.283,r=x+.283,H=y+.328,Y=y-.347
  if(!f.detail){
    plaque(f,key,l,r,Y,H,.399)
    return
  }
  const n=14,m=17
  const p=(i,j)=>{
    const u=i/n,v=j/m,a=(u-.5)*2,b=(v-.5)*2
    const lobe=bump(a,.615)*bump(b-.063,.694)
    const nose=bump(a,.253)*bump(b,.235)
    const mane=bump(Math.hypot(a,b)-.715,.124)
    const depth=.351+.119*lobe+.061*nose+.046*mane
    return [l+(r-l)*u,Y+(H-Y)*v,depth]
  }
  for(let j=0;j<m;j++)for(let i=0;i<n;i++)
    tile(f,key,[p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1)],
      [[i/n,j/m],[(i+1)/n,j/m],[(i+1)/n,(j+1)/m],[i/n,(j+1)/m]])
}
export function terms(f){
  for(const [j,[x,,yaw]] of heads.entries()){
    const side=Math.abs(yaw)>.14,s=Math.sign(x)
    const X=side?s*5.795:s*(Math.abs(x)>2.5?2.925:2.036)
    const h=side?5.135:5.147
    const r=side?.32:.319
    mould(f,X,.35,.434,.921,-.102,.391,sand,'stone')
    stock(f,X,.343,.016,[[.909,.408],[.985,.411],[1.009,.424],[1.054,.424],
      [1.085,.353,.311],[1.106,.372,.315],[1.137,.369,.316],[1.17,.334,.283]],buff)
    stock(f,X,.271,.011,[[1.149,.33,.273],[3.174,.338,.286],[4.492,.356,.307],
      [4.521,.393,.329],[4.582,.394,.329],[4.62,.349,.306],[5.065,.373,r],
      [5.117,.424,.36],[h,.424,.355],[h+.012,.343,.35]],sand)
    plaque(f,s<0?'fasciaL':'fascia',X-.176,X+.176,1.179,3.166,.345)
    if(f.detail){
      for(let q=-2;q<=2;q++){
        const a=X+.059*q
        // Five incised grooves on the tapered lower section.
        for(const e of [-1,1]){
          const i=a+.019*e
          f.q([[a,1.201,.346],[i,1.201,.351],[i,3.141,.359],[a,3.141,.346]],null,
            tone(buff,e<0?.76:1.025))
        }
      }
    }
    lion(f,X,s<0?'lionL':'lion',side)
    mould(f,X,.18,3.804,4.417,.343,.383,joint,'granite')
    mould(f,X,.162,4.681,4.997,.359,.399,joint,'granite')
    if(f.detail)for(const e of [-1,1])track(f,[X+e*.217,3.778,.365],[X+e*.235,4.471,.372],.012,milk)
    mould(f,X,.197,h-.035,5.991,-.204,.083,0x704e3e)
    portrait(f,j)
  }
  for(const s of [-1,1]){
    const outside=s<0?'pierL':'pierR'
    bracket(f,s*5.225,-s,outside,false)
    bracket(f,s*3.533,s,s<0?'left':'outerMask',true)
    bracket(f,s*1.533,-s,s<0?'left':'innerMask',true)
  }
}
