// Register photographs of the Charles Bridge stonework at its measured scale.
// The 2023 mesh sets the local spandrel colour and individual weather marks.
// The closer photographs resolve joints and voussoirs below aerial resolution.
export function stoneMap(key, textures) {
  if (key.startsWith('archFace')) return textures[key.replace('archFace','wall')]
  const name = ({ footing:'column', archRim:'wedge', vault:'pierStone', drip:'parapet', plinth:'column', cutwater:'pierStone' })[key]
  return name && textures[name]
}

export function applyStone(shader, key, textures) {
  let source
  if (key.startsWith('archFace')) {
    shader.uniforms.spanMasonry = {value:textures.span}
    shader.uniforms.railMasonry = {value:textures.parapet}
    shader.fragmentShader = 'uniform sampler2D spanMasonry, railMasonry;\n' + shader.fragmentShader
    source = `
      vec3 reference = texture2D(map,vMapUv).rgb;
      float station = dot(praguePosition.xz, vec2(.981,.193));
      float level = praguePosition.y;
      float x = praguePosition.x;
      float grade = mix(8.8,12.0,smoothstep(-309.,-235.,x));
      grade = mix(grade,13.02,smoothstep(-239.,-169.,x));
      grade = mix(grade,11.34,smoothstep(111.,145.,x));
      float drop = grade+1.10-level;
      vec2 uv = vec2(station*.087,drop*.242);
      vec3 ashlar = texture2D(spanMasonry,uv).rgb;
      vec3 blocks = texture2D(railMasonry,vec2(station/2.33,drop/1.1)).rgb;
      vec3 stone = mix(blocks*1.08,ashlar,smoothstep(.88,1.11,drop));
      // Limit extreme shadows where the oblique acquisition sees only
      // the river. Preserve the actual warm and cool sides of the bridge.
      vec3 base = clamp(reference,vec3(.015),vec3(.53));
      float l = dot(base,vec3(.21,.72,.07));
      vec3 colour = mix(base,stone*clamp(.43+1.95*l,.50,1.52),.74+.24*(1.-smoothstep(.65,1.5,drop)));
      float edge = 1.-smoothstep(.12,.32,drop);
      colour *= 1.0 - edge*.32;
      diffuseColor.rgb *= colour;
    `
  } else if (key==='cutwater') {
    shader.uniforms.pierHood = {value:textures.hood}
    shader.fragmentShader = 'uniform sampler2D pierHood;\n' + shader.fragmentShader
    source = `
      vec2 m = vec2(vMapUv.x*800./5.98, 1.0-(vMapUv.y*32.-9.)/3.74);
      vec3 granite = texture2D(map,m).rgb;
      vec3 cap = texture2D(pierHood,praguePosition.xz/5.63).rgb;
      vec3 N = normalize(cross(dFdx(praguePosition),dFdy(praguePosition)));
      vec3 stone = mix(granite,cap,smoothstep(.21,.49,abs(N.y)));
      stone *= mix(.30,.97,smoothstep(.02,1.37,praguePosition.y));
      diffuseColor.rgb *= stone;
    `
  } else if (key==='vault') {
    source = `
      vec3 stone = texture2D(map,vMapUv*vec2(5.2,2.72)).rgb;
      float shade = .13+.56*pow(abs(vMapUv.y*2.-1.),2.);
      diffuseColor.rgb *= stone*shade;
    `
  } else if (key==='footing') {
    source = `
      vec3 stone = texture2D(map,vMapUv*vec2(64./2.84,5./2.72)).rgb;
      diffuseColor.rgb *= stone*mix(.45,1.0,smoothstep(.10,1.03,praguePosition.y));
    `
  } else if (key==='plinth') {
    source = `
      vec2 t = vMapUv*vec2(13./2.18,12./3.65);
      diffuseColor.rgb *= texture2D(map,t).rgb*.94;
    `
  } else if (key==='drip') {
    source = `
      vec3 stone = texture2D(map,vec2(vMapUv.x*512./2.33,vMapUv.y*.21)).rgb;
      diffuseColor.rgb *= stone * (1.15-.32*vMapUv.y);
    `
  }
  if (source) shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>',source)
}
