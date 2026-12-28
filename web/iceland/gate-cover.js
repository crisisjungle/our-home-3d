// Measured colour variation and inferred cover near the south bank from
// NATT, 17 Aug 2021. One texel represents 8 × 8 ground samples. Supplied
// in north-first order. The centre of the first cell is (-25.92,-.08).
import * as T from 'three'
import {inflateMap} from './decode.js'
import map from './gate-ground.json'

export function gateSurvey(){
  const {width,height}=map
  const bytes=inflateMap(map.data)
  if(bytes.length!==width*height||map.pitch!==.16)throw Error('Invalid bank survey')
  const data=new Uint8Array(bytes.length*2)
  for(let i=0;i<bytes.length;i++){
    const q=bytes[i]||136
    data[2*i]=128+18*((q&15)-8)
    data[2*i+1]=128+18*((q>>4)-8)
  }
  const texture=new T.DataTexture(data,width,height,T.RGFormat)
  texture.generateMipmaps=true
  texture.anisotropy=4
  texture.magFilter=T.LinearFilter
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.needsUpdate=true
  return texture
}
export function standAt(e,n){
  const i=Math.floor((e-map.west)/map.pitch)
  const j=Math.floor((map.north-n)/map.pitch)
  return i>=0&&i<map.width&&j>=0&&j<map.height?(j*map.width+i)*2:-1
}
