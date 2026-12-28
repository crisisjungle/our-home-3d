// The rows below the valley and farm insets share one light atlas.
// Left: contact shade and door light. Right: the height of the foremost
// surface in three sun directions, packed in separate 8-bit channels.
// Reuse the geometry drawn in the scene, including steps and roof returns.
// No water pass, shadow caster draw calls or extra texture units.
import sun from './sun.json'
import summer from './summer.json' with {type:'json'}

export const streetTile=[2010,-228,272,272,0,1152,1024,896]
// Overlap the street at the top of the climb. The three rear walls lie
// beyond its southern edge, including the block just east of E=2010.
export const approachTile=[1728,-410,352,256,0,2048,1024,512]
// The riding hall sits at 23 m ASL, already at the byte limit of the
// coastal depth map. Encode this separate, uphill tile relative to 12 m.
export const stableTile=[1388,-694,304,206,0,2560,1024,512]
export const streetTiles=[streetTile,approachTile,stableTile]
export const atlasHeight=stableTile[5]+stableTile[7]
const slopes=[sun.day,sun.dusk,summer.sun].map(([x,y,z])=>[x/y,-z/y])
const steps=11

export function streetShadows(map,meshes){
  for(const tile of streetTiles){
    cast(map,meshes,tile,tile===streetTile?8:tile===stableTile?22:12,tile===stableTile?12:0)
  }
  map.needsUpdate=true
}

function cast(map,meshes,[west,south,W,H,u0,v0,w,h],base,datum){
  const {width,height,data}=map.image
  const origin=u0+w
  if(origin+w>width||v0+h>height)throw Error('No space for street depth atlas')
  for(const {geometry} of meshes){
    const vertices=geometry.attributes.position.array,indices=geometry.index.array
    const xy=new Float32Array(vertices.length)
    for(const [channel,[dx,dz]] of slopes.entries()){
      for(let i=0;i<vertices.length;i+=3){
        const t=vertices[i+1]-base
        xy[i]=(-vertices[i]-west+t*dx)*(w/W)-.5
        xy[i+1]=(vertices[i+2]-south+t*dz)*(h/H)-.5
        xy[i+2]=(vertices[i+1]-datum)*steps
      }
      for(let j=0;j<indices.length;j+=3){
        const a=3*indices[j],b=3*indices[j+1],c=3*indices[j+2]
        const x=xy[a],y=xy[a+1],z=xy[a+2]
        const l=Math.max(1,Math.ceil(Math.min(x,xy[b],xy[c])))
        const r=Math.min(w-2,Math.floor(Math.max(x,xy[b],xy[c])))
        if(l>r)continue
        const bottom=Math.max(1,Math.ceil(Math.min(y,xy[b+1],xy[c+1])))
        const top=Math.min(h-2,Math.floor(Math.max(y,xy[b+1],xy[c+1])))
        if(bottom>top)continue
        const p=xy[b]-x,q=xy[b+1]-y,f=xy[c]-x,g=xy[c+1]-y
        const det=p*g-q*f
        if(Math.abs(det)<1e-6)continue
        for(let Y=bottom;Y<=top;Y++){
          let i=((v0+Y)*width+origin+l)*4+channel
          for(let X=l;X<=r;X++,i+=4){
            const t=((X-x)*g-(Y-y)*f)/det,k=(p*(Y-y)-q*(X-x))/det
            if(t<0||k<0||t+k>1)continue
            const d=z+t*(xy[b+2]-z)+k*(xy[c+2]-z)
            if(d>data[i])data[i]=Math.min(255,Math.round(d))
          }
        }
      }
    }
  }
}

const vector=q=>'vec2('+q.map(v=>v.toFixed(7)).join(',')+')'
const pick=calc=>'(stables?'+vector(calc(...stableTile))+':approach?'+vector(calc(...approachTile))+':'+vector(calc(...streetTile))+')'
export const streetLight=`
  bool inStreet(vec3 p){
    return ${streetTiles.map(([x,z,w,h])=>`(p.x< -${x}.&&p.x> -${x+w}.&&p.z>${z}.&&p.z<${z+h}.)`).join('||')};
  }
  bool useApproach(vec3 p){
    // Use the wider gutter at the junction, also when the camera looks
    // back across both depth maps from one of the parking courts.
    ${[streetTile,approachTile].map(([x,z,w,h],i)=>`vec2 a${i}=abs((vec2(-p.x,p.z)-${vector([x,z])})/${vector([w,h])}-.5);`).join('\n')}
    return max(a1.x,a1.y)<max(a0.x,a0.y);
  }
  float streetWeight(vec3 p){
    bool approach=useApproach(p),stables=p.x> -1700.;
    vec2 q=(vec2(-p.x,p.z)-${pick((x,z)=>[x,z])})/${pick((x,z,W,H)=>[W,H])}-.5;
    return 1.-smoothstep(.422,.486,max(abs(q.x),abs(q.y)));
  }
  float streetSun(vec3 p,vec3 normal){
    float use=streetWeight(p)*(1.-smoothstep(257.,582.,distance(cameraPosition,p)));
    if(use<.002||lightMix.z>.999)return 1.;
    int k=july>.5?2:lightMix.y>.52?1:0;
    vec2 slope=k==0?${vector(slopes[0])}:k==1?${vector(slopes[1])}:${vector(slopes[2])};
    vec3 r=p+normal*mix(.219,.112,abs(normal.y));
    bool approach=useApproach(p),stables=p.x> -1700.;
    vec2 q=vec2(-r.x,r.z)+(r.y-(stables?22.:approach?12.:8.))*slope;
    vec2 xy=(q-${pick((x,z)=>[x,z])})*${pick((x,z,W,H,u,v,w,h)=>[w/W,h/H])};
    if(any(lessThan(xy,vec2(1.)))||any(greaterThan(xy,${pick((x,z,W,H,u,v,w,h)=>[w-1,h-1])})))return 1.;
    xy+=${pick((x,z,W,H,u,v,w)=>[u+w-.5,v-.5])};
    ivec2 a=ivec2(floor(xy));
    vec4 v=vec4(texelFetch(houseShade,a,0)[k],texelFetch(houseShade,a+ivec2(1,0),0)[k],
      texelFetch(houseShade,a+ivec2(0,1),0)[k],texelFetch(houseShade,a+ivec2(1,1),0)[k]);
    vec2 f=fract(xy);
    vec4 shade=smoothstep(.071,.29,v*(255./${steps}.)+(stables?12.:0.)-r.y);
    float shadow=mix(mix(shade.x,shade.y,f.x),mix(shade.z,shade.w,f.x),f.y);
    return 1.-shadow*use*(1.-lightMix.z);
  }
`
