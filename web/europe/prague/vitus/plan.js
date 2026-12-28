// Stationing from Kamil Hilbert's plan, supplemented by fig. 124 of the
// Prague archaeological survey. Origin is the inside of the central doors.
// The crossing and chancel both have slightly different rhythms.
export const nave = [7.84,15.1,22.6,30,37.47,48.55]
export const choir = [62.65,70,77,84,91,98]
export const half = 7.15
export const aisle = 14.32
export const crown = 33
export const innerApse = [[98,-7.15],[102.17,-5.74],[104.87,-2.21],[104.87,2.21],[102.17,5.74],[98,7.15]]
export const outerApse = [[98,-14.16],[106.20,-11.28],[111.33,-4.18],[111.33,4.18],[106.20,11.28],[98,14.16]]
export const chapelRadius = [
  [[99.2,-17.27],[100.98,-20.32],[104.63,-19.53],[107.13,-17.36]],
  [[109.72,-13.45],[113.30,-13.96],[115.11,-11.30],[113.95,-7.44]],
  [[114.63,-4.02],[117.72,-1.98],[117.72,1.98],[114.63,4.02]],
  [[113.95,7.44],[115.11,11.30],[113.30,13.96],[109.72,13.45]],
  [[107.13,17.36],[104.63,19.53],[100.98,20.32],[99.2,17.27]],
]
export const bridge = [48.55,62.65]
export const westRose = [.05,23.84,0,5.2]
export function columnPlan(){
  const points=[]
  for(const s of [-1,1]){
    for(const x of [...nave,...choir]){
      const kind=x===nave[0]?'tower':bridge.includes(x)?'cross':'nave'
      points.push([x,half*s,kind])
      if(x!==62.65||s<0)points.push([x,aisle*s,'side'])
    }
  }
  for(const [x,z] of innerApse.slice(1,-1))points.push([x,z,'choir'])
  for(const [x,z] of outerApse.slice(1,-1))points.push([x,z,'side'])
  return points
}
