import {frame,mix} from '../vitus/mesh.js'
import streetSurvey from './streetViews.json'
import {axes,local,iron,ash,sill,lead,shadow,clay,timber} from './skin.js'

// Local maxima of the two column heads on the 2023 mesh. The crown on
// the café side casts a longer silhouette in the registered panorama.
// The top profile there, including the finial, is used on both piers.
const f=axes.W5
export const entry=frame(f.plan(4.982,2.012),f.plan(3.171,7.229))
const pale=[.727,.654,.549],blush=[.716,.259,.201],red=[.207,.041,.023]
const gateHeight=11.064
const hinges=[0,2].map(i=>{
  const a=streetSurvey.hinges[i],c=streetSurvey.hinges[i+1]
  return Object.assign(frame(entry.plan(...a),entry.plan(...c)),{a0:a,a1:c})
})
const lip=frame(f.plan(.073,1.219),f.plan(4.99,1.783))
const end=frame(f.plan(-.024,-.253),f.plan(.073,1.226))
const eave=frame(f.plan(4.213,1.134),f.plan(5.531,1.503))
function cone(b,x,z,y){
  const profile=[[0,.179],[.063,.18],[.079,.118],[.144,.124],[.167,.162],
    [.229,.203],[.287,.213],[.344,.202],[.413,.157],[.468,.101],[.536,.019],[.541,0]]
  b.lathe('render',x,y,z,profile,14,pale)
  for(let i=0;i<5;i++){
    const [h,r]=profile[i+4]
    const n=i===4?7:11
    for(let j=0;j<n;j++){
      const t=(j+.5*(i%2))*2*Math.PI/n
      const at=(a,d,w)=>[x+(r+w)*Math.sin(t+a),y+h+d,z+(r+w)*Math.cos(t+a)]
      const root=at(0,-.035,-.021),tip=at(0,.093,.018)
      const edges=[at(-.276,.011,.009),at(0,.015,.036),at(.276,.011,.009)]
      for(const q of [0,1])b.face('render',root,edges[q],tip,edges[q+1],q?pale:[.614,.546,.479])
    }
  }
}
function pier(b,u,clean){
  const shaft=(a,c,w,col)=>b.prism('render',entry,u-w,u+w,a,c,-w,w,col)
  shaft(7.073,8.09,.476,clean?pale:[.432,.304,.237])
  shaft(8.09,10.868,.431,clean?pale:blush)
  if(!clean)shaft(8.067,8.153,.469,sill)
  b.prism('solid',entry,u-.059,u+.058,7.86,8.038,-.488,-.47,iron)
  shaft(10.838,10.918,.502,ash)
  shaft(10.916,11.016,.545,pale)
  shaft(11.016,11.078,.518,sill)
  shaft(11.068,11.143,.36,pale)
  shaft(11.13,11.326,.289,pale)
  shaft(11.32,11.39,.312,sill)
  shaft(11.375,11.485,.249,pale)
  const [x,z]=entry.plan(u)
  cone(b,x,z,11.477)
}
function leaf(b,f,clean){
  const y=(f.a0[2]+f.a1[2])*.5,w=f.w
  const h=clean?streetSurvey.rail:gateHeight
  const rail=(a,c,v,t,p,q,col)=>b.prism('joinery',f,a,c,v,t,p,q,col)
  const warm=[.506,.191,.053],cool=[.371,.115,.023]
  const n=clean?16:13
  for(let i=0;i<n;i++){
    const u=i*w/n,tone=i%2?[.208,.048,.026]:[.168,.031,.019]
    const finish=clean?(i%3===1?cool:warm):tone
    rail(u,u+w/n-.006,y,h,-.041,.042,finish)
    if(clean){
      for(const depth of [-.043,.042]){
        const x=u+w/n*(.14+.604*(Math.sin(i*47.)*.43+.5))
        rail(x,x+.003,y+.057,h-.072,depth,depth+.0015,cool)
      }
      const top=mix(f.a0[3],f.a1[3],i/(n-1))
      rail(u+.014,u+.061,h-.026,top,-.017,.011,finish)
      rail(u+.02,u+.055,top-.019,top+.004,-.018,.013,[.602,.315,.093])
    }
  }
  if(clean){
    for(const x of [.022,w-.063])rail(x-.024,x+.028,y-.01,x<.1?f.a0[3]:f.a1[3],-.052,.068,timber)
    for(const dy of [y+.095,h-.015,10.18]){
      const cross=dy>8.5&&dy<9.41
      const thick=cross?.03:.093
      rail(0,w,dy,dy+thick,.009,.066,dy>h?timber:warm)
      if(dy>h)continue
      rail(.006,w,dy,dy+thick,-.078,-.036,warm)
    }
    b.line('solid',f(.087,9.09,.076),f(w-.09,10.209,.076),.061,4,cool)
    for(const v of [7.961,10.361]){
      rail(-.086,.281,v,v+.057,-.096,-.04,iron)
      const root=f===hinges[0]?0:entry.w
      b.line('solid',entry(root,v+.03,.133),f(.046,v+.029,-.055),.037,7,iron)
      for(const a of [.054,.161,.223])b.line('solid',f(a,v+.028,-.098),f(a,v+.028,-.118),.014,6,lead)
    }
    rail(w-.092,w-.048,y+.813,y+1.057,-.085,.087,iron)
    return
  }
  for(const sign of [-1,1]){
    const p=sign<0?-.093:.038
    for(const x of [0,w-.113])rail(x,x+.113,y-.038,h+.06,p,p+.056,red)
    for(const z of [y+.069,y+.523,y+1.871,h-.114]){
      rail(.115,w-.113,z,z+.124,p,p+.077,red)
      rail(.116,w-.117,z-.037,z+.009,p,p+.069,timber)
    }
    for(const z of [8.222,10.656]){
      rail(-.035,.786,z,z+.067,p-.006,p+.084,iron)
      for(const x of [.128,.351,.672])b.line('solid',f(x,z+.033,p-.016),f(x,z+.033,p+.095),.019,6,lead)
    }
  }
  rail(w-.163,w-.119,y+.973,y+1.267,-.118,.118,iron)
}
export function gateLeaves(b,clean){
  pier(b,0,clean);pier(b,entry.w,clean)
  if(clean)stairCourt(b)
  else ventWall(b)
  for(const f of hinges)leaf(b,f,clean)
  const color=clean?pale:blush
  // Outer cheek abuts the pink building. There is no gap between
  // the short tiled apron of the street boundary and the roof behind.
  const a=entry.w+.22,r=9.612
  const y=x=>10.91-(x-a)*.259
  b.prism('render',entry,a,r,6.726,9.82,-.282,.026,color)
  for(const d of [-.282,.026]){
    b.face('render',entry(a,9.819,d),entry(r,9.819,d),entry(r,y(r),d),entry(a,y(a),d),color)
  }
  b.face('render',entry(r,6.726,.026),entry(r,6.726,-.282),entry(r,y(r),-.282),entry(r,y(r),.026),color)
  b.face('solid',entry(a,y(a),-.339),entry(a,y(a),.061),entry(r,y(r),.061),entry(r,y(r),-.339),clay)
  for(let i=0;i<18;i++){
    const x=a+(i+.5)*(r-a)/18
    b.line('solid',entry(x,y(x)+.019,-.351),entry(x,y(x)+.019,.067),.067,7,clay)
  }
}
function ventWall(b){
  for(const f of [lip,end]){
    b.prism('render',f,0,f.w,7.044,9.052,-.139,.122,blush)
    const n=Math.ceil(f.w/.556)
    for(let j=0;j<n;j++){
      b.prism('dress',f,j*f.w/n,(j+1)*f.w/n-.008,9.044,9.149,-.182,.159,pale)
    }
  }
  for(const x of [.427,1.012])for(const side of [-1,1]){
    const grill=(a,c,y,h,w,q,color)=>{
      const at=side<0?-.139:.122
      b.prism('solid',end,a,c,y,h,at+side*(side>0?w:q),at+side*(side>0?q:w),color)
    }
    grill(x-.177,x+.178,8.482,8.673,-.003,.026,shadow)
    for(let i=0;i<5;i++){
      const a=x-.136+i*.069
      grill(a-.009,a+.009,8.479,8.682,.023,.045,iron)
    }
    grill(x-.177,x+.177,8.564,8.581,.019,.042,iron)
  }
}
export function gateway(b){
  // Narrow utility door on the street, below the exposed yellow return.
  const plank=[.393,.128,.026]
  const wall=(a,c,y,z)=>b.prism('render',entry,a,c,y,z,-.371,.252,pale)
  wall(-2.829,-1.863,7.015,10.573)
  wall(-1.003,-.182,7.015,10.573)
  wall(-1.863,-1.003,10.028,10.573)
  b.prism('solid',entry,-1.877,-.986,7.415,10.051,-.353,-.107,shadow)
  for(let j=0;j<7;j++){
    const a=-1.844+j*.119
    b.prism('joinery',entry,a,a+.113,7.735,10.006,-.364,-.196,j%3===1?timber:plank)
    b.prism('solid',entry,a+.019,a+.021,7.813,9.898,-.367,-.365,timber)
  }
  b.prism('joinery',entry,-1.169,-1.133,8.575,8.793,-.429,-.361,iron)
  b.prism('joinery',entry,-1.291,-1.123,8.693,8.723,-.478,-.423,iron)
  for(let i=0;i<13;i++){
    const x=-2.789+.188*i
    b.line('solid',entry(x,10.579,-.441),entry(x,10.579,.318),.068,7,clay)
  }
  b.prism('render',eave,0,eave.w-.211,7.037,10.35,-1.816,.154,pale)
  for(const x of [0,eave.w-.211])b.face('render',eave(x,10.35,-1.816),eave(x,10.679,-1.816),
    eave(x,10.368,.154),eave(x,10.35,.154),pale)
  b.prism('render',eave,0,eave.w,10.349,10.664,-1.816,-1.792,pale)
  b.face('solid',eave(-.14,10.683,-1.898),eave(eave.w+.1,10.683,-1.898),
    eave(eave.w+.1,10.345,.274),eave(-.14,10.345,.274),clay)
  for(let i=0;i<13;i++){
    const x=-.085+i*.161
    b.line('solid',eave(x,10.697,-1.88),eave(x,10.353,.289),.054,6,clay)
  }
  b.prism('joinery',eave,-.022,.049,8.654,9.989,-1.377,-.568,timber)
}
export function gateBlock(x,z,pad=.18){
  if(x> -102.2||x< -109.7||z> -170.12||z< -184.12)return false
  const [u,v]=local(entry,[x,0,z])
  if(Math.abs(v)<.53+pad&&(Math.abs(u)<.543+pad||Math.abs(u-entry.w)<.543+pad))return true
  if(u<.036&&u> -2.967-pad&&v>-.447-pad&&v<.22+pad)return true
  if(u>entry.w&&u<9.716+pad&&v>-.36-pad&&v<.063+pad)return true
  if(hinges.some(f=>{
    const [a,c]=local(f,[x,0,z])
    return Math.abs(c)<.123+pad&&a>=-pad&&a<=f.w+pad
  }))return true
  const [a,c]=local(lip,[x,0,z])
  return a>=-pad-.075&&a<=lip.w+pad&&c>=-2.7-pad&&c<=.126+pad
}

// The restaurant panorama looks back through a locked landing gate.
// A different survey shows a solid, vented enclosure. Their footprint
// stays blocked in both conditions, including the low first tread.
function stairCourt(b){
  const black=[.019,.017,.016],light=[.32,.305,.292]
  const stairs=frame(f.plan(.66,.872),f.plan(4.205,1.273))
  const run=1.89,rise=.155,top=8.143
  const y=u=>Math.min(top,7.34+.425*u)
  const side=(x,h,d)=>stairs(x,h,d)
  for(let i=0;i<6;i++){
    const a=(i/6)*run,c=(i+1)*run/6
    const h=top-(5-i)*rise
    b.prism('dress',f,.622+a,.625+c,7.077,h,-.439,.846+a*.119,light)
    b.prism('dress',f,.611+a,.681+a,h-.038,h+.007,-.439,.873+a*.119,pale)
  }
  b.prism('render',f,run+.621,4.391,7.089,top,-.437,1.084,pale)
  b.prism('dress',f,run+.616,4.31,top-.01,top+.009,-.432,1.108,light)
  const joint=.314
  const standard=(p,q)=>{
    b.line('solid',p,q,.026,6,black)
    b.lathe('solid',q[0],q[1],q[2],[[0,.018],[.014,.042],[.056,.052],[.093,.038],[.108,.002]],8,iron)
  }
  for(const [start,finish,count]of [[.016,joint,2],[joint,run,8],[run,3.587,10]]){
    for(const d of [-.197,.056]){
      const a=side(start,7.058,d),c=side(finish,7.058,d)
      b.face('render',a,c,side(finish,y(finish),d),side(start,y(start),d),pale)
    }
    const cap=(u,v,h)=>side(u,y(u)+h,v)
    b.face('dress',cap(start,-.209,.12),cap(finish,-.209,.12),cap(finish,.088,.12),cap(start,.088,.12),light)
    b.face('dress',cap(start,.088,.12),cap(finish,.088,.12),cap(finish,.088,-.011),cap(start,.088,-.011),sill)
    if(start<joint)continue
    for(const h of [.19,1.103])b.line('solid',cap(start,0,h),cap(finish,0,h),.024,6,black)
    for(let j=0;j<count;j++){
      const u=start+(finish-start)*j/count
      if(!j)standard(cap(u,0,.087),cap(u,0,1.146))
      else b.line('solid',cap(u,0,.175),cap(u,0,1.106),.013,6,black)
    }
  }
  const door=frame(f.plan(.772,-.427),stairs.plan(joint,0))
  for(const u of [.045,1.047,door.w-.032])standard(door(u,7.328),door(u,8.588))
  for(let i=0;i<=11;i++){
    const u=.045+(door.w-.077)*i/11
    b.line('solid',door(u,7.393),door(u,8.51),.013,6,black)
  }
  for(const z of [7.398,8.511])b.line('solid',door(.036,z),door(door.w-.027,z),.028,6,iron)
  b.prism('solid',door,.984,1.065,8.151,8.378,-.036,.042,iron)
  const inner=frame(f.plan(4.191,-.436),f.plan(4.191,1.223))
  b.prism('solid',inner,.246,1.349,8.121,10.02,-.052,.072,sill)
  for(let j=0;j<9;j++){
    const a=.304+j*.108
    b.prism('joinery',inner,a,a+.104,8.149,9.872,.043,.094,j%2?timber:[.279,.081,.028])
  }
  b.line('solid',inner(.412,9.809,.091),inner(1.172,8.994,.091),.061,4,timber)
  b.prism('joinery',inner,1.052,1.218,9.033,9.064,.082,.172,iron)
  b.prism('dress',f,2.853,4.084,8.137,8.348,-.458,.047,light)
  b.prism('dress',f,2.917,4.024,8.349,8.51,-.458,-.14,pale)
  for(const x of [2.937,4.017]){
    b.line('solid',f(x,10.676,-.409),f(x,10.759,.492),.027,6,black)
    b.line('solid',f(x,11.12,-.409),f(x,10.759,.492),.028,6,black)
    const curl=t=>f(x,10.777+.135*Math.cos(t),-.221+.134*Math.sin(t))
    for(let j=0;j<16;j++)b.line('solid',curl(j*.393),curl((j+1)*.393),.012,6,iron)
  }
  b.face('solid',f(2.79,11.146,-.483),f(4.139,11.146,-.483),f(4.139,10.782,.542),f(2.79,10.782,.542),[.114,.064,.031])
  b.line('solid',f(2.774,10.772,.546),f(4.152,10.772,.546),.036,6,black)
}
