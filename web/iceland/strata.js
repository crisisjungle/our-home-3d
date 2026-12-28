import atlas from './faces.json'
import {Matrix3,Vector3} from 'three'

// The bottom-right corner of the atlas stores the four source-camera
// confidence values for each metre of the mountain. Visibility was tested
// against the finished mesh, so camera motion can't switch the material.
function vector(a){
  return 'vec'+a.length+'('+a.map(x=>x.toFixed(9)).join(',')+')'
}
const c=atlas.columns
const [west,north,scale,width,height]=atlas.apron
// The path occupies a landscape strip in the atlas. Its long axis points
// north. Pack (north,-east) as the local basis for the common sampler.
const [x0,y0,left,south,...grid]=atlas.crest.path
const trail=[x0,y0,south,-left,...grid]
// Recover the observing eye and minimum focal length after atlas packing.
// These are properties of the photographs, independent of the player lens.
function optics(rows){
  const inv=new Matrix3().set(...rows.flatMap(r=>r.slice(0,3))).invert()
  const eye=new Vector3(...rows.map(r=>-r[3])).applyMatrix3(inv)
  const [x,y,z]=rows.map(v=>new Vector3(...v.slice(0,3)))
  const focal=atlas.size*Math.min(x.cross(z).length(),y.cross(z).length())
  return vector([...eye.toArray(),1./focal])
}
function placement([x,y,e,n,pitch,w,h]){
  return vector([x,y,e,n])+','+vector([1/pitch,w,h])
}
export const facingRock=`
uniform sampler2D cliffAtlas;
float surveyMark(vec2 en,float footprint,vec4 origin,vec3 scale){
  vec2 t=(en-origin.zw)*scale.x*vec2(1.,-1.);
  vec2 uv=clamp(t,vec2(9.),scale.yz-9.);
  vec2 margin=min(t,scale.yz-t);
  float lod=clamp(log2(max(1.,footprint*scale.x))-.27,0.,3.);
  float a=textureLod(cliffAtlas,(origin.xy+vec2(1.,-1.)*uv)/${atlas.size}.,lod).a;
  return (a*255.-160.)/95.*smoothstep(8.,23.,min(margin.x,margin.y));
}
vec2 crestSurvey(vec2 en,float footprint){
  return vec2(surveyMark(en,footprint,${placement(atlas.crest.rock)}),
              surveyMark(vec2(en.y,-en.x),footprint,${placement(trail)}));
}
float approachTrace(vec2 lane,float footprint){
  return surveyMark(lane,footprint,${placement(atlas.crest.approach)});
}
float northExposure(vec2 en,float footprint){
  return surveyMark(en,footprint,${placement(atlas.crest.seaward)});
}
float clastShade(vec2 en){
  const vec4 area=${vector([west,north,width,height])};
  vec2 xy=(en-area.xy)*vec2(${scale}.,-${scale}.);
  vec2 px=clamp(xy,vec2(2.),area.zw-2.);
  return 1.-texture2D(cliffAtlas,vec2(px.x,${atlas.size}.-px.y)/${atlas.size}.,-.35).a;
}
vec4 plate(vec4 p4,vec4 u,vec4 v,vec4 depth,vec4 photo,vec3 n,vec3 view,float d){
  float z=max(2.,dot(p4,depth));
  vec2 uv=vec2(dot(p4,u),dot(p4,v))/z;
  vec3 color=texture2D(cliffAtlas,uv,-.56).rgb;
  // A pasture seen nearly edge on in a distant boat view can occupy
  // several metres in one source pixel. Estimate the ground footprint
  // along its long axis, and how much of it the new eye resolves.
  vec3 observer=normalize(photo.xyz-p4.xyz);
  float slope=max(.058,dot(n,observer));
  float projection=clamp(dot(n,view),.12,1.);
  float pixels=z*photo.w*max(.31,projection)/(max(17.,d)*slope)*907.;
  float oblique=1.-smoothstep(.073,.53,slope);
  float moved=1.-smoothstep(.73,.995,dot(observer,view));
  float blur=smoothstep(.79,5.2,pixels);
  float lost=clamp(blur*(.58+.42*moved)+oblique*moved*.31,0.,1.);
  color.gb=.5+(color.gb-.5)*(1.-.91*lost);
  return vec4(color,1.-.87*lost);
}
vec3 beddingPhoto(vec3 pos,vec3 normal,float d){
  const vec4 limits=${vector(atlas.origin)};
  vec2 xy=vec2(-pos.x,pos.z)-limits.xy;
  const vec2 bound=${vector([atlas.width,atlas.height])};
  vec2 inside=vec2(xy.x,-xy.y);
  vec2 edge=min(inside,bound-inside);
  vec2 coord=limits.zw+vec2(1.,-1.)*clamp(inside,vec2(1.),bound-1.);
  vec4 weights=texture2D(cliffAtlas,coord/${atlas.size}.);
  weights.w=max(0.,(weights.w-.252)/.748);
  weights=max(vec4(0.),weights-.017);
  float total=dot(weights,vec4(1.));
  vec4 p4=vec4(pos,1.);
  vec3 toEye=(cameraPosition-pos)/max(.1,d);
  vec4 col=vec4(0.);
  ${atlas.plates.map(({rows},i)=>
    'col+=weights['+i+']*plate(p4,'+rows.map(vector).join(',')+','+optics(rows)+',normal,toEye,d);'
  ).join('\n')}
  col/=max(.023,total);
  float valid=smoothstep(.016,.979,total)*smoothstep(3.,35.,min(edge.x,edge.y));
  // Distant side views see long wet furrows in raking light. Avoid
  // multiplying that illumination by the shadows of the same relief.
  float flank=clamp((weights.y+weights.w)/max(.023,total),0.,1.);
  float grooves=flank*(1.-smoothstep(147.,310.,pos.y));
  valid*=col.a;
  float detail=(col.g-.5)*(1.-.55*grooves)+.29*(col.b-.5);
  return vec3(col.r,detail,valid*smoothstep(19.,48.,pos.y));
}
// The two-view reconstruction locates the contacts. The joint pattern is
// rectified from rock visible inside four strips of the south photograph.
// Continue their material around the edge at the same scale. Joints on
// unseen surfaces are plausible detail, not additional stereo data.
float jointColumns(vec3 p,vec3 normal,float band,float vertical,float weather,float footprint){
  vec2 around=vec2(-p.x,p.z)+p.y*vec2(.034,-.026)+weather*vec2(.17,.21);
  vec2 uv=fract(around*vec2(.00823,.00991)+band*vec2(.36,.47));
  vec2 xs=(${c.x}.+uv*${c.w}.)/${atlas.size}.;
  float t=(${c.y}.-band*${c.spacing}.-clamp(vertical,.0,1.)*${c.h}.)/${atlas.size}.;
  float level=clamp(log2(max(1.,footprint*10.)),0.,4.75);
  vec3 a=textureLod(cliffAtlas,vec2(xs.x,t),level).rgb;
  vec3 b=textureLod(cliffAtlas,vec2(xs.y,t),level).rgb;
  float w=smoothstep(.21,.84,abs(normal.x));
  return dot(mix(a,b,w)-.5,vec3(.27,.55,.18));
}
vec2 jointedBed(vec3 p,vec3 normal,float fault,float weather,float footprint){
  const vec4 profile=${vector(c.profile)};
  float h=p.y+.0065*p.x-.0017*p.z+3.992+fault;
  vec2 pt=profile.xy+vec2(clamp((h-profile.z)*profile.w,0.,1100.),0.);
  vec3 v=textureLod(cliffAtlas,pt/${atlas.size}.,.0).rgb;
  if(v.r<.014)return vec2(0.);
  return vec2(v.r,jointColumns(p,normal,floor(3.*v.b+.5),v.g,weather,footprint));
}`
