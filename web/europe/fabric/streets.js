import * as T from 'three'
import {southCorner} from '../prague/svSouth/approach.js'
import {roadEvidence} from './roadEvidence.js'
import street from './streets.webp'
import {northGarden,northPaving} from './northGarden.js'
import {knights} from './knights.js'
import stones from './setts.webp'
import squareStones from './eastSquare.webp'
import squareCentre from './oldSquare.webp'
import {eastSquare} from './eastSquare.js'

// The two spare texture units on the terrain hold (a) registered street
// direction and finish, and (b) the stone samples and the red-star insignia.
// The original two rows of the atlas keep their own UV coordinate system.
const detail=`
uniform sampler2D pavingFootprints, pragueSetts;
// Paired granite samples store albedo in R and two surface slopes in
// G,B. Preserve joint contrast on a grazing view without forcing level 0.
// Coarse colour is read from the same stone survey at a wider scale.
float graniteLuma(vec2 metres,vec2 ax,vec2 ay){
  const vec2 origin=vec2(776.,8.)/vec2(1536.,4096.);
  const vec2 extent=vec2(752.)/vec2(1536.,4096.);
  vec2 pace=vec2(1.98,1.76);
  vec2 stepUV=extent/pace;
  vec3 joint=textureGrad(pragueSetts,origin+fract(metres/pace)*extent,
    ax*stepUV*.78,ay*stepUV*.78).rgb-.502;
  vec3 broad=textureGrad(pragueSetts,origin+fract(metres/(pace*3.73))*extent,
    ax*stepUV*.366,ay*stepUV*.366).rgb-.502;
  float relief=dot(joint,vec3(2.97,-.46,1.036));
  return clamp(1.+relief+dot(broad,vec3(.522,-.131,.188)),.19,1.975);
}
vec4 settDetail(vec2 uv,vec2 dx,vec2 dy){
  const vec2 span=vec2(1.,3./8.);
  return textureGrad(pragueSetts,uv*span,dx*span,dy*span);
}
`
const paving=`
{
  float nearStreet=1.-smoothstep(23.,69.,distance(cameraPosition,praguePosition));
  vec2 atlasUV=P/vec2(2560.,1600.)+.5;
  vec3 way=texture2D(pavingFootprints,atlasUV).rgb;
  // The low five bits give the source for the visitor's ground lookup.
  int family=int(floor((way.r*255.+.5)/32.));
  vec2 gradX=dFdx(P),gradY=dFdy(P);
  if(family==6 && pragueCliffUv.x<=0.){
    // The directions and phase are fitted from the August orthoimage.
    // Each 3.50 m unit contains 3 x 3 large slabs and a darker band.
    mat2 toCourt=mat2(.7392,-.6734,.6734,.7392);
    vec2 q=toCourt*(P-vec2(-799.29,-407.55));
    vec2 k=mod(q,3.5);
    vec2 mainBand=min(k,3.5-k);
    vec2 d=min(abs(k-1.25),abs(k-2.25));
    float fw=max(.001,max(length(gradX),length(gradY))*.63);
    float band=1.-smoothstep(.26-fw,.26+fw,min(mainBand.x,mainBand.y));
    vec2 line=min(abs(mainBand-.26),d);
    float joint=1.-smoothstep(-.002,.009+fw,min(line.x,line.y));
    vec2 cell=floor(q/3.5)*5.+floor(k+.75);
    float brightness=fract(sin(dot(mod(cell,100.),vec2(32.58,77.31)))*117.421);
    float strength=1.-smoothstep(19.,71.,distance(cameraPosition,praguePosition));
    float gr=1.-smoothstep(.013,.116,c.g-c.r);
    // The court slabs have a fine grain between joints. Avoid importing
    // joints from a different street. Use the local colour variation in
    // one registered paving stone and the surveyed course widths.
    vec2 grainPatch=vec2(.021,.027)+.079*(.5+.5*cos(3.141593*q*1.513));
    vec3 grain=settDetail(grainPatch,gradX*.079,gradY*.079).rgb;
    float grainAmt=(grain.r-.5)*.437+(grain.g-grain.b)*.166;
    c*=mix(1.,1.035-band*.145-joint*.38+(brightness-.5)*.071+grainAmt,strength*gr);
  }else if(family>0 && nearStreet>.001 && pragueCliffUv.x<=0.){
    float present=pragueOriginal ? 1. : 1.-texture2D(replacement,atlasUV).r;
    float theta=way.g*3.14159265;
    vec2 bearing=vec2(cos(theta),sin(theta));
    if(family==2)bearing=vec2(.02379,-.99972);
    mat2 move;
    move=mat2(bearing.x,-bearing.y,bearing.y,bearing.x);
    vec2 metres=vec2(1.53,1.40),patchOrigin=vec2(0.);
    if(family==2){metres=vec2(.99,.88);patchOrigin=vec2(.5,0.);}
    // Neutral small blocks. The dark centred Valdštejnská mosaic has
    // its own surveyed mesh. Do not stamp it into every paved sidewalk.
    if(family==3||family==5){metres=vec2(.91,1.26);patchOrigin=vec2(0.,1.);}
    if(family==4){metres=vec2(1.20);patchOrigin=vec2(.5);}
    vec2 worldUV=(move*P)/metres*.5;
    vec2 interval=vec2(752./1536.);
    vec2 coord=patchOrigin+vec2(8./1536.)+fract(worldUV)*interval;
    vec3 pebble=settDetail(coord,move*gradX/metres*.5*interval,move*gradY/metres*.5*interval).rgb;
    float strain=dot(pebble.gb-.502,vec2(-.25,.49));
    float amp=family==2?1.27:family==5?1.69:family==4?1.50:family==3?.83:1.19;
    float lum=clamp(1.+(pebble.r*1.99-1.)*amp+strain,.19,2.13);
    // In the low-altitude ortho the benches and their dark shadows
    // cover part of the pavement. Remove those ghost silhouettes under
    // the actual seats while retaining the local block spacing.
    vec2 hus=P-vec2(689.72,-135.11);
    float path=length(mat2(.942,.334,-.334,.942)*hus*vec2(.837,1.));
    float seats=1.-smoothstep(13.85,16.1,path);
    c=mix(c,vec3(.188,.187,.184),seats*nearStreet*.884);
    float green=1.-smoothstep(.025,.14,c.g-c.r);
    float strength=green*nearStreet*way.b*present;
    // A survey car, tram track or crosswalk is not a stone joint.
    strength*=1.-.65*smoothstep(.04,.31,max(c.r,c.b)-c.g);
    // Leave the concentric mosaic of the astronomical clock unobscured.
    vec2 dial=mat2(.90276234,.43013970,-.43013970,.90276234)*(P-vec2(659.1,-53.875))-vec2(.1598,2.2164);
    strength*=smoothstep(1.734,1.806,length(dial));
    c*=mix(1.,lum,strength);
  }
  // IPR 5 cm survey near the west portals on Malostranské náměstí.
  // Registration and phase derive from 2D autocorrelation of the actual
  // white eyes at the four-way joints. No synthetic variation of the motif.
  if(abs(P.x+647.)<24. && abs(P.y+162.)<28.){
    vec2 delta=P-vec2(-631.875,-173.075);
    mat2 fit=mat2(.77234367,.80014397,.78455627,-.76475786);
    vec2 q=fit*delta-vec2(.31250,.88125);
    vec2 f=abs(fract(q+.5)-.5);
    float fw=clamp(max(length(gradX),length(gradY))*.597,.005,.371);
    float gutter=smoothstep(.375-fw,.375+fw,max(f.x,f.y));
    float knot=smoothstep(.394-fw,.394+fw,min(f.x,f.y));
    float centre=1.-smoothstep(.119-fw,.119+fw,max(f.x,f.y));
    float graphite=max(gutter*(1.-knot),centre);
    vec2 uv=vec2(.00521,.50521)+fract((fit*delta)*.5)*.48958;
    vec3 grain=settDetail(uv,fit*gradX*.24479,fit*gradY*.24479).rgb;
    float contrast=clamp(1.+(grain.r-.5)*1.285+(grain.b-grain.g)*.48,.33,1.71);
    float fade=1.-smoothstep(.04,.215,fw);
    vec3 lightStone=vec3(.356,.335,.314);
    vec3 basalt=vec3(.096,.089,.087);
    vec3 mosaic=mix(lightStone,basalt,mix(.473,graphite,fade))*contrast;
    float south=1.-smoothstep(-151.2,-150.52,P.y+(P.x+632.)*.764);
    float north=smoothstep(-184.4,-183.94,P.y);
    float curb=dot(vec2(.99984,.01788),P-vec2(-633.02,-164.54));
    float block=dot(vec2(.99984,.01788),P-vec2(-640.64,-164.54));
    float amount=(1.-smoothstep(29.,66.,distance(cameraPosition,praguePosition)));
    float sidewalk=smoothstep(-.06,.02,curb);
    float setting=smoothstep(-.23,-.16,block)*south*north;
    // The summer orthophoto contains parked vehicles. Continue the grey
    // carriageway across their painted silhouettes, up to the curb stones
    // on the west side. The longitudinal separators follow the 2026 sheet.
    float s0=dot(vec2(.9996,-.0313),P-vec2(-664.56,-160.12));
    float lot=smoothstep(-.33,.4,s0)*(1.-smoothstep(-.09,.006,block))*
      smoothstep(-190.,-188.,P.y)*(1.-smoothstep(-145.685,-144.72,P.y));
    float lineDist=min(abs(block+.221),min(abs(block+5.761),min(abs(block+11.081),abs(s0-5.438))));
    float divider=(1.-smoothstep(.027,.073,lineDist))*smoothstep(-180.43,-179.911,P.y)*
      (1.-smoothstep(-149.993,-149.81,P.y));
    float road=clamp(1.+(settDetail(vec2(.00521)+.48958*fract(P*.35),gradX*.17136,gradY*.17136).r-.5)*2.01,.315,1.351);
    float strip=1.-smoothstep(.048,.124,min(abs(curb+.057),abs(block+.116)));
    vec3 base=mix(vec3(.129,.122,.119)*road,mosaic,sidewalk);
    base=mix(base,vec3(.291,.28,.262)*contrast,strip);
    float lotShade=1.-.223*clamp((-P.x-644.)*.069,0.,1.);
    vec3 cobbled=mix(vec3(.158,.156,.155),vec3(.316,.318,.321),divider)*road*lotShade;
    c=mix(c,cobbled,lot*(1.-smoothstep(42.,107.,distance(cameraPosition,praguePosition))));
    c=mix(c,base,setting*amount*.983);
    ${southCorner}
  }
  ${eastSquare}
  ${northGarden}
  ${northPaving}
  ${knights}
}
`
export async function roads(prague){
  const loader=new T.TextureLoader()
  const [mask,stone,east,centre]=await Promise.all([street,stones,squareStones,squareCentre].map(src=>loader.loadAsync(src)))
  prague.roadEvidence=await roadEvidence(mask.image)
  // The new row shares the existing terrain sampler. Scale every lookup
  // by the same atlas height, including the apron of the imported cities.
  const sheet=document.createElement('canvas')
  const w=stone.image.width,h=stone.image.height
  if(w!==1536||h!==2304||east.image.width!==w||east.image.height!==512||centre.image.width!==w||centre.image.height!==1280)throw Error('Unexpected street sheet dimensions')
  sheet.width=w;sheet.height=h+east.image.height+centre.image.height
  const ctx=sheet.getContext('2d',{alpha:true})
  ctx.drawImage(stone.image,0,0)
  ctx.drawImage(east.image,0,h)
  ctx.drawImage(centre.image,0,h+east.image.height)
  east.dispose();centre.dispose()
  stone.image=sheet;stone.needsUpdate=true
  mask.flipY=stone.flipY=false
  mask.minFilter=mask.magFilter=T.NearestFilter
  mask.generateMipmaps=false
  stone.anisotropy=12
  if(prague.replacementStone)prague.replacementStone.setts=stone
  const mat=prague.group.getObjectByName('Praha · terrain').material
  const before=mat.onBeforeCompile.bind(mat),key=mat.customProgramCacheKey()
  mat.customProgramCacheKey=()=>key+'-streets'
  mat.onBeforeCompile=(shader,r)=>{
    before(shader,r)
    shader.uniforms.pavingFootprints={value:mask}
    shader.uniforms.pragueSetts={value:stone}
    shader.fragmentShader=detail+
      shader.fragmentShader.replace('diffuseColor.rgb *= c;',paving+'\ndiffuseColor.rgb *= c;')
  }
}
