// Staroměstské náměstí, photographed at the corner of Týn School.
// East-side longitudinal coordinate is positive towards Celetná. Origin
// on the surveyed centre of lamp 103964. Both axes in physical metres.
// IPR summer orthophoto and surface model, L3 ± 6.5 s and 605 view 95.
// See scripts/europe/tyn/square.py for registration and image sampling.
export const eastSquare=`
// Georeferenced centre. Most of the granite could be read directly
// in 2026. For the remainder see square-centre.py. Technical features
// (drains, joints and the brass meridian) are in their original places.
if(abs(P.x-697.)<51. && abs(P.y+115.)<55. && pragueCliffUv.x<=0.){
  mat2 street=mat2(.310723,-.950501,.950501,.310723);
  vec2 p=street*(P-vec2(742.21,-126.66));
  float u=p.x,v=p.y;
  float cut=min(v-18.18,73.338-v);
  cut=min(cut,min(u+36.5,36.26-u));
  float foot=length(vec2(u+24.55,v-47.587));
  cut=min(cut,foot-14.303);
  // Leave the original grass border, benches and monument base.
  float stepEdge=max(abs(u-16.556),abs(v-46.33))-3.757;
  cut=min(cut,stepEdge*8.);
  cut=min(cut,P.x-665.32);
  if(cut>.0){
    vec2 ax=street*gradX,ay=street*gradY;
    vec2 pitchSquare=vec2(76.8,204.8);
    vec2 tile=(p+vec2(37.025,128.825))/pitchSquare;
    vec3 top=textureGrad(pragueSetts,tile,ax/pitchSquare,ay/pitchSquare).rgb;
    mat2 granite=mat2(.02379,.99972,-.99972,.02379);
    float lum=graniteLuma(granite*P,granite*gradX,granite*gradY);
    float foreground=1.-smoothstep(35.,101.,distance(cameraPosition,praguePosition));
    // Decompose broad variations and retain local contrast. At street
    // height v maps to the width of the 17 cm courses on the roadway.
    vec3 squareBase=vec3(.151,.149,.139)*(vec3(1.)+2.587*(top-.486))*mix(1.,lum,foreground);
    float horizon=1.-smoothstep(181.,289.,distance(cameraPosition,praguePosition));
    float occlusion=mix(.916,1.,smoothstep(14.36,16.02,foot));
    float fade=smoothstep(.0,2.92,cut)*horizon;
    // Preserve the gradual sidewalk turn at the mouth of Celetná.
    fade*=1.-smoothstep(34.26,36.13,u);
    c=mix(c,max(squareBase,vec3(.052))*occlusion,fade);
  }
}
if(abs(P.x-729.)<40. && abs(P.y+130.)<56. && pragueCliffUv.x<=0.){
  mat2 street=mat2(.310723,-.950501,.950501,.310723);
  vec2 p=street*(P-vec2(742.21,-126.66));
  float u=p.x,v=p.y;
  if(u > -54.3 && u<36.1 && v> -3.81 && v<24.35){
    vec2 ax=street*gradX,ay=street*gradY;
    float fw=clamp(.539*max(length(ax),length(ay)),.002,.312);
    float ds=distance(cameraPosition,praguePosition);
    float mask=smoothstep(-54.21,-52.78,u)*(1.-smoothstep(32.522,35.921,u));
    mask*=smoothstep(-3.713,-3.236,v)*(1.-smoothstep(20.661,24.337,v));
    // Use the wall footprint, not the eaves. The public orthophoto
    // shows red roof where the south arcade meets the paving.
    float palace=mix(8.444,10.347,clamp((u+57.174)/18.934,0.,1.));
    palace+=.449*clamp((u+38.24)/19.833,0.,1.);
    float face=max(u+20.18-.128*(v+1.217),v-palace+1.16);
    mask*=smoothstep(-.31,.192,face);
    mask*=1.-smoothstep(152.,252.,ds);
    if(mask>.001){
      vec2 size=vec2(1536.,4096.);
      vec2 interval=vec2(496.)/size;
      vec2 unit=p/vec2(3.026,2.768);
      vec2 coord=vec2(8.,2312.)/size+interval*fract(unit);
      vec3 white=textureGrad(pragueSetts,coord,ax/vec2(3.026,2.768)*interval,ay/vec2(3.026,2.768)*interval).rgb;
      interval.x=240./size.x;
      unit=p/vec2(.805,3.918);
      coord=vec2(520.,2312.)/size+interval*fract(unit);
      vec3 black=textureGrad(pragueSetts,coord,ax/vec2(.805,3.918)*interval,ay/vec2(.805,3.918)*interval).rgb;
      // Oblique light softens the joints in the photograph. Reinforce
      // fine texture at walking distance with the Prague mosaic sample.
      vec2 zoom=vec2(1.35*2.);
      vec3 joints=settDetail(vec2(.00521,.50521)+.48958*fract(p/zoom),
        ax/zoom*.48958,ay/zoom*.48958).rgb;
      float fine=clamp(1.+(joints.r-.502)*1.194+(joints.b-joints.g)*.369,.428,1.488);
      vec3 lightStone=vec3(.365,.349,.312)*clamp(1.+(white-.5)*2.68,.338,1.692)*fine;
      vec3 darkStone=vec3(.168,.153,.139)*clamp(1.+(black-.5)*2.78,.284,1.795)*fine;
      // Two wider bands outside the Kinský Palace. The remaining
      // strips repeat every 5.405 m. Swap colours at both margins.
      float d=abs(mod(u+3.206+2.7025,5.405)-2.7025)-.589;
      if(u< -26.846){
        d=min(abs(u+29.055)-1.204,abs(u+34.65)-.658);
        d=min(d,min(abs(u+40.9)-.641,min(abs(u+46.502)-1.19,abs(u+52.103)-.645)));
      }
      float course=1.-smoothstep(-fw,fw,d);
      float borders=max(1.-smoothstep(4.55-fw,4.55+fw,v),smoothstep(16.55-fw,16.55+fw,v));
      float stripe=mix(course,1.-course,borders);
      // Double square frame around a diagonal cross. The pattern is
      // interrupted by the lane and by solid grey strips at the piers.
      if(v<3.42+fw){
        vec2 a=abs(mod(vec2(u-9.00,v-2.692)+.675,1.35)-.675);
        float span=max(a.x,a.y);
        float cut=min(abs(span-.615)-.05,abs(span-.472)-.053);
        float crossMark=max(span-.216,abs(a.x-a.y)*.7071-.039);
        float motif=1.-smoothstep(-fw,fw,min(cut,crossMark));
        float bw=1.-smoothstep(.034,.156,fw);
        motif=mix(.358,motif,bw);
        float width=1.-smoothstep(-fw,fw,min(d,min(abs(u+9.21)-1.293,abs(u-15.31)-.538)));
        float inset=step(-18.71,u)*(1.-step(15.681,u));
        float panel=mix(.892,mix(motif*.947,.625,width),inset);
        stripe=mix(panel,stripe,smoothstep(3.39-fw,3.39+fw,v));
      }
      vec3 road=mix(lightStone,darkStone,stripe);
      if(v>17.65-fw){
        // The larger roadway setts and the short pale curb blocks
        // are visible together at the lower right of view 95.
        vec2 pitch=vec2(5.109,2.598);
        interval.x=496./size.x;
        vec2 roadUV=p/pitch;
        roadUV.y+=floor(roadUV.x)*.1823;
        coord=vec2(776.,2312.)/size+interval*fract(roadUV);
        vec3 samp=textureGrad(pragueSetts,coord,ax/pitch*interval,ay/pitch*interval).rgb;
        vec3 traffic=vec3(.116,.117,.106)*clamp(1.+(samp-.5)*2.64,.229,1.968);
        float curb=min(abs(v-17.662),abs(v-18.108));
        float groove=min(curb,abs(mod(u+.113,.286)-.143));
        float seam=1.-smoothstep(.003-fw,.009+fw,groove);
        vec3 edge=vec3(.203,.201,.194)*mix(.94,fine,.288)*(1.-.468*seam);
        vec3 grey=mix(edge,traffic,smoothstep(18.105-fw,18.105+fw,v));
        road=mix(road,grey,smoothstep(17.65-fw,17.65+fw,v));
      }
      // Pair of iron covers between the tables and the outer curb.
      vec2 ring=v<7.754?p-vec2(-2.602,6.812):p-vec2(-.829,8.706);
      if(length(ring)<.691){
        vec2 t=vec2(ring.x+.134*ring.y,ring.y+.13*ring.x);
        vec2 pos=clamp(t/1.047+vec2(.552,.584),.01,.99);
        vec3 lid=textureGrad(pragueSetts,(vec2(1288.,2312.)+pos*240.)/size,ax*229./size,ay*229./size).rgb;
        float line=abs(length(ring)-.348);
        vec3 cap=lid*lid*vec3(.943,.854,.755)*(1.-.654*(1.-smoothstep(.002,.021+fw,line)));
        road=mix(road,cap,1.-smoothstep(.372-fw,.372+fw,length(ring)));
      }
      if(abs(v-17.895)<.531){
        float drain=min(min(abs(u+21.55),abs(u+22.54)),min(abs(u+12.529),abs(u+11.698)));
        drain=min(drain,min(abs(u-.295),min(abs(u-17.86),abs(u-29.663))));
        drain=min(drain,min(abs(u+38.11),abs(u+51.177)));
        vec2 k=vec2(drain,v-17.893);
        vec2 pos=clamp(k/vec2(.692,.445)+.5,.02,.98);
        vec3 iron=textureGrad(pragueSetts,(vec2(1288.,2568.)+pos*240.)/size,
          ax*vec2(347.,539.)/size,ay*vec2(347.,539.)/size).rgb;
        float hole=abs(mod(drain+.026,.081)-.04);
        float bar=1.-smoothstep(.011-fw,.011+fw,hole);
        iron*=iron*(.87-.684*bar);
        float inside=1.-smoothstep(-fw,fw,max(drain-.289,abs(k.y)-.188));
        road=mix(road,iron,inside);
      }
      float shade=1.-.15*(1.-smoothstep(-3.6,.1,v));
      // Diffuse occlusion from the upright planters, the opposite
      // rows of tables and the umbrella ribs. The alpha of the five
      // sampled patches stores this independent orthographic mask.
      mat2 lane=mat2(.29870968,.95434403,.95434403,-.29870968);
      vec2 st=(lane*(P-vec2(777.05,-127.30))+vec2(16.,40.5))/vec2(24.,11.);
      vec2 met=abs(st-.5);
      if(max(met.x,met.y)<.5){
        vec2 per=vec2(1.,512./4096.)/vec2(24.,11.);
        vec2 cell=vec2(st.x,(2304.+512.*st.y)/4096.);
        float lightAccess=textureGrad(pragueSetts,cell,lane*gradX*per,lane*gradY*per).a;
        float rim=1.-smoothstep(.442,.5,max(met.x,met.y));
        shade*=mix(1.,lightAccess,rim);
      }
      c=mix(c,road*shade,mask);
    }
  }
}
`
