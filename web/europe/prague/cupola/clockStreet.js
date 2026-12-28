// 556/29. Movable objects on the street in three dated plates.
// A selected plate survives walking, changed lighting and an indoor visit.
// Dimensions and camera control marks are in clock_street.py.
import * as T from 'three'
import {brush,lerp,white} from './moulding.js'
import {pavementHeight} from './paving.js'

import {bellThreshold} from './door.js'
import ledger from './tower_street.json'
import {installCars,coachTop,passengers} from './belfryCars.js'
export const boards=ledger.stands

export function belfryTop(x,z,key,pad=0){
 const car=coachTop(x,z,key,pad)
 if(car>0)return car
 if(!key||x< -565||x> -562||z< -144||z> -141)return -Infinity
 for(const [plate,X,Z,t,l,w,h] of boards){
  if(key!==plate)continue
  const c=Math.cos(t),s=Math.sin(t)
  const u=Math.abs((x-X)*c+(z-Z)*s),d=Math.abs((z-Z)*c-(x-X)*s)
  if(u<=.5*l+pad+.018&&d<=.5*w+pad+.021)return 12.35+h+(key==='crown72'?.217:.042)
 }
 return -Infinity
}
function stand(data,group,floor,map){
 const [key,x,z,t,L,W,H,rise]=data,black=key==='crown72'
 const c=Math.cos(t),s=Math.sin(t),l=L*.5,w=W*.5
 const frame=brush(),print=brush()
 const iron=black?0x1c1418:0xf1efef
 const near=(i,v)=>{
   const X=x+c*i-s*v,Z=z+s*i+c*v
   const y=floor(X,Z)
   return X> -563.669&&X< -562.468&&Z< -142.487?Math.max(y,12.342):y
 }
 const base=[near(-l,-w),near(l,-w),near(-l,w),near(l,w)]
 const pt=(i,y,v)=>{
   const d=(i/l+1)*.5,q=(v/w+1)*.5
   const grade=lerp(lerp(base[0],base[1],d),lerp(base[2],base[3],d),q)
   return [x+c*i-s*v,grade+y,z+s*i+c*v]
 }
 const joint=black?.015:.012
 for(const side of [-1,1]){
   const f=(u,h,off=0)=>pt(side*(joint+(l-joint)*(1.-h/H)+off),h,w*(1.-2.*u))
   for(const u of [0,1]){
     frame.pinch(f(u,-.004),f(u,H),joint,joint,iron,8)
     frame.pinch(f(u,.001),f(u,.021),joint*1.134,joint*1.134,0x262124,7)
   }
   for(const h of [rise,H-.012])frame.pinch(f(0,h),f(1,h),joint,joint,iron,8)
   // Only the side facing the camera has documented lettering.
   const board=(u,v,d)=>f(u,lerp(H-.019,rise,v),d)
   const layer=(u,v)=>board(u,v,.009)
   if(side>0){
     print.grid(3,4,layer,white,black?'blackNotice':'whiteNotice')
   }else frame.grid(3,4,layer,iron)
   frame.grid(2,3,(u,v)=>board(u,v,-.006),black?0x231f24:0xbdbdc1)
   for(const u of [0,1])frame.grid(2,1,(a,b)=>board(u,a,lerp(-.006,.009,b)),iron)
   for(const v of [0,1])frame.grid(2,1,(a,b)=>board(a,v,lerp(-.006,.009,b)),iron)
 }
 for(const side of [-1,1]){
   const v=side*w,h=.441*H
   for(const sign of [-1,1]){
     frame.pinch(pt(sign*l*.58,h,v),pt(0,h-.023,v),.005,.007,iron,6)
   }
 }
 frame.pinch(pt(0,H,-w-.015),pt(0,H,w+.015),joint+.007,joint+.007,iron,8)
 if(black){
   const label=(u,v)=>pt(-.036*v,H+.163*v,(.5-u)*(W-.058))
   print.grid(2,2,(u,v)=>label(u,1-v),white,'topNotice')
   for(const u of [0,1])frame.pinch(label(u,0),label(u,1),.011,.012,0xb7a398,5)
 }else{
   // The yellow and black sill is visible behind the white sign in 2008.
   for(let j=0;j<4;j++){
     const a=-563.607+.284*j,b=a+.284
     const riser=(x,y)=>[x,y,-143.069+.03244*(x+563.0594)]
     frame.quad(riser(a,12.353),riser(b,12.353),riser(b,12.467),
       riser(a,12.467),j%2?0x29241d:0x928133)
   }
 }
 const material=tex=>new T.MeshLambertMaterial({side:T.DoubleSide,map:tex,vertexColors:true})
 for(const [g,tex] of [[frame,null],[print,map]]){
   const m=new T.Mesh(g.finish(),material(tex))
   m.name=(black?'2015':'2008')+' · zvonice · '+(tex?'tabule':'stojan')
   m.castShadow=m.receiveShadow=true
   group.add(m)
 }
}
// V24, two non-identifying stand-ins from the HSRD walking cast.
// The left edge of a third visitor is too incomplete to reconstruct.
export function towerVisitors(walk){
  return [[11,-563.204,-145.578,.927,.349,1.63],[21,-562.66,-145.025,.939,-1.223,4.37]]
    .map(([kind,x,z,scale,yaw,offset])=>({x,z,scale,kind,yaw,offset,
      floorY:bellThreshold(x,z),stopped:true,sceneDate:'crown24',room:null,
      square:null,id:null,coat:0xeae7e0,shade:kind===11?.116:.061,trousers:.835})).concat(passengers(walk))
}

export function curbside(group,map,walk,probe,night){
 const floor=(x,z)=>pavementHeight(x,z,walk(x,z))
 const sheets=new Map()
 function sheet(key){
   if(sheets.has(key))return sheets.get(key)
   const g=new T.Group()
   g.visible=false
   g.name='Zvonice · '+key
   sheets.set(key,g)
   group.add(g)
   return g
 }
 for(const data of boards)stand(data,sheet(data[0]),floor,map)
 installCars(floor,sheet,map,probe,night)
 let last
 return key=>{
   if(last===key)return
   last=key
   for(const [k,g]of sheets)g.visible=k===key
 }
}
