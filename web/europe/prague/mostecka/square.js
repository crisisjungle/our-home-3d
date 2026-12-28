// In IPR LoD2 the street wall is projected down from the roof edge.
// Horizontal slices of the 2023 integrated surface put the plaster
// behind it. Keep the registered roof and give the overhang a soffit.
import {mix,frame} from '../vitus/mesh.js'
import fit from './square.json' with {type:'json'}

const clamp=v=>Math.min(1,Math.max(0,v))
export const cornerLines={
  bank:[-488.21,-145.11,-489.104,-131.546],
  house28:[-487.426,-128.878,-466.837,-123.19],
  house26:[-466.837,-123.19,-449.846,-118.369],
}
export const bankEdge=frame([-488.44,-128.02],[-449.98,-117.66])
export const landing=frame(cornerLines.bank.slice(2),cornerLines.house28.slice(0,2))
export function bankCoordinates(x,z){
  const a=x-bankEdge.a[0],b=z-bankEdge.a[1]
  return [a*bankEdge.dx+b*bankEdge.dz,b*bankEdge.dx-a*bankEdge.dz]
}

// Cut only the vertical surfaces facing the street, the old chamfer and
// the nose of the party wall. The five lower planes are covered by the
// photographed returns. Keep the drum, cornices and the inner courtyard.
export function setback(meshes,header,open){
  const owners=new Map([77325,77403].map(code=>[header.features.findIndex(f=>+f[0]===code),code]))
  if(owners.has(-1))throw Error('Missing bank in Mostecká survey')
  return open(meshes,owners,bankCoordinates,(_,tri)=>{
    if(tri.every(t=>t.u>38.12))return [t=>t.d+.697,t=>32.303-t.y]
    return [t=>t.d+3.684,t=>32.303-t.y]
  })
}
const pavingEdges=[landing,...['house28','house26'].map(k=>{
  const l=cornerLines[k]
  return frame(l.slice(0,2),l.slice(2))
})]
export function bankWalk(x,z,walk){
  if(x< -490.4||x> -449.7||z< -131.4||z> -117.2)return null
  const [u,d]=bankCoordinates(x,z)
  if(u< -1.163||u>39.568||d< -2.174||d>.549)return null
  let onFront=false
  for(const a of pavingEdges){
    const dx=x-a.a[0],dz=z-a.a[1],along=dx*a.dx+dz*a.dz
    if(along<-.208||along>a.w+.208)continue
    const limit=a===landing?.612:.361
    if(dz*a.dx-dx*a.dz<limit)return null
    if(along>=0&&along<=a.w)onFront=true
  }
  return onFront?walk(x,z):null
}

export const petEnd=696
export const setbackAt=u=>.491-.0174*u
// Preserve the measured position of the inner barrel and rear thresholds.
// Ease out the pier offset only across the depth of the stone reveal.
export function setPier(axis){
  const where=(u,d)=>u>=-.01&&u<=19.68?d-setbackAt(u)*clamp((d+1.188)/.972):d
  return Object.assign((u,y,d=0)=>axis(u,y,where(u,d)),axis,
    {plan:(u,d=0)=>axis.plan(u,where(u,d))})
}

// U0 and E2 see the same plane. Its registered photo coordinates are
// projective. Blend only the plaster below the lowest sill and the two
// outer jambs to meet the adjoining masonry exactly.
export function upper(axis,u,v,offset){
  const [L,T,S,H,D,E]=fit.surface
  const x=u*.001,y=v*.001,inv=1/(1+x*D+y*E)
  const w=clamp((petEnd-v)/58)
  const along=mix(19.676*x,((19.676*(1+D)+S)*x+L+y*T)*inv,
    w*clamp(u/89)*clamp((1000-u)/14))
  const rise=27.96+(H-y*17.96*(1+E))*inv
  const Y=mix(15.972,rise,w)+Math.min(0,petEnd-v)*.01796
  const trim=clamp((47-v)/47)
  const depth=mix(setbackAt(along),.762,w)-.773*trim
  return axis(along,Y-.553*trim,offset-depth)
}
