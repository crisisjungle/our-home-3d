// Canonica of 1871 behind Santa Maria di Loreto. Panek's rear photograph
// looks down the street to the short elevation of relation 1892871.
// Project brickwork and the A FVND AD MDCCCLXXI inscription separately,
// keeping the pediment and paired columns in front of the fanlight.
import { PI, tex, ivory, cream, coal, pediment, frame, column } from './stonework.js'

const warm=0xd8b68d, paper=0xead3ad, shade=0xb58e68, iron=0x51493e, dark=0x302923
const both=[-1,1], wash=tex('rectoryWash',0xf2f1ed,null,.881)

function rear(b,width,far){
  const t=width/6.11
  b.wall(-.035,.133,0,6.11*t,6.227,tex('rectoryChannel'),1.285)
  b.wall(-.056,3.651,0,6.11*t,2.764,tex('rectoryVoussoir'),1.146)
  b.wall(-.071,.27,0,1.314,2.453,tex('rectoryGate'),1.411)
  b.wall(-.043,6.521,0,6.11*t,4.991,tex('rectoryBay'),1.593)
  b.wall(-.132,6.234,0,6.133*t,.402,tex('rectoryDate'),1.41)
  b.wall(-.093,12.369,0,6.054*t,.682,tex('rectoryBalcony'),1.233)
  if(far)return
  // Narrow rusticated base and radiating arch stones.
  for(const side of both){
    const z=2.14*t*side
    for(let k=0;k<7;k++){
      const y=.731+k*.369
      const u=k%4*.25,v=u+.25
      const field=tex('rectoryStone',0xfff6e4,([,h,z])=>[.5+(z-2.14*t*side)/(1.899*t),u+(v-u)*(h-y)/.369],1.166)
      b.wall(-.084,y,z,1.899*t,.369,field)
      b.box(-.085,y+.009,z,.058,.018,1.894*t,shade)
      b.box(-.083,y+.175,z+(k%2?.381:-.058)*side,.033,.313,.012,0x795d43)
    }
    b.box(-.122,.381,z,.285,.734,1.909*t,warm)
    b.box(-.122,.724,z,.334,.088,1.914*t,paper)
    b.box(-.129,8.935,side*1.939,.243,4.614,.459,paper)
    b.box(-.151,11.052,side*1.931,.316,.359,.566,warm)
    b.wall(-.331,10.882,side*1.937,.602,.484,tex('rectorySculpt'),1.612)
    b.box(-.177,11.329,side*1.937,.424,.113,.723,paper)
    for(let j=0;j<15;j++){
      b.box(-.113,6.787+j*.307,side*(width/2-.243),.197,.228,j%2?.41:.552,warm)
    }
  }
  b.wall(-.089,.182,0,2.263,3.958,dark)
  b.wall(-.122,.27,0,1.361,2.571,tex('rectoryGate'),1.66)
  b.box(-.193,.143,0,.588,.293,2.312,warm)
  frame(b,-.141,.266,0,1.704,2.847,.142,.106,paper)
  frame(b,-.132,.118,0,2.194,3.644,.211,.127,warm)
  b.box(-.146,3.339,0,.215,.481,1.812,warm)
  pediment(b,-.238,3.724,0,2.302,.369,paper,.097)
  for(const side of both)b.box(-.284,3.322,side*1.018,.231,.696,.108,shade)
  b.disc(-.221,3.733,0,1.16,1.128,coal,22,0,PI)
  // Central round-headed light flanked by short rectangular openings.
  for(const side of both){
    column(b,-.254,.839*side,6.641,9.518,.124,paper,warm,12)
    for(const [y,h,w]of [[6.696,.109,.478],[9.468,.122,.557],[9.609,.132,.813]]){
      b.box(-.266,y,side*(y<9?.839:1.021),.374,h,w,paper)
    }
  }
  b.ring(-.083,9.582,0,.89,.909,.168,.214,warm,28,0,PI)
  b.ring(-.159,9.582,0,1.029,1.044,.068,.197,paper,28,0,PI)
  b.box(.021,12.677,0,.214,.734,width-.059,warm)
  b.wall(-.142,12.389,0,width-.167,.628,tex('rectoryBalcony'),1.192)
  b.box(.033,13.05,0,.341,.075,width+.033,shade)
  b.close(()=>{
    // Three brackets are visible above the inscription in the source.
    for(const z of [-1.681,0,1.681]){
      b.beam([-.106,12.806,z],[-.626,13.398,z],.037,iron)
      b.box(-.652,13.365,z,.164,.046,.426,iron)
      b.box(-.712,13.321,z,.056,.091,.351,ivory)
    }
  })
}
function longBay(b,gate,square,loft){
  b.wall(-.072,6.141,0,1.951,3.704,tex('rectorySideWindow'),square?1.081:.93)
  if(loft)b.wall(-.072,10.184,0,1.531,1.293,tex('rectorySideLoft'),1.089)
  b.wall(-.13,.092,0,gate?2.483:1.964,gate?4.666:4.652,
    tex(gate?'rectorySideDoor':'rectorySideGrate'),1.072)
  for(const [h,w,d]of [[6.167,2.108,.286],[9.871,2.129,.337]]){
    b.box(-d/2,h,0,d,.103,w,paper)
  }
  if(!gate){
    b.box(-.192,1.119,0,.384,.148,2.051,paper)
    b.box(-.187,4.81,0,.392,.087,2.084,paper)
    b.wall(-.162,.214,0,1.009,.665,dark)
    b.close(()=>{
      for(let i=-3;i<=3;i++)b.box(-.183,.549,.123*i,.049,.67,.033,iron)
    })
  }
  b.close(()=>{
    if(gate){
      pediment(b,-.15,4.303,0,2.48,.661,paper,.117)
      b.box(-.292,.073,0,.601,.148,2.105,cream)
    }
    for(const sign of both)for(const y of [9.57,gate?3.858:4.522]){
      b.box(-.152,y,sign*(gate&&y<4?.997:.854),.242,.367,.162,warm)
    }
  })
}

export function fornariFace(b,w,i,far){
  if(i===3)return rear(b,w,far)
  const square=i===4
  // The last metres of the long wall end at the square campanile.
  const length=square?w-3.437:w,offset=(length-w)/2
  b.frame(0,offset,0,()=>{
    if(far&&square){
      b.wall(-.024,.156,0,length,11.693,tex('rectorySouth'),1.14)
      return
    }
    const n=square?5:i===1?2:3
    const step=(length-1.248)/n
    for(let j=0;j<n;j++)b.frame(0,(j+.5-n/2)*step,0,()=>{
      b.wall(-.039,.028,0,step+.026,11.834,wash)
      b.box(-.059,.527,0,.111,1.058,step+.091,ivory)
      if(far){
        b.wall(-.097,1.047,0,1.78,3.651,tex('rectorySideGrate'))
        b.wall(-.09,6.094,0,1.889,3.813,tex('rectorySideWindow'))
      }else longBay(b,square&&j===2,square,true)
    })
    if(far)return
    for(const sign of both){
      b.box(-.055,6.115,sign*(length-.538)*.5,.213,11.632,.709,warm)
      for(let k=0;k<27;k++){
        b.box(-.162,1.233+.397*k,sign*(length-.543)*.5,.099,.347,k%2?.418:.634,paper)
      }
    }
    if(square){
      const z=-step*.721
      b.box(-.158,5.994,z,.211,11.787,.081,iron)
      b.beam([-.172,11.857,z],[-.311,12.257,z-.403],.08,iron)
      b.wall(-.073,3.075,-step*1.492,1.027,.695,tex('rectorySidePlaque'))
    }
  })
}
