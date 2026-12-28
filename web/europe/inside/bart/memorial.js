// Marino Caracciolo's dark stone monument, west of the statue. The
// structure follows plate V and Dall'Orto 3420–22. Station R supplies
// the left return, the Ambrose niche and the lower shield course.
import {frame,stone} from './frame.js'
export const blackTomb=frame(133.05,19.2,Math.PI)
const ebony=0x38322f,edge=0x504941,shade=0x242123,light=0x72685b
export function memorial(k){
  const {block,p,lathe,rib,relief,plate}=stone(k,blackTomb)
  const centre=(w,y,Y,d,c=ebony)=>block(-w,w,y,Y,-.015,d,c)
  const tier=(x,r,y,Y,d,c=ebony)=>block(x-r,x+r,y,Y,.122,d,c)
  const rim=(x,y,w,h,d,r=.031,c=edge)=>{
    for(const s of [-1,1]){
      tier(x+s*w,r,y,y+h,d,c)
      tier(x,w+r,y+(s===1?h:0)-r,y+(s===1?h:0)+r,d,c)
    }
  }
  // The bottom half of the 2007 photograph is partly covered by a
  // repair screen. Repeat only the documented plinth, with bare recesses.
  centre(2.104,.002,.123,.881,shade)
  centre(2.084,.124,.186,.896,edge)
  centre(2.01,.185,1.761,.714,ebony)
  for(const x of [-1.402,0,1.402])rim(x,.327,x?.425:.759,1.269,.752,.033)
  centre(2.046,1.674,1.72,.766,shade)
  centre(2.108,1.719,1.776,.912,edge)
  centre(2.068,1.776,1.821,.864,ebony)
  centre(1.966,1.821,2.449,.539,ebony)
  centre(1.972,2.426,2.53,.652,edge)
  centre(1.94,2.53,4.964,.259,shade)
  for(const s of [-1,1]){
    const x=s*1.371
    for(const u of [s*1.761,s*.978]){
      tier(u,.171,1.813,2.394,.775,ebony)
      relief('escutcheon',u,.31,1.847,.516,.777,1.78)
      for(const [y,Y,r,d,c] of [[2.374,2.41,.185,.801,ebony],[2.409,2.46,.204,.847,edge],
        [2.46,2.528,.182,.782,ebony],[2.513,2.561,.193,.853,edge]])tier(u,r,y,Y,d,c)
    }
    tier(x,.303,1.829,2.39,.614,ebony)
    rim(x,1.947,.227,.338,.641,.019)
    tier(x,.333,2.465,2.665,.543,ebony)
    tier(x,.33,2.632,2.701,.61,edge)
    tier(x,.286,2.699,2.808,.526,shade)
    const side=s*1.752
    tier(side,.121,2.529,4.681,.652,ebony)
    rim(x,2.749,.294,1.746,.375,.025,edge)
    for(const [y,Y,r,d,c] of [[2.527,2.587,.163,.735,light],[2.59,2.632,.137,.692,shade],
      [4.603,4.761,.161,.723,ebony],[4.734,4.781,.194,.752,edge]])tier(side,r,y,Y,d,c)
    // The two pale standing figures are different recordings. Their
    // relief is shallow by the rear wall of each black marble niche.
    relief(s<0?'ambrose':'jerome',x,.587,2.777,1.611,.382,1.54)
    const colx=s*.94
    lathe(colx,.645,[[2.494,.148],[2.566,.151],[2.59,.166],[2.635,.16],
      [2.688,.121],[4.619,.122],[4.636,.141],[4.672,.152],[4.745,.197],
      [4.775,.158],[4.83,.181]],ebony,'dusk',18)
    for(const [y,Y,r,d,c] of [[4.772,4.826,.606,.657,shade],[4.827,4.889,.602,.669,edge],
      [4.89,5.007,.586,.647,ebony],[5.006,5.053,.601,.681,light],
      [5.052,5.106,.613,.716,edge],[5.107,5.153,.613,.733,ebony]]){
      tier(x,r,y,Y,d,c)
    }
    for(const u of [colx,side]){
      tier(u,.157,4.768,5.131,.773,ebony)
      tier(u,.183,5.102,5.167,.837,edge)
    }
    lathe(side,.558,[[5.151,.049],[5.221,.064],[5.341,.097],[5.455,.079],
      [5.488,.051],[5.512,.049],[5.536,.016],[5.551,.001]],ebony,'dusk')
    plate('angel',(u,v)=>[...p(s*1.477+(u-.5)*.233,5.163+v*.295,.622),.98],1.39)
  }
  // Central lower roll and the effigy above it are separate volumes.
  centre(.847,2.049,2.512,.637,shade)
  k.grid('dusk',4,19,(u,v)=>{
    const t=(v-.5)*Math.PI
    return [...p(1.528*(u-.5),2.366+.15*Math.sin(t),.63+.148*Math.cos(t)),u,v,.77+.28*v]
  },edge)
  centre(.877,2.515,2.562,.813,edge)
  centre(.824,2.567,2.638,.737,ebony)
  relief('tomb',0,1.659,2.641,1.946,.313,1.53)
  centre(.816,2.59,2.674,.594,edge)
  centre(.843,4.603,4.768,.572,ebony)
  for(const [y,Y,d,c] of [[4.766,4.807,.65,light],[4.822,4.927,.667,ebony],
    [4.926,4.951,.698,edge],[4.953,5.01,.733,ebony]])centre(.995,y,Y,d,c)

  // Rounded pediment with the gilded medallion below the upper cornice.
  const arc=(u,r,d)=>p(-Math.cos(u*Math.PI)*r,5.009+Math.sin(u*Math.PI)*r*.876,d)
  k.grid('dusk',32,1,(u,v)=>[...arc(u,1.135*v,.523),u,v],ebony)
  for(const [r,d,w,c] of [[.856,.612,.042,edge],[.94,.643,.033,shade],[1.08,.624,.048,edge]]){
    k.rib('dusk',Array.from({length:39},(_,i)=>arc(i/38,r,d)),w,c)
  }
  plate('rosette',(u,v)=>p((u-.5)*.63,5.012+.613*v,.547),1.29)
  rib(Array.from({length:29},(_,i)=>[.254*Math.cos(i*Math.PI/14),5.333+.272*Math.sin(i*Math.PI/14),.589]),.016,light)
  for(const [r,y,Y,d,c] of [[1.115,5.815,5.961,.568,ebony],[1.138,5.889,5.949,.65,light],
    [1.175,5.95,6.107,.625,ebony],[1.217,6.115,6.189,.771,edge]])centre(r,y,Y,d,c)
  for(const s of [-1,1]){
    k.grid('dusk',1,1,(u,v)=>[...p(s*(1-u)*.839,6.175+.334*u*v,.578),u,v],ebony)
    rib([[s*.845,6.213,.59],[s*.22,6.492,.59],[0,6.511,.59]],.031,edge)
    lathe(s*.933,.527,[[6.162,.054],[6.254,.051],[6.371,.089],[6.481,.077],
      [6.531,.042],[6.582,.028],[6.614,.001]],ebony,'dusk')
  }
  centre(.102,6.453,6.549,.64,ebony)
  block(-.037,.037,6.51,7.022,.518,.61,ebony)
  block(-.188,.188,6.81,6.88,.501,.621,ebony)
}
