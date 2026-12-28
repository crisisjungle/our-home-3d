// Driveway edges measured on the 2025 summer mosaic. The four heights
// below are estimates at the dropped kerbs. Every patch is cut on the
// terrain's triangle edges, so footsteps and tyres use the same grade.
import {townEN,townUV,streetAngle} from './saebol-plan.js'
import {pave} from './paving.js'
import {placeVehicle} from './parking-vehicles.js'

const concrete=[0x999791,-808,.105]
const asphalt=[0x696967,-809,.091]
const gravel=[0x9b896f,-810,.071]
const stone=[0x898477,-808,.115]
const ink=[0xbebcb2,-809,.102]
const vertex=([u,v])=>{
  const [e,n]=townEN(u,v)
  return [-e,0,n]
}
const sample=(ground,e,n)=>ground.elevation(e,n)
export function driveways(b,ground){
  const surfaces=[]
  function plane(points,[tint,style,thickness],side=15){
    if(side)surfaces.push({points,thickness})
    pave({facet(poly){
      const face=poly.map(([x,y,z])=>[x,y-.042+thickness,z,...townUV(-x,z)])
      b.facet(face,tint,1,style)
      if(!side)return
      for(let i=0;i<face.length;i++){
        const k=(i+1)%face.length,[,,,u,v]=poly[i],[,,,x,z]=poly[k]
        if(!(side&1&&v+z<1e-6||side&2&&u+x>2-1e-6||side&4&&v+z>2-1e-6||side&8&&u+x<1e-6))continue
        const A=face[i].slice(0,3),B=face[k].slice(0,3)
        b.quad(A,B,[B[0],B[1]-.18,B[2]],[A[0],A[1]-.18,A[2]],tint,.68)
      }
    }},ground,points.map(vertex),tint,style,sample)
  }
  function pad(l,r,s,n,material=asphalt,edges=15){
    plane([[l,s],[r,s],[r,n],[l,n]],material,edges)
  }
  // Two garages at the seaward end, one set back almost to the bank.
  plane([[-9.73,51.72],[-3,51.72],[-3,70.05],[-10.61,70.05]],asphalt)
  plane([[-9.73,51.72],[-10.23,62.02],[-17.17,57.82],[-16,56.18]],stone)
  pad(-3,1.33,51.72,74.22,concrete)
  pad(1.33,13.72,51.72,65.98,asphalt)
  pad(1.33,5.08,65.98,75.19,asphalt,6)
  pad(11.91,13.71,65.98,75.19,stone)
  pad(12.14,18,50.69,51.72,stone)
  pad(41.29,52.95,43,51.88,concrete)
  pad(45.58,52.95,40.72,43,concrete)
  pad(50.05,56.07,51.88,55.61,asphalt)
  pad(52.95,62.2,47.18,51.97,concrete)
  pad(62.2,71.46,43.06,51.97,concrete)
  pad(64.23,78.91,40.54,43.06,asphalt)
  pad(71.46,78.91,43.06,45.6,concrete)
  // North side of the main street and the western single-track.
  pad(-38.12,-27.86,7.84,16.94,asphalt)
  pad(-37.58,-28.25,7.74,7.84,stone)
  pad(-9.84,-.4,16.28,22.41,concrete)
  pad(-12.97,-9.84,16.28,22.41,asphalt)
  pad(-6.64,-.4,22.41,25.79,concrete)
  pad(4.48,12.64,10.13,23.31,concrete)
  pad(12.64,20.92,7.55,16.61,gravel)
  pad(4.48,12.64,7.55,10.13,gravel)
  pad(12.64,13.16,16.61,24.27,concrete)
  pad(10.14,12.64,23.31,26.51,stone)
  pad(46.24,55.56,9.31,26.99,concrete)
  pad(43.01,54.97,7.55,9.31,concrete)
  pad(52.95,55.56,26.99,35.92,asphalt)
  pad(60.68,69.11,9.31,34.4,asphalt)
  pad(61.52,71.13,7.55,9.31,asphalt)
  pad(69.11,71.64,9.31,31.81,stone)
  // Recessed stair towers and paved parking in front of Sæból 33–35.
  pad(12.87,56.16,-13.36,-6.25,asphalt)
  pad(26.14,43.4,-16.48,-13.36,asphalt)
  pad(25.71,29.36,-17.01,-16.48,concrete)
  pad(40.73,43.88,-17.01,-16.48,concrete)
  pad(4.18,12.87,-20.68,-15.06,concrete)
  pad(12.87,13.62,-20.68,-13.36,stone)
  pad(63.18,69.95,-11.56,-6.25,asphalt)
  // Raised walks stop exactly at the lowered side of the public pavement.
  pad(-17.87,-8.53,-8.67,2.79,concrete)
  pad(-27.95,-17.87,-1.57,2.79,asphalt)
  pad(-18.11,-8.53,-37.58,-30.98,asphalt)
  pad(-17.65,-11.23,-43.4,-37.58,stone)
  pad(-11.23,-8.53,-49.31,-37.58,stone)
  pad(-17.65,-11.23,-49.31,-47.88,stone)
  pad(-17.65,-8.53,-76.26,-63.12,asphalt)
  pad(-17.65,-9.11,-80.06,-76.26,gravel)
  pad(-17.65,-9.11,-83.85,-80.06,concrete)
  pad(-9.11,-8.53,-83.42,-81.98,concrete)
  pad(-17.65,-16.11,-89.58,-83.85,stone)
  pad(4.18,14.38,-58.49,-52.09,gravel)
  pad(4.18,12.99,-73.97,-59.37,asphalt)
  pad(4.18,11.26,-82.24,-75.13,concrete)
  pad(4.18,12.99,-66.67,-65.77,stone)
  for(const v of [-64.81,-65.19])pad(5.32,12.08,v,v+.06,ink,0)
  pad(-76.91,-63.32,-8.69,1.16,asphalt)
  pad(-76.91,-62.69,-29.95,-22.72,asphalt)
  pad(-76.91,-63.18,-40.52,-30.11,concrete)
  pad(-76.91,-62.37,-65.33,-57.37,asphalt)
  pad(-76.91,-68.53,-84.95,-78.76,stone)
  // Gravel shoulder opposite the west-bound lane. Two rows of stalls.
  pad(-76.4,-23.22,-122.16,-110.18,asphalt)
  pad(-59.04,-43.32,-130.7,-122.16,concrete)
  pad(-23.22,-18.86,-123.33,-110.18,stone)
  for(let i=0;i<=18;i++)pad(-75.4+i*2.77,-75.331+i*2.77,-121.95,-116.68,ink,0)
  pad(-75.4,-25.45,-116.73,-116.66,ink,0)
  // Fit the wheels to their four local contact points. The car parallel
  // to the street rests on the public carriageway, 92 mm over the DEM.
  return {elevation(e,n){
    const [u,v]=townUV(e,n)
    let rise=0
    for(const {points,thickness} of surfaces){
      if(thickness<=rise)continue
      let inside=true
      for(let i=0;i<4;i++){
        const [x,y]=points[i],[a,d]=points[(i+1)%4]
        if((a-x)*(v-y)<(d-y)*(u-x)){inside=false;break}
      }
      if(inside)rise=thickness
    }
    return ground.elevation(e,n)+(rise||.092)
  }}
}

const white=0xd8dbd7,silver=0xa6a9a7,inkBlue=0x27343c,red=0x9a3433
// Orientation of the long axis in quarter turns, body type and finish.
// The 2019 views show other cars. Match occupancy to the newer overhead
// view, keeping the shared vehicle models anonymous.
export const parked=[
  [-6.77,58.26,1,0,0x555958],[-6.32,67.35,-1,5,silver],
  [3.41,67.54,0,2,white],[3.43,59.57,2,1,silver],
  [-30.68,12.58,2,0,0x484648],[-7.82,18.93,-1,1,silver],
  [8.62,18.66,-1,0,red],[52.81,19.70,0,5,0x314262],
  [21.15,-9.38,0,5,0x2c4859],[28.45,-9.37,0,1,silver],
  [38.8,-9.44,2,4,white],[41.85,-9.35,0,5,0xa5a59f],[48.2,-9.31,2,1,inkBlue],
  [66.17,-9.1,0,0,white],
  [-13.45,1.04,-1,4,white],[-13.53,-5.45,1,5,white],[-22,1,-1,2,white],
  [-5.98,-19.9,2,0,0xbfc4c4],[-12.8,-32.39,1,5,white],[-12.7,-35.1,1,1,white],
  [-12.45,-74.9,-1,1,0x354340],
  [9.4,-54.32,-1,4,white],[9.4,-57.22,1,5,white],[7.92,-69.4,-1,2,white],[7.59,-79,1,0,white],
  [-72.77,-3.59,-1,0,0x434751],[-67.27,-25.76,-1,0,red],
  [-73.35,-62.08,1,1,silver],[-59.96,-119.37,0,5,inkBlue],[-31.94,-119.33,0,0,0x4e4543]
]
export function streetCars(b,grade,shades,obstacle){
  for(const [i,[u,v,turn,model,tint]] of parked.entries()){
    placeVehicle(b,grade,shades,obstacle,...townEN(u,v),
      streetAngle+turn*Math.PI/2+.052*Math.sin(i*12.89),model,tint)
  }
}
