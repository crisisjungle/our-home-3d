// West wall, southern bay only. The portal and load-bearing stonework
// remain in westgate. Here U, elevation and depth use that same datum.
import * as T from 'three'
import {x0,z0,y0,yaw,landings,section,step,edge,level,world} from '../../westgate/grade.js'
import {masonry,mix} from '../vitus/mesh.js'
import {uv} from './stone.js'

const iron=[.042,.041,.036],shadow=[.022,.023,.025],bead=[.12,.108,.083]
const light=[.503,.44,.366],returnStone=[.266,.228,.19]
const c=landings.at(-1).x
export const grille=[-.93,-.766,-.59,-.427,-.251,-.075,.088,.251,.427,.603,.766,.93]
export const bands=[6.444,7.462,8.467]
export const lowArch=u=>8.895+.509*Math.sqrt(Math.max(0,1-((u+.069)/1.055)**2))
const lowSill=u=>5.427+.149*Math.max(0,1-(u/.67)**2)
const points=(n,f)=>Array.from({length:n+1},(_,r)=>f(r/n))
function screen(b){
 // W57. Twelve staves ending inside the shadow of the voussoirs.
 // The heads of the old uniform array protruded through the arch.
 for(const u of grille){
   const x=c+u,lo=lowSill(u),hi=lowArch(u)
   b.box('stone',x,lo,1.085,.021,hi-lo,.034,iron)
   for(const h of bands){
     b.box('stone',x,h-.035,1.107,.039,.07,.038,bead)
     b.box('stone',x,h-.019,1.126,.023,.038,.012,shadow)
   }
 }
 for(const h of bands){
   b.box('stone',c-.049,h-.018,1.107,2.049,.036,.021,iron)
   // Pin heads and narrow loops visible beneath all three ties.
   for(let j=1;j<grille.length;j++){
     const l=grille[j-1],r=grille[j],w=.5*(r-l),x=c+.5*(r+l)
     b.rail('stone',points(8,s=>{
       const a=s*Math.PI
       return [x-w*Math.cos(a),h-.012-.194*Math.sin(a),1.083]
     }),.008,4,iron)
     b.lathe('stone',x,h,1.085,[[-.264,.005],[-.216,.023],[-.192,.011]],6,bead)
     b.line('stone',[x,h-.207,1.085],[x,h+.211,1.085],.008,4,iron)
     b.lathe('stone',x,h,1.085,[[.184,.008],[.205,.02],[.262,.004]],6,iron)
   }
 }
}

// Chabe01 W79. Lines in the 64 px/m registered upper image. The thin
// polygonal tracery is from the real glass in VitVit's V7. Only the
// middle column is entirely unobscured in the oblique view.
export const mullions=[9.754,10.3125,11.046875,11.789]
export const transoms=[12.392,13.172,14.078,14.984,15.875]
const lead=[
 [999.24,578.04,1123.77,590.00],[1007.52,472.21,1129.30,483.69],
 [1015.45,370.98,1134.59,382.02],[1022.91,275.64,1139.56,286.26],
]
const highArch=u=>16.368+.318*Math.max(0,1-((u-10.75)/1.069)**2)
function upper(b){
 const L=mullions[0],R=mullions.at(-1),Y=transoms[0]
 for(let i=0;i<3;i++)for(let k=0;k<5;k++){
   const l=mullions[i],r=mullions[i+1]
   const j=[2,0,1,2,0][k]
   const pos=(row,s)=>[mix(row[0],row[2],s),mix(row[1],row[3],s)]
   b.grid('photo',k===4?12:2,2,(s,t)=>{
     const x=mix(l,r,s)
     return [x,mix(transoms[k],transoms[k+1]??highArch(x),t),.428]
   },(s,t)=>{
     const a=i===0?1-s:s
     const x=paneCrop(a,i),v=.077+.844*t
     const p=pos(lead[j],x),q=pos(lead[j+1],x)
     return uv(mix(p[0],q[0],v),mix(p[1],q[1],v))
   },.807)
 }
 function paneCrop(s,i){
   // Crop the narrower left panel instead of compressing its hexagons.
   return i===0?.161+.674*s:.072+.852*s
 }
 const metal=[.097,.085,.072]
 for(const x of mullions){
   b.box('stone',x,Y,.457,.039,highArch(x)-Y+.014,.074,metal)
   b.box('stone',x-.004,Y,.496,.019,highArch(x)-Y+.014,.009,bead)
 }
 for(const y of transoms.slice(1)){
   b.box('stone',(L+R)/2,y-.018,.494,R-L+.072,.036,.048,metal)
   for(const x of mullions){
     b.box('stone',x,y-.032,.516,.061,.064,.021,iron)
     b.box('stone',x,y-.014,.533,.028,.028,.014,bead)
   }
 }
 for(const [x,d] of [[L,-1],[R,1]]){
   b.grid('stone',1,1,(u,v)=>[x+d*(.014+.046*u),
     mix(Y-.034,highArch(x)+.047*u,v),.417+.247*u],null,returnStone)
   b.box('stone',x+d*.064,Y-.044,.634,.038,highArch(x)-Y+.08,.067,light)
 }
 b.grid('stone',36,1,(s,t)=>{
   const x=mix(L-.034,R+.034,s)
   return [x,highArch(x)+t*.18,.425+t*.216]
 },null,[.135,.117,.096])
 b.rail('stone',points(36,t=>{
   const x=mix(L,R,t)
   return [x,highArch(x),.473]
 }),.023,6,metal)
 b.box('stone',(L+R)/2,Y-.067,.562,R-L+.17,.073,.372,light)
}

// Five horizontal bars and two bent feet per end in V31. The V134 view
// resolves the depth ambiguity in V90: the guard stands on the oblique
// stone cheek. Keep both feet on the seventh landing, clear of its rim.
const flight=landings.at(-1),tread=step(flight,6)
export const guardEnds=[12.94,14.78].map(u=>[u,edge(flight,tread,u-c)-.076])
const [start,end]=guardEnds
const span=end[0]-start[0],run=end[1]-start[1]
const bounds=guardEnds.map(([u,d])=>world(u,d))
export function southRail(x,z){
 if(x<bounds[0][0]-.37||x>bounds[1][0]+.37||z<bounds[0][1]-.37||z>bounds[1][1]+.37)return false
 const [u,d]=section(x,z)
 const a=u-start[0],b=d-start[1]
 const t=Math.min(1,Math.max(0,(a*span+b*run)/(span*span+run*run)))
 if((a-t*span)**2+(b-t*run)**2<.177**2)return true
 for(const [A,B] of guardEnds){
   if((u-A)**2+(d-B+.161)**2<.148**2)return true
 }
 return false
}
function guard(b){
 const y=level(flight,6,start[0]),h=y+1.095
 const metal=[.035,.032,.029]
 for(const [u,d] of guardEnds){
   const r=.046
   const arc=(sign,D)=>points(6,t=>[u,h-r+r*Math.sin(Math.PI*t/2),D+sign*r*Math.cos(Math.PI*t/2)])
   const path=[[u,y-.007,d],...arc(1,d-r),...arc(-1,d-.167+r).reverse(),[u,y-.007,d-.167]]
   b.rail('stone',path,.018,7,metal)
   for(const D of [d,d-.167]){
     b.lathe('stone',u,y,D,[[.001,.046],[.014,.046],[.023,.024]],8,metal)
   }
 }
 for(const level of [.198,.36,.535,.686,.872]){
   const y0=mix(y,h,level)
   b.line('stone',[start[0],y0,start[1]],[end[0],y0,end[1]],.012,6,metal)
   for(const [u,d] of guardEnds)b.line('stone',[u,y0,d],[u,y0,d-.167],.011,5,metal)
 }
}

export function entrance(materials){
 const group=new T.Group()
 group.name='Mikuláš · jižní portál'
 const b=masonry(group,materials)
 screen(b)
 upper(b)
 guard(b)
 b.finish()
 const transform=new T.Matrix4().makeRotationY(-Math.PI/2-yaw).setPosition(x0,y0,z0)
 for(const mesh of group.children){
   mesh.name=mesh.name.replace('Vitus',group.name)
   mesh.geometry.applyMatrix4(transform)
   mesh.castShadow=mesh.receiveShadow=true
 }
 return group
}
