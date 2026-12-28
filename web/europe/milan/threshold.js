// West front in local metres. North is negative Z, as it is for the
// wooden inner doors. The other three bronze leaves remain shut in this
// scene. Their centres are not part of a passable doorway.
const gate=(axis,key,saint,direction)=>Object.freeze({
  id:'milan',key,axis,direction,
  name:saint+'门',
  approach:Object.freeze({key,axis,direction,id:'milan',guide:true,name:'前往'+saint+'门'})
})
export const gates=[gate(-13.819,'ambrogio','圣安布罗斯','北'),
                    gate(13.659,'carlo','圣嘉禄','南')]

// At x=.90 the door leaves are 1.928 m apart. The innermost handle
// projects further inwards. Leave room for a shoulder and stop before
// the closed inner vestibule. The real threshold stone is 5.5 mm high.
export function inOpening(x,z){
  return x>=-1.219&&x<=.822&&gates.some(g=>Math.abs(z-g.axis)<=.53)
}

export function portalNear(x,z){
  if(x< -6.94||x>.823)return null
  const width=x< -1.214?1.027:.531
  return gates.find(g=>Math.abs(z-g.axis)<width)??null
}

// A closed bay can direct you to a nearby entrance without claiming
// there is an opening there. The route ends *outside* the open leaf.
export function suggestGate(x,z){
  if(x< -6.94||x>.822||Math.abs(z)>26.73)return null
  const nearest=Math.abs(z-gates[0].axis)<Math.abs(z-gates[1].axis)?gates[0]:gates[1]
  return nearest.approach
}
