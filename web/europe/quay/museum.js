import fit from '../../../scripts/europe/prague/museum.json'
import {faces,uv,workshopAt,b0,t0,b1,t1,sole,belt} from './form.js'
import {opening} from './elevations.js'
import {sign,cutMetal} from './letters.js'

// End bay, Křižovnické nám. 3. Widths from the pilaster rhythm and
// backprojection of ks34L. The top of its wall steps down by about 2 m.
// Photo of the doorway: qw71L (2015). The dark-room perspective is
// confined to the upper half; no room is accessible beyond the sill.
const f=faces[2],{back}=f
const at=(a,h,d=0)=>f.at(x+(a-x)*width/1.512,h+Math.max(-.092,Math.min(0,(h-landing)*((dh/(9.574-landing))-1))),d)
const [x,landing,width,wx,,,,,gate,dh,ww]=fit.params
const top=7.808
const front=2.023,pitch=(gate-front)/7
function facade(k){
  const {block,run,rod}=workshopAt(k,f.at)
  const trim=workshopAt(k,at)
  const a=f.r-.039,b=x+1.843
  const collar=(base,co)=>co.map(([h,d])=>[base+h,d])
  block(a,b,9.54,b0,-.66,-.011,'lime')
  block(a,b,t0,b1,-.66,-.008)
  block(a,b,t1,21.937,-.66,-.006)
  for(const [j,bot,t] of [[1,b0,t0],[2,b1,t1]]){
    opening(k,{...f,i:0,at:(a,h,d)=>f.at(wx+(a-wx)*ww/1.18646,h,d)},wx,j,0,0)
    for(const [s,e]of [[a,wx-ww*.494],[wx+ww*.494,b]])block(s,e,bot,t,-.661,-.008)
  }
  for(const h of [12.414,13.89,16.946,18.371])for(const [s,e]of [[a,wx-.613],[wx+.613,b]])
    block(s,e,h,h+.041,-.012,.054,'lime',.882)
  run(a,b,collar(belt,[[-.31,-.011],[-.292,.126],[-.237,.131],[-.21,.235],[-.16,.236],
    [-.091,.33],[-.044,.333],[0,.408],[.05,.022]]))
  run(a,b,[[21.836,-.032],[21.878,.092],[21.926,.158],[22.015,.17],[22.064,-.724]])
  rod([[a,22.02,.125],[b,22.02,.125]],.039)
  for(const side of [-1,1]){
    const h=x+side*width/2
    const outer=side<0?a:x+1.746
    block(Math.min(h,outer),Math.max(h,outer),4.74,9.594,-.631,-.007,'stone',.866)
    const l=x+.749*side,r=x+1.244*side
    trim.plate('jamb',r,l,6.882,9.63,.173,.891,'pediment')
    trim.block(Math.min(l,r),Math.max(l,r),6.702,9.631,-.336,.165,'stone',.822,'stones',true)
    for(const [u,w,t]of [[.765,.043,.211],[.879,.037,.215],[1.101,.049,.192],[1.221,.041,.189]]){
      const s=x+u*side
      trim.block(s-w*.5,s+w*.5,6.914,9.643,.159,t,'stone',.94)
    }
    trim.block(x- .31+side*1.015,x+.31+side*1.015,6.65,7.034,-.08,.224,'stone',.66)
    for(let i=0;i<7;i++){
      const q=x+side*1.382
      trim.block(q-.139,q+.139,7+i*.489,7.48+i*.489,-.091,.026,'stone')
    }
  }
  const half=1.539
  // Upper volute, keystone, inscription and shield are a single relief.
  // Preserve the outline of the moulding above the arch.
  k.grid('pediment',94,65,(s,t)=>{
    const e=Math.abs((s-.5)*2)
    const arc=Math.sqrt(Math.max(0,1-((e-.377)/.328)**2))
    const u=Math.min(.999,t,.606+.011*(e<.71)+.368*arc+.399*(e<=.263))
    const boss=1-Math.min(1,Math.max(0,(e-.14)/.152))
    const depth=.183+.089*arc+.176*boss+.023*Math.sin(57*u)*(e>.225&&u>.48)
    return [...at(x+(s*2-1)*half,9.574+1.576*u,depth),...uv('arch',s,u,.937)]
  })
  for(const side of [-1,1])trim.rod(Array.from({length:23},(_,j)=>{
    const t=j/22*Math.PI*.64-.57
    return [x+side*(.605+.453*Math.sin(t)),10.546+.524*Math.cos(t),.261]
  }),.047,0xb5a48f,'iron',9)
  trim.plate('address',x+1.189,x+1.463,9.591,9.887,.252,1.127,'glass')
  for(const [y,r]of [[9.593,.059],[9.702,.076],[9.883,.047]])
    trim.block(x-1.254,x+1.254,y-r*.5,y+r*.5,.153,.188,'stone',.93)
  // The cross is cut out, with a red six-point star below it.
  trim.rod([[x,10.996,.289],[x,11.665,.27]],.019,0x3e3635)
  const point=(p,d)=>at(x+p.x,11.196+p.y,.301+d)
  const star=Array.from({length:12},(_,i)=>[Math.sin(i*Math.PI/6)*(i%2?.051:.097),Math.cos(i*Math.PI/6)*(i%2?.051:.097)])
  cutMetal(k,star,null,point,0x9f293f,.038)
  const cr=[[-.025,-.317],[-.077,-.335],[-.036,-.273],[-.036,.021],[-.155,.021],[-.195,-.029],
    [-.18,.047],[-.207,.109],[-.15,.084],[-.036,.084],[-.036,.257],[-.063,.298],[0,.28],
    [.063,.298],[.036,.257],[.036,.084],[.15,.084],[.207,.109],[.18,.047],[.195,-.029],
    [.155,.021],[.036,.021],[.036,-.273],[.077,-.335],[.025,-.317]]
  cutMetal(k,cr,null,(p,d)=>at(x+p.x,11.569+p.y,.303+d),0xa42b41,.039)
  const w=.756,y=9.583-1.988
  // Look through a short reveal, retaining a raised wooden threshold.
  trim.plate('passage',x-w,x+w,y,9.583,-.341,1.04,'passage')
  for(let j=0;j<5;j++){
    const a=x-w+j*w*.4
    k.quad('iron',at(a,landing,-.342),at(a+.306,landing,-.342),at(a+.306,y,-.342),at(a,y,-.342),[0x291a11,0x503326,0x4d2d1d,0x55321d,0x291e19][j])
  }
  for(let j=0;j<2;j++)for(const side of [-1,1]){
    const u=x+side*.235,v=landing+j*.363+.091
    trim.block(u-.19,u+.19,v,v+.312,-.356,-.327,'stone',.035,'stones')
    for(const h of [v,v+.314])trim.rod([[u-.205,h,-.309],[u+.205,h,-.309]],.014,0x7c4c2e)
  }
  for(const s of [-1,1])for(const h of [.021,.455,.677]){
    const u=x+s*h
    trim.rod([[u,landing,-.304],[u,h>.596?9.58:y,-.304]],.031,0x53351f)
  }
  trim.block(x-w,x+w,landing-.151,landing+.087,-.406,.253,'stone',.594,'stones',true)
}

const ramp=(u,d)=>8.616+.07*Math.max(0,Math.min(1,1-u/15))-.038*Math.max(0,Math.min(1,(u-18)/5))
const lip=u=>4.951-u*.0254
const stone=0x7f7466
function steps(k){
  const {block,rod}=workshopAt(k,f.at)
  const lo=24.417,hi=27.519
  block(lo,hi,5.931,landing,-.242,front+.022,'stone',.509,'stones',true)
  for(let j=0;j<6;j++)for(let i=0;i<4;i++){
    const a=lo+j*.534,d=.041+.491*i
    block(a,a+.526,landing-.05,landing+.023,d,d+.484,'stone',.574,'stones')
  }
  // The solid base behind the east rail and the return at the church.
  block(27.38,28.508,4.817,7.772,1.798,4.712,'wall',.673,'stones',true)
  block(27.37,28.494,7.741,7.796,2.223,4.709,'stone',.859,'stones',true)
  const eastEdge=workshopAt(k,(a,y,d)=>f.at(28.487+d,y,a))
  eastEdge.block(2.13,4.731,5.01,7.777,-.093,.058,'wall',.565,'stones',true)
  for(let j=0;j<2;j++)for(let i=0;i<5;i++){
    const start=2.164+i*.516,h=6.847+j*.443
    eastEdge.block(start,start+.511,h,h+.439,-.031,.068,'stone',.654,'stones')
  }
  const east=workshopAt(k,(u,y,d)=>f.at(27.428-.013*u-d,y,u))
  for(let i=0;i<2;i++)for(let j=0;j<9;j++){
    const y=6.994+j*.483
    east.block(.256+i*.812,1.057+i*.812,y,y+.472,-.426,.092,'wall',.635,'stones',true)
  }
  for(let j=0;j<7;j++){
    const start=front+j*pitch,y=landing+(j+1)*(top-landing)/7
    block(lo,hi,6.212,y-.039,start,start+pitch+.005,'stone',.616,'stones',true)
    block(lo-.011,hi+.011,y-.047,y,start-.022,start+pitch+.008,'stone',.922,'stones',true)
    rod([[lo,y-.018,start-.019],[hi,y-.018,start-.019]],.013,stone)
  }
  block(lo,hi,6.423,top,gate-.034,gate+.735,'stone',.836,'stones',true)
  // Threshold transition abuts the smaller square mosaic of the church.
  k.grid('stones',16,6,(s,t)=>{
    const u=lo+(hi-lo)*s,d=gate+.696+t*.962
    return [...f.at(u,top+.003+(u<25.15?.202*(25.15-u):-.014)*t,d),...uv('stone',s,t,.851)]
  })
  block(23.655,lo+.038,5.177,8.592,-.328,gate+.386,'stone',.731,'stones',true)
  for(let i=0;i<9;i++){
    const h=5.12+i*.395
    block(23.551,lo+.101,h,h+.386,.081,gate+.399,'wall',.741,'stones',true)
  }
  block(23.477,lo+.139,8.66,8.733,gate-.375,gate+.512,'stone',.889,'stones',true)
  block(23.584,lo+.155,7.556,8.701,gate-.058,gate+1.013,'wall',.817,'stones',true)
  for(let j=0;j<7;j++){
    const y=5.788+j*.421
    block(23.38,24.57,y,y+.405,gate+.784,gate+1.031,'wall',.736,'stones',true)
  }
  block(23.337,24.617,8.686,8.779,gate+.781,gate+1.058,'stone',.929,'stones',true)
  const side=workshopAt(k,(a,h,d)=>f.at(lo+d,h,gate-a))
  for(let i=0;i<4;i++)for(let j=0;j<5;j++)
    side.block(i*1.11,i*1.11+1.09,6.368+j*.466,6.82+j*.466,-.079,.139,'stone',.863,'stones',true)
  // The broad rail pad at left abuts the older, lower masonry run.
  for(let j=0;j<4;j++){
    const d=gate-.308-j*.894,u=lo-.085
    block(u-.2,u+.196,8.621,8.749,d-.89,d,'stone',.901,'stones',true)
  }
}
function court(k){
  // 2023 oblique mesh along the window wall has a discontinuity:
  // court floor y=4.73 to 5.05 m, promenade y=8.55 to 8.71 m.
  // The old triangular city mesh sloped through the window openings.
  const rim=(u,h,t)=>f.at(u,ramp(u)+h,lip(u)+t)
  for(let j=0;j<20;j++){
    const a=-.274+j*1.211
    for(let i=0;i<7;i++){
      k.grid('stones',1,1,(p,q)=>{
        const u=a+p*1.211,d=-.112+((q+i)/7)*(lip(u)+.363)
        const h=4.94+.112*Math.cos(u*.325)+Math.max(0,u-18)*.043
        return [...f.at(u,h,d),...uv('stone',p,q,.38)]
      })
      for(const t of [-.217,.181])k.grid('stones',1,1,(p,q)=>{
        const u=a+1.211*p
        return [...rim(u,-4.421+(i+q)*.621,t),...uv('wall',p,q,.426+i*.042)]
      })
    }
    for(const [c,d,e,h]of [[-.23,-.211,.046,-.211],[.046,-.211,.052,.193],[.052,.193,-.23,.193]]){
      k.grid('stones',1,1,(p,q)=>[...rim(a+(p*.994+.003)*1.211,q?e:c,q?h:d),...uv('stone',p,q,.897)])
    }
  }
  // The floor below the bridge-side projecting wing closes the corner.
  const {block}=workshopAt(k,f.at)
  block(-.575,-.11,4.21,8.686,-.081,5.145,'wall',.944,'plaster',true)
  block(23.359,24.5,4.217,8.583,-.127,4.414,'wall',.591,'plaster',true)
}
export {lip as courtEdge,ramp as courtLevel}
export function museum(k){
  court(k)
  steps(k)
  facade(k)
  sign(k)
}
const near=(x,z)=>x>155&&x<190&&z>5&&z<21
const corridor=(u,d)=>u>24.469&&u<27.421&&d>.302&&d<6.063
export function museumGround(x,z){
  if(!near(x,z))return null
  const [u,d]=back(x,z)
  if(!corridor(u,d))return null
  if(d>gate+.697)return top+(u<25.15?.202*(25.15-u):-.014)*(d-gate-.697)
  return landing+(top-landing)/7*Math.min(7,Math.max(0,1+Math.floor((d-front+.018)/pitch)))
}
export function museumLimit(X,z){
  if(!near(X,z))return false
  const [u,d]=back(X,z)
  if(u>27.181&&u<28.483&&d>1.89&&d<4.756)return true
  if(u>-.186&&u<23.86&&d>-.165&&d<lip(u)+.096)return true
  if(u>=23.86&&u<24.648&&d>-.166&&d<5.351)return true
  if(u>24.53&&u<27.535&&d>-.781&&d<=.311)return true
  if(u>27.153&&u<27.58&&d>-.234&&d<1.936+Math.max(0,u-26.245)*.456)return true
  return u>27.273&&u<27.719&&d>.95&&d<4.725
}
export function museumHeight(x,z){
  if(!near(x,z))return -Infinity
  const [u,d]=back(x,z)
  if(u>-.172&&u<24.043&&Math.abs(d-lip(u))<.149)return 10.063
  if(u>=23.83&&u<24.655&&d>0&&d<4.922)return 10.073
  if(u>24.472&&u<27.552&&Math.abs(d-gate)<.113)return 11.204
  if(u>24.823&&u<27.572&&d>-.78&&d<.374)return 22.027
  return museumGround(x,z)??-Infinity
}
