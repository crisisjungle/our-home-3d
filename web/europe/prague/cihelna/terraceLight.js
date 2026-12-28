// Flag outlines from two downward views. The same measured joint atlas
// feeds the visible colour and bevel. Its values are linear data.
import {parkShade} from './parkGround.js'
export const quayFunctions=`
float fleck(vec2 p){
  vec3 a=fract(vec3(p.xyx)*vec3(.1043,.1091,.1173));
  a+=dot(a,a.yzx+31.37);
  return fract((a.x+a.y)*a.z);
}
float grain(vec2 p){
  vec2 m=floor(p),v=fract(p);
  v*=v*(3.-2.*v);
  return mix(mix(fleck(m),fleck(m+vec2(1,0)),v.x),mix(fleck(m+vec2(0,1)),fleck(m+1.),v.x),v.y);
}
float nearTexture(vec2 p){
  float dist=distance(quay,cameraPosition);
  float small=grain(p*52.)-.5;
  float tiny=grain(p*242.)-.5;
  return 1.+.186*(grain(p*8.)-.5)+.25*small*(1.-smoothstep(7.,25.,dist))
            +.42*tiny*(1.-smoothstep(2.,8.,dist));
}
vec3 stoneTint(vec2 p,vec3 a){
  vec3 mortar=vec3(.439,.382,.304);
  vec3 first=vec3(.211,.161,.121);
  vec3 rock=mix(vec3(.138,.132,.118),first,smoothstep(.22,.78,a.x));
  rock=mix(rock,vec3(.251,.147,.092),smoothstep(.84,.966,a.x));
  float line=1.-smoothstep(.072,.269,a.y);
  float brightness=.90+.215*grain(p*2.36);
  float edge=mix(.594,1.,smoothstep(.032,.893,a.z));
  vec3 tint=mix(rock*edge,mortar,line*.626);
  return tint*nearTexture(p)*brightness;
}
vec3 bed(vec2 p,vec2 pitch,float interlock){
  vec2 st=p/pitch;
  st.x+=interlock*mod(floor(st.y),2.);
  vec2 edge=abs(fract(st)-.5);
  vec2 joint=(.5-edge)*pitch;
  return vec3(min(joint.x,joint.y),fleck(floor(st)),grain(p*14.));
}
`
export const finishQuay={
  parkPaving:parkShade,
  foreshore:`
    vec2 weave=quay.xz+quay.y*vec2(.392,.89);
    float wet=smoothstep(.04,.225,quay.y);
    vec3 raw=source*(.419+.67*grain(weave*32.))*(.778+.421*grain(weave*161.));
    raw*=.516+.51*wet;
    day=raw*(.59+1.19*sunlight);
    lit=raw*.074;
  `,
  parkGranite:`
    float u=vQuayUv.x,v=vQuayUv.y;
    vec2 st=quay.xz+vec2(.083,1.18)*quay.y;
    float edge=min(u,v>=0.?min(v,.35-v):min(-v,.16084+v));
    if(v<-.16084)edge=min(u,-v);
    float AA=clamp(length(fwidth(st)),.001,.044)*.28;
    float line=1.-smoothstep(.0005,.0026+AA,edge);
    float bevel=1.-smoothstep(.001,.0073+AA,edge);
    float slope=.722+.472*grain(st*138.)+.297*(grain(st*246.)-.5);
    float back=(1.-smoothstep(.0,.183,v))*step(0.,v);
    vec3 stone=source*mix(1.,slope,1.-smoothstep(.013,.055,AA));
    stone*=1.+.126*bevel-.517*line-.314*back+.142*(grain(st*.613)-.5);
    day=stone*(.734+.824*sunlight);
    lit=stone*vec3(.099,.095,.088);
  `,
  stairOak:`
    vec2 st=vQuayUv;
    float curve=grain(st*vec2(2.,21.));
    float bent=st.y+.0086*(curve-.5);
    float fibre=grain(vec2(st.x*3.5,bent*261.));
    float v=abs(st.y);
    float groove=1.-smoothstep(.0014,.0048,min(v,(st.y<0.?.16084:.15)-v));
    float bolt=1.-smoothstep(.004,.006,length(vec2(mod(st.x+.041,.417)-.102,min(abs(v-.029),abs(v-.121)))));
    vec3 oak=source*(.589+.538*fibre+.347*curve)*(1.-.859*groove);
    oak=mix(oak,vec3(.218,.179,.117),bolt);
    day=oak*nearTexture(quay.xz)*(.49+.914*sunlight);
    lit=oak*vec3(.135,.109,.096);
  `,
  bark:`
    vec2 run=vQuayUv*vec2(17.,1.58);
    run.x+=(grain(run*.4)-.5)*.872;
    float furrow=grain(run*2.64);
    float scale=grain(run*.663);
    float lichen=smoothstep(.41,.816,scale)*grain(quay.xz*.98);
    vec3 raw=source*(.334+.432*scale+.853*furrow);
    raw=mix(raw,vec3(.214,.221,.142),lichen*.536);
    day=raw*nearTexture(vQuayUv)*(.438+.993*sunlight);
    lit=raw*.042;
  `,
  mulch:`
    float barkBed=grain(quay.xz*17.577);
    vec3 dirt=source*(.441+grain(quay.xz*43.)*.899)*(.413+.949*barkBed);
    day=dirt*(.594+.867*sunlight);
    lit=dirt*.068;
  `,
  casting:`
    float ironDust=grain(quay.xz*108.);
    float grazing=pow(1.-abs(normalize(cameraPosition-quay).y),2.);
    day=source*(.617+sunlight+.51*(ironDust-.5))+vec3(.062,.066,.071)*grazing;
    lit=source*.188;
  `,
  bronze:`
    float stain=grain(quay.xz*16.+quay.y*2.);
    vec3 patina=mix(source,vec3(.087,.201,.171),smoothstep(.327,.673,stain));
    float grazing=1.-abs(dot(normal,normalize(vViewPosition)));
    day=patina*(.32+.81*sunlight)+vec3(.071,.096,.127)*grazing;
    lit=patina*vec3(.145,.092,.049);
  `,
  still:`
    vec2 st=quay.xz;
    float g=grain(st*22.);
    float ripple=grain(st*vec2(14.,57.));
    float view=pow(1.-abs(normalize(quay-cameraPosition).y),3.);
    vec3 bed=vec3(.056,.037,.017)*(.52+g)*(.463+.727*sunlight);
    day=bed+vec3(.152,.193,.237)*view*(.18+pow(ripple,3.));
    lit=vec3(.019,.009,.003)*(.114+pow(g,4.)*6.);
  `,
  joinery:`
    vec2 wood=vec2(quay.x-quay.z,quay.y);
    float rings=grain(wood*vec2(84.,2.44));
    float streak=grain(wood*vec2(352.,3.87));
    day*=.795+.266*rings+.153*streak;
  `,
  sett:`
    vec2 p=quay.xz;
    vec2 st=p-vec2(-102.7,-172.95);
    vec2 road=vec2(dot(st,vec2(-.97398328,.22661987)),dot(st,vec2(-.22661987,-.97398328)));
    vec2 q7=p-vec2(-94.95,-214.85);
    vec2 side=vec2(dot(q7,vec2(-.3564894,.9342994)),dot(q7,vec2(-.9342994,-.3564894)));
    float tail=dot(p-vec2(-94.95,-214.85),vec2(-.9995706,-.029296));
    if(side.x<2.26&&p.y< -213.1&&p.x< -91.8){
      float station=dot(p-vec2(-93.7,-257.5),vec2(-.029296,.9995706));
      float shift=.236+.2832*clamp((5.3-station)/3.67,0.,1.);
      side.y=station<1.63?tail-shift:min(side.y,tail-shift);
    }
    float outside=dot(p-vec2(-108.008344,-173.780634),vec2(-.994436,-.10532));
    float onLane=max(smoothstep(-.294,.124,outside),smoothstep(-1.39,-.862,side.y)*(1.-smoothstep(34.72,35.52,side.x)));
    vec2 uvStreet=mix(road,vec2(side.x-22.,side.y),1.-step(33.546,side.x));
    vec2 baseUv=(uvStreet*144.-vec2(682.,415.))/vec2(830.,438.);
    vec3 sampled=texture2D(streetGrid,baseUv).rgb;
    vec3 data=mix(diffuseColor.rgb,sampled,onLane);
    float g=grain(p*.906);
    vec3 granite=mix(vec3(.122,.124,.133),vec3(.304,.274,.246),.773*data.x+.227*g);
    granite=mix(granite,mix(vec3(.087,.099,.113),vec3(.289,.285,.282),data.x),onLane);
    float cut=smoothstep(.0,mix(.214,.159,onLane),data.y);
    vec2 dx=dFdx(vQuayUv),dy=dFdy(vQuayUv);
    float glow=1.-smoothstep(.001,.01,length(dx)+length(dy));
    float relief=(dFdx(data.z)+dFdy(data.z))*glow;
    vec3 surface=mix(vec3(.026,.022,.018),granite,cut);
    surface*=.639+.373*data.z-clamp(.834*relief,-.22,.271);
    float near=1.-smoothstep(6.,25.,distance(quay,cameraPosition));
    float polish=pow(1.-abs(normalize(quay-cameraPosition).y),3.);
    surface*=nearTexture(p)*(.763+.397*grain(p*.35));
    vec2 tableUv=(quay.xz+vec2(110.,210.))/64.;
    float inside=smoothstep(0.,.018,.5-max(abs(tableUv.x-.5),abs(tableUv.y-.5)));
    surface*=mix(1.,texture2D(underTable,tableUv).r,inside);
    bool curved=vQuayUv.x< -65.;
    if(curved||onLane>.49&&((road.x>5.233&&road.y<2.51)||(side.x<33.559&&side.y<.641))){
      bool west=side.x<33.559;
      vec2 kerb=curved?vec2(vQuayUv.x+128.,-vQuayUv.y):west?side:road;
      float d=curved?-.022:west?.562:2.315;
      vec3 cube=bed(kerb,vec2(.069,.071),.009);
      float joint=smoothstep(.0006,.0061,cube.x);
      float stripe=step(d-.377,kerb.y)*step(kerb.y,d-.263);
      stripe=max(stripe,(1.-smoothstep(.054,.089,abs(mod(kerb.x+.751,2.812)-1.406)))*step(kerb.y,d-.263));
      vec3 front=mix(vec3(.101,.111,.118),vec3(.372,.302,.222),stripe)*(.697+cube.y*.62);
      float micro=1.-smoothstep(.046,.159,length(fwidth(kerb)));
      front*=mix(.907,.51+.49*joint,micro);
      if(kerb.y>d-.212){
        float block=abs(mod(kerb.x+.109,.912)-.456);
        front=vec3(.191,.176,.164)*(.58+.42*smoothstep(0.,.008,block));
      }
      surface=front*nearTexture(kerb);
    }
    day=surface*(.437+1.481*sunlight)+vec3(.031,.038,.048)*polish*(.64+near*.4);
    lit=surface*vec3(.086,.049,.024);
  `,
  gardenWall:`
    vec2 p=vQuayUv;
    float n=grain(p*3.731);
    float white=grain(p*12.4)*.435+grain(p*25.)*.315+grain(p*2.7)*.25;
    float flake=grain(p*56.);
    float splash=smoothstep(.004,.217,p.y-.182*n-.064*white-.043*flake);
    float lime=smoothstep(.019,.151,p.y+.028-.205*white);
    float top=1.-smoothstep(9.83,10.332,quay.y+(grain(p*1.7)-.5)*.25);
    vec3 colour=source*(.967+.047*n+.049*white)*mix(1.,nearTexture(p),.47)*(.78+.22*top);
    vec3 worn=mix(vec3(.366,.269,.21),vec3(.74,.611,.464),smoothstep(.381,.625,white+.112*flake));
    worn*=.61+flake*.49;
    colour=mix(mix(worn*vec3(.68,.706,.539),worn,lime),colour,splash);
    day=colour*(.483+1.748*sunlight);
    lit+=colour*vec3(.044,.025,.011);
  `,
  render:`
    float lime=grain(quay.xz+quay.y*3.2);
    vec3 wallTint=source*(.873+.205*lime)*(.692+.308*smoothstep(3.515,5.4,quay.y));
    day=wallTint*(.501+1.163*sunlight);
  `,
  dress:`
    vec2 p=quay.xz+quay.y;
    vec3 rock=vec3(.304,.289,.253);
    day=rock*(.527+sunlight*1.521)*nearTexture(p);
    lit=rock*vec3(.073,.045,.019);
  `,
  stone:`
    vec2 p=vec2(quay.x*.854-quay.z*.521,quay.z*.854+quay.x*.521);
    vec3 attr=diffuseColor.rgb;
    vec3 slab=stoneTint(p,attr);
    float bearing=dot(quay.xz-vec2(-94.95,-143.45),vec2(.4948,.8689));
    float wallD=quay.x< -76.?bearing:quay.x< -60.?dot(quay.xz-vec2(-78.1,-153.05),vec2(.633,.774)):dot(quay.xz-vec2(-61.9,-166.3),vec2(.889,.458));
    float damp=smoothstep(-.25,1.7,wallD)*(1.-smoothstep(5.56,6.68,wallD));
    float contact=texture2D(underTable,(quay.xz+vec2(97.,185.))/52.).r;
    float edge=mix(.62,1.,damp);
    float chip=clamp((dFdx(attr.z)+dFdy(attr.z))*.756,-.294,.274);
    float gap=1.-smoothstep(3.8,17.83,distance(quay,cameraPosition));
    float polish=.046*pow(clamp(1.-abs(normalize(quay-cameraPosition).y),0.,1.),2.);
    vec3 stone=slab*(1.-chip*gap)+vec3(.91,1.,1.139)*polish;
    day=stone*(.397+1.673*sunlight+terraceTour*.113)*edge*contact;
    lit=slab*vec3(.137,.079,.038)*edge*contact;
  `,
  brick:`
    vec3 layer=bed(vQuayUv,vec2(.303,.083),.5);
    vec3 baked=vec3(.394,.056,.027)*(.71+.27*layer.y+.21*layer.z);
    vec3 facing=mix(vec3(.236,.191,.129),baked,smoothstep(.002,.008,layer.x));
    float foot=smoothstep(.51,1.43,vQuayUv.y);
    day=facing*nearTexture(vQuayUv)*(.44+.491*foot)*(.751+.917*sunlight);
    lit=day*vec3(.091,.037,.02);
  `,
  bank:`
    vec3 layer=bed(vQuayUv,vec2(.701,.287),.5);
    vec3 base=vec3(.221,.185,.152)*(.63+.391*layer.y+.224*layer.z);
    float line=mix(.54,1.,smoothstep(.001,.014,layer.x));
    float stain=1.-smoothstep(.23,1.22,vQuayUv.y+.29*grain(vQuayUv*1.73));
    vec3 outer=base*(1.-.638*stain)*nearTexture(vQuayUv)*line;
    day=outer;
    lit=vec3(.0015,.0021,.0051)+outer*vec3(.023,.026,.034);
    float spot=pool(vec3(-71.32,3.216,-150.73),vec3(3.127,1.074,3.764));
    lit+=w*spot*vec3(.228,.173,.086)*line*nearTexture(vQuayUv);
  `,
  service:`
    vec3 layer=bed(vQuayUv,vec2(.144,.142),.5);
    day=vec3(.309,.27,.219)*(.621+.59*layer.y)*nearTexture(vQuayUv)*mix(.426,1.,smoothstep(.001,.008,layer.x));
    lit=day*vec3(.088,.056,.018);
  `
}
