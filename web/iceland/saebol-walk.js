// Measured on the 2025 summer mosaic. As in saebol-outbound.js, stations
// run east from node 693645073, with positive offsets towards the fjord.
import survey from './map.json'
import {townEN} from './saebol-plan.js'
import {roadside,station} from './road-profile.js'

const line=id=>survey.roads.find(([k])=>id===k)[2]
const axis=[...line(543484977),...line(543484979).slice(1,5)]
const stations=[0]
for(let i=1;i<axis.length;i++){
  const [e,n]=axis[i-1],[x,z]=axis[i]
  stations.push(stations[i-1]+Math.hypot(x-e,z-n))
}
export function roadsideEN(t,r){
  const i=stations.findIndex(u=>u>t)
  const [e,n]=axis[i-1],[x,z]=axis[i],length=stations[i]-stations[i-1]
  const c=(x-e)/length,s=(z-n)/length
  return [e+(t-stations[i-1])*c-r*s,n+(t-stations[i-1])*s+r*c]
}

// The light concrete path is on the seaward side. At the break in the
// refuge, cross squarely and follow the darker track behind the lamps.
export const bayWalk=[[679,5.51],[619,5.28],[616,5.57],[609,5.57],[606,5.25],[598,5.69],[593.6,5.69]]
export const hillWalk=[[593.6,-6.48],[588,-6.36],[582,-6.22],[576,-6.10],
  [541,-6.41],[515,-6.38],[502,-6.63],[493,-6.68],[474,-6.46],[463,-6.36],
  [451,-6.03],[438,-5.37],[424,-5.37],[418,-5.66]]
const pavements=[[-7.32,4.31],[-7.99,2.07],[-7.99,-96.4],[-8.56,-97.25],
  [-11.93,-99.78],[-12.72,-99.96],[-74.11,-99.96],[-75.85,-98.77],
  [-76.68,-96.29],[-84.77,-96.29],[-85.37,-98.44],[-87.44,-99.96],
  [-146.86,-99.96],[-149.41,-99.71],[-150.86,-99.08],[-159.89,-99.08],[-161.54,-100.26]]

export function saebolWalk(village,road){
  return [...village.slice(0,7),...pavements.map(p=>townEN(...p)),
    ...bayWalk.map(p=>roadsideEN(...p)),...hillWalk.map(p=>roadsideEN(...p)),
    // The short gravel spur joins the footpath outside the third island.
    // Stay on it past the cattle grid, rejoin 54 via the farm entrance.
    ...road(1591303593).slice(2,-1).reverse(),...road(1591303594),
    roadsideEN(124.1,-3.45),roadsideEN(21,-3.45),roadsideEN(0,-3.45)]
}

// Stay on the inland side around the bay and over the 6 m carriageway.
// Only the last few metres approaching the bridge need the narrower
// offset. The map nodes west of it trace the centreline, not a footpath.
export function coastVerge(){
  const way=[]
  const add=(s,r=-3.32)=>way.push(roadside(s,r).slice(0,2))
  for(let s=1132;s>=52;s-=20)add(s)
  for(const [t,r] of [[32,-3],[18,-2.60],[10,-2.48],[-10,-2.48],[-18,-2.60],[-36,-3]])add(t,r)
  const west=line(543486428)
  for(let i=west.length-2;i>=0;i--){
    const [e,n]=west[i]
    add(station(e,n))
    if(e===219.5&&n===169.4)break
  }
  return way
}
