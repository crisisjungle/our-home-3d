// The small square tower of Santa Maria di Loreto. The cupola has an
// octagonal open storey beneath it, then four high round arches. The
// bronze finial is a metal vane, not a second copy of the church cross.
// d2_4 and d2_6 show the two sets of openings. vetC and smdl72 show the
// lighter sheet metal around the equator in an earlier restoration.
import {PI, TAU, tex, ivory, cream, coal, gold, frame} from './stonework.js'
import { relief } from './carved-relief.js'

const sides=[-1,1], shade=0xbcae96, pale=0xeee9da, iron=0x524d45
const jamb=tex('drumBellJamb',0xfffbf5),wash=tex('drumBellBody',0xe3e8e4)
const lip=tex('fornariRoofTile')

function shaft(b){
  b.box(0,6.946,0,4.124,14.928,4.157,0xd09a70)
  b.around(0,0,2.091,4,i=>{
    for(const s of sides)for(let k=0;k<6;k++){
      b.wall(-.002,2.414*k-.021,s*1.035,2.074,2.421,wash)
    }
    if(i===3){
      const windows=['drumBellFront','drumBellWindows','drumBellBlind','drumBellHatch']
      for(const [j,y] of [1.955,5.141,8.219,11.516].entries()){
        const h=j===2?1.061:1.279
        b.wall(-.054,y,0,1.083,h,tex(windows[j],0xcac8c2))
        frame(b,-.032,y,0,1.168,h+.049,.092,.061,ivory)
        b.box(-.09,y-.037,0,.197,.079,1.189,pale)
      }
    }
    b.wall(-.119,14.215,0,4.396,.689,tex('drumBellCornice'),1.201)
  })
  for(const [y,h,w,m] of [[.185,.431,4.36,ivory],[10.176,.292,4.235,cream],
    [14.245,.083,4.259,pale],[14.467,.251,4.381,ivory],[14.638,.119,4.559,cream],
    [14.811,.172,4.716,pale],[14.931,.093,4.773,shade],[15.041,.22,4.019,ivory]]){
    b.box(0,y,0,w,h,w,m)
  }
}
function wing(b,sign){
  // Receding buttress. The curved section on the side faces the square.
  const profile=[[15.198,1.478],[16.41,1.494],[17.29,1.56],[17.81,1.656],
    [18.117,1.78],[18.362,1.879],[18.593,1.931],[18.785,1.896],[18.913,1.736]]
  const pt=(p,x)=>[x,p[0],sign*p[1]]
  for(let i=1;i<profile.length;i++){
    const p=profile[i-1],q=profile[i]
    b.surface([pt(p,-.114),pt(q,-.114),[-.114,q[0],sign*1.301],[-.114,p[0],sign*1.301]],cream)
    b.surface([pt(p,.378),pt(q,.378),pt(q,-.114),pt(p,-.114)],shade)
    b.surface([pt(p,.378),pt(q,.378),[.378,q[0],sign*1.301],[.378,p[0],sign*1.301]],ivory)
  }
}
function arcade(b){
  const spring=18.042
  b.around(0,0,1.664,4,()=>{
    b.box(-.064,15.171,0,.449,.155,3.217,shade)
    b.wall(-.299,15.115,0,3.386,.149,lip)
    b.box(.081,15.394,0,.426,.346,3.135,pale)
    b.box(.06,15.619,0,.494,.091,3.208,pale)
    b.wall(-.224,15.602,0,3.223,.143,lip)
    for(const sign of sides){
      b.box(.417,17.35,1.126*sign,1.017,3.583,1.078,ivory)
      b.box(.153,17.189,1.051*sign,.539,3.193,.137,shade)
      b.box(.099,17.172,.741*sign,.361,2.992,.174,pale)
      b.wall(-.128,15.613,.719*sign,.196,2.919,jamb)
      b.box(.096,18.01,.691*sign,.471,.132,.246,cream)
      b.beam([-.328,17.248,1.132*sign],[-.348,18.405,1.437*sign],.03,iron)
      wing(b,sign)
      b.box(.094,19.231,1.378*sign,.734,.436,.97,ivory)
      b.box(.098,19.452,1.37*sign,.863,.096,.994,pale)
      b.box(.492,19.276,.68*sign,.984,.617,.763,cream)
    }
    // The open arch is visible through the opposite bay at an oblique angle.
    b.ring(1.011,spring,0,.933,1.031,.328,1.116,cream,18,0,PI)
    b.ring(-.113,spring,0,.698,.811,.072,.085,pale,19,0,PI)
    b.box(.28,18.927,0,.995,.133,2.3,cream)
    b.box(.19,19.157,0,.596,.387,2.214,ivory)
    b.disc(-.157,19.524,0,.381,.509,coal,16)
    b.ring(-.134,19.524,0,.422,.542,.089,.132,pale)
    b.ring(-.172,19.524,0,.355,.474,.052,.093,shade)
    for(const sign of sides){
      b.box(-.186,19.464,sign*.796,.429,.124,.764,cream)
      b.beam([-.165,19.536,sign*1.19],[-.165,20.165,0],.144,pale,.516,[1,0,0])
      b.beam([-.106,19.642,sign*1.216],[-.106,20.263,0],.061,shade,.58,[1,0,0])
    }
  })
  b.cylinder(0,0,19.315,19.479,1.826,shade,8)
  // The iron support is visible behind the lower arches. No bell is assigned
  // to a specific bay in the absence of an interior view of the mechanism.
  for(const s of sides)b.box(0,18.233,.493*s,2.976,.132,.15,iron)
}
function attic(b){
  b.lathe(0,0,[[19.445,1.871],[19.657,1.893],[19.981,1.717]],shade,8)
  b.around(0,0,1.511,8,i=>{
    if(i%2){
      b.box(.139,21.117,0,.388,2.436,1.281,cream)
      b.box(.051,21.109,0,.399,2.437,.581,ivory)
      b.wall(-.166,21.689,0,.139,.166,coal)
      b.box(.051,20.143,0,.486,.226,.607,shade)
    }else{
      b.box(.078,20.158,0,.389,.518,1.325,wash)
      b.box(.067,21.881,0,.414,.681,1.331,cream)
      for(const sign of sides)b.box(.013,21.006,.519*sign,.513,1.262,.217,ivory)
      frame(b,-.153,20.293,0,1.019,1.358,.128,.099,pale)
      b.box(-.204,21.676,0,.173,.086,1.193,shade)
    }
  })
  b.lathe(0,0,[[22.103,1.706],[22.206,1.863],[22.264,1.886],[22.317,1.937],[22.409,1.938],
    [22.466,1.867]],ivory,8)
}
function top(b){
  const n=24
  const cap=tex('drumBellRoof',0xf3faff,null,1.094)
  const strip=tex('drumBellStripe',0xe5edea)
  const paleSheet=tex('drumBellSun',0xeeefe8,null,1.157)
  const points=[[22.378,1.666],[22.875,1.625],[23.258,1.53],[23.673,1.397],
    [24.018,1.176],[24.286,.945],[24.515,.609],[24.613,.213]]
  const pos=(i,j,k=0)=>[(points[i][1]+k)*Math.cos(TAU*j/n),points[i][0],(points[i][1]+k)*Math.sin(TAU*j/n)]
  for(let j=0;j<n;j++){
    for(let i=1;i<points.length;i++){
      const a=(points[i-1][0]-22.37)/2.28,c=(points[i][0]-22.37)/2.28
      const m=i<3?strip:i<5&&j%5!==2?paleSheet:cap
      const u=i<3?(j%4)/4:0,v=i<3?u+.25:1
      b.surface([pos(i-1,j),pos(i-1,j+1),pos(i,j+1),pos(i,j)],m,
        [[u,a],[v,a],[v,c],[u,c]],.924+.063*((j*7)%5))
      b.close(()=>b.beam(pos(i-1,j,.006),pos(i,j,.006),.018,shade))
    }
  }
  b.lathe(0,0,[[24.552,.228],[24.677,.207],[24.739,.153],[24.793,.136],[24.862,.214]],shade,9)
  b.cylinder(0,0,24.733,26.812,.029,iron,6)
  b.bead(0,25.522,0,.143,gold,10)
  const lips=[[7,9,16],[10,9,42],[16,9,43],[22,9,42],[27,9,34],[32,9,23],
    [38,9,28],[42,9,41],[49,9,45],[52,9,39],[56,9,27],[61,9,13]]
  b.frame(0,0,PI*.452,()=>relief(b,tex('drumVane',0xffdf94),[54,68],lips,
    [0,25.769,0],[9,61],.018,.019,gold,1.319,.16))
  b.bead(0,26.834,0,.045,iron,6)
}
export function loretoBell(b){
  b.frame(21.43,-8.147,0,()=>{
    shaft(b)
    arcade(b)
    attic(b)
    top(b)
  })
}
