// Breiðafjörður. Sample the actual ridges of the Westfjords well
// beyond the flight boundary, in the same AEQD frame as Kirkjufell.
import * as T from 'three'
import encoded from './headland.json'
import {inflateMap} from './decode.js'

export function coastGeometry(){
  const {vertices,triangles,data}=encoded
  const delta=new Int16Array(inflateMap(data).buffer)
  if(delta.length!==3*(vertices+triangles))throw Error('Invalid Westfjords mesh')
  const position=new Float32Array(vertices*3),index=new Uint16Array(triangles*3)
  let cursor=0
  function channel(out,off,scale){
    let v=0
    for(let i=off;i<out.length;i+=3){
      v+=delta[cursor++]
      out[i]=scale*v
    }
  }
  channel(position,0,-50)
  channel(position,2,50)
  channel(position,1,1)
  for(let c=0;c<3;c++)channel(index,c,1)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(position,3))
  g.setIndex(new T.BufferAttribute(index,1))
  return g
}

const curvature=`const float twiceR=${2*encoded.radius}.;`
const otherSkies=`
  // Stay inside the measured sector. The eye may move several km
  // sideways. Azimuth is geographical, independent of the view cone.
  float northWindow(vec3 ray){
    return smoothstep(.608,.791,ray.z-.067*ray.x);
  }
  float gulfScale(vec3 ray){
    float cloudy=max(.0,lightMix.x-.08*autumn-july-harvest);
    return smoothstep(.414,.886,ray.z-.064*ray.x)*max(.0,1.-autumn-.236*cloudy-.135*harvest)*(1.-spring);
  }
  // Look through the marine layer from the coast and over
  // it on higher flights. Mirror and direct rays share the height.
  float marineLevel(){
    return 1.-smoothstep(12.,191.,abs(cameraPosition.y));
  }
  // Recover the five other skies while the autumn evening fades.
  // The .001 limit agrees with the last snapped tick of the blend.
  vec3 clearWeights(){
    float w=max(.001,1.-autumn);
    return clamp((lightMix-autumn*vec3(.08,.92,.0))/w,.0,1.);
  }
`
const across=`
  ${curvature}
  ${otherSkies}
  float reachNorth(vec3 ray){
    float az=ray.x+.21*ray.y+.009*cameraPosition.z*.001;
    float edge=ray.z+.115*ray.y+.057*az;
    return smoothstep(.488,.799,edge)*smoothstep(-.588,-.274,az);
  }
  // At the dip of the ocean the visible water meets the distant land.
  float aboveSea(vec3 ray){
    return ray.y+2.*sqrt(abs(cameraPosition.y)/twiceR);
  }
  // Colour an open-water ray from either the sky or the finite water
  // plane. Sample at the closer intersection with the curved sea so
  // that the plane edge and the horizon remain attached on climbs.
  vec3 openSound(vec3 ray,float pitch){
    float h=abs(cameraPosition.y);
    float high=smoothstep(13.,228.,h);
    float dip=2.*sqrt(h/twiceR);
    float fall=max(-ray.y,dip);
    float slope=sqrt(max(.0,fall*fall-dip*dip));
    float d=2.*h/max(.00002,fall+slope);
    // One pixel covers kilometres at tangency. Fade out the
    // short wind streaks there to keep the water from crawling.
    float area=pitch*d/max(.002,slope);
    vec2 p=cameraPosition.xz+ray.xz*d;
    vec2 uv=mat2(.938,-.347,.347,.938)*p*vec2(.00084,.00175)+seconds*vec2(-.0022,.0044);
    float swell=noise(uv*.293);
    float wave=noise(uv+.79*swell);
    float streak=noise(uv*vec2(2.19,6.28)+2.68*wave);
    float crest=.098*(swell-.5)*(1.-smoothstep(618.,2055.,area))
      +.096*(wave-.5)*(1.-smoothstep(134.,725.,area))
      +.124*(streak-.5)*(1.-smoothstep(20.,87.,area));
    float bank=noise((ray.xz+cameraPosition.xz*.000014)*vec2(21.,13.));
    vec2 cloud=(ray.xz+cameraPosition.xz*.000027)*vec2(31.,14.);
    float rain=noise(cloud+vec2(.002*seconds,117.*aboveSea(ray)+.472*bank));
    float curl=noise(2.3*cloud+vec2(.003*seconds,291.*aboveSea(ray)+.71*rain));
    float seam=aboveSea(ray)+.0021*(bank-.5)+.0037*(rain-.5)+.011*crest;
    float line=smoothstep(-.024,.001,seam);
    float sun=pow(max(.0,dot(vec3(ray.x,-ray.y,ray.z),sunDir)),7.);
    vec3 w=clearWeights();
    float julyDay=july/max(.001,1.-autumn);
    float fallDay=harvest/max(.001,1.-autumn);
    float fog=smoothstep(-.044,.001,seam);
    vec3 day=mix(vec3(.167,.284,.413),vec3(.561,.694,.836),fog);
    vec3 autumnBlue=mix(vec3(.071,.184,.365),vec3(.231,.427,.633),fog);
    float reach=smoothstep(3150.,13700.,d+1840.*(bank-.5)+2540.*(rain-.5));
    // The summer panorama holds a narrow, lighter band of haze
    // offshore. Let it break up in distance and close on low flights.
    float sheen=high*reach*(1.-.873*fog);
    vec3 blue=mix(vec3(.119,.212,.462),vec3(.126,.287,.564),reach);
    blue+=vec3(.034,.054,.116)*sheen*(.621+.571*(rain-.5)+.568*(curl-.5));
    day=mix(day,autumnBlue,fallDay);
    // At grazing summer angles a much darker sea is still
    // visible below the haze in the coastal photographs.
    vec3 nearBlue=mix(vec3(.022,.048,.135),vec3(.031,.081,.218),line);
    day=mix(day,mix(nearBlue,blue+line*vec3(.038,.063,.094),high),julyDay);
    day*=mix(.50+.254*line,1.,high);
    vec3 gold=mix(vec3(.197,.119,.119),vec3(.386,.228,.187),line);
    gold+=vec3(1.086,.496,.126)*sun;
    vec3 sea=w.x*day+w.y*gold+w.z*mix(vec3(.009,.032,.046),vec3(.012,.041,.058),line);
    sea*=1.+crest+.039*(bank-.5)+.115*(rain-.5)+.082*(curl-.5);
    float film=high*smoothstep(-.0075,.0034,seam);
    return mix(sea,vec3(.442,.682,1.061),film*julyDay);
  }
  vec3 northernSea(vec3 ray,float pitch){
    float t=aboveSea(ray);
    float h=abs(cameraPosition.y);
    float high=smoothstep(157.,984.,h);
    // Near solution of the ray/sea intersection on the same curved
    // surface as the far ridge. Keep the distance finite at tangency.
    float dip=2.*sqrt(h/twiceR);
    float fall=max(-ray.y,dip);
    float slope=sqrt(max(.0,fall*fall-dip*dip));
    float range=2.*h/max(.00002,fall+slope);
    vec2 place=cameraPosition.xz+ray.xz*range;
    vec2 wind=vec2(.936,.352);
    vec2 along=vec2(dot(place,wind),dot(place,vec2(-wind.y,wind.x)));
    vec2 speed=vec2(.003,-.005)*seconds;
    vec2 q=along*vec2(.00061,.00131)+speed;
    // A pixel can contain several kilometres of ocean. Quench the
    // smallest streaks first to avoid a crawl along the horizon.
    float area=pitch*range/max(.002,slope);
    float fade=1.-smoothstep(211.,1150.,area);
    float shade=noise(q*.562);
    float roll=noise(q*.872+vec2(41.,-67.));
    float body=shade*.597+.403*roll-.5;
    float deck=fbm(q*vec2(.31,.194)+.31*body)-.519;
    float depth=smoothstep(7270.,74200.,range);
    float plume=1.-smoothstep(710.,3700.,area);
    float glint=0.;
    float shortWind=1.-smoothstep(33.,191.,area);
    if(shortWind>.001){
      vec2 curl=along*vec2(.0037,.0191)+vec2(1.42*body,.64*shade)+1.34*speed;
      vec2 side=mat2(.818,-.575,.575,.818)*along;
      vec2 ridge=side*vec2(.0093,.0461)+1.16*speed+1.36*body;
      glint=shortWind*(.324*(noise(curl)-.5)+.251*(noise(ridge)-.5));
      if(area<77.)glint+=.43*(noise(ridge*2.3)-.5)*(1.-smoothstep(14.,77.,area));
    }
    float valley=.00136*(noise(vec2(ray.x*27.+.11*deck,ray.z*9.7))-.5);
    float notch=t+valley+.0027*body*fade+.0025*plume*deck;
    float rift=smoothstep(-.0129+.0057*(1.-high),.00286,notch);
    vec3 ink=vec3(.031,.052,.092);
    vec3 surf=vec3(.08,.124,.178);
    vec3 bay=mix(ink,surf,rift);
    vec3 sea=mix(vec3(.071,.131,.203),vec3(.185,.177,.173),depth);
    sea=mix(sea,vec3(.124,.153,.221),rift);
    float sun=pow(max(.0,dot(normalize(vec3(ray.x,-ray.y,ray.z)),sunDir)),29.);
    // The narrow streaks merge at the tangent. Distant cloud cover is
    // split across the wind into long, separated sunlit paths.
    float crest=glint+.27*body*fade+.44*plume*deck;
    // Across the long fetch the prevailing cloud shadow is broad. Let
    // broken lower clouds cut into it instead of a perfectly level bar.
    vec2 light=vec2(ray.x*9.14,ray.z*7.63)+cameraPosition.xz*.00011;
    float stripe=fbm(light+.19*plume*deck+.031*body);
    float breakup=smoothstep(.366,.68,stripe+.11*body);
    vec2 lane=vec2(.00276*along.x-.000728*along.y,.000156*along.y)+.63*speed;
    float local=noise(lane+vec2(1.83*deck,2.3*body*fade));
    float streak=smoothstep(.299,.749,roll*.139+.28*stripe+.581*local);
    float atSeaLevel=1.-smoothstep(.002,.027,slope);
    float lightness=high*(.756+.208*(streak-.5)*fade+.464*(stripe-.5))+.16*high*atSeaLevel;
    lightness+=.154*streak*smoothstep(105.,267.,h)*plume;
    bay=mix(bay,sea,clamp(lightness,.0,1.));
    bay=mix(bay,sea,high*breakup*(1.-rift)*.277);
    bay+=vec3(.026,.028,.031)*(stripe-.457)*high;
    bay*=max(.5,1.+crest);
    bay+=vec3(.244,.192,.116)*sun*(.135+high*.451)*max(.2,1.+.72*crest);
    return bay;
  }
`
export const distantWater=across+`
  vec3 darkSound(vec3 base,vec3 ray,float dist,float pitch){
    if(autumn<1.&&dist>1030.&&ray.z>.336){
      float window=gulfScale(ray);
      if(window>.001){
        if(aboveSea(ray)>.0&&northWindow(ray)>.001)discard;
        float height=smoothstep(15.,330.,abs(cameraPosition.y));
        float amount=window*smoothstep(1030.+825.*height,4210.+5120.*height,dist);
        if(amount>.001)base=mix(base,duskMeter(openSound(ray,pitch)),amount);
      }
    }
    if(dist<825.||autumn<.001)return base;
    // Higher flight angles expose the transition through the cloud
    // shadow. Sample a moving front in metres instead of a range ring.
    float height=smoothstep(95.,427.,abs(cameraPosition.y));
    float reach=reachNorth(ray);
    float cover=.5;
    if(height*reach>.001 && dist<18900.){
      vec2 drift=p.xz*vec2(.00043,.00023)+seconds*vec2(.00124,-.0011);
      cover=fbm(drift+.151*noise(.437*drift));
    }
    float blend=smoothstep(2530.-height*600.,6470.+height*6740.,dist+height*6560.*(cover-.48));
    float amount=autumn*blend*reach;
    // The physical horizon is closer than a flat reflective sheet
    // at low altitude. Let background geometry show through beyond
    // the tangency, while all near water keeps its own depth.
    if(amount>.001&&dist>4470.&&aboveSea(ray)>.0)discard;
    if(amount>.999)return duskMeter(northernSea(ray,pitch));
    // In a grazing view across the enclosed sound the short ripples
    // reflect the cold gap under the eastern bank of clouds.
    float east=smoothstep(.287,.602,-ray.x)*smoothstep(.249,.65,ray.z);
    float shelf=1.-smoothstep(24.,109.,abs(cameraPosition.y));
    float spread=smoothstep(.49,.81,-ray.x);
    float open=smoothstep(825.,2470.,dist)*(1.-smoothstep(5410.,8050.,dist));
    float glitter=noise(p.xz*vec2(.0019,.0048)+vec2(.01,-.019)*seconds);
    vec3 ice=mix(vec3(.039,.109,.145),vec3(.092,.177,.209),spread);
    vec3 silver=vec3(.024,.013,.008)*(1.-spread);
    float soft=1.-smoothstep(.029,.073,-ray.y);
    vec3 water=base+east*open*soft*autumn*(shelf*ice+silver)*(.864+.264*glitter);
    float incidence=smoothstep(.55,.765,-ray.x);
    float shelter=smoothstep(27.,79.,abs(cameraPosition.y));
    float exposure=(.073+.206*incidence)*(.14+.86*shelter);
    water*=1.-autumn*east*open*soft*exposure*vec3(.96,1.19,.853);
    if(amount<.001)return water;
    return mix(water,duskMeter(northernSea(ray,pitch)),amount);
  }
`
export const distantSky=across+`
  vec3 lightBreak(vec3 base,vec3 ray){
    float pitch=length(dFdx(ray));
    if(autumn<1.&&ray.y<.063&&ray.y>-.132&&ray.z>.336){
      float t=aboveSea(ray);
      float high=smoothstep(68.,360.,abs(cameraPosition.y));
      float cloud=max(.0,lightMix.x-.08*autumn-harvest-july);
      float bright=high*(.271*july+.381*cloud)*(1.-smoothstep(.0,.052,abs(t-.011)));
      float sector=northWindow(ray);
      if(bright*sector>.001){
        float glow=noise((ray.xz+cameraPosition.xz*.000026)*vec2(19.,9.)+vec2(.0016*seconds,t*78.));
        base=mix(base,base*(1.36+.168*(glow-.5))+vec3(.067,.038,.011),bright*sector);
      }
      // The low coast views show a broad blue gradient, with
      // the skyline just visible through it at grazing angles.
      float marine=marineLevel()*sector*(july+.45*harvest);
      base*=1.-vec3(.447,.383,.193)*marine*exp(-109.*abs(t));
      float deep=smoothstep(.069,.132,-ray.y);
      float thin=mix(-.0014,-.0008,marineLevel());
      float water=gulfScale(ray)*(1.-deep)*(1.-smoothstep(thin,.0014,t));
      if(water>.001)base=mix(base,openSound(ray,pitch),water);
    }
    float strength=autumn*reachNorth(ray);
    if(strength<.001||abs(ray.y)>.117)return base;
    // The under-lit cloud shelf stays over the distant ridge as the
    // observer climbs. Its waviness and its drift are in world space.
    float lift=ray.y+(cameraPosition.y-100.)*.0000161;
    float offshore=ray.x+cameraPosition.x*.0000161;
    vec2 trace=vec2(offshore*39.+seconds*.0051,lift*74.+ray.z*4.18);
    float fray=fbm(trace*vec2(2.3,.855));
    float cloud=fbm(trace*.613+vec2(.012*seconds,.3*fray));
    float altitude=smoothstep(145.,771.,abs(cameraPosition.y));
    float oversea=smoothstep(1173.,3340.,cameraPosition.z);
    float airspace=max(altitude,.65*oversea);
    float gulf=fbm(trace*vec2(.339,.75)+.057*fray);
    float tendril=fbm(trace*vec2(1.16,1.53)+cloud*.36+vec2(.0027*seconds,.0));
    float veil=.57*cloud+.28*gulf+.15*fray;
    float rain=smoothstep(.413,.774,veil+.24*(tendril-.5));
    float broad=airspace*(.020*(gulf-.507)+.013*(cloud-.53)-.004*rain);
    float edge=broad+.01407+.0031*smoothstep(.383,.484,offshore)+.0053*(fray-.52)+.0028*(cloud-.49);
    // A ragged lower deck covers parts of the opening. Use the
    // actual azimuth and observer position, shared with the mirror.
    float gaps=fbm(vec2(offshore*9.3+seconds*.00113,ray.z*7.17+.13*rain));
    float wet=smoothstep(.397,.778,gaps+.193*(cloud-.48)+.241*(gulf-.5));
    float curtain=airspace*wet;
    float diffuse=smoothstep(.077,.35,-offshore);
    edge-=.026*curtain*(.47+1.16*tendril)+diffuse*.009*airspace;
    float door=1.-smoothstep(edge-.00164-.011*curtain,edge+.00175+.004*airspace,lift);
    vec3 over=vec3(.158,.198,.274)*(.672+.61*cloud+.077*(fray-.47));
    vec3 gold=vec3(.478,.419,.181)*(.94+.104*fray+.052*(cloud-.48));
    float amber=smoothstep(-.314,.571,offshore)*.67+gulf*.33;
    over*=1.+.76*airspace*(veil-.494);
    gold=mix(gold,vec3(.531,.31,.207),.031+.464*airspace*(1.-amber));
    float shaft=airspace*smoothstep(.48,.739,tendril+.3*(gulf-.47));
    gold+=vec3(.191,.119,.035)*shaft;
    gold*=1.-airspace*rain*.216;
    gold=mix(gold,over,airspace*.35*diffuse+.64*curtain);
    over=mix(over,vec3(.165,.154,.183),curtain*.55);
    vec3 lining=vec3(.144,.156,.215)+.07*cloud;
    float windward=exp(-sq((lift-edge-.0025)/.0034));
    over=mix(over,lining,.78*airspace*windward);
    vec3 air=mix(over,gold,door*(1.-.411*rain*airspace));
    float slit=smoothstep(-.00072,.00078,aboveSea(ray));
    vec3 light=mix(northernSea(ray,pitch),air,slit);
    float column=smoothstep(.023+.006*airspace,.047+.043*airspace,lift);
    float deep=smoothstep(.062,.115,-ray.y);
    return mix(base,light,strength*(1.-column)*(1.-deep));
  }
`

export function headlands(uniforms){
  const geo=coastGeometry()
  const mat=new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:`
    ${curvature}
    varying vec3 viewRay;
    varying vec3 relief;
    void main(){
      vec3 ray=position-cameraPosition;
      float dist=length(ray.xz);
      float drop=dist*dist/twiceR;
      ray.y-=drop;
      viewRay=ray;
      // Keep angular projection and parallax at survey range, including
      // the drop below the local tangent. Compress z only after projection
      // to fit inside the camera's 32 km depth range, well behind the
      // tangent plane used for near-field reflections.
      float radius=27100.;
      float reach=radius*(.822+.178*clamp(dist*.0000075,0.,1.));
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*ray*(reach/dist),1.);
      relief=vec3(position.y,dist,position.x);
    }`,
    fragmentShader:`
    uniform float autumn,duskEV,seconds,harvest,july,spring;
    uniform vec3 lightMix,sunDir;
    ${otherSkies}
    uniform sampler2D grain;
    varying vec3 viewRay;
    varying vec3 relief;
    ${curvature}
    void main(){
      vec3 ray=normalize(viewRay);
      float verge=ray.y+2.*sqrt(abs(cameraPosition.y)/twiceR);
      float dT=sqrt(abs(cameraPosition.y)*twiceR);
      if(relief.y<dT)verge=ray.y+abs(cameraPosition.y)/relief.y+relief.y/twiceR;
      float neck=smoothstep(.489,.807,ray.z+.115*ray.y+.057*ray.x)*smoothstep(-.58,-.282,ray.x+.21*ray.y);
      float shoreline=smoothstep(-.0004,.00077,verge)*smoothstep(2.,27.,relief.x);
      float clear=(1.-autumn)*(1.-spring)*northWindow(ray);
      if(shoreline*max(neck*autumn,clear)<.001)discard;
      float body=smoothstep(48600.,89600.,relief.y);
      vec3 ridge=mix(vec3(.241,.232,.27),vec3(.294,.223,.215),body);
      ridge+=vec3(.02,.004,-.004)*smoothstep(-.0021,.0032,ray.y);
      vec3 normal=normalize(cross(dFdx(viewRay),dFdy(viewRay)));
      float high=smoothstep(126.,752.,abs(cameraPosition.y));
      vec2 uv=(cameraPosition.xz+ray.xz*relief.y)/vec2(652000.,598000.);
      float haze=textureLod(grain,uv+seconds*vec2(.000011,.000007),.0).r;
      float cuts=textureLod(grain,uv*3.2,.0).r;
      float valley=1.-smoothstep(71.,660.,relief.x);
      ridge=mix(ridge,vec3(.239,.258,.318),valley*(.188+.394*high));
      ridge+=vec3(.018,.005,-.006)*high*(haze-.5);
      ridge*=.997+.071*normal.x+(.21+.24*high)*(haze-.5)+.107*(cuts-.5)-high*.168*(1.-valley);
      float stop=mix(1.,.237,smoothstep(.057,.465,ridge.g));
      ridge*=exp2(autumn*duskEV*stop);
      gl_FragColor=vec4(ridge,neck*shoreline*autumn);
      if(clear>.001){
        vec3 w=clearWeights();
        vec2 season=vec2(harvest,july)/max(.001,1.-autumn);
        float air=dot(w,vec3(.183,.691,.651))+dot(season,vec2(.367,.641));
        float sun=pow(max(.0,dot(ray,sunDir)),5.);
        vec3 day=vec3(.552,.665,.801)*w.x+vec3(.011,.029,.046)*w.z;
        day+=season.x*vec3(-.206,-.189,-.125)+season.y*vec3(-.245,-.157,.048);
        vec3 layer=day+w.y*(vec3(.314,.169,.164)+sun*vec3(.685,.352,.15));
        float peaks=1.-valley;
        layer*=.972+.064*body+.039*normal.x+.199*(haze-.5)+.113*(cuts-.5)-.034*peaks;
        // More scattered light below the higher ranges. An aerial
        // haze blends their lower slopes back into the water.
        float belt=high*(1.-smoothstep(.0001,.0053,verge+.0028*(haze-.5)));
        layer+=season.y*(vec3(.166,.184,.206)*belt+.13*smoothstep(.831,.931,cuts+.152*peaks));
        float weight=clear*air*(1.-.289*body)*(.686+.171*peaks+.385*(haze-.5));
        weight*=1.-marineLevel()*dot(season,vec2(.51,.786));
        gl_FragColor=vec4(mix(ridge,layer,weight/max(.0001,weight+neck*autumn)),shoreline*(weight+neck*autumn));
      }
      #include <colorspace_fragment>
    }`
  })
  mat.forceSinglePass=true
  const obj=new T.Mesh(geo,mat)
  obj.frustumCulled=false
  obj.name='Breiðafjörður · 对岸山岭'
  obj.renderOrder=-101
  return obj
}


// Sun grazing the ridge east of the sound. The centre and width of
// this light break are fitted in metres, on the national DEM. Light
// the slope, not a fixed direction on the viewer's horizon.
export const sideLight=`
vec3 eastSunset(vec3 radiance,vec3 pos,float dist){
  if(autumn<.001||pos.x> -3180.||pos.z<2200.)return radiance;
  float e=-pos.x,n=pos.z,h=pos.y;
  float coast=smoothstep(3180.,4790.,e)*(1.-smoothstep(7680.,9540.,e));
  coast*=smoothstep(2200.,3870.,n)*(1.-smoothstep(8540.,9730.,n));
  coast*=smoothstep(1.3,21.,h)*smoothstep(860.,3650.,dist);
  if(coast<.001)return radiance;
  vec2 xy=.001*(vec2(e,n)-vec2(6000.,7500.));
  float u=xy.x;
  float amt=1./((1.+exp((5077.-e)/310.))*(1.+exp((e-6668.)/54.67)));
  amt*=smoothstep(6810.,7140.,n)*(1.-smoothstep(7990.,8370.,n));
  float energy=.1979*amt;
  float middle=199.32+70.81*u+42.96*xy.y+43.23*u*u;
  vec2 folded=vec2((e-.42*n)*.013,(h-.24*e+.13*n)*.039);
  float chip=fbm(folded)-.5;
  float width=28.48*(1.-.423*clamp(u,-1.,1.));
  float beam=energy*exp(-.5*sq((h-middle+chip*11.)/width));
  float low=1.-smoothstep(44.,162.,h);
  vec3 skylight=vec3(.0468,.0376,.0705)+low*vec3(.0099,.001,-.006);
  float seen=clamp(-bedSignal.z,0.,1.);
  float striae=bedSignal.y*.45;
  beam=beam*(1.-.952*seen)+.952*.24*bedSignal.x;
  float gain=1.+.395*chip+.16*(noise(folded*1.83)-.5);
  skylight*=vec3(.925,.962,1.048)*exp(.868*striae)*exp2(vec3(.176,.252,.296)*duskEV);
  beam=max(-.027,beam);
  vec3 sun=vec3(1.,.182,-.018)*beam*gain*(1.+.35*striae);
  vec3 shaded=mix(radiance,duskMeter(skylight*(.986+.21*chip)),.807);
  return mix(radiance,max(.003*vec3(1.),shaded+sun*(1.+.24*duskEV)),coast*autumn);
}
`

