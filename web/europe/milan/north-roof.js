import bay from './north-bay.json' with {type:'json'}
import {CARVE,ROOF,marble,trim,lintel} from './stone.js'

// Moser c. Recovered arrises on the north walk, 59.2 < x < 68.8.
// The second course runs off the plate. Its inner boundary is inferred.
// At the first two shaded joints even the outer edge is hard to read.
// See scripts/europe/milan/calibrate-north-rake.py. All units are metres.
export const northJoints=bay.joints,northCourses=bay.courses
const {skew}=bay
export const northEdge=(i,x)=>northCourses[i]+(x-64)*skew[i]
export function northSeam(i,k,t){
  const x=northJoints[i][k]
  if(!k||k===12)return x
  return x+(i?(x-66.32)*.006*t:(x-65.91)*.0114*(t-.5))
}

const walk=27.617
const height=25.36+(29.78-northCourses[2])*1.959/10.551+.002
const floor=z=>25.835+(height-25.835)*Math.max(0,(walk-z)/(walk-northCourses[2]))

// Split on the physical break of slope, even when it falls inside a
// narrow cap or a longitudinal strip. Do not bridge the open groove.
function strip(b,start,end,width,profile,colours){
  const edges=[start,end]
  const span=end[1]-start[1]
  if(span&&(start[1]-walk)*(end[1]-walk)<0){
    edges.splice(1,0,[start[0]+(end[0]-start[0])*(walk-start[1])/span,walk])
  }
  for(let k=1;k<edges.length;k++){
    const p=edges[k-1],q=edges[k]
    function at([x,z],[offset,h]){
      x+=width[0]*offset
      z+=width[1]*offset
      return [x,floor(z)+h,-z]
    }
    for(let j=1;j<profile.length;j++){
      const a=profile[j-1],c=profile[j]
      const points=[at(p,a),at(q,a),at(q,c),at(p,c)]
      if(width[0]<0||width[1]<0)points.reverse()
      b.face(...points,colours[j-1],CARVE)
    }
  }
}
export function northSlabs(b){
  const last=northCourses[2]
  b.face([59.2,25.835,-walk],[68.8,25.835,-walk],
    [68.8,height,-last],[59.2,height,-last],marble,ROOF,
    [[0,1],[12,1],[12,2],[0,2]])
  for(let i=0;i<2;i++){
    const joint=x=>[x,northEdge(i,x)]
    strip(b,joint(59.2),joint(68.8),[0,1],
      [[-.011,.0002],[-.007,.0055],[.007,.0055],[.011,.0002]],
      [0x908982,0xb9b0a6,lintel])
    if(b.level!==2)continue
    for(let k=1;k<12;k++){
      const l=northSeam(i,k,0),r=northSeam(i,k,1)
      const a=[l,northEdge(i,l)-.012],c=[r,northEdge(i+1,r)+(i?.009:.012)]
      // Pale cut shoulders, 5–6 mm rise assumed from the south walk.
      // The middle slot has no cap. The visible width varies across the bay.
      const w=[0,.032,.033,.038,.042,.038,.043,.042,.038,.041,.041,.042][k]
      const c1=k<=2?0xbab5ae:k===8?0xcfcbc0:trim
      for(const side of [-1,1]){
        strip(b,a,c,[side,0],[[.005,0],[.01,.006],[w-.006,.006],[w,0]],[lintel,c1,marble])
      }
    }
  }
}

// Use the same nonparallel edges for the marble patches, the dark
// slot and its two lips. An axis-aligned repeat loses the jog at row 2.
const row=northJoints.map((r,i)=>{
  const joint=k=>{
    const a=northSeam(i,k,0),b=northSeam(i,k,1)
    return a===b?a.toFixed(4):'mix('+a.toFixed(6)+','+b.toFixed(6)+',t)'
  }
  return 'float slabRow'+i+'(float x,float t){\n'+r.slice(1).map((_,k)=>{
    const test=k===11?'':'if(x<'+joint(k+1)+')'
    return '  '+test+'return '+k+'.+(x-'+joint(k)+')/('+joint(k+1)+'-'+joint(k)+');'
  }).join('\n')+'\n}'
}).join('\n')
const line=i=>northCourses[i]+'+(x-64.)*'+skew[i]
export const northShader=row+'\nfloat northOuter(float x){return '+line(0)+';}\n'+
  'vec2 northPanel(float x,float z){\n  float a=northOuter(x),b='+line(1)+';\n'+
  '  if(z>b){float t=(a-z)/(a-b);return vec2(slabRow0(x,t),t);}\n'+
  '  float t=(b-z)/(b-'+northCourses[2]+');return vec2(slabRow1(x,t),1.+t);\n}'
