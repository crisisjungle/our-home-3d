// The six pairs under the east eaves of Mostecká 46/18 and the opening
// in the gable to the right. V29 and the 2016 wide-angle are independent.
// The two visible rows have different reflections. No lights are added.
import {frame} from '../vitus/mesh.js'
import {shade} from './slopes.js'
import survey from './eaves.json'

const iron=shade(0x363438),joint=shade(0x473f3b),lip=shade(0x6a6060)
const sash=shade(0xd9d8d2),inner=shade(0x938f8a),ledge=shade(0xbdbaae)
const soffit=shade(0xc9c6bd),wall=shade(0xf1ede6),edge=shade(0xe6dfd1)
const opening=shade(0x201f24)
function paired(B,f,index){
  const [u,w,b,t]=survey.rows[index]
  const l=u-w*.5,r=u+w*.5,h=t-b
  const bar=(a,b,h,k,z,d,tint)=>B.prism('trim',f,a,b,h,k,z,d,tint)
  // Both leaves have a short transom and a thin muntin across the tall
  // lower glass. Use the colour below the rebate, not the partly visible
  // flue cap in front of windows four and five.
  B.panel('trim',f,l,r,b,t,.052,iron)
  const trans=t-.354*h,mid=t-.675*h
  for(const sign of [-1,1]){
    const a=sign<0?l:u,c=sign<0?u:r,cell=sign<0?0:3
    for(const [j,lo,hi] of [[0,trans,t],[1,mid,trans],[2,b,mid]]){
      const glass=shade(survey.colours[index][cell+j]).map(x=>x*2.9+.0025)
      B.panel('trim',f,a+.017,c-.017,lo+.009,hi-.009,.059,glass)
    }
  }
  for(const [a,c] of [[l,l+.065],[r-.065,r]]){
    bar(a,c,b,t,.023,.075,inner)
    bar(a+.009,c-.009,b+.02,t-.015,.073,.107,sash)
  }
  bar(u-.035,u+.035,b+.032,t-.041,.058,.111,ledge)
  bar(u-.016,u+.016,b+.052,t-.063,.107,.128,sash)
  bar(l+.032,r-.032,b,b+.069,.028,.108,ledge)
  bar(l+.015,r-.015,t-.079,t,.027,.102,sash)
  bar(l+.054,r-.054,trans-.051,trans+.043,.053,.123,sash)
  bar(l+.062,r-.062,mid-.013,mid+.013,.058,.094,ledge)
  bar(l-.022,r+.022,b-.018,b+.017,.051,.154,inner)
  // Small rectangular vents are visible below numbers 1, 4 and 5 in
  // the 2016 view. The ridge hides the first one from the 2017 camera.
  if(index===0||index===3||index===4){
    const c=u+(index===3?-.245:index===4?.184:.31)
    bar(c-.132,c+.132,b-.551,b-.167,.023,.072,joint)
    B.panel('trim',f,c-.108,c+.108,b-.532,b-.189,.073,opening)
    for(let j=0;j<3;j++)bar(c-.105,c+.105,b-.459+j*.09,b-.443+j*.09,.071,.084,iron)
  }
}

function plaster(B,f,d){
  // Above the lower court only. The top of the measured masonry changes
  // level by 17 cm at the return. Keep the IPR facade and footprint.
  const run=(b,t,fwd,back,col)=>B.prism('trim',f,0,f.w,b,t,back,fwd,col)
  run(20.315,24.28,.026,d,wall)
  run(24.115,24.301,.067,.012,edge)
  run(24.288,24.392,.132,-.008,soffit)
  run(24.387,24.483,.199,-.016,lip)
  run(24.475,24.598,.214,-.038,iron)
  B.line('trim',f(0,24.611,.231),f(f.w,24.611,.231),.082,9,joint)
  B.line('trim',f(0,24.666,.278),f(f.w,24.666,.278),.019,6,lip)
}
export function backCourt(B){
  const {turn}=survey
  const a=frame([-398,-122.85],turn),b=frame(turn,[-396.6,-137.4])
  const c=frame([-392.2,-136.6],[-391.65,-142.85])
  plaster(B,a,-.364)
  plaster(B,b,-.035)
  for(let i=0;i<6;i++)paired(B,i<2?a:b,i)
  // The downpipe kinks to the right below the hip. End it on the
  // existing wall just below the visible portion, behind the lower roof.
  B.rail('trim',[a(a.w-.409,24.67,.233),a(a.w-.408,24.35,.259),
    b(.109,24.064,.115),b(.109,20.23,.115)],.069,10,iron)
  for(const y of [21.16,23.534]){
    B.line('trim',b(.109,y-.029,.119),b(.109,y+.029,.119),.084,9,lip)
  }
  // A narrow dark opening, not a paired sash, faces the gallery from
  // the gable. The three streaks below its lower edge are not bars.
  const [u,w,lo,hi]=survey.rows[6]
  const p=(x,y)=>c(x,y,.018)
  const top=[[0,24.76],[c.w,30.42],[c.w,20.34],[0,20.34]]
  B.face('trim',...top.map(([x,y])=>p(x,y)),wall)
  B.prism('trim',c,u-w*.5-.024,u+w*.5+.024,lo-.025,hi+.024,.014,.031,inner)
  B.panel('trim',c,u-w*.5,u+w*.5,lo,hi,.034,opening)
  B.line('trim',p(0,24.783),p(c.w,30.457),.081,6,iron)
  return {sashes:6,panes:36,ventGrilles:3,attic:1}
}
