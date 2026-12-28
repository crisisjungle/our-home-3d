import * as T from 'three'
import {frame} from '../vitus/mesh.js'
import {axes,iron,ash,lead,timber} from './skin.js'
import {courtPoint} from './court.js'
import {lightPole} from './museum.js'
import seating from '../../tyn/cafe.json'

const q=axes.Q2
// Upper court, IPR Praha. Rectified to Q2 on a 43 mm grid with
// (-2,-.4) origin. The group near the corner turns with the wall.
// April exposes the furniture. The August rows below the canopies
// use its spacing. The seats are approximations.
const loc=(x,z)=>[(x+.5)*.043-2,(z+.5)*.043-.4]
const dots=[[37,69],[91,91],[44,127],[96,145],[52,180],[49,237],[99,211],[112,258],
  [56,309],[123,310],[74,397],[130,390]]
const seats={0:[85,11],1:[0],3:[15,75],5:[61,31],7:[41],9:[21,51]}
const coffee=[.159,.114,.089],cream=[.724,.688,.596]
const chairs=[[.715,.66,.493],[.35,.087,.021],[.092,.069,.038],cream]
export const rounds=dots.map(([X,Z],i)=>{
  const [u,v]=loc(X,Z),ang=i<4?-.09:-.122
  const [x,z]=q.plan(u,v)
  const f=frame([x,z],q.plan(u-Math.sin(ang),v+Math.cos(ang)))
  const y=courtPoint(x,z)
  const pair=[-1,1].map((side,j)=>{
    const id=seats[i]?.[j],a=(seating.offsets[id]??.598)*side
    const [x,z]=f.plan(a),y=courtPoint(x,z)
    return {a,x,z,y,id,side}
  })
  return {x,z,y,f,u,v,i,pair}
})
const pots=[[133,132,1.794],[143,216,1.598],[157,298,1.645],[157,381,.739],[129,49,.694]]
const hedge=pots.map(([X,Z,len])=>{
  const [u,v]=loc(X,Z),f=frame(q.plan(u-.117*len*.5,v-len*.5),q.plan(u+.117*len*.5,v+len*.5))
  const [x,z]=q.plan(u,v),y=courtPoint(x,z)
  return {f,u,v,y}
})
// Square umbrellas seen from above in August. Only the closed poles
// beside the door are visible in the ground photographs.
const shades=[[85,45,1.697],[92,131,1.745],[7,89,.943],[75,257,.983],[136,260,.985],[72,379,.84]]
const postShift=x=>x===92?.87:x===72?.678:0
const tied=[[2.589,1.878,2.971],[3.066,2.497,2.724],[2.858,3.244,2.815]]
export function cafeSeats(){
  return rounds.flatMap(({f,i,pair})=>pair.flatMap(({x,y,z,id,side})=>
    id===undefined?[]:[{x,y,z,kind:id+1000,yaw:Math.atan2(-f.dx*side,-f.dz*side),
    offset:i*.724+side,stopped:true,seated:true,brickCourt:true,room:null,square:null,scale:1}]))
}
function chair(b,t,c){
  const {i,f}=t,{a,x,z,y,side}=c
  const tint=chairs[(i*3+(side>0?1:0))%4]
  for(const l of [-1,1])for(const r of [-1,1]){
    const u=a+l*.19,v=r*.189
    const foot=courtPoint(...f.plan(u,v))??y
    b.line('solid',f(u,foot,v),f(u-l*.027,y+.433,v-r*.015),.018,6,iron)
  }
  b.lathe('solid',x,y,z,[[.395,.191],[.438,.239],[.457,.218],[.46,.001]],14,tint)
  const point=(u,v)=>{
    const t=(u-.5)*3.297
    return f(a+side*Math.cos(t)*(.232+.045*v),y+.435+(.282+.125*Math.cos(t))*v,.236*Math.sin(t))
  }
  const loop=t=>Array.from({length:13},(_,i)=>point(i/12,t))
  b.grid('woven',12,1,point,(u,v)=>[u*.73,v*.415],tint)
  b.rail('solid',loop(1),.015,5,iron)
  b.rail('solid',loop(0),.014,5,iron)
}
function cup(b,t,sign){
  const {f,y}=t
  const [x,z]=f.plan(sign*.184)
  b.lathe('solid',x,y+.769,z,[[0,.069],[.009,.086],[.014,.082],[.011,0]],12,cream)
  b.lathe('solid',x,y+.782,z,[[0,.027],[.076,.051],[.081,.05],[.081,.046],[.068,.045]],12,cream)
  b.post('solid',x,z,.044,y+.841,y+.853,10,coffee)
  b.rail('solid',Array.from({length:9},(_,i)=>
    f(sign*.184,y+.829+.028*Math.cos(i*.393),sign*(.037+.044*Math.sin(i*.393)))),.006,4,cream)
}
function hedgeRow(b,small,{f,y},i){
  const w=f.w
  b.prism('solid',f,0,w,y-.022,y+.478,-.24,.24,iron)
  b.prism('solid',f,-.021,w+.027,y+.438,y+.494,-.26,.26,lead)
  b.prism('solid',f,.017,w-.025,y+.479,y+.503,-.227,.227,coffee)
  let s=213+i*19
  const rand=()=>{s=(1664525*s+1013904223)>>>0;return s/4294967296}
  const palette=[[.027,.054,.022],[.051,.092,.023],[.098,.119,.032],[.137,.174,.037]]
  for(let j=0;j<w*137;j++){
    const u=w*rand(),d=(rand()-.5)*.368,h=.838+rand()*.501
    const t=(rand()-.5)*.321
    b.line('solid',f(u,y+.456,d),f(u+t,y+h,d),.007,4,timber)
    for(let k=0;k<7;k++){
      const x=u+t+(rand()-.5)*.291,c=d+(rand()-.5)*.239,l=y+h-.227*rand()
      const mesh=k<3?b:small
      mesh.face('solid',f(x,l,c),f(x+.073,l+.043,c-.034),f(x+.13,l+.071,c),f(x+.059,l+.027,c+.064),palette[k%4])
    }
  }
}
export function cafe(b,small){
  for(const t of rounds){
    const {x,y,z,i}=t
    b.lathe('solid',x,y,z,[[0,.237],[.039,.236],[.067,.077],[.081,.044],[.666,.036],[.724,.166]],14,iron)
    b.lathe('solid',x,y,z,[[.718,.334],[.751,.342],[.768,.331],[.768,.001]],24,i%3?ash:cream)
    for(const c of t.pair){
      chair(b,t,c)
      if(c.id!=null)cup(small,t,c.side)
    }
  }
  hedge.forEach((p,i)=>hedgeRow(b,small,p,i))
}
export function summerCafe(b,august,covered){
  if(covered)return []
  const canopy=[]
  const pole=(u,v,h,r,shift=0)=>{
    const [x,z]=q.plan(u+shift,v),y=courtPoint(x,z)
    b.lathe('solid',x,y,z,[[0,.183],[.054,.181],[.082,.051],[.09,.033],[h,.027],[h+.061,.007]],8,lead)
    if(!r){
      const rim=[[1.03,.158],[1.323,.157],[1.653,.121],[1.897,.124],[h-.329,.118],[h,.039]]
      const bottom=h=>.181+.033*Math.cos(h*9.)
      b.grid('cloth',36,rim.length-1,(s,t,i,j)=>{
        const a=s*Math.PI*2,r=(j===0?bottom(a):rim[j][1])*(1+.131*Math.cos(a*9.))
        return [x+Math.cos(a)*r,y+rim[j][0]+(j===0?.086*Math.sin(a*9.):0),z+Math.sin(a)*r]
      },null,(s,t)=>cream.map(v=>v*(.69+.19*Math.cos(18*Math.PI*s)+.043*t)))
      b.post('solid',x,z,.139,y+1.682,y+1.755,10,iron)
      return
    }
    const tip=q(u,y+h,v)
    if(shift)b.line('solid',[x,y+h-.441,z],tip,.033,6,lead)
    const at=(i,t)=>{
      const ang=Math.PI*.25+i*Math.PI*.5-.105
      const m=Math.SQRT2*r*(1.-t)
      return q(u+Math.cos(ang)*m,y+h-(1.-t)*r*.411-t*(1.-t)*.24,v+Math.sin(ang)*m)
    }
    for(let i=0;i<4;i++){
      b.line('solid',at(i,0),tip,.021,5,ash)
      for(let j=0;j<4;j++){
        const a=at(i,j/4),p=at(i+1,j/4),l=at(i+1,(j+1)/4),d=at(i,(j+1)/4)
        b.face('cloth',a,p,l,j<3?d:null,cream)
        canopy.push({tri:[a,p,l]})
        if(j<3)canopy.push({tri:[a,l,d]})
      }
      const a=at(i,0),p=at(i+1,0)
      b.face('cloth',a,p,[p[0],p[1]-.124,p[2]],[a[0],a[1]-.124,a[2]],cream)
    }
  }
  if(august){
    for(const [x,z,r]of shades)pole(...loc(x,z),2.638+.371*r,r,postShift(x))
  }else for(const row of tied)pole(...row,0)
  return canopy
}
export function coffeeTop(x,z,active,margin=.014){
  if(x< -89||x> -67||z< -190||z> -171)return -Infinity
  let height=-Infinity
  for(const {x:px,z:pz,y,pair}of rounds){
    if((px-x)**2+(pz-z)**2<(.35+margin)**2)height=Math.max(height,y+.768)
    for(const c of pair)if((c.x-x)**2+(c.z-z)**2<(.319+margin)**2)height=Math.max(height,c.y+1.041)
  }
  for(const {f,y}of hedge){
    const a=x-f.a[0],p=z-f.a[1],t=a*f.dx+p*f.dz
    if(t>=-margin&&t<=f.w+margin&&Math.abs(p*f.dx-a*f.dz)<.285+margin)height=Math.max(height,y+1.33)
  }
  for(const [a,c]of active==='august'?shades:active==='april'?[]:tied){
    const [u,v]=active==='august'?loc(a,c):[a,c]
    const [px,pz]=q.plan(u+postShift(a),v)
    if((x-px)**2+(z-pz)**2<(.222+margin)**2)height=Math.max(height,10.113)
  }
  return height
}
export function yardShade(extra){
  const n=896,pitch=n/64,pixels=new Uint8Array(n*n).fill(255)
  const dot=(x,z,r,dark)=>{
    const c=(x+110)*pitch,h=(z+210)*pitch,s=Math.ceil(2*r*pitch)
    for(let i=Math.max(0,Math.floor(c-s));i<Math.min(n,c+s);i++){
      for(let j=Math.max(0,Math.floor(h-s));j<Math.min(n,h+s);j++){
        const d=((i+.5-c)**2+(j+.5-h)**2)/(pitch*r)**2
        pixels[j*n+i]=Math.round(pixels[j*n+i]*(1-dark*Math.exp(-1.54*d)))
      }
    }
  }
  for(const {x,z,pair}of rounds){
    dot(x,z,.682,.616)
    for(const c of pair)dot(c.x,c.z,.414,.521)
  }
  for(const {f}of hedge)for(let u=0;u<f.w;u+=.232)dot(...f.plan(u),.504,.483)
  dot(lightPole[0],lightPole[2],.391,.803)
  for(const k of ['Q1','Q2','Q3','V5','V7']){
    const a=axes[k]
    for(let u=0;u<=a.w;u+=.25)dot(...a.plan(u),.62,.265)
  }
  for(const k of ['W1','W2','W3','W4','H6']){
    const f=axes[k],d=k==='W1'?-.463:k==='W4'?-.041:k==='H6'?.119:-.306
    for(let a=0;a<=f.w;a+=.179)dot(...f.plan(a,d),.527,.342)
  }
  for(let i=0;i<=20;i++){
    dot(-94.25-.202*i,-169.346-.187*i,.754,.433)
    dot(...axes.W3.plan(13.113+i*.34,1.53+i*.078),1.088,.352)
  }
  extra?.(dot)
  const map=new T.DataTexture(pixels,n,n,T.RedFormat)
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}
