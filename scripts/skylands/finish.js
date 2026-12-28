// Film response of the existing model. All substitutions are scoped to
// these materials in this renderer, including the gallery close-ups.
function inject(mat,before,code){
 if(!mat.fragmentShader.includes(before))throw Error('Shader changed at '+before)
 mat.fragmentShader=mat.fragmentShader.replace(before,code+before)
}
export function filmStock(ship){
 const hull=ship.group.getObjectByName('栖风小屋 · 木构外墙、屋檐与门廊').material
 const depth={value:0}
 hull.uniforms.fogAmount=depth
 inject(hull,'uniform vec2 veil;', 'uniform float fogAmount;\n')
 inject(hull,'vec3 fog=mix',`
   // Warm bounce from the low horizon and light leaking out of the bays.
   vec3 amb=vec3(1.,.63,.32)*(.23+.15*dusk)*(1.-shadow*.67);
   c+=vCol*amb*(.56+.44*sky)*(1.-step(7.5,kind));
   vec3 edge=vec3(1.,.72,.34)*rim*smoothstep(-.56,.72,dot(sun,n));
   c+=edge*.31;
   if(kind==8.||kind==3.)c*=vec3(1.37,1.09,.94)*(.985+.245*dusk);
   if(kind==4.)c=vec3(5.6,2.95,1.14);
   float lantern=length(p-vec3(-2.618,1.57,-6.17));
   c+=vec3(1.08,.469,.116)*exp(-lantern*3.2);
   c*=mix(1.,.74,fogAmount);
   c+=vec3(.043,.048,.088)*fogAmount;
   `)
 return depth
}
