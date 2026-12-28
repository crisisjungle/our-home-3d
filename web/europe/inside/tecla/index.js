// Northern transept, east wall. The centres of the altars come from the
// plan, not from the lateral positions of the stained-glass apertures.
import {santaPrassede, prassedeCentre, prassedeGate} from './prassede.js'
import prassedeMarble from './prassede.webp'
import marble from './survey.json' with {type:'json'}
import teclaVein from './vein.webp'
import teclaMarble from './tecla.webp'
import teclaLights from './diamonds.webp'
import prassedeLights from './damasceno.webp'
import {santaTecla,teclaCentre,teclaGate} from './altar.js'
import {positions,transeptResponds} from './responds.js'

export const teclaOil={teclaMarble,teclaVein,prassedeMarble}
export const teclaGlass={teclaLights,prassedeLights}
const lights={
  24:{material:'teclaLights',plate:[0,0,1,1]},
  25:{material:'prassedeLights',plate:[0,0,1,1]}
}
export function teclaWindow(n){
  return lights[n]??null
}

export function tecla(k){
  transeptResponds(k)
  santaTecla(k)
  santaPrassede(k,marble)
}
export function teclaBlocks(x,z){
  const d=116.8-x
  if(z< -39||z> -17||d< -2.13||d>4.48)return false
  if(positions.some(p=>d*d+(z-p)**2<2.132**2))return true
  if(d<-.24)return false
  const [r,rail]=teclaGate
  if(Math.abs(z-teclaCentre)<r+.435&&d<rail+.538)return true
  return Math.abs(z-prassedeCentre)<prassedeGate[0]+.565&&d<prassedeGate[1]+.518
}
