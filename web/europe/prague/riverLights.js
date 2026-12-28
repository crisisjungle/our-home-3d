import * as THREE from 'three'

// Cihelná, 27452 around frame 18. The film supplies bearings, not depths.
// Estimated source position in metres, halo diameter, cool fraction,
// peak reflected power, width at the source and longitudinal roughness.
// Lower rows on the left correspond to the awnings, not streetlamp poles.
const sources=[
  [-37.81,7.532,-207.973,8.79,.91,4.48,.223,.030],
  [-39.80,7.611,-214.359,7.91,.89,1.05,.108,.030],
  [-49.10,7.343,-225.102,2.47,.69,.009,.152,.021],
  [-67.90,4.224,-250.676,1.85,.82,1.082,.17,.029],
  [-67.90,4.205,-252.131,1.74,.82,1.12,.176,.028],
  [-85.,8.246,-267.034,6.61,.072,1.611,.902,.03],
  [-83.17,7.18,-273.84,2.1,.11,.674,.153,.024],
  [-48.3,7.44,-187.46,4.12,.016,1.64,.292,.029],
  [-56.,6.75,-189.54,1.36,.054,.043,.29,.038],
  [-51.5,5.47,-178.2,1.64,.19,.012,.447,.04],
  [-53.41,5.97,-174.49,1.27,.41,.012,.465,.034],
  [-57.61,5.25,-166.32,2.38,.10,.64,.158,.033],
  [-60.53,5.40,-162.51,1.91,.16,.122,.219,.047],
  [-62.83,5.89,-160.63,2.57,.33,.742,.241,.029],
  [-65.15,5.90,-158.73,2.73,.11,.52,.254,.033],
  [-66.26,5.80,-157.82,1.86,.08,.099,.368,.033],
  [-67.49,5.81,-156.81,2.36,.26,.534,.326,.033],
  [-70.09,5.94,-154.69,2.68,.18,.846,.274,.029],
  [-74.75,6.22,-150.58,2.77,.23,.572,.519,.034],
  [-77.74,8.63,-152.91,3.42,.86,.197,1.36,.026],
  [-72.67,8.80,-157.1,3.41,.95,.138,.744,.027],
  [-67.11,8.96,-161.65,3.55,.90,.201,.609,.031],
  [-84.04,8.83,-149.32,3.45,.89,.154,1.056,.031],
]

export const sweepCount=sources.length
export const glintOrigins=new Float32Array(sources.flatMap(([x,y,z,,c])=>[x,y,z,c]))
export const glintLobes=new Float32Array(sources.flatMap(row=>row.slice(5)))

export function bankLights(state) {
  const g=new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.Float32BufferAttribute(sources.flatMap(a=>a.slice(0,3)),3))
  g.setAttribute('radiance',new THREE.Float32BufferAttribute(sources.flatMap(a=>a.slice(3,5)),2))
  const resolution={value:720}
  const material=new THREE.ShaderMaterial({
    transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,
    uniforms:{night:state.night,bankLight:state.bank,screenHeight:resolution},
    vertexShader:`
      uniform float screenHeight;
      uniform vec2 bankLight;
      attribute vec2 radiance;
      varying float cool,fade;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        float scale=.5*screenHeight*projectionMatrix[1][1]/max(.1,-p.z);
        gl_PointSize=clamp(radiance.x*scale,1.,186.);
        fade=smoothstep(2.,10.,-p.z)*(1.-smoothstep(490.,980.,-p.z));
        fade*=mix(.68,1.,bankLight.x);
        cool=radiance.y;
      }
    `,
    fragmentShader:`
      uniform float night;
      varying float cool,fade;
      void main(){
        vec2 q=2.*gl_PointCoord-1.;
        float s=dot(q,q);
        float star=min(min(abs(q.x-q.y),abs(q.x+q.y))*.8,min(abs(q.x),abs(q.y)));
        float flare=.429*exp(-s*11.1-star*62.);
        float power=5.34*exp(-339.*s)+.605*exp(-107.*s)+.082*exp(-6.8*s)+flare;
        gl_FragColor=vec4(mix(vec3(1.,.38,.083),vec3(1.,1.,.91),cool),power*night*fade);
      }
    `,
  })
  const mesh=new THREE.Points(g,material)
  mesh.name='Praha · Hergetova cihelna'
  const viewport=new THREE.Vector4()
  mesh.onBeforeRender=renderer=>{
    renderer.getCurrentViewport(viewport)
    resolution.value=viewport.w
  }
  return mesh
}
