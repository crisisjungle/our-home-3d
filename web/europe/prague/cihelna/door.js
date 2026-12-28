import arches from './arches.json'
import {frame,mix} from '../vitus/mesh.js'
import {axes,ash,glass,iron,lead,oak,panel,plaster,shadow,sill,timber,uv} from './skin.js'

const doors={R1:[6.087,9.221,12.351].map(u=>[u,.948,6.293]),R2:arches.row}
const honey=[.475,.213,.063],dark=[.131,.064,.029]
const sand=[.591,.507,.33],band=[.275,.241,.166]
const night=[.53,.221,.053]
function frameDoor(b,f,u,d,foot,open,width){
  const top=5.732,w=width-.065,depth=d-.112
  b.prism('solid',f,u-w-.06,u+w+.06,foot-.083,foot+.031,d-.289,d+.084,lead)
  if(foot>3.693)b.prism('solid',f,u-w-.06,u+w+.06,foot-.207,foot-.083,d-.315,d+.298,ash)
  const plane=f.sub(u-w,u+w,depth)
  const end=plane.w
  for(const a of [0,end-.075])b.prism('solid',plane,a,a+.075,foot,top,-.089,.011,honey)
  for(const h of [foot,top-.093])b.prism('solid',plane,0,end,h,h+.093,-.09,.031,honey)
  if(open){
    // Only model the floor and returns visible through the two open
    // doors. The interior access stops at the threshold.
    const back=d-3.38
    const pale=[.448,.386,.291],tall=[.019,.012,.009]
    const lower=foot+.006
    for(let j=0;j<18;j++){
      const x=u-w+2*w*j/18,r=u-w+2*w*(j+1)/18
      const a=oak.map(v=>v*(.54+.16*Math.cos(11.014*j)))
      b.prism('vestibule',f,x,r-.002,foot-.018,lower,back,d-.12,a)
    }
    b.prism('vestibule',f,u-w,u+w,foot-.13,foot-.019,back,d-.091,shadow)
    b.prism('vestibule',f,u-w+.075,u+w-.075,lower+.001,lower+.009,d-.656,d-.129,[.194,.188,.175])
    b.prism('vestibule',f,u-w,u+w,foot-.019,foot,d-.114,d+.047,iron)
    for(let j=0;j<48;j++){
      const a=u-w+2*w*j/48
      b.prism('vestibule',f,a,a+.017,foot,foot+.007,d-.11,d+.039,lead)
    }
    b.panel('vestibule',f,u-w,u+w,foot,top,back,[.046,.024,.009])
    b.panel('vestibule',f,u-.019,u+w-.162,foot,top-.211,back+.021,tall)
    for(const a of [u-.071,u+w-.175])b.prism('vestibule',f,a,a+.074,foot,top-.164,back,back+.095,timber)
    b.prism('vestibule',f,u-w,u-.361,foot,top,back,d-1.615,pale)
    b.prism('vestibule',f,u-w,u-.35,foot,foot+.076,d-1.625,d-1.608,shadow)
    b.prism('vestibule',f,u-w,u-.573,foot,top,d-1.556,d-1.008,pale)
    for(const a of [u-w,u+w-.014])b.prism('vestibule',f,a,a+.014,foot,top,back,d-.124,shadow)
    b.prism('vestibule',f,u-w,u+w,top-.023,top,back,d-.119,timber)
    if(u>8){
      const c=u-.528
      b.prism('solid',f,c-.342,c+.342,foot+.922,foot+.946,d-.084,d+.444,glass)
      b.prism('solid',f,c-.304,c+.304,foot+.947,foot+.958,d-.042,d+.419,sill)
      for(const h of [.134,.32,.88])b.prism('solid',f,c-.336,c+.336,foot+h,foot+h+.042,d-.079,d+.45,shadow)
      for(const s of [-1,1])for(const v of [-.057,.426]){
        b.prism('solid',f,c+s*.319-.02,c+s*.319+.02,foot-.085,foot+.931,d+v-.021,d+v+.021,iron)
      }
    }
  }
  for(const sign of [-1,1]){
    const a=sign===-1?.075:end-.075
    const hinge=plane.plan(a),tip=plane.plan(open?a-sign*.202:end*.5,open?-.794:0)
    const side=sign===-1?frame(hinge,tip):frame(tip,hinge)
    for(const h of [0,side.w-.062])b.prism('solid',side,h,h+.062,foot,top-.061,-.072,.006,oak)
    for(const h of [foot+.077,foot+.928,top-.146])b.prism('solid',side,0,side.w,h-.066,h+.036,-.082,.01,honey)
    for(const [a,c]of [[foot+.097,foot+.882],[foot+.94,top-.162]]){
      b.panel('pane',side,.055,side.w-.055,a,c,-.029,night)
    }
    const v=sign===-1?side.w-.062:.062
    b.prism('solid',side,v-.02,v+.02,foot+.914,foot+1.188,.004,.032,lead)
    b.line('solid',side(v,foot+1.074,.064),side(v-sign*.129,foot+1.074,.064),.018,6,sill)
  }
}

function arched(b,k,u,d,foot,open,w,centre){
  const f=axes[k],x=u-w,z=u+w
  // Shallow circular segment enclosing a continuous transom.
  const rise=k==='R2'?arches.rise:.296,r=(w*w+rise*rise)/(2*rise)
  const top=t=>centre+Math.sqrt(r*r-((2*t-1)*w)**2)-r
  const cap=centre+.069
  const at=(s,h,offset)=>f(mix(x,z,s),h,d+offset)
  const n=16
  b.grid('surface',n,1,(s,t)=>at(s,mix(top(s),cap,t),0),
    (s,t,p)=>uv(k,mix(x,z,s),p[1]),.917)
  b.grid('solid',n,1,(s,t)=>at(s,top(s),-.124*t),null,sand)
  b.grid('solid',n,1,(s,t)=>at(s,top(s)-.096*t,-.11),null,honey)
  const q=s=>.076/(2*w)+(1.-.076/w)*s
  b.grid('pane',n,1,(s,t)=>at(q(s),mix(5.748,top(q(s))-.078,t),-.172),null,[.316,.113,.017])
  for(const a of [0,1]){
    b.face('solid',at(a,foot-.19,0),at(a,foot-.19,-.192),at(a,top(a),-.192),at(a,top(a),0),sand)
    const l=mix(x,z,a)-(a?.076:0)
    b.prism('solid',f,l,l+.076,foot,top(a)-.036,d-.216,d-.104,oak)
  }
  b.prism('solid',f,x,z,5.639,5.748,d-.216,d-.113,honey)
  frameDoor(b,f,u,d,foot,open,w)
  return cap
}

export function arcade(b,k,d,lo){
  const f=axes[k]
  const row=doors[k]
  if(!row)return false
  const foot=k==='R1'?3.709:3.851
  const wall=(a,c)=>{
    panel(b,k,a,c,lo,9.458,d,.96)
    b.prism('solid',f,a,c,lo,4.478,d-.023,d+.013,band)
    b.prism('solid',f,a,c,lo,3.838,d-.03,d+.027,ash)
  }
  let prev=0
  for(const [i,[u,w,y]]of row.entries()){
    wall(prev,u-w)
    const opened=k==='R2'&&(i===0||i===3)
    const top=arched(b,k,u,d,foot,opened,w,y)
    panel(b,k,u-w,u+w,top,9.458,d,.96)
    b.prism('solid',f,u-w,u+w,lo,foot-.055,d-.183,d-.019,ash)
    if(i){
      const x=(u+row[i-1][0])*.5
      for(const y of [-.091,.091]){
        b.prism('solid',f,x+y-.052,x+y+.052,5.476,5.677,d-.013,d+.114,sill)
        b.panel('lamp',f,x+y-.043,x+y+.043,5.48,5.493,d+.113,[.6,.383,.174])
      }
      if(i%2){
        b.prism('solid',f,x-.333,x+.333,4.532,5.388,d+.014,d+.061,plaster)
        b.panel('solid',f,x-.294,x+.294,4.578,5.341,d+.062,[.065,.072,.075])
        // Readable silhouette of the chalkboard and its stemware motif.
        const chalk=[.378,.369,.337]
        for(const s of [-1,1]){
          b.line('solid',f(x+s*.102,4.844,d+.066),f(x+s*.024,4.746,d+.066),.005,4,chalk)
          b.line('solid',f(x+s*.024,4.746,d+.066),f(x+s*.043,4.632,d+.066),.005,4,chalk)
          b.line('solid',f(x+s*.043-.033,4.632,d+.066),f(x+s*.043+.033,4.632,d+.066),.005,4,chalk)
        }
        for(const [h,q,tone] of [[5.237,.141,honey],[5.113,.2,chalk],[5.012,.135,chalk]]){
          b.panel('solid',f,x-q,x+q,h,h+.019,d+.064,tone)
        }
      }
    }
    if(i%2===0){
      const wallLight=u+.013
      b.prism('solid',f,wallLight-.105,wallLight+.105,6.58,6.736,d-.03,d+.171,lead)
      b.panel('lamp',f,wallLight-.086,wallLight+.086,6.58,6.601,d+.173,[.816,.491,.24])
    }
    prev=u+w
  }
  wall(prev,f.w)
  return true
}
