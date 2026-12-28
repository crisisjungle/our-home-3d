// Stair on the back of the western screen. Cup-and-cross openings and
// stone nosings can be counted in Fortepan 12150 and the view from above
// by TravelingBoy. Riser heights and the turn are estimates, not a survey.
import {walkLevel,atticBase} from './attic-frame.js'
import {HALF,marble,shade,lintel,trim,CAND,CARVE,METAL,ROOF} from './stone.js'
import {quatrefoil} from './terraces.js'
import {flower} from './foliage.js'

const stone=0xd0c3b1
export const stair={
  lower:walkLevel,landing:walkLevel+1.792,upper:walkLevel+6.292,lintel:walkLevel+8.428,
  x0:.607,x1:1.881,x2:4.521,z0:10.307,z1:16.784,z2:18.068
}
const {lower,landing,upper,lintel:head,x0,x1,x2,z0,z1,z2}=stair
function ramp(b,run,rise,width,count,grip){
  const h=rise/count,d=run/count
  const base=Math.min(-.14,-rise*.064)
  b.polygon([[0,base],[run,base],[run,rise-h],[0,.008]],0,width,lintel)
  if(!b.level)return
  for(let i=0;i<count;i++){
    const x=(i+.5)*d,y=h*(i+1)
    b.box(x,y-h*.744,0,d,1.484*h,width,shade,CAND)
    b.box(x-.012,y-.041,0,d+.025,.078,width,stone,CAND)
    const w=width*.5,p=i*d-.024,q=p+d+.026
    const c=[0xead1bd,0xcab8a8,0xdbc9b8,0xc9beb9,0xd0b297,0xcfbda9,0xc0b9b4][i%7]
    b.face([p,y,-w],[p,y,w],[q,y,w],[q,y,-w],c,ROOF,[[i,.04],[i,.94],[i+.27,.94],[i+.27,.04]])
    if(b.level<2)continue
    b.rod([p+.001,y-.034,-w],[p+.001,y-.034,w],.031,c,8,.031,CARVE)
    if(grip)b.box(x-.031,y+.003,0,.112,.007,width-.179,0x393939,METAL)
  }
}
// Two planes of pierced circular frames in a sloping square surround.
// The stone stays continuous at the nose and the turned landing.
function handrail(b,run,rise,units,full=true){
  const length=Math.hypot(run,rise),c=run/length,s=rise/length
  const p=(k,y)=>[k*c,k*s+y/c]
  const rail=(y,t,w,color)=>b.band([p(0,y),p(length,y)],0,t,w,color,CARVE)
  rail(.117,.144,.249,lintel)
  rail(.877,.074,.223,marble)
  if(!b.level)return
  rail(.794,.049,.209,shade)
  rail(.249,.027,.265,trim)
  if(b.level===2){
    b.rod([...p(-.025,.958),0],[...p(length+.009,.958),0],.093,stone,12,.093,CARVE)
    rail(.887,.025,.271,trim)
  }
  const step=length/units
  for(let j=0;j<units;j++){
    const [x,y]=p(step*(j+.5),.524)
    const half=c*step*.5,r=Math.min(.261,half*.87)
    // A solid rectangular surround remains around the carved ring. Add
    // corner rays so each side is flush with the neighbouring panel.
    if(b.level===2){
      const angles=Array.from({length:18},(_,i)=>Math.PI*(i/9-1))
      for(const u of [-half,half])for(const v of [-.29,.29])angles.push(Math.atan2((v+s*u)/c,u))
      angles.sort((a,b)=>a-b)
      angles.push(angles[0]+Math.PI*2)
      for(const h of [-1,1]){
        let prev
        for(const a of angles){
          const dx=Math.cos(a),dy=Math.sin(a)
          const reach=Math.min(half/Math.abs(dx),.29/Math.abs(dy*c-dx*s))
          const edge=[x+dx*reach,y+dy*reach,h*.069],lip=[x+dx*r,y+dy*r,h*.057]
          if(prev)b.face(prev[0],prev[1],lip,edge,stone,CARVE)
          prev=[edge,lip]
        }
      }
    }
    quatrefoil(b,x,y,r,.178)
    if(b.level===2&&full){
      b.band([p(j*step,.226),p(j*step,.799)],0,.035,.208,trim,CARVE)
      for(const t of [1,-1]){
        const a=step*(j+.5+t*.312)
        b.band([p(a,.283),p(a+.061*t,.373)],0,.031,.193,lintel,CARVE)
        b.band([p(a,.758),p(a+.061*t,.685)],0,.031,.193,lintel,CARVE)
      }
    }
  }
}
function newel(b,x,y,z){
  b.box(x,y+.515,z,.312,1.101,.329,marble)
  b.box(x,y+1.061,z,.337,.067,.361,trim)
  if(b.level===2)flower(b,x,y+.948,z+.156,.119)
}
function reveal(b,s){
  const width=x1-x0
  const center=(x0+x1)*.5
  b.at(center,upper,9.619*s,s===1?0:Math.PI,v=>{
    v.box(0,1.076,-1.181,1.703,2.165,.027,0x211914,METAL)
    for(let j=0;j<4;j++){
      v.box(0,.078+j*.152,-.949-j*.085,1.279,.164,.146,0x574c41,CARVE)
    }
    v.box(.59,1.025,-.704,.079,1.918,.104,0x4b352c,METAL)
    v.rod([.552,.712,-.621],[.552,.812,-.974],.028,0x675649,6,.028,METAL)
    v.box(0,-.126,-.221,1.895,.252,1.926,lintel)
    v.box(0,head-upper+.166,-.362,2.439,.327,1.736,lintel)
    for(const dir of [-1,1]){
      v.box(dir*(width*.5+.136),1.063,-.433,.288,2.138,1.684,shade)
      v.box(dir*(width*.5+.152),1.065,.219,.316,2.138,.418,marble)
      if(v.level)v.pin(dir*(width*.5+.296),0,.368,2.653,.089,.09,lintel,6)
    }
    if(!v.level)return
    // Narrow slit higher up the wall and strip light under the return.
    v.box(.965*s,3.729,.051,.115,.636,.094,0x291f1d,METAL)
    v.box(0,2.018,-.634,.666,.074,.078,0xffdf8a,METAL)
  })
}
// The stepped screen, trefoils and iron grid now belong to the single
// two-sided stonework in west-arcade.js, including the stair-side face.
export function returnStairs(b,s){
  const z=(z1+z2)*.5,x=(x0+x1)*.5
  const near=x1+.099,run1=x2-x1,run2=z1-z0
  b.at(x2,lower,z*s,Math.PI,v=>ramp(v,run1,landing-lower,z2-z1,10,false))
  b.at(x,landing,z1*s,s*HALF,v=>ramp(v,run2,upper-landing,x1-x0,25,s<0))
  b.box(x,(landing+atticBase+.001)*.5,s*z,x1-x0+.079,landing-atticBase+.002,z2-z1,lintel)
  b.box(x,(lower+landing)*.5,s*(z1+z0)*.5,x1-x0+.076,landing-lower,z1-z0,marble)
  b.box(x,upper-.166,s*(9.62+z0)*.5,x1-x0+.039,.332,z0-9.62+.037,marble)
  b.box(x,(upper+landing)*.5,s*(9.62+z0)*.5,x1-x0+.015,upper-landing-.163,z0-9.62+.026,lintel)
  reveal(b,s)
  if(!b.level)return
  for(const a of [-1,1]){
    const zz=s*(z+.714*a)
    b.at(x2,lower,zz,Math.PI,v=>handrail(v,run1,landing-lower,5))
    newel(b,x2-.021,lower+.021,zz)
    newel(b,near,landing,zz)
  }
  b.at(near,landing,z1*s,s*HALF,t=>handrail(t,run2,upper-landing,13))
  b.at(near,upper,z0*s,s*HALF,t=>handrail(t,z0-9.54,0,1))
  b.at(x1,landing,s*(z2+.066),Math.PI,t=>handrail(t,x1-x0,0,2))
  newel(b,near,upper,s*z0)
  for(const [x,y,z] of [[near,upper+.148,z0],[near,landing+.122,z1],[x1,landing+.102,z2+.062]]){
    b.box(x,y+.772,s*z,.257,.402,.251,marble)
    b.box(x,y+.957,s*z,.299,.112,.273,trim)
    if(b.level===2)b.box(x,y+1.031,s*z,.254,.044,.247,lintel)
  }
  newel(b,x0,landing,s*(z2+.069))
  b.box(.501,landing+.604,z*s,.201,1.224,z2-z1+.266,marble)
}
