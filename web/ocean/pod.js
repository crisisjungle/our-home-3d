import * as T from 'three'

const {sin,cos,PI,exp}=Math
const tau=PI*2
const ramp=T.MathUtils.smoothstep

// Each station describes a closed cross section. Interpolate between stations
// with a cubic spline so the tail stock can taper independently of the back.
function loft(rows,subdivisions=5){
  const sections=[]
  for(let i=0;i<rows.length-1;i++)for(let j=0;j<subdivisions;j++){
    const t=j/subdivisions
    sections.push(rows[i].map((b,k)=>{
      const a=rows[Math.max(0,i-1)][k],c=rows[i+1][k],d=rows[Math.min(i+2,rows.length-1)][k]
      return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
    }))
  }
  return [...sections,rows.at(-1)]
}
function shapes(){
  const xyz=[],colors=[],indices=[]
  function sweep(rows,n,vertex){
    const base=xyz.length/3
    rows.forEach((section,i)=>{
      for(let j=0;j<n;j++){
        const [x,y,z,r,g,b]=vertex(section,j*tau/n)
        xyz.push(x,y,z)
        colors.push(r,g,b)
        if(i){
          const a=base+i*n+j, b=base+i*n+(j+1)%n
          indices.push(a-n,a,b,b,b-n,a-n)
        }
      }
    })
  }
  function geometry(){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    return geo
  }
  return {sweep,geometry}
}

// [span, rear, leading edge, thickness, height] in adult mesh coordinates.
// The player sheds water directly from these same foils.
export const flukeRows=[[0,-7.42,-6.33,.16,0],[.32,-7.81,-6.2,.21,-.05],[.8,-7.86,-6.25,.18,-.1],
  [1.53,-7.91,-6.47,.14,-.11],[2.3,-8.01,-7,.1,-.02],[2.86,-8.14,-7.76,.047,.12],
  [3,-8.23,-8.23,0,.21]]
export const pectoralRows=[[.86,.9,2.09,.19,-.46],[1.41,.78,2.12,.26,-.65],[1.87,.58,1.88,.21,-.96],
  [2.55,.16,1.41,.18,-1.39],[3.17,-.46,1,.155,-1.7],[3.8,-.97,.44,.116,-1.93],
  [4.31,-1.43,-.32,.086,-2.06],[4.73,-1.84,-1.25,.04,-2.09],[4.98,-2.14,-2.14,0,-2.02]]

// The CPU counterpart to the two local deformations in the vertex shader.
// Used at a few attachment points only. The body stays in GPU memory.
export function finPoint(out,x,y,z,time,swim){
  const t=Math.max(0,.13-x*.135),angle=time*1.13-t*2.55-.77
  const beat=1.52*swim.x*sin(angle)+1.31*swim.y
  const slope=-.135*(2*t*beat-t*t*1.52*swim.x*2.55*cos(angle))
  const fin=x>=-3?ramp(Math.abs(z),1.25,5):0
  return out.set(x-y*slope+fin*swim.z*.69,
    y+t*t*beat+fin*(.58*sin(time*.8+z*.15-1)+1.66*swim.z),z)
}

// The mirrored silhouette and the lit skin use the same deformed mesh.
export const whaleMotion=`
  uniform float oceanTime;
  uniform vec4 flukes;
  float stroke(float x){
    float t=max(0.,.13-x*.135);
    return t*t*(1.52*flukes.x*sin(oceanTime*1.13-t*2.55-.77)+1.31*flukes.y);
  }
  float bend(float x){return (stroke(x+.01)-stroke(x-.01))*50.;}
  vec3 swimPoint(vec3 p,float slope){
    vec3 v=p+vec3(-p.y*slope,stroke(p.x),0.);
    // The long pectorals unfold over the crest, then tuck at reentry.
    float fin=smoothstep(1.25,5.,abs(p.z))*step(-3.,p.x);
    v.y+=fin*(.58*sin(oceanTime*.8+p.z*.15-1.)+1.66*flukes.z);
    v.x+=fin*flukes.z*.69;
    return v;
  }
`

export function humpback(clock,swim={value:new T.Vector4(1,0,0,0)}){
  const {sweep,geometry}=shapes()
  // Local +X is forward. Dorsal and ventral heights meet at the lip line.
  const body=loft([
    [-7.35,0,0,0,0],[-6.9,.27,.21,-.23,0],[-6.2,.24,.31,-.31,0],
    [-5.2,.29,.46,-.45,0],[-4.1,.46,.68,-.61,.01],[-3.1,.68,.89,-.79,.03],
    [-1.7,.98,1.13,-1.08,.04],[0,1.22,1.3,-1.39,.03],[1.6,1.34,1.35,-1.49,-.04],
    [2.7,1.33,1.29,-1.41,-.16],[3.6,1.24,1.18,-1.31,-.30],
    [4.6,1.12,.97,-1.16,-.22],[5.9,.96,.76,-.92,.03],
    [6.9,.7,.64,-.7,.19],[7.49,.38,.58,-.41,.26],[7.7,.18,.47,-.21,.28],[7.77,0,.29,.29,.29]
  ])
  function surface([x,w,top,bottom,lip],a){
    const s=sin(a),c=cos(a),head=ramp(x,2.9,4.6)
    const crease=head*exp(-s*s*650)
    const pleats=ramp(x,-.9,1.9)*(1-ramp(s,-.55,-.08))*(1-ramp(x,7.2,7.7))
    const fold=pleats*(.5+.5*cos(a*68))**3
    const z=w*c*(1-.055*crease-.012*fold+.061*head*exp(-((s+.19)**2)*55))
    const y=lip+(s>0?top-lip:lip-bottom)*s*(1-.013*fold)
    const white=(1-ramp(s+.055*sin(x*4+c*3)+.04*cos(x*7),-.83,-.37))*ramp(x,-3,1)*(1-ramp(x,6.4,7.7))
    const tone=(1-.88*crease)*(1-fold*.64)
    return [x,y,z,(.019+.39*white)*tone,(.043+.49*white)*tone,(.066+.51*white)*tone]
  }
  sweep(body,144,surface)
  // Small swept dorsal fin, rooted on a broad hump.
  sweep(loft([[.59,-3.25,1,.26],[.83,-3.06,.91,.16],[1.05,-3,.56,.1],
    [1.21,-3.12,.26,.075],[1.41,-3.33,.16,.049],[1.48,-3.55,0,0]]),24,
    ([y,x,w,h],a)=>[x+w*cos(a),y,h*sin(a),.022,.042,.058])
  function oval(x,y,z,w,h,d,l){
    sweep(Array.from({length:9},(_,i)=>i*PI/8),12,(v,a)=>
      [x+w*cos(v),y+h*sin(v)*sin(a),z+d*sin(v)*cos(a),l*.74,l*.94,l])
  }
  for(const side of [-1,1]){
    // Flukes with central notch, serrated trailing edge and curled tips.
    sweep(loft(flukeRows),32,([z,rear,front,h,y],a)=>{
      const u=.5+.5*cos(a),s=sin(a)
      const x=rear+(front-rear)*u+.032*sin(z*31)*(1-u)
      const l=.04+.5*ramp(-s,.21,.7)*ramp(z,.28,.62)*(1-ramp(z,2.45,2.89))
      return [x,y+h*s,side*z,l*.63,l*.89,l]
    })
    // The knobbly leading edges belong to the foil geometry itself.
    sweep(loft(pectoralRows,9),32,([z,rear,front,h,y],a)=>{
        const u=.5+.5*cos(a),s=sin(a)
        const knob=(.5+.5*cos(z*18))**2*ramp(z,1.35,2.2)*(1-ramp(z,4.34,4.9))
        const x=rear+(front-rear)*u+.109*knob*u**3
        const l=.053+.63*ramp(z-.37*s+.15*sin(5*x+z),1.4,2.55)*(1-.7*knob*u**3)
        return [x,y+h*s+1.26*h*(u-.5),side*z,l*.72,l*.95,l]
      })
    oval(3.31,-.18,side*1.26,.29,.147,.082,.037)
    oval(3.35,-.18,side*1.32,.109,.102,.056,.005)
    oval(3.38,-.155,side*1.372,.021,.017,.011,.68)
    oval(4.06,1.08,side*.11,.215,.046,.07,.007)
    // Derive the tubercles from the same profile, inset so only the caps show.
    for(const x of [4.44,5.07,5.64,6.29,6.87,7.3,7.56]){
      const section=body.find(row=>row[0]>=x)
      const size=.071+.021*cos(17*x)
      for(const a of [1.39,.56,-.27]){
        const [,y,z]=surface(section,a)
        oval(section[0],y-size*.43*sin(a),side*(z-size*.43*cos(a)),size*1.45,size,size,a<0?.106:.069)
      }
    }
  }
  const material=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x39515c,shininess:31})
  material.onBeforeCompile=shader=>{
    shader.uniforms.oceanTime=clock
    shader.uniforms.flukes=swim
    shader.vertexShader=whaleMotion+'varying vec3 skin;\n'+shader.vertexShader.replace('#include <beginnormal_vertex>',`
      #include <beginnormal_vertex>
      float slope=bend(position.x);
      objectNormal.x-=slope*objectNormal.y;
    `).replace('#include <begin_vertex>',`
      #include <begin_vertex>
      skin=position;
      transformed=swimPoint(position,slope);
    `)
    shader.fragmentShader=`
      varying vec3 skin;
      uniform float oceanTime;
      uniform vec4 flukes;
      float spots(vec3 p){
        p=fract(p*.1031);
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      float mottles(vec3 p){
        vec3 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(mix(spots(i),spots(i+vec3(1,0,0)),f.x),
          mix(spots(i+vec3(0,1,0)),spots(i+vec3(1,1,0)),f.x),f.y),
          mix(mix(spots(i+vec3(0,0,1)),spots(i+vec3(1,0,1)),f.x),
          mix(spots(i+vec3(0,1,1)),spots(i+vec3(1,1,1)),f.x),f.y),f.z);
      }
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float grain=mottles(skin*35.);
      float noiseSum=.54*mottles(skin*3.)+.31*mottles(skin*11.)+.15*grain;
      diffuseColor.rgb*=.51+noiseSum;
      diffuseColor.rgb+=smoothstep(.69,.87,noiseSum)*.26;
      diffuseColor.rgb+=smoothstep(.83,.98,mottles(skin*vec3(1.1,64.,35.)))*.06;
      float ripple=mottles(skin*vec3(.8,1.,1.4)+vec3(oceanTime*.29,0.,0.));
      diffuseColor.rgb*=1.+.79*exp(-abs(ripple-.56)*22.)*smoothstep(-.6,.6,skin.y)*(1.-flukes.w);
    `).replace('#include <opaque_fragment>',`
      // A thin film on exposed skin picks up the bright sky at glancing
      // angles. Keep the pale pleats visible on the underside.
      float edge=1.-abs(dot(normal,normalize(vViewPosition)));
      outgoingLight+=flukes.w*vec3(.22,.35,.43)*edge*edge*(.64+.57*grain);
      #include <opaque_fragment>
    `)
  }
  const mesh=new T.Mesh(geometry(),material)
  mesh.pose={clock,swim}
  return mesh
}

function shoal(clock){
  const {sweep,geometry}=shapes()
  sweep([[-.38,.011],[-.23,.054],[.05,.112],[.22,.097],[.35,.049],[.42,0]],10,
    ([x,w],a)=>{
      const y=sin(a),l=.95-.5*y
      return [x,w*y,w*.47*cos(a),l*.66,l*.93,l]
    })
  for(const s of [-1,1]){
    sweep([[0,-.36,.04],[.07,-.43,.047],[.15,-.55,0]],6,
      ([y,x,w],a)=>[x+w*cos(a),s*y,w*.18*sin(a),.13,.31,.42])
  }
  sweep([[.08,-.06,.08],[.125,-.09,.034],[.17,-.14,0]],6,
    ([y,x,w],a)=>[x+w*cos(a),y,w*.12*sin(a),.13,.31,.42])
  for(const side of [-1,1]){
    sweep([[.238,.002],[.261,.023],[.284,0]],7,([x,r],a)=>
      [x,.022+r*sin(a),side*(.035+r*.46*cos(a)),.003,.011,.014])
  }
  const material=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0xffffff,emissive:0x102032,shininess:11})
  material.onBeforeCompile=shader=>{
    shader.uniforms.oceanTime=clock
    shader.vertexShader='uniform float oceanTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 anchor=instanceMatrix[3].xyz;
      float phase=dot(anchor,vec3(4.1,2.7,7.));
      transformed.z+=.17*max(.0,.18-position.x)*sin(oceanTime*10.+phase+position.x*5.);
      // Local heading follows the broad turn of the school. Nearby
      // individuals share the same wave with a small phase lag.
      float turn=oceanTime*.71+anchor.x*.32+phase*.026;
      transformed.z+=.88*sin(turn)+.36*position.x*cos(turn);
      transformed.y+=.44*cos(turn*.81)+.18*sin(oceanTime*1.6+phase);
    `)
  }
  const fish=new T.InstancedMesh(geometry(),material,410)
  const pose=new T.Object3D()
  let seed=374
  function rnd(){seed=(48271*seed)%2147483647;return seed/2147483647}
  for(let i=0;i<fish.count;i++){
    const x=(rnd()-.5)*35,cluster=i<250
    const phase=x*.25
    pose.position.set(x,(rnd()+rnd()-1)*3+sin(phase)*1.7+(cluster?-5:4),
      (rnd()+rnd()-1)*4+cos(phase)*1.8+(cluster?6:-9))
    pose.rotation.set(rnd()-.5,.45*sin(phase)+.38*(rnd()-.5),.4*cos(phase)+.26*(rnd()-.5),'YZX')
    pose.scale.setScalar(.31+rnd()*.41)
    pose.updateMatrix()
    fish.setMatrixAt(i,pose.matrix)
  }
  return fish
}
export function createPod(scene){
  const clock={value:0}
  const whale=humpback(clock),fish=shoal(clock)
  scene.add(whale,fish)
  return (time,camera)=>{
    whale.visible=fish.visible=camera.position.y>-85
    if(!whale.visible)return
    clock.value=time
    const a=.056*time-.064
    whale.position.set(21*sin(a),-11+1.45*sin(.13*time),-24+20*cos(a))
    whale.rotation.set(.15*sin(.62*time+.84)+.10,a,.12*cos(.13*time)+.04*sin(1.13*time),'YZX')
    const b=.044*time-.14
    fish.position.set(24*sin(b),-11,-28+24*cos(b))
    fish.rotation.y=b
  }
}
