// The joints and pediments follow the measured bays individually. The
// open upper sash, shutters and reliefs share the source masonry's UVs.
import {mix} from '../vitus/mesh.js'
import {axes,levels,limits,walls,profiles,beads,crowns} from './frame.js'

export function faceMap(b,k) {
  const f=walls[k],key=['court','returnWall','shop','street'][k]
  const [left,right]=limits[k],[y0,y1]=[[12.08,28.1],[12.67,24.686],[8.24,29.74],[11.35,24.686]][k]
  const uv=(x,y)=>[(x-left)/(right-left),(y1-y)/(y1-y0)]
  const mult=[1.013,.826,1.054,1.153][k]
  function patch(x,r,y,h,d=0,light=1){
    if(r-x<.0005||h-y<.0001)return
    b.grid(key,1,1,(u,v)=>f(mix(x,r,u),mix(y,h,v),d),
      (u,v)=>uv(mix(x,r,u),mix(y,h,v)),light*mult)
  }
  function raised(x,r,y,h,d,light=1,first=0){
    patch(x,r,y,h,d,light)
    for(const u of [x,r])b.face('plaster',f(u,y,first),f(u,y,d),f(u,h,d),f(u,h,first),d>0?.713:.497)
    for(const v of [y,h])b.face('plaster',f(x,v,first),f(r,v,first),f(r,v,d),f(x,v,d),v===h?.91:.546)
  }
  function band(lo,hi,holes){
    let a=left
    for(const [x,w,fn]of holes){
      const l=x-w,c=x+w
      patch(a,l,lo,hi)
      fn(l,c,lo,hi)
      a=c
    }
    patch(a,right,lo,hi)
  }
  function curve(p,n,front,base,shade=1,edge='trim'){
    b.grid(key,n,1,(s,v)=>f(...p(s,v),front),(s,v)=>uv(...p(s,v)),shade*mult)
    for(const i of [0,1])b.grid(edge,n,1,(s,v)=>f(...p(s,i),mix(front,base,v)),null,i?.98:.523)
    for(const i of [0,1])b.grid(edge,1,1,(s,v)=>f(...p(i,s),mix(front,base,v)),null,.723)
  }
  return {b,k,f,key,left,right,uv,band,patch,raised,curve}
}

function head(info,x,y,r,style){
  const {b,f,curve}=info
  const middle=2*r
  const shape=s=>{
    const t=Math.abs(2*s-1)
    if(style==='segment')return .276-.338*t*t
    if(style==='peak')return .344*(1-t)+.041
    // The middle bay on the lower floor faces the street with a
    // shallow broken curve, preserved by the survey control.
    return .255*Math.exp(-3.2*t*t)+.032*Math.sin(3.2*t)
  }
  for(const [base,h,d,w,shade] of [[-.045,.056,.126,.913,.85],[.011,.126,.193,.966,1.037],
      [.136,.043,.267,1,.953]]){
    const q=(s,v)=>[x+(s-.5)*middle*w,y+shape(s)+base+v*h]
    curve(q,style==='peak'?4:15,d,0,shade)
  }
  for(const dir of [-1,1]){
    // Short return of the scroll at both ends of the curved hood.
    const a=x+r*dir*.941,h=y+shape(0)+.019
    if(style==='segment'){
      const pts=[]
      for(let i=0;i<=16;i++){
        const t=i/16,ang=-1.2+t*6.832
        const radius=.077*(1-.646*t)
        pts.push(f(a+dir*radius*Math.cos(ang),h+radius*Math.sin(ang),.204))
      }
      b.rail('trim',pts,.018,5,.816)
    }
    b.prism('trim',f,a-.05,a+.052,h-.041,h+.029,.013,.138,.853)
  }
}

function sash(info,row,x,l,r,y,h){
  const {b,f,raised,k}=info
  const recessed=row===0?.102:.139
  const w=r-l
  raised(l,r,y,h,-recessed,.969)
  const frame=(a,c,v,t,d,light=1)=>raised(a,c,v,t,d,light,-recessed)
  for(const u of [l,r-.051])frame(u,u+.051,y,h,.037)
  for(const v of [y,h-.061])frame(l,r,v,v+.061,.032)
  const sill=row===0?.111:.154
  frame(l-.119,r+.119,y-.066,y+.031,sill,.946)
  const divider=row===0?h-.497:h-.726
  frame(l,r,divider-.033,divider+.037,-recessed+.042)
  // In the 2020 plate the lower sash of the fifth middle window is
  // fully open. Leave that black recess clear.
  const open=k===0&&row===1&&x===axes[k][4]
  frame(x-.021,x+.021,open?divider:y, h,-recessed+.034)
  if(row===0&&w>1.104){
    for(const u of [x-.253,x+.253])frame(u-.011,u+.011,y,h,-recessed+.017)
  }
  if(row!==0){
    for(const sign of [-1,1]){
      const u=x+sign*(w*.5+.098)
      raised(u-.042,u+.042,y+.051,h-.016,.073)
      raised(u-.064,u+.064,h-.014,h+.076,.103)
    }
    raised(l-.129,r+.129,h,h+.086,.071)
    const peak=k===2||k===3&&(x===axes[k][0]||x===axes[k].at(-1))
    const style=row===1?'segment':peak?'peak':'curve'
    head(info,x,h+(row===1?.418:.594),row===1?.886:.834,style)
  }
}

function ornament(info){
  const {b,k,f,left,right,band,raised,patch}=info
  const windows=axes[k]
  let start=12.85
  // Bounds at the outer edges of the glazing, in world Y.
  for(const [index,base,top,w]of [[2,14.39,16.68,.558],[1,18.59,20.765,.555],[0,22.326,23.752,.568]]){
    const y=base+levels[index]-[23.034,19.652,15.524][index]
    const h=top+y-base
    patch(left,right,start,y)
    band(y,h,windows.map(x=>[x,w,(l,r)=>sash(info,index,x,l,r,y,h)]))
    start=h
  }
  patch(left,right,start,24.394)
  // The four shop corners and junction with the school are quoined.
  const a=k===2?0:1
  for(const edge of [left,right]){
    if(edge===left&&!a||k===1&&edge===right)continue
    const sign=edge===left?1:-1
    const width=[.625,.603,.584,.721][k]
    let j=0
    for(let y=12.861;y<24.17;y+=.467){
      const end=edge+sign*(width+(j++%2?.049:0))
      raised(Math.min(edge,end),Math.max(edge,end),y,Math.min(y+.458,24.186),.066,.99)
    }
  }
  for(const [y,h,d]of [[12.851,12.946,.081],[14.114,14.194,.118],[14.194,14.249,.162],
      [22.093,22.177,.121],[24.041,24.188,.134],[24.188,24.255,.253],[24.255,24.368,.347]])
    raised(left,right,y,h,d)
  // The small rounded tiles form the visible underside of the eave.
  const n=Math.round((right-left)/.204)
  for(let i=0;i<n;i++){
    const x=mix(left,right,(i+.5)/n)
    b.line('eave',f(x,24.431,-.18),f(x,24.349,.448),.068,6,.883)
  }
  b.prism('eave',f,left,right,24.334,24.407,-.184,.395,.78)
  if(k===1||k===3){
    b.prism('plaster',f,left,right,24.39,25.051,-.386,.006,.984)
    b.prism('zinc',f,left,right,25.004,25.071,-.512,.051,.862)
  }
  if(k===0){
    b.line('iron',f(.067,7.668,.126),f(.067,24.23,.126),.074,8)
    b.line('iron',f(right-.043,8.153,.147),f(right-.043,24.234,.147),.083,8)
  }
}

function shutters(info,x,y,w,h){
  const {b,f,curve,raised}=info
  const profile=s=>y+h+.09*(1-(2*s-1)**2)
  const q=(t,v)=>[x+mix(-w,w,t),mix(y,profile(t),v)]
  curve(q,10,.054,.015,.947)
  for(let i=0;i<2;i++){
    const a=x+(i-1)*w,c=a+w
    raised(a,c,y,y+.032,.084)
    for(const u of [a+.011,c-.042])raised(u,u+.031,y,y+h,.076)
    for(let j=0;j<15;j++){
      const z=y+.024+j*(h-.049)/15
      const p=v=>f(v,z,.067)
      b.face('shutter',p(a+.048),p(c-.048),f(c-.048,z+.025,.06),f(a+.048,z+.025,.06),j%2?.851:.973)
    }
  }
  const q2=(s,v)=>[x+mix(-w-.067,w+.067,s),profile(s)+v*.051]
  curve(q2,10,.091,.034)
}
function screen(info){
  const {b,f,k,uv,raised,curve,key}=info
  const path=profiles[k],lip=beads[k]
  const y=24.388
  // Build a solid at the cut profile, not a transparent billboard.
  for(let i=1;i<path.length;i++){
    const [x,h]=path[i-1],[r,t]=path[i]
    if(r-x>.0001){
      const points=[[x,y],[r,y],[r,t],[x,h]]
      b.face(key,...points.map(([a,c])=>f(a,c)),1.043,
        points.map(([a,c])=>uv(a,c===y?y:Math.min(c-.095,k===0?27.79:29.403))))
      b.face('plaster',...points.map(([a,c])=>f(a,c,-.446)),.881)
    }
    b.face('stone',f(x,h),f(r,t),f(r,t,-.446),f(x,h,-.446),.818)
  }
  for(const [x,h]of [path[0],path.at(-1)])
    b.face('plaster',f(x,y),f(x,h),f(x,h,-.45),f(x,y,-.45),.764)
  const bases=k===0?[[1.482,4.609,26.78],[7.693,10.829,26.823],[13.405,16.819,26.861]]:
    [[1.252,6.036,27.437]]
  for(const [a,r,h]of bases){
    for(const edge of [a,r]){
      const w=edge===a?1:-1
      const end=edge+w*(k===2?.448:.343)
      const n=Math.ceil((h-y)/.278)
      for(let i=0;i<n;i++)raised(Math.min(edge,end),Math.max(edge,end),
        mix(y,h,i/n),mix(y,h,(i+1)/n)-.009,.054)
    }
    raised(a,r,h-.048,h+.038,.101)
    raised(a-.012,r+.012,h+.038,h+.083,.171)
  }
  for(const [i,x]of (k===0?crowns.slice(0,3):[3.513]).entries()){
    shutters(info,x,k===0?25.352:25.608,k===0?.461:.536,k===0?.978:1.059)
  }
  // Each scroll centre is registered separately against S7. Keep
  // its spiral entirely on the stone spandrel below the metal coping.
  const scrolls=k===0?[[.672,25.355,.171],[5.763,25.442,.164],[6.333,25.445,.167],
    [12.106,25.507,.158],[12.626,25.505,.159],[17.724,25.493,.154]]:
    [[.453,25.557,.176],[6.913,25.642,.195]]
  for(const [x,z,r]of scrolls){
    const path=[]
    for(let i=0;i<=26;i++){
      const t=i/26,theta=8.17*t+1.019,rad=r*(1-.82*t)
      path.push(f(x+rad*Math.cos(theta),z+rad*Math.sin(theta),.039))
    }
    b.rail('trim',path,.021,5,.899)
  }
  for(const [d,dh,r,shade]of [[.066,-.106,.071,.819],[.093,-.024,.044,.917]]){
    b.rail('trim',lip.map(([x,h])=>f(x,h+dh,d)),r,6,shade)
  }
  b.rail('zinc',lip.map(([x,h])=>f(x,h+.018,.003)),.029,5,.697)
  if(k===2){
    const oval=t=>[3.531+.286*Math.cos(t*2*Math.PI),28.321+.137*Math.sin(t*2*Math.PI)]
    curve((t,v)=>{
      const [u,h]=oval(t)
      return [mix(3.531,u,v),mix(28.321,h,v)]
    },24,.017,.001,.657)
    b.rail('trim',Array.from({length:25},(_,i)=>f(...oval(i/24),.054)),.024,6,.872)
  }
}
export function upper(b){
  for(const k of [0,1,2,3]){
    const info=faceMap(b,k)
    ornament(info)
    if(k===0||k===2)screen(info)
  }
}
