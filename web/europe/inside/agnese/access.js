import {kneelerBounds} from './kneeler.js'
import {agnes} from './martyrdom.js'
import {presentation} from './presentazione.js'
import {centres} from './responds.js'

export function agneseBlocks(x,z){
  const d=116.8-x
  if(z<17||z>39||d>4.263||d< -2.13)return false
  if(centres.some(z0=>d*d+(z0-z)**2<2.132**2))return true
  if(d<-.24)return false
  const {lo,hi,left,right}=kneelerBounds
  const front=Math.max(0,lo-d,d-hi),side=Math.max(0,agnes.z+left-z,z-agnes.z-right)
  if(front*front+side*side<.335**2)return true
  for(const altar of [agnes,presentation]){
    const u=Math.abs(z-altar.z)
    if(d<1.507&&u<altar.half+.407)return true
    if(d<2.681&&u<1.956)return true
    if(d<altar.d+.354&&u<altar.gateR+.508)return true
  }
  return false
}
