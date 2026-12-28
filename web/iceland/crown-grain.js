// Daylight response shared by the terrain, rock chips and splats. Keep
// a west-facing wall in softer skylight under a drifting summer cloud.
export const summitLight=`
  #ifdef SOUTH_DUSK
  // In the calibrated south exposures (81, 82, 99, 100) the lower
  // ledges catch a broad sunbreak beneath the cloud-covered upper beds.
  // Keep the contrast registered in metres. The moving gap in the sky
  // changes the illumination without moving the rock / turf boundary.
  float cloudy=lightMix.x*(1.-july)*(1.-harvest)*(1.-autumn);
  if(cloudy>.001&&p.y>9.&&p.z>544.&&p.z<1510.&&p.x> -617.&&p.x<143.){
    float southFace=smoothstep(544.,729.,p.z)*(1.-smoothstep(1297.,1510.,p.z));
    southFace*=smoothstep(-617.,-442.,p.x)*(1.-smoothstep(74.,143.,p.x));
    float response=cloudy*southFace*smoothstep(9.,52.,p.y);
    float upper=smoothstep(195.,310.,p.y);
    float leaf=smoothstep(.007,.078,min(albedo.r,albedo.g)-albedo.b);
    float meadow=leaf*smoothstep(.41,.82,norm.y);
    float shoulder=1.-smoothstep(156.,228.,p.y);
    float west=smoothstep(-223.,-16.,p.x);
    float apron=1.-smoothstep(69.,143.,p.y);
    float breakLight=clamp(.39+.74*sky,.0,1.);
    float opening=(.107+.673*west)*(.354+.646*shoulder)*breakLight;
    // The sun is east of the crest. Windward turf sees it through a
    // thinner margin of the cloud, while the cliff below stays dark.
    float windward=smoothstep(.12,.61,-norm.x)*smoothstep(.43,.827,norm.y);
    opening+=.387*windward*shoulder*breakLight;
    // Match the projected movement of the lower cloud deck in surface().
    float drift=483.*sin(.0052*seconds);
    float across=-p.x+drift-.217*(p.z-772.);
    float shadowBand=smoothstep(86.,196.,across)*(1.-smoothstep(353.,487.,across));
    float shade=.433*apron*shadowBand+.245*upper;
    irradiance*=1.+response*(opening*(1.-upper)*(.583+.417*meadow)-shade);
    albedo*=1.+response*meadow*mix(vec3(.122,.046,-.096),vec3(-.058,-.021,.041),upper);

    // Confidence and depth already mask the nine-frame aerial estimate.
    // Reuse its local log-luminance only. Autumn chroma has no bearing
    // on the colour of wet summer turf or of the basalt underneath.
    if(bedSignal.z>.02){
      float distant=smoothstep(104.,681.,distance(p,cameraPosition));
      float rock=1.-smoothstep(.33,.816,norm.y);
      float strength=(.273+.634*rock)*distant;
      float signal=clamp(bedSignal.x,-.291,.246)*smoothstep(.02,.44,bedSignal.z);
      albedo*=exp(response*strength*signal);
    }
  }
  #endif

  float upperBed=smoothstep(287.,402.,p.y)*smoothstep(1110.,1250.,p.z)*
                 (1.-smoothstep(1430.,1550.,p.z))*
                 (1.-smoothstep(121.,166.,abs(p.x+222.)));
  if(upperBed>.001){
    float summer=lightMix.x*(1.-harvest)*(1.-autumn)*(1.-july);
    float west=smoothstep(-.54,.13,norm.x);
    float bay=1.-smoothstep(216.,277.,-p.x);
    float crest=.067+.28*west+.653*bay;
    float grass=smoothstep(.46,.824,norm.y);
    float bent=.86+.14*smoothstep(-.21,.85,-norm.z);
    float awning=.502*crest*(.854+.218*(1.-sky))*(1.-.584*grass)*bent;
    float southern=1.-smoothstep(-.62,.2,norm.z);
    float ledgeFill=smoothstep(.39,.91,norm.y)*(.47+.53*bay);
    awning*=.74+.26*southern;
    irradiance*=1.-upperBed*summer*awning;
    irradiance+=summer*upperBed*.046*ledgeFill*vec3(.94,1.,1.);
    // Warm grazing light on the top surface survives into the late
    // autumn flight. Reduce the excessive copper on the lower ledges.
    float twilight=smoothstep(372.,433.,p.y);
    irradiance*=1.+upperBed*autumn*(.48*twilight-.166);
    float tuft=smoothstep(.014,.094,albedo.g-albedo.b);
    albedo*=mix(vec3(1.),vec3(1.104,.896,1.181),tuft*upperBed*summer*(.18+.82*crest));
  }
  float duskOver=lightMix.y*(1.-autumn)*smoothstep(292.,431.,p.y)*
                 smoothstep(1140.,1370.,p.z)*(1.-smoothstep(1650.,1910.,p.z));
  float seaWall=smoothstep(68.,129.,-p.x)*(1.-smoothstep(234.,334.,-p.x));
  irradiance*=1.-duskOver*seaWall*(.192+.375*smoothstep(-.32,.48,norm.x));

  // Open sky above the northern saddle. Diffuse fill on the lee face
  // follows the current weather, sun visibility and surface normal.
  if(p.y>377.&&p.z>1535.&&p.z<1898.&&p.x< -188.&&p.x> -355.){
    float along=smoothstep(1536.,1560.,p.z)*(1.-smoothstep(1870.,1897.,p.z));
    along*=smoothstep(188.,215.,-p.x)*(1.-smoothstep(331.,354.,-p.x));
    along*=smoothstep(378.,405.,p.y);
    float activeSky=lightMix.x*(1.-autumn)*(1.-harvest);
    float farLip=smoothstep(1628.,1784.,p.z);
    float guard=.131+.473*smoothstep(1580.,1638.,p.z);
    float exposure=.49+.41*slopeUp+.137*max(.0,-norm.x);
    float wide=.766+.234*sky;
    float lee=smoothstep(427.,443.,p.y);
    float fill=mix(guard,.364+.119*lee,farLip)*exposure*wide;
    float angular=.59+.41*smoothstep(.03,.77,slopeUp);
    float steep=1.-smoothstep(.33,.646,slopeUp);
    float source=smoothstep(1790.,1823.,p.z)*(1.-smoothstep(1863.,1888.,p.z));
    float free=clamp(1.-1.6*direct,.0,1.);
    vec3 dome=vec3(.967,.974,1.023)*fill*angular*(.74+.26*free);
    vec3 calm=vec3(1.14,.939,1.346)*(.17+.181*farLip)*exposure;
    calm+=.089*farLip*(1.-lee)*vec3(1.06,1.034,1.357);
    vec3 strong=irradiance+mix(calm,dome,july);
    float warmth=.41+.59*farLip;
    strong+=july*source*steep*(.238+.162*free)*vec3(1.05,1.,.984);
    strong*=mix(vec3(1.),vec3(1.096,.995,1.014),july*warmth*(1.-slopeUp));
    float directLoss=(.271+.374*(1.-farLip))*july;
    strong*=1.-directLoss*smoothstep(.08,.86,direct);
    irradiance=mix(irradiance,strong,along*activeSky);
  }

`

// The three registered colour estimates have no absolute brightness
// channel. Each texel carries local chroma, two band passes and a depth.
export const summitSurface=`
  #ifdef SUMMIT_DETAIL
  if(pos.y>303.&&en.y<1590.){
    vec2 footPeak=vec2(en.x-.36*(en.y-1390.),.56*(en.y-1160.)+.83*(pos.y-300.));
    vec2 uvPeak=(footPeak-vec2(68.,20.))/vec2(300.,360.);
    vec4 imagePeak=texture2D(crownPhoto,uvPeak,-.47);
    float dz=abs(1136.+448.*imagePeak.a-en.y);
    float facing=dot(norm,normalize(vec3(.36,.56/.83,-1.)));
    float visibility=(1.-smoothstep(1.44,4.38,dz))*smoothstep(.08,.44,facing);
    visibility*=smoothstep(312.,334.,pos.y)*(1.-smoothstep(1508.,1563.,en.y));
    visibility*=smoothstep(112.,148.,en.x)*(1.-smoothstep(322.,345.,en.x));
    // Near a tangent the observer sees a longer surface footprint
    // than the south cameras. Keep only their resolved frequencies.
    vec3 toEye=normalize(cameraPosition-pos);
    float cosine=dot(toEye,normalize(vec3(.119,-.219,-1.)));
    float available=smoothstep(.405,.954,cosine);
    float foreshortened=smoothstep(.09,.52,dot(norm,toEye));
    // Keep the colour field fixed when the player is close enough to
    // resolve surface relief. Let filtering limit distant oblique rays.
    float farOblique=smoothstep(336.,1138.,dist);
    visibility*=mix(1.,available*(.75+.25*foreshortened),farOblique);
    vec3 observation=imagePeak.rgb-vec3(.50196);
    float growth=observation.r;
    float layer=observation.g;
    float gritPeak=observation.b;
    float summer=lightMix.x*(1.-harvest)*(1.-autumn);
    float capRim=smoothstep(414.,443.,pos.y);
    float fineGain=mix(1.211,.697,mid)*(1.+.255*capRim);
    fineGain*=1.+(1.34-.935*(1.-smoothstep(104.,712.,dist)))*autumn;
    float flatBed=smoothstep(.521,.816,up);
    float bare=1.-smoothstep(-.37,.072,growth);
    float leaf=flatBed*smoothstep(-.17,.316,growth);
    float rockBias=1.-smoothstep(.40,.754,up);
    float diffusePeak=clamp(1.+(.922+.116*capRim)*layer+fineGain*gritPeak+.143*growth,.417,1.446);
    float pearl=smoothstep(.39,.633,albedo.g)*smoothstep(.33,.79,flatBed);
    diffusePeak*=1.-leaf*(.124+.067*summer);
    diffusePeak*=1.-.082*pearl*summer;
    diffusePeak*=1.-.072*bare*(1.-flatBed);
    float vein=smoothstep(.04,.362,-growth);
    float ochre=smoothstep(.08,.335,growth);
    vec3 basalt=mix(vec3(.277,.288,.306),vec3(.427,.411,.386),.62+.14*fieldScale);
    basalt*=clamp(1.+.44*jointDetail+.38*grain+.44*grit,.52,1.34);
    vec3 paste=mix(albedo,basalt,vein*(.297+.19*rockBias));
    paste*=mix(vec3(1.),vec3(.897,1.035,1.24),vein*autumn);
    paste*=mix(vec3(1.),vec3(1.045,.993,1.02),ochre);
    albedo=mix(albedo,paste*diffusePeak,visibility);
    rockHeight+=visibility*(.091*gritPeak+.034*layer);
  }
  #endif

  // Broken rock tooth and moist turf on the north ridge. Aerial films
  // contribute local contrast. Independently visible shore and sea
  // photographs supply a rock/vegetation ratio, without their lighting.
  if(pos.y>377.&&en.y>1535.&&en.y<1898.&&en.x>188.&&en.x<355.){
    float summitBand=smoothstep(1536.,1560.,en.y)*(1.-smoothstep(1870.,1897.,en.y));
    summitBand*=smoothstep(188.,215.,en.x)*(1.-smoothstep(331.,354.,en.x));
    summitBand*=smoothstep(378.,405.,pos.y);
    float summer=lightMix.x*(1.-harvest)*(1.-autumn);
    float tip=smoothstep(1746.,1802.,en.y);
    float trail=smoothstep(1561.,1628.,en.y);
    float wet=.321*trail*(1.-tip)+tip*smoothstep(217.,258.,en.x);
    float closeBed=smoothstep(222.,243.,en.x)*(1.-smoothstep(254.,282.,en.x));
    float crown=tip*(1.-smoothstep(1842.,1865.,en.y))*smoothstep(432.,443.,pos.y);
    float stem=clamp(.72*fracture+.69*shingle+.38*jointDetail+.29*grain,-.302,.354);
    float lobe=.32*(fieldScale-.49)+.13*(flow-.48)+.194*jointDetail+.127*grain;
    float angle=1.-smoothstep(.377,.69,up+.64*lobe);
    vec3 evidence=vec3(0.);
    #ifdef SOUTH_DUSK
    if(en.y>1594.)evidence=bedSignal*vec3(3.908,2.54,-3.908);
    #endif
    float signal=clamp(evidence.z,0.,1.);
    float stone=clamp(.53+.5*evidence.x/max(.107,signal),0.,1.);
    float rock=mix(.58*angle,stone,.937*signal);
    float damp=tip*(1.-smoothstep(431.,439.,pos.y))*smoothstep(.16,.54,up);
    rock*=1.-.226*damp;
    rock*=.79+.21*smoothstep(.35,.68,stem+.57);
    rock=max(rock,crown*clamp(.287+.41*closeBed+.337*angle+.67*lobe,.06,.96));
    float blade=.22*grassShade+.168*grain+.14*(fieldScale-.52)+.151*jointDetail+.125*grit;
    vec3 turf=mix(vec3(.419,.409,.304),vec3(.326,.454,.313),wet);
    turf*=clamp(1.+.85*blade+.105*(joint-.49)+.34*lobe,.66,1.38);
    float jointDay=.194*(bed-.49)+.286*chipFace.r+.181*(flow-.5);
    // Broken shelves of basalt under a turf cap. Use position and actual
    // surface aspect for the fissures rather than extending a screen band.
    float ribs=noise(vec2(.34*en.x+.181*en.y,.83*pos.y+.14*joint));
    float jointFace=clamp(.204*blade+.354*fracture-.277*stem+.18*(ribs-.52),-.13,.178);
    float close=1.-smoothstep(.17,.65,footprint);
    float columns=0.;
    float brace=0.;
    if(close>.001&&rock>.02){
      float depth=.5+.46*sin(.239*pos.y+.13*joint+.26*flow);
      float bands=.51+.29*joint+.166*(flow-.5);
      columns=jointColumns(pos,norm,1.,depth,bands,footprint);
      vec3 shifted=pos+vec3(.061*pos.y+.71*joint,.13*fieldScale,-.044*pos.y);
      float seam=jointColumns(shifted,norm,2.,1.-depth,.28*joint+.56*flow,.94*footprint);
      columns=mix(columns,seam,.43+.22*fieldScale);
      brace=.11*jointFace+.128*noise(.78*pos.yz+.39*joint)-.061;
    }
    vec3 core=mix(vec3(.367,.368,.357),vec3(.479,.452,.432),oxide);
    core*=clamp(.968+.415*stem+.391*jointDay-.031*angle+.136*lobe+.364*jointFace+
                close*(.146*columns+.46*brace),.468,1.479);
    vec3 mixRock=mix(turf,core,rock);
    // Break coarse contacts with local, slope-aligned fragments. The
    // sub-metre grains use the existing basalt, not the survey raster.
    float bedZ=bedding+.23*(fieldScale-.5)+.19*(joint-.52);
    float crossFace=smoothstep(.14,.84,abs(norm.x));
    vec2 chip=vec2(2.06*en.x-.33*en.y,4.52*bedZ+1.89*en.x);
    vec2 edge=vec2(2.86*en.y-.39*en.x,4.47*bedZ-.516*en.y);
    vec2 facet=vec2(en.x*2.17-1.89*en.y+1.51*bedZ,2.94*en.x+2.57*en.y-.064*bedZ);
    float cuts=mix(noise(chip),noise(edge),crossFace);
    float contact=1.-smoothstep(.043,.184,abs(cuts-.57));
    float facetLuma=.63*(cuts-.5)+.47*(noise(facet)-.5)+.14*(contact-.25);
    float scale=tip*close*(.154+.535*rock+.184*angle);
    float scatter=.613*chipFace.r+.294*chipFace.b+.277*chipFace.g+.229*fracture;
    float surveyed=clamp(face.y*face.z,-.172,.155);
    float turbulence=.321+.339*(1.-july);
    facetLuma=turbulence*facetLuma+.65*scatter+1.376*surveyed;
    mixRock*=clamp(1.+scale*facetLuma,.60,1.34);
    float film=clamp((.206+.096*tip*signal)*evidence.y,-.316,.301);
    mixRock*=1.+(.721+.28*signal)*film;
    float rockBelt=rock*(.26+.74*smoothstep(.067,.75,angle));
    float spray=1.-smoothstep(1588.,1654.,en.y);
    vec3 cooler=vec3(1.102,.953,1.095)*vec3(1.-.105*rock,1.+.022*rock,1.+.043*rock);
    mixRock*=mix(vec3(1.),cooler,(1.-july)*summer*(1.-spray));
    mixRock*=mix(vec3(1.),vec3(1.034,.993,1.006),july*crown);
    float weight=.074+.893*summer;
    albedo=mix(albedo,mixRock,summitBand*weight);
    float relief=summitBand*(.087+.909*summer);
    rockHeight=mix(rockHeight,(.019+.028*rockBelt)*stem+.021*film+.021*jointDay+.021*columns*close*rock+.009*scale*facetLuma,relief);
    h*=1.-relief*(.99-.049*rockBelt);
  }

`
