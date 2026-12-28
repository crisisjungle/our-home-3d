// Visitors on the accessible ring of the lantern. Each row gives the
// octagonal face, distance from axis, tangential offset, HSRD-100 scan,
// heading relative to the exterior normal, stature and optional coat.
// Staged poses approximate the groups in Dudva's west view. They are
// neither identified people from the photo nor extracted silhouettes.
import {Color} from 'three'

export const terraceDeck=90.772
const group=[
  [5,6.342,1.421,61,9,.977],[5,6.25,.725,41,84,1.022],
  [5,5.617,.006,23,32,.989],[5,6.186,-.54,15,61,1.038],
  [4.5,6.867,.031,11,-5,.993],
  [4,6.307,1.424,0,13,.985],[4,6.304,.652,41,12,1.019],
  [4,6.217,-.138,85,35,.971],[4,6.321,-.837,15,-54,1.022,0xd12866],
  [4,6.244,-1.527,61,-15,.966],[4,5.475,.864,75,-47,.981],
  [4,5.343,.144,23,-1,1.029],[4,5.291,-.599,55,-88,.991],
  [4,5.37,-1.312,65,-12,1.013],
  [3.5,6.934,-.028,41,12,.979,0x962b29],
  [3,6.383,1.516,21,25,1.009],[3,6.233,.684,31,-12,.992],
  [3,6.297,-.008,15,74,1.013],[3,6.278,-.712,11,69,.997,0x6ca6ec],
  [3,6.162,-1.435,83,46,.972],[3,5.423,1.247,65,-9,1.022],
  [3,5.598,.152,75,68,.981],[3,5.357,-.653,41,-47,1.036],
  [2.5,6.946,.019,61,4,1.001],
  [2,6.242,1.278,85,43,.979],[2,5.603,.873,15,-42,.962],
  [2,6.299,-.307,23,71,1.018],
]
export function terraceVisitors(people,site){
  const square={id:site.id,x:site.x,z:site.z,y:site.base+terraceDeck}
  const actors=people.actors
  if(actors.some(o=>o.terrace===site.id))return
  for(const [face,r,t,kind,turn,scale,coat]of group){
    if(!people.registry.has(kind))continue
    const a=face*Math.PI/4
    const x=108+r*Math.cos(a)-t*Math.sin(a),z=r*Math.sin(a)+t*Math.cos(a)
    const color=coat===undefined?new Color(-1,-1,-1):new Color(coat)
    actors.push({id:site.id,terrace:site.id,room:null,square,stopped:true,
      x:site.x+x,z:site.z+z,yaw:Math.PI/2-a+turn*Math.PI/180,
      kind,scale,offset:x*3.17+z*.632,color})
  }
}
