// Shared Candoglia samples for the outer floor and the west sill.
export const stoneSamples=`
float quarry(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float iJoint(vec2 q,vec2 halfGap){
  vec2 d=abs(fract(q+.5)-.5);
  vec2 k=max(fwidth(q),vec2(.0001));
  vec2 rim=1.-smoothstep(max(halfGap-k*.55,0.),halfGap+.55*k,d);
  rim*=min(vec2(1.),halfGap*3./k);
  return max(rim.x,rim.y);
}
vec3 mineral(sampler2D quarryMap,vec2 q,float fade){
  vec2 tile=floor(q);
  float block=quarry(tile),split=quarry(tile+78.);
  vec2 index=step(.5,vec2(block,split));
  vec2 uv=(index+.028+fract(q)*.944)*.5;
  // textureGrad preserves the sharpness of seams without bleeding stone
  // into the next tile. The atlas contains four distinct measured surfaces.
  vec3 mineral=textureGrad(quarryMap,uv,dFdx(q)*.472,dFdy(q)*.472).rgb;
  return (.855+.279*block)*mix(vec3(1.),clamp(mineral*2.087,.22,1.84),fade)
       *mix(vec3(1.035,1.03,1.021),vec3(.975,1.049,1.131),split);
}
`
