// The long side starts behind the corner portico. The dark ribbon
// under the edge of the Candoglia cladding is reflective glazing.
// Its front plane is used both to draw the panels and to reflect the eye.
import {windows,ribbon,endGlass} from './displays.js'
import {IRON,VENT,LAMP,WASH,SKYLIGHT,cornice,tone} from './stone.js'
import {picture,pane,DISPLAY,MOSAIC,DETAIL} from './street-stone.js'

export const display=[[58.41,-124.1],[63.51,-75.29]]
export const displayPlane=.342
const trim=0x857e76,marble=0xd7d2c9,black=0x362f2a
function windowBay(f,x,y,w,h,blind){
  const a=x-w/2,r=x+w/2
  f.panel(a-.033,y-.066,r+.033,y+h+.024,.005,null,0x756c61)
  picture(f,blind===1?'screen':'pane',a,r,y,y+h,.019,blind===1?0xd7d1c7:0xeee1da)
  f.block(a-.091,r+.091,y-.08,y+.028,-.028,.151,trim)
  if(f.detail){
    f.block(a,r,y+h-.097,y+h,-.031,.097,trim)
    for(const x of [a,r])f.block(x-.038,x+.038,y,y+h,-.02,.103,0xc9bfb1)
    if(blind===1)f.panel(a,y,r,y+h,.043,null,0x5c554b,VENT,[0,0,w,h])
    else{
      f.block(a,r,y+h*.53,y+h*.53+.042,.017,.067,black)
      if(blind===2)f.panel(a,y+h*.486,r,y+h,.051,null,0xafa797,VENT,[0,0,w,h*.63])
    }
  }
}
export function storeSide(b){
  const f=b.frame(...display),w=f.w
  const corner=b.frame(display[1],[63.53,-72.35])
  const left=b.frame([58.13,-126.81],display[0])
  f.panel(0,4.03,w,26.92,-.034,null,0xcac4bd,MOSAIC,[0,4.03,w,26.92])
  f.block(0,w,3.853,4.052,-.396,.084,0x968e85)
  f.block(0,w,3.809,3.922,-.631,-.083,0x423c34)
  // The three points (499,0), (508,226), (525,516) on the soffit
  // edge of the 1456 px wide image give offsets .84, .83, .85 m.
  f.block(4.818,w,3.847,3.989,-.114,.836,0x514a47,true)
  f.block(4.772,w,3.817,3.941,.781,.854,0x80776e,true)
  windows(f,displayPlane)
  for(const el of [7.39,11.944,20.446])f.band(el,.078,.079,.136,trim)
  // Five rows of narrow windows. The two lower rows include open louvres.
  for(const [i,y] of [5.055,8.21,12.103,15.173,18.138].entries()){
    const low=i<2
    for(let j=0;j<(low?16:21);j++){
      const x=.554+j*(low?3.033:2.312)
      if(x>w-.419||j===0)continue
      if((low&&j<4)||!low&&j<6){
        if(j===1)continue
      }
      if((low&&j===6)||(!low&&(j===4||j===13)))continue
      windowBay(f,x,y,low?1.061:.977,low?1.486:1.378,(j===2&&low)?1:(j+2*i)%4===0?2:0)
    }
  }
  // The first three columns in San Raffaele 14 are on the end return.
  left.panel(0,0,left.w,4.021,-.068,null,0x5c5753)
  pane(left,.052,left.w-.046,.084,2.632,-.019,2,1,.033,0x706961,0x645e57)
  left.panel(0,4.005,left.w,9.047,.001,null,0xd9d2c7,MOSAIC,[0,4,left.w,9.047])
  left.block(0,left.w,3.874,4.04,-.197,.057,trim)
  left.block(0,left.w,8.935,9.064,-.172,.033,trim)
  // This thin part of the municipal volume abuts the taller street wall.
  // Continue the five apertures across the offset against the church.
  left.panel(0,8.941,left.w,26.887,-.111,null,0xccc6bd,MOSAIC,[0,8.94,left.w,26.887])
  const closure=left.child(0,-.11,0,-3.782)
  closure.panel(0,8.912,closure.w,26.92,.007,null,0xcec6bb,MOSAIC,[0,8.912,closure.w,26.92])
  left.floor(0,left.w,-3.815,.031,26.914,null,0xa79e92)
  for(const [j,y] of [5.055,8.21,12.103,15.173,18.138].entries())windowBay(left,1.21,y,1.049,j<2?1.452:1.39,0)
  for(const [j,y] of [5.055,8.21,12.103,15.173,18.138].entries())windowBay(f,j<2?1.546:1.605,y,.997,1.425,j<2?1:2)
  corner.panel(0,0,corner.w,26.92,-.018,null,0xc4b5a5,WASH,[0,0,corner.w,26.92])
  windowBay(corner,1.34,20.48,1.45,2.03,0)
  windowBay(corner,1.34,24.15,1.45,2.03,2)
  cornice(f,26.833,.269,.182,marble)
  cornice(corner,26.831,.27,.192,marble)
  for(let j=0;j<4;j++)windowBay(f,w-1.276-j*2.682,24.15,1.391,2.078,j%2?2:0)
}
export function storefront(b){
  const f=b.frame(...display)
  f.panel(0,2.186,f.w,3.848,displayPlane,null,0xffffff)
  for(const [a,b]of [[0,5.531],[ribbon,endGlass]])f.panel(a,.09,b,2.115,displayPlane,null,0xffffff)
}
