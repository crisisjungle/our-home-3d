import {streetCos,streetSin} from './saebol-plan.js'
import {BufferAttribute} from 'three'
import {linkStation,linkEnd,roadside} from './road-profile.js'

// Reuse two components of the local survey attribute, well outside the
// measured mountain faces. The third remains zero, i.e. no cliff sample.
// Carry chainage and cross-track distance through the same triangles as
// the ground, including the 4 m to 1 m and 0.5 m transitions.
export function vergeAttribute(geo,positions){
  let data
  const [x,z,s,c]=roadside(linkEnd,0)
  for(let i=0;i<positions.length;i+=3){
    const e=-positions[i],n=positions[i+2]
    if(e<448||e>1456||n> -42||n< -592)continue
    // Do not interpolate to (0,0) across a coarse boundary. Extend
    // the terminal tangent past the cut so that cover fades outside it.
    let q=linkStation(e,n)
    if(!q&&e>1310)q=[linkEnd+(e-x)*c+(n-z)*s,(n-z)*c-(e-x)*s]
    if(!q)continue
    data??=new Int16Array(positions.length)
    data[i]=Math.round(24*q[0])
    data[i+1]=Math.round(240*Math.max(-130,Math.min(130,q[1])))
  }
  if(data)geo.setAttribute('bedTint',new BufferAttribute(data,3))
}

// The short coastal lawns stop at the straight ditches of Route 54.
// At the village limit the pale rough ground reaches the carriageway
// except by the utility hut and the square at the west hip roof.
// Coordinates follow the same axes as the roof survey. No orthophoto
// is sampled by the renderer.
export const vergeTurf=`
  #ifdef SOUTH_DUSK
  if(en.x>492.&&en.x<1420.&&en.y< -99.&&en.y> -568.&&bedSignal.x>2400.){
    float s=bedSignal.x/24., r=bedSignal.y/240.;
    float matt=.36*(joint-.5)+.48*(clumps-.5)+.08*grain;
    float course=noise(en*vec2(.111,.15)+.89*matt);
    float outside=abs(r)+.092*grain+.45*matt+.43*(course-.5);
    float edge=smoothstep(3.86,4.86,outside);
    float outlet=smoothstep(311.,384.,s)*(1.-smoothstep(642.,773.,s));
    float bank=mix(1.-smoothstep(3.51,6.5,outside),1.,step(0.,-r));
    float along=smoothstep(134.,208.,s)*(1.-smoothstep(1102.,1145.,s));
    float field=1.-smoothstep(21.,54.,outside+5.5*(course-.5));
    float flank=smoothstep(.65,.968,norm.y)*smoothstep(1.58,3.35,pos.y);
    float loam=.53*course+.37*clumps+.36*matt+.093*shingle;
    float patchy=smoothstep(.15,.73,loam);
    float stem=clamp(.81*grassShade+.22*grain+.16*grit+.344*shingle,-.406,.478);
    vec3 turf=mix(vec3(.244,.334,.093),vec3(.399,.467,.163),patchy);
    float straw=.112+.11*course+.28*(1.-smoothstep(4.4,6.,outside))+.065*bank;
    turf=mix(turf,vec3(.494,.422,.258),straw+.123*matt);
    turf*=.987+stem+.28*(course-.5);
    vec3 ash=vec3(.305,.262,.217)*(1.+clamp(.23*matt+.55*grain+.58*grit+.24*shingle,-.51,.46));
    float fraction=along*field*flank*mix(1.-.94*outlet,1.,bank);
    float cover=clamp(.87+.46*(edge-.5),.7,.92)*fraction;
    albedo=mix(albedo,mix(ash,turf,edge),cover);
    h=mix(h,.088*stem+.018*grit+.026*(course-.5),cover);
    rockHeight*=1.-.89*cover;
  }
  #endif
  if(en.x>1694.&&en.x<2088.&&en.y> -416.&&en.y< -148.){
    vec2 local=en-vec2(2146.,-78.);
    vec2 axis=vec2(${streetCos},${streetSin});
    vec2 q=vec2(dot(local,axis),dot(local,vec2(-axis.y,axis.x)));
    float slow=noise(q*.061+.53*joint);
    float edge=.66*(clumps-.5)+.19*(joint-.43)+.028*grain;
    float greenYard=smoothstep(-100.8,-99.7,q.y+edge)*(1.-smoothstep(-66.,-53.,q.y+edge*8.));
    greenYard*=smoothstep(-413.,-410.5,q.x+edge)*(1.-smoothstep(-142.,-113.,q.x));
    float terrace=smoothstep(-154.,-146.,q.y+edge*4.)*(1.-smoothstep(-116.,-114.,q.y+edge));
    terrace*=smoothstep(-293.,-285.,q.x+edge*3.)*(1.-smoothstep(-173.,-140.,q.x));
    float verge=smoothstep(-129.,-114.,q.y+edge)*(1.-smoothstep(-98.,-93.,q.y+edge));
    verge*=smoothstep(-431.,-392.,q.x)*(1.-smoothstep(-154.,-110.,q.x));
    float lawn=max(greenYard,max(terrace,.87*verge));
    float damp=smoothstep(.06,.93,.64*slow+.48*clumps+.14*(joint-.5));
    float openSite=1.-smoothstep(15.2,19.7,abs(q.x+331.)+edge);
    float pale=clamp(.17+.26*openSite+.32*(1.-damp)+.14*verge-.18*terrace+.085*grain,.0,.84);
    float cut=sin((q.x+q.y*.019+edge*.22)*2.31);
    vec3 leaf=mix(vec3(.224,.281,.105),vec3(.372,.408,.165),damp);
    vec3 sod=mix(leaf,vec3(.505,.442,.276),pale);
    float fibre=clamp(.61*grassShade+.17*grain+.24*shingle+.145*grit,-.4,.46);
    sod*=1.+fibre+(.014+.011*(1.-verge))*cut+.069*(slow-.52);
    float fraction=min(.921,lawn)*smoothstep(.72,.95,norm.y)*smoothstep(2.3,4.1,pos.y);
    albedo=mix(albedo,sod,fraction);
    h=mix(h,.077*fibre+.013*grit+.003*cut,.76*fraction);
    rockHeight*=1.-.78*fraction;
  }
`
