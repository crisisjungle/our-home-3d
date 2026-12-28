// MHMP 2026-06-30, historic gas lighting on Mostecká. The register records
// the lamp base or the wall anchorage. Dimensions come from the photographs.
import * as T from 'three'
import {TAU,frame} from '../vitus/mesh.js'
import {faceAxis as axis,station} from './passage.js'

export const rows=[
 [305,-341.14,-78.61,2],[306,-358.1,-80.94,2],[307,-375.8,-83.62,2],
 [308,-391.51,-87.98,2],[309,-405.99,-92.65,2],[310,-421.87,-97.56,2],
 [311,-436.21,-101.96,2],[312,-451.58,-106.74,2],[313,-466.83,-111.47,2],
 [314,-483.01,-116.45,2],[315,-494.24,-119.77,0],[316,-506.45,-121.9,0],
 [317,-521.65,-124.3,0],[320,-347.22,-90.92,0],[321,-364.82,-93.17,0],
 [322,-374.89,-96.26,0],[323,-407.67,-105.17,0],[324,-440.19,-112.61,2],
 [325,-452.33,-116.21,2],[326,-467.45,-120.63,2],[327,-478.5,-123.85,2],
]
// Separate municipal electricity records. Keep them out of the gas
// register used by the city light field. The lane shows wall lanterns
// in J0, J2 and J30. The six points under the arcades are ceiling mounts.
export const electric=[
  [101210,-383.54,-77.51],[101211,-387.72,-64.91],
  [106281,-535.96,-122.96],[106282,-527.24,-121.72],[106283,-512.47,-119.89],
  [106284,-504.94,-118.86],[106285,-497.62,-117.85],[106286,-490.01,-116.21],
]
const returnFrame=frame([-382.53,-82.72],[-390.35,-59.07])
export function pools(x,z){
  let strength=0
  for(const [,a,c,n] of rows){
    if(Math.abs(x-a)>13)continue
    const d=(x-a)**2+(z-c)**2
    strength+=Math.exp(-d/23)*(n===2?1:.782)
  }
  for(const [,a,c] of electric){
    if(Math.abs(x-a)>9)continue
    strength+=.81*Math.exp(-((x-a)**2+(z-c)**2)/14)
  }
  return Math.min(1,strength)
}

// Brackets project out of the four north elevations. The discrepancy
// between a pole's registered base point and the host wall reflects the
// depth of its anchorage as well as the dates of the two surveys.
const attachments={
  320:[-.131,-90.43],321:[.264,-93.13],322:[.264,-95.78],323:[.284,-104.49],
}
const foot=[
  [-.23,.157],[.033,.157],[.064,.141],[.104,.141],[.123,.126],[.32,.099],
  [.397,.099],[.412,.115],[.458,.118],[.479,.097],[.838,.086],[.864,.101],
  [.925,.101],[.953,.074],[1.063,.066],[1.084,.081],[1.11,.081],[1.139,.061],
  [2.63,.044],[2.652,.062],[2.695,.063],[2.718,.049],[2.817,.082],[2.863,.081],
  [2.893,.071],[3.088,.071],[3.127,.081],[3.153,.054],[3.211,.047],[3.253,0],
]
const collar=[[0,.034],[.069,.038],[.123,.057],[.128,.109],[.171,.114],[.184,.102]]
const crown=[
  [.653,.187],[.667,.231],[.693,.231],[.702,.208],[.779,.082],[.797,.084],
  [.812,.094],[.829,.094],[.846,.06],[.87,.05],[.899,.053],[.927,.027],[.99,0],
]
const scroll=[
  [.07,-.022],[.077,-.237],[.125,-.256],[.165,-.224],[.157,-.194],
  [.123,-.19],[.116,-.209],
]
const tracery=[
  [.075,-.238],[.21,-.183],[.294,-.113],[.394,-.085],[.457,-.023],
  [.41,.003],[.321,-.019],[.296,-.047],[.332,-.073],[.345,-.053],
]
export function lampMaterials(mats){
  mats.iron=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,
    color:0x22302d,metalness:.24,roughness:.61})
  mats.lantern=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,
    color:0xa49881,emissive:0xffd495,emissiveIntensity:.065})
}

export function posts(b,ground){
  const centers=[]
  const lantern=(x,y,z,rot)=>{
    b.lathe('iron',x,y,z,collar,6,1.13,rot)
    b.lathe('lantern',x,y,z,[[.184,.102],[.656,.188]],6,1,rot)
    b.lathe('iron',x,y,z,crown,6,1.09,rot)
    for(let j=0;j<6;j++){
      const u=Math.cos(rot+TAU*j/6),v=Math.sin(rot+TAU*j/6)
      b.line('iron',[x+u*.105,y+.163,z+v*.105],[x+u*.194,y+.673,z+v*.194],.011,4)
    }
    centers.push(x,y+.453,z)
  }
  function bracket(x,y,z,dx,dz){
    const place=(d,h=0)=>[x-d*dz,y+h,z+d*dx]
    b.line('iron',place(.136,-.458),place(.136,.068),.052,7)
    b.line('iron',place(.02),place(.831),.034,6)
    b.rail('iron',[[.15,-.394],[.345,-.226],[.532,-.165],[.766,-.025]].map(p=>place(...p)),.019,6)
    for(const path of [scroll,tracery]){
      b.rail('iron',path.map(([d,h])=>place(.074+d*1.439,h*1.27)),.013,5)
    }
    lantern(...place(.795),Math.atan2(dz,dx))
  }
  for(const [id,x,z,n] of rows){
    const y=ground(x,z)+3.19
    if(id>=315&&id<=317){
      const [ax,,az]=axis(station(x,z),0,.096)
      bracket(ax,y+.282,az,axis.dx,axis.dz)
      continue
    }
    const theta=Math.atan(n?(x<-384?.303:.131):attachments[id][0])
    const dx=Math.cos(theta),dz=Math.sin(theta)
    if(n===0){
      bracket(x,y+.29,attachments[id][1],dx,dz)
      continue
    }
    b.lathe('iron',x,y-3.041,z,foot,10)
    b.line('iron',[x-dx*.589,y,z-dz*.589],[x+dx*.589,y,z+dz*.589],.028)
    for(const side of [-1,1]){
      const place=(d,h=0)=>[x+side*d*dx,y+h,z+side*d*dz]
      b.line('iron',place(.551,-.052),place(.551,.048),.036,6)
      b.line('iron',place(.202,-.174),place(.276,-.024),.014,5)
      for(const path of [scroll,tracery])b.rail('iron',path.map(p=>place(...p)),.013,5)
      lantern(...place(.551),theta)
    }
  }
  for(const [id,x,z] of electric){
    if(id<106000){
      const f=returnFrame
      const u=(x-f.a[0])*f.dx+(z-f.a[1])*f.dz
      const [ax,,az]=f(u,0)
      bracket(ax,ground(x,z)+3.52,az,f.dx,f.dz)
    }else{
      // Globe shape is estimated from a photograph of the facing arcade
      // on this square. Only the surveyed hanging positions are exact.
      const y=ground(x,z)+3.742
      b.line('iron',[x,y+.115,z],[x,15.53,z],.015,5)
      b.lathe('iron',x,y,z,[[.097,.158],[.136,.15],[.164,.087],[.228,.035]],10)
      b.lathe('lantern',x,y,z,[[-.172,0],[-.144,.096],[-.083,.148],[-.009,.174],[.06,.158],[.115,.131]],12)
      centers.push(x,y,z)
    }
  }
  return centers
}

// Atmosphere around each glass mantle. The ironwork remains opaque.
export function halos(centers,night){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(centers,3))
  const power=new Float32Array(centers.length/3)
  power.fill(1,power.length-electric.length)
  geo.setAttribute('electric',new T.BufferAttribute(power,1))
  const size={value:750}
  const material=new T.ShaderMaterial({
    uniforms:{night,size},transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
    attribute float electric;
    uniform float size;
    varying float amount;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      float d=-p.z;
      // Put the glow in front of the glass, still behind any occluder.
      p.xyz*=1.-.228/max(1.,d);
      gl_Position=projectionMatrix*p;
      gl_PointSize=clamp(size*projectionMatrix[1][1]*1.18/max(1.,d),2.,144.);
      float farGlow=mix(smoothstep(110.,232.,d),smoothstep(62.,136.,d),electric);
      amount=smoothstep(1.,3.,d)*(1.-farGlow);
    }`,
    fragmentShader:`
    varying float amount;
    uniform float night;
    void main(){
      vec2 q=gl_PointCoord*2.-1.;
      float s=dot(q,q);
      float a=.195*exp(-4.95*s)+.38*exp(-34.*s)+.61*exp(-120.*s);
      gl_FragColor=vec4(1.,.655,.285,a*night*amount);
    }`,
  })
  const pts=new T.Points(geo,material)
  pts.name='Praha · Mostecká · lamp glass'
  pts.onBeforeRender=renderer=>{size.value=renderer.domElement.height}
  return pts
}
