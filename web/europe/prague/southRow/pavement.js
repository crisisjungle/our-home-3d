// Coordinates of the crossed mosaic on the IPR aerial view. The
// south-west corner is cut by the lane. At the north-west end leave
// Týn School's existing arcaded paving and its side wall intact.
import {ShapeUtils,Vector2} from 'three'
import {faces} from './frame.js'
const edge=faces[0].plan
const street=faces[3].plan
const boundary=[
  edge(.08,6.707),edge(.08,-2.538),edge(16.113,-2.538),edge(16.113,-4.671),
  edge(18.236,-4.671),edge(18.236,-5.843),edge(25.11,-5.422),
  street(.16,-.42),street(faces[3].w,-.42),street(faces[3].w,2.582),
  street(.015,1.807),edge(25.433,6.707)
]
const bounds=poly=>[
  Math.min(...poly.map(p=>p[0])),Math.min(...poly.map(p=>p[1])),
  Math.max(...poly.map(p=>p[0])),Math.max(...poly.map(p=>p[1]))
]
function clip(poly,a,b,c){
  if(!poly.length)return poly
  const out=[]
  let prev=poly.at(-1),s=a*prev[0]+b*prev[1]+c
  for(const q of poly){
    const d=a*q[0]+b*q[1]+c
    if((s<0)!==(d<0)){
      const t=s/(s-d)
      out.push(prev.map((v,i)=>v+t*(q[i]-v)))
    }
    if(d>=0)out.push(q)
    prev=q
    s=d
  }
  return out
}

// Use the same ground triangles as the walk query. In particular,
// the shop corner is half a metre higher than the first pointed arch.
export function pavement(b,{position:p,indices:ids}){
  const points=boundary.map(([x,z])=>new Vector2(x,z))
  const parts=ShapeUtils.triangulateShape(points,[]).map(tri=>{
    const poly=tri.map(i=>boundary[i])
    const lines=poly.map(([u,v],i)=>{
      const [x,z]=poly[(i+1)%3]
      return [v-z,x-u,u*z-v*x]
    })
    return {box:bounds(poly),lines}
  })
  const point=i=>[p[i],p[i+2],p[i+1]]
  const xyz=([x,z,y])=>[x,y,z]
  const uv=([x,z])=>[(x-742)/36,(z+115)/28]
  for(let i=0;i<ids.length;i+=3){
    const a=3*ids[i],c=3*ids[i+1],d=3*ids[i+2]
    if(Math.min(p[a],p[c],p[d])>778||Math.max(p[a],p[c],p[d])<742||
       Math.min(p[a+2],p[c+2],p[d+2])> -87||Math.max(p[a+2],p[c+2],p[d+2])< -115)continue
    const tri=[point(a),point(c),point(d)]
    const [x,z,r,t]=bounds(tri)
    for(const {box,lines}of parts){
      if(r<box[0]||t<box[1]||x>box[2]||z>box[3])continue
      let poly=tri
      for(const line of lines)poly=clip(poly,...line)
      for(let j=2;j<poly.length;j++){
        const q=[poly[0],poly[j-1],poly[j]]
        b.face('walk',...q.map(xyz),null,.932,q.map(uv))
      }
    }
  }
}

// S7 resolves details along the two dark lines and the inset cross
// better than IPR at close range. Limit its contrast to the rows that
// contain the measured motif. No crosses are added on the solid bands,
// behind the return wall or on the narrower Celetná stones.
export function stoneDetail(material,photo,box){
  const build=material.onBeforeCompile
  const front=faces[0]
  const lane=faces[3]
  const vec=a=>'vec2('+a.map(x=>x.toFixed(8)).join(',')+')'
  const rect='vec4('+box.map(x=>x.toFixed(8)).join(',')+')'
  material.onBeforeCompile=(shader,renderer)=>{
    build.call(material,shader,renderer)
    shader.fragmentShader='uniform sampler2D stone603;\n'+shader.fragmentShader
    shader.uniforms.stone603={value:photo}
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 wall603=${vec([front.dx,front.dz])};
      vec2 p603=praguePosition.xz-${vec(front.a)};
      vec2 chart603=vec2(dot(wall603,p603),dot(vec2(-wall603.y,wall603.x),p603));
      vec2 cell603=(chart603-vec2(-1.088,.718))/vec2(1.3474,1.344);
      float a603=dot(praguePosition.xz-${vec(lane.a)},${vec([lane.dx,lane.dz])});
      float band603=abs(mod(cell603.x+3.,4.)-2.);
      float lane603=1.-smoothstep(-.42,.016,a603);
      float light603=cell603.x>=18.47?1.:smoothstep(.417,.535,band603);
      float near603=1.-smoothstep(6.,16.,distance(cameraPosition,praguePosition));
      vec4 crop603=${rect};
      vec2 span603=crop603.zw-crop603.xy;
      vec2 tex603=fract(.5*(cell603-vec2(7.5/192.,0.))+.25);
      vec2 v603=textureGrad(stone603,crop603.xy+span603*tex603,
        dFdx(cell603)*.5*span603,dFdy(cell603)*.5*span603).rg;
      float scale603=clamp(1.+(v603.g-.216)*3.173,.435,1.704);
      diffuseColor.rgb*=mix(1.,scale603,near603*light603*lane603);
      // The courses by the school and the shop are about 56 mm wide.
      // Fade their small joints below the camera's resolving power.
      vec2 rows603=(cell603-vec2(7.5/192.,0.)+.5)*24.;
      float across603=dot(praguePosition.xz-${vec(lane.a)},${vec([-lane.dz,lane.dx])});
      vec2 side603=vec2(a603,across603)*17.83;
      vec2 p603a=a603>0.?side603:rows603;
      vec2 fw603=max(vec2(.008),fwidth(p603a));
      vec2 grain603=textureGrad(stone603,crop603.xy+span603*fract(p603a/14.),
        dFdx(p603a)*span603/14.,dFdy(p603a)*span603/14.).rg-vec2(.216);
      p603a+=(v603.r-.216)*vec2(.33,-.53)+.275*grain603.r;
      vec2 d603=abs(fract(p603a+.5)-.5);
      vec2 seam603=(1.-smoothstep(.024-.22*fw603,.052+.38*fw603,d603))*
        (1.-smoothstep(.147,.513,fw603));
      diffuseColor.rgb*=mix(1.,clamp(.995+2.54*grain603.r-.435*max(seam603.x,seam603.y),.307,1.458),near603);
    `)
  }
}
