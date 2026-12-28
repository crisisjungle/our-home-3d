import {finishBuild} from './assembly.js'
import * as T from 'three'
import {batch,random} from '../outside-art.js'
import survey from './map.json'
import riseCover from './rise-grass.json'
import {thatch} from './thatch.js'
import {shared,surfaceVertex,landFragment} from './light.js'
import {yardLight,shadeAtlas,porchLight,porchShadows,playCentre,approachTile} from './yard.js'
import {fieldLaneId,surveyedRoads} from './field-lane.js'
import {entryStrip} from './farm-entry.js'
import {farmstead,houseReflection} from './farmstead.js'
import {steadSurface} from './kirkjufell-stead.js'
import {eastCottage,westCottage,localDrives,correctedLane,placeCottage,porchDepth,sideDeck,
  bathDepth,bathLength,bathRise} from './site-cottages.js'
import {myrar,atMyrar} from './myrar.js'
import {fellsendi} from './fellsendi.js'
import {coastalHouse,coastalPlan} from './coastal-houses.js'
import {rebuilt} from './saebol-plan.js'
import {saebolVillage} from './saebol.js'
import {streetFinish} from './saebol-finish.js'
import {streetShadows} from './saebol-sun.js'
import {saebolShore} from './saebol-shore.js'
import {saebolRoads,replaceRoad,saebolSurface as streetPaving} from './saebol-road.js'
import {outbound} from './saebol-outbound.js'
import {turnout} from './saebol-turnout.js'
import {linkSigns} from './saebol-signs.js'
import {stableLanes,stableLine,trackPanels,trackHeight,hillTrailHeight} from './saebol-track.js'
import {stableIds,stables} from './saebol-stable.js'
import {eastArmour} from './saebol-revetment.js'
import {driveways,streetCars} from './saebol-drives.js'
import {saebolYards} from './saebol-yards.js'
import {approachYards} from './saebol-approach.js'
import {fellStones} from './fellsendi-road.js'
import {garden,tree,cord} from './gardens.js'
import {inParking,carPark} from './parking.js'
import {riverHeight} from './falls.js'
import {pave,tidalBridge,tidalPaint} from './paving.js'
import {crossing,footpath,lowBridge,walkHeight,northCut,apronShoulder} from './footbridge.js'
import {riverbank} from './riparian.js'
import {townSpur} from './town-spur.js'
import {climbingFence} from './ascent.js'
import {eastSteps,approachHeight,stairCeiling} from './east-steps.js'
import {footGravel} from './round-stones.js'
import {resumeDrive} from './rill.js'
import {overlook,overlookMask} from './overlook.js'

const vertex=`
  attribute vec3 tint,pattern;
  varying vec3 p,N,col,style;
  uniform float seconds;
  void main(){
    col=tint;style=pattern;
    p=position;N=normal;
    if(pattern.z>3.5){
      float tip=pattern.y;
      p.x+=tip*(sin(1.9*seconds+position.z*.58)+.38*sin(seconds*4.3+position.x*2.4))*.033;
    }
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`
// The road, roof and siding patterns use metres. Dampen the narrowest
// details before they reach sub-pixel widths during fast, low passes.
const fragment=shared+yardLight+porchLight+houseReflection+`
  varying vec3 col,style;
  uniform sampler2D landingPhoto,streetMap;
  // Three ground scales, from cracked bitumen to broad swept tyre
  // marks. Two unaligned fields break up the repeating four metre scan.
  float bitumen(vec2 uv,float close){
    float coarse=texture2D(streetMap,(uv+.91)/30.).a-.389;
    float grit=texture2D(streetMap,uv/4.04,-.29).g-.511;
    vec2 point=mat2(.261,.965,-.965,.261)*uv/3.;
    float rough=texture2D(streetMap,point,-.36).r-.353;
    float tar=mix(.16,.67,smoothstep(.321,.852,noise(uv*.212)));
    return clamp(.931+.89*coarse+(.89+.58*close)*grit+tar*(1.17+1.41*close)*rough,.37,1.58);
  }
  uniform vec3 guestLamps[3];
  uniform vec4 guestFrame[3];
  // The three terraces face the inlet. Keep the wall/deck seam, the
  // step and the shaded ground under the slatted screen in that frame.
  float guestOcclusion(int tile){
    vec4 site=guestFrame[tile];
    vec3 pt=p-site.xyz;
    float c=cos(site.w),s=sin(site.w);
    vec3 q=vec3(c*pt.x+s*pt.z,pt.y,c*pt.z-s*pt.x);
    float west=tile==0?4.891:3.665;
    float tread=1.-smoothstep(.019,.226,abs(q.y+.051));
    float rim=abs(max(abs(q.x),abs(q.z))-2.525);
    float facade=1.-smoothstep(.021,.371,rim);
    float ao=1.-.521*facade*tread;
    float end=abs(q.z-4.923);
    float rail=1.-smoothstep(.066,.291,min(end,abs(abs(q.x-.527)-3.14)));
    float terrace=smoothstep(2.43,2.59,q.z)*(1.-smoothstep(4.98,5.01,q.z));
    ao*=1.-.538*tread*rail*terrace;
    float rear=1.-smoothstep(.05,.217,min(rim,min(end,abs(q.x-west))));
    ao*=1.-.454*rear*(1.-smoothstep(-.379,-.063,q.y));
    if(tile>0&&q.x>3.451&&q.z>-.11&&q.z<2.491){
      float stepBack=1.-smoothstep(.017,.143,abs(q.x-west));
      ao*=1.-.527*stepBack*(1.-smoothstep(.02,.166,abs(q.y+.214)));
    }
    // Slatted chairs, table pedestal and screens cast only a
    // local cavity here. The solar shadows still follow the sky.
    if(terrace>.0&&tread>.0){
      vec2 seat=abs(q.xz-vec2(-.222,3.326));
      float shadow=length(vec2(abs(seat.x-.681),seat.y));
      float table=length(q.xz-vec2(-.21,3.779));
      float penumbra=1.-smoothstep(.183,.467,shadow);
      float base=1.-smoothstep(.148,.319,table);
      ao*=1.-tread*max(.476*penumbra,.713*base);
    }
    return ao;
  }
  uniform vec4 cottageDeck[2];
  uniform vec3 cottageAxis[2];
  // Metres along, above and across the porch. A single field follows
  // the full deck, its overhang, support posts, floor and real trestles.
  // Sun and lamps retain their own separate visibility terms.
  float cabinOcclusion(int k,vec3 n,out float yardLight){
    vec4 origin=cottageDeck[k];
    vec3 bearing=cottageAxis[k];
    vec2 pt=p.xz-origin.xy;
    vec3 q=vec3(dot(pt,bearing.xy),p.y-origin.z,dot(pt,vec2(-bearing.y,bearing.x)));
    float w=origin.w,right=bearing.z,z=abs(q.z);
    float indoors=(1.-smoothstep(.047,.393,z-w))*(1.-smoothstep(.05,.278,q.x-right));
    float soffit=2.608+.972*(1.-z/w);
    float attic=soffit-q.y;
    float eave=(1.-smoothstep(.0,.624,attic))*smoothstep(-.035,.016,attic);
    float wall=min(abs(q.x-${porchDepth}),abs(q.x-right));
    float under=1.-smoothstep(-.325,.05,q.y);
    float floorLine=1.-smoothstep(.012,.216,abs(q.y));
    float corner=1.-smoothstep(.013,.213,min(wall,abs(z-w)));
    float front=(1.-smoothstep(1.86,2.1,q.x))*smoothstep(-.24,.14,q.x);
    float depth=smoothstep(.198,${porchDepth},q.x);
    float reveal=1.-smoothstep(.022,.323,abs(q.x-${porchDepth}));
    float side=(1.-smoothstep(.036,.228,abs(z-w)))*smoothstep(1.677,1.854,q.x);
    float beam=(1.-smoothstep(.024,.412,2.477-q.y))*(1.-smoothstep(2.517,2.601,q.y));
    float ao=1.-.552*eave*indoors;
    // Light bounced by the pale gravel reaches the exposed rail, posts
    // and siding. The wall recessed under the roof sees much less of it.
    float outdoors=1.-front*depth*(1.-smoothstep(.03,.21,z-w))*.79;
    float rail=1.-smoothstep(.33,1.78,q.x);
    float face=max(.0,-dot(n.xz,bearing.xy));
    float openSide=smoothstep(-.82,.09,q.z);
    yardLight=outdoors*(.093+.247*openSide+.49*rail+.23*face)
        *(1.-.83*abs(n.y))*(1.-.66*under)*(1.-.41*eave);
    ao*=1.-.48*side*beam;
    ao*=1.-.404*indoors*under;
    ao*=1.-.312*corner*floorLine;
    ao*=1.-front*indoors*(.204*depth+.172*reveal)*step(q.y,soffit+.012);
    // Contact under the circular bath and along the slatted screen.
    if(q.z< -w&&q.x>right-${bathLength}&&q.y<.74){
      vec2 enclosure=vec2(right-q.x,q.z+w+${bathDepth});
      float rim=length(enclosure-vec2(1.758,1.281));
      float skirting=1.-smoothstep(.022,.229,abs(q.y-${bathRise}));
      float slats=1.-smoothstep(.014,.217,min(abs(enclosure.x),abs(enclosure.y)));
      ao*=1.-skirting*max(.63*(1.-smoothstep(.916,1.226,rim)),.44*slats);
    }
    if(q.y<.9&&front>.0&&q.z<=w+.163&&q.z> -w-${sideDeck}-.16){
      vec2 leg=abs(q.xz-vec2(.921,1.57));
      float top=1.-smoothstep(.137,.54,max(leg.x-.427,leg.y-.739));
      float shadow=1.-smoothstep(.0,.219,q.y);
      float foot=1.-smoothstep(.023,.144,length(leg-vec2(.478,.674)));
      ao*=1.-shadow*front*(.453*top+.374*foot);
      float gap=(2.*w+${sideDeck})/6.;
      float post=abs(mod(q.z-w+gap*.5,gap)-gap*.5);
      float support=1.-smoothstep(.058,.181,length(vec2(q.x-.122,post)));
      ao*=1.-.486*support*floorLine;
    }
    if(n.y<-.4){
      float edge=min(min(wall,abs(z-w)),abs(q.x-.27));
      ao*=.64+.324*smoothstep(.017,.374,edge);
    }
    return clamp(ao,.083,1.);
  }
  float seam(float u,float thickness){
    float aa=fwidth(u);
    return (1.-smoothstep(0.,thickness+aa*.69,abs(fract(u+.5)-.5)))*(1.-smoothstep(.17,.87,aa));
  }
  // A partly buried cellular mat below the gravel on the narrow paths.
  // At grazing angles fade the cells before the holes start to alias.
  float grid(vec2 q){
    vec2 tile=vec2(1.,1.73205);
    vec2 a=mod(q,tile)-.5*tile,b=mod(q+.5*tile,tile)-.5*tile;
    vec2 cell=abs(dot(a,a)<dot(b,b)?a:b);
    float d=max(cell.x,dot(cell,vec2(.5,.866025)));
    float aa=length(fwidth(q));
    return smoothstep(.414-.29*aa,.49,d)*(1.-smoothstep(.11,.78,aa));
  }
  vec3 reflectedSky(vec3 r,bool cottageRoof){
    vec2 uv=vec2(atan(r.x,r.z)*(.5/PI),asin(clamp(r.y,.0,1.))*(2./PI));
    vec3 sky=vec3(.019,.05,.07)*lightMix.z;
    if(lightMix.x>.001){
      vec3 day=texture2D(daySky,uv+vec2(.263+seconds*.000028,0.)).rgb;
      vec3 cloud=(exp2(day*(255./68.))-1.)*vec3(.465,.52,.546);
      if(cottageRoof&&july>.001){
        vec3 clear=summerReflection(p,r,2.);
        // Broad lobes on the weathered sheet average over sky and cloud.
        clear=mix(clear,vec3(dot(clear,vec3(.25,.61,.14))),.51);
        cloud=mix(cloud,clear,july);
      }
      if(cottageRoof&&harvest>.001){
        vec3 clear=mix(vec3(.679,.761,.843),clearReflection(p,r,2.),smoothstep(.016,.162,r.y));
        cloud=mix(cloud,clear,harvest);
      }
      sky+=lightMix.x*cloud;
    }
    if(lightMix.y>.001){
      vec3 sunset=texture2D(duskSky,uv+vec2(.46,0.)).rgb;
      sky+=lightMix.y*(exp2(sunset*(255./68.))-1.)*vec3(.62,.422,.412);
    }
    sky=mix(sky,mix(mist(r),vec3(.288,.479,.605),smoothstep(.025,.39,r.y)),autumn);
    vec2 at=p.xz+r.xz*(5./max(.1,-r.y));
    vec3 field=surface(vec3(.064,.084,.051),vec3(0.,1.,0.),.69)*(.59+.81*fbm(at*.15));
    return mix(field,sky,smoothstep(-.04,.123,r.y));
  }
  vec3 reflectedSky(vec3 r){return reflectedSky(r,false);}
  void main(){
    vec3 ray=p-cameraPosition;
    float dist=length(ray);ray/=dist;
    vec3 n=gl_FrontFacing?N:-N;
    vec2 local=p.xz-(p.x>79.?vec2(${-westCottage.e},${westCottage.n}):vec2(${-eastCottage.e},${eastCottage.n}));
    bool cottage=dot(local,local)<66.&&style.z<3.5;
    if(n.y<-.6&&!cottage)n=-n;
    vec3 c=col,shine=vec3(0.);
    float sparkle=0.,opacity=1.;
    vec3 warmth=vec3(1.37,.71,.283);
    if(style.z< -800.){
      ${streetFinish}
    }else if(style.z< -631.){
      ${steadSurface}
    }else if(style.z< -1.){
      vec3 r=reflect(ray,n);
      float edge=min(min(style.x,1.-style.x),min(style.y,1.-style.y));
      float frame=style.z< -2.05?.092:.027;
      float border=smoothstep(.0,frame,edge);
      vec3 view=dist<96.?reflectedSky(r):mist(r)*(.29+.31*r.y);
      c=vec3(.011,.017,.023);
      shine=view*(.163+.41*pow(1.-abs(dot(n,ray)),3.))*(.16+.84*border);
      if(style.z< -2.05)shine*=.54+.43*style.x;
    }else if(abs(style.z+.76)<.001){
      // Short waves and their return from the edge break up the sky.
      // Trace the dark cover and the two screens in local bath metres.
      vec2 uv=style.xy-.5;
      float rim=1.-smoothstep(.314,.396,length(uv));
      float time=seconds*.47;
      vec2 wave=vec2(noise(p.xz*8.+vec2(time,.23*time)),noise(p.zx*12.-time))-.5;
      float crest=cos(dot(uv,vec2(98.8,32.1))+.66*wave.y-7.6*time);
      float echo=sin(dot(uv,vec2(-47.7,121.3))+.86*wave.x+6.9*time);
      wave+=.298*vec2(crest-.38*echo,echo+.33*crest);
      n=normalize(n+vec3(wave.x,0.,wave.y)*(.074+.213*rim));
      vec3 r=reflect(ray,n);
      vec2 axis=cottageAxis[p.x>79.?1:0].xy;
      vec2 dir=vec2(dot(r.xz,axis),dot(r.xz,vec2(-axis.y,axis.x)));
      vec2 hit=vec2(1.758,-1.281)-uv*2.188;
      float h1=r.y*hit.x/max(.001,dir.x),h2=r.y*hit.y/min(-.001,dir.y);
      float sky=smoothstep(-.04,.047,min(h1-.783,h2-.527));
      float lid=1.-smoothstep(.177,.233,r.y*(-.024-uv.y*2.188)/min(-.001,dir.y));
      float fresnel=.047+.619*pow(1.-abs(dot(n,ray)),3.);
      float shadow=.48+.52*smoothstep(-.007,.142,uv.y+wave.y*.034);
      vec3 screen=vec3(.188,.062,.034)*(.727+.237*crest)*lightMix.x;
      shine=mix(screen,reflectedSky(r),sky)*fresnel*rim*shadow*(1.-.864*lid);
      float caustic=noise(uv*16.13+wave*1.17);
      c*=shadow*(.684+.389*style.x+.156*sky+.397*caustic)*(.73+.27*rim);
      c+=vec3(.063,.111,.19)*(1.-rim)+vec3(.027,.041,.037)*crest*echo;
    }else if(style.z< -.1){
      vec3 r=reflect(ray,n);
      float fresnel=.032+.092*pow(1.-abs(dot(n,ray)),3.);
      float sky=smoothstep(-.31,.19,r.y);
      shine=mist(r)*fresnel*(.2+.84*sky)*(lightMix.x+.65*lightMix.y+.132*lightMix.z);
      c*=.71+.33*style.x+.115*sky;
    }else if(style.z>5.1){
      // Terminal shoots are more porous than the shaded crown. Filter
      // the smallest sprays as they recede into the wider shelterbelt.
      float fade=smoothstep(18.,93.,dist);
      float knots=noise((p.xz+p.y*vec2(.53,-1.23))*5.67);
      float leaves=noise((p.xy+p.z*vec2(-1.31,.51))*14.76);
      float twig=noise((p.zy+p.x*vec2(.26,.72))*26.81);
      float fleck=noise((p.xz-p.y*vec2(1.81,.29))*41.37);
      float cover=.232*knots+.307*leaves+.264*twig+.197*fleck;
      float rim=abs(style.x)+.398*abs(1.-2.*style.y);
      float cut=.322+.409*rim+.17*smoothstep(.52,.99,style.y);
      opacity=smoothstep(-.035,.045,cover-cut+.039*fade);
      if(opacity<.105)discard;
      float shade=(.473+.843*style.y+.139*leaves);
      vec3 lightTip=vec3(.026,.033,.009)*smoothstep(.58,.91,cover)*style.y;
      c=c*shade*mix(.059+1.68*cover,.92,.91*fade)+lightTip;
      if(abs(style.z-5.31)<.001){
        // Denser shelterbelt interior below the uneven tips. Keep the
        // high meadow clumps and all village trees on their own palette.
        float growth=noise(.39*p.xz+.16*p.y);
        float tip=smoothstep(.42,.982,style.y)*(.49+.51*growth);
        c*=mix(vec3(.39,.46,.406),vec3(.96,.98,.71),tip);
        float band=noise(p.xz*vec2(.113,.133));
        float middle=smoothstep(99.,107.,p.x)*(1.-smoothstep(113.,119.,p.x));
        c*=.739+.484*growth+.344*(band-.49);
        c*=mix(vec3(1.),vec3(.559,.603,.636),(.471+.508*middle)*(1.-tip));
      }
      vec3 bump=vec3(1.89*knots-.91,1.89*twig-.94,1.87*leaves-.93);
      n=normalize(.046*n+vec3(.036,.711,.094)+(1.-.88*fade)*bump);
    }else if(style.z>5.031){
      vec2 uv=style.xy*2.-1.;
      // Each intersecting shoot owns a complete, local two-dimensional
      // field. A projection along the street can otherwise collapse
      // completely on a card turned at that same angle.
      vec2 seed=vec2(127.7,79.7)*(style.z-5.03)*53.;
      vec2 t=mat2(.867,.499,-.499,.867)*style.xy;
      float dim=noise(t*5.31+seed);
      float bud=noise(t*11.33+seed.yx);
      float gap=noise(style.xy*21.91-seed);
      float leaf=noise(t*35.23+seed);
      float close=1.-smoothstep(17.,73.,dist);
      float coverage=.28*dim+.218*bud+.28*gap+.222*leaf-.376*dot(uv,uv);
      opacity=smoothstep(.058+.09*close,.171+.137*close,coverage);
      if(opacity<.15)discard;
      float light=.42+.861*style.y;
      c*=(.217+.843*mix(dim,.5,1.-close)+.738*bud+.565*(gap-.48))*light;
      c=mix(c,vec3(.143,.154,.049),smoothstep(.733,.882,leaf)*style.y*.392);
      n=normalize(vec3(.4*uv.x+gap-.54,.612+.34*style.y,.58*uv.y+bud-.47));
    }else if(style.z>4.5){
      vec2 leaf=style.xy*2.-1.;
      float wide=noise((p.xz+p.y*vec2(.67,1.73))*3.27);
      float cover=wide*.6+.4*noise((p.xz+p.y*vec2(.957,-.438))*12.41);
      float fade=smoothstep(36.,155.,dist);
      float edge=dot(leaf,leaf)*.59+.137;
      opacity=smoothstep(-.073-.19*fade,.054+.17*fade,mix(cover,.52,.617*fade)-edge);
      if(opacity<.104)discard;
      c*=(.489+1.16*mix(cover,.49,fade))*(.414+.73*style.y);
      n=normalize(vec3(.27+leaf.x*.66,.77,.32+leaf.y*.36));
    }else if(style.z>3.5){
      n=normalize(vec3(.27,.92,.34));
      c*=.42+.67*style.y;
    }else if(style.z>3.35||(style.z>2.5&&style.z<2.9)){
      // Painted corrugated-steel roof. UV.x follows the ridge.
      float u=style.x*11.2;
      float waves=fwidth(u);
      float rib=sin(u*2.*PI)*(1.-smoothstep(.13,.77,waves));
      float wear=farmSample(style.xy*vec2(.13,.062),0.);
      float wet=.42+.44*noise(style.xy*vec2(1.5,.44))+.49*wear;
      c*=.74+.32*wet+.148*rib-.27*seam(style.x/.756,.023);
      c*=.81+.29*noise(vec2(style.x*3.5,style.y*.91));
      c*=.86+.148*smoothstep(.0,.079,style.y);
      c*=.84+.62*wear;
      float bolt=seam(style.x/.756,.031)*seam(style.y/1.2,.024);
      float oxidation=noise(style.xy*vec2(6.6,1.63));
      c+=vec3(.028,.016,.012)*bolt;
      c*=1.+.196*(oxidation-.51)*(1.-smoothstep(21.,83.,dist));
      // Rain drains across the eaves. The flutes turn the reflected
      // sky in narrow strips along the pitch of the metal sheet.
      vec3 axis=normalize(cross(vec3(0.,1.,0.),n)+vec3(.0001,0.,0.));
      float roll=.0;
      if(cottage){
        // Both pitches have the same ridge direction. Keep individual
        // laps legible after the single corrugations go below a pixel.
        axis*=sign(dot(axis.xz,cottageAxis[p.x>79.?1:0].xy));
        float panel=style.x/.756;
        float slope=seam(panel-.037,.018)-seam(panel+.037,.018);
        roll=.049*slope+.023*(noise(vec2(style.x*1.313,style.y*.381))-.5);
        c*=1.+.081*roll+.091*(noise(vec2(panel*1.33,style.y*.51))-.5);
      }
      n=normalize(n+axis*(.228*rib+.066*(wet-.77)+roll));
      vec3 r=reflect(ray,n);
      float edge=pow(1.-abs(dot(ray,n)),3.);
      float sun=pow(max(0.,dot(sunDir,r)),35.);
      vec3 sky=dist<36.?mix(reflectedSky(r,cottage),mist(r),smoothstep(19.,36.,dist)):mist(r);
      shine=(sky*(.016+.139*edge)+sun*vec3(.61,.54,.42)*(lightMix.x+.45*lightMix.y))*wet*(1.+.24*rib);
      if(cottage){
        // On a low pass the painted sheet reflects more of the sky at
        // grazing angles. The narrow glint follows the same sun as the
        // eave shadow. Let the broader, distant response take over aloft.
        float close=(harvest+july)*(1.-smoothstep(18.,53.,dist));
        if(close>.0){
          float incidence=clamp(abs(dot(ray,n)),.0,1.);
          // Approximate the broad reflection from the ridged coating.
          // Keep the face-on response near four percent and soften the
          // grazing peak where the individual flutes are unresolved.
          float grazing=1.-incidence;
          float fresnel=.041+.219*pow(grazing,2.47);
          vec3 flux=sky*(1.+.81*smoothstep(.376,.625,r.y)*smoothstep(.32,.65,grazing));
          flux*=mix(vec3(1.),vec3(.83,.783,.673),july);
          float along=dot(axis,r-sunDir);
          float distance2=dot(r-sunDir,r-sunDir);
          float rough=smoothstep(.13,.61,waves);
          float sharp=pow(max(.0,dot(sunDir,r)),82.);
          float broad=.36*exp(-31.*max(.0,distance2-along*along)-4.*along*along);
          float glint=mix(sharp,broad,rough)*sunlight(p);
          vec3 gloss=flux*fresnel+vec3(1.8,1.63,1.49)*glint;
          shine=mix(shine,gloss*wet*(1.+.28*rib),close);
          c*=1.-.62*fresnel*close;
        }
        // The aged red sheet remains a single broad highlight as
        // the flutes merge. Use the pitch and the same sun as the eaves.
        float broad=smoothstep(17.,68.,dist)*lightMix.x*(1.-autumn);
        float skyward=clamp(.14+.92*n.y,0.,1.);
        float beam=sunlight(p)*max(0.,dot(sunDir,n));
        c*=1.+broad*(.44+1.56*beam)*skyward;
        shine+=broad*skyward*(.29+.71*beam)*vec3(.042,.061,.053)*wet;
        shine+=vec3(.0007,.0034,.0069)*wet*autumn;
      }
    }else if(style.z>3.25){
      // Recessed concrete plinth, behind the painted cladding.
      if(style.z<3.29){
        vec2 at=vec2(p.x+p.z,p.y);
        float dirt=farmSample(at*.527,0.);
        float rain=noise(at*vec2(3.47,.42));
        c*=.55+.97*dirt+.24*rain-.21*smoothstep(.983,1.,style.y);
      }
      if(style.z>3.305){
        // Painted sheets, rendered blockwork and lighter, worn doors.
        float door=step(3.325,style.z);
        float ridge=sin(style.x*52.36)*(1.-smoothstep(.011,.087,fwidth(style.x)));
        float wall=step(3.315,style.z)*(1.-door);
        float lap=seam(style.x/(.837+.386*door),.026);
        float fine=farmSample(style.xy*.742,.0);
        float drip=noise(style.xy*vec2(13.,.264));
        float dirt=1.-smoothstep(.0,.427+.391*drip,style.y);
        float leaks=smoothstep(.68,.93,drip)*noise(style.xy*vec2(.91,1.47));
        c*=.86+.45*fine+.076*ridge*(1.-wall)-.232*lap*(1.-wall);
        c*=1.-.236*leaks-.29*dirt-.163*smoothstep(2.16,2.716,style.y);
        c=mix(c,c*vec3(.71,.69,.48),.421*dirt);
        c+=vec3(.021,.017,.013)*wall*noise(style.xy*16.);
        vec3 crossSlope=vec3(n.z,0.,-n.x);
        n=normalize(n+crossSlope*(.26*ridge*(1.-wall)+.18*(fine-.23)));
        float rivet=seam(style.x/.42,.028)*seam((style.y+.065)/.752,.027);
        c*=1.-.39*rivet*(1.-wall);
      }
      float fleck=noise((p.xz+p.yy)*6.);
      float streak=noise(style.xy*vec2(11.87,.72));
      float dirty=1.-smoothstep(.0,.31+.37*streak,style.y);
      c*=.86+.22*fleck+.11*streak-.24*dirty;
      c*=.97-.17*smoothstep(2.28,2.96,style.y);
    }else if(style.z>3.15){
      float warm=clamp((style.z-3.2)*40.,0.,1.);
      vec3 r=reflect(ray,n);
      float fresnel=.102+.58*pow(1.-abs(dot(ray,n)),4.);
      // The covered porch reflects the horizon near eye height.
      float sky=smoothstep(-.18,.12,r.y+.085*(noise(6.*r.xz)-.5));
      vec3 view=reflectedSky(r);
      vec3 horizon=reflectedSky(normalize(r+vec3(0.,.29,0.)));
      float sheen=clamp(.58+r.y,.0,.87);
      float window=step(style.z,3.2253);
      float edge=min(min(style.x,1.-style.x),min(style.y,1.-style.y));
      float border=.37+.63*smoothstep(.0,.057,edge);
      shine=(mix(view,horizon,sheen)+mist(r)*vec3(.109,.186,.34)*sky)*fresnel;
      float sunlit=smoothstep(.0,.59,dot(sunDir,n));
      shine*=(.52+.51*style.y)*(.63+.47*sunlit);
      float skyAngle=smoothstep(-.178,.146,r.y+.037*sin(8.*r.x));
      float streaks=noise(vec2((p.x+p.z)*45.2,2.21*p.y));
      shine*=.96+.19*streaks;
      shine+=lightMix.x*vec3(.039,.072,.115)*skyAngle*(.38+.62*sunlit);
      // Move the folded curtains behind the glass with the viewing angle.
      vec3 behind=p+ray*(.29/max(.21,abs(dot(ray,n))));
      float pleat=dot(behind.xz,vec2(.64,.93));
      float drape=smoothstep(.34,.73,noise(vec2(pleat*1.69,.26)));
      float fold=.4+.23*sin(pleat*39.7)+.16*sin(pleat*21.1);
      float hall=noise(behind.xz*2.3+behind.y*vec2(.53,.64));
      c=mix(vec3(.019,.024,.018),vec3(.033,.047,.064),sky);
      c+=vec3(.223,.191,.163)*(fold*drape+.112*hall);
      float opening=smoothstep(.23,.76,style.x);
      float cloth=(.25+.71*warm)*(.53+.5*fold+.31*hall);
      // The side casement, the airy living room and the shaded entrance
      // face different directions. Leave a dark recess behind each sill.
      float backU=style.x+dot(behind.xz-p.xz,vec2(n.z,-n.x));
      float backV=style.y+(behind.y-p.y);
      float screen=abs(backU-.43-.14*warm)-.54+.137*warm;
      float fabric=smoothstep(-.037,.029,screen+.45*warm+.124*fold);
      float hem=smoothstep(.11,.61,backV+.13*drape);
      float daylight=lightMix.x*window*(.13+.87*sunlit);
      vec3 linen=vec3(.71,.613,.437)*(.57+.71*fold+.19*hall);
      float drawn=clamp(.29*cloth*(1.-.67*opening)+.88*fabric*warm,.0,.97);
      c+=daylight*linen*drawn*(.27+.73*hem);
      c*=border*(.49+.69*drawn);
      shine*=border*(1.-.54*drape)*(.53+1.09*warm);
      shine+=lightMix.x*vec3(.031,.046,.077)*border*(1.-drawn)*sky;
      // A separate warm source per room, occluded by folds and sill.
      vec2 interior=style.xy-vec2(.22+.56*warm,.613);
      float spread=exp(-dot(interior,interior)*5.57);
      float lower=smoothstep(.0,.34,style.y+.23*hall-.082);
      float curtain=mix(1.,(.54+.38*spread+.28*hall)*(.42+.63*lower)*
        (.94-.54*drape+.34*fold*drape)*border,window);
      sparkle=(1.01*lightMix.z+.21*lightMix.y)*warm*warm*curtain;
      warmth=mix(vec3(1.5,.53,.157),vec3(1.29,.827,.462),warm);
    }else if(style.z>3.13){
      // Dark rolled roofing on the low-pitched guesthouses.
      float grit=farmSample(style.xy*.493,.0);
      c*=.76+1.01*grit+.17*noise(style.xy*7.83)-.14*seam(style.x/.979,.016);
      shine=mist(reflect(ray,n))*(.012+.033*pow(1.-abs(dot(n,ray)),3.));
    }else if(style.z>3.115){
      // Mýrar fieldstone. Share the broad radial normal across the
      // fracture planes and project the grain on all three axes so
      // even the steep faces of a boulder retain isolated flecks.
      float radius=length(style.xy);
      vec3 radial=normalize(vec3(style.x,1.03-1.04*radius,style.y));
      n=normalize(mix(n,radial,style.z<3.119?.307:.524));
      vec3 w=n*n;
      vec3 surfaceUV=p*.617;
      float dark=farmSample(surfaceUV.yz,0.)*w.x+farmSample(surfaceUV.xz,0.)*w.y+
                 farmSample(surfaceUV.xy,0.)*w.z;
      vec2 at=p.xz+p.y*vec2(-.82,.48);
      float pit=noise(at*33.18);
      float crust=noise((p.xy+vec2(.172,-.818)*p.z)*11.55);
      float crack=noise(at*8.93+vec2(7.91,6.918)*dark);
      float top=clamp(1.47-radius+.089*n.y,.18,1.);
      float relief=1.-smoothstep(16.,67.,dist);
      float grit=clamp(.89+5.816*(dark-.24)+.573*(pit-.5)+.661*(crust-.5),.189,1.824);
      float lichen=smoothstep(.646,.827,.58*crust+.42*crack+.16*(pit-.4))*top;
      c*=mix(.846,grit,relief)*(.219+.793*top);
      c+=vec3(.218,.194,.097)*lichen*grit*relief*(style.z<3.119?.218:1.);
      n=normalize(n+relief*vec3(.563*(crust-.536),.331*(pit-.41),2.187*(dark-.24)));
    }else if(style.z>3.105){
      // Paving courses meet at a narrow dirt-filled joint.
      vec2 uv=min(style.xy,1.-style.xy);
      float t=farmSample(p.xz*.57,.0);
      float chips=farmSample(mat2(.321,.657,-.657,.321)*p.xz,.0);
      float sand=noise(p.xz*36.83);
      float lip=smoothstep(.003,.061,min(uv.x,uv.y)+.037*(sand-.47));
      c*=clamp(1.56*t+1.146*chips+.612*sand,.265,1.513)*(.627+.39*lip);
      n=normalize(n+vec3(.893*(t-.24),.0,.729*(chips-.24)));
    }else if(style.z>3.1035){
      // The plank runs in the U direction. The V rows separate lid
      // boards (1–13), straps (14–17), sides (18–21), the arch
      // (22–40) and the swing deck (41–57).
      float row=floor(style.y/.16+.001);
      float seed=hash(vec2(row,7.51));
      vec2 uv=vec2(style.x,style.y-row*.16);
      float weather=farmSample(uv*vec2(.263,1.074)+vec2(seed,.176*row),.5);
      vec2 grain=uv*vec2(3.02,71.86)+seed*12.73;
      float wash=noise(grain+weather*.37)-.5;
      float salt=noise(uv*vec2(4.3,13.)+vec2(row,.625));
      float relief=1.-smoothstep(13.,44.,dist);
      // Narrow open joints otherwise disappear between adjacent pixels.
      float span=row>40.?.108:row>21.?.144:.0856;
      float edge=min(uv.y,span-uv.y);
      float pixel=clamp(fwidth(style.y),.001,.091);
      float seam=1.-smoothstep(.0,.007+pixel,edge);
      if(row<14.||row>21.)c*=1.-.68*seam*.013/(.013+pixel)*relief;
      c*=clamp(1.+.19*(seed-.5)+.199*(salt-.52)+relief*(2.491*(weather-.238)+.316*wash),.41,1.56);
      c+=vec3(.028,.021,.016)*smoothstep(.716,.961,salt+.36*wash)*relief;
      if(row>=18.&&row<22.){
        float side=uv.y/.107;
        c*=.421+.713*smoothstep(.0,.934,side)+.36*wash;
      }
      shine=mist(reflect(ray,n))*(.006+.016*pow(max(.0,1.-abs(dot(n,ray))),3.))*relief*(.27+.84*salt);
    }else if(style.z>3.095&&style.z<3.099){
      // Recessed ribs and the rolled rubber edge of the step mat.
      vec2 uv=min(style.xy,vec2(.99,.502)-style.xy);
      float fringe=min(uv.x,uv.y);
      float rug=smoothstep(.016,.021,fringe);
      float grit=noise(style.xy*273.);
      c*=(.578+.841*grit)*(.438+(.731-.58*seam(style.y/.019,.288))*rug);
      shine=mist(reflect(ray,n))*.006*(1.-.741*rug);
    }else if(style.z>3.075&&style.z<3.095){
      // Timber rails, weather screens and the metal stock grid at Mýrar.
      float level=step(.59,abs(n.y));
      vec2 face=mix(vec2(p.x+p.z,p.y),p.xz,level);
      float close=1.-smoothstep(22.,75.,dist);
      if(style.z>3.092){
        sparkle=1.37*(lightMix.z+.216*lightMix.y);
      }else if(style.z>3.085){
        float iron=farmSample(face*.697,.0);
        float stain=noise(face*vec2(4.76,7.78));
        float rust=smoothstep(.47,.881,.739*stain+iron);
        c*=.747+.489*stain+close*1.97*(iron-.244);
        c=mix(c,vec3(.104,.039,.016),rust*close*.809);
        shine=mist(reflect(ray,n))*(.013+.048*level)*(.6+.4*stain)*(1.-rust);
      }else{
        float green=step(1.11,c.g/max(.0005,c.r))*step(c.b,c.g*.826);
        face=mix(face,face.yx,step(3.081,style.z)*(1.-level));
        float bark=farmSample(face*vec2(.486,.717),.5);
        float scratch=noise(face*vec2(9.42,64.17));
        float rain=.61*noise(face*vec2(18.21,1.33))+.39*scratch;
        float raw=1.+close*(2.11*(bark-.234)+.696*(scratch-.532));
        c*=max(.292,raw)*(.764+.463*rain);
        c+=vec3(.094,.082,.039)*smoothstep(.627,.908,bark+.651*rain)*green*close;
      }
    }else if(style.z>3.05&&style.z<3.075){
      // Mýrar: individual vertical boards, darkened grain under the green
      // stain. Plank coordinates are measured across and along the timber.
      float natural=step(3.065,style.z);
      float u=style.x/.137,v=style.y;
      // Seed by the actual facade plane. Two adjacent cabins should
      // have different knots even when their local board numbers match.
      float wall=floor(abs(dot(p,n))*4.+.5);
      float seed=hash(vec2(floor(u),wall));
      float strip=seed+.39*hash(vec2(floor(u)+wall,31.));
      float relief=1.-smoothstep(22.,71.,dist);
      float season=v*(.781+.337*strip)+seed*13.;
      float pitch=hash(vec2(floor(u)+187.+wall,floor(season)));
      vec2 eye=(fract(vec2(u,season))-vec2(.25+.497*pitch,.5))*vec2(1.,3.967);
      float radius=length(eye)+.061*(noise(vec2(11.1*u,v*61.4))-.5);
      float knot=(1.-smoothstep(.033,.181,radius))*smoothstep(.368,.837,pitch);
      float logU=u-eye.x*.83*exp(-9.*radius*radius);
      vec2 uv=vec2(v*(.36+.117*seed)+strip,logU/9.+.073);
      float plank=farmSample(uv,.5);
      float wash=noise(vec2(1.673*u+strip,4.971*v));
      float weather=noise(vec2(.34*u,1.74*v)+vec2(1.71,11.912)+.591*wall);
      float silver=noise(vec2(u*5.965+strip,v*1.822)+.73*weather);
      float grain=noise(vec2(17.632*logU,8.991*v)+plank*.578);
      float fibre=farmSample(vec2(v*.55+.037*wash,logU*.142+.007*grain),.5);
      float seamDark=seam(u,.072);
      float rind=clamp(3.04*plank+2.9*fibre-.59+.66*(wash-.451)+.74*(grain-.52),.146,1.93);
      float board=(.829+.347*seed)*(.749+.563*weather);
      float light=mix(.853,board*(.273+.748*rind),relief);
      float stain=(1.-natural)*(1.-smoothstep(.186,.986,v+.183*wash));
      c*=light*(1.-.34*stain);
      float bleach=smoothstep(.579,.896,.317*wash+.58*fibre+.151*grain+.226*weather+.261*silver);
      c+=mix(vec3(.099,.079,.006),vec3(.091,.078,.049),natural)*bleach*relief;
      vec2 hole=vec2(.346+.17*seed,.037*(strip-.5));
      vec2 fastener=abs(fract(vec2(u,(v+.255)/.687)-hole+.5)-.5)*vec2(.137,.687);
      float nail=(1.-smoothstep(.002,.006+fwidth(v),length(fastener)))*(1.-smoothstep(.004,.014,fwidth(v)));
      c*=(1.-.624*seamDark)*(1.-.733*knot*relief)*(1.-.619*nail);
      float corrugation=.32*(seam(u-.047,.036)-seam(u+.047,.036));
      vec3 across=natural>.5?vec3(0.,0.,1.):vec3(n.z,0.,-n.x);
      n=normalize(n+across*relief*(corrugation+.189*(grain-.5)));
      shine=mist(reflect(ray,n))*(.004+.026*pow(1.-abs(dot(n,ray)),3.))*relief;
    }else if(style.z>2.9){
      float course=clamp(floor((style.z-3.)*1000.+.5)-1.,-1.,27.);
      float k=style.y/.145;
      float row=course>=0.&&style.z<3.05?course+k:k;
      float wallSeed=cottage?step(79.,p.x)+.47*step(.5,abs(n.x)):floor(p.x*.021);
      float board=hash(vec2(floor(row),wallSeed));
      // Offset the scanned boards independently so adjacent courses do not
      // share a knot. Micro wear follows the grain, not the world axes.
      float u=style.x*(.24+.096*board)+board;
      float v=row/9.+.052;
      float plank=farmSample(vec2(u,v),.5);
      float wear=noise(vec2(style.x*.88+board*29.,row*1.08));
      float fine=fbm(vec2(style.x*2.93+board*9.,row*8.53));
      float seamDark=seam(row,.079);
      c*=max(.19,-.218+.45*board+3.82*plank+.319*wear+.224*(fine-.5)-.362*seamDark);
      c+=vec3(.063,.044,.031)*smoothstep(.253,.412,plank+.23*(fine-.51))*(.19+.88*wear);
      if(style.z<3.05){
        // Dried grain, paint loss under the nail heads and a faint sheen
        // on the high fibres. Both texture axes follow the actual course.
        float close=1.-smoothstep(16.,44.,dist);
        vec2 grainUV=vec2(style.x*8.71+board*46.,row*19.35);
        float fibre=noise(grainUV+.31*fine);
        float peel=smoothstep(.63,.85,.53*wear+.29*fibre+.92*plank);
        float salt=smoothstep(.45,.87,wear+.2*(fibre-.5))*peel;
        c*=1.+close*(.37*(fibre-.5)+.21*(wear-.52));
        c+=vec3(.093,.076,.054)*close*salt;
        float gleam=(.016+.042*pow(1.-abs(dot(n,ray)),3.))*(.19+plank+fibre*.74);
        shine=mist(reflect(ray,n))*gleam*close;
        if(cottage){
          // A few sound knots interrupt the straight grain. The figure
          // and the rings stay on one course and disappear before aliasing.
          if(close>.01){
            vec2 cell=vec2(.58*style.x+board,floor(row)+4.17*wallSeed);
            float seed=hash(floor(cell)+13.62);
            vec2 offset=vec2((fract(cell.x)-.17-.66*fract(seed*5.81))*1.724,
                             (fract(row)-.31-.37*fract(seed*8.117))*.145);
            offset.y+=.069*offset.x*(1.-2.*seed);
            float radius=length(offset*vec2(.68,1.31));
            float grain=offset.y+.017*exp(-12.7*radius)*sin(96.*offset.y);
            float clear=close*(1.-smoothstep(.002,.011,fwidth(style.x)));
            float figure=clear*smoothstep(.26,.67,seed)*(1.-smoothstep(.045,.192,radius));
            float rings=cos(649.*grain+2.7*fibre+.72*sin(21.*offset.x));
            float core=1.-smoothstep(.008,.021+.019*seed,radius);
            c*=1.+figure*(.116*rings-.69*core);
            n=normalize(n+vec3(0.,.081*figure*rings,0.));
          }
          // Rain carries the stain down from the lap of the board,
          // leaving the higher fibres of the painted face exposed.
          float wet=noise(vec2(9.51*style.x+.68*board,1.61*row));
          float scale=noise(grainUV*vec2(3.468,.849)+.56*fine);
          float chip=smoothstep(.747,.984,.26*wet+.366*scale+.353*wear+.513*plank);
          c*=1.+close*(.177*(wet-.51)+.143*(scale-.51));
          c+=vec3(.176,.113,.082)*close*chip;
          float bright=lightMix.x*sunlight(p)*max(.0,dot(sunDir,n));
          shine+=vec3(.184,.094,.059)*close*bright*(.154+.419*salt+.391*chip);
        }
        float ao=smoothstep(.0,.34,row*.145)*(1.-smoothstep(2.1,2.63,row*.145));
        c*=.38+.75*ao;
        vec2 fastener=abs(fract(vec2(style.x/.81,row+.18)+.5)-.5)*vec2(.81,.145);
        float nail=1.-smoothstep(.004,.009+fwidth(style.x),length(fastener));
        c*=1.-.46*nail*(1.-smoothstep(.009,.031,fwidth(style.x)));
      }else{
        // Boards in the deck, bench seats and ceiling are in metres.
        // Grain follows their individual long axes.
        if(cottage){
          float soffit=1.-step(.00041,abs(style.z-3.101));
          float rub=step(3.1015,style.z)*(.634+.34*step(3.1025,style.z));
          float close=1.-smoothstep(15.,49.,dist);
          vec2 uv=vec2(style.x+.793*board,row);
          vec2 grid=uv*vec2(.857+.483*board,1.);
          float seed=hash(floor(grid)+wallSeed);
          vec2 eye=(fract(grid)-vec2(.219+.487*seed,.194+.581*board))*vec2(.621,.145);
          float size=length(eye*vec2(.89,1.284));
          float knot=(1.-smoothstep(.005,.018+.009*seed,size))*smoothstep(.37,.737,seed);
          float bark=noise(uv*vec2(4.461,8.719)+.529*plank);
          float salt=smoothstep(.67,.889,.516*bark+1.224*plank);
          c*=1.+close*(.317*(bark-.51)-.681*knot);
          c+=vec3(.093,.061,.048)*salt*close*(1.-soffit+.76*rub);
          // Fibres bow around knots. The roof shields the soffit but
          // not the silver grain in gallery 12 on the table, rail and
          // landing. Fade the thinnest lines before the far view.
          float band=exp(-860.*size*size);
          float ridge=eye.y*band;
          float line=uv.y-ridge*3.12+.056*bark;
          vec2 fibreUV=vec2(uv.x*7.43,37.19*line);
          float grain=noise(fibreUV+.19*plank);
          float rings=sin(639.*size+.37*grain);
          float pixel=max(.0003,.145*fwidth(row));
          float detail=close*(1.-smoothstep(.003,.013,pixel));
          float crack=noise(fibreUV*vec2(.53,1.41)+.337*grain);
          float raw=smoothstep(.468,.739,.347*wear+.256*grain+.44*bark+.39*plank-.077);
          float silver=clamp((.28+.331*raw+.137*rub)*(.586+.412*wear),.0,.697);
          float exposed=(1.-soffit)*close;
          vec3 grey=dot(c,vec3(.29,.56,.15))*vec3(1.626,1.494,1.28);
          c=mix(c,grey,silver*exposed);
          c+=vec3(.062,.049,.032)*raw*exposed*max(.03,grain-.147);
          c*=1.+detail*(.153*rings*band+.623*(grain-.49)-.397*smoothstep(.68,.889,crack));
          // Pairs of recessed screws hold the floor to the joists.
          if(style.z<3.1005){
            float across=abs(fract(row)-.5)*.145;
            float u=style.x-.103+.008*(board-.487);
            vec2 head=vec2(mod(u+.272,.544)-.272,across-.043);
            float r=length(head);
            float aa=clamp(length(fwidth(style.xy)),.0005,.012);
            float ring=1.-smoothstep(.0032,.0062+.53*aa,r);
            float core=1.-smoothstep(.0011,.0034+.42*aa,r);
            float fade=1.-smoothstep(.006,.018,length(fwidth(style.xy)));
            c*=1.-fade*(.771*ring+.138*exp(-4700.*r*r));
            c+=vec3(.076,.067,.058)*fade*core;
          }
          c*=mix(.989,.747,soffit);
          vec3 r=reflect(ray,n);
          float skim=pow(max(0.,1.-abs(dot(ray,n))),3.);
          float flare=pow(max(0.,dot(r,sunDir)),31.);
          shine=(mist(r)*(.014+.061*skim)+vec3(.36,.219,.171)*lightMix.x*flare)
            *close*(.482+.561*wear+.271*rub)*(1.-.793*soffit)*(1.+detail*(.512*grain-.336));
        }else{
          // Contact occlusion under the bench and against the rear board.
          float bench=length((style.xy-vec2(1.17,4.7))*vec2(1.38,.79));
          c*=mix(.81,.55,smoothstep(.73,1.99,style.x));
          c*=1.-.52*(1.-smoothstep(.39,1.09,bench));
        }
      }
    }else if((style.z>1.14&&style.z<1.149)||(style.z>1.27&&style.z<1.5)){
      ${streetPaving}
    }else if(style.z>1.5){
      // Quayside warehouses use a high, continuous row of windows while
      // the much smaller houses in the town have paired casements.
      bool industrial=style.z>2.2;
      vec2 f=abs(fract(style.xy)-(industrial?vec2(.5,.74):vec2(.5,.54)));
      float lit=hash(floor(style.xy)+floor(p.xz*.014));
      float edge=industrial?max(f.x-.36,f.y-.078):max(f.x-.237,f.y-.193);
      float aa=min(.21,.56*length(fwidth(style.xy)))+.003;
      float pane=(1.-smoothstep(-aa,aa,edge))*smoothstep(.008,.021+aa,f.x);
      float frame=1.-smoothstep(-aa,aa,edge-.033);
      c*=.84+.23*noise(p.xz+vec2(.18,1.7)*p.y)-.13*seam(industrial?style.x*11.:style.y*16.,.09);
      c=mix(c,vec3(.83,.81,.77),frame*.69);
      c=mix(c,vec3(.054,.091,.135)*(.68+.68*lit),pane);
      sparkle=(.84*lightMix.z+.228*lightMix.y)*pane*step(industrial?.79:.47,lit);
    }else if(style.z>.5){
      float w=noise(p.xz*3.3);
      float shoulder=min(style.x,1.-style.x);
      float worn=noise(p.xz*.89)+.38*noise(p.xz*.12);
      float chip=noise(p.xz*12.);
      if(style.z<.9){
        if(dist>284.||worn<.41+.28*smoothstep(98.,284.,dist)||shoulder<(w-.46)*.52)discard;
        c*=.57+.57*worn+.28*w;
      }else if(style.z<1.15){
        float edge=.078*(chip-.46)+.173*(w-.31)+.13*(noise(p.xz*.9)-.52);
        if(style.z<1.12){
          if(shoulder<edge)discard;
          if(abs(style.z-1.004)<.0005){
            // The coastal trail shares the farm gravel up to the last
            // bend inside the yard atlas. Bring back loose chips before
            // the surveyed line leaves the atlas to the west.
            float cover=smoothstep(147.,161.,p.x);
            if(cover<.094+.43*chip+.27*w+.119*worn)discard;
          }
          c=mix(c*vec3(.61,.79,.47),c,smoothstep(edge-.04,edge+.146,shoulder));
          if(abs(style.z-1.081)<.0005){
            // The last two metres interleave with the surface laid
            // into the bank. Disperse the loose gravel over the join.
            float station=.584*(-p.x-.19)-.81175*(p.z+27.5);
            if(station<20.74+1.53*w+.39*chip+.35*worn)discard;
          }
        }
        float rut=style.z>1.03?1.-smoothstep(.018,.105,abs(shoulder-.253)):.0;
        float aggregate=.31+2.41*farmSample(p.xz*.487,.0);
        c*=(.31+.29*w+.37*chip+.46*worn+.19*rut)*aggregate;
        if(abs(style.z-1.074)<.0005){
          // Gravel from the pale yard blends into the dark parallel
          // lane. The straight retains the measured two-tone boundary.
          float yard=1.-smoothstep(1.4,21.,length(p.xz+vec2(1521.8,518.7))+.9*(worn-.5));
          float pebble=noise(p.xz*49.31)-.5;
          float rutEdge=1.-smoothstep(.024,.15,abs(.237-shoulder)+.053*(w-.53));
          c*=mix(vec3(1.06,1.,.92),vec3(1.77,1.73,1.61),yard);
          c*=1.-.126*rutEdge+.49*pebble*(1.-smoothstep(.014,.047,length(fwidth(p.xz))));
        }
        if(abs(style.z-1.077)<.0005){
          float dust=smoothstep(.075,.215,shoulder+.036*(chip-.5));
          c*=mix(vec3(.71,.658,.611),vec3(.988,.958,.913),dust);
          c*=1.-.16*rut+.182*(noise(p.xz*43.53)-.5);
        }
        if(abs(style.z-1.091)<.001){
          float course=abs(shoulder-.204);
          float thin=smoothstep(.052,.134,course+.094*chip);
          if(worn+.37*w+.17*chip<.56+.53*thin)discard;
          c=mix(c,c*vec3(.74,.936,.42),thin*.8);
        }
        if(abs(style.z-1.022)<.001){
          // Loose pale aggregate shows through the dark wearing course
          // at the margins. Fade the individual chips at grazing angles.
          float footprint=length(fwidth(p.xz));
          float detail=1.-smoothstep(.022,.092,footprint);
          float grit=farmSample(p.xz*1.39,-.31);
          float gritEdge=shoulder+.061*(w-.5)+.084*(chip-.5);
          float loose=1.-smoothstep(.01,.19,gritEdge);
          float dust=smoothstep(.48,.91,.53*worn+.24*w+.22*chip+.19*loose);
          float fleck=smoothstep(.33,.52,grit+.1*(chip-.51));
          float stone=noise(mat2(31.,17.,-17.,31.)*p.xz);
          float nearGrain=1.-smoothstep(.012,.054,footprint);
          c*=.87+.21*w+detail*(1.17*(grit-.28)+.42*(chip-.5));
          c*=1.+.91*nearGrain*(stone-.5);
          c+=vec3(.115,.090,.060)*(.29*dust+.55*loose+.62*fleck*detail);
          // Return to the pale track leading away from the falls.
          c*=mix(vec3(1.),vec3(2.45,2.05,1.37),smoothstep(58.,73.,-p.x));
          // At the bridge fork the cut follows the true shoulder. Loose
          // gravel from the 3.92 m through trail spills over the first
          // few steps of the dark spur without changing either mesh.
          vec2 fork=vec2(14.8-p.x,p.z-9.7);
          float outwards=dot(fork,vec2(.9134,.4072))-1.97;
          float across=abs(dot(fork,vec2(-.4072,.9134)));
          if(outwards<1.26&&across<.88&&outwards>-.33){
            float edge=outwards+.32*(w-.5)+.28*(chip-.5)+nearGrain*.19*(stone-.5);
            float spill=1.-smoothstep(.078,.795,edge+.23*across);
            float gritMix=.31+.29*w+.37*chip+.46*worn+.135;
            c=mix(c,vec3(.283,.2275,.1822)*gritMix*aggregate,spill);
          }
        }else if(style.z>1.01&&style.z<1.025){
          float cells=grid(mat2(8.,7.,-7.,8.)*p.xz);
          c*=1.-.41*cells*smoothstep(.16,.68,.63*w+.37*chip);
        }
        if(style.z>1.12){
          float joints=seam(style.y*3.,.002);
          c*=.76+.36*noise(p.xz*.59)-.29*joints;
          c*=.52+.47*smoothstep(.029,.183,shoulder+.031*(chip-.47));
          float stains=smoothstep(.63,.86,w+.41*chip)*smoothstep(.0,.111,.15-shoulder);
          c*=1.-stains*vec3(.29,.193,.39);
        }
      }else{
        c*=.64+.28*w+.11*chip+.54*farmSample(p.xz*.71,.0);
        float stripe=1.-smoothstep(.0,.021+fwidth(style.x)*.66,abs(shoulder-.059));
        if(style.z>1.21){
          float wear=0.;
          if(p.x< -968.&&p.z< -391.){
            // Faint paint breaks and a wider apron at the farm drive.
            float zone=smoothstep(968.,1169.,-p.x)*(1.-smoothstep(1374.,1560.,-p.x));
            float gravel=noise(p.xz*16.3)+.36*noise(p.xz*5.231);
            float fade=1.-smoothstep(25.,165.,dist);
            float line=1.-smoothstep(.035,.089,abs(shoulder-.232));
            float dust=1.-smoothstep(.005,.041,shoulder+.019*(chip-w));
            float join=1.-smoothstep(1.79,3.73,abs(p.x+1147.1));
            wear=zone*max(join,.59+.29*gravel-.218*w);
            c*=1.+zone*(.34*(gravel-.668)*fade-.076*line+.14*dust+.09*chip);
            c=mix(c,vec3(.105,.092,.072),zone*dust*(.73+.26*w));
          }
          // The western approach has its own surveyed paint, interrupted
          // around the traffic refuges and the transverse cattle grid.
          if(p.z< -293.&&p.x< -1400.8&&p.x> -1824.3)stripe=0.;
          c=mix(c,vec3(.63,.61,.54),(1.-wear)*stripe*.69/(1.+dist*.01));
        }
        ${tidalPaint}
      }
    }else if(abs(style.z-.284)<.001){
      // Soil pressed against the outside of the shingle steps.
      float seed=farmSample(p.xz*.71,.0);
      float grain=noise(p.xz*33.)-.5;
      float edge=smoothstep(.03,.73,style.x+.27*grain+.13*(noise(p.xz*6.)-.5));
      c=mix(vec3(.135,.107,.075),vec3(.141,.136,.046),edge);
      c=pastureTint(c*clamp(.51+1.92*seed+.51*grain,.32,1.38));
    }else if(style.z>.25){
      vec2 face=p.xz+p.yy*vec2(.516,-.776);
      float pits=farmSample(face*.787,.0);
      float edge=min(style.x,1.-style.x);
      float heel=1.-smoothstep(.0,.156,style.y);
      float wear=noise(face*6.12);
      float chip=noise(face*23.6);
      c*=.117+2.02*pits+.27*wear+.31*chip;
      c*=1.-.17*heel-.22*(1.-smoothstep(.0,.147,edge));
      c*=1.+.22*smoothstep(.91,.96,style.y);
      c*=mix(vec3(.63,.71,.57),vec3(1.),smoothstep(.0,.209,edge+.087*(wear-.71)));
      n=normalize(n+vec3(.18*(chip-.51),.16,.18*(wear-.52)));
    }else if(style.z>.224&&style.z<.232){
      // The bevel exposes the pale, polished grain below the stain. The
      // end grain on a saw cut remains matte, with much shorter fibres.
      vec2 st=style.xy;
      float bevel=step(.227,style.z)-step(.229,style.z);
      float end=step(.229,style.z);
      float close=1.-smoothstep(22.,71.,dist);
      float wash=noise(st*vec2(1.681,13.09));
      float pulse=farmSample(st*vec2(.421,.763)+vec2(.03,.117),.5);
      float fibre=noise(st*vec2(5.691,mix(79.,13.,end))+.316*wash);
      float raw=clamp(1.+2.238*(pulse-.257)+.503*(fibre-.483),.324,1.77);
      c*=mix(.903,raw*(.704+.513*wash),close);
      float rim=.654*bevel+.29*max(0.,n.y);
      float salt=smoothstep(.13,.89,.259*fibre+.728*wash);
      float moss=step(c.r*1.24,c.g);
      vec3 polish=mix(vec3(.161,.109,.071),vec3(.098,.142,.061),moss);
      c+=polish*close*salt*(.058+.421*rim);
      if(cottage){
        // Unevenly exposed faces on the posts and handrails. Keep the
        // original longitudinal coordinates through each corner bevel.
        float detail=1.-smoothstep(.002,.012,fwidth(st.y));
        float split=noise(st*vec2(5.51,137.2)+.33*fibre);
        float streak=noise(st*vec2(1.91,41.74)+.517*split);
        float scar=smoothstep(.485,.853,.694*streak+.44*split+.307*wash-.209);
        float saltLoss=close*smoothstep(.346,.837,.784*wash+.459*streak-.15);
        c*=.959+detail*(.347*(split-.5)-.283*scar);
        c=mix(c,dot(c,vec3(.36,.448,.192))*vec3(1.46,1.087,.827),
          .327*saltLoss+.138*scar*detail);
        c+=vec3(.082,.067,.039)*scar*saltLoss*(.462+.49*rim);
      }
      vec3 r=reflect(ray,n);
      float fade=pow(1.-abs(dot(n,ray)),3.);
      float spec=pow(max(0.,dot(sunDir,r)),48.);
      shine=mist(r)*close*(.007+.034*fade)*(.61+.726*rim);
      shine+=lightMix.x*spec*vec3(.339,.198,.139)*(.318+rim);
    }else if(abs(style.z-.208)<.001){
      // Worn metal around the keyhole and on the round door lever.
      vec3 r=reflect(ray,n);
      float edge=pow(1.-abs(dot(n,ray)),3.);
      float glint=pow(max(.0,dot(sunDir,r)),67.);
      shine=reflectedSky(r)*(.147+.19*edge)
        +vec3(.98,.86,.68)*glint*(lightMix.x+.29*lightMix.y);
    }else if(abs(style.z-.174)<.001&&cottage){
      // The folded lid is separate. The bath wall has smooth vinyl
      // all the way over the lip to the pale waterproof lining.
      int tile=p.x>79.?1:0;
      vec2 axis=cottageAxis[tile].xy;
      vec2 v=axis*cos(style.x)+vec2(-axis.y,axis.x)*sin(style.x);
      float y=p.y-cottageDeck[tile].z-${bathRise};
      float wrinkle=noise(vec2(121.*style.x,2.23*y));
      float panel=seam(style.x*11./(2.*PI),.007);
      float crease=smoothstep(.517,.876,wrinkle)*smoothstep(.59,.84,y);
      float theta=style.y+.036*(wrinkle-.5)-.041*panel;
      n=normalize(vec3(v.x*cos(theta),sin(theta),v.y*cos(theta)));
      float lip=smoothstep(.528,.838,y);
      float foot=smoothstep(-.013,.137,y);
      float scuff=noise((p.xz+p.yy)*96.31);
      c*=max(.18,(.46+.54*foot)*(1.+.264*(scuff-.47)-.413*panel-.169*crease));
      vec3 r=reflect(ray,n);
      float bright=pow(max(.0,dot(sunDir,r)),24.);
      float gloss=.013+.043*lip+.093*pow(1.-abs(dot(n,ray)),3.);
      shine=(mist(r)*gloss+vec3(.189,.171,.154)*bright*lightMix.x)*(.306+.542*lip)*foot;
      shine*=1.-.419*panel-.168*crease;
    }else if(abs(style.z-.144)<.021){
      // Flexible vinyl, moulded chute and dark rubber all have a tight
      // grazing highlight. Keep it independent of the grain on the posts.
      vec3 r=reflect(ray,n);
      float dull=step(.15,style.z);
      float edge=pow(1.-abs(dot(n,ray)),3.);
      float scuff=noise((p.xz+p.yy)*33.7);
      float bright=pow(max(.0,dot(sunDir,r)),mix(47.,12.,dull));
      c*=.906+.193*scuff;
      shine=mist(r)*(.023+.161*edge)*(1.-.68*dull)
        +vec3(.74,.69,.53)*bright*(lightMix.x+.35*lightMix.y)*(1.-.87*dull);
    }else{
      c*=.84+.28*noise((p.xz+p.yy)*6.);
      if(dist<129.){
        float wear=farmSample((p.xz+p.yy*vec2(1.09,.694))*.41,.0);
        c*=.79+.81*wear;
        // Local west / north axes of the concrete crossing. Use the
        // dry wall sample in metres on the piers and their returns.
        if(abs(p.x-10.38)<5.6&&abs(p.z+1.935)<8.2&&p.y>18.1){
          vec2 q=mat2(.9598,.2807,-.2807,.9598)*(p.xz-vec2(10.38,-1.935));
          vec2 norm=mat2(.9598,.2807,-.2807,.9598)*n.xz;
          float x=norm.y*norm.x>0.?q.x-.61*q.y:q.x+.61*q.y;
          if(abs(norm.x)>.93)x=q.y;
          if(abs(norm.y)>.93)x=q.x;
          vec2 uv=vec2(x,p.y-.026*q.x);
          float rain=noise(uv*vec2(14.8,1.43));
          float oxidation=farmSample(uv*1.32,-.17);
          float rust=smoothstep(.34,.67,oxidation+.31*rain);
          float iron=max(step(col.g*1.38,col.r),1.-step(.04,col.g));
          float floorSide=smoothstep(.51,.83,abs(n.y));
          vec2 chart=mix(vec2(.282*x,.814*(p.y-20.08)),.44*q,floorSide);
          chart+=vec2(.021,.014)*(rain-.45);
          vec2 wrap=1.-abs(mod(chart,2.)-1.);
          vec2 bank=(vec2(4.,5.)+wrap*vec2(1071.,122.))/1536.;
          vec3 mortar=texture2D(landingPhoto,bank,-.46).rgb;
          mortar=mix(mortar,mortar.bgr,.32)*vec3(1.08,1.024,.983);
          float pores=length(fwidth(uv));
          float grit=noise(uv*49.8+rain*.25);
          float spots=noise(uv*7.63)+.48*rain+.81*oxidation;
          float age=.19+.81*smoothstep(1.112,1.514,spots+.24*grit);
          float seam=1.-smoothstep(.007,.021+.27*pores,abs(mod(.17+p.y,.372)-.186));
          vec3 wall=mix(col,pow(mortar,vec3(2.13)),.47);
          wall*=max(.24,.818+.471*wear+.143*rain+.30*(oxidation-.21));
          wall*=1.+.616*(grit-.5)*(1.-smoothstep(.018,.061,pores));
          wall*=1.-seam*.17;
          // Repeated wetting has left a rough, discontinuous band
          // above the waterline on the north face of the old bridge.
          float clusters=noise(uv*vec2(6.32,8.13))*.43+oxidation*.37+grit*.31;
          float edge=1.-smoothstep(.014,.128,abs(p.y-20.961+.391*(clusters-.471)-.036*rain));
          float flecks=smoothstep(.424,.688,clusters+.119*rain);
          float scab=smoothstep(.62,.791,clusters+.157*oxidation);
          float pit=smoothstep(1.74,2.12,abs(q.x));
          wall=mix(wall,wall*vec3(1.227,1.186,1.081),pit*.81);
          wall*=1.+.23*clusters-.09+.135*flecks;
          wall*=1.-min(.61,.276*scab+.343*smoothstep(.761,.872,clusters+.14*rain));
          float salt=smoothstep(.529,.711,.68*grit+.34*oxidation+.126*rain);
          wall+=vec3(.049,.045,.036)*salt;
          wall*=1.-smoothstep(2.93,3.79,q.y)*(.091+.525*flecks)*edge;
          float drip=1.-smoothstep(19.81,20.58,p.y+.31*(oxidation-.29)+.26*(rain-.5));
          float lip=smoothstep(2.93,3.92,abs(q.y));
          float stain=max(.09,.74*lip*(1.-smoothstep(21.38,22.08,p.y))+.27*drip);
          float fleck=smoothstep(1.06,1.42,spots+.14*(grit-.5));
          wall*=1.-min(.79,.69*stain*age+.22*drip+.11*fleck);
          float apron=1.-smoothstep(20.217,20.951,p.y+.294*(rain-.5)+.115*grit);
          wall*=1.-.64*apron;
          wall+=vec3(.064,.061,.038)*apron*(1.-age);
          wall+=vec3(.17,.16,.128)*smoothstep(1.144,1.388,spots+.75*(grit-.52))*(1.-age*.48);
          float shadow=(1.-smoothstep(1.42,2.12,abs(q.x)))*(1.-smoothstep(3.51,4.57,abs(q.y)));
          shadow*=1.-smoothstep(22.2,22.52,p.y);
          float line=1.-smoothstep(.006,.168,abs(p.y-22.36));
          c=mix(wall,col*(.54+.89*wear+.47*rain)+rust*vec3(.063,.019,.007),iron);
          float beam=1.-smoothstep(3.82,4.09,abs(q.y));
          beam*=smoothstep(22.21,22.41,p.y)*(1.-smoothstep(22.97,23.17,p.y));
          c*=1.-.299*shadow-.146*line-.409*beam;
          // The north return has two separate stains. Its upper streak
          // runs out at the corner; the lower band follows the wet bank.
          if(q.y>3.7&&p.y<22.42&&abs(q.x)<3.8){
            float end=smoothstep(2.06,2.22,-q.x+.174*(rain-.43));
            float blot=texture2D(grain,(q*.57+uv*vec2(29.,39.))/256.,-.731).r;
            float erosion=.58*blot+.47*grit+.44*rain-.68;
            float shore=20.723+.126*rain+.058*blot-.083*flecks-.219*end;
            shore+=.054*noise(uv*vec2(3.03,1.4));
            float under=1.-smoothstep(-.154,.117,p.y-shore+.137*erosion);
            float bands=1.-smoothstep(.003,.058,abs(mod(p.y-.021*rain,.134)-.067));
            float rim=smoothstep(2.68,3.13,-q.x+.42*erosion+.81*max(0.,21.23-p.y));
            float top=21.458-.067*max(0.,-q.x-2.31);
            float torn=1.-smoothstep(.017,.092,abs(p.y-top+.079+.261*erosion));
            float scoured=1.-smoothstep(21.25,21.51,p.y+.29*erosion-.173*rim);
            float dripLine=max(torn,.93*rim*scoured);
            float pits=smoothstep(.54,.81,blot+.23*rain+.28*erosion);
            float flake=smoothstep(.57,.87,grit+.28*blot-.46*erosion);
            vec3 granular=c*(1.01+.18*erosion+.279*(blot-.5));
            granular+=vec3(.047,.043,.035)*(flake+.316*bands)*smoothstep(20.47,21.05,p.y);
            vec3 soiled=mix(vec3(.016,.013,.012),vec3(.074,.071,.06),pits);
            granular=mix(granular,soiled,clamp(dripLine*(1.32-.39*flake),0.,1.)*end);
            granular*=mix(vec3(1.),vec3(.225,.252,.182),under);
            float thallus=smoothstep(.311,.633,.47*rain+.53*noise(5.9*q+1.3*p.y)+.18*blot);
            granular+=vec3(.012,.013,.006)*under*(pits+.62*thallus);
            granular*=1.+.076*bands;
            c=mix(c,max(vec3(.002),granular),(1.-smoothstep(21.91,22.41,p.y))*lip);
          }
        }

        if(p.z>621.&&p.z<658.&&p.x>56.&&p.x<104.&&c.r>1.17*c.g&&c.g>1.19*c.b){
          float level=step(.58,abs(n.y));
          vec2 at=mix(vec2(p.x+p.z,p.y),p.xz,level);
          float bark=farmSample(at*vec2(.53,1.12),.5);
          float scratch=noise(at*vec2(9.27,48.2));
          float close=1.-smoothstep(21.,47.,dist);
          c*=1.+close*(2.37*(bark-.241)+.38*(scratch-.52));
          c+=close*vec3(.116,.084,.057)*smoothstep(.346,.478,bark+.116*scratch);
          shine=mist(reflect(ray,n))*close*(.009+.026*pow(1.-abs(dot(ray,n)),3.));
        }
      }
    }
    float shadow=1.;
    vec3 glow=vec3(0.);
    bool hall=p.x>138.&&p.x<174.&&p.z>670.;
    if(style.z<3.5&&p.z>622.&&p.z<729.&&(dist<175.||hall||cottage)){
      bool farm=p.z>667.,big=p.z>690.,west=p.x>79.;
      vec2 yard=vec2(${-playCentre[0]},${playCentre[1]});
      bool play=all(lessThan(abs(p.xz-yard),vec2(6.57,5.9)));
      vec2 centre=play?yard:farm?(big?vec2(156.,709.):vec2(159.8,677.5)):
                         (west?vec2(${-westCottage.e},${westCottage.n}):vec2(${-eastCottage.e},${eastCottage.n}));
      vec2 delta=p.xz-centre;
      if(dot(delta,delta)<(farm?(big?367.:43.):66.)){
        int k=play?8:farm?(big?4:6):(west?2:0);
        float bias=(.041+.135*(1.-max(0.,dot(n,sunDir))))*(farm&&big?1.47:1.);
        if(!farm&&!play)bias=.032+.099*(1.-max(.0,dot(n,sunDir)));
        // The July sun comes from the opposite side of the porch. Blend
        // visibility during weather transitions, not the depth samples.
        float low=farm?.0:july;
        float cover=0.;
        if(lightMix.x-low>.01)cover+=(lightMix.x-low)*(1.-directLight((porchView[k]*vec4(p,1.)).xyz,bias));
        if(low>.001){
          float visibility=lowLight(play?2:west?1:0,normalize(N));
          if(cottage&&abs(style.z-.174)<.001&&dist<12.){
            // A close view of the rounded vinyl otherwise resolves
            // individual texels in the shadow of the post.
            vec3 q=(porchView[julyOffset+(west?1:0)]*vec4(p,1.)).xyz;
            float soft=directLight(q,.036+.056*(1.-max(.0,dot(n,sunDir))));
            visibility=mix(visibility,soft,.813*(1.-smoothstep(5.,12.,dist)));
          }
          cover+=low*(1.-visibility);
        }
        if(lightMix.y>.01)cover+=lightMix.y*(1.-directLight((porchView[k+1]*vec4(p,1.)).xyz,bias));
        // The roof still shades the wall from the falls. Retain the
        // low-frequency part of the measured eave and gable shadows.
        float distant=smoothstep(109.,174.,dist);
        shadow=1.-cover*(1.-(play?1.:.169)*distant);
        if(farm&&abs(style.z-.31)<.001){
          // The old concrete stays dark at the turf line. The joint UV
          // stores height above the terrain on both sides of every bay.
          float contact=1.-smoothstep(.01,.46,style.y);
          c*=mix(vec3(.741,.775,.773),vec3(.268,.354,.388),contact);
        }
        if(!farm&&!play){
          float bounce,nearby=1.-smoothstep(69.,147.,dist);
          float cavity=mix(1.,cabinOcclusion(west?1:0,n,bounce),.68+.32*nearby);
          c*=cavity;
          shine*=cavity*(.61+.39*shadow);
          int i=west?3:0;
          glow=(porchGlow(lamps[i],n)+porchGlow(lamps[i+1],n)+.82*porchGlow(lamps[i+2],n))*
               (lightMix.z+.12*lightMix.y);
          // Diffuse light returned by the stained deck reaches the
          // shaded sides of the porch posts and the underside of the eaves.
          glow+=vec3(.083,.048,.026)*lightMix.x*(1.-shadow)*(1.-.69*max(.0,n.y));
          // The long wall below the eave reads much darker than its
          // sun-facing counterpart in the two oblique ground photos.
          // Affect only stained boards and trim. Keep the soffits,
          // glazed entrance, bath, lamps and the two end gables separate.
          bool stain=(style.z>2.9&&style.z<3.05)||(style.z>.224&&style.z<.232);
          if(stain&&harvest>.001&&dist<53.){
            float wall=1.-smoothstep(.21,.616,abs(n.y));
            float end=abs(dot(n.xz,cottageAxis[west?1:0].xy));
            float weight=wall*(1.-smoothstep(.51,.912,end))*harvest*(1.-smoothstep(21.,53.,dist));
            float lit=smoothstep(-.33,.29,dot(n,sunDir));
            // At grazing incidence the varnish still catches the bright
            // hillside, most visibly along the wall beside the bath.
            float shade=weight*(1.-lit)*smoothstep(.272,.575,abs(dot(ray,n)));
            bounce*=1.-.64*shade;
            c*=1.-vec3(.744,.63,.527)*shade;
            shine*=1.-.729*shade;
            float gleam=weight*lit*(.18+.82*shadow)*(.248+smoothstep(.13,.50,c.r));
            shine+=gleam*vec3(.133,.062,.045);
          }
          // The oblique daylight views show a dark, stained long wall
          // beneath the sunlit pitch. Separate this from the end grain
          // and the decking, retaining the close-range varnish response.
          float side=1.-smoothstep(.26,.79,abs(dot(n.xz,cottageAxis[west?1:0].xy)));
          float vertical=1.-smoothstep(.19,.76,abs(n.y));
          float lacquer=smoothstep(12.,83.,dist)*vertical*lightMix.x*(1.-autumn);
          vec3 red=west?vec3(.409,.661,.514):vec3(.303,.61,.492);
          c*=mix(vec3(1.),red,lacquer*(.63+.37*side));
          glow+=vec3(.487,.361,.274)*bounce*harvest*nearby;
        }
        shine*=.81+.19*shadow;
      }
    }
    if(style.z<3.5&&p.x>715.&&p.x<858.&&p.z>453.&&p.z<531.&&dist<151.){
      int tile=westSite(p.xz);
      vec4 plot=westBounds[tile];
      if(all(lessThan(abs(p.xz-plot.xy),plot.zw))){
        int k=10+tile*2;
        float bias=(.069+.131*(1.-max(0.,dot(n,sunDir))))*(tile>=3?1.74:1.);
        float cover=0.;
        if(lightMix.x>.01)cover+=lightMix.x*(1.-directLight((porchView[k]*vec4(p,1.)).xyz,bias));
        if(lightMix.y>.01)cover+=lightMix.y*(1.-directLight((porchView[k+1]*vec4(p,1.)).xyz,bias));
        shadow=1.-cover*(1.-smoothstep(97.,151.,dist));
        if(tile<3){
          float cavity=mix(guestOcclusion(tile),1.,smoothstep(67.,132.,dist));
          c*=cavity;
          shine*=cavity;
          glow=.494*porchGlow(guestLamps[tile],n)*(lightMix.z+.19*lightMix.y);
        }
        shine*=.74+.26*shadow;
      }
    }
    if(style.z>3.5)c=pastureTint(c);
    if(inStreet(p)&&style.z> -807.5&&
      (style.z<.5||style.z>1.5&&style.z<3.5)){
      float factor=streetSun(p,n);
      shadow*=factor;
      shine*=.62+.38*factor;
      c*=.87+.13*factor;
    }
    vec3 lit=surface(c,normalize(n),.93*shadow)*(.79+.21*shadow);
    // Summer sun from the west. Thin-cloud skylight on the exposed
    // hillside overestimates the light inside a narrow, sheltered street.
    if(july>.001&&p.x< -1728.&&p.x> -2590.&&p.z> -396.&&p.z<162.){
      float village=smoothstep(1728.,1793.,-p.x)*(1.-smoothstep(2300.,2590.,-p.x))*
        smoothstep(-396.,-327.,p.z)*(1.-smoothstep(47.,162.,p.z));
      float direct=max(0.,dot(n,sunDir))*sunlight(p)*shadow;
      float leaf=smoothstep(3.5,4.6,style.z);
      float back=.5+.5*max(0.,n.y);
      vec3 sun=vec3(2.51,2.22,1.947)*direct;
      vec3 indirect=vec3(.186,.239,.358)*back+vec3(.059,.048,.034);
      vec3 raw=c*(sun+indirect)*(.79+.21*shadow);
      raw*=1.-leaf*.52;
      lit=mix(lit,raw,july*village*.891);
    }
    if(style.z>1.21&&style.z<1.27&&p.x< -968.&&p.z< -391.){
      float shadow=smoothstep(968.,1169.,-p.x)*(1.-smoothstep(1374.,1560.,-p.x));
      lit*=mix(vec3(1.),vec3(.605,.592,.503),shadow*july);
    }
    if(cottage&&july>.001){
      // A sheltered wall gets skylight but none of the open meadow's
      // extra grazing bounce. Separate it from warm porch fill below.
      float sky=.68+.32*max(.0,n.y);
      float direct=max(.0,dot(sunDir,n))*sunlight(p)*shadow;
      vec3 beam=vec3(2.36,2.21,2.08)*direct;
      vec3 diffuse=vec3(.278,.351,.51)*sky*(.70+.30*shadow);
      if(style.z>3.35)diffuse+=vec3(.183,.118,.087);
      lit=mix(lit,c*(diffuse+beam),july*(1.-smoothstep(73.,161.,dist)));
    }
    vec3 light=lit+c*glow+shine+warmth*sparkle;
    // The autumn obliques separate the sky-facing corrugated roof from
    // the shaded timber beneath. Vertical faces see cool, indirect light.
    if(cottage&&style.z<3.35){
      float wall=1.-smoothstep(.14,.927,n.y);
      light*=mix(vec3(1.),vec3(.199,.387,.642),autumn*wall);
    }
    if((style.z>.5&&style.z<1.5)||(style.z>3.5&&style.z<4.5))light*=yardFactor(p);
    gl_FragColor=vec4(air(light,ray,dist),opacity);
    #include <colorspace_fragment>
  }`


// Surface tags from the same OSM extract as map.json. The two tracks
// uphill from Route 54 are gravel, despite their width in the survey.
const unpaved=new Set([
  40150733,48316915,169284109,190306747,203731692,203731697,203775843,203804746,
  204437587,204437600,223927505,250746447,288218342,288218344,288218355,288218357,
  293998394,298939350,304433963,540587220,553703048,556951464,668531928,668531929,
  668531930,680981282,681663339,681663340,987129943,992429866,992429871,992429885,
  1197736446,1240845602,1240845603,1240856991,1281230522,1281230523,1560785116,
  1560785117,1560785118,1560785119,1560785136,1591303574,1591303577
])

// The centreline is split into three ways at bends. A single mitre on
// each side of the split keeps the broad verge from opening into a wedge.
const townHighway=new Set([372165162,543484977,543484979])
function highwayCorners(){
  const ends=new Map(),route=[...townHighway].map(id=>surveyedRoads.find(q=>q[0]===id)[2])
  for(let k=1;k<route.length;k++){
    const [e,n]=route[k][0],[x,z]=route[k-1].at(-2),[u,v]=route[k][1]
    const L=Math.hypot(e-x,n-z),R=Math.hypot(u-e,v-n)
    const ax=(e-x)/L,az=(n-z)/L,bx=(u-e)/R,bz=(v-n)/R
    const factor=Math.max(.66,1+ax*bx+az*bz)
    ends.set(e,[(az+bz)/factor,-(ax+bx)/factor])
  }
  return ends
}
const highwayEnds=highwayCorners()

export function roads(b,ground,shades){
  const trails=[]
  trackPanels(b,ground,pave)
  for(const [id,span,recorded] of [...surveyedRoads,...localDrives]){
    // The modern Mýrar lane is stamped into the ground with both its
    // aprons. Suppress the older spur to avoid drawing a parallel road.
    if(id===372165160||id===223927506||inParking(id))continue
    const steep=id===702073943||id===1209201613||(id>=368997330&&id<=368997337)
    // These climbing paths are already in the albedo of the slope mesh.
    if(steep||id===64526787||id===298939350||id===1433038496)continue
    const lane=stableLine(id,correctedLane(id,recorded))
    const {width,coords,localPath}=footpath(id,lane,span)
    if(id===169284109){
      resumeDrive(shades,coords,width)
      continue
    }
    const asphalt=id>0&&width>3&&!unpaved.has(id)&&!localPath
    const fellTrack=id===64526788||id===242779224||id===242779225
    const surface=fellTrack?0x544e3e:id===64526897?0x524a39:asphalt?0x515153:width<1.55?0x8a806e:0x938578
    let last,carry=0,prev
    for(let i=1;i<coords.length;i++){
      if(replaceRoad(id,i)){last=undefined;continue}
      const [e,n]=coords[i-1],[E,M]=coords[i]
      const dx=E-e,dz=M-n,len=Math.hypot(dx,dz)
      if(!len)continue
      const steps=id===1281226697,shingle=id===1281226696
      const headland=id===585323708
      const local=Math.hypot(e,n),cabins=Math.hypot(e+103,n-641)<145
      // The two treads above the northern wall are dark gravel in both
      // downstream photographs. The pale worn path continues beyond them.
      const loop=id===518422992,north=loop||id===473963275&&local<93
      const color=north?(loop?0x605d5b:0x535358):surface
      const handrail=!steps&&!shingle&&local<135&&!asphalt
      const count=Math.ceil(len/(local<170||cabins?.64:local<1020?1.59:3.35))
      if(local<165||cabins)trails.push({e,n,dx,dz,len,width})
      if(steps){
        eastSteps(b,ground,shades)
        continue
      }
      // The Háls field track and farm entrance are on the terrain itself.
      // Keep their exclusion above without a second raised ribbon.
      if(id===fieldLaneId||entryStrip(id,i)||id===1197736446)continue
      // The cast approach replaces the former gravel strip from the
      // old bridge. Keep the rest of the track climbing inland.
      if(id===372165159&&i<=4)continue
      // Beyond the steps there is only an eroded fan on the aerial.
      // Its full shape and colour are already in the surveyed surface.
      // The northern end of the trail becomes two faint worn tracks on
      // the spit. The survey resolves both. Taper the strip into them.
      if(shingle||headland&&n>=18.9)continue
      if(id===190306747){
        // Both atlas regions contain the final straight. Switch between
        // them away from a bend or junction; the same road is sampled once.
        shades.drive(...approachTile(e,n),...approachTile(E,M),width,true,i===1?1.3:0,0)
        if(i===coords.length-1)shades.drive(e,n,E,M,width)
        continue
      }
      if(id<0||id===987129943||id===293998394){
        // The west spur continues the mapped drive. The other three
        // approach from the side, so their tracks fade into the junction.
        const branch=id< -1&&i===1,apron=id<0&&i===coords.length-1
        shades.drive(e,n,E,M,width,true,branch?3.14:0,apron?3.43:0)
        continue
      }
      // Merge the narrow footpath with the apron as one distance field,
      // without tyre marks. Retain its surveyed walkable triangles.
      const coast=id===174192948&&i<=4
      if(coast)shades.drive(e,n,E,M,width,false)
      // Adjacent segments share one cross-section at a bend.
      let tx=dz/len,tz=-dx/len
      const start=i===1&&townHighway.has(id)&&highwayEnds.get(e)
      const end=i===coords.length-1&&townHighway.has(id)&&highwayEnds.get(E)
      if(end){
        [tx,tz]=end
      }else if(id===1281230520&&i===coords.length-1){
        tx=northCut[0]*2/width;tz=northCut[1]*2/width
      }else if(i+1<coords.length){
        const [u,v]=coords[i+1],a=u-E,l=v-M
        const r=Math.hypot(a,l)||1
        const f=Math.max(.66,1+(a*dx+l*dz)/(r*len))
        tx=(tx+l/r)/f;tz=(tz-a/r)/f
      }
      const pathHeight=id===496973188&&e>80?approachHeight:walkHeight
      for(let j=last?1:0;j<=count;j++){
        const x=e+dx*j/count,z=n+dz*j/count
        // The upper way now runs southwest of the seat. Move the two
        // guide ropes with both shoulders, returning to the 2021 trace
        // before the next turn. Keep the seed mask on the original way.
        const turnout=id===372165159&&i<=7
        const drift=turnout?2.23*(1-T.MathUtils.smoothstep(.584*(x-.19)-.81175*(z+27.5),14.5,32)):0
        const point=s=>{
          const r=width*.5*(headland?1.-.97*T.MathUtils.smoothstep(z,6.,18.9):1.)
          const pz=z-.584*drift+s*r*(j===count?tz:!j&&start?start[1]:-dx/len)
          const px=id===496973188&&i===1&&!j&&s<0?apronShoulder(pz):
            x-.81175*drift+s*r*(j===count?tx:!j&&start?start[0]:dz/len)
          const y=Math.max(.53,localPath?pathHeight(ground,px,pz):ground.elevation(px,pz))
          return [-px,y+(asphalt?.092:.042),pz]
        }
        const a=point(-1),d=point(1)
        // The old ribbon met the upper seat broadside. These two
        // segments are now part of the sloping ground in yard.js.
        if(last&&!(turnout&&i<=6)){
          const style=coast?1.004:fellTrack?1.091:turnout?1.081:asphalt?(width>5.5?1.25:1.19):width>3?1.07:north?1.022:localPath?1.018:1
          if(stableLanes.has(id)&&e<1690){
            const lane=id===64526785
            pave(b,ground,[last[0],last[1],d,a],lane?0x686562:0x8a857e,lane?1.074:style,trackHeight,id)
          }
          else if(id===242779224&&x>1471)pave(b,ground,[last[0],last[1],d,a],color,style,hillTrailHeight,id)
          else if(asphalt&&(local<1600||townHighway.has(id))||localPath&&local<256||fellTrack)pave(b,ground,[last[0],last[1],d,a],color,style,localPath?pathHeight:null)
          else b.quad(last[0],last[1],d,a,color,.97,1,1,style)
        }
        // The 2021 aerial keeps the rope around the southern hairpin.
        // Both upper junctions and all entrances to the decks stay open.
        const tip=loop&&z<14.5
        if(handrail&&(crossing(x,z)&&!tip||id===496973188&&x<35.5||id===372165159&&z> -42.75)){
          carry=0;prev=null
        }else if(handrail&&Math.hypot(x,z)<104){
          carry+=j>0?len/count:0
          const lower=id===496973188&&x>70
          const joint=lower&&x>81.51
          if(!prev||!joint&&carry>(north?2.83:4.68)||tip&&j===count||(i===coords.length-1&&j===count&&(id===496973188||carry>1.5))){
            carry=0
            const points=[a,d],lift=north?(loop?.625:.534):.58
            const radius=north?.021:lower?.026:.034,cap=north?.028:lower?.031:.046
            for(const [side,[p,y,q]] of points.entries()){
              if(width>2&&id!==372165159&&id!==1281230520)continue
              b.tube(p,y-(lower?.277:.19),q,radius,radius-.001,lift+(lower?.347:.26),0x79583c,6)
              b.tube(p,y+lift+.01,q,cap,cap,.045,0xb59872,6)
              if(prev){
                const [u,,v]=prev[side]
                const sag=north?Math.min(loop?.208:.131,.055*Math.hypot(u-p,v-q)):.119
                cord(b,prev[side],[p,y+lift,q],north?(loop?.018:.021):lower?.012:.015,north?0xb9b29f:lower?0xc7c0ad:0xd8d1bd,sag)
              }
            }
            prev=points.map(([p,y,q])=>[p,y+lift,q])
          }
        }
        last=[a,d]
      }
    }
  }
  return (x,z)=>trails.some(({e,n,dx,dz,len,width})=>{
    const t=T.MathUtils.clamp(((x-e)*dx+(z-n)*dz)/(len*len),0,1)
    return (x-e-t*dx)**2+(z-n-t*dz)**2<(width*.5+.26)**2
  })
}


const workshops=new Set([
  203800029,203800035,203800040,203800041,203800043,203800046,203800048,203800049,
  203800050,203800052,203802225,203802226,203802227,203802230,203802232,203802233,
  203802234,203802236,203802237,203802238,203802240,203802241,203802242,203802244,
  203802245,203802248,203802249,204437597,204437598,204437614,288218349,1591303571,
  1591303573,1591303575,1591303576
])
const flats=new Set([203730941,203730942,203730964,203730985,203754659,
  203754667,203754672,203802247,1018426416])

function townHouse(b,id,e,n,w,d,c,s,base,rnd,shades,glows,ground,obstacle){
  const mill=workshops.has(id),shed=d<5||w<7
  const wall=[0xd9d6ca,0xe8e3d7,0xdbc7b7,0xd1d3c6,0xafb5af,0xebebe4,0xd8d6d2][id%7]
  const roof=[0x374051,0x66625d,0x9f3f38,0x446288,0x336e91,0x87433c,0x4a565d,0x31394a,0x8a8f90][id%9]
  const levels=flats.has(id)?3:!shed&&(w>21||id%6===0)?2:1
  const h=mill?5.42+rnd()*1.65:shed?2.48:3.03*levels+rnd()*.34
  if(rebuilt.has(id)||stableIds.has(id)){
    // Preserve the seed of the other neighbourhoods and the falls.
    if(!mill&&!shed&&id%4!==0)rnd()
    return {replaced:true}
  }
  if(coastalPlan.has(id))
    return coastalHouse(b,id,e,n,w,d,c,s,base,h,rnd,ground)
  if(id===223927463||id===223927497)
    return fellsendi(b,id,e,n,w,d,c,s,base,rnd,shades,glows,ground,obstacle)
  const rise=Math.min(mill?2.09:3.26,d*(mill?.118:.193)),ledge=base+h
  b.frame([-e,n],c,-s,()=>{
    b.slab(0,base-3.3,0,w+.018,3.324,d+.018,0x817e74)
    b.slab(0,base,0,w,h,d,wall,mill?2.35:2)
    const x=w*.5+.26
    for(const k of [-1,1]){
      const z=k*(d*.5+.27)
      b.tri([k*w*.5,ledge,-d*.5],[k*w*.5,ledge,d*.5],[k*w*.5,ledge+rise,0],wall,.87)
      b.quad([-x,ledge-.06,z],[x,ledge-.06,z],[x,ledge+rise,0],[-x,ledge+rise,0],roof,
        1,x*2,Math.hypot(z,rise),2.75)
      b.quad([-x,ledge-.23,z],[x,ledge-.23,z],[x,ledge-.05,z],[-x,ledge-.05,z],0x5d5855)
      for(const i of [-x,x]){
        b.quad([i,ledge-.06,z],[i,ledge+rise,0],[i,ledge+rise-.176,0],[i,ledge-.23,z],wall,.81)
      }
      if(mill){
        const a=w*.5*k+k*.045,m=Math.min(5,d*.58)
        b.quad([a,base,-m/2],[a,base,m/2],[a,base+h*.69,m/2],[a,base+h*.69,-m/2],roof)
        b.slab(a,base+h*.69,0,.18,.184,m+.25,0xa9aea9)
      }
    }
    if(!shed&&!mill){
      b.slab(w*.28,ledge,0,.53,rise+.48,.59,0x81756c)
      b.slab(w*.28,ledge+rise+.44,0,.644,.129,.71,0x4b4e51)
      const xDoor=w*.5+.073
      b.slab(xDoor,base,.057,.119,2.12,1.15,roof)
      b.slab(xDoor+.291,base+2.12,.057,.865,.115,1.49,0x615e56)
    }
    if(mill&&w>15)for(let i=-1;i<=1;i++)b.slab(w*i*.279,ledge+rise-.22,0,.81,.61,.81,0xdbdbd3)
  })
  const az=Math.atan2(s,c)
  shades.project(e,n,w,d,az,h+.55*rise)
  if(!mill&&!shed&&id%4!==0){
    const px=e-s*d*.543,pz=n+c*d*.543
    glows.push([-px,base+1.78,pz,.46+rnd()*.62])
    shades.light(px,pz,5.34)
  }
  return {top:ledge+rise+.62}
}

// Patches of low summer growth on the rise above the north path.
// The aerial mosaic supplies the cover class in each 20 cm square.
// Bend the sprays out from their own roots on the finished triangles.
function riseGrass(scene,uniforms,ground,shades){
  const grass=thatch(scene,uniforms,false,true)
  const rnd=random(170821),{e,n,step,rows}=riseCover
  const surface=ground.elevation
  for(let j=0;j<rows.length;j++)for(let i=0;i<rows[j].length;i++){
    const cover=Number(rows[j][i])/9
    if(!cover)continue
    const x=e+(i+.086+.83*rnd())*step,z=n-(j+.086+.83*rnd())*step
    const h=(.089+.213*cover)*(.816+.358*rnd())
    const dx=(surface(x-.1,z)-surface(x+.1,z))/.2
    const dz=(surface(x,z+.1)-surface(x,z-.1))/.2
    const spin=2.4*j+1.61*i+.8*rnd()
    grass.add(-x,surface(x,z),z,h,dx,dz,.126+.226*cover,rnd(),spin,
      .23+.58*rnd(),.527+.287*rnd()-.141*cover,.963+.361*rnd())
    if(cover>.44)shades.ambient(x,z,.163,.14,1.17,.124,.25)
  }
  return grass.finish()
}

export function settlement(scene,uniforms,ground){
  return finishBuild(buildSettlement(scene,uniforms,ground))
}
export function* buildSettlement(scene,uniforms,ground,status){
  const rnd=random(30134),b=batch(),glows=[]
  const material=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
  const shades=shadeAtlas(uniforms,material)
  const cells=new Map()
  const cell=(x,z)=>Math.floor(x/40)+Math.floor(z/40)*512
  function obstacle(e,n,w,d,top,c=1,s=0,lowPass=false){
    const approach=lowPass?18:0
    const r=Math.hypot(w,d)/2+1.5+approach
    const obj={e,n,c,s,w,d,top,approach}
    for(let x=e-r;x<=e+r+40;x+=40)for(let z=n-r;z<=n+r+40;z+=40){
      const key=cell(x,z)
      if(!cells.has(key))cells.set(key,[])
      cells.get(key).push(obj)
    }
  }
  const onTrail=roads(b,ground,shades)
  climbingFence(b,scene,uniforms,ground,obstacle)
  footGravel(scene,uniforms,ground)
  tidalBridge(b,obstacle,ground,scene,uniforms)
  lowBridge(b,shades,obstacle)
  const platforms=overlook(scene,uniforms,ground,obstacle,shades)
  if(status)yield status('安放村镇和木屋…')
  const village=batch(),plots=batch(),lodges=batch(),centres=[],lamps=[]
  fellStones(village,ground)
  const pads={vertices:[],indices:[]}
  for(const record of survey.houses){
    const [id,e,n,w,d,angle,deck]=placeCottage(record)
    if(atMyrar(id))continue
    const c=Math.cos(angle),s=Math.sin(angle),base=deck??Math.max(.72,ground.elevation(e,n))
    const cabin=deck!==undefined
    const farm=id===223927219||id===223927462
    const house=farmstead(cabin||farm?lodges:b,id,e,n,w,d,c,s,base,ground,shades,glows,pads)
      ||townHouse(village,id,e,n,w,d,c,s,base,rnd,shades,glows,ground,obstacle)
    if(farm)centres[id===223927219?2:3]=new T.Vector3(-e,base+1.6,n)
    if(cabin){
      const i=id===eastCottage.id?0:1
      centres[i]=new T.Vector3(-e,deck+1.68,n)
      for(let j=0;j<3;j++)lamps[i*3+j]=new T.Vector3().fromArray(glows[glows.length-3+j])
    }
    if(!house.replaced)obstacle(e,n,house.w??w,house.d??d,house.top,c,s,cabin)
    if(e>1550&&e<2700&&d>=6&&!workshops.has(id)&&id%3!==1){
      const side=id%2===0?-1:1
      const x=e-c*w*.46-s*side*(d*.5+2.47),z=n-s*w*.46+c*side*(d*.5+2.47)
      const y=ground.elevation(x,z)
      if(ground.townBase(x,z)>3.42){
        if(house.replaced){
          // One height, two canopy parameters and six per branch.
          for(let j=0;j<3+6*9;j++)rnd()
          continue
        }
        const ht=2.2+3.35*rnd()
        tree(village,x,z,y,ht,shades,rnd)
        obstacle(x,z,ht*.49,ht*.49,y+ht)
      }
    }
  }
  const street=batch(),tide=batch(),curbs=batch(),westbound=batch()
  saebolRoads(curbs,ground,shades,obstacle)
  const privateDrives=driveways(curbs,ground)
  streetCars(street,privateDrives,shades,obstacle)
  outbound(westbound,ground,shades,obstacle)
  turnout(westbound,ground,shades,obstacle)
  linkSigns(westbound,ground,shades,obstacle)
  const terraces=saebolVillage(street,ground,shades,glows,obstacle),orchard=batch()
  stables(street,ground,shades,glows,obstacle)
  saebolYards(street,orchard,ground,shades,obstacle,terraces)
  approachYards(street,orchard,ground,shades,obstacle,terraces)
  saebolShore(tide,ground,shades,obstacle)
  const ranges=batch(),shelves={vertices:[],indices:[]}
  const west=myrar(ranges,ground,shades,glows,shelves,obstacle)
  uniforms.guestLamps={value:west.lamps}
  uniforms.guestFrame={value:west.frames}
  // Use exactly the terrain material for the filled shoulders, including
  // stone and turf coverage as well as the road and contact-light maps.
  // Frustum cull the two farms separately, 750 metres apart.
  const surface=new T.ShaderMaterial({uniforms,vertexShader:surfaceVertex,fragmentShader:landFragment})
  for(const [site,name] of [[pads,'Hálsaból · 车库和木廊前的坡道'],[shelves,'Mýrar · 院地与排水沟']]){
    const apron=new T.BufferGeometry()
    apron.setAttribute('position',new T.Float32BufferAttribute(site.vertices,3))
    apron.setIndex(site.indices)
    apron.computeVertexNormals()
    const grade=new T.Mesh(apron,surface)
    grade.name=name
    scene.add(grade)
  }
  if(status)yield status('铺设草场和庭院…')
  const field=garden(plots,scene,uniforms,ground,onTrail,obstacle,shades,lodges,west)
  if(status)yield status('连接车道和屋前步道…')
  const [yardE,yardN]=playCentre
  centres.push(new T.Vector3(-yardE,ground.elevation(yardE,yardN)+1.27,yardN))
  const vehicles=batch()
  carPark(vehicles,ground,shades,obstacle)
  // A depth bias helps a draped trail survive a distant fly-by. On the
  // cottages it would pull trim through the roof at a grazing angle.
  const timber=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide})
  const leaves=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide,
    alphaToCoverage:true})
  function add(part,name){
    const geo=part.geometry();geo.computeVertexNormals()
    const leaf=part===plots||part===orchard
    const solid=part===lodges||part===vehicles||part===ranges||part===spur||part===street||part===tide||part===curbs
    const mesh=new T.Mesh(geo,leaf?leaves:solid?timber:material)
    mesh.name=name;scene.add(mesh)
    return mesh
  }
  const spur=batch()
  townSpur(spur,ground,obstacle,scene,uniforms)
  add(spur,'格伦达菲厄泽 · 镇西挑梁和标杆')
  const cabins=add(lodges,'Hálsaból · 两座木屋与白色农舍')
  const farm=add(ranges,'Mýrar · 农场、谷仓和三座绿屋')
  porchShadows(cabins,centres,lamps,material,farm,west.centres)
  add(b,'54 号公路 · 步桥与山脚农庄').userData.riverCaster=true
  const outlying=add(village,'格伦达菲厄泽 · 岸边村镇')
  const houses=add(street,'Sæból · 西岸住宅'),paving=add(curbs,'54 号公路 · 海湾住宅街')
  houses.userData.footing='wood'
  paving.userData.footing='path'
  const approach=add(westbound,'54 号公路 · 镇西格栅与路灯')
  approach.userData.footing='path'
  const gardens=add(orchard,'Sæból · 庭院树篱')
  Object.assign(gardens.userData,{wind:true,footing:'wood'})
  // From the steel lookout a quarter turn brings these large batches
  // into view together, despite the town being two kilometres away.
  for(const part of [houses,paving,gardens,approach])part.userData.prepareTurn=true
  streetShadows(uniforms.houseShade.value,[houses,paving,gardens,outlying,approach])
  eastArmour(scene,timber,ground,obstacle)
  Object.assign(add(tide,'Sæból · 潮线与礁石').userData,{footing:'rock',wind:true,prepareTurn:true})
  add(plots,'Hálsaból · 防风林和牧场')
  add(vehicles,'教会山瀑布 · 停车场与巴士')

  if(status)yield status('布置河岸植被…')
  const tufts=batch()
  for(let i=0;i<18000;i++){
    const e=rnd()*133-42,n=rnd()*110-59
    const y=ground.elevation(e,n)
    if(y<3.1||riverHeight(e,n)>0||Math.abs(ground.elevation(e+.2,n)-y)>.157||onTrail(e,n)||overlookMask(e,n))continue
    const r=.007+.019*rnd(),h=.054+.16*rnd()**3
    const tint=[0x90854b,0x75773f,0x788447,0x85874a,0x797f41,0x968953][i%6]
    for(let j=0;j<3;j++){
      const x=-e+.13*rnd(),z=n+.13*rnd()
      // Preserve the sequence elsewhere, including the opposite bank.
      if(z< -22&&z> -55&&x<9&&x> -19){
        const s=.584*(-x-.19)-.81175*(z+27.5)
        const t=.81175*(-x-.19)+.584*(z+27.5)
        const h=2.23*(1-T.MathUtils.smoothstep(s,14.5,32))
        if(s> -10&&s<31&&Math.abs(t+h)<2.08)continue
      }
      const a=i*1.745+j*2.11,dx=Math.cos(a)*r,dz=Math.sin(a)*r
      const base=ground.elevation(-x,z)
      const xt=x+.025+2.77*dx,zt=z+dz*2.89
      tufts.quad([x-dx,base-.035,z-dz],[x+dx,base-.035,z+dz],
        [xt+dx*.076,base+h,zt+dz*.076],[xt-dx*.076,base+h,zt-dz*.076],tint,1,1,1,4)
    }
  }
  const rise=riseGrass(scene,uniforms,ground,shades)
  const grass=add(tufts,'溪畔草丛')
  const bank=riverbank(scene,uniforms,ground)
  const glowGeo=new T.BufferGeometry()
  glowGeo.setAttribute('position',new T.Float32BufferAttribute(glows.flatMap(v=>v.slice(0,3)),3))
  glowGeo.setAttribute('energy',new T.Float32BufferAttribute(glows.map(v=>v[3]),1))
  const bulbs=new T.Points(glowGeo,new T.ShaderMaterial({
    uniforms,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      uniform float screenHeight;
      attribute float energy;
      varying float strength;
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(energy*screenHeight*6.5/max(1.,-v.z)+2.,2.,45.);
        strength=energy*(1.-smoothstep(2900.,6400.,-v.z));
      }`,
    fragmentShader:`
      uniform vec3 lightMix;
      varying float strength;
      void main(){
        vec2 q=gl_PointCoord-.5;
        float d=dot(q,q);
        gl_FragColor=vec4(1.61,.803,.285,strength*(lightMix.z+.22*lightMix.y)*(.22*exp(-d*27.)+exp(-d*208.)));
        #include <colorspace_fragment>
      }`
  }))
  bulbs.name='岸边灯火';scene.add(bulbs)
  function height(e,n){
    let h=Math.max(bank.height(e,n),stairCeiling(e,n),field.elevation?.(e,n)??0)
    for(const b of cells.get(cell(e,n))||[]){
      if(b.top<=h)continue
      const dx=e-b.e,dz=n-b.n
      const x=Math.abs(dx*b.c+dz*b.s)-(b.w*.5+1)
      if(x>=b.approach)continue
      const z=Math.abs(-dx*b.s+dz*b.c)-(b.d*.5+1)
      if(z>=b.approach)continue
      if(x<0&&z<0)h=b.top
      else{
        // Keep the full metre around each cabin and play structure. Ease
        // into that level with a 3:4 slope rounded at the top. Even below
        // the west porch the slope meets the terrain within 15 metres.
        const gap2=Math.max(0,x)**2+Math.max(0,z)**2
        if(gap2<b.approach*b.approach)h=Math.max(h,b.top-.75*gap2/(1+Math.sqrt(gap2)))
      }
    }
    return h
  }
  return {height,update:camera=>{
    platforms.visible=camera.position.length()<1270
    grass.visible=camera.position.length()<255
    rise(camera)
    bank.update(camera)
    field(camera)
  }}
}

