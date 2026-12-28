// Baked diffuse access from the square and the courtyard. The two openings
// differ in width, sky exposure and distance to the sunlit paving. Never
// apply these factors to the gable, windows or adjoining IPR buildings.
const clamp=x=>Math.max(0,Math.min(1,x))
const smooth=(a,b,x)=>{
  const u=clamp((x-a)/(b-a))
  return u*u*(3-2*u)
}
export function shadePassage(b){
  for(const {map,vertices:p,colors:c}of b.batches.values()){
    for(let i=0;i<p.length;i+=3){
      const x=p[i],y=p[i+1],z=p[i+2]
      if(y>12.697||x< -32.81)continue
      const height=y-7.71-(x+29.817)*.01579
      const low=1-smooth(.046,.613,height)
      let light=1,warmth=0
      if(x>=-25.331&&x< -6.622){
        const a=Math.max(0,x+25.147),d=Math.max(0,-6.735-x)
        const axis=-.177-(x+25.103)*.03555
        const az=Math.abs(z-axis)
        const floor=height<.136,wall=map==='stone'
        const left=1/(1+(a/2.913)**2)
        const right=1/(1+(d/2.691)**2)
        light=.061+.395*left+.764*right
        light*=1-(.279+.186*low)*smooth(.657,1.257,az)*(floor?1:.487)
        light*=1-.225*smooth(1.942,3.133,height)
        if(!floor&&wall)light*=1-.219*low
        if(floor)light*=1.217
        warmth=.89-.63*clamp(light)
      }else if(x< -25.331){
        const t=smooth(-30.314,-25.119,x)
        light=1-.541*t
        if(height<.25)light*=1-.163*smooth(-32.209,-29.651,x)
        if(Math.abs(z+.143)>1.061)light*=1-.361*t
        warmth=.29*t
      }else{
        const distance=Math.min(z+2.212+.069*(x+6.716),2.519-z)
        if(height<.473)light*=.663+.392*smooth(.013,1.39,distance)
        if(x< -3.58)light*=.767+.231*smooth(-6.659,-3.52,x)
        if(y<8.68&&x> -1.18)light*=.834
      }
      c[i]*=light*(1+.171*warmth)
      c[i+1]*=light
      c[i+2]*=light*(1-.279*warmth)
    }
  }
}

export function plaster(group){
  for(const o of group.children){
    const m=o.material
    if(!m?.name.endsWith(' · stone'))continue
    const fallback=m.onBeforeCompile
    m.onBeforeCompile=(shader,renderer)=>{
      fallback.call(m,shader,renderer)
      shader.vertexShader='varying float vVault;\n'+shader.vertexShader
        .replace('#include <color_vertex>',`#include <color_vertex>
          float covered = smoothstep(-25.6,-24.9,position.x) * (1.-smoothstep(-6.86,-6.50,position.x));
          float court = smoothstep(-6.90,-6.44,position.x)*smoothstep(1.8,2.3,abs(position.z));
          vVault = (covered*.928+court*.66)*smoothstep(7.81,8.43,position.y);`)
      shader.fragmentShader='varying float vVault;\n'+shader.fragmentShader
        .replace('#include <map_fragment>','vec3 flatPlaster=diffuseColor.rgb;\n#include <map_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,flatPlaster,vVault);')
    }
    m.customProgramCacheKey=()=> 'tyn-passage-plaster'
  }
}
