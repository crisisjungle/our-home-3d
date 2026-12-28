// Small-scale mineral grain for shadowed, hidden and grazing faces. The
// texture is a material sample from the site, separate from the registered
// image atlases. Do not carry the original flow, sky or spray onto the rock.
export const dryJoint=`
uniform sampler2D fissures;
vec3 jointStone(vec3 pos,vec3 norm,float wet,float coat){
  vec3 v=pos+.037*vec3(sin(pos.y*2.1-pos.z*1.4),cos(pos.x*3.21+pos.z),sin(pos.y-pos.x*3.74));
  vec3 tri=pow(abs(norm),vec3(3.));
  tri/=max(.0001,tri.x+tri.y+tri.z);
  vec2 a=mat2(.33,.046,-.046,.33)*v.zy;
  vec2 b=mat2(.35,-.067,.067,.35)*v.xy;
  vec3 xgrain=texture2D(fissures,a,-.23).rgb;
  vec3 zgrain=texture2D(fissures,b+vec2(.25,-.42),-.19).rgb;
  vec3 cap=texture2D(fissures,v.xz*.413,-.16).rgb;
  vec3 grout=tri.x*xgrain+tri.z*zgrain+tri.y*cap;
  vec2 cut=vec2(.51*v.z-.65*v.x,v.y+.19*v.x+.07*v.z);
  vec3 dark=texture2D(fissures,.134*cut,-.21).rgb;
  vec3 fine=texture2D(fissures,.69*(a+b)-.2*cut.yx,-.14).rgb;
  vec3 layer=grout*.89+.56*(dark-.268)+.48*(fine-.252)+.043;
  float groove=1.-smoothstep(.053,.26,dark.r);
  float flake=smoothstep(.33,.59,grout.g+.26*(fine.g-.32));
  vec3 rock=pow(clamp(layer,vec3(.065),vec3(.68)),vec3(2.14));
  rock*=mix(vec3(.91,.97,1.024),vec3(.53,.61,.68),wet);
  rock*=1.-.41*groove;
  rock+=mix(.076,.025,wet)*flake*vec3(1.,.97,.82);
  vec3 moss=texture2D(lichen,.206*cut+.14*pos.zx,-.33).rgb;
  vec3 lawn=vec3(.128,.151,.047)*(.16+1.61*moss.g+1.7*(grout.g-.29)+.67*fine.g);
  float blend=smoothstep(.45,.71,.87*coat+.37*moss.g+.55*(dark.g-.33)+.27*norm.y);
  return mix(rock,max(lawn,vec3(.012)),blend);
}
`
