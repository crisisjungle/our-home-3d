import {canopies} from './canopies.js'
import {frame,span,top} from './parts.js'
import {catherine} from './glass.js'
import {masonry} from './surround.js'
import {screen} from './screen.js'
import {bishop} from './bishop.js'
import mitreMarble from './bishop.webp'
import exitPortal from './portal.webp'
import exitCatherine from './catherine.webp'

export const doorOil={exitPortal,mitreMarble}
export const doorGlass={exitCatherine}
export function southDoor(k){
  const f=frame(k)
  masonry(f)
  screen(f)
  catherine(f)
  bishop(k)
  canopies(k)
}
export function doorBlocks(x,z){
  if(z<36.22)return false
  return (x-107.2)**2+(z-38.4)**2<2.132**2
}

// Cut the recessed V14 opening in the southern end of the transept.
// The rest of this wall and all three other side bays remain in situ.
export function endWall(k,start,end,color){
  const a=112-span[1],b=112-span[0]
  for(const [x,X,y] of [[start,a,0],[a,b,top],[b,end,0]]){
    k.box('ashlar',(x+X)*.5,y,38.842,X-x,45.6-y,.884,color)
  }
}
