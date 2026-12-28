import {p,P,both,mix,warm,ivory,pink,maroon,dark,slate,siena,brass} from './stone.js'
import {line} from '../stone.js'

function steps(a){
  const {k}=a
  // The front two corners are cut at forty-five degrees. All three
  // steps change direction; project the same joints onto their risers.
  const wrap=(w,d,cut,start,h,t)=>{
    const plan=(inset,y)=>{
      const r=w+inset,z=d+inset
      return [[-r,.061],[-r,z-cut],[-r+cut,z],[r-cut,z],[r,z-cut],[r,.061]].map(([u,v])=>P(u,y,v))
    }
    const edge=(n,j,f)=>f[n].map((x,i)=>mix(x,f[n+1][i],j))
    const profile=[[0,0,.72],[h*.13,.006,.916],[h*.18,-.003,.713],[h*.74,-.003,.931],
      [h*.809,.007,.673],[h*.937,.02,1],[h,.012,.89]]
    for(let n=0;n<5;n++){
      k.grid('baseCourse',1,profile.length-1,(u,v)=>{
        const [dh,q,g]=profile[Math.round(v*(profile.length-1))]
        const pos=edge(n,u,plan(q,start+dh))
        return [...pos,(pos[0]+pos[2])*.46,v*h,g]
      },t)
      // Join a clipped rectangle to the back edge without a fan
      // centre, which would create collapsed triangles near the cuts.
    }
    const b=plan(.012,start+h)
    k.quad('baseCourse',b[1],b[4],b[5],b[0],t,w/1.4,d/2.83)
    k.quad('baseCourse',b[2],b[3],b[4],b[1],t,(w-cut)/1.44,cut/2.91)
    for(const x of [-w+cut,w-cut])k.rib('dusk',[P(x,start+h+.0007,d-cut),P(x,start+h+.0007,d+.013)],.0026,0x756a5d,4)
  }
  for(const [i,dw,dz,col]of [[0,.348,.738,warm],[1,.159,.366,ivory],[2,0,0,0xddcbb6]]){
    const cut=p.step-p.stepN+.15*dw
    wrap(p.step+dw,p.stepD+dz,cut,.003+(p.floor-.003)*i/3,(p.floor-.003)/3,col)
  }
}

function aprons(a){
  const {slab,course,block,face,rod}=a
  const {floor,face:w,support:d,table:h,tableW:r,tableD:D}=p
  // Each red diagonal belongs to the same bookmatched stone. The
  // flash in the 2007 front view obliterates its central veining, so
  // the visitor sees the complete 2013 oblique photograph rectified.
  course(w+.102,floor,.119,d+.099,slate,'skirting')
  course(w+.12,floor+.119,.027,d+.082,ivory)
  course(w+.082,floor+.146,.052,d+.05,warm)
  course(w+.052,floor+.198,.044,d+.036,pink)
  course(w+.031,floor+.242,.038,d+.023,ivory)
  block(w,floor+.272,h-.073,.016,d-.006,pink)
  face('frontal',-w,w,floor+.277,h-.078,d,1.207)
  for(const s of both){
    rod([[s*w,floor+.283,d],[s*w,h-.087,d]],.011,slate,'baseCourse',5)
    const x=s*(w+.061)
    slab(x-.061,x+.061,floor+.106,h-.017,.02,d-.21,warm)
    slab(x-.083,x+.083,floor+.01,floor+.088,.014,d-.135,slate)
  }
  course(r-.049,h-.085,.049,D-.032,warm)
  course(r,h-.039,.044,D,pink,'bronze')
  rod([[-r,h-.012,D+.007],[r,h-.012,D+.007]],.012,brass,'gold',7)
  block(r-.056,h+.004,h+.011,.012,D-.036,ivory,'baseCourse')
}

function predella(a){
  const {tablet,grid,rod,slab,course}=a
  const h=p.table+.011,D=p.frame+.075,b=p.frieze
  course(p.trim-.034,h,.053,D+.014,slate)
  course(p.trim-.012,h+.053,.17,D-.08,slate,'base')
  course(p.trim-.044,h+.223,.043,D-.029,pink)
  for(const [x,X,tag]of [[-1.17,-.493,'greenE'],[-.278,.278,'greenC'],[.493,1.17,'greenW']])
    tablet(tag,x,X,h+.258,b-.015,.034,D-.131,slate)
  // The six projecting corbels are explicit in the Oxford study.
  // Use the more compact profiles seen in the installed altar.
  for(const s of both)for(const [t,i]of [[p.small,0],[p.big,1],[1.265,2]]){
    const x=s*t
    const contour=[[h+.208,.082,.027],[h+.236,.124,.081],[h+.286,.107,.122],
      [h+.334,.089,.108],[h+.37,.076,.029],[b-.064,.073,-.012],[b-.048,.081,.004],[b,.109,.049]]
    slab(x-.071,x+.071,h+.204,b,.032,D-.108,siena)
    grid(i===2?'bead':s<0?i===1?'leftCorbel':'redCorbel':'curl',5,contour.length-1,(u,v)=>{
      const [y,r,d]=contour[Math.round(v*(contour.length-1))]
      const a=(u-.5)*Math.PI
      return [x+Math.sin(a)*r,y,D-.084+d+.043*Math.cos(a),u,v,.96]
    })
    for(const side of both)rod(contour.map(([y,r,d])=>[x+side*r,y,D+d-.095]),.006,maroon,'baseCourse')
  }
  course(p.trim+.021,b-.018,.038,D-.039,dark)
  course(p.trim+.049,b+.016,.035,D+.034,ivory)
  course(p.trim+.037,b+.048,.039,D+.027,pink)
}
export function foundation(a){
  steps(a)
  aprons(a)
  predella(a)
}
