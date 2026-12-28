// The sheltered water behind the eastern embankment is a little above
// the fjord. Its edge follows the actual one-metre bed triangles. Only
// triangles touched by the measured basin are sent to this water pass.
import * as T from 'three'
import {shared} from './light.js'
import {lagoonLevel as level} from './saebol-lagoon.js'

function poolGeometry(grid){
  const {e,n,nx,ny,step,heights}=grid
  const p=[],depth=[],map=new Int32Array(heights.length).fill(-1),wet=new Uint8Array(heights.length)
  const ix=[]
  for(let k=0;k<wet.length;k++){
    if(heights[k]<level&&grid.wet(e+k%nx*step,n-Math.floor(k/nx)*step))wet[k]=1
  }
  function point(k){
    if(map[k]!==-1)return map[k]
    map[k]=p.length/3
    p.push(-e-k%nx*step,level,n-Math.floor(k/nx)*step)
    depth.push(level-heights[k])
    return map[k]
  }
  function face(a,b,c){
    if(wet[a]||wet[b]||wet[c])ix.push(point(a),point(b),point(c))
  }
  for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){
    const k=j*nx+i
    face(k,k+nx,k+1)
    face(k+1,k+nx,k+nx+1)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geometry.setAttribute('sounding',new T.Float32BufferAttribute(depth,1))
  geometry.setIndex(ix)
  geometry.computeBoundingBox()
  return geometry
}

const vertex=`
  attribute float sounding;
  varying vec3 p;
  varying float depthAt;
  void main(){
    p=position;
    depthAt=sounding;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`
const fragment=shared+`
  varying float depthAt;
  uniform sampler2D mirror,waves;
  uniform mat4 mirrorView;
  uniform float amount;
  void main(){
    vec3 ray=p-cameraPosition;
    float dist=length(ray);
    ray/=dist;
    vec2 q=mat2(.873,.487,-.487,.873)*p.xz;
    float damp=smoothstep(.0,.203,depthAt);
    vec2 surf=texture2D(waves,(q+seconds*vec2(.29,.047))*vec2(.104,.195)).rg-.5;
    vec2 chop=texture2D(waves,(q.yx-seconds*vec2(.019,.153))*.321).rg-.5;
    float gust=noise(q*.113-vec2(.158,.077)*seconds);
    float near=1.-smoothstep(56.,167.,dist);
    vec2 wind= (.165*surf+.121*chop.yx)*(.68+.55*gust)*(.61+.39*damp);
    vec3 nor=normalize(vec3(wind.x,1.,wind.y));
    vec3 ref=reflect(ray,nor);
    float cosV=clamp(-dot(ray,nor),.0,1.);
    float fresnel=.035+.82*pow(1.-cosV,4.15);
    vec3 sky=mist(ref)*vec3(.49,.584,.687)*(.26+.74*smoothstep(-.01,.17,ref.y));
    if(amount>.001){
      vec4 uv=mirrorView*vec4(p,1.);
      vec2 tap=uv.xy*.5/max(.04,uv.w)+.5+vec2(.087,.197)*wind;
      vec2 room=min(tap,1.-tap);
      float edge=smoothstep(.001,.042,min(room.x,room.y));
      vec3 pic=texture2D(mirror,clamp(tap,.001,.999)).rgb;
      sky=mix(sky,min(pic,vec3(2.4)),amount*edge*step(.02,uv.w));
    }
    vec2 floorUV=q+wind*.31*sqrt(damp);
    float mud=noise(floorUV*9.43)+.48*noise(floorUV*64.)-.74;
    float grit=noise(floorUV*117.7);
    float stripes=.68+.47*noise(q*1.2)+.21*noise(q*vec2(1.3,17.6));
    vec3 gravel=mix(vec3(.036,.023,.012),vec3(.088,.064,.039),grit)*(.93+.63*mud);
    vec3 bed=mix(gravel,vec3(.009,.033,.046)*stripes,damp);
    vec3 silt=surface(bed,nor,.84);
    float sparkle=pow(max(.0,dot(sunDir,ref)),392.);
    vec3 col=mix(silt,sky,fresnel*(.48+.52*damp));
    col+=vec3(.83,.85,.89)*sparkle*lightMix.x*(.33+.67*near);
    col*=.78+.22*smoothstep(.0,.032,depthAt);
    gl_FragColor=vec4(air(col,ray,dist),1.);
    #include <colorspace_fragment>
  }
`

export function roadsideWater(scene,uniforms,waves,grid){
  const geometry=poolGeometry(grid)
  const rt=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:true})
  const matrix=new T.Matrix4(),weight={value:0}
  const material=new T.ShaderMaterial({
    uniforms:{...uniforms,mirror:{value:rt.texture},mirrorView:{value:matrix},amount:weight,waves:{value:waves}},
    vertexShader:vertex,fragmentShader:fragment
  })
  const mesh=new T.Mesh(geometry,material)
  mesh.name='54 号公路 · 堤后浅水'
  mesh.userData.prepareArrival=true
  scene.add(mesh)
  const bounds=geometry.boundingBox.clone().expandByScalar(.24)
  return {rt,matrix,weight,h:level,bounds,mesh,near:38,far:104}
}
