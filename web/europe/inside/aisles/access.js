import {sites} from './register.js'

// Clear width and distance from the stone wall to the ironwork. The edges
// of the modern gates on the registered photographs sit inside the broad
// rectangular perimeters shown on Vallardi's 1871 plan. At V6 the front
// is the visible step. At V34 it is the red rope in front of the grille.
export const footprint={
  6:[3.94,5.376],7:[3.642,3.062],8:[3.321,2.838],9:[5.1,1.24],
  32:[3.278,2.879],33:[4.068,2.689],34:[5.174,5.44]
}
export const candles={
  6:[[-1.216,1.08,5.52]],7:[[-1.693,1.312,3.765],[1.693,1.312,3.765]],
  8:[[-1.615,1.214,3.542],[1.615,1.214,3.542]],
  34:[[-2.193,.654,5.297],[2.217,.654,5.297]]
}
const plinths={6:3.215,7:2.849,8:2.577,32:2.577,33:2.849,34:3.215}
const stations=sites.filter(s=>footprint[s.n])
export function aisleBlocks(x,z){
  if(Math.max(Math.abs(x-16),Math.abs(z+19.2))<2.56)return true
  if(Math.abs(x-25.6)<1.993&&z< -27.648)return true
  if(z>27.35&&x<41){
    if(Math.abs(x-6.4)<1.51)return true
    if(Math.abs(x-16)<1.66)return true
    if(Math.abs(x-35.2)<1.81&&z>27.475)return true
  }
  if(x<50.5||x>80.2||Math.abs(z)<22.95)return false
  for(const s of stations){
    const u=(x-s.x)*s.dx+(z-s.z)*s.dz
    const d=(x-s.x)*s.ox+(z-s.z)*s.oz
    const [width,depth]=footprint[s.n]
    if(d<-.24)continue
    if(d<1.79&&Math.abs(u)<(plinths[s.n]||width*.5)+.36)return true
    if(d<depth+.36&&Math.abs(u)<width*.5+.36)return true
    for(const [cx,w,t] of candles[s.n]||[]){
      if(Math.abs(u-cx)<w*.5+.32&&d<t+.32)return true
    }
  }
  return false
}
