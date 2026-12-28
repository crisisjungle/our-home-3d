import * as T from 'three'
import {random} from '../outside-art.js'

// Preintegrate the coverage of fine blades across curved understory
// strips. At 40 m a blade projects to a fraction of a pixel. Taking its
// projected area through the mip chain avoids a field of white sparkles.
// All maps are premultiplied by coverage, stored in the red channel.
export function sedgeCoverage(){
  const W=256,H=192,variants=4,bank=W*H
  const rgb=new Uint8Array(4*bank*variants)
  const rnd=random(894117)
  for(let v=0;v<variants;v++){
    for(let k=0;k<259;k++){
      const x0=W*(.124+.752*rnd())
      const radius=Math.abs(x0/W-.5)*2
      const seed=rnd()<.079
      const tint=.07+.92*rnd()
      const stem=(seed?.671+.28*rnd():.243+.587*rnd())*(1.-.46*radius**2)
      const dx=(x0-W*.5)*.218+(rnd()-.5)*74
      const bend=rnd()*23-11.5
      const w=seed?.311:.23+.783*rnd()
      const reach=stem*H
      for(let j=0;j<reach;j++){
        const h=j/reach,fall=1-h
        const cx=x0+dx*h*h+bend*h
        const husk=seed&&h>.865?Math.sin((h-.865)*23.27):0
        const width=w*Math.min(1,1.91*fall)+husk*(1.37+1.14*rnd())
        const lit=tint*(.721+.279*h)
        for(let i=Math.max(1,Math.floor(cx-width));i<=Math.min(W-2,Math.ceil(cx+width));i++){
          const a=Math.max(0,Math.min(1,width+.47-Math.abs(i-cx)))
          if(a===0)continue
          const p=(v*bank+j*W+i)*4
          rgb[p]=Math.round(255*a+(1-a)*rgb[p])
          rgb[p+1]=Math.round(255*a*lit+(1-a)*rgb[p+1])
          rgb[p+2]=Math.round(255*a*husk+(1-a)*rgb[p+2])
          rgb[p+3]=255
        }
      }
    }
  }
  const tex=new T.DataTexture(rgb,W,H*variants)
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
  tex.generateMipmaps=true;tex.anisotropy=4
  tex.needsUpdate=true
  return tex
}
