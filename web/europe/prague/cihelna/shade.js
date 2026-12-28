import * as T from 'three'
import {fixtures} from './garden.js'
import {trays} from './dining.js'
import {service} from './seats.js'

// Short contact shadows below the furniture are useful at low shadow-map
// resolution. Rasterize the same footprints once. Direct shadows still
// follow the scene's sunlight.
export function tableShade(tables=service,stands=trays){
  const {splat,map}=footprint(1024,52,-97,-185)

  for(const {f,u,v,w,r}of fixtures)splat(f,u,v,w*1.39,r*1.68,.779)
  for(const {f,u,v}of stands){
    splat(f,u,v,.396,.35,.293)
    for(const a of [-.23,.23])for(const c of [-.198,.198])splat(f,u+a,v+c,.06,.075,.552)
  }
  for(const t of tables){
    const {f,u,v}=t
    splat(f,u,v,.803,.481,.522)
    for(const side of [-1,1])for(const k of [-1,1])splat(f,u+.355*side,v+k*.333,.079,.116,.51)
    for(const seat of t.chairs){
      splat(f,seat.u,v,.332,.325,.566)
      for(const side of [-1,1])for(const k of [-1,1])splat(f,seat.u+.217*side,v+k*.208,.069,.087,.61)
    }
  }
  return map
}

export function footprint(n,size,x0,z0,canopy=false){
  const pitch=n/size,channels=canopy?2:1
  const pixels=new Uint8Array(n*n*channels).fill(255)
  const splat=(f,u,v,a,c,dark,layer=0)=>{
    const [x,z]=f.plan(u,v)
    const col=(x-x0)*pitch,row=(z-z0)*pitch
    const s=Math.ceil(Math.max(a,c)*pitch*1.9)+1
    for(let j=Math.max(0,Math.floor(row)-s);j<=Math.min(n-1,Math.floor(row)+s);j++){
      for(let i=Math.max(0,Math.floor(col)-s);i<=Math.min(n-1,Math.floor(col)+s);i++){
        const dx=(i+.5-col)/pitch,dz=(j+.5-row)/pitch
        const r=((dx*f.dx+dz*f.dz)/a)**2+((dz*f.dx-dx*f.dz)/c)**2
        if(r>4.)continue
        const k=(j*n+i)*channels+layer
        pixels[k]=Math.round(pixels[k]*(1.-dark*Math.exp(-1.72*r)))
      }
    }
  }
  const map=new T.DataTexture(pixels,n,n,canopy?T.RGFormat:T.RedFormat)
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return {splat,map}
}
