// Original terrain and building ownership remain in survey(). Only
// street-facing, measured slopes are redressed. The additions are
// indexed separately so a flight sees the same surface as the renderer.
import * as T from 'three'
import {keyRoof,keyWall as E30} from './oriel.js'
import {houses,arcadeRoofs} from './arcades.js'
import {masonry,frame,mix} from '../vitus/mesh.js'
import {tileWidth,tileHeight} from '../roofline/slopes.js'
import {trimTips,M,Z,W,E,local,shift,shell,windowPane,block,rgb,line,band,tint,profile,patch,
  iron,sand,metal,stone,oak,sand2,white,clay} from './stone.js'

const facades=[['77401',Z],['77971',W],['78100',E]]
const cream=rgb(0xd9d0bd),plaster=rgb(0xddd6c8)
function cover(b,f,a,e,top,back,low,front,light=1){
  const l=Math.hypot(front-back,top-low)
  b.grid('clay',2,2,(u,v)=>f(mix(a,e,u),mix(top,low,v),mix(back,front,v)),
    (u,v)=>[mix(a,e,u)/tileWidth,l*v/tileHeight],light)
}
function gable(b,x,r,w,y,s,h,d,z,end=false){
  const f=shift(Z,d),a=x-w,e=x+w
  const windows=[x-r,x+r].map(u=>[u,end?.418:.345,y+.145,y+1.291])
  shell(b,f,a,e,y-.695,s,windows,plaster)
  for(const k of windows)windowPane(b,f,...k,'dormer',{depth:.131,trim:sand,edge:.107,post:.023,bar:oak})
  const path=[[a-.134,s],[x,h],[e+.134,s]]
  profile(b,f,path,[[-.242,.011],[-.155,.128],[-.117,.16],[-.096,.228],[.044,.232],[.056,-.03]],sand)
  b.face(M,f(a,s),f(e,s),f(x,h),null,plaster)
  band(b,f,a-.156,e+.156,[[s-.222,.018],[s-.137,.149],[s-.087,.182],[s-.009,.158],[s,.003]],stone)
  const p=s+.57
  for(let k=0;k<8;k++){
    const point=i=>f(x+.236*Math.cos(i*Math.PI/4),p+.224*Math.sin(i*Math.PI/4),.025)
    b.face(M,f(x,p,.025),point(k),point(k+1),null,sand)
    b.line(M,point(k),point(k+1),.022,4,sand2)
  }
  for(const side of [-1,1]){
    const u=x+side*w,v=x+side*(w+.222)
    b.face(M,f(u,y-.692),f(u,s),Z(u,s,z),Z(u,y-.692,z),cream)
    const uv=[[0,0],[0,1],[1,1],[1,0]].map(([i,j])=>[i*Math.abs(z-d)/tileWidth,j*Math.hypot(w,h-s)/tileHeight])
    b.face('clay',f(x,h+.071,.289),f(v,s+.093,.289),Z(v,s+.01,z),Z(x,h-.105,z),1.05,uv)
    b.line(M,f(v,s+.06,.248),Z(v,s,z),.063,6,metal)
  }
  b.line(M,f(x,h+.11,.28),Z(x,h-.071,z),.083,8,clay)
}
function dormer(b,x,y,d){
  const f=shift(Z,d)
  const windows=[x-.313,x+.313].map(u=>[u,.271,y-.934,y-.179])
  shell(b,f,x-.808,x+.808,y-1.745,y,windows,cream)
  for(const k of windows)windowPane(b,f,...k,'dormer',{depth:.076,trim:sand2,edge:.042,post:.018,bar:oak,ledge:0})
  for(const side of [-1,1]){
    const u=x+.807*side
    b.face(M,f(u,y-1.745),f(u,y),f(u,y+.565,-1.86),f(u,y-1.745,-1.86),cream)
    line(b,f,u,y-.982,u,y,.038,.041,oak)
  }
  cover(b,f,x-.928,x+.928,y+.641,-1.938,y+.023,.168)
  line(b,f,x-.943,y+.027,x+.943,y+.027,.168,.065,metal)
}
function grenier(b){
  // The paired central dormers are missing from the 2009 envelope.
  gable(b,9.376,.514,2.446,25.153,27.445,29.213,.049,-3.312)
  gable(b,15.861,.514,2.441,25.152,27.461,29.226,.159,-3.24)
  for(const [x,y,d]of [[2.971,26.789,-.048],[4.925,26.811,.033],
    [21.958,26.779,.146],[25.069,26.763,.131]])dormer(b,x,y,d)
  // The north wing has its own hip; retain its raised wall intact.
  const f=shift(Z,.589),x=31.823,s=27.789,h=29.779
  b.face(M,f(29.168,s-.058),f(34.486,s-.058),f(x,h),null,plaster)
  profile(b,f,[[29.09,s],[x,h],[34.556,s]],
    [[-.153,.002],[-.045,.108],[-.021,.18],[.057,.196],[.072,-.068]],sand)
  b.ring(M,f,x,s+.814,.03,.417,.078,16,sand)
  b.ring(M,f,x,s+.814,.047,.357,.028,16,sand2)
  for(const i of [-1,1]){
    const u=x+2.776*i
    b.face('clay',f(x,h+.106,.246),f(u,s+.092,.246),Z(u,s,-2.518),Z(x,h-.003,-2.518),.915,
      [[0,0],[0,1.387],[.583,1.387],[.583,0]])
  }
  b.line(M,f(x,h+.141,.246),Z(x,h+.051,-2.542),.078,6,clay)
  cover(b,Z,-3.52,.055,19.293,-2.039,18.702,.457)
  cover(b,Z,-11.357,-3.344,22.463,-1.714,22.297,-1.045)
}
function eyebrows(b){
  // Two narrow eyelids in the low hip, not pitched rectangular boxes.
  for(const x of [3.677,6.971]){
    const y=28.312,d=-1.02
    const span=u=>Math.pow(Math.sin(Math.PI*u),1.354)
    const arch=(u,v)=>W(x+(u-.5)*1.848,y+v*.459*span(u),d)
    b.grid(M,14,1,arch,null,iron)
    b.grid('clay',14,5,(u,v)=>W(x+(u-.5)*1.868,y+.098+v*.899+span(u)*(1-v)*.453,d+.05-v*1.239),
      (u,v)=>[u*1.868/tileWidth,(1-v)*1.531/tileHeight])
    b.rail(M,Array.from({length:15},(_,j)=>arch(j/14,1)),.041,5,metal)
    line(b,W,x,y,x,y+.428,d+.012,.032,sand)
  }
}
function mask(mesh,id,frame,test,retire=false){
  if(!mesh)return 0
  let n=0
  for(let i=0;i<mesh.owners.length;i++){
    if(mesh.owners[i]!==id)continue
    const points=[0,1,2].map(j=>{
      const k=mesh.indices[i*3+j]*3,p=mesh.position
      return [p[k],p[k+1],p[k+2]]
    })
    const coords=points.map(([x,y,z])=>{const [u,d]=local(frame,x,z);return [u,y,d]})
    if(!test(coords,points))continue
    mesh.superseded??=new Uint8Array(mesh.owners.length)
    mesh.superseded[i]=1
    if(retire){
      mesh.retired??=new Uint8Array(mesh.owners.length)
      mesh.retired[i]=1
    }
    n++
  }
  return n
}
// Preserve the upper part of partition walls while cutting an actual
// passage below them. Buffer triangles sometimes span two roof pitches.
function above(points,height){
  const keep=[]
  for(const [i,p]of points.entries()){
    const q=points[(i+1)%points.length]
    if(p[1]>=height)keep.push(p)
    if((p[1]>=height)!==(q[1]>=height)){
      const fraction=(height-p[1])/(q[1]-p[1])
      keep.push(p.map((x,k)=>mix(x,q[k],fraction)))
    }
  }
  return keep
}
function dressSouth(B,meshes,owner,h){
  const {id,no,baseLine:f}=h
  const front=mask(meshes['wall'+[3,2,3,3,3,1][no-5]],owner,f,
    p=>p.every(([u,y,d])=>Math.abs(d)<.024))
  const cut=(p,points)=>{
    if(!p.some(([,y])=>y<18)||!p.some(([,,d])=>d> -1.32)||!p.some(([,,d])=>d<-.91))return false
    const high=above(points,18.81)
    if(high.length>=3)B.face(M,high[0],high[1],high[2],high[3],h.edge)
    return true
  }
  const party=[[7],[5],[6,7],[7],[5,7],[6]][no-5].reduce((n,k)=>n+mask(meshes['wall'+k],owner,f,cut),0)
  let side=0
  if(no===10)side=mask(meshes.wall3,owner,f,p=>p.every(([u,,d])=>u>h.w-.064&&d> -4.405))
  if(no===6)side=mask(meshes.wall7,owner,f,p=>p.every(([,y,d])=>y>24&&d> -1.34))
  const roof=mask(meshes.roofs,owner,f,(p,points)=>{
    if(no===9)return p.every(([,y,d])=>y>26.4&&d> -8.41)
    if(p.some(([,y])=>y<23)||!p.some(([,,d])=>d>(no===6?-1.36:-.47)))return false
    if(no===10)return true
    const vertices=points.map((q,i)=>{
      const [u,y,d]=p[i]
      if(d<-.1||no===6)return q
      return f(u,h.height+.021,h.d+.14)
    })
    B.face('clay',...vertices,null,.95,p.map(([u,y,d])=>[u/tileWidth,d*1.26/tileHeight]))
    return true
  })
  if(no===9){
    // Replace just the old front light, false party-wall slab and
    // two rectangular flues. Keep the rear hip, tower and ridge caps.
    mask(meshes.surveyRelief,owner,f,p=>p.every(([u,y,d])=>
      u>-.3&&u<14.25&&y>27.29&&d> -9.4&&d< -2.21),true)
  }
  if(no===10){
    mask(meshes.surveyRelief,owner,f,p=>p.every(([u,,d])=>u<2.13&&d>-.81),true)
    mask(meshes.clayRidge,owner,f,p=>p.some(([,y,d])=>y>=27&&d> -11.71),true)
  }
  arcadeRoofs(B,h)
  return [id,front,party,side,roof]
}
function dressKey(B,meshes,owner){
  const gable=mask(meshes.wall2,owner,E30,p=>p.every(([u,y,d])=>u>=-1.689&&u<=27.41&&d> -2.732))
  const boxes=p=>p.every(([u,y,d])=>u>=7.2&&u<=22.1&&d>=-2.83&&y>27.6)
  const side=mask(meshes.wall7,owner,E30,boxes)
  const roof=mask(meshes.roofs,owner,E30,(p,points)=>{
    if(p.some(([,y])=>y<27))return false
    if(boxes(p))return true
    if(p.some(([u,y,d])=>Math.abs(y-31.7)<.004&&u<.82&&d> -1.05))return true
    if(!p.some(([u,y,d])=>u<27.4&&d> -2.922)||!p.some(([,y])=>y>32.85))return false
    // Keep the hips and all original ridge positions.
    const north=p.some(([u])=>u<1.5)
    const uv=p.map(([u,y,d])=>[(north?-d:u)/tileWidth,(y-28.88)*1.883/tileHeight])
    B.face('clay',...points,null,.971,uv)
    return true
  })
  // A 2009 rooftop envelope also contains a false rectangular
  // chimney over the curved turret. Remove that one primitive only.
  const relief=mask(meshes.surveyRelief,owner,E30,
    p=>p.every(([u,,d])=>u<2.71&&d> -2.499),true)
  keyRoof(B)
  return ['77470',gable,side,roof,relief]
}
export function slopes(meshes,header,materials){
  const group=new T.Group(),B=masonry(group,materials)
  const counts=[],additions=[],indices=[],owners=[]
  function flush(owner,name){
    const start=group.children.length
    B.finish()
    for(const mesh of group.children.slice(start)){
      const g=mesh.geometry,k=additions.length/3
      trimTips(g)
      additions.push(...g.attributes.position.array)
      for(const index of g.index.array)indices.push(k+index)
      for(let j=0;j<g.index.count/3;j++)owners.push(owner)
      mesh.name=mesh.name.replace('Vitus','Karmelitská '+name)
      mesh.castShadow=mesh.receiveShadow=true
    }
  }
  for(const [i,[name,f]]of facades.entries()){
    const owner=header.features.findIndex(s=>s[0]===name)
    if(owner<0)throw Error('Missing Karmelitská IPR owner '+name)
    // Paved-side elevations only. Both ends of the earlier 516 span
    // are split across 77401 and 77971 in the historic city mesh.
    const maskFront=mask(meshes.wall2,owner,f,p=>p.every(([u,y,d])=>
      i===0?u>=-.01&&d>.618:i===1?u<10.31&&d>1:d>.16&&u>=0&&u<14.55))
    const returns=i===2?0:mask(meshes.wall2,owner,f,p=>p.every(([u,y,d])=>i===0?
      u>34.2&&u<35.32&&d> -7.24:u<-.671&&u> -1.115&&d> -7.15))
    const maskGate=i===2?0:mask(meshes.wall2,owner,Z,p=>p.every(([u,y,d])=>u>=-11.61&&u<.103&&d< -1.146&&d> -1.427))
    const maskEnd=i===2?0:mask(meshes.wall6,owner,f,p=>p.every(([u,y,d])=>i===0?u>0&&u<.22&&d> -1.24:u>10.136&&u<10.295))
    const maskSlope=mask(meshes.roofs,owner,f,(p,vertices)=>{
      if(p.some(([u,y])=>y<23)||!p.some(([u,y,d])=>d>0))return false
      if(i===0&&(p.some(([u])=>u>28.49)||!p.some(([u,y])=>y<24.8)))return false
      if(i===1&&p.some(([u,y,d])=>d< -6.911))return false
      const scale=[1.571,1.26,1.102][i]
      B.face('clay',...vertices,null,.951,p.map(([u,y,d])=>[u/tileWidth,d*scale/tileHeight]))
      return true
    })
    const relief=i===0?mask(meshes.surveyRelief,owner,f,p=>p.every(([u,y,d])=>d> -1.68&&u<26.12),true):0
    counts.push([name,maskFront,maskGate,maskEnd,maskSlope,relief,returns])
    if(i===0)grenier(B)
    if(i===1)eyebrows(B)
    flush(owner,name)
  }
  for(const h of houses){
    const owner=header.features.findIndex(s=>s[0]===h.id)
    if(owner<0)throw Error('Missing Malostranské IPR owner '+h.id)
    counts.push(dressSouth(B,meshes,owner,h))
    flush(owner,h.id)
  }
  const owner=header.features.findIndex(s=>s[0]==='77470')
  if(owner<0)throw Error('Missing U Zlatého klíče IPR owner')
  counts.push(dressKey(B,meshes,owner))
  flush(owner,'77470')
  const geometry=new T.BufferGeometry()
  geometry.userData.attachment=true
  const index=new Uint32Array(indices)
  geometry.setIndex(new T.BufferAttribute(index,1))
  return {group,counts,survey:{geometry,position:new Float32Array(additions),indices:index,owners:new Uint16Array(owners)}}
}
