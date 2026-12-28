// Southern return of the New Palace. G64 photographed four masonry
// planes with a bent cornice. S5 and S6 flank the small projecting
// double gallery. S7 and S8 are partly hidden in the photograph, but
// individual openings are preserved in the municipal 2023 side scan.
import {frames} from './mask.js'
import {iron,cream} from './plate.js'

const chalk=[.702,.636,.524],sand=[.484,.395,.283],grey=[.216,.196,.159]
const green=[.081,.137,.129],dark=[.018,.026,.032]
const frame=[.643,.658,.61]
const levels=[[74.47,1.276,1.685],[79.14,1.293,3.056],[83.65,1.275,1.788],[87.82,1.174,1.336]]
const axes=[[1.309,5.082,7.926],[2.233,7.366],[2.82],[2.052,4.549]]
const spandrels=[[2.94,6.661,9.607],[.027,4.996,9.121],[.833,4.93],[.246,3.347]]

function raised(b,s,f,k,x,i){
  const [y,w,h]=levels[i],l=y-h/2,r=y+h/2
  const a=x-w/2,c=x+w/2
  if(k>=2){
    s.area('southFrame',f,a,c,l,r,.021,k===2?.648:.373)
    b.prism('work',f,a-.101,c+.101,r,r+.124,-.035,.1,cream)
    for(const edge of [a-.044,c+.044]){
      b.prism('work',f,edge-.047,edge+.047,l-.034,r+.061,-.036,.119,cream)
    }
    if(i!==3)b.prism('work',f,x-.035,x+.035,l,r,.014,.058,frame)
  }
  b.prism('work',f,a-.164,c+.164,l-.081,l+.028,-.011,.202,k===3?grey:sand)
  if(i!==1)return
  // Segmented pediment above each tall window. Curve the cap along
  // the arch on the photograph instead of extending the lintel across.
  const loop=Array.from({length:10},(_,j)=>{
    const u=j/9*2-1
    return f(x+u*1.104,r+.267-.132*u*u,.292)
  })
  b.rail('work',loop,.068,6,k===3?grey:sand)
  b.rail('work',loop.map(([x,y,z])=>[x,y+.083,z]),.051,6,k===3?sand:chalk)
  for(const edge of [a-.157,c+.157]){
    b.prism('work',f,edge-.093,edge+.093,r-.035,r+.187,-.026,.258,k===3?grey:sand)
  }
}

function top(b,s,f,k){
  if(k<2){
    s.area(k?'southB':'southA',f,0,f.w,k?73.24:72.643,90.081,0,.893)
    if(k)b.panel('work',f,0,f.w,72.642,73.24,-.033,chalk)
  }else{
    b.panel('wall',f,0,f.w,72.64,90.083,0,k===2?[.899,.861,.753]:[.447,.417,.358],[3.18,4.53],3,8)
  }
  for(const x of spandrels[k]){
    const l=Math.max(0,x-.433),r=Math.min(f.w,x+.433)
    for(const [a,c]of [[72.866,86.035],[86.392,89.615]]){
      const shade=k===3?[.513,.476,.393]:chalk
      b.prism('work',f,l,r,a,c,-.013,.099,shade)
      b.prism('work',f,l-.027,r+.027,a,a+.119,.044,.173,shade)
      b.prism('work',f,l-.027,r+.027,c-.108,c,.044,.192,shade)
    }
  }
  for(const x of axes[k])for(let i=0;i<4;i++)raised(b,s,f,k,x,i)
  for(const [lo,h,d,c]of [[72.51,.16,.128,sand],[72.65,.094,.259,grey],
    [85.943,.136,.211,sand],[86.08,.149,.279,cream],[86.244,.121,.336,sand],
    [89.573,.202,.197,chalk],[89.793,.144,.394,sand],[89.959,.124,.426,grey]]){
    b.prism('work',f,-.034,f.w+.031,lo,lo+h,-.034,d,c)
  }
}

function base(b,s,f,k){
  const shade=k===2?.652:k===1?.858:.923
  if(k===3){
    s.area('southDoor',f,0,f.w,58.55,72.642,0,1.133)
    return
  }
  s.tile('southBase',f,0,f.w,58.55,64.16,0,5.847,3.144,shade)
  if(k<2)s.tile('southStone',f,0,f.w,64.16,72.643,0,4.28,7.801,shade)
  else b.panel('wall',f,0,f.w,64.16,72.643,0,[.443,.386,.343],[2.8,3.6],2,4)
  b.prism('work',f,-.034,f.w+.034,64.058,64.224,-.024,.091,k===2?grey:sand)
  for(const [x,y,w,h,blind]of [
    [[1.176,69.031,1.055,1.586],[7.798,69.049,1.055,1.592,1],[1.176,65.265,1.022,1.511]],
    [[7.443,69.054,1.032,1.582]],
    [[1.856,69.021,1.197,3.369],[4.18,69.012,1.159,3.381],
     [1.844,65.278,1.213,1.745],[4.161,65.289,1.205,1.744]]
  ][k]){
    s.area(blind?'southBlind':'southSlot',f,x-w/2,x+w/2,y-h/2,y+h/2,.048,shade)
    b.prism('work',f,x-w/2-.099,x+w/2+.099,y-h/2-.072,y-h/2+.026,-.019,.092,sand)
    b.prism('work',f,x-w/2-.086,x+w/2+.086,y+h/2-.014,y+h/2+.069,-.023,.088,sand)
  }
}

function loggias(b,s){
  const f=frames.S6
  // Pole, lower and upper balcony, then the green canopy. The middle
  // support runs through both platforms. Extrapolated depths are small
  // and local. None of the deck polygons are used to change ground Y.
  s.area('passage',f,.143,4.325,59.69,71.95,.178,.806)
  b.panel('work',f,.143,4.325,58.55,59.691,.177,dark)
  for(const [y,d]of [[64.71,1.167],[68.05,1.23]]){
    b.prism('work',f,-.075,4.547,y-.198,y-.046,-.073,d,grey)
    b.prism('work',f,-.063,4.536,y-.046,y+.036,-.083,d+.047,sand)
    for(const x of [.025,2.234,4.421]){
      b.prism('work',f,x-.125,x+.125,y+.007,y+.953,d-.174,d+.013,grey)
      b.prism('work',f,x-.156,x+.156,y+.946,y+1.042,d-.209,d+.056,chalk)
    }
    for(const h of [.193,.862,.951]){
      b.line('work',f(-.001,y+h,d-.056),f(4.46,y+h,d-.056),.031,6,frame)
      for(const x of [.036,4.386]){
        b.line('work',f(x,y+h,d-.092),f(x,y+h,.013),.031,5,frame)
      }
    }
    for(let j=0;j<22;j++){
      const x=.182+j*.194
      b.line('work',f(x,y+.177,d-.053),f(x,y+.954,d-.053),.014,5,frame)
    }
  }
  for(const [x,d]of [[.14,.161],[2.24,1.106],[4.255,.16]]){
    b.prism('work',f,x-.077,x+.077,58.486,71.819,d-.103,d+.095,iron)
    for(const h of [64.604,67.956,71.703]){
      b.prism('work',f,x-.097,x+.097,h-.046,h+.248,d-.127,d+.118,sand)
    }
  }
  for(const [a,c,l,r,d,t]of [
    [-.316,4.795,71.786,72.186,1.294,green],[-.418,4.971,72.138,72.432,1.424,grey],
    [-.712,5.189,72.43,72.59,1.549,green],[-.841,5.242,72.592,72.712,1.662,iron]
  ])b.prism('work',f,a,c,l,r,-.256,d,t)
  s.area('passageTrim',f,-.41,4.91,71.783,72.45,1.437,.763)
}

export function passage(b,s){
  for(let k=0;k<4;k++){
    const f=frames['S'+(5+k)]
    top(b,s,f,k)
    base(b,s,f,k)
  }
  loggias(b,s)
}
