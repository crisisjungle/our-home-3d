// South transept east wall. Events, people and the separate free-standing
// monument on the central pier are handled by the surrounding hall.
import {santaAgnese} from './martyrdom.js'
import {presentazione} from './presentazione.js'
import {southernResponds} from './responds.js'
import agnesCarving from './marmi.webp'
import agneseMarble from './martyrdom.webp'
import bustiMarble from './presentazione.webp'
import martinoLights from './martino.webp'
import sacristyLights from './sacrestia.webp'
export {agneseBlocks} from './access.js'

export const agneseOil={agneseMarble,bustiMarble,agnesCarving}
export const agneseGlass={martinoLights,sacristyLights}
const lights={
  15:{material:'martinoLights',plate:[0,0,1,1]},
  16:{material:'sacristyLights',plate:[0,0,1,1]}
}
export function agneseWindow(n){
  return lights[n]??null
}
export function agnese(k){
  southernResponds(k)
  santaAgnese(k)
  presentazione(k)
}
