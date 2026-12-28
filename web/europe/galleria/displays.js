// Street coordinates along the glazed façade. The corners of the
// vertical reflections, the pavement slots and the mullions are measured
// separately in Kaz Ish's photograph (2012). Do not continue the lower
// mirror into the recessed entrance or the portico's end wall.
import {LAMP} from './stone.js'
import {picture,pane,DISPLAY} from './street-stone.js'
export const ribbon=17.065,pitch=3.364,endGlass=ribbon+pitch*7
const aluminium=0x938b80,bronze=0x685d52
function luminaire(f,x,y,z,w,h){
  if(!f.detail)return
  const ring=i=>[x+w*Math.cos(i*Math.PI/6),y,z+h*Math.sin(i*Math.PI/6)]
  for(let i=0;i<12;i++)f.q([[x,y,z],ring(i+1),ring(i)],null,0xffe0b6,LAMP)
}
function grate(f,x){
  // Narrow pavement air grilles parallel to the glass. Small metal ribs
  // sit in a recess. Never feed them into above-ground wall blocking.
  f.floor(x-.513,x+.514,.526,1.03,.034,null,0x615b54)
  f.floor(x-.495,x+.495,.543,1.011,.037,null,0x211d19)
  if(!f.detail)return
  for(let i=0;i<34;i++){
    const a=x-.48+.0291*i
    f.floor(a-.006,a+.006,.546,1.008,.041,null,0x867e76)
  }
  for(const k of [.551,.781,1.002])f.floor(x-.5,x+.5,k-.009,k+.009,.043,null,0x6e6a66)
}
function doors(f,l,r,back){
  const x=(l+r)/2,metal=0x504941
  f.block(l,r,.02,2.126,back-.459,back-.368,0x1e1d1b)
  f.floor(l,r,back-.461,.367,.038,null,0x786d62)
  for(const s of [-1,1]){
    const c=x+s*(r-l)*.249,w=(r-l)*.241
    // Door frame, kick plate, vertical pull and narrow latch.
    f.block(c-w,c+w,.037,.126,back-.022,back+.033,aluminium)
    for(const u of [c-w,c+w])f.block(u-.019,u+.019,.095,2.092,back-.027,back+.024,bronze)
    pane(f,c-w,c+w,.106,2.127,back-.048,1,1,.013,metal,0x4b4137)
    if(f.detail){
      const a=x+s*.137
      f.block(a-.021,a+.021,.674,1.498,back+.052,back+.092,aluminium,true)
      for(const y of [.73,1.444])f.block(a-.022,a+.022,y,y+.03,back-.004,back+.056,aluminium)
      f.block(c-w+.041,c+w-.039,.969,1.015,back-.023,back-.009,0xb8aa99)
      luminaire(f,c,2.122,back+.11,.103,.094)
    }
  }
}
export function windows(f,d){
  const w=f.w
  f.panel(0,.01,w,2.127,-1.218,null,0x221d1b)
  f.block(0,w,2.114,2.186,-1.261,d+.033,0x46403b,true)
  f.block(0,w,2.12,2.132,-1.173,d-.005,0x292629,true)
  f.block(0,w,.03,.106,-1.271,-1.07,aluminium)
  // North entrance and its deep returns. The upper strip of glazing
  // passes above this recess. The metallic end cap carries the name.
  for(const side of [5.53,ribbon]){
    f.block(side-.013,side+.013,.017,2.124,-1.174,d+.004,0x423b37,true)
    f.block(side-.015,side+.015,.01,2.118,d-.029,d+.019,aluminium)
  }
  const cheek=f.child(ribbon-.022,-1.123,ribbon-.022,.342)
  picture(cheek,'returnName',.36,1.156,1.299,1.496,.001,0xf6efe3,undefined,DISPLAY)
  f.floor(5.539,ribbon-.016,-1.172,d+.018,.031,null,0x6b625c)
  const p=(ribbon-5.53)/7
  const gallery=[.15,.038,.871,.848]
  for(let j=0;j<7;j++){
    const l=5.53+j*p,r=l+p
    if(j===2||j===3){
      doors(f,l+.03,r-.03,-.797)
    }else{
      const k=j===6?'endPanel':j===5?'upperPanel':'glassDoor'
      const tint=j===5||j===6?0xd1d1cb:0x858585
      picture(f,k,l,r,.107,2.112,-1.104,tint,j===5?[.03,0,.948,.419]:j===6?undefined:gallery,DISPLAY)
      f.block(l+.019,l+.029,.116,2.083,-1.089,-1.068,0x928e86)
      f.block(l+.035,r-.019,2.026,2.11,-1.097,-1.018,0x383330)
      f.block(l-.023,l+.023,.041,2.12,-1.123,-1.068,bronze)
      f.block(l,r,.043,.142,-1.17,-1.051,aluminium)
      luminaire(f,(r+l)*.5,2.111,-.388,.082,.07)
    }
  }
  // Glazing flush to the forward face, with continuous brushed sill.
  for(const [l,r,count] of [[0,5.53,2],[ribbon,endGlass,7],[endGlass,w,3]]){
    for(let j=0;j<count;j++){
      const x=l+(r-l)*j/count,c=x+(r-l)*.5/count
      f.block(x-.014,x+.014,.043,3.891,d-.051,d+.016,0x3a3630)
      if(f.detail)f.block(x-.005,x+.005,.036,3.878,d+.015,d+.024,0x998d7e)
      if(l===endGlass){
        if(j===1)doors(f,x+.118,x+(r-l)/count-.118,-.275)
        else pane(f,x+.019,x+(r-l)/count-.019,.056,2.128,-.303,2,1,.021,0x534d4a,0x48403d)
      }
      if(l!==endGlass)luminaire(f,c,3.806,.555,.067,.064)
    }
    f.block(l,r,.017,.082,-.128,d+.027,bronze,true)
    f.block(l,r,.076,.091,-.15,d+.011,aluminium)
  }
  for(let j=0;j<11;j++)grate(f,17.879+2.088*j)
}
