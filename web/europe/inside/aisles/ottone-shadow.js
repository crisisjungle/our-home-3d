// Reconstruct the two short shadows on the sloping sill from the V02
// figures. A pair of sources near the two lenses are estimates. This
// table holds model depths, no photograph or reference-colour data.
import * as T from 'three'
import survey from './ottone.json' with {type:'json'}
const side=320,full=side*2,scale=1.12,span=.84,low=.78,y0=4.02
function lamp(key,dx,dy){
  const [x,y,z]=survey.frames[key].eye
  return [16-x+dx,y+dy,28.8-z]
}
const lamps=[lamp('south2',-.165,.061),lamp('ottone3303',-.042,.103)]

// Lower half 6926, upper half 3303. The two figures in each half
// are stored side by side, each with its own .84 m square receiver
// one metre out from the wall. For each ray retain the nearest stone.
function stamp(data,positions,indices,light){
  const [x,y,z]=lamps[light]
  const n=positions.count
  const X=new Float32Array(n),Y=new Float32Array(n),D=new Float32Array(n)
  for(let i=0;i<n;i++){
    const depth=28.8-positions.getZ(i),h=positions.getY(i)
    if(depth<.37||h<4.073||h>4.85)continue
    const s=(z-1)/(z-depth)
    const u=x+(16-positions.getX(i)-x)*s
    X[i]=((Math.abs(u)-low)*side/span)+(u>0?side:0)-.5
    Y[i]=(y+(h-y)*s-y0)*side/span+light*side-.5
    D[i]=s
  }
  const tris=indices.array
  for(let i=0;i<tris.length;i+=3){
    const a=tris[i],b=tris[i+1],c=tris[i+2]
    if(D[a]===0||D[b]===0||D[c]===0)continue
    const x0=X[a],y0=Y[a],x1=X[b],y1=Y[b],x2=X[c],y2=Y[c]
    if(Math.abs(x0-x1)>side/2||Math.abs(x0-x2)>side/2)continue
    const left=x0>=side?side:0,top=light*side
    const p=Math.max(Math.ceil(Math.min(x0,x1,x2)),left)
    const q=Math.min(Math.floor(Math.max(x0,x1,x2)),left+side-1)
    const r=Math.max(Math.ceil(Math.min(y0,y1,y2)),top)
    const t=Math.min(Math.floor(Math.max(y0,y1,y2)),top+side-1)
    if(p>q||r>t)continue
    const ax=x1-x0,ay=y1-y0,bx=x2-x0,by=y2-y0
    const area=ax*by-ay*bx
    if(Math.abs(area)<1e-7)continue
    for(let j=r;j<=t;j++)for(let k=p;k<=q;k++){
      const u=((k-x0)*by-(j-y0)*bx)/area
      const v=((j-y0)*ax-(k-x0)*ay)/area
      if(u<0||v<0||u+v>1)continue
      const inv=D[a]*(1-u-v)+D[b]*u+D[c]*v
      const d=z-(z-1)/inv
      const jx=j*full+k
      data[jx]=Math.max(data[jx],Math.round(255*d/scale))
    }
  }
}
export function reliefShadows(group,material){
  const data=new Uint8Array(full*full)
  group.traverse(obj=>{
    if(obj.material!==material||!obj.geometry?.index)return
    const {attributes,index}=obj.geometry
    for(let i=0;i<2;i++)stamp(data,attributes.position,index,i)
  })
  const tex=new T.DataTexture(data,full,full,T.RedFormat)
  tex.needsUpdate=true
  return tex
}
const v3=pt=>'vec3('+pt.map(x=>x.toFixed(9)).join(',')+')'
export const penumbra=`
uniform sampler2D v02Stone;
float occluded(vec3 p){
  float image=step(1.5,v02Lamp);
  vec3 source=mix(${v3(lamps[0])},${v3(lamps[1])},image);
  vec2 q=source.xy+(p.xy-source.xy)*((source.z-1.)/(source.z-p.z));
  vec2 f=(vec2(abs(q.x),q.y)-vec2(${low},${y0}))/${span};
  if(min(f.x,f.y)<.012||max(f.x,f.y)>.988)return 0.;
  vec2 at=(f+vec2(step(0.,q.x),image))*.5;
  float dark=0.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
    float d=texture2D(v02Stone,at+vec2(float(i),float(j))/${full}.).r*${scale};
    dark+=smoothstep(.011,.026,d-max(0.,p.z));
  }
  return dark/9.;
}
`
