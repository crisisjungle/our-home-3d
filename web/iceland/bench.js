// Surface variation from coherent patches in two aerial traverses.
// The third and fourth bytes describe confidence and occlusion. Fetch
// once per vertex. The main land pass already uses 16 fragment maps.
import * as T from 'three'
import {inflateMap} from './decode.js'
import data from './bench.json'
import top from './head-grain.json'

// The northern crown shares bedTint only beyond the last south station.
// A negative confidence is disjoint from the positive autumn response.
// The distant eastern range has its own meshes and its own attribute.
function northernBeds(){
  const {e,n,nx,ny,pitch}=top
  const raw=inflateMap(top.bytes)
  if(pitch!==1||raw.length!==nx*ny*3)throw Error('Invalid northern crown')
  const map=new Int8Array(raw.buffer,raw.byteOffset,raw.length)
  return (layer,p,k)=>{
    const u=(-p[k]-e)/pitch,v=(n-p[k+2])/pitch
    if(u<0||u>=nx-1||v<0||v>=ny-1)return layer
    const x=Math.floor(u),y=Math.floor(v),i=(x+y*nx)*3
    const a=u-x,b=v-y
    layer??=new Int8Array(p.length)
    for(let j=0;j<3;j++){
      const r=i+j,t=r+nx*3
      layer[k+j]=Math.round((map[r]*(1-a)+map[r+3]*a)*(1-b)+(map[t]*(1-a)+map[t+3]*a)*b)
    }
    return layer
  }
}

export function southernBeds(){
  const {size:[width,height],pitch,bytes}=data
  const src=inflateMap(bytes)
  if(width!==960||height!==1152||pitch!==.8||src.length!==width*height*4)
    throw Error('Invalid south face response')
  for(let row=0;row<height;row++){
    const start=row*width*4
    for(let i=start+4;i<start+width*4;i++)src[i]+=src[i-4]
  }
  const map=new T.DataTexture(src,width,height,T.RGBAFormat)
  map.magFilter=map.minFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}

// Store a signed triplet on the final vertices of both terrain levels.
// This keeps the general land fragment pass at 16 simultaneous texture
// units even on implementations that count vertex units towards that cap.
export function tintBeds(map,...roots){
  const {data:s,width:w,height:h}=map.image
  const seen=new Map(),crown=northernBeds()
  const triplet=pos=>{
    const p=pos.array
    let layer
    for(let k=0;k<p.length;k+=3){
      const e=-p[k],z=p[k+1],n=p[k+2]
      if(n>1594&&n<1900&&z>377&&e>204&&e<354){
        layer=crown(layer,p,k)
        continue
      }
      if(z<30||n<628||n>1594||e>615||e< -95)continue
      const u=(e-.23*(n-1024)+96)/.8-.5,v=(.62*(n-634)+.7846*(z-36)+18)/.8-.5
      if(u<0||u>=w-1||v<0||v>=h-1)continue
      const col=Math.floor(u),row=Math.floor(v),i=(row*w+col)*4
      const a=u-col,b=v-row
      const at=j=>{
        const r=i+j,t=r+4*w
        return (s[r]*(1-a)+s[r+4]*a)*(1-b)+(s[t]*(1-a)+s[t+4]*a)*b
      }
      const weight=at(2)/248
      if(weight<.004)continue
      const d=Math.abs(529+4*at(3)-n)
      const l=Math.max(0,Math.min(1,(9.1-d)/5.5))
      const valid=weight*l*l*(3-2*l)
      if(valid<.004)continue
      layer??=new Int8Array(p.length)
      layer[k]=Math.round((at(0)-128)/236*valid*127)
      layer[k+1]=Math.round((at(1)-128)/120*valid*127)
      layer[k+2]=Math.round(valid*127)
    }
    return layer?new T.BufferAttribute(layer,3,true):null
  }
  for(const root of roots)root.traverse(m=>{
    if(!m.isMesh||!m.material.vertexShader?.includes('attribute vec3 bedTint;'))return
    const pos=m.geometry.attributes.position
    if(!seen.has(pos))seen.set(pos,triplet(pos))
    const a=seen.get(pos)
    if(a)m.geometry.setAttribute('bedTint',a)
    m.material.defaultAttributeValues.bedTint=[0,0,0]
  })
}

export const southVertex=`
uniform sampler2D southBeds;
uniform float autumn,july,harvest;
uniform vec3 lightMix;
varying vec3 bedSignal;
vec3 southAt(vec3 pos){
  // Talus and mountain splats must see the same registered contrast as
  // the mesh through both the cloudy daytime and autumn transitions.
  float daylight=lightMix.x*(1.-july)*(1.-harvest)*(1.-autumn);
  if(autumn+daylight<.001||pos.y<30.||pos.z<628.||pos.z>1594.||pos.x< -615.||pos.x>95.)return vec3(0.);
  vec2 st=vec2(-pos.x-.23*(pos.z-1024.),.62*(pos.z-634.)+.7846*(pos.y-36.));
  vec2 uv=(st+vec2(96.,18.))/vec2(768.,921.6);
  vec4 layer=texture2D(southBeds,uv)*255.;
  float near=1.-smoothstep(3.6,9.1,abs(529.+4.*layer.w-pos.z));
  float amount=near*layer.b/248.;
  return vec3((layer.rg-128.)/vec2(236.,120.),1.)*amount;
}
`

export const southResponse=`
    #ifdef SOUTH_DUSK
    if(bedSignal.z>.001){
      float shelfTop=smoothstep(305.,389.,h);
      vec3 base=mix(vec3(.0516,.0207,.01135),vec3(.0318,.0145,.0096),shelf);
      base=mix(base,vec3(.0295,.0137,.0097)+shelfTop*vec3(.009,.0028,.00071),high);
      float amount=bedSignal.z;
      vec3 contrast=vec3(1.076,1.,.731);
      vec3 warm=vec3(.191,.002,-.283);
      vec3 response=(1.842+.084*high+.045*(1.-shelf)*(1.-high))*contrast*bedSignal.x+warm*bedSignal.y;
      vec3 textureLight=mix(col,base,(.635+.052*shelf-.031*high)*amount*(1.-.901*resolved));
      col=mix(col,textureLight*exp(response*(1.-.451*resolved)),autumn);
    }
    #endif
`
