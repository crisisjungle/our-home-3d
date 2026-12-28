// South bay between x = 30.4 and 40 m, facing Palazzo Reale.
// The corrected perspective is fixed. Each exposed joint keeps the
// x coordinate of its far end. The near ends are reserved for tests in
// scripts/europe/milan/calibrate-terrace-floor.py.
import layout from './south-roof.json' with {type:'json'}
import {marble,trim,ROOF} from './stone.js'

export const {courses:southCourses,joints:southJoints,margin:southMargin}=layout
const fmt=n=>n.toFixed(4)

// Bind the atlas coordinates to the same physical joints as the stone
// arrises. Positive x runs towards the left in this particular photo.
function knots(row,name){
  const branches=row.slice(0,-1).map((x,i)=>{
    const next=row[i+1]
    const cond=i+2<row.length?'if(x>'+fmt(next)+')':''
    return '  '+cond+'return '+i+'.+('+fmt(x)+'-x)/'+fmt(x-next)+';'
  })
  return 'float '+name+'(float x){\n'+branches.join('\n')+'\n}'
}
export const southShader=[
  knots(southMargin,'southMargin'),
  ...southJoints.map((q,i)=>knots(q,'southCourse'+i)),
  'vec2 southPanel(float x,float z){',
  ...southJoints.map((q,i)=>{
    const lo=southCourses[i+1],hi=southCourses[i]
    const cond=i<3?'if(z>'+fmt(lo)+')':''
    return '  '+cond+'return vec2(southCourse'+i+'(x),'+i+'.+('+fmt(hi)+'-z)/'+fmt(hi-lo)+');'
  }),
  '}'
].join('\n')

export const southOverlap=.024
const end=27.617
const slope=z=>25.36+(29.78-z)*1.959/10.551
const bridge=z=>25.835+(slope(southCourses[2])+.002-25.835)*(end-z)/(end-southCourses[2])

// The rise of the paired edges is inferred from the light line on each
// side of the central groove, not a survey of its cross-section.
export function southSlabs(b){
  // Close the drop between the horizontal walk and the lower slope.
  // The second course continues across that break to the next lip.
  const q=southCourses[2]
  b.face([30.4,25.835,end],[40,25.835,end],
    [40,bridge(q),q],[30.4,bridge(q),q],marble,ROOF,
    [[12,1],[0,1],[0,2],[12,2]])
  if(b.level<2)return
  const profile=[[.007,0],[.018,.006],[.032,.006],[.043,0]]
  for(const [i,row] of southJoints.entries()){
    const a=i===1?end:southCourses[i]-(i===0?.0095:southOverlap)
    const c=southCourses[i+1]+(i===0?.0095:0)
    const floor=i===0?()=>25.835:i===1?bridge:slope
    for(const x of row.slice(1,-1)){
      for(const s of [-1,1]){
        const at=([d,h],z)=>[x+s*d,floor(z)+h,z]
        for(let j=1;j<profile.length;j++){
          const l=profile[j-1],r=profile[j]
          b.face(at(l,a),at(l,c),at(r,c),at(r,a),j===2?trim:marble,ROOF)
        }
      }
    }
  }
}
