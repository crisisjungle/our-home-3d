import {Float32BufferAttribute} from 'three'
import {rects,atlas} from './rects.js'
import {tex} from './frame.js'

// Day and night exposures are on the same metre grid. Do this small
// reparameterisation once per vertex instead of testing atlas rectangles
// for every fragment on every frame. The north clock / gallery have
// measured illumination in H97. Ground-floor and eastern spill are estimates.
const cuts={north:'nNorth',dial:'nDial',arch:'nArch',blind:'nBlind',corbel:'nCorbel',
  balcony:'nBalcony',rosette:'nRosette',boss:'nBoss',carving:'nRim',coping:'nBalcony'}
export function eveningUv(geometry){
  const uv=geometry.attributes.uv
  const night=new Float32Array(3*uv.count)
  const keys=Object.keys(cuts)
  for(let i=0;i<uv.count;i++){
    const px=uv.getX(i)*atlas[0]-.5,py=(1-uv.getY(i))*atlas[1]-.5
    for(const key of keys){
      const [x,y,w,h]=rects[key]
      if(px<x-.15||px>x+w-.85||py<y-.15||py>y+h-.85)continue
      let u=(px-x)/(w-1),v=1-(py-y)/(h-1),weight=1
      if(key==='north'){
        v=1-(1-v)*(20.65/9.65)
        weight=Math.min(1,Math.max(0,v*4.47))
      }
      const pt=tex(cuts[key],u,v)
      night.set([...pt,weight],i*3)
      break
    }
  }
  geometry.setAttribute('evening',new Float32BufferAttribute(night,3))
}
