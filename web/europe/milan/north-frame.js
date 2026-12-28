// The archived camera fits are local to each bay. The lower north edge
// is visible both from that terrace and from the street. See flank/deck.py.
import datum from './north-datum.json' with {type:'json'}
export const {scale,z,sill}=datum
export const deckHeight=y=>sill+(y-25.835)*scale
export const deckZ=u=>z+(u+29.791)*scale
export const fromBay=([x,y,u],centre)=>[centre+(x-centre)*scale,deckHeight(y),deckZ(u)]
export const offset=4.8*(1/scale-1)
export const base=deckHeight(25.36)
export function lowerView(a){
  const centre=a[0]==='FMc'?64:44.8
  return [a[0],fromBay(a[1],centre),fromBay(a[2],centre),...a.slice(3)]
}

// Pendant on the web shared by bays five and six. Its pivot is the
// buttress centre, not the centre of the passage to the west.
export const leafView=[
  fromBay([47.837,30.9545,-25.944],49.6),
  fromBay([49.555,31.374,-25.483],49.6),32
]
