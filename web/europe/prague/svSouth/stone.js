// One local metre is one projected Prague metre. U is the eastward
// X difference along the street, Y an absolute elevation. D is the
// projection towards the square from the south arris of the belfry.
import {mix} from '../vitus/mesh.js'

export const west=-626.95,east=-569.779,width=east-west
export const base=u=>-147.9+1.444*u/width
export const point=(u,y,d=0)=>[west+u,y,base(u)+d]
export const uv=(x,y)=>[x/1536,y/1536]
export const shades={
 plaster:[.673,.61,.534],shadow:[.399,.358,.297],trim:[.81,.74,.672],
 carved:[.579,.513,.419],honey:[.267,.195,.127],sand:[.29,.211,.153],
 gold:[.843,.629,.238],black:[.021,.019,.018],gray:[.09,.088,.092],
 iron:[.043,.042,.041],brass:[.146,.098,.062],veil:[.066,.059,.054],
}
export const patches={
 upper:[1256,13,1521,185],lower:[975,15,1234,184],
 panes:[1007,259,1105,577],herm:[[1158,211,1230,621],[1248,211,1319,621]],
 grille:[1352,232,1500,511],stone:[977,892,1233,954],grate:[994,991,1152,1324],
 shell:[1189,982,1520,1199],frieze:[1191,1230,1516,1509],
 render:[27,532,129,1184],fillet:[103,85,828,128],base:[977,1410,1162,1503],
}
export function mason(b){
 const p=point
 function slab(a,c,y,Y,d,t=shades.plaster){
   if(c-a<.0002||Y-y<.0002)return
   b.face('stone',p(a,y,d),p(c,y,d),p(c,Y,d),p(a,Y,d),t)
 }
 function side(a,y,c,Y,d,D,t=shades.shadow){
   if(Math.abs(d-D)<.0001||Math.hypot(a-c,y-Y)<.0001)return
   b.face('stone',p(a,y,d),p(c,Y,d),p(c,Y,D),p(a,y,D),t)
 }
 function plate(a,c,y,Y,d,box=patches.render,g=.91){
   if(c-a<.0001||Y-y<.0001)return
   const [u,v,U,V]=box
   b.grid('photo',Math.ceil((c-a)/.675),Math.ceil((Y-y)/.817),
      (s,t)=>p(mix(a,c,s),mix(y,Y,t),d),(s,t)=>uv(mix(u,U,s),mix(V,v,t)),g)
 }
 function raised(a,c,y,Y,d,D,t=shades.plaster,box=null,g=1){
   if(c-a<.0001||Y-y<.0001)return
   side(a,y,c,y,d,D,shades.shadow);side(a,Y,c,Y,d,D,t)
   side(a,y,a,Y,d,D,t);side(c,y,c,Y,d,D,t)
   if(box)plate(a,c,y,Y,D,box,g)
   else slab(a,c,y,Y,D,t)
 }
 function profile(a,c,levels){
   for(let j=1;j<levels.length;j++){
     const [y,d]=levels[j-1],[Y,D,t=shades.carved]=levels[j]
     if(y===Y&&d===D)continue
     b.grid('stone',Math.ceil((c-a)/2.1),1,(s,r)=>p(mix(a,c,s),mix(y,Y,r),mix(d,D,r)),null,t)
   }
 }
 function line(P,Q,r=.016,t=shades.iron,n=6){b.line('stone',p(...P),p(...Q),r,n,t)}
 function arch(a,y,r,h,n=24){
   return Array.from({length:n+1},(_,k)=>{
      const q=Math.PI*k/n
      return [a-r*Math.cos(q),y+h*Math.sin(q)]
   })
 }
 function rim(path,dy,d,D,t=shades.plaster){
   for(let j=1;j<path.length;j++){
     const [a,y]=path[j-1],[c,Y]=path[j]
     side(a,y,c,Y,d,D,shades.shadow);side(a,y+dy,c,Y+dy,d,D,t)
     b.face('stone',p(a,y,D),p(c,Y,D),p(c,Y+dy,D),p(a,y+dy,D),t)
   }
 }
 return {b,p,slab,side,plate,raised,profile,line,arch,rim}
}
