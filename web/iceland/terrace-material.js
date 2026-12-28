// Worn strip between the fence and the dry brink, including the loose
// infill under the front rail. The same bands continue across three
// patches. The ground pass reuses its existing gravel channel.
export function shoulder(fine=true){
  return `
  ${fine?'uniform sampler2D rimMap;':''}
  vec4 landingSurface(vec3 point,vec3 up,out float height){
    height=0.;
    vec2 en=vec2(-point.x,point.z);
    float e=en.x,n=en.y;
    if(e< -2.8||e>12.12||n> -11.6||n< -29.7||point.y<18.67)return vec4(0.);
    float shade=noise(en*.974)-.5;
    vec2 u=point.xz+.23*point.y*vec2(.55,-.28);
    vec3 detail=texture2D(turf,u*.311,-.41).rgb-.5;
    vec3 litter=texture2D(turf,mat2(.084,.142,-.142,.084)*u,-.37).rgb-.5;
    float blade=.46*detail.g+.45*litter.r+.34*litter.g+.32*detail.r;
    vec2 st=mat2(.473,.284,-.284,.473)*u+.037*shade;
    ${fine?`vec3 chip=texture2D(rimMap,st,-.37).rgb;
    vec3 stone=texture2D(rimMap,st*.544+vec2(.23,.31),-.41).rgb;
    float grit=(chip.g-.29)*1.52+(chip.r-.579)*.97+(stone.g-.29)*1.18;
    height=.020*(chip.b-.43)+.022*(stone.b-.43);`:`float grit=detail.b*.91+litter.b*1.27;` }
    float x=e-.666*max(0.,-n-18.);
    float ridge=.17*litter.g+.065*grit+.25*detail.r+.45*shade;
    float loose=1.-smoothstep(.31,1.36,abs(n+21.7+e*.43+.93*ridge));
    float ramp=smoothstep(-24.53,-21.82,n)*(1.-smoothstep(-14.34,-12.03,n));
    float trail=smoothstep(-.91,.03,x-.76*clamp(n+18.8,0.,1.)-ridge)*
          (1.-smoothstep(1.19,2.08,x-.105*min(0.,n+18.)+.76*ridge));
    float turn=1.-smoothstep(.54,1.37,length(vec2(.59,.89)*(en-vec2(2.56,-15.05)))+.45*ridge);
    float dry=max(max(loose*smoothstep(0.,3.8,e),trail*ramp),turn);
    float wear=clamp(dry+1.07*ridge-.18*blade,0.,1.);
    float slab=1.-smoothstep(.28,.67,up.y+.67*detail.b+.18*shade);
    float grass=1.-smoothstep(.09,.62,wear+.71*slab);
    float silt=smoothstep(.39,.93,wear-.24*slab+.16*shade);
    vec3 gravel=mix(vec3(.374,.312,.259),vec3(.26,.249,.232),silt);
    gravel=mix(gravel,vec3(.526,.473,.407),loose*(.39+.51*shade+.14*grit));
    gravel*=clamp(1.+.31*shade+grit+.48*litter.b+.11*blade,.39,2.16);
    vec3 grassColor=mix(vec3(.243,.296,.094),vec3(.416,.387,.207),
       smoothstep(-.43,.65,.37*shade+.43*detail.g+.63*litter.r+wear-.19));
    grassColor*=clamp(1.+blade*1.54+.42*shade+.26*grit,.37,2.);
    vec3 color=mix(gravel,grassColor,grass);
    color=mix(color,vec3(.241,.227,.202)*max(.47,1.+grit+.48*litter.b),slab*.74);
    float coverage=smoothstep(18.67,19.69,point.y)*smoothstep(-2.81,-.83,e)*
       (1.-smoothstep(8.84,12.11,e))*smoothstep(-29.55,-26.33,n)*(1.-smoothstep(-14.09,-11.67,n));
    height=(height+.0032*detail.b+.0038*grit+.0033*blade*grass)*coverage;
    return vec4(clamp(color,.031,.86),coverage);
  }
  vec3 landingNormal(vec3 pos,vec3 n,float relief){
    vec3 dx=dFdx(pos),dy=dFdy(pos);
    vec3 a=cross(dy,n),b=cross(n,dx);
    float area=dot(a,dx);
    vec3 offset=a*dFdx(relief)+b*dFdy(relief);
    float inv=sign(area)/max(abs(area),.0000004);
    return normalize(n-clamp(inv*offset,vec3(-.71),vec3(.71)));
  }
  `
}
