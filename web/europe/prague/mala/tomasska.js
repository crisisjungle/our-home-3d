// ZPS KR 100025193925, 100025222547, 100025222546, 100025232797
// and 100025217408. d is positive toward the road. A front corner
// and the final return do not have the same depth as the centre piers.
import {frame,mix} from '../vitus/mesh.js'
export {default as cornerMap} from './tomas.webp'
const g=frame([-483.30,-228.60],[-480.65,-258.75])
const spans=[
  [1.432,6.01,12.57,14.58],[7.105,11.726,12.51,14.549],
  [12.862,17.402,12.49,14.48],[18.526,23.033,12.48,14.46],[24.16,28.689,12.48,14.473]]
const columns=[
  [6.,7.105,-1.401,-.148],[11.726,12.862,-1.436,-.144],[17.39,18.526,-1.517,-.239],
  [23.025,24.16,-1.574,-.309],[28.689,30.292,-1.647,-.457]]
// The gallery lamps lie a half metre to the street side of the
// 2026 MHMP points in the 2010 winter view, on the axes of bays 3 & 5.
const lamps=[[15.217,.057],[26.087,-.021]]
export const streetLanterns=lamps.map(([u,d],i)=>[...g.plan(u,d),3.38,
  ...(i?[-481.628,-255.091]:[-482.443,-243.641])])
function local(x,z){
  const a=x-g.a[0],c=z-g.a[1]
  return [a*g.dx+c*g.dz,c*g.dx-a*g.dz]
}
export function sideBlocked(x,z){
  if(x< -489||x> -479||z< -260||z> -228)return false
  const [u,d]=local(x,z)
  if(columns.some(([l,r,back,front])=>u>l-.192&&u<r+.192&&d>back-.218&&d<front+.229))return true
  return lamps.some(([a,b])=>(u-a)**2+(d-b)**2<.082)
}
export function sideWalk(x,z,terrain){
  if(x< -488.5||x> -479.5||z< -259.1||z> -229.8)return null
  const [u,d]=local(x,z)
  if(u<1.783||u>29.826||d>1.05||d< -4.64||sideBlocked(x,z))return null
  if(u>28.3&&d> -2.011)return null
  if(u<5.48&&d< -3.58&&u<2.182)return null
  return terrain(x,z)+.008*Math.min(1,Math.max(0,(-.18-d)*2.9))
}
function plate(b,f,a,c,y,h,d,x,z,w,l,t){
  b.grid('tomas',2,3,(u,v)=>f(mix(a,c,u),mix(y,h,v),d),
    (u,v)=>[(x+1+(w-2)*u)/896,(z+1+(l-2)*(1-v))/640],t)
}
export function ironFence(b,f,a,c,d,terrain){
  const p=(u,h)=>{const [x,z]=f.plan(u,d);return [x,terrain(x,z)+h,z]}
  for(const h of [.368,.667,.98])b.line('iron',p(a,h),p(c,h),.015,6,.648)
  for(const u of [a+.064,(a+c)/2,c-.064]){
    b.line('iron',p(u,-.053),p(u,.974),.0226,7,.671)
    b.line('iron',p(u,.023),p(u,.104),.038,8,.601)
  }
}
// On both the 2012 and 2017 views the railing runs across all three
// street mouths. Only two doors are on this wall. The third bay turns.
export function doors(b,f,terrain){
  const rear=frame([-499.01,-235.183],[-488.331,-234.236])
  b.prism('vault',rear,0,rear.w+.04,8.792,15.674,-.26,-.01,.294)
  // KR 100025697096, 100025580899 and 100025954354. Both
  // elevations of each riser are retained in the triangulated DTM.
  // The second door has two nested, unequal slabs (9.82 and 10.02).
  for(const [a,c,d,foot,upper] of [[.969,3.441,-5.301,10.187,13.514],[5.562,7.981,-5.219,10.034,13.459]]){
    const m=(a+c)*.5
    const stair=a<2?[[.943,3.463,-4.797,10.187]]:[
      [5.213,8.308,-4.553,9.849],[5.51,8.027,-4.844,10.034]]
    for(const [l,r,p,y]of stair){
      b.prism('ashlar',f,l,r,9.081,y-.027,d-.176,p,.506)
      b.prism('ashlar',f,l-.018,r+.018,y-.053,y,d-.154,p+.025,.724)
    }
    b.prism('timber',f,a+.031,c-.031,foot-.034,upper,d-.096,d+.091,.69)
    plate(b,f,a+.11,c-.11,foot+.05,upper-.031,d+.106,6,6,256,320,.968)
    for(const u of [a,c])b.prism('ashlar',f,u-.108,u+.108,foot-.016,upper+.164,d-.132,d+.158,.283)
    b.prism('ashlar',f,a-.121,c+.126,upper-.063,upper+.147,d-.101,d+.177,.327)
    b.prism('timber',f,m-.025,m+.025,foot,upper,d+.098,d+.142,.53)
    for(const u of [a+.151,c-.151])for(let i=0;i<3;i++){
      b.prism('iron',f,u-.099,u+.099,foot+.291+1.261*i,foot+.346+1.261*i,d+.125,d+.148,.349)
    }
    b.line('iron',f(m-.133,foot+1.129,d+.179),f(m-.022,foot+1.129,d+.179),.021,6,1.23)
  }
  for(const [a,c] of [[.253,3.703],[4.755,8.414],[9.5,13.319]])ironFence(b,f,a,c,.002,terrain)
  plate(b,f,8.861,9.079,12.871,13.173,.234,257,367,104,148,1.)
  // The roadside mirror is seen head-on in the 2017 photograph and
  // almost edge-on in the 2012 oblique. Do not turn it with the camera.
  const foot=f(8.021,0,.519)
  const y=terrain(foot[0],foot[2])
  for(let j=0;j<7;j++)b.post(j%2?'sash':'signalRed',foot[0],foot[2],.045,y+j*.335,y+(j+1)*.335,10)
  const m=f(8.168,y+2.921,.483)
  const mf=frame([m[0]-.274,m[2]+.332],[m[0]+.274,m[2]-.332])
  b.post('sash',foot[0],foot[2],.043,y+2.341,y+3.23,9)
  const rim=[],center=mf(mf.w/2,m[1],0)
  for(let j=0;j<=36;j++){
    const t=j*Math.PI/18,q=mf(mf.w/2+.438*Math.cos(t),m[1]+.453*Math.sin(t),0)
    if(j){
      const old=rim.at(-1)
      const uv=h=>[(754+68*Math.cos(h))/896,(169-137*Math.sin(h))/640]
      b.face('tomas',center,old,q,null,.798,[[754/896,169/640],uv(t-Math.PI/18),uv(t)])
      b.line(j%2?'signalRed':'sash',old,q,.024,5,.961)
    }
    rim.push(q)
  }
}
function windows(b,lo,hi,start,end,top){
  // Reverse projection of the 2010 street, checked against the 2019
  // winter frame. The row nearest the oriel is hidden in the close view.
  const plane=-.123
  let u=0
  for(const m of [3.968,8.117,10.998,13.389,15.639,19.511,21.943,26.466]){
    const a=m-.649,c=m+.649
    b.panel('stucco',g,u,a,start,end,plane,.946,null,3,3)
    b.panel('stucco',g,a,c,start,lo,plane,.938)
    b.panel('stucco',g,a,c,hi,end,plane,.916)
    for(const x of [a,c]){
      b.prism('limestone',g,x-.082,x+.082,lo-.015,hi+.136,-.497,plane+.058,.916)
      b.prism('sash',g,x-.052,x+.052,lo+.034,hi-.016,-.469,-.343,.856)
    }
    plate(b,g,a+.033,c-.032,lo,hi,-.398,top?472:270,6,192,top?322:334,.69)
    b.prism('sash',g,m-.036,m+.036,lo,hi,-.409,-.335,1.017)
    b.prism('sash',g,a,c,hi-.669,hi-.599,-.401,-.324,1.012)
    for(const [h,w,r,d,t] of [[lo-.091,.134,.124,.132,.91],[hi,.107,.104,.068,.874],[hi+.091,.197,.136,.135,1.025]]){
      b.prism('limestone',g,a-w,c+w,h,h+r,-.471,plane+d,t)
    }
    u=c
  }
  b.panel('stucco',g,u,g.w,start,end,plane,.933)
}
export function northGallery(b,terrain){
  const ledge=15.596
  for(const [a,c,back,d]of columns){
    b.prism('limestone',g,a,c,8.68,12.581,back,d,.861)
    b.prism('limestone',g,a-.04,c+.04,8.61,9.736,back-.034,d+.049,.695)
    b.prism('limestone',g,a-.045,c+.045,12.412,12.605,back-.018,d+.074,.991)
    b.grid('limestone',3,2,(s,t)=>g(mix(a,c,s),mix(12.6,15.32,t),mix(d,d-.147,t)),null,.912)
    b.prism('limestone',g,a-.063,c+.063,15.305,15.428,back-.02,d+.137,.955)
    b.prism('stucco',g,a,c,12.59,ledge,back,d-.045,.894)
    b.grid('vault',20,3,(s,t)=>g(mix(a,c,t),12.61+1.91*Math.sin(Math.PI*s),mix(-5.417,back+.07,s)),null,.186)
  }
  for(const [i,[a,c,spring,top]]of spans.entries()){
    const d=-.349-.057*i
    const x=s=>mix(a,c,.5-.5*Math.cos(Math.PI*s))
    const y=s=>spring+(top-spring)*Math.sin(Math.PI*s)
    b.grid('stucco',24,2,(s,t)=>g(x(s),mix(y(s),ledge,t),d),null,.905)
    b.grid('vault',24,3,(s,t)=>g(x(s),y(s),mix(-1.598,d,t)),null,(s,t)=>.165+.34*t)
    b.grid('vault',20,18,(s,t)=>g(x(s),spring+(top-spring)*Math.max(Math.sin(Math.PI*s),Math.sin(Math.PI*t)),mix(-5.515,-1.542,t)),
      null,(s,t)=>.163+.177*t)
    if(i>0){
      const m=(a+c)*.5
      b.prism('vault',g,a-1.08,c+.334,8.91,15.87,-5.616,-5.234,.247)
      b.prism('timber',g,m-.57,m+.57,10.735,12.139,-5.24,-5.176,.283)
      plate(b,g,m-.52,m+.52,10.776,12.078,-5.167,270,6,192,334,.284)
      for(const dx of [-.548,0,.548])b.prism('sash',g,m+dx-.029,m+dx+.029,10.73,12.155,-5.182,-5.095,.351)
      b.prism('sash',g,m-.58,m+.58,11.448,11.506,-5.2,-5.083,.411)
    }
  }
  b.prism('vault',g,5.124,7.965,8.96,15.956,-5.627,-5.323,.24)
  b.prism('vault',g,28.66,30.26,8.96,15.956,-5.425,-5.132,.24)
  b.panel('vault',g,.271,g.w,15.659,16.14,-5.14,.185)
  b.grid('vault',9,5,(s,t)=>g(s*g.w,15.617,mix(-5.652,-.127,t)),null,.192)
  b.grid('stucco',8,2,(s,t)=>g(s*g.w,ledge,mix(-.693,-.119,t)),null,.899)
  b.panel('stucco',g,0,g.w,15.43,15.66,-.71,.83)
  windows(b,16.116,18.308,ledge,19.671,false)
  windows(b,20.215,22.325,19.671,23.59,true)
  for(const [y,h,r]of [[23.353,.084,.085],[23.417,.126,.146],[23.51,.092,.22]]){
    b.prism('limestone',g,0,g.w,y,y+h,-.447,r,.906)
  }
  b.grid('stucco',16,1,(s,t)=>g(g.w*s,mix(23.451,mix(23.94,23.57,s),t),-.109))
  b.prism('stucco',g,.297,1.45,12.541,15.594,-1.544,-.223,.88)
  b.prism('stucco',g,28.7,g.w,12.53,15.602,-1.665,-.117,.842)
  for(const [u,d]of lamps){
    const [x,z]=g.plan(u,d),y=terrain(x,z)
    b.lathe('signalGreen',x,y,z,[[0,.118],[.121,.163],[.192,.121],[.754,.082],[.797,.118],[.862,.069],[3.07,.054],[3.133,.121]],12)
    b.lathe('glassMilk',x,y,z,[[3.111,.138],[3.639,.259]],6,.93)
    b.lathe('signalGreen',x,y,z,[[3.61,.252],[3.662,.294],[3.696,.272],[3.832,.087],[3.886,.043],[3.974,.009]],6)
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3,l=Math.cos(a),k=Math.sin(a)
      b.line('signalGreen',[x+l*.143,y+3.114,z+k*.143],[x+l*.268,y+3.665,z+k*.268],.016,6)
    }
  }
}
