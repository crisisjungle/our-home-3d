// Editorial time drives the camera. Flight, spray, propellers and all
// airborne objects share a second, monotone clock. Distances in metres.
import {seaFlight,ride,waterY,shoes} from './skids.js'
import {path,smooth} from '../iceland/cinema/tracks.js'
export const fps=30
const {sin,cos,PI}=Math,rad=PI/180
export const berth=[-184,134,120]
export const touchdown=83.17,unmoor=83.65
// Landing feet, stair extension and the meadow use a common height.
export const sill=1.342
const site={count:4,end:8.573+4*.293,rise:(sill-.555)/5,toes:[-sill,-sill],
 pads:shoes.map(([x,z])=>[x,z,sill,[[-.414,-.4675],[.414,-.4675],[.414,.4675],[-.414,.4675]]
   .map(([dx,dz])=>[x+dx,-sill-.028,z+dz])])}
export const film=[
 {id:'00_lantern',name:'窗灯',duration:3,spp:56,fadeIn:.68,dusk:.92,clock:3,glow:.045,ev:-.08,
  flight:[[0,-13,-110],[3,-9,-92],[6,-3,-71]],
  // Orbit angle, radius, camera height, target height, FOV, screen offset, roll, focus
  cam:[[-23,10.1,1.31,1.47,31,0,1,4],[-10,12,1.98,1.89,32,.01,0,5.6],[12,17.5,4.2,3.15,36,.01,-1.3,10.6]],
  target:[[-2.21,0,-6.3],[-1.35,0,-6],[.12,0,-3.5]],radius:.034},
 {id:'01_strings',name:'放飞',duration:4,spp:56,dusk:.91,clock:6,
  flight:[[6,-3,-71],[10,7,-45],[17,29,-13]],
  cam:[[-4,14,2.63,7.36,33,.01,1,14],[-5,16.3,3.4,9.74,42,.017,1,17],
    [-7,22.5,4.8,14.2,52,.026,.5,23],[-11,41,7,16,56,.032,-1,38],[-13,72,12,27.4,55,.068,-2,64]],
  radius:.032},
 {id:'02_dawn',name:'云海群岛',duration:5,spp:48,dusk:.96,clock:10,skySun:[.36,.144,1],
  flight:[[17,29,-13],[35,49,53],[50,68,133]],
  cam:[[-11,136,23,43,45,.121,-2],[3,144,35,44,43,.099,0],[18,151,56,44.4,41,.064,1.6]]},
 {id:'03_billow',name:'擦过云沿',duration:4.5,spp:48,dusk:.79,clock:15,radius:.061,cloud:1,
  flight:[[50,68,133],[58,66,199],[67,73,267]],
  cam:[[31,71,26,19,46,-.04,3],[61,46,17,14.4,48,-.05,1],[95,33,9,9.1,44,-.11,-3],[122,44,6,13.2,51,-.1,-4]]},
 {id:'04_window',name:'窗外的晨光',duration:3.5,spp:48,clock:19.5,dusk:.49,skySun:[.946,.185,.56],cloud:1,
  flight:[[32,82,140],[44,88,191],[65,101,253]],windowYaw:32,
  // Home camera position, aim point, FOV, diopters. The outside eye rides
  // this very same window, with the pitch, roll and heading of the craft.
  home:[[4.15,1.247,1.98,3.44,1.495,6.4,50.5,.4],[4.165,1.456,2.82,3.55,1.76,6.4,51,.186],
   [4.079,1.573,3.679,3.703,1.84,6.4,52,.009]],ev:.013,radius:.008},
 {id:'05_azure',name:'云上蓝天',duration:4.5,spp:48,clock:23,dusk:.045,high:true,cloud:2,skySun:[.71,.74,-.44],
  flight:[[66,407,12],[95,455,97],[120,482,185]],
  cam:[[-17,166,53,44,42,.049,1],[-1,151,44,44,42,.032,0],[21,142,24,43,44,-.021,-2]]},
 {id:'06_approach',name:'落向倒影',duration:3.5,spp:48,dusk:.56,water:true,cloud:2,from:-4.27,span:4,
  cam:[[-33,136,44,43.5,45,.096,1],[-15,93,17,26,47,.087,0],[13,52,3.1,11.3,48,.043,-1]]},
 {id:'07_kiss',name:'轻点海面',duration:5,spp:64,dusk:.56,water:true,from:-.27,slow:true,span:2.32,radius:.038,
  cam:[[39,31,4.1,4.35,31,-.127,-3,26],[64,27,1.95,3,30,-.087,-1,22],[88,25,1.18,2.88,29,-.012,1,21.2],[113,27,2.6,3.65,32,.078,2,22],[136,34,6.3,5.4,36,.139,1,30]]},
 {id:'08_wake',name:'两行白浪',duration:3,spp:48,dusk:.56,water:true,from:2.05,span:2,
  cam:[[-121,66,6,13.3,44,-.07,-2],[-93,64,3.1,13.7,47,-.085,0],[-67,62,5.4,14,48,-.099,2]]},
 {id:'09_lift',name:'水珠落回海里',duration:4,spp:48,dusk:.56,water:true,from:4.05,
  cam:[[32,54,32,9,49,-.085,5],[11,95,36,25.7,48,-.04,2],[-18,151,17,39.6,47,.038,-1]]},
 {id:'10_gateway',name:'风铃峡谷',duration:5,spp:48,dusk:.23,clock:42,bow:.17,
  flight:[[-106,87,21],[-106,76,126],[-118,46,242]],
  cam:[[-12,162,54,45,44,.163,2],[-4,141,32,42,45,.15,0],[7,130,19,40.6,47,.12,-2]]},
 {id:'11_slalom',name:'岩壁间',duration:3.5,spp:56,dusk:.115,clock:47,radius:.068,
  flight:[[-125,21,350],[-139,18,417],[-159,13,490],[-164,9,551],[-153,19,627]],
  cam:[[12,48,10,14,56,.02,-3],[-3,46,15,15,56,.085,3],[-17,41,23,15,56,-.01,5]]},
 {id:'12_cabin',name:'风塔经过窗前',duration:3,spp:48,clock:50.5,dusk:.18,windowYaw:84,
  flight:[[-217,87,332],[-281,95,316],[-369,100,313]],
  home:[[4.15,1.39,3.59,3.45,1.29,6.4,55,.051],[4.20,1.371,3.96,3.44,1.38,6.4,57,.044],
    [4.09,1.347,4.21,3.26,1.48,6.4,58,.054]],ev:-.07,radius:.007},
 {id:'13_chimes',name:'风塔来信',duration:4.5,spp:48,dusk:.14,clock:53.5,radius:.075,
  flight:[[-204,86,376],[-266,96,356],[-333,102,347]],
  cam:[[-57,64,6,15,44,-.115,0],[-11,54,10,15.2,45,-.055,-2],[23,50,32,14,46,.107,-4]]},
 {id:'14_arc',name:'虹桥',duration:6,spp:48,dusk:.085,clock:58,bow:1.16,skySun:[-.49,.476,-.786],ev:-.15,
  flight:[[-126,-45,202],[-86,-1,258],[-25,45,329]],
  cam:[[-12,144,66,44.5,45,-.118,1],[2,146,31,43,46,-.056,-2],[13,131,3,39.6,48,.053,-3]]},
 {id:'15_wall',name:'迎着水雾爬升',duration:5,spp:60,dusk:.09,clock:63,radius:.058,cloud:3,ev:-.14,
  flight:[[17,49,405],[53,91,433],[86,148,451],[113,195,472]],
  cam:[[-65,53,22,14,47,-.112,-5],[-45,45,7,13.8,51,-.023,-2],[-18,41,1,15.5,55,.057,2]]},
 {id:'16_time',name:'沿瀑口掠升',duration:7,spp:64,dusk:.12,clock:68,cloud:3,slow:true,span:3.3,radius:.066,ev:.015,
  flight:[[113,195,472],[117.6,204.95,489],[123.9,208.45,506],[128.4,213.75,524]],
  cam:[[-19,47,4.5,13.7,47,.123,1,43],[-51,42,7.2,13.5,51,.083,-1,36],[-87,28.3,11,6.94,44,.026,-3.6,24],[-120,34.5,17,9.8,53,-.085,-5,31],[-153,44.5,27,13.1,51,-.131,-3,45],[-185,58,45,11.9,44,-.094,1,63]]},
 {id:'17_over',name:'跨越悬瀑',duration:3.5,spp:56,dusk:.15,clock:71.3,span:5,
  flight:[[128.4,213.75,524],[130,229,563],[120,265,612]],
  cam:[[113,91,120,45,53,-.092,6],[148,115,112,41,48,-.094,3],[178,131,89,43,45,-.13,-1]]},
 {id:'18_sail',name:'追着暮光飞',duration:3.5,spp:48,dusk:.66,clock:76.3,radius:.12,
  flight:[[120,265,612],[125,314,674],[148,377,737]],
  cam:[[-54,143,65,45,44,-.087,-3],[-38,142,52,44,44,-.045,-1],[-26,137,24,42.7,44,.014,1.5]]},
 {id:'19_settle',name:'靠岸',duration:4,spp:56,dusk:.87,clock:81,landing:true,skySun:[-.143,.148,1],radius:.036,
  cam:[[-36,44,12,4.7,41,.019,-1,40],[-23,29,5.45,4.21,39,.042,.28,24],[-16,26.5,2.92,3.83,38,.073,.25,19],[-10,28,2.64,3.81,37,.086,0,22]]},
 {id:'20_roost',name:'悬崖上的家',duration:5,spp:48,dusk:.94,clock:85,landing:true,skySun:[-.143,.148,1],fadeOut:.94,
  cam:[[-2,64,7.2,16.4,41,.126,.47],[-4,76,9.7,11.6,42,.135,0],[-5.5,90,12.4,6.7,42,.143,0],[-6,95,13.1,4.2,42,.15,0]]}
]
let total=0
for(const s of film){
 s.frames=s.duration*fps;s.first=total;total+=s.frames
 s.canyon=s.first>=40*fps
}
export const frames=total
if(total!==90*fps)throw Error('Picture length changed')
export function elapsed(t,u){
 // Stay above 37% of real time even in mid-orbit. Carry the same
 // speed into the cut to the wide view of the twin wakes.
 const span=t.span??t.duration
 return span*(t.slow?u+.4*u*(1-u)*(1-2*u):u)
}
export function landAt(t){
 const [x,y,z]=berth
 const before=Math.max(0,touchdown-t),after=Math.max(0,t-touchdown)
 const compression=-.105*Math.sin(10.6*after)*Math.exp(-5.27*after)*(1-smooth(.48,.94,after))
 return [x+before*before*.68,y+sill+before*(1.14+3.33*before)+compression,z-before*before*5.97]
}
export function state(t,u){
 const e=elapsed(t,u),seaTime=(t.from||0)+e
 const len=t.span??t.duration,time=t.water?32+seaTime:t.clock+e
 const at=q=>t.water?seaFlight(seaTime+q):t.landing?landAt(time+q):path(t.flight,(e+q)/len)
 const pos=at(0),a=at(-.29),b=at(.29)
 const vel=b.map((v,k)=>(v-a[k])/.58),acc=b.map((v,k)=>(v+a[k]-2*pos[k])/.0841)
 const [x,y,z]=pos,speed=Math.hypot(vel[0],vel[2])
 const yaw=t.landing?0:Math.atan2(vel[0],vel[2]),turn=(vel[2]*acc[0]-vel[0]*acc[2])/Math.max(.001,speed*speed)
 const load=t.water?ride(seaTime):null
 const contact=t.water?Math.max(...load.slice(3)):0
 const air=t.landing?1-smooth(touchdown-.85,touchdown+.08,time):1
 const roll=t.water?load[2]:air*(.043*sin(1.24*time)+.018*sin(2.6*time-.84)-.28*turn)
 const pitch=t.water?load[1]:air*(.032*cos(1.43*time)+.014*sin(.4*time)-.0016*vel[1])
 const updraft=t.cloud===3?smooth(399,472,z)*(1-smooth(494,524,z)):0
 const windX=2.6*sin(.76*time)+1.05*cos(2.3*time)+updraft*(4.3*sin(3.4*time)-2.6)
 const raise=t.id==='01_strings'?u:t.id==='00_lantern'?0:1
 const release=t.landing?Math.max(0,time-unmoor):0
 const m={pitch,roll,time,raise,release,ax:turn*speed,ay:acc[1],az:0,windX,windZ:2.1-8.2*updraft,vertical:vel[1]-updraft*6,
   waterGap:t.water?y-waterY+.14:999,wet:contact,impact:contact,cloud:t.cloud?1:0,gust:.36+.23*sin(time)+.58*updraft,sightseeing:true}
 const f={active:true,external:true,x,alt:y,z,yaw,speed,turn,balloons:18,v:vel[1],motion:m}
 if(t.landing)f.berth={gear:smooth(80.7,82.25,time),site}
 const home=t.home?path(t.home,u):null
 const [angle,r,h,look,fov,off,bank,focus]=home?[0,0,0,0,home[6],0,0,1/Math.max(.005,home[7])]:path(t.cam,u)
 const [tx,,tz]=t.target?path(t.target,u):[0,0,0]
 const dist=focus||Math.hypot(r,h-look)
 return {...t,u,time,seaTime,f,vel,pos,t:u*t.duration,roomPose:home,
   eye:[r*sin(angle*rad),h,-r*cos(angle*rad)],target:[tx,look,tz],fov,off,bank:bank*rad,focus:dist,
   fade:t.fadeIn?smooth(0,t.fadeIn,u*t.duration):t.fadeOut?smooth(0,t.fadeOut,(1-u)*t.duration):1}
}
