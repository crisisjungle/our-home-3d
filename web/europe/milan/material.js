import * as T from 'three'
import {atticDrop} from './attic-frame.js'
import facade from './west.webp'
import westLights from './west-lights.webp'
import westArcade from './west-arcade.webp'
import westReturns from './west-returns.webp'
import {packWest,westPlateHeight,westArcadeHeight,westReturnHeight} from './west-lights.js'
import bronze from './portal.webp'
import {stoneSamples} from './vein.js'
import vein from './marble.webp'
import slabs from './terrace.webp'
import choir from './choir.webp'
import old from './apse-old.webp'
import apocalypse from './apse-apocalypse.webp'
import testament from './apse-new.webp'
import gates from './side.webp'
import flank from './flank.webp'
import flankTiles from './flank.json' with {type:'json'}
import weatherAtlas from './weather.webp'
import ridgeAtlas from './ridge.webp'
import ridgeTiles from './ridge-tiles.json' with {type:'json'}
import coveAtlas from './cove.webp'
import finialAtlas from './finials.webp'
import consolePlate from './terrace-console.webp'
import {consoleMarble,packConsole} from './terrace-marble.js'
import craft from './west-carvings.webp'
import transept from '../inside/wingGlass.webp'
import aisles from '../inside/aisles/windows.webp'
import attic from './attic.webp'
import northReveals from './north-reveals.webp'
import northStones from './north-stones.webp'
import forecourt from './sagrato.webp'
import {lamps} from './gilt.js'
import {sill as bayY,z as bayZ,scale as bayScale} from './north-frame.js'
import {northShader,northCourses} from './north-roof.js'
import {eaveHeight} from './nave-frame.js'
import {southShader,southCourses} from './south-roof.js'

// These are local measurements, unaffected by the orientation of the square.
// The 3D component uses the surrounding scene's hemispherical and sun lights
// including the standard shadow path. Only the stone and floodlights are local.
const vertex=`
attribute vec3 milanUv;
varying vec3 vMilan, vStone, vStoneNormal;
`
const project=`
vMilan=milanUv;
vStone=position;
vStoneNormal=normal;
#ifdef USE_INSTANCING
  vStone=(instanceMatrix*vec4(position,1.0)).xyz;
  vStoneNormal=normalize(mat3(instanceMatrix)*normal);
#endif
`
const marble=`
varying vec3 vMilan, vStone, vStoneNormal;
uniform sampler2D uWest, uPortal, uVein, uSlabs, uChoir, uSide, uGrain, uSagrato;
uniform sampler2D uOld, uTestament, uApocalypse, uCraft, uTrans, uAisles, uAttic;
uniform float uNight;
uniform vec3 uLampSite[21],uEyeLocal;
uniform vec4 uLampAim[21];
const vec2 sideSize=vec2(3072.,3328.);
const vec4 stainBox=vec4(${flankTiles.patina.map(k=>k.toFixed(1)).join(',')});
const vec2 atticSize=vec2(1536.,2048.);
// Photo samples were taken in the local bay frame before registration.
const float bayScale=${bayScale};
const float bayY=${bayY};
vec3 bayLocal(vec3 point,float axis){
  return (point-vec3(axis,bayY,${bayZ}))/bayScale+vec3(axis,25.835,-29.791);
}
const float westDetailHeight=${westPlateHeight.toFixed(1)};
const float corniceHeight=${westArcadeHeight.toFixed(1)};
const float returnHeight=${westReturnHeight.toFixed(1)};
const float westFullHeight=westDetailHeight+1632.+corniceHeight+returnHeight;
const vec2 westSize=vec2(2312.,westFullHeight);
const float leadTop=westDetailHeight-1031.;
${northShader}
${southShader}
${stoneSamples}
// The two bottom tiles are photographed stone grain. Above them are
// rain marks, soot and a separate small plaque. All repeats use metres.
vec3 chisel(vec2 uv,vec2 tile){
  vec2 k=vec2(352.)/vec2(2048.,4096.);
  vec2 pos=(tile+(16.+320.*fract(uv))/352.)*k;
  return textureGrad(uGrain,pos,dFdx(uv)*k,dFdy(uv)*k).rgb*2.15;
}
float falloff(float d,float softness){
  return 1.-smoothstep(0.,softness,abs(d));
}
`
const fragment=`
// UVs below are metres in each roof plane. The wider course across the pitch
// has a raised lip. Fine joints fade by pixel footprint, including at grazing angles.
float faceType=vMilan.z;
vec3 quarried=diffuseColor.rgb;
float wash=.0;
float carveHeight=.0;
vec3 p=vStone, dn=abs(vStoneNormal);
vec2 p2=dn.x>dn.z?p.zy:p.xy;
if(dn.y>.80)p2=p.xz;
vec2 q=p2/vec2(1.093,.454);
q.x+=mod(floor(q.y),2.)*.5;
float wallStone=step(24.6,p.y)*(1.-step(.18,dn.y))*step(faceType,.5);
if(wallStone>.5){
  // Bonding varies between courses. Joints are continuous across the
  // reverse face of the stair as well as the wall above the first walk.
  float row=floor(q.y);
  float span=.736+.59*quarry(vec2(75.,row));
  q.x=p2.x/span+quarry(vec2(38.,row));
}
vec3 dye=mineral(uVein,q,.925);
float joints=iJoint(q,vec2(.004,.012));
float weather=1.-.19*(1.-smoothstep(-.8,3.5,p.y));
float groove=iJoint(vMilan.xy,vec2(.004,.018));
float aisleDistance=9.6*abs(fract((p.x-1.6)/9.6+.5)-.5);
float z=abs(p.z);
float nave=step(.6,p.x)*step(p.x,77.8);
float counterfort=falloff(aisleDistance-.96,.89);
float wall=falloff(z-29.76,.338)+falloff(z-19.31,.318)+falloff(z-9.62,.312);
float arris=falloff(p.y-24.73,1.4)+falloff(p.y-45.3,1.37)+falloff(p.y-31.8,.88);
float patina=.53+.47*quarry(floor(q*vec2(1.,.48)));
vec3 neutral=vec3(1.085,1.114,1.207);
if(faceType<.5){
  float reveal=nave*wall*max(counterfort*.49,arris*.376);
  float contact=nave*max(falloff(z-19.31,.69)*falloff(p.y-27.79,1.27),falloff(z-9.62,.68)*falloff(p.y-35.13,1.68));
  diffuseColor.rgb*=neutral*dye*weather*(1.-joints*.373)*(1.-patina*(reveal+contact*.42));
  if(wallStone>.5){
    float k=quarry(floor(q)+vec2(51.,89.));
    float rose=quarry(floor(q)+vec2(18.,24.));
    float under=nave*step(8.,z)*step(z,12.)*
      max(.43*falloff(p.y-38.57,1.23),.351*falloff(p.y-44.713,.963));
    vec3 color=mix(vec3(.82,.927,1.127),vec3(1.109,.946,.887),rose);
    diffuseColor.rgb*=color*(.715+.372*k+.143*smoothstep(.86,.963,k))*(1.-under);
  }
}else if(faceType<1.5){
  bool sculpted=faceType>1.2;
  vec2 uv=vec2(vMilan.x,(sculpted?westDetailHeight*vMilan.y:westDetailHeight+1632.*vMilan.y)/westFullHeight);
  if(faceType>1.423)uv.y=1.-(1.-vMilan.y)*returnHeight/westFullHeight;
  else if(faceType>1.34)uv.y=1.-(returnHeight+(1.-vMilan.y)*corniceHeight)/westFullHeight;
  vec3 photo=texture2D(uWest,uv).rgb;
  // The two balcony figures have been lifted from the wall. Continue
  // the adjacent unoccupied courses behind the freestanding stone.
  if(!sculpted&&abs(p.x+.032)<.003&&z>2.77&&z<4.219&&p.y>19.93&&p.y<23.16){
    float t=smoothstep(2.77,2.943,z)*(1.-smoothstep(3.916,4.219,z));
    t*=smoothstep(19.93,20.222,p.y)*(1.-smoothstep(22.548,23.16,p.y));
    uv.x=.5+sign(p.z)*(4.042+.56*(z-2.77))/68.;
    photo=mix(photo,texture2D(uWest,uv).rgb,t);
  }
  diffuseColor.rgb*=photo;
  if(sculpted){
    diffuseColor.rgb*=vec3(1.079,1.043,1.018);
    totalEmissiveRadiance+=photo*(.249-.18*uNight);
    carveHeight=.004*photo.g;
  }
}else if(faceType<2.5){
  vec2 gate=vec2(.5*vMilan.x+(p.z>0.?.5:0.),vMilan.y);
  vec3 bronze=z>20.?texture2D(uSide,(vec2(.5,2240.5)+gate*vec2(1023.,1087.))/sideSize).rgb:texture2D(uPortal,vMilan.xy).rgb;
  if(z>1.63&&z<2.52&&p.y>7.77){
    // The two marble heads stand well ahead of the bronze. Mask the
    // occluders in the frontal plate when looking behind them from below.
    vec2 raw=(vec2(36.,19.)+vec2(428.,673.)*vec2(vMilan.x,1.-vMilan.y))*vec2(7.1,5550./782.);
    float inset=min(raw.x-1057.,2471.-raw.x);
    float crest=mix(246.,164.,smoothstep(2116.,2210.,raw.y));
    float margin=mix(crest,53.,smoothstep(2289.,2344.,raw.y));
    margin+=39.*falloff(raw.y-2401.,71.)+18.*falloff(raw.y-2249.,86.);
    float ramp=(1.-smoothstep(margin,margin+14.,inset))*(1.-smoothstep(2576.,2594.,raw.y));
    bronze=mix(bronze,vec3(.0025,.0031,.0028),ramp);
  }
  if(z>20.){
    diffuseColor.rgb*=bronze*vec3(.921,1.,1.087);
  }else{
    // The frontal plate contains a broad shadow on the south leaf.
    // Compensate before the real jamb casts its own moving shadow.
    float jamb=smoothstep(.89,2.09,p.z)*(1.-smoothstep(7.49,8.37,p.y));
    float facet=smoothstep(.014,.107,bronze.g);
    vec3 patina=mix(vec3(.714,.957,1.067),vec3(.873,1.002,1.019),facet);
    diffuseColor.rgb*=bronze*patina*(1.+1.02*jamb);
  }
  carveHeight=bronze.g*.00813;
}else if(faceType>3.32&&faceType<3.5){
  // Wwheel records the lead on the three north lancets by day.
  // im186L records the broad pools of transmitted light at night.
  vec2 q=clamp(vec2((p.z+15.1605)/2.683,(24.29267-p.y)/2.03167),.004,.996);
  vec3 lead=texture2D(uWest,(vec2(1350.,leadTop)+q*vec2(274.,-178.))/westSize).rgb;
  vec3 glass=texture2D(uWest,vec2(vMilan.x,vMilan.y*westDetailHeight/westFullHeight)).rgb;
  diffuseColor.rgb*=lead*1.4+vec3(.008,.011,.014);
  totalEmissiveRadiance+=mix(vec3(.007,.008,.011),.364*glass*vec3(1.,.914,.845),uNight);
}else if(faceType>3.2&&faceType<3.5){
  // Daylight is reflected by nearly opaque leaded lights. Only a small
  // fraction of the transmitted colour is visible from the piazza.
  vec3 glass=texture2D(uWest,vec2(vMilan.x,vMilan.y*westDetailHeight/westFullHeight)).rgb;
  float value=dot(glass,vec3(.21,.72,.07));
  vec3 haze=vec3(.024,.028,.034)+.01*value+.012*glass;
  if(z<1.92&&p.y>32.8&&p.y<35.89){
    vec2 q=vec2((p.z+1.66)/3.32,(35.89-p.y)/2.79);
    vec3 lead=texture2D(uWest,vec2(1010.,leadTop)/westSize+
      clamp(q,.004,.996)*vec2(326.,-218.)/westSize).rgb;
    haze=.55*haze+lead*1.178;
  }
  diffuseColor.rgb*=haze;
  totalEmissiveRadiance+=mix(haze*.433,.364*glass*vec3(1.,.914,.845),uNight);
}else if(faceType<3.5){
  vec2 cell=p2*vec2(4.,5.);
  vec2 uv=floor(cell);
  float a=quarry(uv),b=quarry(uv+67.);
  vec3 tint=mix(vec3(.34,.20,.1),vec3(.035,.14,.39),smoothstep(.19,.74,b));
  float lead=iJoint(cell,vec2(.052));
  diffuseColor.rgb*=.82+.41*a-.46*lead;
  totalEmissiveRadiance+=uNight*(tint*(.2+.62*a)+vec3(.046,.027,.011))*(1.-.84*lead);
}else if(faceType<4.5){
  vec3 plate=bayLocal(p,64.);
  vec2 tile=vMilan.xy;
  float root=nave*step(20.,p.y)*falloff(aisleDistance,.843);
  float slope=step(.006,1.-dn.y);
  float aisle=slope*step(p.z<0.?23.4:24.,p.y)*step(p.y,35.22);
  tile.x+=aisle*.327*mod(floor(tile.y),2.);
  // The four observed courses run across one south bay. Their seams do
  // not restart when they reach the edge of the level terrace walk.
  bool south=p.x>30.4&&p.x<40.&&p.z>${southCourses.at(-1)}&&p.z<=29.59&&p.y<27.33;
  bool observed=south&&p.z<=${southCourses[0]};
  bool north=plate.x>59.2&&plate.x<68.8&&plate.z< -${northCourses[2]}&&plate.z>=-29.59&&plate.y<27.33;
  bool margin=north&&-plate.z>=northOuter(plate.x);
  float count=0.;
  if(observed){
    tile=southPanel(p.x,p.z);
    count=tile.y>=1.&&tile.y<3.?11.:12.;
    aisle=1.;
  }else if(south){
    tile=vec2(southMargin(p.x),(29.59-p.z)/(29.59-${southCourses[0]}));
    aisle=1.;
  }
  if(north){
    if(margin)tile=vec2((plate.x-59.2)/9.6,(29.59+plate.z)/(29.59-northOuter(plate.x)));
    else tile=northPanel(plate.x,-plate.z);
    count=12.;
    aisle=1.;
  }
  float edge=abs(fract(tile.y+.5)-.5);
  vec3 veneer=mineral(uSlabs,tile,.822);
  if(aisle>.5){
    // Two fine raised ridges parallel to the fall of the roof. Keep the
    // waterproof overlap transverse. The pairs have distinct highlights.
    float f=max(fwidth(tile.x),.0001);
    float joint=abs(fract(tile.x+.5)-.5);
    float split=falloff(joint-.031,.012+.48*f)*min(1.,.039/f);
    float cap=falloff(joint-.051,.009+.43*f)*min(1.,.024/f);
    float grime=quarry(floor(tile)+vec2(17.91,5.27));
    float patched=0.;
    // New white stones are clustered in a conspicuous bay facing the
    // royal palace. Register them against the two outer pier axes.
    if(p.x>11.2&&p.x<20.8&&p.z>19.3){
      vec2 m=floor(tile);
      if((m.x==22.&&m.y>=1.&&m.y<5.)||(m.x==19.&&m.y==1.)||
         (m.x==17.&&m.y==2.)||(m.x>=14.&&m.x<=16.&&m.y==3.))patched=1.;
    }
    vec3 old=vec3(.72,.674,.636)*(.67+.568*grime);
    vec3 fresh=vec3(1.269,1.308,1.357);
    if(margin){
      vec2 uv=(vec2(11.,1275.)+tile*vec2(1465.,66.))/atticSize;
      vec3 local=texture2D(uAttic,vec2(uv.x,1.-uv.y)).rgb;
      veneer=mix(veneer,local*1.247,.89);
      cap=0.;
      split=0.;
    }else if(north){
      vec2 size=vec2(124.,116.)/atticSize;
      vec2 uv=vec2(8.,1032.)/atticSize+(floor(tile)+.036+.928*fract(tile))*size;
      uv.y=1.-uv.y;
      vec3 local=textureGrad(uAttic,uv,dFdx(tile)*size*vec2(.928,-.928),dFdy(tile)*size*vec2(.928,-.928)).rgb;
      vec3 stone=clamp(local*1.41,.088,1.284);
      veneer=mix(veneer,stone,tile.y<1.?.96:.816);
      // Slot is centred precisely under its two stone lips.
      split=falloff(joint-.053,.009+.23*f)*min(1.,.022/f);
      cap=falloff(joint-.029,.012+.29*f)*min(1.,.024/f);
    }else if(south&&!observed){
      // The masonry between the broad row and the foot of the sill
      // has straight butt joints, without the paired arrises below.
      veneer*=vec3(.708,.468,.376)*(.748+.291*grime);
      cap=0.;
      split=0.;
    }else if(observed&&tile.x>=0.&&tile.x<count){
      vec2 size=vec2(84.,124.)/atticSize;
      // Four partial source patches retain hard-edged cast shadows.
      // Sample a smaller, clear part of each of those same stones so
      // that the silhouette of the finials does not follow the sun.
      vec2 origin=vec2(.04),extent=vec2(.92);
      if(tile.y<1.){
        float block=floor(tile.x);
        if(block==5.)extent.x=.536;
        if(block==7.){origin.x=.532;extent=vec2(.428,.279);}
        if(block==9.)extent.y=.316;
        if(block==10.){origin.x=.68;extent=vec2(.28,.18);}
      }
      vec2 uv=(vec2(512.,516.)/atticSize)+(floor(tile)+origin+extent*fract(tile))*size;
      uv.y=1.-uv.y;
      vec2 scaling=size*extent*vec2(1.,-1.);
      vec3 local=textureGrad(uAttic,uv,dFdx(tile)*scaling,dFdy(tile)*scaling).rgb;
      veneer=mix(veneer,clamp(local*2.42-.289,.153,1.68),.895);
      // The first course immediately inside the rail is noticeably
      // darker and redder than the repairs on the next three courses.
      if(tile.y<1.)veneer*=vec3(.701,.453,.395);
    }else veneer*=mix(old,fresh,patched);
    if(north){
      float edgeShade=smoothstep(59.81,63.31,plate.x);
      float soot=margin?.788:(.679+.256*edgeShade);
      veneer*=vec3(.613,.836,1.19)*soot;
    }
    veneer*=1.-.567*split+.37*cap;
    groove=iJoint(tile,vec2(.008,.009));
    carveHeight+=.0043*cap-.0052*split;
  }
  diffuseColor.rgb*=neutral*veneer*(1.-.64*groove)*(1.-.287*root)
    *(1.-.217*(1.-smoothstep(.0,.093,edge)));
}else if(faceType<5.5){
  if(p.y>41.65&&p.y<41.82&&p.x>.793&&p.x<1.627&&abs(z-8.984)<.105)
    totalEmissiveRadiance+=vec3(.87,.626,.262);
}else if(faceType>5.5&&faceType<6.5){
  // Gold reflections and the local projectors are evaluated once
  // normals and the shadowed directional light are available.
  totalEmissiveRadiance+=diffuseColor.rgb*.031;
}else if(faceType>36.5){
  // Individual pieces on the central roof. Only fine grain repeats,
  // at a fixed scale even on the strongly foreshortened surfaces.
  vec3 slip=texture2D(uGrain,vMilan.xy).rgb;
  vec3 grain=chisel(p2*vec2(1.37,1.64),vec2(0.));
  float wear=dot(slip,vec3(.244,.659,.097));
  if(faceType>42.5){
    vec3 base=slip*vec3(2.45,2.72,2.98);
    diffuseColor.rgb*=mix(vec3(.318,.276,.254),base,.69)*mix(vec3(1.),grain,.246);
  }else if(faceType>41.5){
    float grip=clamp((faceType-42.)/.38,0.,1.);
    vec3 cut=mix(vec3(.339,.296,.259),slip*vec3(1.6,1.63,1.67),.83*grip);
    diffuseColor.rgb*=cut*mix(vec3(1.),grain,.132);
  }else if(faceType>39.5){
    // Marble reliefs, gilded fixings and the dark commemorative tablet.
    // The interior of the label already contains photographed black glass.
    diffuseColor.rgb*=mix(slip,vec3(wear),.076)*(faceType>40.5?vec3(1.1):vec3(1.255,1.295,1.348));
  }else if(faceType>37.5){
    float mortar=iJoint(vec2(faceType,.5),vec2(.012,0.));
    diffuseColor.rgb*=slip*vec3(1.018,1.098,1.206)*mix(vec3(1.),grain,.095);
    diffuseColor.rgb*=1.-mortar*.35;
  }else{
    diffuseColor.rgb*=mix(slip,vec3(wear),.195)*vec3(1.37,1.411,1.475)*mix(vec3(1.),grain,.136);
    if(p.z< -18.94&&p.z> -25.23&&p.y<37.)diffuseColor.rgb*=vec3(1.24,1.176,1.123);
  }
  carveHeight=.00185*(wear-.43)+.0011*(grain.g-1.);
}else if(faceType>33.5){
  vec3 colour=texture2D(uSide,vMilan.xy).rgb;
  float grey=dot(colour,vec3(.244,.659,.097));
  float figure=step(34.5,faceType);
  vec3 grain=chisel(p2*vec2(1.34,1.81),vec2(.0,.0));
  vec3 fine=mix(vec3(1.),grain,.31+.25*figure);
  if(faceType>35.5){
    // On the free-standing support it is the folds that cast shadows.
    // Retain part of the photograph's fine tonal modulation without
    // casting the photographed shadows a second time across the face.
    vec3 block=colour*vec3(1.85,1.99,2.036);
    diffuseColor.rgb*=mix(vec3(.962,.956,.945),block,.61)*fine;
    carveHeight=(grey-.39)*.0067+(grain.g-1.)*.0017;
  }else{
    vec3 marble=mix(colour,dye,.127+.117*figure);
    diffuseColor.rgb*=marble*mix(vec3(1.086,1.079,1.104),vec3(.854,.835,.825),figure)*fine*(1.-.36*joints*(1.-figure));
    totalEmissiveRadiance+=colour*(.105-.043*figure)*(1.-.85*uNight);
    carveHeight=(grey-.36)*(.0037+.0058*figure)+(grain.g-1.)*.002;
  }
}else if(faceType>31.5){
  // Individual negative and projector on each splayed return. A
  // sample outside a narrow stone bead must never turn it into glass.
  vec2 uv=vec2(.25*step(32.5,faceType),.5)+clamp(vMilan.xy,.002,.998)*vec2(.25,.5);
  vec3 col=texture2D(uChoir,uv).rgb;
  float grey=dot(col,vec3(.263,.655,.082));
  vec3 mineral=mix(.22*dye+.049,col,smoothstep(.018,.082,grey));
  diffuseColor.rgb*=mineral*vec3(1.31,1.344,1.418)+.036*dye;
  totalEmissiveRadiance+=mineral*(.242-.161*uNight);
  carveHeight=(grey-.32)*.0022;
}else if(faceType>30.5){
  vec2 uv=.5+.5*clamp(vMilan.xy,.0004,.9996);
  vec3 col=texture2D(uChoir,uv).rgb;
  diffuseColor.rgb*=col*vec3(1.22,1.265,1.344);
  totalEmissiveRadiance+=col*(.212-.152*uNight);
  carveHeight=.002*(col.g-.31);
}else if(faceType>29.5){
  // Project the jointly exposed marble on the east jambs and wheel.
  // The aperture below it has its own glass and emission. Keep a
  // faint bounce in the inner grooves when the stone shades itself.
  vec2 basis=clamp(vMilan.xy,vec2(.251,.002),vec2(.999,.998));
  vec3 col=texture2D(uChoir,basis*vec2(1.,.5)).rgb;
  float gain=mix(1.9,1.42,smoothstep(.31,.94,col.g));
  diffuseColor.rgb*=col*vec3(1.,1.017,1.053)*gain+.016*dye;
  totalEmissiveRadiance+=col*(.329-.246*uNight);
  carveHeight=(col.g-.32)*.00187;
}else if(faceType>27.7){
  // The ground above San Giovanni alle Fonti is laid in a broken bond.
  // Pink Baveno grain is independently filtered at actual stone scale.
  bool riser=faceType>28.5&&vMilan.y<1.5;
  bool stepFace=faceType>28.5;
  vec2 metric=p.xz;
  vec2 wear=metric/vec2(.934,.882);
  vec2 small=metric/.127;
  if(riser)small=vec2(vMilan.x,vMilan.y*.141)/.128;
  vec2 wh=vec2(1024.,640.),range=vec2(501.);
  vec3 grain=textureGrad(uSagrato,(vec2(5.5,133.5)+fract(small)*range)/wh,dFdx(small)*range/wh,dFdy(small)*range/wh).rgb;
  vec3 marks=textureGrad(uSagrato,(vec2(517.5,133.5)+fract(wear)*range)/wh,dFdx(wear)*range/wh,dFdy(wear)*range/wh).rgb;
  float course=metric.x/.493;
  float len=.942+.32*quarry(vec2(58.,floor(course)));
  vec2 slabs=vec2(course,metric.y/len+mod(floor(course),2.)*.5);
  if(stepFace)slabs=vec2(vMilan.x/2.784,vMilan.y);
  float block=quarry(floor(slabs)+vec2(11.,31.));
  float edge=iJoint(slabs,stepFace?vec2(.00162,.012):vec2(.0048,.0027));
  vec3 stone=mix(marks,grain,.57)*vec3(1.04,1.02,1.065);
  if(riser){
    float u=slabs.x;
    vec2 uv=vec2(fract(u),vMilan.y);
    vec2 off=vec2(512.*step(.5,block),64.*step(.5,quarry(vec2(floor(u),77.))));
    vec2 size=vec2(492.,44.)/wh;
    vec3 close=textureGrad(uSagrato,(vec2(10.,10.)+off)/wh+uv*size,dFdx(slabs)*size,dFdy(slabs)*size).rgb;
    stone=mix(stone,close*vec3(.937,.976,1.034),.856);
    stone*=.68+.32*smoothstep(.0,.18,uv.y);
    stone+=.05*smoothstep(.91,.974,uv.y);
  }
  // Outer perimeter of the underground baptistery, engraved, not inlaid.
  // Measured octagon fitted to the public visitor plan and TESS 12326.
  vec2 d=metric+vec2(13.918,6.049);
  vec2 h=abs(vec2(dot(d,vec2(.968148,-.25038)),dot(d,vec2(.25038,.968148))));
  float inc=abs(max(max(h.x,h.y),(h.x+h.y)*.707107)-8.91544);
  float ds=max(.0035,fwidth(inc));
  float cut=(1.-smoothstep(.008,.012+ds*.83,inc))*min(1.,.023/ds);
  float lip=(1.-smoothstep(.0,.009+ds,abs(inc-.017)))*min(1.,.01/ds);
  stone*=.921+.128*block;
  diffuseColor.rgb*=stone*(1.-.45*edge-.46*cut+.17*lip);
  carveHeight=.00041*grain.g+.00065*marks.g-.002*edge-.003*cut;
}else if(faceType>25.5){
  float drape=step(26.5,faceType);
  float mask=mix(1.,clamp((faceType-27.)/.39,0.,1.),drape);
  vec3 detail=texture2D(uAttic,vMilan.xy).rgb;
  vec3 relief=clamp(detail*1.936,.137,1.534);
  diffuseColor.rgb*=neutral*mix(vec3(1.),relief,mask);
  carveHeight=.0033*detail.g*mask;
}else if(faceType>24.5){
  totalEmissiveRadiance+=vec3(5.,4.68,4.11)*smoothstep(.12,.86,uNight);
}else if(faceType>6.5&&faceType<7.5){
  diffuseColor.rgb*=neutral*mix(dye,vec3(1.),.287)*(1.-joints*.292);
}else if(faceType>23.5){
  float t=clamp((19.24-z-2.387)/7.149,0.,1.);
  float drop=${(35.927-atticDrop).toFixed(3)}+4.262*t-p.y;
  vec2 uv=(vec2(674.,2040.)+vec2(t,-clamp(drop*.532,0.,1.))*vec2(848.,256.))/atticSize;
  vec3 stain=texture2D(uAttic,uv).rgb;
  float nearCap=(1.-smoothstep(1.184,1.862,drop))*smoothstep(.71,.909,dn.x);
  diffuseColor.rgb*=mix(dye*(1.-joints*.412)*(.498+.328*patina),stain*1.627,nearCap);
  carveHeight=.0023*stain.g*nearCap;
}else if(faceType>22.5){
  vec2 uv=(vec2(444.,1560.)+clamp(vMilan.xy,0.,1.)*vec2(204.,480.))/atticSize;
  float detail=texture2D(uAttic,uv).g;
  float facing=clamp((faceType-23.)*4.,0.,1.);
  diffuseColor.rgb*=neutral*mix(1.,clamp(detail*2.075,.126,1.346),.828*facing);
  carveHeight=.00187*detail*facing;
}else if(faceType>21.5){
  vec2 xy=clamp(vec2(.431+(z-17.48)/1.946,(p.y-${(35.944-atticDrop).toFixed(3)})/4.523),0.,1.);
  vec2 uv=(vec2(8.,1048.)+xy*vec2(416.,992.))/atticSize;
  vec3 facing=texture2D(uAttic,uv).rgb;
  vec3 fine=chisel(p2*vec2(1.642,1.847),vec2(1.,0.));
  diffuseColor.rgb*=mix(dye,clamp(facing*1.878,.22,1.51),dn.x*.852)*mix(vec3(1.),fine,.39);
  carveHeight=.00164*facing.g+.00061*fine.g;
}else if(faceType>20.5){
  // These windows retain the lead lines of the rectified photographs.
  // Viewed from the square daylight mostly reflects off the exterior.
  vec3 plate=texture2D(uAisles,vMilan.xy).rgb;
  float cloud=.73+.31*quarry(floor(p2*vec2(2.85,3.97)));
  diffuseColor.rgb*=vec3(.018,.021,.027)*cloud+.024*plate;
  totalEmissiveRadiance+=(.005+.162*uNight)*plate*vec3(1.,.922,.812);
}else if(faceType>19.5){
  vec2 uv=(vec2(373.,709.)+vMilan.xy*vec2(326.,166.))/vec2(2048.,4096.);
  float relief=texture2D(uGrain,uv).g;
  diffuseColor.rgb*=.221+1.103*relief;
  carveHeight=.0043*relief;
}else if(faceType>18.5){
  vec3 plate=texture2D(uTrans,vMilan.xy).rgb;
  float lead=iJoint(p2*vec2(4.0,5.0),vec2(.032));
  vec3 reflected=vec3(.011,.015,.02)*(.73+.39*quarry(floor(p2*vec2(3.,4.))));
  diffuseColor.rgb*=(reflected+.015*plate)*(1.-.41*lead);
  totalEmissiveRadiance+=(.002+uNight*.116)*plate*(1.-.42*lead);
}else if(abs(faceType-17.)<.5){
  // The net and lead divisions appear in the two east photographs.
  // Do not bake the bright mullions again onto the glass. The oblique
  // views must be able to see behind each of the rolls.
  vec2 pane=vMilan.xy;
  vec3 glass=texture2D(uApocalypse,pane).rgb;
  vec2 m=(vec2(.5,0.)-pane)*vec2(9.594749,-23.7);
  float net=iJoint(m*vec2(14.,13.),vec2(.018));
  vec2 xy=vec2(.375,0.)+vec2(m.x/14.24*.5+.125,(m.y-11.72)/16.74);
  vec2 st=vec2(.875+m.x/14.24*.25,(m.y+1.12)/15.3);
  vec3 front=texture2D(uChoir,vec2(xy.x,.5*clamp(xy.y,.003,.997))).rgb;
  vec3 low=texture2D(uChoir,vec2(st.x,.5*clamp(st.y,.003,.997))).rgb;
  vec3 col=mix(low,front,smoothstep(12.,12.74,m.y));
  float dark=1.-smoothstep(.027,.138,col.g);
  vec3 reflected=mix(vec3(.018,.016,.015),col,dark);
  vec3 light=vec3(.0049,.0052,.0053)+.011*glass+reflected*.867;
  diffuseColor.rgb*=light*(1.-.35*net);
  totalEmissiveRadiance+=(.007+uNight*.148)*glass*(1.-.33*net);
}else if(faceType>15.5){
  // View from the east. Each exposure was registered looking *out*
  // from the choir, hence the reversed horizontal axis in apse.js.
  vec2 pane=vMilan.xy;
  vec3 glass=faceType>17.5?texture2D(uOld,pane).rgb:texture2D(uTestament,pane).rgb;
  vec2 metric=(vec2(.5,0.)-pane)*vec2(9.594749,-23.7);
  float net=iJoint(metric*vec2(14.,13.),vec2(.021));
  vec3 reflection=vec3(.013,.016,.021)+.014*glass;
  diffuseColor.rgb*=reflection*(1.-.32*net);
  totalEmissiveRadiance+=(.011+uNight*.132)*glass*vec3(1.,.924,.803)*(1.-.25*net);
}else if(faceType>14.5){
  diffuseColor.rgb*=texture2D(uGrain,(vec2(245.,707.)+vMilan.xy*vec2(120.,170.))/vec2(2048.,4096.)).rgb;
}else if(faceType>13.5){
  float radial=iJoint(vec2(vMilan.x,.5),vec2(.007));
  float course=.79+.24*quarry(vec2(floor(vMilan.x),0.));
  vec3 deposits=chisel(vMilan.xy*vec2(.592,.84),vec2(1.,1.));
  diffuseColor.rgb*=mix(vec3(1.),deposits,.584)*course*(1.-radial*.62);
  carveHeight=(deposits.g-1.)*.0011;
}else if(faceType>12.5){
  diffuseColor.rgb*=texture2D(uGrain,(vec2(3.,707.)+vMilan.xy*vec2(232.,170.))/vec2(2048.,4096.)).rgb;
}else if(faceType>11.5){
  diffuseColor.rgb*=neutral;
}else if(faceType>10.5){
  float grit=quarry(floor(q*vec2(2.,.5)));
  float overhang=.35+.62*abs(vStoneNormal.y);
  diffuseColor.rgb*=dye*(.36+.46*grit+.26*patina)*(1.-.62*joints)*(1.-.29*overhang);
}else if(faceType>8.5){
  vec3 photo=faceType>9.5?texture2D(uCraft,vMilan.xy).rgb:texture2D(uPortal,vMilan.xy).rgb;
  diffuseColor.rgb*=photo*vec3(1.033,1.017,1.012);
  // The shielded pediment receives light from the pale stone below
  // it. Keep the teeth and carving lit in the shade under both returns.
  if(p.x<-.82&&z<3.17&&p.y>10.42&&p.y<16.04){
    float rim=smoothstep(10.42,11.12,p.y)*(1.-smoothstep(14.06,16.04,p.y));
    diffuseColor.rgb*=mix(vec3(1.),vec3(1.014,1.089,1.155),rim);
    totalEmissiveRadiance+=photo*vec3(.15,.182,.207)*rim*(1.-.88*uNight);
  }
  carveHeight=.00437*photo.g;
}else if(faceType>7.5){
  // Rain streaks and reddish undercuts of the transverse walls below
  // the gallery. Sheltered edges retain much darker deposits.
  float shield=quarry(floor(q+vec2(41.,15.)));
  float low=nave*step(19.,z)*(1.-smoothstep(26.,29.5,p.y));
  float plume=quarry(floor(q*vec2(7.,.25)));
  diffuseColor.rgb*=dye*(1.-joints*.412)*(.444+.393*patina+.21*shield-.19*plume);
  diffuseColor.rgb*=mix(vec3(1.01,.988,.963),vec3(.88,.623,.496),low);
}
// North bay, Moser c. Separate the two vertical planes and the
// weathered west plinth. The registered joints replace the generic
// bond there. Protruding carving and the opposite wall stay unmarked.
vec3 archPoint=bayLocal(p,64.);
if(archPoint.z< -19.6&&archPoint.z> -31.3&&archPoint.y>25.48&&archPoint.y<36.16&&abs(archPoint.x-64.)<5.78){
  bool east=archPoint.x>64.;
  float run=31.18+archPoint.z,h=archPoint.y-25.36;
  float pier=4.8-abs(archPoint.x-64.);
  float nearFace=(1.-smoothstep(.009,.016,abs(pier-.372)))*step(.996,dn.x);
  if(faceType<.5||abs(faceType-8.)<.5){
    bool lower=h<3.064;
    if(lower&&run>3.23&&run<11.574&&pier>-.46&&pier<.46){
      // Shaded skirting courses, almost black under the architrave.
      float exposed=smoothstep(3.4,7.94,run);
      float wear=clamp(chisel(archPoint.zy*vec2(.214,.317),vec2(1.,1.)).g,.341,1.304);
      vec3 granite=mix(vec3(.368,.446,.549),vec3(.714,.806,.963),exposed);
      diffuseColor.rgb=mix(diffuseColor.rgb,quarried*granite*(.467+.677*wear)*(1.-.329*joints),.81);
    }
    if(!east&&pier>-.52&&pier<.553&&run>1.62&&run<4.012){
      float drip=1.-smoothstep(1.89,3.64,h);
      diffuseColor.rgb*=vec3(.621,.69,.815)*(.993-.232*drip);
    }
    bool base=!east&&lower&&dn.x>.99&&
      (abs(pier-.337)<.007||abs(pier-.399)<.007);
    if(base||nearFace>.01){
      vec2 point=base?vec2((2.583-h)/1.497,(run-3.548)/2.086):
        (east?vec2((6.552-h)/3.026,(run-3.227)/.58):
              vec2((6.651-h)/3.431,(run-2.708)/1.096));
      vec2 start=base?vec2(1371.,279.):(east?vec2(1037.,393.):vec2(1037.,279.));
      vec2 size=(base?vec2(136.,206.):(east?vec2(324.,78.):vec2(324.,104.)))/atticSize;
      vec2 t=(start/atticSize+size*clamp(point,0.,1.));
      vec3 ashlar=textureGrad(uAttic,vec2(t.x,1.-t.y),dFdx(point)*size*vec2(1.,-1.),
         dFdy(point)*size*vec2(1.,-1.)).rgb/.43965;
      vec2 mask=smoothstep(vec2(-.017),vec2(.042),min(point,1.-point));
      float visible=mask.x*mask.y;
      vec3 stone=base?vec3(.345,.364,.419):(east?vec3(1.17,1.206,1.33):vec3(.719,.811,.933));
      float age=1.-smoothstep(2.83,3.67,h);
      if(base)stone*=.92+.47*age;
      diffuseColor.rgb=mix(diffuseColor.rgb,quarried*stone*mix(vec3(1.),ashlar,.877),visible);
      carveHeight+=visible*(ashlar.g-1.)*.00281;
    }
  }
  if(abs(faceType-12.)<.5||abs(faceType-14.)<.5||abs(faceType-8.)<.5){
    float wet=clamp(chisel(p2*vec2(.619,.713),vec2(1.,1.)).g,.227,1.24);
    float shoulder=1.-smoothstep(6.68,8.81,h);
    float tower=1.-smoothstep(1.17,1.607,abs(run-1.965));
    float proximity=1.-smoothstep(.489,1.145,abs(pier));
    float cover=mix(shoulder,tower,tower);
    float soil=mix(.648,.993,wet);
    vec3 tone=east?vec3(.973,1.013,1.079):vec3(.49,.534,.654);
    diffuseColor.rgb*=mix(vec3(1.),tone*soil,proximity*cover);
  }
}
// Local stains in Strebewek 10. The second and fifth carved leaves
// continue the weathered patches below the two shorter cover stones.
// Keep the marbling local to this apron when the same geometry repeats.
if((abs(faceType-12.)<.5||abs(faceType-26.)<.5)&&p.x>31.377&&p.x<39.023
   &&p.y>33.25&&p.y<34.47&&abs(p.z-19.223)<.162){
  bool endStone=p.x>37.836;
  bool insert=(p.x>37.03&&p.x<37.395)||(p.x>33.032&&p.x<33.462);
  bool foot=p.y<33.513&&p.x>36.523&&p.x<37.395;
  if(endStone||insert||foot){
    vec3 ore=chisel(p2/vec2(.358,.429),vec2(1.,1.));
    float stain=clamp(.754+(1.-ore.g)*.744,.318,1.);
    vec3 oxide=endStone?vec3(.646,.459,.345):vec3(.55,.35,.271);
    if(p.y>34.39&&insert)oxide=vec3(.953,.926,.915);
    diffuseColor.rgb*=mix(vec3(1.),oxide*clamp(.55+.43*ore,.48,1.55),stain);
  }
}
// The grain is resolved at roughly a millimetre per texel. The
// larger ochre crusts belong to the sheltered parts of the arch only.
float closeRange=1.-smoothstep(12.,41.,length(vViewPosition));
if(closeRange>0.&&(faceType<.5||abs(faceType-4.)<.5||abs(faceType-7.5)<1.||abs(faceType-11.)<1.5)){
  vec3 fines;
  float weight=.625;
  if(faceType>11.5){
    // Smoothly blend the three projections across faces, knobs and curls.
    vec3 k=dn*dn;k*=k;k/=max(dot(k,vec3(1.)),.001);
    vec3 stonePos=p*2.857;
    fines=chisel(stonePos.zy,vec2(0.,0.))*k.x+
          chisel(stonePos.xz,vec2(1.,0.))*k.y+
          chisel(stonePos.xy,vec2(0.,0.))*k.z;
    weight=.572;
  }else{
    fines=chisel(p2*vec2(1.642,1.847),vec2(1.,0.));
    if(abs(faceType-10.)<.5)weight=.392;
    if(abs(faceType-4.)<.5){
      fines*=mix(vec3(1.),chisel(p2*1.146,vec2(0.)),.39);
      weight=.68;
    }
    if(abs(faceType-8.)<.5||faceType>10.5){
      float hanging=step(10.5,faceType);
      vec2 cell=mix(vec2(.85,.453),vec2(1.537,1.329),hanging);
      vec2 raw=p2*cell;
      raw.x+=.051*sin(raw.y*3.68+raw.x*.571);
      vec3 dark=chisel(raw,vec2(hanging,1.));
      dark=mix(dark,vec3(1.),.263+.237*cos(raw.x*2.91+raw.y*1.97));
      fines*=mix(vec3(1.),dark,.49+hanging*.356);
      weight=.893;
    }
  }
  diffuseColor.rgb*=mix(vec3(1.),clamp(fines,.14,1.83),weight*closeRange);
  carveHeight+=(fines.g-1.)*closeRange*.00086;
}
// The rain-stained bed below the arches is visible edge-on from both
// terrace walks. Carry the horizontal joints around each return. The
// cap is a long dressed stone, without the courses of the wall below.
if(p.x>5.8&&p.x<54.4&&p.y>24.2&&p.y<33.6&&p.z< -19.44&&p.z> -28.31){
  float roof=.65725*(28.009-z)+26.249;
  bool rail=z<20.72&&p.y>30.77&&p.y<32.006;
  bool shaft=abs(z-24.48)<.671&&p.y>roof+.073&&aisleDistance<.93;
  bool ashlar=abs(faceType-8.)<.5;
  if(ashlar||shaft||rail||faceType<.5||abs(faceType-7.)<.5||abs(faceType-12.)<.5){
    vec2 uv=dn.x>dn.z?p.zy:p.xy;
    vec2 xy=uv/vec2(.722,.359);
    xy.x+=.431*mod(floor(xy.y),2.);
    float edge=iJoint(xy,vec2(.013,.019));
    float depth=smoothstep(-.032,.34,roof-p.y);
    vec3 crust=chisel(uv*vec2(1.185,.657),vec2(1.,1.));
    float fleck=quarry(floor(xy))-.5;
    vec3 k=mix(vec3(.234,.165,.114),vec3(.795,.737,.669),1.-depth);
    if(rail)k=mix(vec3(.233,.17,.118),vec3(.919,.835,.727),smoothstep(31.87,31.99,p.y));
    if(shaft)k=vec3(.783,.661,.534);
    float mortar=rail?0.:max(depth,shaft?1.:0.)*smoothstep(.34,.51,1.-dn.y);
    k*=mix(vec3(1.),clamp(crust,.285,2.05),rail?.646:.47);
    diffuseColor.rgb*=k*(1.+(.55*fleck-.61*edge)*mortar);
    carveHeight+=.00229*crust.g-.00375*edge*mortar;
  }
}
// Exposed north stone and the bases of the two rows of screens are
// darker than the cleaned edge seen from the central ridge.
float railWall=p.z<0.&&p.y<31.36?falloff(bayLocal(p,64.).z+29.76,.338):wall;
if((abs(faceType-12.)<.5||abs(faceType-26.)<.5)&&railWall>.01&&p.x>1.6&&p.x<78.4){
  float centre=p.x>54.4?64.:44.8;
  vec3 localRail=p.z<0.?bayLocal(p,centre):p;
  bool bottom=abs(localRail.z)>29.2&&localRail.y>25.78&&localRail.y<31.36;
  float atticFoot=p.x<78.401?${eaveHeight.toFixed(6)}:45.98;
  bool attic=z<10.14&&p.y>atticFoot&&p.y<atticFoot+4.93;
  if(bottom||attic){
    float age=bottom?(p.z<0.?.683:.875):1.;
    float soil=bottom?.746:.523;
    float lip=1.-smoothstep(.56,1.355,localRail.y-(bottom?25.835:atticFoot));
    vec3 stain=chisel(p2*vec2(.687,.819),vec2(1.,1.));
    diffuseColor.rgb*=age*mix(1.,soil,lip)*mix(vec3(1.),clamp(stain,.27,1.36),.395);
    // Median stone samples at 2.78, 3.15 and 3.49 m above each sill.
    // One side of a spandrel often has an entirely different surface.
    // Retain broad differences only: white marble with the highest
    // exposure and deeply shadowed crops cannot be used as albedo.
    if(bottom&&p.z<0.&&fract(faceType)>.09){
      float h=localRail.y-25.835;
      bool fifth=abs(localRail.x-44.8)<4.43;
      bool seventh=abs(localRail.x-64.)<4.43;
      if(fifth||seventh){
        bool post=fract(faceType)>.2;
        float i=(localRail.x-(fifth?44.8:64.))/1.274+3.;
        int j=clamp(int(floor(i)),0,5);
        int k=clamp(int(floor(i+.5)),0,6);
        const vec2 fifthSides[6]=vec2[6](
          vec2(74.,63.),vec2(104.,105.),vec2(143.,79.),
          vec2(118.,90.),vec2(117.,66.),vec2(43.,94.));
        const vec2 seventhSides[6]=vec2[6](
          vec2(46.,38.),vec2(55.,50.),vec2(70.,65.),
          vec2(53.,59.),vec2(59.,55.),vec2(68.,67.));
        const float bases[7]=float[7](120.,83.,95.,83.,118.,55.,55.);
        vec2 source=fifth?fifthSides[j]:seventhSides[j];
        float stone=mix(source.x,source.y,smoothstep(.488,.512,fract(i)));
        float grain=clamp(stone/(fifth?116.:87.),.43,1.17);
        float side=pow(grain,1.76);
        float color=mix(.78,side,smoothstep(2.22,2.54,h)*(1.-smoothstep(3.81,4.12,h)));
        if(post){
          float base=fifth?clamp(bases[k]/129.,.44,1.):.61;
          float clean=smoothstep(1.716,1.769,h);
          color=mix(.718,mix(base*base,.963,clean),smoothstep(1.16,1.19,h));
          color=mix(color,.84,smoothstep(2.12,2.47,h));
        }
        // The cap overhangs the scrolled neck. The small lobed knobs
        // above it are lighter, especially on the sheltered east side.
        float ear=post?.48:.0;
        float lip=smoothstep(4.589+.56*ear,4.71+.53*ear,h);
        float recess=smoothstep(4.786+.415*ear,4.899+.382*ear,h);
        float ridge=smoothstep(5.137+.15*ear,5.276+.09*ear,h);
        float crown=mix(.562,.187,recess);
        color=mix(color,mix(crown,1.09,ridge),lip);
        color=mix(color,post?.616:.743,1.-smoothstep(.43,1.02,h));
        if(seventh)color*=.838;
        float mineral=mix(.913,clamp(stain.g*1.118,.58,1.13),.44);
        diffuseColor.rgb*=mix(vec3(1.),vec3(.914,.998,1.146)*color*mineral,
          1.-smoothstep(4.025,4.378,abs(localRail.x-(fifth?44.8:64.))));
        carveHeight+=.0014*(stain.g-.612);
      }
    }
  }
}
${consoleMarble}
// Keep the sheltered marble around the three observed plinths separate
// from the exposed south side. Fade towards the unobserved rear face.
vec3 plinth=bayLocal(p,p.x>54.4?64.:44.8);
if((abs(faceType-12.)<.5||abs(faceType-27.)<.5)&&plinth.z<-27.78&&plinth.z>-28.98
   &&plinth.y>28.712&&plinth.y<33.12){
  float west=plinth.x-40.585;
  bool shawl=plinth.x>64.;
  float run=abs(plinth.z+(shawl?28.235:28.54));
  float east=shawl?68.306-plinth.x:49.015-plinth.x;
  float inset=abs(east)<abs(west)?east:west;
  float range=abs(inset);
  if(range<.388){
    float fade=(1.-smoothstep(.337,.388,range))*smoothstep(-.163,-.077,inset);
    fade*=1.-smoothstep(.347,.417,run);
    float wear=smoothstep(-.037,.235,inset);
    float cap=smoothstep(31.21,32.566,plinth.y);
    vec3 cold=mix(vec3(.247,.309,.386),vec3(.591,.682,.818),wear);
    diffuseColor.rgb*=mix(vec3(1.),cold,fade*(1.-.44*cap));
  }
}
// The broad weathering of the marble is common to the carved and
// uncarved parts. It fades across the west return. Glass, iron and
// bronze never receive the stone map, even through a deep reveal.
if(p.z< -29.07&&p.x> -3.54&&p.x<70.34&&p.y<25.74&&
  (p.y<bayY||p.z< -30.43||fract(faceType)<.09)&&
  (faceType<.5||abs(faceType-7.)<.5||abs(faceType-12.)<.5||faceType>33.5)){
  float reach=smoothstep(29.07,29.78,z)*(1.-smoothstep(69.76,70.34,p.x));
  reach*=1.-smoothstep(25.065,25.731,p.y);
  reach*=max(smoothstep(32.82,33.24,z),smoothstep(-2.86,-2.33,p.x));
  vec2 xy=vec2((p.x+3.6)/74.,(p.y+1.25)/27.);
  vec2 uv=(stainBox.xy+.5+xy*(stainBox.zw-1.))/sideSize;
  vec3 tint=texture2D(uSide,uv).rgb;
  float luminance=dot(tint,vec3(.26,.65,.09));
  float mid=smoothstep(.066,.397,luminance);
  vec3 mineralTone=clamp(tint*vec3(4.056,4.819,5.353)*(.519+.511*mid),.085,2.922);
  float jointsN=iJoint(q,vec2(.009,.024));
  float fleck=quarry(floor(q)+vec2(37.,82.));
  float seams=(1.-.414*jointsN)*(.747+.551*fleck);
  mineralTone*=mix(seams,1.,step(34.5,faceType));
  float carved=step(34.5,faceType);
  float nearBase=1.-smoothstep(1.22,5.68,p.y);
  float damp=reach*(.922-.326*carved-.201*nearBase);
  vec3 depth=mix(vec3(1.),vec3(.783,.818,.853),reach*(1.-nearBase*.551));
  diffuseColor.rgb*=mix(vec3(1.),mineralTone,damp)*depth;
  totalEmissiveRadiance*=mix(vec3(1.),mineralTone,damp);
}
// The street exposures show cool sheltered creases continuing from the
// lower canopies into the column above. Leave sun-facing bevels brighter.
if(p.z< -28.91&&p.x> -.5&&p.x<70.7&&p.y>23.2&&p.y<44.7&&
    (faceType<.5||abs(faceType-7.)<.5||abs(faceType-12.)<.5||abs(faceType-26.)<.5)){
  float reach=smoothstep(28.91,30.031,z)*smoothstep(23.2,25.36,p.y);
  float lip=smoothstep(-.16,.635,vStoneNormal.y);
  float ridge=clamp(chisel(p2*vec2(.639,.84),vec2(1.,1.)).g,.226,1.3);
  vec3 grey=mix(vec3(.465,.573,.76)*(.682+.37*ridge),vec3(.93,.992,1.12),lip);
  diffuseColor.rgb*=mix(vec3(1.),grey,reach);
}
if(faceType<2.5||abs(faceType-4.)<.5||(faceType>6.5&&faceType<24.5)||faceType>25.5){
  // Palladino's three levels of 4000 K exterior projectors light the
  // piers, façade and spires. Retain the warmer reflection off roofs
  // and the dark haloes of the recessed bronze doors.
  float width=mix(.32,1.,smoothstep(.0,15.,p.y));
  float focus=.5+.5*cos((p.x-1.6)*.6544985);
  float front=1.-smoothstep(.1,3.3,p.x);
  focus=mix(focus,.5+.5*cos(p.z*.673),front);
  float backdrop=(.31+.46*focus+.15*falloff(p.y-17.,11.))*width;
  float spot=falloff(p.y-23.5,29.)*(.52+.72*falloff(z-6.34,8.)+.72*falloff(z-18.4,5.59));
  float upward=mix(backdrop,.377+spot*1.13,front);
  float skyLamp=.193+.402*focus+.21*smoothstep(63.,101.,p.y);
  wash=mix(upward,skyLamp,smoothstep(32.,61.,p.y));
  wash*=.92+.08*dn.x-.56*dn.y;
  float lower=(1.-front)*falloff(p.y-26.,32.);
  vec3 tint=mix(vec3(1.,.937,.864),vec3(1.,.834,.644),lower);
  totalEmissiveRadiance+=diffuseColor.rgb*tint*(wash*uNight);
}
`
const bump=`
vec3 svx=-dFdx(vViewPosition),svy=-dFdy(vViewPosition);
vec3 su=cross(svy,normal),sv=cross(normal,svx);
float areaM=dot(svx,su);
vec3 gradient=sign(areaM)*(dFdx(carveHeight)*su+dFdy(carveHeight)*sv);
normal=normalize(max(abs(areaM),1e-10)*normal-gradient);
if(faceType>1.5&&faceType<2.5&&z<20.){
  // The recovered relief samples are 28 mm apart. Average unresolved
  // slopes towards the plane of the bronze, preserving visible facets.
  vec3 plane=-viewMatrix[0].xyz;
  float area=abs(dot(cross(svx,svy),plane));
  float smoothing=smoothstep(.022*.022,.064*.064,area);
  normal=normalize(mix(normal,plane,smoothing*smoothstep(.0,.35,dot(normal,plane))));
}
`
const highlight=`
// The stonework on the east receives indirect light from the sunlit
// weathering below it. Approximate the solid angle of the strip under
// the first opening. The far return and the sheltered west side lose it.
#if NUM_DIR_LIGHTS > 0
if(p.z< -23.2&&p.z> -28.131&&p.x>67.84&&p.x<69.616&&p.y>28.3&&p.y<34.811){
  float k=clamp((directionalLights[0].color.g-2.64)/5.1,0.,1.);
  float u=31.18+p.z;
  float bed=28.43924+.61782*(u-3.8386);
  float h=p.y-bed;
  float shade=falloff(u-5.547,2.274)*falloff(p.x-68.733,.886);
  float lifted=1.-smoothstep(1.172,3.356,h);
  vec3 incoming=normalize(mat3(viewMatrix)*vec3(-.271,-.855,.345));
  float lambert=clamp(dot(normal,incoming),0.,1.);
  vec3 groundBounce=vec3(1.,.873,.734)*(.197+.276*lambert);
  if(abs(faceType-5.)<.5)groundBounce*=.24;
  outgoingLight+=diffuseColor.rgb*groundBounce*k*lifted*shade;
}
#endif
// Four square floodlights. Reflections in the curved bowl follow the
// viewing angle. The source and its reflector have different night levels.
if(faceType>5.103&&faceType<5.47){
  vec3 v=normalize(vViewPosition);
  vec3 mirror=reflect(-v,normal);
  float dome=smoothstep(-.23,.59,dot(mirror,viewMatrix[1].xyz));
  float peak=pow(max(0.,dot(mirror,normalize(mat3(viewMatrix)*vec3(.13,.51,.82)))),22.);
  float chip=step(5.35,faceType);
  float reflector=step(5.19,faceType);
  vec3 internal=vec3(.764,.929,1.)*(.36*dome+.926*peak+.514*chip);
  vec3 nightLamp=vec3(1.,.938,.805)*(2.18+5.591*chip);
  outgoingLight=mix(outgoingLight,outgoingLight*.476+mix(internal,nightLamp,uNight),reflector);
}
if(faceType>1.5&&faceType<2.5){
  // The three closed bronze gates. The two open vestibules are separate.
  bool side=z>20.;
  vec3 centre=side?vec3(-.164,3.45,p.z<0.?-23.255:23.115):vec3(-.262,5.15,0.);
  vec3 offset=uEyeLocal-centre;
  vec3 edge=vec3(0.,0.,side?1.625:2.5);
  // Apparent width between the jambs (unit sphere chord). Use a
  // continuous adaptation for the shadowed bronze in the bright square.
  vec3 left=offset+edge,right=offset-edge;
  float span=length(left*inversesqrt(max(.0001,dot(left,left)))
                   -right*inversesqrt(max(.0001,dot(right,right))));
  float detail=smoothstep(.052,.17,span);
  float base=side?(p.z<0.?.109:.159):.074;
  float dark=smoothstep(.07,.93,uNight);
  float gain=exp2(mix(log2(base),.073,detail));
  gain=mix(gain,mix(.271,.89,detail),dark);
  vec3 ray=normalize(vViewPosition);
  vec3 face=-viewMatrix[0].xyz;
  vec3 bounce=reflect(-ray,normal);
  float sky=smoothstep(.02,.57,dot(bounce,viewMatrix[1].xyz));
  float graze=pow(1.-clamp(dot(ray,normal),0.,1.),3.);
  float polish=smoothstep(.018,.203,diffuseColor.g);
  float tilt=1.-clamp(dot(ray,face),0.,1.);
  float oblique=smoothstep(.018,.26,tilt)*(1.-dark);
  // Cool sky on the patina, then the broad solar reflection from
  // the leaf and the smaller moving highlights on each raised ridge.
  vec3 sheen=vec3(.772,.904,1.)*(.008+.056*polish)*(.24+.41*sky+graze);
  #if NUM_DIR_LIGHTS > 0
    vec3 light=directionalLights[0].direction;
    vec3 tint=directionalLights[0].color/max(.001,directionalLights[0].color.r);
    vec3 meanRay=mat3(viewMatrix)*offset*inversesqrt(max(.001,dot(offset,offset)));
    vec3 n=normalize(mix(face,normal,.17));
    float veil=pow(max(0.,dot(reflect(-meanRay,face),light)),21.);
    float broad=pow(max(0.,dot(reflect(-ray,n),light)),18.);
    float crest=pow(max(0.,dot(bounce,light)),38.);
    float lit=length(reflectedLight.directDiffuse)/max(.005,length(diffuseColor.rgb));
    float glint=(.166*broad+.235*crest+.511*veil)*(.213+.787*polish);
    sheen+=glint*mix(.047,1.,smoothstep(.075,.403,lit))*tint*vec3(.743,1.,1.091);
  #endif
  vec3 body=outgoingLight*(1.-oblique*vec3(.533,.464,.446));
  outgoingLight=gain*(body+sheen*(1.-.96*dark));
  // Account for unresolved relief in distant views without a LOD cut.
  vec3 haze=vec3(.788,1.,.836)*(side?(p.z<0.?.0041:.00576):.0058);
  outgoingLight=mix(outgoingLight,(side?.63:.46)*outgoingLight+haze,(1.-dark)*(1.-detail));
}
if(faceType>5.5&&faceType<6.5){
  vec3 eye=normalize(vViewPosition);
  vec3 R=reflect(-eye,normal);
  float sky=dot(R,viewMatrix[1].xyz);
  float dark=smoothstep(.13,.94,uNight);
  float graze=pow(1.-clamp(dot(eye,normal),0.,1.),4.);
  float noon=1.,glint=0.,back=0.;
  vec3 sunTint=vec3(1.);
  #if NUM_DIR_LIGHTS > 0
    vec3 sun=directionalLights[0].direction;
    sunTint=directionalLights[0].color/max(.001,directionalLights[0].color.r);
    noon=smoothstep(.28,.65,dot(sun,viewMatrix[1].xyz));
    float beam=max(0.,dot(R,sun));
    glint=.74*pow(beam,17.)+3.89*pow(beam,167.);
    back=smoothstep(.03,.91,-dot(eye,sun));
  #endif
  vec3 metal=mix(vec3(1.,.773,.343),vec3(1.,.948,.803),graze);
  float air=smoothstep(.02,.4,sky);
  float skyLine=falloff(sky-.56,.156)*.421+falloff(sky-.029,.05)*.093;
  vec3 day=outgoingLight*mix(.37,.85,air);
  day+=metal*(.024+.16*air+skyLine+.138*graze);
  day*=1.-back*(.509+.217*(1.-noon));
  day+=metal*sunTint*glint;
  outgoingLight=day;
  if(dark>.0){
    // Express both the view ray and the normal in statue coordinates.
    // Evaluate the 21 lenses only on the gold sheet. No extra lights,
    // shadow maps or render passes are created in the city.
    vec3 q=vec3(p.z,p.y-104.34,97.6-p.x);
    vec3 N=normalize(vec3(vStoneNormal.z,vStoneNormal.y,-vStoneNormal.x));
    vec3 V=normalize(vec3(uEyeLocal.z,uEyeLocal.y,-uEyeLocal.x)-vec3(p.z,p.y,-p.x));
    vec3 reflected=reflect(-V,N);
    N=faceforward(N,-V,N);
    float direct=.085,specular=.0;
    for(int i=0;i<21;i++){
      vec3 d=uLampSite[i]-q;
      float d2=max(.002,dot(d,d));
      d*=inversesqrt(d2);
      vec4 aim=uLampAim[i];
      float hit=smoothstep(aim.w-.05,min(1.,aim.w+.046),-dot(aim.xyz,d));
      float w=hit/(.65+d2);
      float a=max(.0,dot(N,d));
      float l=max(.0,dot(reflected,d));
      direct+=w*a;
      specular+=w*(1.5*pow(l,12.)+5.*pow(l,114.));
    }
    vec3 night=diffuseColor.rgb*(direct*.984+.048);
    night+=metal*(specular+.014+.033*graze);
    outgoingLight=mix(day,night,dark);
  }
}
`
export async function milanMaterial(){
  const loader=new T.TextureLoader()
  const textures=await Promise.all([facade,bronze,vein,slabs,choir,gates,weatherAtlas,old,testament,apocalypse,craft,transept,aisles,attic,forecourt,westReturns,westArcade,westLights,consolePlate,northStones,northReveals,flank,ridgeAtlas,finialAtlas,coveAtlas].map(src=>loader.loadAsync(src)))
  const webTexture=textures.pop(),finials=textures.pop(),ridgeTexture=textures.pop(),flankTexture=textures.pop(),reveals=textures.pop(),northTexture=textures.pop(),consoleTexture=textures.pop()
  packWest(textures[0],textures.pop(),textures.pop(),textures.pop())
  const [west,portal,marbleAtlas,roofAtlas,choirAtlas,sideAtlas,grain,oldGlass,newGlass,centerGlass,carved,wingGlass,aisleGlass,atticAtlas,forecourtAtlas]=textures
  packConsole(atticAtlas,consoleTexture,northTexture,reveals)
  // Keep the existing fifteen sampler slots. Weather occupies precisely
  // the lower left 704 x 880 pixels, including its old padded borders.
  const stones=document.createElement('canvas')
  stones.width=2048
  stones.height=4096
  if(webTexture.image.width!==2048||webTexture.image.height!==1024||
     grain.image.width!==704||grain.image.height!==880||
     ridgeTexture.image.width!==2048||ridgeTexture.image.height!==2048||
     finials.image.width!==2048||finials.image.height!==1024)
    throw Error('Terrace stone atlas size')
  const bed=stones.getContext('2d',{alpha:false})
  bed.drawImage(webTexture.image,0,0)
  webTexture.dispose()
  bed.translate(0,1024)
  bed.drawImage(finials.image,0,0)
  bed.drawImage(ridgeTexture.image,0,1024)
  // Register the north gallery blocks in the free strip under the
  // sculpted figures before overwriting their staging rectangle.
  for(const rect of ridgeTiles.passage)bed.drawImage(ridgeTexture.image,...rect)
  bed.drawImage(grain.image,0,2192)
  finials.dispose()
  grain.image=stones
  grain.needsUpdate=true
  ridgeTexture.dispose()
  // Both bronze returns keep the original sample resolution. The north
  // elevation occupies the rest of the slot, with a replicated gutter.
  const side=document.createElement('canvas')
  side.width=flankTexture.image.width
  side.height=flankTexture.image.height
  if(side.width!==3072||side.height!==3328||sideAtlas.image.width!==1024||sideAtlas.image.height!==1088)
    throw Error('North elevation atlas size')
  const ctx=side.getContext('2d',{alpha:false})
  ctx.drawImage(flankTexture.image,0,0)
  ctx.drawImage(sideAtlas.image,0,0)
  ctx.drawImage(sideAtlas.image,1023,0,1,1088,1024,0,12,1088)
  ctx.drawImage(sideAtlas.image,0,1087,1024,1,0,1088,1024,12)
  sideAtlas.image=side
  sideAtlas.needsUpdate=true
  flankTexture.dispose()
  for(const t of textures){
    t.colorSpace=T.SRGBColorSpace
    t.anisotropy=6
  }
  const night={value:0},eye=new T.Vector3()
  const sites=lamps.map(({p})=>new T.Vector3(...p))
  const beams=lamps.map(({axis,cone})=>new T.Vector4(...axis,cone))
  const material=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  material.name='米兰 · 坎多利亚大理石与青铜门'
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{uWest:{value:west},uPortal:{value:portal},uVein:{value:marbleAtlas},uSlabs:{value:roofAtlas},uNight:night})
    Object.assign(shader.uniforms,{uChoir:{value:choirAtlas},uSide:{value:sideAtlas},uGrain:{value:grain},uSagrato:{value:forecourtAtlas}})
    Object.assign(shader.uniforms,{uOld:{value:oldGlass},uTestament:{value:newGlass},uApocalypse:{value:centerGlass},uCraft:{value:carved}})
    shader.uniforms.uTrans={value:wingGlass}
    shader.uniforms.uAisles={value:aisleGlass}
    shader.uniforms.uAttic={value:atticAtlas}
    shader.uniforms.uLampSite={value:sites}
    shader.uniforms.uLampAim={value:beams}
    shader.uniforms.uEyeLocal={value:eye}
    shader.vertexShader=vertex+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+project)
    shader.fragmentShader=marble+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+fragment)
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+bump)
      .replace('#include <opaque_fragment>',highlight+'\n#include <opaque_fragment>')
  }
  material.customProgramCacheKey=()=>'milan-lambert-14'
  material.addEventListener('dispose',()=>textures.forEach(t=>t.dispose()))
  return {material,night,eye,marbleAtlas}
}
