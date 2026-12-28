// Křižovnické náměstí, outside the Church of St Francis. Positive v
// points towards the bridge steps. The centres of the two emblems are
// surveyed separately. Coordinates use the same eaves line as francis/.
export const knights=`
if(abs(P.x-193.)<19. && abs(P.y-25.)<15. && pragueCliffUv.x<=0.){
  mat2 facade=mat2(.9664,-.2571,.2571,.9664);
  vec2 p=facade*(P-vec2(196.50,21.425));
  vec2 a=facade*gradX,b=facade*gradY;
  float fw=clamp(.57*max(length(a),length(b)),.002,.217);
  // The pavement turns down towards the road, beyond the east star.
  // Fit to the dark band in the summer ortho from u=6.38 to 11.53 m.
  float outer=length(p-vec2(3.9962,-4.081))-8.5515;
  float ext=min(outer,p.x-6.14);
  vec2 q=abs(p-vec2(-1.356,12.11))-vec2(8.86,6.437);
  float rd=length(max(q,0.))+min(max(q.x,q.y),0.)-1.288;
  float roadcut=1.-smoothstep(-fw,fw,rd);
  float border=1.-smoothstep(.125-fw,.126+fw,abs(rd));
  vec2 side=abs(p-vec2(-.421,5.74))-vec2(13.58,8.22);
  float cover=(1.-smoothstep(-.18,.18,side.x))*(1.-smoothstep(-2.,.0,side.y));
  cover*=1.-smoothstep(10.42,12.46,p.x)*smoothstep(2.,6.,p.y);
  cover*=1.-smoothstep(39.,93.,distance(cameraPosition,praguePosition));
  vec2 spacing=vec2(1.12,1.844);
  vec2 atlasSize=vec2(1536.,4096.);
  vec2 uv=(vec2(8.,1544.)+752.*fract(p/spacing))/atlasSize;
  vec3 chips=textureGrad(pragueSetts,uv,a/spacing*752./atlasSize,b/spacing*752./atlasSize).rgb;
  float shape=clamp(1.+(chips.r-.5)*1.96+(chips.g-chips.b)*.66,.237,1.82);
  vec3 pale=vec3(.425,.39,.333)*shape;
  vec3 grey=vec3(.254,.242,.221)*shape;
  vec3 charcoal=vec3(.067,.059,.056)*shape;
  float light=1.-smoothstep(4.294-fw,4.294+fw,p.y);
  light*=1.-smoothstep(-.096,.065,ext);
  float arc=1.-smoothstep(.111-fw,.111+fw,abs(outer));
  arc*=smoothstep(5.704,5.977,p.x);
  vec3 path=mix(mix(grey,pale,light),charcoal,arc);
  if(p.x> -9.3&&p.x<9.68&&p.y> -1.5&&p.y<3.82){
    // Cross and six-pointed star in russet stone with a dark key line.
    // Follow the joints at about one stone's width on the serrated edge.
    float flip=p.x<0.?-1.:1.;
    vec2 centre=p.x<0.?vec2(-6.57,1.084):vec2(7.026,1.042);
    vec2 pix=p/.056;
    float u=.5*mod(floor(pix.y),2.);
    vec2 centreStone=(floor(pix+vec2(u,0.))+.5-vec2(u,0.))*.056;
    vec2 offset=mix(centreStone,p,.321+smoothstep(.018,.05,fw)*.679)-centre;
    vec2 dim=vec2(flip,1.)*160./atlasSize;
    vec2 reg=vec2(1152.,1920.)/atlasSize;
    vec2 samplePoint=reg+clamp(offset,vec2(-2.35),vec2(2.35))*dim;
    float depth=(textureGrad(pragueSetts,samplePoint,a*dim,b*dim).r-.502)*.5;
    float mask=smoothstep(-fw,fw,depth);
    float trim=smoothstep(.052-fw,.052+fw,depth);
    vec3 russet=mix(vec3(.058,.033,.024),vec3(.212,.124,.094),trim)*shape;
    path=mix(path,russet,mask);
  }
  vec2 lane=(vec2(768.,1536.)+fract(p/3.20)*768.)/atlasSize;
  float fan=textureGrad(pragueSetts,lane,a*240./atlasSize,b*240./atlasSize).g;
  float fanTile=clamp(1.+(fan-.5)*2.17,.28,1.71);
  path=mix(path,vec3(.179,.183,.18)*fanTile,roadcut);
  path=mix(path,vec3(.288,.266,.247)*(1.+.36*(shape-1.)),border);
  // Drain just off the western radius, visible on the tower photograph.
  vec2 drain=abs(p-vec2(-8.036,4.944))-vec2(.212,.145);
  float grate=1.-smoothstep(-fw,fw,max(drain.x,drain.y));
  float iron=.043+.02*cos(p.x*97.);
  path=mix(path,vec3(iron,iron*.94,iron*.81),grate);
  c=mix(c,path,cover);
}
`
