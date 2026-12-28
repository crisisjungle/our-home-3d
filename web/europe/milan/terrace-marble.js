// The ordinary CARVE and WEATHER cases read stone coordinates, leaving
// both UV slots free. Label only the measured G61 and G62 components.
// Preserve the material code, in particular the AO weight on the carving.
import {CARVE,WEATHER} from './stone.js'
export function labelled(b,id,part,draw){
  const start=b.uv.length
  draw()
  for(let i=start;i<b.uv.length;i+=3){
    if(b.uv[i+2]!==CARVE&&b.uv[i+2]!==WEATHER)continue
    b.uv[i]=-id
    b.uv[i+1]=part
  }
}

// Reuse a neutral area of the attic texture at its original resolution.
// No new sampler, UV changes to the other plates or extra draw calls.
export function packConsole(attic,swatches,north,reveals){
  const canvas=document.createElement('canvas')
  canvas.width=attic.image.width
  canvas.height=attic.image.height
  if(canvas.width!==1536||canvas.height!==2048||
    swatches.image.width!==288||swatches.image.height!==176)throw Error('Console atlas size')
  const ctx=canvas.getContext('2d',{alpha:false})
  ctx.drawImage(attic.image,0,0)
  ctx.drawImage(swatches.image,736,300)
  // Keep every non-walk patch in the existing atlas untouched.
  if(north.image.width!==1536||north.image.height!==320)throw Error('North walk atlas size')
  ctx.drawImage(north.image,0,1024)
  if(reveals.image.width!==480||reveals.image.height!==216)throw Error('North jamb atlas size')
  ctx.drawImage(reveals.image,1032,274)
  reveals.dispose()
  north.dispose()
  attic.image=canvas
  attic.needsUpdate=true
  swatches.dispose()
}

// Relative stone colour from Strebewek 10. The light and rust-stained
// blocks exchange sides below the figures. Mirror the small samples on
// the tangent plane. The transition across the arrises stays continuous.
export const consoleMarble=`
if((abs(faceType-12.)<.5||abs(faceType-8.)<.5)&&
   vMilan.x< -60.5&&vMilan.x> -62.5&&vMilan.y>.5&&vMilan.y<6.5){
  bool first=vMilan.x> -61.5;
  float part=vMilan.y;
  vec2 delta=p.xz-vec2(first?30.4:40.,19.25);
  float azimuth=atan(delta.x,-delta.y);
  float radius=length(delta);
  vec2 xy=vec2(azimuth*.85+.43*radius,p.y-42.69);
  vec3 grain=chisel(xy/vec2(.591,.519),vec2(0.,0.));
  vec3 stain=chisel(xy/vec2(.497,.88),vec2(0.,1.));
  float scale=1.;
  float wear=.0;
  float relief=1.;
  vec3 fresh=first?vec3(2.08,2.096,2.012):vec3(1.826,1.782,1.672);
  vec3 worn=vec3(1.994,1.667,1.169);
  if(part<1.5){
    // The pale stem and the weathered gable have a distinct seam.
    float upper=smoothstep(45.49,45.51,p.y);
    wear=first?1.-smoothstep(43.978,44.05,p.y):upper;
    if(first){
      // A paler strip runs down the centre between the older crockets.
      vec2 tangent=vec2(-.9025853,-.4305111);
      wear*=.285+.715*smoothstep(.012,.05,abs(dot(delta,tangent)));
      scale=1.-.423*upper;
    }
    else{
      worn=vec3(1.204,.953,.652);
      fresh*=mix(vec3(.824,.811,.793),vec3(1.),smoothstep(44.55,44.94,p.y));
      fresh*=1.+.115*smoothstep(44.1,44.229,p.y)*(1.-smoothstep(44.316,44.434,p.y));
    }
  }else if(part<2.5){
    // Preserve the modelling of the robes and faces under oblique light.
    wear=first?.18:.94;
    fresh=vec3(1.692,1.65,1.615);
    worn=vec3(1.317,1.074,.701);
    relief=.243;
  }else if(part<4.5){
    // Axial lantern, then its oblique neighbour. The pale uprights
    // stand on visibly older stone at the lower moulding.
    float foot=1.-smoothstep(43.706,43.875,p.y);
    wear=first?foot:mix(.51*foot,1.,step(3.5,part));
    if(!first)worn=vec3(2.128,1.858,1.474);
    else worn=vec3(1.751,1.418,.934);
    scale=1.-.12*(1.-smoothstep(43.05,43.51,p.y));
  }else if(part<5.5){
    wear=first?.847:.156;
    scale=first?.764:.977;
  }else{
    // Only the exposed return, fading before the far side of the shaft.
    scale=1.-smoothstep(.65,1.25,abs(azimuth-(first?.35:-.29)));
    wear=.744;
    worn=vec3(1.553,1.216,.769);
  }
  bool blade=!first&&part<1.5&&p.y>45.49;
  float cell=blade?0.:(wear<.5?1.:(first?3.:2.));
  vec2 tile=xy/vec2(.167,.568);
  if(blade)tile=vec2((xy.x+.229)/.144,(46.239-p.y)/.694);
  vec2 sampleSize=vec2(55.,-159.)/atticSize;
  vec2 start=vec2(744.5+cell*72.,1739.5)/atticSize;
  vec2 uv=start+sampleSize*(1.-abs(fract(tile*.5)*2.-1.));
  vec3 detail=textureGrad(uAttic,uv,dFdx(tile)*sampleSize,dFdy(tile)*sampleSize).rgb/.423;
  // Dark pores carry little chromatic information. Keep the relative
  // contrast, suppress the colour cast in the darkest part of the stone.
  detail=mix(vec3(detail.g),detail,.216);
  float mineral=clamp(.82*grain.g+.18*stain.g,.695,1.362);
  float deposit=clamp(stain.g,.594,1.32);
  vec3 calcite=fresh*mix(1.,mineral,.404);
  vec3 patina=worn*mix(1.,deposit,.489)*mix(.92,1.054,mineral);
  vec3 stone=mix(calcite,patina,wear)*mix(vec3(1.),clamp(detail,.159,1.81),
    (blade?.644:.387)*relief*smoothstep(.0,.08,abs(wear-.5)));
  diffuseColor.rgb*=mix(vec3(1.),stone,scale*(1.-.71*uNight));
  carveHeight+=scale*relief*(.00042*(grain.g-1.)+.00082*(detail.g-1.));
}
`
