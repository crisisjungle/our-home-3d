// For each visible light the plane of incidence contains the observer,
// the source and a line of glints. Wave slope and source size determine
// the length and width of that line. Keep all calculations in metres.
export const reflectedLamps=`
  uniform vec2 bankLight;
  uniform vec4 lamp[SOURCE_COUNT];
  uniform vec4 movingLight[2];
  uniform vec3 movingTint[2];
  uniform vec3 spread[SOURCE_COUNT];
  vec3 glints(vec3 ray,float wave,float chop,float fine){
    vec3 col=vec3(0.);
    float s=length(ray.xz);
    vec2 dir=ray.xz/max(s,.01);
    float pitch=max(.0001,-ray.y)/max(.1,s);
    float jitter=(.92*wave+.43*chop+.38*fine)*(.08+pitch*1.89);
    float slope=(wave*.53+fine*.75)*.024;
    for(int i=0;i<SOURCE_COUNT;i++){
      vec3 light=lamp[i].xyz-cameraPosition;
      float along=dot(dir,light.xz);
      float exitDistance=along-s;
      float off=dot(vec2(-dir.y,dir.x),light.xz)+jitter;
      vec3 params=spread[i];
      if(exitDistance>1.&&abs(off)<5.*params.y+1.){
        float incidence=(lamp[i].y-P.y)/exitDistance;
        float across=off/(params.y+.092*abs(chop)+.011*abs(fine));
        float rough=(pitch-incidence+slope)/params.z;
        // The right white lamp and the three far lights have a
        // partial path through the bank. Their ribbons terminate first.
        if(i==1)rough=(pitch-.477*incidence+slope+.012)/.025;
        if(i>=3&&i<=6)rough=(pitch-.584*incidence+slope+.017)/params.z;
        if(i==0)rough*=pitch<incidence?1.41:1.28;
        if(i==5)rough*=1.31;
        if(i==7)rough*=pitch<incidence?1.17:1.28;
        if(i>=11)rough*=pitch<incidence?1.11:1.36;
        float e=exp(-.5*(rough*rough+across*across));
        vec3 hue=mix(vec3(1.,.312,.061),vec3(1.,1.,.925),lamp[i].w);
        col+=hue*params.x*e;
        if(i==5){
          // Broad illuminated plaster under the tree crown behind the
          // orange lamp. Only the lower part of its return is visible.
          float trail=(pitch-.89*incidence+slope)/.036;
          col+=vec3(.193,.084,.029)*exp(-.5*trail*trail-.198*across*across);
        }
      }
    }
    // The broad, split warm return under the pale wall at the very
    // north of the field has no visible pinpoint source in this view.
    vec3 beam=vec3(-84.,8.6,-278.7)-cameraPosition;
    float path=dot(dir,beam.xz)-s;
    float crossTrack=dot(vec2(-dir.y,dir.x),beam.xz);
    if(path>1.&&abs(crossTrack)<12.){
      float turn=(crossTrack+1.768*jitter)/1.913;
      float depth=(pitch-1.932*(beam.y-P.y)/path+slope)/.0161;
      col+=vec3(.228,.134,.069)*exp(-.53*(turn*turn+depth*depth));
    }
    // Long-exposure lights cover an angular interval. Their water
    // reflections break into short streaks, disturbed by the passing wake.
    for(int i=0;i<2;i++){
      vec4 spot=movingLight[i];
      if(spot.w>0.){
        vec3 to=spot.xyz-cameraPosition;
        float exitDistance=dot(dir,to.xz)-s;
        float u=dot(vec2(-dir.y,dir.x),to.xz)+1.75*jitter;
        float nearBow=1.-smoothstep(spot.w*1.3,spot.w*3.75,abs(u));
        float behind=smoothstep(-24.,3.2,-exitDistance);
        col*=1.-nearBow*(.94*behind+.133*(1.-behind));
        if(exitDistance>1.){
          float v=(pitch-(spot.y-P.y)/exitDistance+.93*slope);
          float image=exp(-.5*pow(abs(u/spot.w)*1.085,6.)-849.*v*v);
          col+=image*movingTint[i]*max(.024,.892+1.673*fine+.649*chop);
        }
      }
    }
    return col*max(.16,.825+.69*fine+.569*chop)*smoothstep(10.,86.,s);
  }
`

export const ripples=`
  if(bankLight.x>0.){
    vec3 viewer=P-cameraPosition;
    vec2 flow=mat2(.425,-.905,-.905,-.425)*P.xz;
    vec2 wake=vec2(flow.x-.14*time,flow.y+.87*time);
    float band=textureLod(grain,wake*vec2(1.7,.48)/256.,0.).r-.5;
    float wind=textureLod(grain,(wake*vec2(4.7,1.64)+vec2(.61*time,.27*time))/256.,0.).r-.5;
    float chop=textureLod(grain,(wake*vec2(13.2,3.14)+flow.yx*.51-.52*time)/256.,0.).r-.5;
    float rough=band+.56*wind+.27*a;
    vec3 glimmer=glints(viewer,rough,b+.64*wind,chop+.51*fine);
    vec2 v=viewWater.xy/viewWater.w*.5+.5;
    // A narrow field of view magnifies small slopes. Fluctuations are
    // much larger along the ray than perpendicular to it.
    v+=vec2((a+.55*b+.33*fine)*.0034,(b+.78*fine)*.062);
    vec3 wet=texture2D(mirror,clamp(v,0.,1.)).rgb;
    float blue=smoothstep(.052,.126,-d.y+.011*rough+.006*chop);
    vec3 cool=mix(vec3(.082,.145,.231),vec3(.001,.004,.009),bankLight.y);
    cool*=blue*blue*(.836+.426*rough+.26*wind+.251*chop);
    // Dark recesses in the mirrored frontage occlude some of the sky.
    float silk=textureLod(grain,(flow*vec2(.071,.0023)+.04*time)/256.,0.).r;
    cool*=.74+.43*silk;
    vec3 dusk=vec3(.00275,.00271,.00368)+.015*wet+glimmer+cool;
    float influence=bankLight.x*smoothstep(.62,.81,-d.x)*(1.-smoothstep(.185,.32,-d.y));
    color=mix(color,dusk,influence);
  }
`
