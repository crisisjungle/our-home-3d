// 603/15, 80254 in the IPR survey. Positive u runs along the facade
// from the school southwards. Positive v points out into the square.
import {frame} from '../vitus/mesh.js'
import data from './stations.json'
export const {axes,levels,crowns,offset,limits}=data
export const faces=data.points.slice(1).map((p,i)=>frame(data.points[i],p))
export const walls=faces.map((f,i)=>frame(f.plan(0,offset[i]),f.plan(f.w,offset[i])))
export function local(f,x,z){
  const a=x-f.a[0],b=z-f.a[1]
  return [a*f.dx+b*f.dz,b*f.dx-a*f.dz]
}

// Left and right attic bays have triangular pediments. The central one
// has a rounded head between two short curved shoulders and scrolls.
// The last apex is on a separate wall more than five metres behind.
const outline=[
  [[0,25.187],[.322,25.187],[.368,25.466],[.469,25.581],[.781,25.675],[1.054,25.772],[1.263,25.866],[1.414,25.997],[1.481,26.166],[1.481,26.81],[1.176,26.848],
  [crowns[0],crowns[3]-.044],[4.792,26.894],[4.609,26.826],[4.609,26.424],[4.704,26.047],[4.845,25.81],
  [5.09,25.653],[5.474,25.681],[6.03,25.651],[6.536,25.683],[6.889,25.742],[7.205,25.896],
  [7.434,26.219],[7.581,26.38],[7.693,26.41],[7.693,26.778],[7.523,26.842],
  [7.778,26.924],[8.005,27.074],[8.236,27.281],[8.494,27.53],[8.697,27.718],[8.855,27.82],[9.067,27.858],
  [crowns[1],crowns[3]],[9.546,27.848],[9.758,27.778],[9.962,27.644],[10.193,27.379],[10.488,27.145],
  [10.737,27.012],[11.024,26.923],[10.829,26.855],[10.829,26.443],[11.073,26.426],[11.218,26.293],
  [11.45,25.991],[11.712,25.777],[11.947,25.739],[12.319,25.711],[12.559,25.712],[12.904,25.747],
  [13.144,25.822],[13.282,26.013],[13.395,26.263],[13.406,26.882],[13.168,26.907],
  [crowns[2],crowns[3]-.025],[16.978,26.926],[16.819,26.854],[16.819,26.411],[16.899,26.077],
  [17.084,25.841],[17.352,25.848],[17.641,25.77],[17.851,25.698],[17.966,25.508],[17.988,25.341],[18.60861,25.341]],
  [],
  [[.16434,25.284],[.166,25.593],[.201,25.698],[.274,25.784],[.448,25.842],[.651,25.901],[.813,26.019],[1.032,26.261],[1.195,26.627],
  [1.251,26.94],[1.251,27.383],[.967,27.586],[1.264,27.689],[1.694,27.926],[2.217,28.313],
  [3.59,crowns[4]],[5.324,28.266],[5.786,27.978],[6.242,27.816],[6.036,27.594],[6.036,26.927],
  [6.136,26.532],[6.27,26.301],[6.546,26.034],[6.863,25.902],[7.149,25.86],[7.254,25.627],[7.40385,25.546]],
]
// Avoid folding the screen across the small horizontal overhangs
// of each triangular cap. Its separate bead follows the full outline.
export const profiles=outline.map(path=>path.map((point,i)=>{
  const [x,h]=point
  if(i>0&&path[i-1][0]>x&&path[i-1][1]<h)return [path[i-1][0],h]
  if(i+1<path.length&&path[i+1][0]<x&&path[i+1][1]<h)return [path[i+1][0],h]
  return point
}))
export const beads=outline
export function parapetAt(k,u,margin=0){
  const path=profiles[k]
  let top=24.99
  for(let i=1;i<path.length;i++){
    const [a,h]=path[i-1],[b,t]=path[i]
    if(a>u+margin||b<u-margin)continue
    const l=Math.max(a,u-margin),r=Math.min(b,u+margin)
    top=Math.max(top,b-a<.001?Math.max(h,t):h+(t-h)*((t>h?r:l)-a)/(b-a))
  }
  return top
}
