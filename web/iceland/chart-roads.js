import {surveyedRoads} from './field-lane.js'
import {entryLane,backLane} from './farm-entry.js'
import {driveAt} from './rill.js'
import {localDrives,correctedLane,placeCottage} from './site-cottages.js'
import {footpath} from './footbridge.js'
import links from './map.json'
import {rebuilt,streetFootprints} from './saebol-plan.js'
import {saebolChart} from './saebol-road.js'
import {roadside,linkEnd} from './road-profile.js'
import {stableLine,stableTrack} from './saebol-track.js'
import {stableFootprints,stableIds} from './saebol-stable.js'

// Use the actual gravel bend between the apron and the resumed drive.
// OSM keeps the earlier junction in the middle of the row of blocks.
const bend=Array.from({length:45},(_,i)=>{
  const n=321+3*i
  return [driveAt(n)[0],n]
})
export const chartHouses=links.houses.filter(h=>!rebuilt.has(h[0])&&!stableIds.has(h[0]))
  .map(placeCottage).concat(streetFootprints,stableFootprints)
export const chartRoads=saebolChart([...surveyedRoads,...localDrives]
  // The old straight bridge way is replaced by the actual bridge and
  // its two approaches. Its south end used to cut across the fence.
  .filter(([id])=>id!==372165160)
  .map(([id,w,line])=>{
    let way=stableLine(id,correctedLane(id,line))
    if(id===372165162){
      way=[line[0]]
      for(let s=40;s<linkEnd;s+=9)way.push(roadside(s,0).slice(0,2))
      way.push(line.at(-1))
    }
    if(id===1197736446)way=[line[0],...entryLane,...bend.slice(0,22)]
    if(id===169284109)way=[...bend.slice(21),line.at(-1)]
    if(id===585323712)way=[...backLane,...line.slice(1)]
    const {width,coords}=footpath(id,way,w)
    // Keep the line inside the modern roped turning area.
    if(id===1281226696)return {id,width,coords:[...coords.slice(0,-2),[92.1,5.9],[93.83,5.9]]}
    return {id,width,coords}
  })).concat(stableTrack)
