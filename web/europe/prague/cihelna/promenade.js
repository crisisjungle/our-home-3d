import {CatmullRomCurve3,Vector3,MathUtils} from 'three'
import {pathAt} from './parkPath.js'
import stair from './riverSteps.json'
import {entry} from './gateway.js'
import {axes} from './skin.js'

// Camera routes only. No claim that anyone followed these exact walks.
// Each station is measured parallel and normal to one of the façades.
// Unwrapped azimuth, elevation and FOV are in degrees.
const waypoint=(f,rows)=>rows.map(([u,v,...aim])=>[...f.plan(u,v),...aim])
const steps=waypoint(axes.Q1,[
  [6.879,2.185,150,5,63],[8.353,2.2,157,2,62],
  [9.643,2.23,173,-4,62],[10.914,2.414,194,-7,63],
  [11.836,3.12,228,-8,65],[12.018,4.243,263,-6,65],
  [11.198,5.039,292,-3,62],[9.468,5.765,305,1,62],
  [7.344,6.466,303,1,63],[5.33,7.281,304,3,64],
  [3.953,7.808,307,5,62],[2.512,8.421,318,4,60],
  [1.419,9.425,338,3,58],[-.203,10.784,362,2,56],
  [-2.296,11.816,382,1,52]
])
const terrace=[
  ...waypoint(axes.R3,[[10.684,3.754,103,-1,61],[6.551,3.74,114,-5,63],[1.075,3.696,129,-3,66]]),
  ...waypoint(axes.R2,[[19.575,3.88,137,-5,67],[15.818,3.989,125,-4,65],
    [12.268,3.961,105,-3,63],[9.067,3.987,119,-5,62],[5.444,4.035,151,-5,66],
    [2.37,3.933,173,-6,66],[.258,3.926,184,-5,64]]),
  ...waypoint(axes.R1,[[16.022,3.994,162,-6,66],[12.167,4.109,143,-7,64],
    [8.06,4.595,128,-5,63],[5.157,4.465,105,-2,61],[2.142,4.283,76,0,58]])
]
const street=[
  ...waypoint(axes.W7,[
    [16.075,3.58,85,9,60],[20.419,3.591,76,8,62],
    [23.657,3.374,86,6,65],[26.498,3.153,101,2,64],
    [29.31,2.971,104,-4,64],[32.234,2.878,107,-2,65],
    [34.823,2.838,102,1,63],[36.814,2.803,87,3,61]]),
  ...waypoint(entry,[
    [5.575,-3.937,52,1,65],[4.481,-3.939,28,-8,67],
    [3.232,-3.632,12,-5,66],[2.734,-2.784,5,1,66],[2.674,-1.29,4,4,67],
    [2.622,.284,5,5,67],[2.67,2.067,4,3,64],[2.696,3.669,-4,3,63],
    [2.58,5.25,-24,1,63],[2.16,6.605,-50,-1,63],[2.031,7.688,-63,1,65],
    [2.234,8.604,-58,3,63],[2.493,9.937,-50,1,61],
    [2.854,11.574,-44,2,57],[3.486,13.194,-37,5,54]])
]
// Pass between the two benches above the steps. Keep the camera within
// the middle flight, clear of the raised backs of the timber bays.
const landing=[
  ...[[96.4,86,-4],[92.2,74,-6],[88.4,68,-5],[85.1,85,1],
    [81.13,112,2],[78.5,124,-1],[75.84,118,-3],[73.24,104,-6],
    [70.04,91,-7],[67.718,96,-5],[65.361,111,-2],[63.6,97,-3],
    [62.48,78,-7],[61.963,52,-11]].map(([s,pan,tilt])=>{
      const [x,,z]=pathAt(s,0,3.623)
      return [x,z,pan,tilt,65]
    }),
  ...[[21.61,34,-15,64],[22.48,27,-19,63],[23.679,18,-24,65],
    [24.965,23,-23,66],[26.152,41,-16,64],[27.135,58,-7,61],
    [27.641,77,5,52]].map(([r,...aim])=>[
      stair.origin[0]+r*Math.cos(.4114),stair.origin[1]+r*Math.sin(.4114),...aim])
]
function stroll(nodes,seconds,reference){
  const plan=new CatmullRomCurve3(nodes.map(([x,z])=>new Vector3(x,0,z)))
  const last=nodes.length-1
  const aim=new CatmullRomCurve3(nodes.map(([,,pan,tilt,fov])=>new Vector3(pan,tilt,fov)),false,'catmullrom',.47)
  // Allow time on the turn beside the stair. Long flights run at
  // walking speed and short stations take a little longer per metre.
  const spans=[0]
  for(let i=1;i<=last;i++){
    const length=plan.points[i-1].distanceTo(plan.points[i])
    spans.push(spans[i-1]+Math.sqrt(length*length+1.38))
  }
  return {duration:seconds,at(time,walk){
    const d=MathUtils.clamp(time/seconds,0,1)*spans[last]
    let i=0
    while(i<last-1&&d>spans[i+1])i++
    const t=(i+(d-spans[i])/(spans[i+1]-spans[i]))/last
    const {x,z}=plan.getPoint(t)
    const {x:pan,y:tilt,z:fov}=aim.getPoint(t)
    let ground=walk(x,z)
    if((nodes===steps&&i<12)||(nodes===landing&&i>=13)){
      // Smooth eye level over each stone nose. Collision and the
      // on-foot mode keep the discrete riser heights.
      let sum=0
      const radius=nodes===landing?24:3
      for(let k=-radius;k<=radius;k++){
        const p=plan.getPoint(MathUtils.clamp(t+k*(nodes===landing?.000781:.00216),0,1))
        sum+=(radius+1-Math.abs(k))*walk(p.x,p.z)
      }
      ground=sum/(radius+1)**2
    }
    const y=ground+1.63,a=MathUtils.degToRad(pan),b=MathUtils.degToRad(tilt)
    return {eye:[x,y,z],target:[x+10*Math.cos(a),y+10*Math.tan(b),z+10*Math.sin(a)],fov,reference,sky:0,mode:'walk'}
  }}
}
export const riverside=stroll(terrace,35.7,'brickAugust')
export const yard=stroll(steps,21.8,'brickWorks')
export const entrance=stroll(street,32.81,'brickTour')
export const shoreWalk=stroll(landing,43.81,'brickRiver')
