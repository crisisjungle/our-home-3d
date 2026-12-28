import {filippo,filippoBlocks} from './filippo.js'
import filippoMarble from './filippo.webp'
import {siena} from './window.js'
import {yard} from './yard.js'
import {canopy} from './crown.js'
import {saints} from './saints.js'
import {altarpiece} from './base.js'
import sienaLights from './siena.webp'
import apostoliLights from './apostoli.webp'
import sienaMarble from './sienaRelief.webp'

export {apostles} from './apostoli.js'
export const nordGlass={sienaLights,apostoliLights}
export const nordOil={sienaMarble,filippoMarble}

export function archinto(k){
  siena(k)
  const f=yard(k)
  altarpiece(f)
  saints(f)
  canopy(f)
  filippo(k)
}
export function nordBlocks(x,z){
  if(filippoBlocks(x,z))return true
  if(z> -35.19)return false
  if([78.4,88].some(X=>(x-X)**2+(z+38.53)**2<2.027**2))return true
  const u=x-83.2,d=z+38.4
  if(d<.564&&Math.abs(u+2.517)<.852)return true
  if(d<.647&&Math.abs(u-1.966)<.705)return true
  return Math.max(0,Math.abs(u)-1.68)**2+Math.max(0,d-2.826)**2<.348**2
}
