import slab from './ridge-tiles.json' with {type:'json'}

// West arm, between the main entrance and the crossing. All heights
// above the nave pavement. fit: scripts/europe/milan/flank/ridge.py.
// The visible terrace courses use the independently resected view
// towards the west front. See flank/summit.py and summit-stones.py.
export const naveRail={
  count:6, pitch:1.18623, z:9.86474,
  palm:49.38569, post:49.35336, aperture:47.35786, rail:45.61335
}
export const railScale=(naveRail.palm-naveRail.rail)/(4.601+.43*2.019-1.17)
// In the two street views the outer lip of the coping projects above
// its centre by about 18 cm. Keep the course and its posts connected.
export const eaveHeight=naveRail.rail-1.17*railScale-.182
export const ridgeWalk=46.87677,ridgeWidth=slab.edges[0]
export const ridgeFloor=z=>ridgeWalk-slab.crown*Math.min(1,Math.abs(z)/ridgeWidth)
export const courseHeight=(z,j)=>ridgeWalk-.043-slab.pitch*(Math.abs(z)-ridgeWidth)-slab.step*j
const gutterPitch=(44.742-44.929)/(naveRail.z-slab.edges[6])
export const gutterHeight=w=>44.929+gutterPitch*(w-slab.edges[6])
export function pitchedHeight(z){
  const d=Math.abs(z)
  if(d<=ridgeWidth)return ridgeFloor(z)
  const j=slab.edges.findIndex(w=>d<=w)-1
  return j<0?gutterHeight(d):courseHeight(d,j)
}
export function stoneSlope(z){
  const d=Math.abs(z)
  return Math.sign(z)*(d<=ridgeWidth?-slab.crown/ridgeWidth:d<=slab.edges[6]?-slab.pitch:gutterPitch)
}
