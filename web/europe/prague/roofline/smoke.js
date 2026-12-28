// Seven stacks low on the west side of the bridge-tower panorama.
// Geometry measured in hearth.py. All sections are horizontal metres.
// Broad street-facing surfaces retain the repairs visible on the 2017
// shots. The unseen return and the backs below the coping use plain lime.
import {frame,mix,lerp} from '../vitus/mesh.js'
import {shade} from './slopes.js'
import survey from './hearth.json' with {type:'json'}
export {default as hearthMap} from './hearth.webp'
export const april=(x,y)=>[(x-2288)/1776,(y-2384)/896]

const grey=shade(0x87827e),lime=shade(0xd0c9b6),cork=shade(0xaaa298)
const marble=shade(0xd9d5ce),alloy=shade(0xa8a8a3),metal=shade(0x706e6d)
const clay=shade(0x683827),strap=shade(0x773530),char=shade(0x21211f)
const iron=shade(0x514d49)
const box=([x,z,h,w,d,r])=>frame([x,z],[x+Math.sin(r),z-Math.cos(r)])
export const mouth=name=>box(survey.caps[name])
const plane=(b,f,l,r,y,h,d,rect,value=1)=>{
  b.grid('hearth',4,6,(s,t)=>f(mix(l,r,s),mix(y,h,t),d),
    (s,t)=>april(mix(rect[0],rect[2],s),mix(rect[3],rect[1],t)),value)
}
function ventilator(b,f,u,y,z,r,length,hood=false){
  const [x,,v]=f(u,y,z)
  const profile=[[-.019,1.36],[.019,1.37],[.028,1.11],[.065,1.117],[.085,1.],
    [length-.051,1],[length-.029,1.103],[length,1.08],[length,.75]]
  b.lathe('trim',x,y,v,profile.map(([s,w])=>[s,w*r]),12,alloy)
  b.lathe('trim',x,y,v,[[length,.75*r],[length-.091,.76*r],[length-.113,0.001]],12,char)
  if(hood){
    b.lathe('trim',x,y,v,[[length*.576,.156],[length*.664,.158],[length*.889,.062]],12,metal)
    b.lathe('trim',x,y,v,[[length+.049,.013],[length+.064,.158],[length+.083,.158],[length+.101,.002]],12,alloy)
    for(const j of [-1,1])b.line('trim',[x+j*r*.86,y+length-.018,v],[x+j*r*.86,y+length+.077,v],.008,4,grey)
  }
}

function crown(b,name,f,h,w,d){
  const r=w*.5,k=d*.5
  const dark=name==='rear'||name==='end'
  b.prism('trim',f,-r+.025,r-.025,h-.071,h-.032,-k+.015,k-.015,dark?iron:cork)
  b.prism('trim',f,-r,r,h-.033,h,-k,k,dark?metal:marble)
  if(name==='white'){
    // A single dark rectangular outlet on the white return.
    b.prism('trim',f,-.175,.103,h-.012,h+.009,-.161,.103,char)
    for(const u of [-.19,.105])b.prism('trim',f,u,u+.018,h,h+.017,-.174,.124,grey)
    for(const v of [-.177,.106])b.prism('trim',f,-.189,.121,h,h+.018,v,v+.018,grey)
  }else if(name==='pair'||name==='tin'){
    for(const u of (name==='tin'?[.032]:[-.211,.196])){
      ventilator(b,f,u,h,.011,.061+Number(name==='tin')*.029,name==='tin'?.203:.318)
      const [x,,z]=f(u,h,.011)
      b.lathe('trim',x,h,z,[[0,.112],[.009,.103],[.021,.078]],10,clay)
    }
  }else if(name==='bay'){
    // Stub and cowl over two vents at the end of the western ridge.
    ventilator(b,f,-.237,h,-.108,.083,.146)
    ventilator(b,f,.191,h,.035,.056,.379,true)
    b.line('trim',f(-.322,h+.011,-.226),f(-.322,h+.69,-.226),.0085,5,metal)
  }else if(name==='flue'){
    ventilator(b,f,-.238,h,.028,.064,.173,true)
    const [x,,z]=f(.189,h,-.061)
    const sections=[[0,.155],[.069,.142],[.258,.101],[.284,.096],[.314,.096],
      [.326,.091],[.911,.091],[.932,.101],[1.023,.062],[1.063,.062]]
    b.lathe('trim',x,h,z,sections,16,alloy)
    b.lathe('trim',x,h,z,[[1.059,.062],[1.136,.067],[1.143,.136],[1.167,.002]],14,metal)
    b.lathe('trim',x,h,z,[[.329,.092],[.361,.091]],14,iron)
    // Narrow television aerial in front of the pipe.
    b.line('trim',f(-.007,h-.879,.404),f(-.007,h+.074,.404),.011,5,iron)
    const a=f(-.146,h-.059,.466),c=f(.136,h-.196,.539)
    b.line('trim',a,c,.014,6,iron)
    for(let i=0;i<8;i++){
      const p=lerp(a,c,i/7)
      b.line('trim',[p[0],p[1]-.131,p[2]],[p[0],p[1]+.121,p[2]],.0055,4,metal)
    }
  }else if(name==='end')capHood(b,f,h,r,k)
}
function capHood(b,f,h,r,k){
  // Two-layer rectangular shelter on three pairs of thin legs. The
  // space between the shelter and rim remains open at every angle.
  for(const u of [-.894,-.056,.891]){
    for(const z of [-.241,.21])b.line('trim',f(u,h-.005,z),f(u,h+.117,z),.019,6,iron)
  }
  for(const z of [-.228,.229])b.prism('trim',f,-r*.931,r*.93,h+.082,h+.113,z-.027,z+.027,iron)
  for(const j of [-1,1]){
    const edge=(u,t)=>f(u*r*.932,h+.214-.107*t+j*u*.031*t,t*k*j*.91)
    b.grid('trim',10,3,(s,t)=>edge(s*2-1,t),null,j>0?grey:metal)
    b.rail('trim',Array.from({length:11},(_,i)=>edge(i*.2-1,1)),.015,6,iron)
  }
  ventilator(b,f,-.214,h+.173,-.032,.065,.305,true)
  for(const z of [-k+.023,k-.006]){
    b.prism('trim',f,-r+.026,r-.02,h-.308,h-.271,z-.024,z+.024,strap)
    b.prism('trim',f,-r+.093,r*.518,h-.311,h-.269,z-.027,z+.027,cork)
  }
  // Two different aerials: the diamond tension stays and the narrow
  // radial wires at the opposite end.
  const mast=(u,t)=>f(u,h+t,-.101)
  b.line('trim',mast(-1.031,-.701),mast(-1.031,2.206),.016,7,metal)
  for(const u of [-1.473,-.584]){
    b.line('trim',mast(-1.031,2.185),mast(u,1.725),.005,4,alloy)
    b.line('trim',mast(-1.031,1.273),mast(u,1.725),.005,4,alloy)
  }
  for(const v of [1.046,1.103])b.line('trim',f(-1.283,h+v,.098),f(-.75,h+v-.025,-.304),.008,5,grey)
  const r0=1.052
  b.line('trim',mast(r0,-.526),mast(r0,1.46),.018,7,iron)
  b.line('trim',mast(r0-.236,1.346),mast(r0+.232,1.346),.007,5,metal)
  for(let j=0;j<7;j++){
    const t=j*Math.PI*2/7
    const pos=f(r0+.401*Math.cos(t),h+.684,-.101+.385*Math.sin(t))
    b.line('trim',mast(r0,1.329),pos,.004,4,metal)
    b.line('trim',pos,[pos[0],pos[1]-.149,pos[2]],.004,4,metal)
  }
  const p=mouth('flue'),t=survey.caps.flue[2]
  b.rail('trim',[mast(r0,.071),f(1.239,h-.38,-.08),p(-.37,t-.143,.115),p(-.191,t+.066,.099),p(.053,t+.059,.115)],.009,5,iron)
}

const plaster=[
  ['rear',77513,25.426,[3182,2749,3243,2780]],
  ['bay',77513,25.337,[3320,2748,3368,2785]],
  ['pair',77698,24.852,[3159,2814,3253,2936]],
  ['tin',77698,25.922,[3327,2906,3354,2946]],
  ['white',77698,24.234,[3762,2977,3831,3059]],
  ['end',77698,25.902,[3358,2985,3648,3207]],
  ['flue',77698,25.059,[3861,3108,3958,3220]]
]
// The flues are engaged in the gable, not free-standing prisms. The
// original 2009 wall centre varies by 3 cm from a straight line. The
// lime relief grows out of the wall and extends below both eaves.
function returns(b){
  const f=mouth('end')
  const edge=(u,h,d=.338)=>f(u,h,d)
  function patch(l,r,lo,hi,k,rect,sh=1){
    b.grid('hearth',6,5,(s,t)=>{
      const u=mix(l,r,s)
      return edge(u,mix(lo,hi(u),t),k(u))
    },(s,t)=>april(mix(rect[0],rect[2],s),mix(rect[3],rect[1],t)),sh)
  }
  // Separate repair patches. Avoid the diagonal aerial and the small
  // window in the foreground on the right-hand strip.
  const stain=a=>1.012+.034*a
  patch(-1.055,1.047,24.667,()=>27.661,()=>.37,[3361,2984,3653,3277],stain)
  patch(-1.055,1.047,22.127,()=>24.669,()=>.369,[3382,3220,3627,3276],(s,t)=>.939+.071*t)
  const end=(u)=>26.44-(u-1.606)*.372
  const fall=u=>.289-(u-1.606)*.008
  patch(1.041,2.631,22.127,end,fall,[3662,3198,3801,3275],1.031)
  patch(2.628,3.348,23.715,()=>26.624,u=>.358+.02*(u-2.99),[3855,3102,3971,3277])
  patch(2.629,3.348,22.127,()=>23.718,fall,[3834,3209,3966,3277])
  patch(3.346,4.972,22.127,end,fall,[3985,3266,4033,3278],1.064)
  for(const [a,c] of [[1.04,2.64],[3.34,4.975]]){
    const e=(u,dh,d)=>edge(u,end(u)+dh,fall(u)+d)
    b.face('trim',e(a,.027,.032),e(c,.027,.032),e(c,-.084,.032),e(a,-.084,.032),char)
    b.face('trim',e(a,.024,.03),e(c,.024,.03),e(c,.033,-.105),e(a,.033,-.105),metal)
    b.line('trim',e(a,.028,.032),e(c,.028,.032),.018,6,iron)
  }
  // Slender strand from the triple metal pipes of 46/18.
  const wire=[[-394.22,29.162,-113.973],[-386.83,27.545,-112.316],f(2.87,26.797,.111)]
  b.rail('trim',wire,.0065,4,cork)
}
function stack(b,name,lo,rect){
  const data=survey.caps[name]
  const f=box(data),h=data[2],w=data[3],d=data[4]
  const embedded=name==='end'||name==='flue'
  const r=w/2-(embedded?.038:.058),k=d/2-(embedded?.016:.062)
  b.prism('trim',f,-r,r,lo,h-.059,-k,k,lime)
  // The plaster return faces the tower. Cropped patches use fixed UVs.
  if(!embedded)plane(b,f,-r,r,lo,h-.067,k+.012,rect,1.017)
  if(name==='end')returns(b)
  if(name==='bay'){
    // Rectangular inspection doors under the cowl. Bevels return into
    // the inset, with an unlit inner frame.
    for(const [a,c,y] of [[-.064,.175,.901],[.227,.378,.731]]){
      b.prism('trim',f,a-.014,c+.013,h-y-.012,h-.392,k+.004,k+.023,cork)
      b.prism('trim',f,a,c,h-y,h-.413,k+.024,k+.026,char)
    }
  }
  if(name==='end'){
    // Exposed plaster under the red strap down to the sloped flashing.
    for(const j of [-1,1]){
      b.prism('trim',f,j*r-.028,j*r+.028,h-.305,h-.263,-k-.028,k+.029,strap)
    }
    for(const t of [.512,.786])b.prism('trim',f,-.384,-.314,h-t-.035,h-t+.014,k+.004,k+.024,iron)
    for(const [u,s,t] of [[1.178,.234,.519],[1.555,.291,.423]]){
      const bottom=h-1.129-(u-1.178)*.354
      for(const i of [-1,1])for(const j of [-1,1]){
        b.line('trim',f(u+i*s/2,bottom,-.101+j*.146),f(u+i*s/2,bottom+t,-.101+j*.146),.014,5,iron)
      }
      b.prism('trim',f,u-s*.565,u+s*.565,bottom+t,bottom+t+.021,-.31,.108,u<1.4?strap:iron)
      b.prism('trim',f,u-s*.576,u+s*.576,bottom-.371,bottom+.107,-.296,.103,char)
    }
  }
  if(name==='rear'){
    b.prism('trim',f,.027,.258,h-.502,h-.263,k+.023,k+.041,char)
    b.face('trim',f(-.392,h-.372,k),f(.127,h-.372,k),f(.131,h-.433,k+.522),f(-.414,h-.433,k+.522),clay)
    b.prism('trim',f,-.341,.081,h-.658,h-.411,k+.038,k+.368,iron)
  }
  crown(b,name,f,h,w,d)
}

export function chimneys(b,id){
  const rows=plaster.filter(row=>row[1]===id)
  for(const [key,,low,rect] of rows)stack(b,key,low,rect)
  return rows.length
}
