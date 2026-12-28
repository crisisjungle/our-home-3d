// Assign the 'acqua' texture to the basin (V<10) and spouts (V>10).
// Pass the assembled site through this helper before first render.
// Time in seconds, identical to the outside lighting clock.
export function movingWater(site){
  const water=site.group.children.find(o=>o.name.endsWith(' · acqua')).material
  const base=water.onBeforeCompile,time={value:0}
  water.onBeforeCompile=shader=>{
    base(shader)
    shader.uniforms.uAcqua=time
    shader.fragmentShader='uniform float uAcqua;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 p=vMapUv;
      // Jet coordinates are offset beyond the range of the pool.
      bool falling=p.y>=10.0;
      vec2 ripple=p+vec2(sin(p.y*8.5+uAcqua*.96),cos(p.x*11.-uAcqua*1.7))*.034;
      vec3 lake=texture2D(map,ripple).rgb;
      float t=p.y-uAcqua*2.6;
      float w=p.x+.004*sin(t*27.4+p.x*41.);
      float flow=sin(w*183.+2.7*t)*sin(t*63.+7.*w)+.67*cos(w*361.+t*20.7);
      float spray=.31+.6*smoothstep(.17,1.34,flow);
      vec3 river=mix(vec3(.042,.085,.12),vec3(.91,.951,1.),spray);
      diffuseColor.rgb*=falling?river:(lake*.76+vec3(.019,.041,.076));
    `)
  }
  return {...site,update(t,night,camera){
    time.value=t
    site.update(t,night,camera)
  }}
}
