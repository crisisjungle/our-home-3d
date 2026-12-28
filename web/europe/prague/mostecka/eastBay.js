// First bay of the arcade house, 271/2. P94 and R9 include a post
// in front of the plaster. Register the three unobstructed U0 windows on
// the existing stonework. Coordinates are local thousandths of the wall.
export function eastBay(material,source){
  const standard=material.onBeforeCompile
  material.customProgramCacheKey=()=>'Mostecka · 271/2 · first bay'
  material.onBeforeCompile=shader=>{
    standard(shader)
    shader.uniforms.firstBay={value:source}
    shader.fragmentShader='uniform sampler2D firstBay;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        vec2 panel=vec2(1000.*vMapUv.x,1094.*(1.-vMapUv.y)-94.);
        vec3 local=vec3(panel,1.);
        vec3 t=vec3(dot(local,vec3(.750849428,-.0561597992,1580.16119)),
                    dot(local,vec3(-.199695304,1.08200459,191.446487)),
                    dot(local,vec3(-.000161572964,-.0000813785487,1.)));
        vec2 c=t.xy/t.z;
        vec3 stone=texture2D(firstBay,vec2(c.x/1920.,1.-c.y/1440.)).rgb;
        vec3 base=texture2D(map,vMapUv).rgb;
        // The mortar joint is to the right of the first window and
        // well clear of both fluted edges. Do not stretch the canopy.
        float weight=smoothstep(22.,64.,panel.y)*(1.-smoothstep(824.,851.,panel.y))
                     *(1.-smoothstep(175.,213.,panel.x));
        diffuseColor.rgb*=mix(base,stone*mix(vec3(1.217,1.619,2.777),vec3(.98,1.007,1.236),
                          smoothstep(.019,.113,stone.b-stone.r)),weight);`)
  }
}
