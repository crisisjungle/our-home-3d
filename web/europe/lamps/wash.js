// Accumulate diffuse pools in the same 1 m horizontal frame as the IPR data.
// Each texel stores separate gas/electric contributions and the elevation of
// the strongest emitter. The filter in Y keeps the spill off the rooftops.
// There is no live look-up of lighting data, bills or electricity consumption.
import * as T from 'three'
export function wash(prague,locations,restored){
  const width=2560,height=1600
  const pixels=new Uint8Array(width*height*4)
  // Terrain already uses the WebGL2 minimum of 16 fragment samplers.
  // Reuse the single-channel replacement mask's three spare channels.
  const mask=prague.pavingMask.image.getContext('2d').getImageData(0,0,width,height).data
  for(let i=0;i<pixels.length;i+=4)pixels[i]=mask[i]
  // Share the 16 MB texture across both maps. Only rewrite the GBA
  // channels when a visitor switches between the city and its source.
  function paint(sources){
    const maximum=new Uint8Array(width*height)
    for(let i=0;i<pixels.length;i+=4)pixels[i+3]=pixels[i+2]=pixels[i+1]=0
    for(const [x,y,z,k,r] of sources){
      const u=x+1280,v=z+800,end=Math.min(height,Math.ceil(v+r))
      const h=Math.max(1,Math.min(255,Math.round((y+8)*2)))
      for(let j=Math.max(0,Math.floor(v-r));j<end;j++){
        const span=Math.sqrt(Math.max(0,r*r-(j+.5-v)**2))
        for(let i=Math.max(0,Math.floor(u-span));i<Math.min(width,u+span);i++){
          const q=((i+.5-u)**2+(j+.5-v)**2)/(r*r)
          if(q>=1)continue
          const L=Math.round(239*((1-q)**2)/(1+8.8*q))
          const m=(width*j+i)*4
          if(maximum[m>>2]<L){maximum[m>>2]=L;pixels[m+3]=h}
          pixels[m+1+k]=Math.min(255,L+pixels[m+1+k])
        }
      }
    }
  }
  paint(locations)
  const map=new T.DataTexture(pixels,width,height,T.RGBAFormat)
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.name='Praha · MHMP pools';map.needsUpdate=true
  for(const mesh of prague.group.children){
    // Avoid adding a sampler to the fine roof shader. The terrain, bridge
    // pavement, and façades each sample the same radiometric approximation.
    if(!/^Praha · (terrain|wall[0-9]+|survey[0-9]+|deck|edge|cap|footing|archFace[0-9]+)$/.test(mesh.name))continue
    const mat=mesh.material
    const init=mat.onBeforeCompile,cache=mat.customProgramCacheKey()
    mat.customProgramCacheKey=()=>cache+'-street-lights'
    mat.onBeforeCompile=function(s,...a){
      init.call(this,s,...a)
      s.uniforms.replacement.value=map
      s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
        if(pragueNight>.002){
          vec2 uvLamp=(praguePosition.xz+vec2(1280.,800.))/vec2(2560.,1600.);
          vec3 pool=textureLod(replacement,uvLamp,0.).gba;
          float dh=praguePosition.y-pool.b*127.5+8.;
          float fall=(1.-smoothstep(.6,4.9,dh))*smoothstep(-11.,-5.,dh);
          vec3 scatter=pool.r*vec3(.435,.211,.056)+pool.g*vec3(.239,.161,.086);
          outgoingLight+=scatter*fall*pragueNight*(.14+1.23*sqrt(max(vec3(0.),diffuseColor.rgb)));
        }
        #include <opaque_fragment>
      `)
    }
  }
  return {map,setOriginal(original){
    paint(original?locations.concat(restored):locations)
    map.needsUpdate=true
  }}
}
