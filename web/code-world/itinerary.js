import {MathUtils} from 'three'

// A single continuous camera move. Only adjust the normal orbit inputs.
// orbit() still performs the terrain clearance test. Dragging or zooming
// immediately hands the lens back without interrupting helm assistance.
const frames=[
  // seconds, azimuth around the house, elevation, dolly multiplier
  [0,2.91,-.072,1.15],[5,3.01,.054,1.056],[9,2.37,.068,.9],
  [14,3.22,-.008,1.13],[18.8,3.49,.045,1.04],[23.7,2.52,.058,.85],
  [28.5,1.94,.17,1.22],[34,2.41,.08,1.08],[38,1.44,-.095,.72],
  [44,.28,-.14,.9],[52,-.81,.062,1.79]
]
export function crossingLens(f,t){
  let i=1
  while(i<frames.length-1&&t>frames[i][0])i++
  const [a,from,tilt,zoom]=frames[i-1],[b,x,y,z]=frames[i]
  const u=MathUtils.smoothstep(t,a,b)
  f.orbit=MathUtils.lerp(from,x,u)
  f.tilt=MathUtils.lerp(tilt,y,u)
  f.zoom=MathUtils.lerp(zoom,z,u)
}
