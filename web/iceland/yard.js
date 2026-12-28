import * as T from 'three'
import {parkingLight,parkingMask} from './parking.js'
import {cottageSites} from './site-cottages.js'
import {pastureLight,pastureMask} from './pasture-bands.js'
import {fieldLight,fieldMask,inFieldSlot} from './field-lane.js'
import {gateSurvey} from './gate-cover.js'
import {streetTiles,streetLight,atlasHeight as height} from './saebol-sun.js'
import sun from './sun.json'
import summer from './summer.json' with {type:'json'}

// East, north, width, depth, then an inset in the single light map. More
// texels per metre around the two cabins and the walkway than in the town.
const width=2048
const patches=[
  [-196,557,288,240,0,0,576,576],
  [-905,431,192,192,576,0,288,288],
  [423,431,192,192,576,288,288,288],
  [-82,-88,192,192,864,0,576,576],
  [-92,119,96,132,1440,0,288,396],
  ...streetTiles,[1376,-752,1536,1088,0,576,1536,576]
]
// The margins of houseShade hold close ground shadows. Coordinates
// are east, north, extent in metres, then x, y, width and height in texels.
// North runs along the longer texture axis of the white farm.
export const playCentre=[-70.3,645.6]
const insets=[
  ...cottageSites.map(({e,n},i)=>[e,n,19.2,19.2,1536,576+192*i,192,192]),
  [-156,709,28.2,40.8,1440,396,288,180],
  [-159.8,677.5,16,16,1536,960,192,192],
  [...playCentre,13.8,12.6,1728,0,192,192]
]
// In July the low western sun reaches beyond the normal contact maps.
// The extra 128 columns hold just these three masks. Keep north along U.
const lowSites=[0,1,4]
const lowInsets=lowSites.map((site,i)=>{
  const [e,n]=insets[site]
  return [e+8,n-1.2,36,19.2,1920,i*384,128,384]
})
// The fine insets run north along U. Swap the footprint axes when stamping
// contact shade, leaving the broad roof and tree map in its normal bearing.
const contactTiles=areas=>areas.map(([e,n,w,d,...uv])=>[n-d*.5,e-w*.5,d,w,...uv])
const contactAreas=contactTiles(insets)
const soilProfile=new WeakMap()
function imprint(ink,projections,depth,size,maps,areas){
  const {floor,stamp}=soilProfile.get(ink)??{}
  if(!floor)return
  stamp(contactTiles(areas.slice(insets.length)))
  const data=ink.image.data
  for(const [j,[east,north,w,d,x,y,W,H]] of [...areas,...lowInsets].entries()){
    const low=j>=areas.length
    const slot=low?lowStart+(j-areas.length):2*j
    for(let v=0;v<H;v++){
      const e=east+w*((v+.5)/H-.5)
      const offset=(x+(v+y)*width)*4
      for(let u=0;u<W;u++){
        const n=north+d*((u+.5)/W-.5),h=floor(e,n)
        for(let i=0;i<(low?1:2);i++){
          const a=projections[slot+i].elements,at=offset+u*4+i
          const {left:X,bottom:Y,side}=maps[slot+i]
          const U=(-e*a[0]+h*a[4]+n*a[8]+a[12])*size-.5
          const V=(-e*a[1]+h*a[5]+n*a[9]+a[13])*atlasHeight-.5
          const tx=U-X,ty=V-Y
          if(tx<1||ty<1||tx>=side-2||ty>=side-2){
            data[at+2]=0
            continue
          }
          const z=-e*a[2]+h*a[6]+n*a[10]+a[14]+.024
          const ix=Math.floor(U),iy=Math.floor(V)
          const p=iy*size+ix,f=U-ix,g=V-iy
          const left=(depth[p]>z?1-f:0)+(depth[p+1]>z?f:0)
          const right=(depth[p+size]>z?1-f:0)+(depth[p+size+1]>z?f:0)
          const shadow=left*(1-g)+right*g
          data[at]=Math.round(255*shadow)
          if(low)continue
          // B stores the day coverage flag and seven bits of ambient shade.
          // A still marks valid dusk samples, independently of the day sun.
          data[at+2]=i===0?128+data[at+2]:255
        }
      }
    }
  }
  soilProfile.delete(ink)
  ink.needsUpdate=true
}

// Small supports at the playground fall between the half-metre texels of
// the broad map. Share the local frames with the garden mesh so the ground
// beneath the timber and the swing can be shaded at the pixel scale.
// The two ground photographs and six drone views put the blue roof uphill
// of the east cottage. The bridge and box follow the drain, not the slide.
// A frame is [east, north, cos, sin] for batch.frame in west/north space.
const swingAngle=Math.atan2(.90978,.41606)
export const swingFrame=[-67.8264,645.5332,Math.cos(swingAngle),Math.sin(swingAngle)]
export const sandFrame=[-72.637,646.23,Math.cos(.22),-Math.sin(.22)]
export const bridgeFrame=[-72.414,642.054,Math.cos(.253),-Math.sin(.253)]
export function yardPoint([e,n,c,s],x,z){
  return [e-c*x+s*z,n+s*x+c*z]
}
export function yardLocal([e,n,c,s],east,north){
  return [(e-east)*c+(north-n)*s,(east-e)*s+(north-n)*c]
}
// The exposed drain and its tributary use the bridge axes in metres.
export const drainEdge=z=>1.312-.041*z+.079*Math.sin(z*1.42)+.047*Math.cos(z*3.61)
export const drainBed=x=>.103*Math.sin(x*2.28)-.19*Math.max(0,-x-2.72)
function localFrame([e,n,c,s]){
  return `mat2(${c},${-s},${s},${c})*(world.xz-vec2(${-e},${n}))`
}
// Rotate the 54-to-Mýrar lane into the spare 22 m strip along the
// left of the Hálsaból mask. World distances and rut spacing are unchanged.
export function approachTile(e,n){
  const x=e+640.8,z=n-605.5
  return [-191+(x-z)*Math.SQRT1_2,578-(x+z)*Math.SQRT1_2]
}
export const yardLight=`
  // Two desaturated CC0 Poly Haven scans, Weathered Planks above Gravel.
  // Keep the derivatives continuous across tile boundaries and the selected
  // half away from its neighbour through the mip levels.
  uniform sampler2D farm;
  float farmSample(vec2 uv,float halfIndex){
    vec2 scale=vec2(1.,.5);
    vec2 dx=dFdx(uv)*scale,dy=dFdy(uv)*scale;
    float margin=min(.22,.001+.72*(abs(dx.y)+abs(dy.y)));
    vec2 coord=vec2(uv.x,halfIndex+clamp(fract(uv.y)*.5,margin,.5-margin));
    return textureGrad(farm,coord,dx,dy).r;
  }
  uniform sampler2D houseShade;
  ${streetLight}
  uniform vec4 westBounds[5];
  int westSite(vec2 p){
    // Three north terraces, then the two blue-roofed compounds.
    return p.x>828.?2:p.x>811.?1:p.x>786.?0:p.y>495.?3:4;
  }
  vec3 yardFactor(vec3 world){
    vec2 pt=vec2(-world.x,world.z);
    vec2 uv;
    // Use a gutter so the mip levels near a patch edge do not bleed.
    ${patches.map(([e,n,w,d,x,y,u,v])=>`
    if(all(greaterThan(pt,vec2(${e+3}.,${n+3}.)))&&all(lessThan(pt,vec2(${e+w-3}.,${n+d-3}.)))){
      uv=((pt-vec2(${e}.,${n}.))*vec2(${u/w},${v/d})+vec2(${x}.,${y}.))/vec2(${width}.,${height}.);
    }else`).join('')} return vec3(1.);
    vec4 ink=texture2D(houseShade,uv);
    // Preserve the broad tree and terrain shade at the edge of each inset.
    float contact=0.;
    if(pt.y>620.&&pt.y<730.&&pt.x> -171.&&pt.x< -56.){
      vec2 uvLocal=vec2(0.),pixel=vec2(0.);
      ${insets.map(([e,n,w,d,x,y,W,H])=>`
      if(all(lessThan(abs(pt-vec2(${e.toFixed(1)},${n.toFixed(1)})),vec2(${(w/2).toFixed(2)},${(d/2).toFixed(2)})))){
        uvLocal=(pt-vec2(${e.toFixed(1)},${n.toFixed(1)}))/vec2(${w.toFixed(1)},${d.toFixed(1)})+.5;
        pixel=vec2(${x}.,${y}.)+uvLocal.yx*vec2(${W}.,${H}.);
      }else`).join('')} pixel=vec2(0.);
      vec2 radial=abs(uvLocal-.5);
      float blend=1.-smoothstep(.349,.479,max(radial.x,radial.y));
      if(blend>.0){
        vec4 close=texture2D(houseShade,pixel/vec2(${width}.,${height}.),-.31);
        vec2 valid=vec2(min(1.,close.b*(255./128.)),close.a);
        contact=max(.0,(255.*close.b-128.)/127.)*blend;
        ink.rg=mix(ink.rg,close.rg,.889*blend*valid);
      }
    }
    if(pt.x< -715.&&pt.x> -858.&&pt.y>453.&&pt.y<531.){
      int k=westSite(world.xz);
      vec4 plot=westBounds[k];
      vec2 q=(world.xz-plot.xy)*.5/plot.zw;
      float blend=1.-smoothstep(.353,.478,max(abs(q.x),abs(q.y)));
      if(blend>.0){
        vec2 location=vec2(1728.,192.+192.*float(k))+192.*(vec2(q.y,-q.x)+.5);
        vec4 close=texture2D(houseShade,location/vec2(${width}.,${height}.),-.28);
        contact=max(.0,(255.*close.b-128.)/127.)*blend;
        ink.rg=mix(ink.rg,close.rg,.926*blend*vec2(min(1.,close.b*(255./128.)),close.a));
      }
    }
    float shade=dot(ink.rgb,vec3(.42*lightMix.x,.56*lightMix.y,.66));
    if(inStreet(world)){
      float sun=streetSun(world,vec3(0.,1.,0.));
      shade=mix(shade,.58*ink.b+.54*(1.-sun),streetWeight(world));
    }
    if(july>.001&&pt.y>619.&&pt.y<658.&&pt.x> -100.&&pt.x< -40.){
      float shadow=0.,coverage=0.;
      ${lowInsets.map(([e,n,w,d,x,y,W,H])=>`
      {
        vec2 uv=(pt-vec2(${e.toFixed(2)},${n.toFixed(2)}))/vec2(${w}.,${d});
        float fade=1.-smoothstep(.39,.489,max(abs(uv.x),abs(uv.y)));
        if(fade>.0){
          vec2 at=vec2(${x}.,${y}.)+(uv.yx+.5)*vec2(${W}.,${H}.);
          float cover=texture2D(houseShade,at/vec2(${width}.,${height}.),-.24).r;
          shadow=max(shadow,fade*cover);
          coverage=max(coverage,fade);
        }
      }`).join('')}
      shade+=july*(.615*shadow-.39*coverage*ink.r);
    }
    vec3 dim=vec3(1.)-min(vec3(.78),vec3(1.,.965,.9)*shade);
    dim*=1.-.586*contact;
    if(pt.y>619.&&pt.y<661.&&pt.x> -106.&&pt.x< -53.){
      dim*=1.-.39*smoothstep(.53,.92,ink.b);
    }
    return dim+ink.a*vec3(4.1,1.62,.45)*(.14*lightMix.y+lightMix.z);
  }
  uniform sampler2D yardPaths;
  ${parkingLight}
  uniform vec3 lamps[6];
  vec3 lightPool(vec3 point,vec3 world){
    vec3 offset=point-world;
    float spread=max(0.,1.-length(offset)/3.91);
    return vec3(.164,.064,.021)*spread*spread;
  }
  float timberShade(vec2 q,vec2 size,float fade){
    vec2 gap=abs(q)-size;
    return 1.-smoothstep(.0,fade,max(gap.x,gap.y));
  }
  float playShade(vec3 world){
    vec2 lid=${localFrame(sandFrame)};
    vec2 q=${localFrame(swingFrame)};
    vec2 bridge=${localFrame(bridgeFrame)};
    vec2 legs=abs(q)-vec2(.66,.64);
    vec2 shoes=vec2(q.x-2.967,abs(q.y)-.826);
    float posts=max(timberShade(legs,vec2(.061),.182),timberShade(shoes,vec2(.083),.21));
    float frame=timberShade(q-vec2(1.804,-.154),vec2(1.09,.61),.286);
    float box=timberShade(lid,vec2(.755,.611),.207);
    // Only ambient occlusion here. Sunlight passes through the gaps in
    // the planks in the same depth projection used for both porches.
    float arch=timberShade(bridge,vec2(.477,1.297),.266);
    float pad=timberShade(q-vec2(-.971,.273),vec2(.467,.294),.166);
    return 1.-max(max(.772*box,.796*arch),max(.684*posts,.49*max(frame,pad)));
  }
  // The grazed field above the fjord and the cut grass on the cabin side
  // meet at the long fence. Keep the existing turf detail and cloud shade
  // under both. The hay rows follow its bearing until the bend by the farm.
  vec3 westPasture(vec3 base,vec3 world){
    vec2 q=world.xz-vec2(796.,516.);
    if(any(greaterThan(abs(q),vec2(176.,105.))))return base;
    float north=q.y-.16*q.x;
    float zone=smoothstep(-176.,-105.,q.x)*(1.-smoothstep(88.,126.,q.x))
      *smoothstep(-82.,-46.,q.y)*(1.-smoothstep(76.,105.,q.y));
    zone*=smoothstep(.73,.94,N.y)*smoothstep(1.33,3.2,world.y);
    float dist=distance(world,cameraPosition);
    zone*=1.-smoothstep(179.,418.,dist);
    if(zone<.002)return base;
    vec2 uv=vec2(q.x+.16*q.y,north);
    float wind=noise(uv*vec2(.061,.094));
    float lay=noise(uv*vec2(.218,.584))-.5;
    float swath=uv.y+.42*wind+.081*lay;
    // Broken tramlines along the field edge. The shallow hollows stay
    // cooler than sun-bleached stubble left on the high side of the cut.
    float track=abs(abs(swath-3.65)-.829);
    float rut=(1.-smoothstep(.07,.291,track))*smoothstep(-18.,13.,q.x)
      *(1.-smoothstep(58.,83.,q.x))*smoothstep(.148,.893,wind+.34*lay);
    float fence=smoothstep(-.84,1.32,q.x)*(1.-smoothstep(98.,101.,q.x));
    float border=fence*(1.-smoothstep(.083,1.22,abs(north)+.394*lay));
    float mow=noise(vec2(.034*uv.x,swath*.36));
    float rakes=noise(vec2(.173*uv.x,1.49*swath));
    float damp=smoothstep(.038,.419,.59*(mow-.51)+.43*lay+.56*(wind-.47));
    float upper=mix(.49,smoothstep(-.28,.67,north),fence);
    float stubble=.491*lay+.56*(rakes-.5)+.44*(mow-.5);
    float exposed=smoothstep(.057,.371,stubble+.217*(wind-.51));
    vec2 tuft=mat2(.74,.673,-.673,.74)*uv;
    tuft+=vec2(.13*lay,.17*wind);
    float edge=length(fwidth(tuft));
    float lin=noise(tuft*vec2(1.941,4.761))-.5;
    float hair=noise(tuft*vec2(9.41,24.68))-.5;
    float rough=lin*(1.-smoothstep(.058,.367,edge))+.74*hair*(1.-smoothstep(.019,.065,edge));
    float shortGrass=noise(uv*vec2(2.36,8.78))-.5;
    float folds=shortGrass*(1.-smoothstep(.051,.151,edge));
    if(edge<.045){
      vec2 blades=tuft+.083*lin;
      float tips=noise(blades*vec2(11.89,136.24))-.5;
      float seed=noise(blades.yx*vec2(13.57,52.94))-.5;
      rough+=(1.19*tips+.897*seed)*(1.-smoothstep(.012,.045,edge));
    }
    float brightness=1.04+.377*stubble+.479*rough+.231*folds-.137*damp-.309*border-.157*rut;
    vec3 sod=base*max(.36,brightness);
    vec3 flax=vec3(1.19,1.024,.875);
    vec3 wet=vec3(.92,.978,1.031);
    vec3 tint=mix(flax,wet,.26+.36*upper+.29*damp);
    tint+=vec3(.22,.036,-.052)*exposed;
    tint+=vec3(.231,.043,-.057)*rut;
    sod*=mix(tint,vec3(1.),max(autumn,harvest));
    return mix(base,sod,zone);
  }
  ${pastureLight}
  ${fieldLight}
  #ifdef BANK_GRID
  uniform sampler2D gateCover;
  // The detailed bank tiles never overlap the farm drive atlas. Spend
  // that sampler on the 16 cm live cover and soil field. Keep irregular
  // grazing transitions in the material when individual blades disappear.
  vec3 bankGround(vec3 base,vec3 world,vec2 pt){
    vec2 uv=vec2(pt.x+26.,-pt.y)/vec2(144.,80.);
    vec2 cut=min(uv,1.-uv);
    float wet=(1.-smoothstep(-24.,-11.,pt.y))*smoothstep(-72.,-64.,pt.y);
    float scope=wet*smoothstep(.0,.053,min(cut.x,cut.y))*smoothstep(.72,.942,normalize(N).y);
    if(scope<.001)return base;
    vec2 data=texture2D(gateCover,uv,-.41).rg-128./255.;
    float peat=max(.0,-data.r),turf=max(.0,data.r);
    float glint=noise(pt*18.14)-.51;
    float near=1.-smoothstep(5.,39.,length(cameraPosition-world));
    vec3 pigment=vec3(.124,-.156,-.013)*peat+vec3(-.214,.114,-.318)*turf;
    vec3 soil=base*(1.+pigment);
    soil*=clamp(1.+(.40+.46*near)*data.g-.23*peat-.11*turf+
      near*(.31+.62*peat)*glint,.52,1.52);
    return mix(base,soil,scope*(1.-.56*autumn));
  }
  // Station in metres down the former track, starting below the upper
  // turnout. Positive offsets face the seat. See DJI 0822 / 0809 and
  // the summer 2021 NÁTT swath for the bend and the compacted backing.
  vec3 turnout(vec3 grass,vec3 world,vec2 pt){
    vec2 d=pt-vec2(.19,-27.5);
    vec2 st=mat2(.584,.81175,-.81175,.584)*d;
    float s=st.x;
    if(s< -16.||s>24.4||st.y< -7.||st.y>8.9)return grass;
    float shift=mix(.86,2.27,smoothstep(4.,16.,s));
    shift=mix(shift,2.23*(1.-smoothstep(14.5,32.,s))+.124-.04*(s-20.4),smoothstep(15.,20.,s));
    float fold=noise(st*vec2(.48,.74))-.5;
    float roll=noise(st*vec2(1.73,4.48))-.5;
    float detail=1.-smoothstep(.045,.224,length(fwidth(st)));
    float edge=(noise(st*vec2(11.94,15.11))-.5)*detail;
    float grain=farmSample(st*.347,.0)-.25;
    float fines=farmSample(mat2(.119,.093,-.093,.119)*pt,.0)-.25;
    float coarse=fold*.74+roll*.63+edge*.39+3.14*grain;
    float centre=st.y+shift+.147*fold+.066*roll+.035*edge;
    float track=abs(centre);
    // The paired traces in DJI 0822 span about two metres. Let the
    // summer orthophoto control how much bare soil is still visible.
    vec2 ground=texture2D(gateCover,vec2(pt.x+26.,-pt.y)/vec2(144.,80.),-.42).rg-128./255.;
    float bare=1.-smoothstep(-.387,.249,ground.x);
    float worn=1.-smoothstep(.045,.233,abs(track-1.056)+.065*roll);
    float turn=1.-smoothstep(.014,.164,abs(abs(centre+1.23+.147*fold)-1.08));
    worn=max(worn,turn*.49*(1.-smoothstep(12.,19.,s)));
    float wear=noise(st*vec2(.73,1.37)+.42*coarse);
    worn*=smoothstep(-4.7,4.3,s)*(1.-smoothstep(13.7,18.4,s));
    worn*=mix(.37,1.,smoothstep(.04,.79,wear+.54*roll+.28*edge))*(.65+.35*bare);
    float join=smoothstep(16.,23.,s);
    float shoulder=abs(centre+.33*(1.-join));
    float width=mix(2.229,1.77,join)+.23*wear+.34*fold+.61*roll+.35*worn;
    float road=1.-smoothstep(width-1.36,width+.57,shoulder+1.17*coarse);
    road*=smoothstep(-15.8,-4.3,s)*(1.-smoothstep(22.,24.3,s));
    float grassGap=smoothstep(.56,1.27,.13*fold+1.13*wear+.53*roll-.46*worn);
    road*=1.-.57*grassGap*(1.-join);
    road=max(road,min(1.,1.38*worn));
    float speck=noise(pt*vec2(7.66,8.93)+.28*edge);
    float chip=smoothstep(.17,.51,.73*(speck-.5)+.76*edge+1.78*grain);
    float stones=.317*edge+.298*roll+3.49*grain+1.36*fines+.452*chip;
    float tread=1.-smoothstep(.13,.75,abs(track-1.02));
    float loam=noise(st*vec2(.32,.62));
    float dust=.49+.34*loam+.17*tread+.38*fold;
    vec3 rock=mix(vec3(.098,.073,.043),vec3(.317,.239,.158),clamp(dust,.0,1.));
    float shoulderGravel=1.-.37*tread;
    rock*=max(.26,.91+stones*shoulderGravel+.20*roll+.57*ground.y);
    rock*=1.-(.322+.292*wear)*worn-.11*(1.-tread)*grassGap;
    // Meet the aggregate and rut profile of the surviving lane.
    float rim=1.-smoothstep(.063,.419,abs(track-.967));
    vec3 lane=vec3(.274,.223,.174)*(.893+.23*roll+.22*edge+.16*rim);
    rock=mix(rock,lane,smoothstep(15.44,21.72,s));
    // The landing opens onto a fan of grey crushed stone behind the
    // first flight. Its irregular edge runs back to the upper approach.
    float straight=st.y-clamp(.27-.149*s,.16,1.34);
    float wedge=length(vec2(.217*(s-7.54),.36*(st.y-1.81-.23*(s-6.))));
    float back=1.-smoothstep(.57,1.48,wedge+.47*coarse+.22*wear);
    float spine=1.-smoothstep(.51,1.96,abs(straight)+.76*coarse);
    spine*=smoothstep(-15.94,-3.4,s)*(1.-smoothstep(4.4,7.8,s));
    float apron=max(back,spine)*(.992-.18*grassGap);
    vec3 grit=mix(vec3(.072,.063,.049),vec3(.161,.141,.117),wear);
    grit*=max(.24,.88+stones*.97+.244*fold+.24*loam+.68*ground.y);
    rock=mix(rock,grit,apron*(1.-.68*worn));
    vec3 lit=surface(rock,normalize(N),.92)*shipShadow(world,craft,flying);
    return mix(grass,lit,max(apron,road));
  }
  #endif
  vec3 yardSurface(vec3 base,vec3 world){
    vec2 pt=vec2(-world.x,world.z);
    #ifdef BANK_GRID
    base=bankGround(base,world,pt);
    if(pt.x> -13.&&pt.x<19.&&pt.y> -49.&&pt.y< -10.)base=turnout(base,world,pt);
    return base;
    #else
    // The triangular gap west of the long Hálsaból access road holds
    // the Mýrar spur, rotated by swapping north and east. Keep gutters
    // around both entries and leave the parking rows untouched.
    bool west=pt.x< -500.;
    if(west)base=westPasture(base,world);
    if(pt.y>692.&&pt.y<893.&&pt.x< -154.&&pt.x> -326.)base=fieldDrive(base,pt,world);
    vec2 tile=west?pt.yx+vec2(-648.,1264.):pt;
    bool approach=west&&pt.x> -731.5&&pt.y>508.;
    if(approach){
      vec2 d=pt-vec2(-640.8,605.5);
      tile=vec2(-191.,578.)+.70710678*vec2(d.x-d.y,-d.x-d.y);
    }
    vec2 uv=(tile-vec2(-196.,367.))/vec2(192.,384.);
    bool lane=tile.x< -170.&&tile.y>557.;
    bool plot=tile.x< -109.&&tile.y<557.;
    if(west?!(approach?lane:plot):(lane||plot||inFieldSlot(tile)))uv=vec2(-1.);
    if(all(greaterThan(uv,vec2(.001)))&&all(lessThan(uv,vec2(.999)))){
      vec2 mask=texture2D(yardPaths,uv*vec2(1.,.75)).rg;
      if(mask.r<.02)base=brokenTurf(base,pt,mask.g);
      if(pt.x> -97.&&pt.x< -53.&&pt.y>607.&&pt.y<637.){
        // Broken moss and last year's litter show between the green blades.
        // Stay in the same seasonal palette as the adjoining pasture.
        vec2 q=(pt-vec2(-73.9,623.4))*vec2(.067,.112);
        float lay=fbm(pt*vec2(.47,.713));
        float lot=1.-smoothstep(.202,1.371,length(q)+.569*(lay-.47));
        vec2 whorl=vec2(noise(pt*1.833),noise(pt.yx*.978));
        vec2 stems=mat2(.83,.536,-.536,.83)*(pt+.46*lay+.343*whorl);
        float straw=.53*noise(stems*vec2(4.61,43.8))+.47*noise(stems.yx*vec2(6.29,17.7));
        float fibre=noise(stems*vec2(8.1,99.)+.19*whorl);
        float pile=farmSample(stems*.29,0.)-.24;
        float nest=smoothstep(.19,.736,whorl.x+.63*(lay-.491));
        float thatch=max(.117,.012+.927*straw+.451*lay+3.23*pile+.651*(fibre-.382));
        thatch*=.423+.592*nest;
        float litter=smoothstep(.362,.763,lay+.29*(straw-.5)+.41*pile);
        vec3 sod=mix(vec3(.097,.139,.028),vec3(.279,.216,.093),litter);
        vec3 dry=surface(pastureTint(sod*thatch),normalize(N),.819);
        base=mix(base,dry,.873*lot);
      }
      if(pt.x> -115.&&pt.x< -65.&&pt.y>578.&&pt.y<652.){
        // Low broken soil along the cabin drive, most visible below
        // the Y junction. Blend into the grass outside the gravel.
        float bend=clamp(pt.y-594.,.0,31.);
        float lateral=pt.x+98.6-.0048*bend*bend;
        float bank=abs(lateral+.38)-2.64;
        float wear=1.-smoothstep(.572,3.43,bank);
        float wall=smoothstep(579.,594.,pt.y)*(1.-smoothstep(616.,634.,pt.y));
        vec2 pad=pt-vec2(-93.8,630.1);
        float fork=1.-smoothstep(5.,12.,length(pad*vec2(1.,.675)));
        float run=clamp(pt.x+94.,0.,22.);
        vec2 branch=pt-vec2(-94.+run,629.1+.198*run);
        float apron=1.-smoothstep(1.522,4.93,length(branch));
        float mottling=noise(pt*.843);
        float grass=noise(pt*.227+.371*mottling);
        float lip=noise(pt*vec2(2.47,6.631));
        float pebbles=farmSample(pt*.361,0.);
        float open=smoothstep(.225,.718,.731*grass+.47*mottling+.284*(lip-.5));
        float crust=clamp(.753+.46*grass+3.21*(pebbles-.255)+.364*(lip-.5),.254,1.43);
        vec3 soil=mix(vec3(.048,.034,.028),vec3(.143,.109,.081),mottling);
        soil=mix(soil,vec3(.215,.179,.138),apron*.69);
        vec3 earth=surface(soil*crust,normalize(N),.844);
        float falloff=max(wall*wear,max(fork*.78,apron));
        base=mix(base,earth,falloff*(.31+.678*open)*(1.-.265*july));
      }
      if(mask.r>.021){
        float rock=noise(pt*9.64);
        float stone=farmSample(pt*.38,.0);
        float trail=farmSample(mat2(.142,.221,-.221,.142)*pt,.0);
        float damp=fbm(pt*vec2(.488,.399));
        float grain=noise(pt*1.98);
        float width=mask.r-.51+(damp-.47)*.598+(grain-.5)*.288+(rock-.46)*.269;
        float track=smoothstep(.126,.713,mask.g+.157*(damp-.51)+.143*(grain-.52));
        float aggregate=clamp(.43*(rock-.49)+4.71*(stone-.258)+1.46*(trail-.25),-.65,1.68);
        float coarse=1.-smoothstep(.28,.81,mask.r);
        vec3 gravel=mix(vec3(.113,.104,.085),vec3(.38,.325,.267),damp);
        gravel*=.94+.34*aggregate+.42*grain+.31*coarse;
        // Compaction varies along the drive. The track disperses into
        // the same gravel where cars turn in front of each cottage.
        float scuff=.48+.52*noise(pt*.183);
        gravel*=.981+(.084+.187*grain)*track*scuff;
        gravel*=1.-.146*smoothstep(.34,.91,mask.r)*(1.-track)*damp;
        float wetPatch=smoothstep(.51,.71,damp)*smoothstep(.33,.61,grain);
        vec3 normal=normalize(N.y<0.?-N:N);
        float distanceToEye=length(world-cameraPosition);
        if(distanceToEye<77.){
          // The original gravel crop is about 2.6 m across. Mix in larger
          // aggregate with independent orientation and sample the relief
          // on neighbouring grains at close range.
          vec2 stoneUV=pt*.145+vec2(.13,.248);
          float crust=farmSample(stoneUV,.0);
          float bed=farmSample(mat2(.093,-.157,.157,.093)*pt,.0);
          float chip=clamp(6.18*(crust-.239)+3.33*(bed-.253),-.697,1.173);
          float close=1.-smoothstep(13.,71.,distanceToEye);
          float layer=.648+.353*damp+.112*grain;
          vec2 slope=vec2(farmSample(stoneUV+vec2(.00183,0.),.0),
            farmSample(stoneUV+vec2(0.,.00183),.0))-crust;
          slope*=vec2(1.,-1.)*3.28*close;
          normal=normalize(normal+vec3(slope.x,.014,slope.y));
          float bright=smoothstep(.356,.581,crust);
          vec3 grit=mix(vec3(.689,.674,.633),vec3(1.061,.951,.803),grain);
          grit+=vec3(.534,.451,.376)*bright;
          float matrix=clamp((stone-.266)*3.419+(trail-.267)*1.676,-.46,.66);
          grit*=layer*max(.127,.981+matrix+.882*chip);
          gravel*=mix(vec3(1.),grit,close)*(1.+(.116*track-.049)*close);
        }
        if(pt.y>638.&&pt.y<654.&&pt.x> -78.&&pt.x< -60.){
          // Fine, compact soil beneath the play set, grading into the
          // coarser driveway. Keep the individual loose stones in relief.
          vec2 local=${localFrame(bridgeFrame)};
          vec2 bounds=abs(local-vec2(-3.273,3.384))-vec2(3.876,3.69);
          float pad=1.-smoothstep(-.079,1.367,max(bounds.x,bounds.y)+.42*(grain-.5));
          float mottling=noise(pt*4.14);
          float fine=farmSample(mat2(.529,-.377,.377,.529)*pt,.0);
          float slope=clamp(.468+.82*damp+.264*mottling+4.84*(fine-.24),.184,1.812);
          float grit=smoothstep(.238,.46,stone)*(.117+.62*mottling);
          vec3 earth=vec3(.176,.116,.069)*slope*(.961+grit);
          float nearby=1.-smoothstep(.021,.059,length(fwidth(pt)));
          float chip=noise(pt*51.42)+.62*(fine-.24);
          earth*=1.+nearby*clamp(1.621*(chip-.519),-.79,.53);
          vec2 delta=local-vec2(-.67,-2.292);
          float entry=1.-smoothstep(.413,1.562,length(delta*vec2(.566,1.)));
          gravel=mix(gravel,earth,.774*pad);
          gravel*=mix(vec3(1.),vec3(.691,.799,.923),entry);
          normal=normalize(mix(normal,normalize(N),.492*pad));
        }
        if(pt.x> -158.&&pt.x< -62.&&pt.y>560.&&pt.y<692.){
          // Both uphill forks use the existing drive mask. Dark damp
          // aggregate disperses into turf, with paler, drier gravel
          // at the entrance to each of the two summer porches.
          float field=smoothstep(-158.,-138.,pt.x)*(1.-smoothstep(-77.,-62.,pt.x));
          field*=smoothstep(560.,579.,pt.y)*(1.-smoothstep(671.,692.,pt.y));
          field*=1.-smoothstep(-91.,-77.,pt.x)*smoothstep(632.,637.,pt.y);
          float farm=1.-smoothstep(-109.,-102.,pt.x);
          float dampness=clamp(.32+.68*autumn-.272*july-.14*harvest,.0,1.);
          dampness*=1.-.118*farm-.417*smoothstep(621.,633.,pt.y)*(1.-farm);
          float breakUp=noise(pt*vec2(.38,.79));
          float ruts=1.+(.131*track-.067)*(.281+grain+.67*breakUp);
          float silt=clamp(.711+.455*damp+.172*breakUp+.188*(grain-.51),.53,1.26);
          vec3 drive=mix(vec3(1.),vec3(.378,.325,.294),dampness);
          gravel*=mix(vec3(1.),drive*ruts*silt,field);
          // The owner's July photographs show fine, dry aggregate in
          // the wheel tracks between the stone wall and the porches.
          float dry=field*july*smoothstep(.161,.751,mask.r);
          float fine=.714+.217*grain+.128*rock+.153*breakUp;
          vec3 dust=vec3(.204,.179,.159)*fine+gravel*vec3(.834,.819,.861);
          gravel=mix(gravel,dust,dry);
          wetPatch*=1.-.742*dry;
        }
        if(west)gravel*=vec3(.724,.799,.898);
        vec3 road=surface(gravel,normal,.94);
        road=mix(road,road*vec3(.46,.49,.52),wetPatch);
        road+=wetPatch*mist(normalize(world-cameraPosition))*.014;
        float fringe=(aggregate*.271+.211*(rock-.5)+.14*(grain-.51))*coarse;
        float fade=smoothstep(-.268,.171,width+fringe)*smoothstep(.018,.122,mask.r);
        base=mix(base,road,fade);
      }
      if(pt.y>638.&&pt.y<654.&&pt.x> -78.&&pt.x< -60.){
        // Dark peaty soil remains exposed where the turf turns down
        // into gravel. Keep it on the banks, clear of the level yard.
        vec3 norm=normalize(N);
        float detail=noise(pt*vec2(8.71,27.82));
        float cut=1.-smoothstep(.649,.946,norm.y+.183*(detail-.52));
        float roots=farmSample(vec2(pt.x*1.17,(pt.y*.46+world.y)*.51),.0);
        float under=noise(vec2(pt.x+pt.y*.57,world.y)*vec2(23.,4.307));
        vec3 earth=surface(vec3(.084,.055,.027)*(.017+1.97*roots+.413*under),norm,.38);
        base=mix(base,earth,.98*cut);
        // The short grass continues between the sandbox and the swale.
        vec2 local=${localFrame(bridgeFrame)};
        vec2 lid=${localFrame(sandFrame)};
        vec2 lip=abs(lid-vec2(1.28,-.059))-vec2(.41,.982);
        vec2 verge=abs(local-vec2(2.62,1.65))-vec2(1.341,2.401);
        float slope=noise(pt*vec2(2.61,6.3));
        float narrow=1.-smoothstep(-.087,.461,max(lip.x,lip.y)+.28*(detail-.5));
        float wide=1.-smoothstep(-.17,1.38,max(verge.x,verge.y)+.31*(slope-.5));
        wide*=smoothstep(.0,.65,min(pt.x+78.,pt.y-638.));
        float tufts=clamp(.91+2.31*(roots-.23)+.48*(slope-.5)+.77*(detail-.5),.27,1.54);
        vec3 grass=surface(pastureTint(vec3(.131,.158,.033)*tufts),norm,.74);
        base=mix(base,grass,max(.791*narrow,.612*wide)*(1.-cut));
      }
    }
    if(pt.y>124.&&pt.y<316.)base=parkingSurface(base,pt);
    if(pt.y>259.&&pt.y<339.&&pt.x> -7.&&pt.x<70.){
      #ifdef KIRKJUFELL_FOOT
      base=mix(entrySurface(base,pt),base,smoothstep(320.,326.,pt.y));
      #else
      base=entrySurface(base,pt);
      #endif
    }
    vec3 lit=base*yardFactor(world);
    if(pt.y>639.&&pt.y<651.&&pt.x> -76.&&pt.x< -64.)lit*=playShade(world);
    if(world.z>627.&&world.z<658.&&lightMix.x<1.){
      int k=world.x>79.?3:0;
      vec3 pool=.76*lightPool(lamps[k],world)+.31*lightPool(lamps[k+1],world)+.31*lightPool(lamps[k+2],world);
      lit+=pool*(lightMix.z+.15*lightMix.y);
    }
    return lit;
    #endif
  }
`

// Project roofs and tree crowns at the two fixed sun angles. We rebuild the
// mask from the same building coordinates used by the actual meshes. The
// blue channel is contact shade. The alpha channel is porch and street light.
export function shadeAtlas(uniforms,material){
  const data=new Uint8Array(width*height*4)
  const western=[]
  const tex=new T.DataTexture(data,width,height)
  tex.generateMipmaps=true
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
  tex.needsUpdate=true
  uniforms.houseShade={value:tex}
  material.addEventListener('dispose',()=>tex.dispose())
  function footprint(e,n,w,d,angle,layer,strength,fade,round=false,atlas=patches){
    const rect=atlas.find(([x,z,d1,d2])=>e>x&&e<x+d1&&n>z&&n<z+d2)
    if(!rect)return
    const [x,z,d1,d2,u,v,W,D]=rect,c=Math.cos(angle),s=Math.sin(angle)
    const sx=W/d1,sy=D/d2
    const edgeX=Math.abs(c)*w*.5+Math.abs(s)*d*.5+fade
    const edgeZ=Math.abs(s)*w*.5+Math.abs(c)*d*.5+fade
    const ia=Math.max(3,Math.floor((e-x-edgeX)*sx)),ib=Math.min(W-3,Math.ceil((e-x+edgeX)*sx))
    const ja=Math.max(3,Math.floor((n-z-edgeZ)*sy)),jb=Math.min(D-3,Math.ceil((n-z+edgeZ)*sy))
    for(let j=ja;j<jb;j++){
      const dz=(j+.5)/sy+z-n
      let at=((v+j)*width+u+ia)*4+layer
      for(let i=ia;i<ib;i++,at+=4){
        const dx=(i+.5)/sx+x-e
        const a=Math.abs(dx*c+dz*s),b=Math.abs(dz*c-dx*s)
        const edge=round?Math.sqrt(a*a+b*b)-w*.5:Math.max(a-w*.5,b-d*.5)
        if(edge>=fade)continue
        const f=Math.max(0,edge/fade)
        data[at]=Math.max(data[at],Math.floor(255*strength*(1.-f*f*(3-2*f))))
      }
    }
  }
  function project(e,n,w,d,angle,h,tree=false,vehicle=false){
    const farm=n>616&&n<722&&e> -176&&e< -57||n>449&&n<535&&e< -710&&e> -890
    const village=streetTiles.some(([x,z,w,d])=>e>x&&e<x+w&&n>z&&n<z+d)
    const fade=vehicle?.41:tree?1.35:village?.78:farm?.97:2.1
    footprint(e,n,w,d,angle,2,tree?.74:.93,fade,tree)
    for(let channel=0;channel<2;channel++){
      const length=h*(channel===0?1:3.6)
      const count=Math.ceil(length/Math.max(1,Math.min(w,d)*.36))
      for(let i=0;i<=count;i++){
        const r=i/count
        const size=tree?.27+.66*Math.sin(r*2.6):1
        footprint(e+length*r*(channel===0?sun.day[0]/sun.day[1]:1),
          n-length*r*(channel===0?sun.day[2]/sun.day[1]:.83),
          w*size,d*size,angle,channel,(tree?.74:.9)*(1-.34*r),
          (tree?.62:.27)+r*(channel===0?.83:2.2),tree)
      }
    }
  }
  return {
    ...farmDrives(uniforms,material),
    fills:[],project,
    // The bank patch has three samples per metre. Stamp a visibility
    // field traced against the actual steelwork at the same texel centres.
    occlusion(e,n,w,h,rgb){
      const [x,z,span,d,u,v,W,H]=patches[3]
      const a=u+(e-x)*W/span,b=v+(n-z)*H/d
      if(!Number.isInteger(a)||!Number.isInteger(b)||a<u||b<v||a+w>u+W||b+h>v+H||
        rgb.length!==w*h*3)throw Error('Mismatched river shadow atlas')
      for(let j=0,s=0;j<h;j++)for(let i=0;i<w;i++){
        const target=((b+j)*width+a+i)*4
        for(let k=0;k<3;k++)data[target+k]=Math.max(data[target+k],rgb[s++])
      }
    },
    contact(e,n,w,d,angle,shade,fade,round=false){
      const args=[n,e,d,w,-angle,2,shade*(127/255),fade,round]
      if(e< -500)western.push(args)
      else footprint(...args,contactAreas)
    },
    setFloor:floor=>soilProfile.set(tex,{floor,stamp(areas){
      for(const args of western)footprint(...args,areas)
      western.length=0
    }}),
    tree:(e,n,r,h)=>project(e,n,2*r,2*r,0,h,true),
    light:(e,n,r=5,strength=.87)=>footprint(e,n,.24,.24,0,3,strength,r,true),
    ambient:(e,n,w,d,angle,shade=.81,fade=1.21)=>footprint(e,n,w,d,angle,2,shade,fade)
  }
}

// A signed distance mask for the branching gravel drives. Rasterizing the
// centre lines together avoids seams at junctions and hovering on slopes.
// R stores edge distance. G records the pair of compacted wheel tracks.
function farmDrives(uniforms,material){
  const W=768,D=1536,scale=4
  const data=new Uint8Array(W*(D+512)*2),tex=new T.DataTexture(data,W,D+512,T.RGFormat)
  pastureMask(data,W,scale)
  fieldMask(data,W,scale)
  parkingMask(data,W,D)
  tex.generateMipmaps=true
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
  tex.needsUpdate=true
  uniforms.yardPaths={value:tex}
  const gate=gateSurvey()
  uniforms.gateCover={value:gate}
  material.addEventListener('dispose',()=>gate.dispose())
  material.addEventListener('dispose',()=>tex.dispose())
  function drive(e,n,E,N,width,tracks=true,fadeIn=0,fadeOut=0){
    if(e< -500)[e,n,E,N]=[n-648,e+1264,N-648,E+1264]
    const rx=E-e,rz=N-n,len=rx*rx+rz*rz,radius=width*.5
    const length=Math.sqrt(len)
    const ia=Math.max(0,Math.floor((Math.min(E,e)+196-radius-1.1)*scale))
    const ib=Math.min(W,Math.ceil((Math.max(E,e)+196+radius+1.1)*scale))
    const ja=Math.max(0,Math.floor((Math.min(N,n)-367-radius-1.1)*scale))
    const jb=Math.min(D,Math.ceil((Math.max(N,n)-367+radius+1.1)*scale))
    for(let j=ja;j<jb;j++){
      const dz=367+(j+.5)/scale-n
      let k=(j*W+ia)*2
      for(let i=ia;i<ib;i++,k+=2){
        const dx=-196+(i+.5)/scale-e
        const t=len>0?Math.min(1,Math.max(0,(rx*dx+rz*dz)/len)):0
        const distance=Math.sqrt((dx-t*rx)**2+(dz-t*rz)**2)
        const fill=Math.min(1,.5+.47*(radius-distance))
        if(fill<=0)continue
        data[k]=Math.max(data[k],Math.round(255*fill))
        if(tracks&&length>0){
          // Measure each wheel against its own offset segment. Applying
          // the offset to the round gravel cap would draw a circle at
          // every vertex and a bright rung through the middle of the road.
          const along=(rx*dx+rz*dz)/length
          const side=Math.abs(dx*rz-dz*rx)/length-.81
          const over=along-length*t
          const edge=Math.sqrt(side*side+over*over)
          const wear=Math.min(1,fadeIn?along/fadeIn:1,fadeOut?(length-along)/fadeOut:1)
          const rut=wear*(1-2.37*edge)
          if(edge<.421&&rut>0)data[k+1]=Math.max(data[k+1],Math.round(255*rut))
        }
      }
    }
  }
  function chips(e,n){
    if(inFieldSlot(e,n))return 0
    if(e< -500)[e,n]=e> -731.5&&n>508?approachTile(e,n):[n-648,e+1264]
    else if(e< -170||e< -109&&n<557)return 0
    const i=Math.floor((e+196)*scale),j=Math.floor((n-367)*scale)
    if(i<0||i>=W||j<0||j>=D)return 0
    const k=(j*W+i)*2,d=data[k]
    if(d<31||data[k+1]>59)return 0
    return d>195?.061:d<71?.318:.761
  }
  function shoulder(e,n){
    if(inFieldSlot(e,n))return 0
    if(e< -500)[e,n]=e> -731.5&&n>508?approachTile(e,n):[n-648,e+1264]
    else if(e< -170||e< -109&&n<557)return 0
    // Bilinear coverage follows the GPU, including the half-texel offset.
    const x=(e+196)*scale-.5,z=(n-367)*scale-.5
    const i=Math.floor(x),j=Math.floor(z)
    if(i<0||i>=W-1||j<0||j>=D-1)return 0
    const a=x-i,b=z-j,p=(j*W+i)*2,q=p+W*2
    return ((data[p]*(1-a)+data[p+2]*a)*(1-b)+(data[q]*(1-a)+data[q+2]*a)*b)/255
  }
  return {drive,shoulder,chips}
}

// Project the fixed suns once. The first five full-size tiles retain
// the original yard. Mýrar occupies three more half-height rows, without
// a second depth sampler or an extra render pass for the water reflection.
const resolution=512,spans=[16.5,16.5,40.5,14.2,16.4]
const westSpans=[14.67,15.27,15.27,32.8,48.6]
const pairedHeight=resolution*(spans.length+Math.ceil(westSpans.length/2)*.5)
const atlasHeight=pairedHeight+resolution
const lowStart=(spans.length+westSpans.length)*2
// Width and height in the plane normal to the July sun. Porch members
// occupy -5.95..4.17 by -4.48..3.55 m. The play area needs less height.
const lowWidth=13.5,lowHeight=9.75,playHeight=7.25
export function porchShadows(mesh,centres,lamps,material,farm,west){
  const size=resolution*2
  const depth=new Float32Array(size*atlasHeight).fill(-300)
  const point=new T.Vector3(),projections=[],maps=[],areas=[...insets],bounds=[]
  const coords=new Float32Array(Math.max(mesh.geometry.attributes.position.array.length,
    farm.geometry.attributes.position.array.length))
  for(const [j,origin] of [...centres,...west].entries()){
    const k=j-spans.length,near=k<0
    const geometry=(near?mesh:farm).geometry
    const positions=geometry.attributes.position.array,indices=geometry.index.array
    const span=near?spans[j]:westSpans[k]
    if(!near){
      const w=span*.881
      // Remaining 192 x 960 strip of the ambient map, below the play yard.
      areas.push([-origin.x,origin.z,w,w,1728,192*(k+1),192,192])
      bounds.push(new T.Vector4(origin.x,origin.z,w*.5,w*.5))
    }
    const slot=lowSites.indexOf(j)
    const lights=slot<0?[sun.day,sun.dusk]:[sun.day,sun.dusk,summer.sun]
    for(const [i,light] of lights.entries()){
      // Keep the western pairs at their original indices. Put the play
      // area in the spare half row and the cabins together in the last.
      const low=i===2,play=low&&j===4
      const index=low?lowStart+slot:j*2+i
      const side=near&&!play?resolution:resolution*.5
      const bottom=low?(play?pairedHeight-side:pairedHeight):
        near?j*side:resolution*spans.length+Math.floor(k/2)*side
      const z=new T.Vector3(...light).normalize()
      const x=new T.Vector3(z.z,0,-z.x).normalize(),y=new T.Vector3().crossVectors(z,x)
      const view=new T.Matrix4().makeBasis(x,y,z).transpose()
      view.multiply(new T.Matrix4().makeTranslation(-origin.x,-origin.y,-origin.z))
      const left=(low?slot:near?i:2*(k%2)+i)*side
      maps[index]={left,bottom,side}
      const w=low?lowWidth:span,h=low?(play?playHeight:lowHeight):span
      const transform=new T.Matrix4().makeScale(side/(size*w),side/(atlasHeight*h),1)
      transform.setPosition((left+side*.5)/size,(bottom+side*.5)/atlasHeight,0).multiply(view)
      projections[index]=transform
      for(let p=0;p<positions.length;p+=3){
        point.fromArray(positions,p).applyMatrix4(transform)
        coords[p]=point.x*size-.5;coords[p+1]=point.y*atlasHeight-.5;coords[p+2]=point.z
      }
      for(let k=0;k<indices.length;k+=3){
        const a=indices[k]*3,b=indices[k+1]*3,c=indices[k+2]*3
        const X=coords[a],Y=coords[a+1],H=coords[a+2]
        const B=coords[b],C=coords[b+1],D=coords[c],E=coords[c+1]
        const u0=Math.max(left,Math.ceil(Math.min(X,B,D)))
        const u1=Math.min(left+side-1,Math.floor(Math.max(X,B,D)))
        const v0=Math.max(bottom,Math.ceil(Math.min(Y,C,E)))
        const v1=Math.min(bottom+side-1,Math.floor(Math.max(Y,C,E)))
        const det=(B-X)*(E-Y)-(D-X)*(C-Y)
        if(u0>u1||v0>v1||Math.abs(det)<1e-6)continue
        for(let v=v0;v<=v1;v++)for(let u=u0;u<=u1;u++){
          const m=((u-X)*(E-Y)-(v-Y)*(D-X))/det
          const n=((v-Y)*(B-X)-(u-X)*(C-Y))/det
          if(m<0||n<0||m+n>1)continue
          const d=H+m*(coords[b+2]-H)+n*(coords[c+2]-H)
          depth[v*size+u]=Math.max(d,depth[v*size+u])
        }
      }
    }
  }
  imprint(material.uniforms.houseShade.value,projections,depth,size,maps,areas)
  material.uniforms.westBounds={value:bounds}
  const map=new T.DataTexture(depth,size,atlasHeight,T.RedFormat,T.FloatType)
  map.needsUpdate=true
  material.uniforms.porchDepth={value:map}
  material.uniforms.porchView={value:projections}
  material.uniforms.lamps={value:lamps}
  material.addEventListener('dispose',()=>map.dispose())
}
export const porchLight=`
  uniform mat4 porchView[${lowStart+lowSites.length}];
  const int julyOffset=${lowStart};
  uniform sampler2D porchDepth;
  float visibilityAt(vec3 q,float bias){
    vec2 stepSize=1./vec2(textureSize(porchDepth,0));
    vec2 xy=q.xy/stepSize-.5;
    vec2 f=fract(xy),base=stepSize*(floor(xy)+.5);
    vec2 dx=vec2(stepSize.x,0.),dy=vec2(0.,stepSize.y);
    vec4 heights=vec4(texture2D(porchDepth,base).r,texture2D(porchDepth,base+dx).r,
      texture2D(porchDepth,base+dy).r,texture2D(porchDepth,base+stepSize).r);
    vec4 lit=smoothstep(-.022,.026,vec4(q.z+bias)-heights);
    return mix(mix(lit.x,lit.y,f.x),mix(lit.z,lit.w,f.x),f.y);
  }
  // A pixel along the projected ground can change light-space depth
  // by several centimetres at midsummer. Compare each tap on the receiving
  // plane rather than lifting the entire deck and losing its thin shadows.
  float lowLight(int tile,vec3 normal){
    bool play=tile==2;
    mat4 view=porchView[julyOffset+tile];
    vec3 q=(view*vec4(p,1.)).xyz;
    vec3 local=mat3(view)*normal;
    vec2 pixels=vec2(textureSize(porchDepth,0));
    vec2 stepM=play?vec2(${2*lowWidth/resolution},${2*playHeight/resolution}):
                    vec2(${lowWidth/resolution},${lowHeight/resolution});
    vec2 dz=-local.xy*pixels*(stepM*stepM/(local.z<.0?min(-.139,local.z):max(.139,local.z)));
    vec2 uv=q.xy*pixels-.5,f=fract(uv);
    // Other batches receive the same light. Ignore a neighbouring
    // tile if e.g. a stone just outside the measured plot uses it.
    float side=play?${resolution/2}.:${resolution}.;
    vec2 cell=uv-vec2(float(tile)*side,${pairedHeight}.-(play?side:.0));
    if(any(lessThan(cell,vec2(.0)))||any(greaterThanEqual(cell,vec2(side-1.))))return 1.;
    ivec2 base=ivec2(floor(uv));
    vec4 depth=vec4(texelFetch(porchDepth,base,0).r,texelFetch(porchDepth,base+ivec2(1,0),0).r,
      texelFetch(porchDepth,base+ivec2(0,1),0).r,texelFetch(porchDepth,base+ivec2(1,1),0).r);
    vec4 plane=vec4(q.z-dot(dz,f))+vec4(.0,dz.x,dz.y,dz.x+dz.y);
    vec4 lit=smoothstep(-.019,-.003,plane-depth);
    return mix(mix(lit.x,lit.y,f.x),mix(lit.z,lit.w,f.x),f.y);
  }
  float directLight(vec3 q,float bias){
    vec2 d=.82/vec2(textureSize(porchDepth,0));
    vec3 dx=vec3(d.x,0.,0.),dy=vec3(0.,d.y,0.);
    return .25*(visibilityAt(q+dx,bias)+visibilityAt(q-dx,bias)
      +visibilityAt(q+dy,bias)+visibilityAt(q-dy,bias));
  }
  vec3 porchGlow(vec3 lamp,vec3 n){
    vec3 l=lamp-p;
    float r2=dot(l,l);
    float falloff=(1.-smoothstep(10.,27.,r2))/(1.+1.12*r2);
    return vec3(3.48,1.97,.84)*(.203+.79*max(0.,dot(n,normalize(l))))*falloff;
  }
`
