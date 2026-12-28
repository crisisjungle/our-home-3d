// Grundarfjörður, western Sæból. Metres along the street and toward the sea.
// Keep the map, curb, buildings, yard and coast in a single local frame.
import survey from './saebol-roofs.json'
import approach from './saebol-approach.json'

export const streetAngle=.34
export const streetCos=Math.cos(streetAngle),streetSin=Math.sin(streetAngle)
export const townEN=(u,v)=>[2146+streetCos*u-streetSin*v,-78+streetSin*u+streetCos*v]
export const townUV=(e,n)=>[streetCos*(e-2146)+streetSin*(n+78),streetCos*(n+78)-streetSin*(e-2146)]

// Roof survey, west/east/south/north drip lines, ridge, wall and rise,
// two finish keys, then the north/east/south/west opening sequences.
// The small shed west of the red gable is absent in the later aerial.
export const saebolLots=survey
export const approachLots=approach
export const streetLots=survey.concat(approach)
export const rebuilt=new Set([992429891,...streetLots.flatMap(lot=>lot.ids)])
export const streetFootprints=streetLots.flatMap(({ids,parts})=>parts.map(([l,r,b,t],i)=>
  [ids[i]??ids[0]??'west-corner',...townEN((l+r)/2,(b+t)/2),r-l,t-b,streetAngle]))
