import * as T from 'three'
import {random} from '../outside-art.js'
import {shared} from './light.js'
import {yardLight} from './yard.js'
import {hummock} from './sward.js'

// In gallery 02 the apron has small pale chips right up to the dark pile
// shoes. Their distribution is approximate. Keep the tyre tracks pressed
// flat and use the existing gravel mask and the actual height of each pad.
// These are centimetre-scale details, below the walkable surface tolerance.
export function cottageGravel(scene,uniforms,bed,shades){
  const rnd=random(225198),tiles=[]
  const palette=[0x675c50,0xd4c8b7,0xbfb4a0,0xe2d8c9,0x837c75,0x807a75,0x474341,
    0xa79481,0x827269,0xab9d8b,0xd2c8b7,0x55585a,0xa49a92].map(c=>new T.Color(c))
  // A low broken summit and five irregular shoulders. Bury a broader
  // dark skirt below the bed so no lower edge hangs above the grade.
  const pos=[-.21,.92,.09],index=[]
  for(const [y,r] of [[.41,.77],[-.61,1.37]]){
    for(let j=0;j<5;j++){
      const a=j*Math.PI*.4-.09*(j%2)
      pos.push(r*Math.cos(a),y+.08*Math.sin(9*j),r*Math.sin(a))
    }
  }
  for(let j=1;j<=5;j++){
    const k=j%5+1
    index.push(0,k,j,j,k,k+5,j,k+5,j+5)
  }
  const material=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment})
  function patch(e0,n0,e1,n1,density){
    const anchor=[],shape=[],tint=[]
    const bounds=new T.Box3(),point=new T.Vector3()
    const count=Math.round((e1-e0)*(n1-n0)*density)
    for(let i=0;i<count;i++){
      const e=e0+(e1-e0)*rnd(),n=n0+(n1-n0)*rnd()
      const fill=shades.shoulder(e,n)
      if(fill<.22)continue
      const verge=shades.chips(e,n)
      const cluster=hummock(e*2.31,n*2.51)
      const loose=verge>.1
      const chance=verge===0?.087:loose?.831:.483
      if(rnd()>chance*(.96+.65*cluster))continue
      const r=(.008+.018*rnd()**2)*(loose?1.53:1)*(.87+.27*rnd())
      const theta=6.283*rnd(),h=r*(.32+.51*rnd()),w=r*(.42+.47*rnd())
      const c=palette[Math.floor(palette.length*rnd())],tone=(loose?1.38:1.12)+.36*rnd()
      const y=bed.elevation(e,n)
      point.set(-e,y,n)
      bounds.expandByPoint(point)
      anchor.push(-e,y,n,r)
      shape.push(Math.cos(theta),Math.sin(theta),h,w)
      tint.push(c.r*tone,c.g*tone,c.b*tone)
    }
    if(!anchor.length)return
    const g=new T.InstancedBufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setIndex(index)
    g.setAttribute('anchor',new T.InstancedBufferAttribute(new Float32Array(anchor),4))
    g.setAttribute('shape',new T.InstancedBufferAttribute(new Float32Array(shape),4))
    g.setAttribute('tint',new T.InstancedBufferAttribute(new Float32Array(tint),3))
    g.instanceCount=anchor.length/4
    bounds.expandByScalar(.052)
    g.boundingSphere=bounds.getBoundingSphere(new T.Sphere())
    const mesh=new T.Mesh(g,material)
    mesh.name='Hálsaból · 院路碎石'
    scene.add(mesh)
    tiles.push({mesh,bounds})
  }
  patch(-101,644,-85,658,151)
  patch(-77,630,-59,639,151)
  patch(-101,627,-91,644,59)
  patch(-91,627,-77,636,59)
  return camera=>{
    for(const {mesh,bounds} of tiles)mesh.visible=bounds.distanceToPoint(camera.position)<11.2
  }
}

const vertex=`
  attribute vec4 anchor,shape;
  attribute vec3 tint;
  varying vec3 p,N,col;
  void main(){
    float d=distance(anchor.xyz,cameraPosition);
    float scale=1.-smoothstep(4.3,10.9,d);
    mat2 turn=mat2(shape.x,shape.y,-shape.y,shape.x);
    vec3 a=position*vec3(anchor.w,shape.z,shape.w);
    a.xz=turn*a.xz;
    p=anchor.xyz+a*scale;
    N=normalize(vec3(a.x,max(.03*anchor.w,a.y),a.z));
    col=tint*(.13+.87*smoothstep(-.17,.54,position.y));
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }
`
const fragment=shared+yardLight+`
  uniform vec3 craft;
  uniform float flying;
  varying vec3 col;
  void main(){
    vec3 ray=p-cameraPosition;
    vec3 face=normalize(cross(dFdx(p),dFdy(p)));
    vec3 n=normalize(mix(N,face,.58));
    vec3 lit=surface(col,n,.92)*yardFactor(p)*shipShadow(p,craft,flying);
    gl_FragColor=vec4(air(lit,normalize(ray),length(ray)),1.);
    #include <colorspace_fragment>
  }
`
