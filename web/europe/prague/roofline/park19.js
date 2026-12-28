// Mostecká, 17 August 2019, seen looking west from the bridge tower.
// The lorry has an open rear. Keep this as a three-sided bed, so moving
// up the road reveals the floor and the inner faces of its flat sheets.
import * as T from 'three'
import dates from './park19.json'
export {default as streetGlass} from './park19.webp'
const colour=n=>new T.Color(n).toArray()
const shade=(c,t)=>c.map(v=>v*t)
const {sin,cos,PI,abs,exp}=Math
const {lerp:mix}=T.MathUtils
const steel=colour(0x85827d),rim=colour(0xaca49b),wood=colour(0x725c48)
const rubber=colour(0x242124),dark=colour(0x120f12),pane=colour(0x152129)

function openBed({grid},p,o){
 const canvas=colour(parseInt(o.paint,16)),lining=shade(canvas,.18)
 const cab=colour(0xaaa7a7)
 // Axes are half length, height and half width in the existing wheel frame.
 const box=(a,b,y,h,left,right,tint,k=0)=>{
   const make=(u,t,v)=>p(mix(a,b,u),mix(y,h,t),mix(left,right,v))
   for(const end of [0,1]){
     grid(1,1,(i,j)=>make(end,i,j),shade(tint,.82),k)
     grid(1,1,(i,j)=>make(i,end,j),shade(tint,end?1:.58),k)
     grid(1,1,(i,j)=>make(i,j,end),tint,k)
   }
 }
 box(-.95,.985,.133,.213,-.63,.63,rubber)
 box(-.995,.57,.224,.266,-.985,.985,steel,.03)
 box(-.973,.55,.266,.269,-.945,.945,shade(wood,.65))
 box(-.99,-.951,.161,.217,-.948,.948,dark)
 box(-.996,-.986,.168,.201,-.24,.24,steel)
 // The short cab is mostly hidden by the high canvas in V0. Use a
 // plain, unbranded silhouette. Its colour and blind side are estimates.
 const nose=(t,v,lift=0)=>p(.995-.138*t-.018*v*v+lift,.424+.246*t,v*(.878-.046*t))
 box(.569,.979,.224,.428,-.878,.878,cab,.048)
 box(.761,.985,.133,.237,-.861,.861,rubber)
 box(.564,.86,.669,.687,-.848,.848,cab,.053)
 grid(10,4,(u,t)=>nose(t,u*2-1),cab,.043)
 grid(10,4,(u,t)=>nose(.08+t*.86,(u*2-1)*.934,.002),pane,.168)
 grid(8,2,(u,t)=>p(.982,.311+.1*t,1.16*(u-.5)),rubber,.018)
 for(const j of [-1,1]){
   const port=(u,t,e=0)=>p(.564+(.413-.138*t)*u,.424+.246*t,j*(.878-.046*t+e))
   grid(1,2,(u,t)=>port(u,t),cab,.061)
   grid(1,2,(u,t)=>port(.081+.872*u,.088+.795*t,.006),pane,.219)
   grid(1,1,(u,t)=>p(.982,.343+.059*t,j*(.619+.206*u)),rim,.212)
   // Sill, wheel arch and the outer edge of the metal bed.
   for(const a of [-1,1]){
     grid(18,1,(f,t)=>p(a*.59+(.118+.008*t)*cos(f*PI),.112+(.125+.007*t)*sin(f*PI),
         j*(.991-.034*t)),rubber)
   }
   grid(1,1,(u,t)=>p(-.992,.167+t*.037,j*(.652+u*.246)),colour(0x780f13),.049)
   box(-.983,.557,.253,.286,j*.945,j*.98,steel,.048)
   box(-.99,-.966,.268,.977,j*.935,j*.984,shade(steel,.59))
   box(.539,.56,.268,.977,j*.934,j*.984,shade(steel,.51))
 }
 // Close the headboard, leaving the camera-facing end open. The roof
 // runs from the near roll at -.993 to the headboard at +.575.
 box(.551,.565,.265,.972,-.97,.97,lining)
 const thread=f=>Math.pow(.5+.5*cos(f*PI*8),13)
 const tarp=(u,t,inner)=>p(mix(-.99,.575,u),.99+.012*(1-t*t)-.012*(u-1)**2-.003*thread(t*.5+.5)-inner,t*.98)
 grid(12,32,(u,t)=>tarp(u,t*2-1,0),(u,t)=>shade(canvas,1.06-.132*thread(t)))
 grid(4,4,(u,t)=>tarp(u,t*2-1,.003),shade(lining,.45))
 for(const j of [-1,1]){
   const wall=(u,t,inset)=>{
     const hem=.276+.006*sin(PI*9*u)
     const fold=.012*cos(20*PI*u+t*2)*sin(PI*t)
     return p(mix(-.989,.575,u),mix(hem,.99-.012*(u-1)**2,t),
       j*(.98-inset-.016*sin(PI*t)+fold))
   }
   grid(32,5,(u,t)=>wall(u,t,0),(u,t)=>shade(canvas,.275+.194*t))
   grid(16,4,(u,t)=>wall(u,t,.023),(u,t)=>shade(lining,.24+.664*(1-u)))
   grid(18,1,(u,t)=>wall(u,t*.025,-.007),shade(steel,.46),.042)
 }
 // V0 (844,2128)…(915,2121). A rolled canvas hangs low on the left,
 // doubles back near the middle and leaves a pale taut lip on the right.
 const roll=(u,t)=>{
   const v=u*2-1,a=PI*2*t
   const loose=exp(-18*(v+.318)**2)
   const r=.014+.021*loose+.005*cos(31*v)
   const y=.977+.038*loose+.009*sin(8*v)+r*sin(a)
   return p(-.974+.044*loose+.024*sin(5*v)+r*cos(a),y,v*.981)
 }
 grid(38,8,roll,(u,t)=>shade(canvas,.321+.28*sin(PI*t*2)+.036*sin(32*u)))
 grid(38,3,(u,t)=>{
   const v=u*2-1,d=exp(-16*(v+.29)**2)
   return p(-.984+t*(.15+.178*d),.983+.003*t+.056*d*(1-t)+
      (.012*cos(17*v)+.018*sin(5*v))*(1-t),v*.973)
 },(u,t)=>shade(canvas,.34+.042*sin(25*u)+.43*t))
 // Visible slats on the left, darker towards the headboard. The pale
 // small cylinder and low box are on the other side of the bed lip.
 for(let layer=0;layer<3;layer++){
   const a=-.977+layer*.145,y=.269+layer*.049
   box(a,.093,y,y+.031,-.895,-.328,shade(wood,.441))
   for(let k=0;k<5;k++){
     const v=-.884+k*.113
     box(a,.109,y+.031,y+.049,v,v+.083,shade(wood,.761-.096*layer))
   }
 }
 box(-.956,-.648,.269,.344,.729,.893,shade(canvas,.628))
 const bucket=(u,r,y)=>p(-.895+.047*r*cos(2*PI*u),y,.55+.131*r*sin(2*PI*u))
 grid(14,1,(u,t)=>bucket(u,.786+.214*t,.269+.096*t),rubber)
 grid(14,1,(u,t)=>bucket(u,1.025,.351+.017*t),rim,.024)
 grid(14,1,(u,t)=>bucket(u,t,.367),steel)
}
// Each side of the street has different reflections. The fifth probe
// belongs to the recessed arcades beyond the main line of vehicles.
export const park19=dates.map(o=>{
 const slot=o.tag==='V0L8'?4:o.tag.startsWith('V0L')?
    (o.pose[0]>-432?0:1):(o.pose[0]>-432?2:3)
 return {...o,slot,body:o.p==='tarpaulin'?openBed:null}
})
