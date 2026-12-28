import walks from './walks.json'
import {bankFloor} from './bridge-bank.js'

// The local axes and extents follow lowBridge in footbridge.js. The
// flared ends have a slightly wider footprint than the concrete span.
const [[a,b],[c,d],width]=walks.bridge
const {deck,beam}=walks.bridgeSection
const span=Math.hypot(c-a,d-b)
const point=(x,y)=>`vec2(${x.toFixed(7)},${y.toFixed(7)})`
const origin=point((a+c)/2,(b+d)/2),axis=point((d-b)/span,(a-c)/span)
const girder=point((width-.13)/2,(span+.31)/2)
const support=point((width+.18)/2,span/2+.744)

// Continue the valley's directional horizon through the opening. Store
// slopes towards the two banks and up-valley in the spare pool normals,
// as shapeCurrent does above this reach. Waves supply the actual normal.
export function bridgeHorizon(geometry,ground){
  const {position:p,normal}=geometry.attributes
  for(let i=0;i<p.count;i++){
    const e=-p.getX(i),n=p.getZ(i),h=p.getY(i)
    if(e< -17||e>0)continue
    function slope(x,z,r){
      const a=e+x*r,b=n+z*r
      return Math.max(0,(Math.max(ground.elevation(a,b),bankFloor(a,b)-.57)-h)/r)
    }
    const bank=side=>Math.max(slope(0,side,2),slope(0,side,4.5),slope(0,side,9),slope(0,side,18))
    const valley=Math.max(slope(-1,0,12),slope(-1,0,31),slope(-1,0,58),slope(-1,0,132),slope(-1,0,1137))
    normal.setXYZ(i,bank(1),valley,bank(-1))
  }
}

export const bridgeLight=`
// Signed separation of a ray and a box. The cross products give the
// three projected separating axes. The remaining three axes rule out
// objects behind the ray. All distances are in the bridge's frame.
float bridgeGap(vec3 o,vec3 d,vec3 h){
  vec3 extent=abs(d.zxy)*h.yzx+abs(d.yzx)*h.zxy;
  vec3 len=max(vec3(0.),1.-d*d);
  vec3 side=(abs(cross(o,d))-extent)*inversesqrt(max(vec3(.000001),len));
  vec3 gap=max(mix(vec3(-1.),side,smoothstep(vec3(.0),vec3(.0001),len)),o*sign(d)-h);
  return max(gap.x,max(gap.y,gap.z));
}
float bridgeRay(vec3 o,vec3 d,float blur){
  const vec2 deck=${girder},pier=${support};
  const float thick=${((beam+.086)/2).toFixed(6)};
  float beam=bridgeGap(o+vec3(0.,thick,0.),d,vec3(deck.x,thick,deck.y));
  vec3 column=vec3(pier.x,2.75,.835);
  vec3 low=o+vec3(0.,2.75,0.);
  float south=bridgeGap(low+vec3(0.,0.,pier.y),d,column);
  float north=bridgeGap(low-vec3(0.,0.,pier.y),d,column);
  return 1.-smoothstep(-blur,blur,min(beam,min(south,north)));
}
vec3 bridgeVector(vec3 v,mat2 axes){
  vec2 direction=axes*vec2(-v.x,v.z);
  return vec3(direction.x,v.y,direction.y);
}
vec3 bridgeShade(vec2 en,float level,vec3 reflected){
  const vec2 x=${axis},deck=${girder},pier=${support};
  const mat2 axes=mat2(x.x,-x.y,x.y,x.x);
  vec2 local=axes*(en-${origin});
  float reach=length(local);
  if(level<18.||reach>22.)return vec3(0.);
  vec3 o=vec3(local.x,level-${deck.toFixed(6)},local.y);
  // Water below the bridge can still see through its opening. A
  // reflected ray must meet a solid part to lose the sky highlight.
  float direct=bridgeRay(o,bridgeVector(sunDir,axes),.22+.038*reach);
  float glint=bridgeRay(o,bridgeVector(reflected,axes),.31+.11*reach);
  // Projected angular extent of the soffit in two orthogonal sections.
  // Diffuse skylight and the sky reflected by a particular ripple need
  // different masks, especially when looking through at grazing angles.
  float rise=max(.1,-o.y-${(beam+.086).toFixed(6)});
  vec2 a=deck-local,b=deck+local;
  vec2 view=.5*(a*inversesqrt(a*a+rise*rise)+b*inversesqrt(b*b+rise*rise));
  float contact=length(max(vec2(0.),abs(vec2(local.x,abs(local.y)-pier.y))-vec2(pier.x,.835)));
  float ambient=.66*view.x*view.y+.32*(1.-smoothstep(.0,1.86,contact));
  return vec3(direct,glint,min(.81,ambient))*(1.-smoothstep(13.,22.,reach));
}
`
