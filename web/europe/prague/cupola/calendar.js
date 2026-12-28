// Dated observations in one neighbourhood. A change of viewpoint
// replaces the reconstruction. Walking, turning or taking off does not.
export const parkedSeason=ref=>ref==='guest111'||ref==='guest112'?1:ref==='trinity149'?2:
  ref==='trinity133'||ref==='precinct132'||ref==='guest134'?0:-1
export const wetMay=ref=>parkedSeason(ref)===1
export const summer=ref=>parkedSeason(ref)!==0
export const datedStreet=ref=>parkedSeason(ref)>=0
// Do not carry the local photographic exposure down to the river.
// Keep the actual street objects, including their collision volumes, in
// place if the visitor walks away and returns to the same square.
export function squareLight(ref,p){
  if(!datedStreet(ref))return 1
  const d=Math.hypot(p.x+612,p.z+179,Math.max(0,p.y-52))
  const t=Math.max(0,Math.min(1,(d-101)/163))
  return 1-t*t*(3-2*t)
}
