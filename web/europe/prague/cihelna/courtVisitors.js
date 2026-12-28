import {path} from '../../people/routes.js'
import {riverSeats} from './parkStair.js'
import {benches} from './parkFurniture.js'
import {lawnHeight} from './parkGround.js'
import {faces} from './corner.js'
import {axes} from './skin.js'
import {parapet} from './yardGarden.js'
import {cafeSeats} from './courtyardCafe.js'

// Staging with licensed full-body scans. The two photographs locate a
// pause in the open area by the sign. The circuits and timing are ours.
export function visitors(){
  const f=axes.Q2
  const crew=cafeSeats()
  const base={room:null,square:null,brickCourt:true}
  const route=[[16.86,17.875],[16.534,9.724],[14.315,5.976],[9.681,5.436],[6.379,6.329],
    [6.415,12.78],[7.382,16.882],[10.049,17.607]].map(p=>f.plan(...p))
  for(const [i,[list,d,kind,coat,rate]]of [
    [route,1.33,41,0x482c27,1.062],[route,2.474,112,0x597487,1.062],
    [route,18.261,83,0xddc29d,1.062],[route,28.477,61,0x85412b,1.062],
    [route.slice().reverse(),5.157,75,0x44504d,1.17],
    [route.slice().reverse(),22.681,148,0x8c6759,1.17]
  ].entries()){
    crew.push({...base,line:path(list),kind,coat,offset:i*5.47,side:.403,amplitude:0,
      base:d-rate*6.73,scale:i%2?.985:1,rate,streetCircuit:true})
  }
  for(const [u,v,yaw,kind,coat,scale,sceneDate]of [
    [12.61,8.94,-1.75,178,0x191719,.95,'brickWorks'],
    [12.156,9.133,-.208,167,0x191725,.95,'brickDusk'],
    [14.55,8.45,-.329,167,0x372a2c,.952,'brickGallery'],
    [5.672,.94,1.257,95,0x714a3e,.985,'brickApril'],
    [4.693,1.18,2.59,51,0x2e3330,1.03,'brickApril'],
    [15.396,14.728,1.077,127,0x9f6552,.998,'brickAugust']
  ]){
    const [x,z]=f.plan(u,v)
    crew.push({...base,kind,sceneDate,x,z,yaw,stopped:true,scale,coat,offset:.4,shade:.869,trousers:.684})
  }
  // Bricks 2. Visitors sit on the cap, facing into the yard.
  // Feet use the same .469 m seat calibration as seated.py.
  for(const [u,v,id,yaw,scale]of [[.783,.1,1061,-.187,.981],[1.523,.109,1011,.138,.962]]){
    const [x,z]=parapet.plan(u,v)
    crew.push({...base,kind:id,sceneDate:'brickTour',x,z,y:7.48-.469*scale,
      yaw:Math.atan2(parapet.dz,-parapet.dx)+yaw,stopped:true,seated:true,scale,offset:u*3,wallSeat:true})
  }
  // White Swan. The feet at the distant kerb in the evening image are
  // clearer than the moving heads. Reverse direction on the inner strip.
  const street=faces[1]
  const points=[[9.552,8.86],[37.,8.851],[46.242,8.805],[47.634,8.784],
    [48.039,8.391],[47.607,7.988],[45.873,8.011],[32.01,8.069],[9.739,8.035],[9.271,8.438]]
  const line=path(points.map(([x,y])=>street.plan(x,y-.378)))
  for(const [i,[along,depth,kind,coat,scale,sceneDate]]of [
    [28.197,8.109,61,0x423639,.971,'brickSwan'],
    [36.47,8.114,112,0x463731,1,'brickSwan'],
    [41.148,8.081,75,0x292325,.989,'brickSwan'],
    [42.401,8.067,83,0x343641,.98,'brickSwan'],
    [46.491,8.809,41,0xa3a5a4,1.012,'brickSwanDay']
  ].entries()){
    const [px,pz]=street.plan(along,depth-.378)
    let start=0,error=Infinity
    for(let j=0;j<1250;j++){
      const t=j*line.total/1250,a=line.sample(t)
      const d=(a.x-px)**2+(a.z-pz)**2
      if(d<error){start=t;error=d}
    }
    const rate=1.112
    crew.push({...base,line,kind,coat,scale,sceneDate,brickLane:true,offset:i*.7601,
      side:0,rate,base:start-rate*6.73,amplitude:0})
  }
  const bank={...base,stopped:true,seated:true,riverSeat:true,sceneDate:'brickRiver'}
  // TaK 07, downstream half. Three people on the timber with their knees
  // up, four more on the benches beyond. Body scans are not of the sitters.
  for(const [i,u,dist,kind,turn,scale]of [
    [5,.026,.715,2148,-.157,.98],
    [3,.689,.766,2137,-.061,.957],
    [3,-.009,.706,2178,.104,.965]
  ]){
    const s=riverSeats[i],[x,h,z]=s.point(u,dist),yaw=Math.PI*.5-s.angle+turn
    crew.push({...bank,x,y:h+.001,z,kind,scale,yaw,offset:i+u*3.13})
  }
  for(const [i,u,kind,turn]of [[5,.564,1118,.071],[5,1.334,1127,-.18],[6,.541,1167,.073],[6,1.329,1174,-.106]]){
    const f=benches[i],[x,z]=f.plan(u,.009)
    const y=lawnHeight(...f.plan(f.w*.5))+.481-.469
    crew.push({...bank,x,y,z,kind,scale:1,yaw:Math.atan2(-f.dz,f.dx)+turn,offset:i*.34+u*4.1})
  }
  return crew
}
