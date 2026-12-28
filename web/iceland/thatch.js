import * as T from 'three'
import {shared} from './light.js'
import {yardLight} from './yard.js'

// Low grass growing through last season's lodged stems. Each instance is
// rooted in the finished grade. Curved sprays bend out over their own slope
// and separate towards the tips, even when seen from directly overhead.
const vertex=`
  attribute vec4 root,lay,bank;
  varying vec3 p,N;
  varying vec2 strand;
  varying vec4 shade;
  uniform float seconds;
  void main(){
    float d=distance(root.xyz,cameraPosition);
    #ifdef RISE
      float keep=1.-smoothstep(92.,134.,d);
    #elif defined(HAY)
      float keep=1.-smoothstep(18.,43.,d);
    #else
      float keep=1.-smoothstep(32.,66.,d);
    #endif
    if(keep<.018){
      gl_Position=vec4(0.,0.,2.,1.);
      return;
    }
    float u=position.x,t=position.y,id=position.z;
    float seed=fract(3.74*bank.w+.316*id);
    float phi=lay.x+id*(.83+.571*bank.w)+.351*(seed-.5);
    #ifndef HAY
      phi+=3.44*(seed-.5);
    #endif
    vec2 axis=vec2(cos(phi),sin(phi)),across=vec2(-axis.y,axis.x);
    // The low leaves arch back down. Some of the younger growth
    // stands upright, particularly on the grazed side of the fence.
    float press=clamp(.53*lay.y-.13+.32*seed,.0,1.);
    float arc=mix(1.24,3.36,press);
    float reach=mix(1.04,.096,press);
    float growth=t*(arc*(1.-t)+reach);
    float width=bank.z*(.843+.32*seed);
    float tall=root.w*(.773+.423*seed)*(1.-.931*u*u);
    float lift=growth*tall;
    float run=lay.y*tall*t*(.41+.864*t);
    float splay=.78*seed-.417;
    float twist=u*(.39+.44*bank.w)*sin(4.751*t+1.77*id);
    lift*=1.+.637*splay*u+.196*twist;
    float gust=sin(.816*root.x-.97*root.z+1.93*seconds);
    vec2 delta=axis*(run+width*(.43*u*u+.138*id));
    delta+=across*(u*width*(.827+.746*t)+.031*id+t*tall*(twist+splay*t));
    delta+=vec2(-.043,.036)*tall*t*t*gust;
    p=root.xyz+vec3(delta.x,clamp(dot(bank.xy,delta),-.182,.182)+lift-.034,delta.y);
    vec2 tilt=axis*(.349+.317*t)+across*.871*u-bank.xy;
    N=normalize(vec3(tilt.x,.987,tilt.y));
    strand=vec2(u+.5,(floor(fract(seed+bank.w)*4.)+.023+.954*t)*.25);
    shade=vec4(growth,lay.z,lay.w*(.84+.33*seed),keep);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`
const fragment=shared+yardLight+`
  uniform sampler2D sedge;
  uniform vec3 craft;
  uniform float flying;
  varying vec4 shade;
  varying vec2 strand;
  void main(){
    // Share the creek meadow's coverage atlas. Its colours are stored
    // premultiplied, so a fine blade stays pale as its LOD changes.
    vec3 q=texture2D(sedge,strand,-.39).rgb;
    // A second, narrower set of strands fills the gaps in the closest
    // curls. Stagger the atlas rows and differentiate before wrapping.
    float v=strand.y*4.;
    vec2 at=vec2(strand.x*2.238+.111*fract(v),(.184+.809*fract(v)+mod(floor(v)+1.,4.))*.25);
    vec3 fine=textureGrad(sedge,vec2(fract(at.x),at.y),dFdx(at),dFdy(at)).rgb;
    vec3 split=q*(.191+.716*fine.r)+.341*fine*(1.-.329*q.r);
    #ifdef HAY
      q=split;
    #else
      q=mix(q,split,.471);
    #endif
    float margin=smoothstep(.017,.219,.5-abs(strand.x-.5));
    float tip=smoothstep(.211,.979,shade.x);
    float alpha=shade.w*margin*smoothstep(.057,.93,q.r)*smoothstep(.0,.17,shade.x);
    #ifdef HAY
      alpha*=.533+.411*smoothstep(.621,2.796,distance(cameraPosition,p));
    #else
      float detail=1.-smoothstep(3.,16.,distance(cameraPosition,p));
      float veil=1.-smoothstep(.594+.13*q.b,.993,fract(v));
      alpha*=veil*(.532+.199*detail);
    #endif
    if(alpha<.031)discard;
    float fibre=q.g/q.r,seed=q.b/q.r;
    float dry=smoothstep(.26,.87,shade.y+.341*(fibre-.5)+.13*seed);
    #ifdef HAY
      vec3 c=mix(vec3(.086,.126,.028),vec3(.323,.215,.092),dry);
    #else
      vec3 c=mix(vec3(.093,.147,.024),vec3(.231,.176,.064),dry);
    #endif
    float lobe=noise((p.xz+p.y*vec2(1.62,.318))*6.782);
    c*=shade.z*(.106+.747*tip+.303*lobe)*(.141+2.11*fibre);
    c+=vec3(.107,.096,.038)*seed;
    c*=.693+.629*noise((p.xz+p.y*vec2(-.627,.84))*2.083);
    vec3 n=normalize(N);
    vec3 col=pastureTint(c);
    #ifdef HAY
      col*=mix(vec3(1.),vec3(1.164,.997,.928),max(harvest,autumn));
    #endif
    vec3 lit=surface(col,n,.897)*yardFactor(p)*shipShadow(p,craft,flying);
    vec3 ray=p-cameraPosition;
    gl_FragColor=vec4(air(lit,normalize(ray),length(ray)),alpha);
    #include <colorspace_fragment>
  }
`

function sprays(hay){
  const pos=[],ix=[]
  const cols=hay?3:2,rows=hay?7:3
  for(const id of hay?[-.42,.452,1.57,-1.446]:[-.57,.761]){
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const k=pos.length/3
      pos.push(i/cols-.5,j/rows,id)
      if(i&&j)ix.push(k,k-1,k-cols-2,k,k-cols-2,k-cols-1)
    }
  }
  return {position:new T.Float32BufferAttribute(pos,3),index:new T.Uint16BufferAttribute(ix,1)}
}

// The smaller straw patch needs a rounder curve than the short grass in
// the large fields. Both draw only the tiles near the outside camera.
export function thatch(scene,uniforms,hay,rise=false){
  const tiles=new Map(),point=new T.Vector3()
  const size=rise?50:hay?7:18,range=rise?134:hay?43:66
  function add(x,y,z,h,dx,dz,width,seed,angle,bend,dry,tone){
    const k=Math.floor(x/size)*1024+Math.floor(z/size)
    let tile=tiles.get(k)
    if(!tile){
      tile={root:[],lay:[],bank:[],box:new T.Box3()}
      tiles.set(k,tile)
    }
    tile.root.push(x,y,z,h)
    tile.lay.push(angle,bend,dry,tone)
    tile.bank.push(dx,dz,width,seed)
    tile.box.expandByPoint(point.set(x,y,z))
  }
  function finish(){
    const {position,index}=sprays(hay)
    const material=new T.ShaderMaterial({uniforms,defines:rise?{RISE:1}:hay?{HAY:1}:{},side:T.DoubleSide,
      transparent:true,depthWrite:false,forceSinglePass:true,
      vertexShader:vertex,fragmentShader:fragment,blending:T.CustomBlending,
      blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor})
    const zone=new T.Group(),area=new T.Box3()
    zone.name=rise?'Kirkjufellsfoss · 北坡低草':hay?'Hálsaból · 倒伏的草丛':'Mýrar · 田埂和草行'
    for(const {box,...field} of tiles.values()){
      const geo=new T.InstancedBufferGeometry()
      geo.setAttribute('position',position);geo.setIndex(index)
      geo.instanceCount=field.root.length/4
      for(const [name,values] of Object.entries(field)){
        geo.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(values),4))
      }
      // Allow for the longest bent stem, its fan and the slope.
      geo.boundingBox=box.expandByScalar(2.31)
      area.union(geo.boundingBox)
      geo.boundingSphere=box.getBoundingSphere(new T.Sphere())
      const mesh=new T.Mesh(geo,material)
      mesh.name=zone.name
      mesh.renderOrder=7
      zone.add(mesh)
    }
    scene.add(zone)
    return camera=>{
      const p=camera.position
      zone.visible=area.distanceToPoint(p)<range
      if(!zone.visible)return
      for(const mesh of zone.children){
        mesh.visible=mesh.geometry.boundingBox.distanceToPoint(p)<range
      }
    }
  }
  return {add,finish}
}
