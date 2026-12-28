// The 2012 Politecnico survey is published as plates, without a mesh.
// The drawing coordinates here refer to Fig. 02 (1024 x 510). The
// gilded sheet, clouds, palms, folds and face are modelled separately.
import {TAU,GOLD,oval,curve} from './stone.js'

import {apparatus} from './gilt.js'

const leaf=0xd2a040,edge=0xffce6b,deep=0x996321,cloud=0xb68736
function pt(u,v,z=0){return [(u-901)/464,(476-v)/464,z/464]}
function row(n,fn){return Array.from({length:n},(_,j)=>fn(TAU*j/n))}
function shell(b,x,y,z,w,h,d,col,n=8,m=5){
  const rows=[]
  for(let i=0;i<=m;i++){
    const t=(i/m-.5)*Math.PI*.985,k=Math.cos(t)
    rows.push(row(n,a=>pt(x+w*k*Math.cos(a),y-h*Math.sin(t),z+d*k*Math.sin(a))))
  }
  b.skin(rows,col,GOLD)
}
function stroke(b,p,r,col,sides=6){
  if(b.level>1)return b.sweep(p.map(a=>pt(...a)),r.map(x=>x/464),col,GOLD,sides,3)
  for(let j=1;j<p.length;j++)b.rod(pt(...p[j-1]),pt(...p[j]),r[j-1]/464,col,sides,r[j]/464,GOLD)
}
function fold(b,profile,n=24,frequency=5,col=leaf){
  const rows=profile.map(([x,y,z,w,d,offset=0,angle=0,weight=.081])=>row(n,t=>{
    const c=Math.cos(t),s=Math.sin(t)
    const k=1+weight*(Math.sin(frequency*t+offset)+.35*Math.cos((frequency+3)*t+offset))
    return pt(x+w*k*c,y+angle*c,z+d*k*s)
  }))
  b.skin(rows,col,GOLD)
}
function head(b,n){
  // The chin, nose and hairline are separate from the back of the head.
  // Recheck the three-quarter turn against the May 2022 telephoto series.
  fold(b,[[903,118,-2,19,15],[904,106,-1,13,14],[906,97,-1,12,13],
    [906,91,-3,14,14],[905,86,-5,14,13]],n,4)
  b.at(...pt(905,476,-6),-.577,v=>{
    const rings=[
      [105,4,10,6],[102,11,11,11],[99,14,10,15],[96,16,8,18],
      [93,17,6,20],[90,18.8,4,23],[86,20,2,24],[83,20.4,2,24],
      [80,20.7,1,24],[77,21,-.1,24],[74,21.1,0,24.1],[71,21,0,25],
      [68,21,0,24],[64,20,0,22],[60,18,-1,21],[57,14,-1,17],
      [55,11,-2,13],[53,6,-2,7],[52,1,-2,1]
    ]
    const face=rings.map(([y,w,z,d])=>row(n,t=>{
      const x=w*Math.cos(t),f=Math.max(0,Math.sin(t))
      const bump=(cx,cy,sx,sy)=>Math.exp(-(((Math.abs(x)-cx)/sx)**2+((y-cy)/sy)**2))
      const cheek=3.1*bump(10,85,6.5,6)-2.04*bump(9,77,5,3.9)
      const jaw=2.04*bump(0,97,6,4)+1.8*bump(0,91,6,4)
      const brow=2.1*bump(9,72,7,2.3)+2.4*bump(0,79,4,7)
      const chin=y>90?(1-f)*(y-90)*.25:0
      return pt(901+x,y-chin,z+d*Math.sin(t)+f*(cheek+jaw+brow))
    }))
    v.skin(face,leaf,GOLD)
    stroke(v,[[901,74,24],[901,80,28],[901,85,31],[901,87,33],[901,89,27]],
      [2.1,2.35,2.52,3.15,2.11],leaf)
    if(b.level<2)return
    for(const s of [-1,1]){
      const x=901+8.24*s
      shell(v,901+3.23*s,87.9,29,2.23,1.36,2.11,leaf,11,5)
      shell(v,x,77.9,21.58,4.62,1.53,2.12,deep,12,5)
      shell(v,x,78.78,22.68,3.82,1.02,1.63,leaf,12,5)
      stroke(v,[[901+3*s,74.4,24],[x,72,23.8],[x+5*s,73.3,19.8],[x+8*s,76,17]],
        [.76,1.38,1.03,.36],deep,7)
      stroke(v,[[901+4*s,78.4,24],[x,76.95,24],[x+3*s,77,22],[x+6*s,78,20]],
        [.26,.92,.87,.24],edge,6)
      shell(v,901+20.13*s,83,1,3.92,6.68,4.2,leaf,11,7)
      stroke(v,[[901+18*s,80,3],[901+21*s,78,2],[901+23*s,83,4],[901+21*s,88,4]],
        [.41,1.43,1.47,.66],edge,6)
    }
    stroke(v,[[894,92,25.7],[899,91.3,28.4],[901,91.8,28.8],[903,91.3,28.4],
      [908,92,25.7]],[.33,.86,.69,.86,.35],deep,7)
    shell(v,901,93.44,27.73,5.48,1.49,1.64,leaf,13,6)
  })
  // The long swept locks drop behind the ear on the turned side.
  shell(b,914,77,-14,20.93,26.49,19,cloud,n,9)
  for(let j=0;j<(n<20?2:6);j++){
    const k=1.8*j
    stroke(b,[[884+k,67-k*.4,6-k],[894+k,57-k*.24,8-k],[909+k,55-k*.21,8-k],
      [921+k,65-k*.67,8-k],[928+k*.6,70,4-k],[928+k*.96,80,k-5],
      [923+k*.94,96,k-6],[927+k,105,k-8],[937+k*.72,111,k-4]],
      [1.43,2.28,3.31,3.12,2.08,3.18,3.46,2.41,.91],j%3?leaf:cloud,7)
  }
  for(let j=0;j<3;j++){
    const x=892-j*3
    stroke(b,[[900,56,-2],[x,60,-7],[x-5,74,-8],[x-6,87,-1],[x-8,104,-4],[x-13,117,-8]],
      [1.43,3.42,3.86,3.32,3.71,.93],j===1?leaf:cloud)
  }
}
function hands(b,hi){
  for(let side=0;side<2;side++){
    const sleeve=side?[[944,130,-9],[955,154,-13],[965,181,-12],[977,201,-8],[993,228,-5],[1004,248,-4]]:
      [[870,126,4],[859,146,7],[848,172,14],[837,185,26],[815,199,39],[801,204,43]]
    stroke(b,sleeve,[17.8,14.8,12,14.1,11,6.91],leaf,hi?12:7)
    shell(b,...sleeve[0],15.29,18.6,18.77,leaf,hi?13:6,hi?9:4)
    for(let i=1;i<5;i++){
      const [x,y,z]=sleeve[i]
      shell(b,x,y,z,17-i,11.1,16-i,leaf,hi?10:6,hi?6:3)
    }
    if(hi){
      for(const i of [2,3,4]){
        const [x,y,z]=sleeve[i]
        stroke(b,[[x-11,y+(side?3:-2),z+8],[x,y-4,z+14],[x+10,y-(side?7:-6),z+8]],
          [1,3,1.4],edge)
      }
    }
    const palm=side?[1010,252,-4]:[793,201,44]
    shell(b,...palm,10,8.4,6.3,leaf,hi?9:6)
    const fingers=side?[[1028,249,-2],[1031,263,3],[1025,269,5],[1019,270,5],[1013,267,3]]:
      [[776,195,51],[773,209,50],[776,212,49],[782,214,47],[789,213,43]]
    for(let i=0;i<5;i++){
      const p=fingers[i],q=p.map((v,j)=>(v+palm[j])*.5+(j===2?2.6:j===1&&i?1.8:0))
      stroke(b,[palm,q,p],[3.68,2.61-i*.08,1.48],leaf,hi?6:4)
      if(hi)shell(b,...p,1.46,1.51,1.41,edge,5,3)
    }
  }
}
function drapes(b,hi){
  // The mantle crosses from the high left shoulder to the opposite hip.
  // The hem on that side hangs free, well clear of the legs.
  const n=hi?42:18
  fold(b,[[900,407,0,54,41,3,0,.15],[896,386,-3,43,41,3,4,.15],[901,362,-2,31,33,4,-16,.21],
    [906,338,-3,32,32,5,-7,.186],[899,313,1,40,34,6,-2,.17],[897,285,8,39,36,6.6,7,.102],
    [899,264,3,48,38,7.07,8,.078],[908,227,0,45,33,7.6,8,.093],[906,185,-3,40,29,8,-4],
    [908,153,5,44,36,8.67,7],[907,127,2,45,32,9.31,3],[904,111,-1,30,27,10.41,4],
    [904,103,0,15,10,10.9,3]],n,9,leaf)
  fold(b,[[918,325,-5,48,36,1,-13,.14],[913,312,-2,54,42,2,-1,.158],[909,275,-4,53,40,2.7,3,.128],
    [908,244,-5,51,40,2.8,10,.13],[905,198,-2,48,30,3.4,3,.077],[898,177,-4,37,36,4.6,-8]],n,7,leaf)
  for(let i=0;i<3;i++){
    const y=112+i*9
    stroke(b,[[874,y-1,9],[890,y+10,29],[904,y+12,34],[918,y+7,31],[937,y-2,11]],
      [2.1,4.8,6.1,4,1.4],i===0?edge:i===1?deep:leaf,hi?8:5)
  }
  fold(b,[[837,268,34,6,4],[840,263,32,15,16,.3,-1],[852,249,34,23,23,.63,-4],
    [861,227,30,24,21,.41,4],[869,214,27,17,14,.57,-3],[893,199,24,8,8]],hi?26:11,6)
  const fabric=[]
  const m=hi?29:13
  for(let j=0;j<=m;j++){
    const t=j/m,s=1-t
    const cx=836*s+947*t-7*Math.sin(Math.PI*t),cy=281*s+174*t-16*Math.sin(Math.PI*t)
    const z=35*s+19*t+22*Math.sin(Math.PI*t)
    // Gathered mantle. The ends tuck under the robe at the hip and
    // shoulder. Vary width and direction of the folds across the body.
    fabric.push(row(hi?36:16,a=>{
      const f=1+.197*Math.cos(9*a+Math.sin(4*t)+.338*Math.cos(8*t))
      const w=3+16.93*Math.sin(Math.PI*t)**.56
      return pt(cx+w*.57*Math.cos(a),cy+w*.79*Math.cos(a),z+f*w*.653*Math.sin(a))
    }))
  }
  b.skin(fabric,leaf,GOLD)
  const hem=[]
  for(let j=0;j<=m;j++){
    const t=j/m,top=1-t
    hem.push(row(hi?34:14,a=>{
      const r=4.2+19.6*Math.sin(.65*Math.PI*t)
      const u=Math.cos(a),v=Math.sin(a)
      const x=938*top+956*t+u*r-7*Math.sin(Math.PI*t)
      const y=163*top+325*t+t*t*(21*u+8*Math.sin(4*a))
      const z=16*top-14*t+r*v*(.96+.13*Math.sin(7*a+4*t))
      return pt(x,y,z)
    }))
  }
  b.skin(hem,leaf,GOLD)
  if(!hi)return
  for(let j=0;j<4;j++){
    const y=151+j*12
    stroke(b,[[869,y-17,8],[890,y-1,28],[913,y+11,29],[935,y+11,16]],[1.57,3.82,3.27,1.42],j===2?cloud:leaf)
    stroke(b,[[873,y+49,25],[904,y+88,41],[929,y+98,38],[948,y+77,16]],[2.1,5.6,5.1,2.76],leaf)
    stroke(b,[[876+11*j,396,29],[885+11*j,373,26],[901+9*j,341,23],[904+10*j,312,23]],
      [5.41,6,4.44,1.2],j%2?leaf:edge)
  }
}
function platform(b,hi){
  // Cloud bank including cherub heads at the front of the pedestal.
  for(let i=0;i<12;i++){
    const a=TAU*i/12,x=900+49*Math.cos(a),z=41*Math.sin(a)
    const h=6*Math.cos(3*a)
    shell(b,x,429+h,z,22.29,30.2,20.33,leaf,hi?11:6,hi?7:4)
    shell(b,x,447-h,z,19.01,21.9,15.19,cloud,hi?10:6,hi?6:4)
  }
  shell(b,900,452,0,57,24,54,cloud,hi?16:9)
  shell(b,900,413,0,57,21.9,52,leaf,hi?14:7)
  if(!hi)return
  for(const [x,y,z] of [[850,439,33],[874,415,49],[913,403,49],[949,399,23],[936,438,48]]){
    shell(b,x,y,z,12.9,14,12.2,leaf,9,6)
    shell(b,x-1.86,y+3.88,z+7.16,10.7,10.3,6.4,edge,8,6)
    for(let k=0;k<5;k++){
      const a=Math.PI*k/4
      shell(b,x+11.8*Math.cos(a),y-12.1*Math.sin(a),z+6.9,4.4,6.1,3.8,cloud,6,3)
    }
  }
  for(let j=0;j<4;j++){
    const x=847+j*24,y=447+6*Math.cos(j*4)
    stroke(b,[[x-7,y-8,43],[x,y+4,53],[x+6,y+9,58],[x+15,y+4,61],[x+15,y-6,56],[x+8,y-3,54]],
      [2.26,4.44,4.03,4.21,3.71,1.34],edge)
  }
}
function crown(b,hi){
  const center=pt(910,52,-15)
  b.band(oval(center[0],center[1],40/464,40/464,36),center[2],.0022,.005,deep,GOLD)
  for(let j=0;j<12;j++){
    const a=TAU*j/12,x=910+40*Math.sin(a),y=52-40*Math.cos(a)
    const star=Array.from({length:16},(_,i)=>{
      const t=TAU*i/16+a,r=i%2?3.8:8.72
      return pt(x+Math.cos(t)*r,y+Math.sin(t)*r).slice(0,2)
    })
    b.polygon(star,-.029,.006,edge,GOLD)
    if(hi)for(let i=0;i<16;i++){
      b.face([...star[i],-.026],[...star[(i+1)%16],-.026],pt(x,y,-6.72),null,leaf,GOLD)
    }
  }
  for(const x of [876,946]){
    const k=x<910?1:-1
    stroke(b,[[x,68,-15],[x+3*k,95,-15],[x+6*k,118,-12]],[.92,.93,1.07],deep,4)
  }
}
export function madonnina(b){
  const hi=b.level===2
  drapes(b,hi)
  hands(b,hi)
  head(b,hi?24:12)
  platform(b,hi)
  crown(b,hi)
  apparatus(b)
}
