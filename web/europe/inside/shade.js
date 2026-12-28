import {choirSpill} from './organ/spill.js'
import {naveLight} from './nave-light.js'
import {westLight} from './west-lamps.js'
import {lowerWall} from './aisles/lower-wall.js'
import {axialLight} from './ambulatory/light.js'
import {candlePosition} from './trivulzio.js'
import * as T from 'three'
import plates from './ambulatory/rosario.json'
function onPlate(key){
  const [w,h,l,b]=plates[key]
  return `(abs(vMapUv.x-${l+w*.5})<${w*.5+.0002} && abs(vMapUv.y-${b+h*.5})<${h*.5+.0002})`
}
// Geometric light transport cues: piers shadow the floor, window bays are
// individually lit, clerestory and choir have different temperatures.
export function ambient(mats,piers,mirror,cabinets){
  const setup={get value(){return cabinets.visible?1:0}}
  const b=document.createElement('canvas')
  b.width=2048;b.height=1024
  const ctx=b.getContext('2d')
  ctx.fillStyle='#fff';ctx.fillRect(0,0,b.width,b.height)
  ctx.scale(12.8,12.8);ctx.translate(0,40)
  function ellipse(x,z,rx,rz,dark){
    ctx.save();ctx.translate(x,z);ctx.scale(rx,rz)
    const g=ctx.createRadialGradient(0,0,0,0,0,1)
    g.addColorStop(0,'rgba(0,0,0,'+dark+')')
    g.addColorStop(.39,'rgba(0,0,0,'+dark*.73+')');g.addColorStop(1,'rgba(0,0,0,0)')
    ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()
  }
  for(const [x,z] of piers){
    ellipse(x,z,5.8,5.8,.94);ellipse(x,z,2.9,2.9,.97)
  }
  for(const s of [-1,1])ellipse(2.98,s*4.547,1.94,1.88,.973)
  ellipse(...candlePosition,2.32,2.32,.77)
  ellipse(...candlePosition,1.15,1.15,.98)
  ellipse(105.3,0,11.34,10.81,.95)
  for(const s of [-1,1])ellipse(107.2,9.6*s,4.7,4.7,.93)
  for(const s of [-1,1]){
    for(let row=0;row<3;row++)for(let i=0;i<14;i++){
      const x=14.9+row*20.7+i*1.17,z=s*4.54
      ellipse(x,z,2.3,4.63,.48)
      for(const z2 of [z-2.88,z+2.88])ellipse(x,z2,.83,.44,.91)
    }
    for(let i=0;i<10;i++)ellipse(75.66+i*1.17,4.54*s,2.3,4.63,.571)
    for(let i=0;i<85;i+=2)ellipse(i,28.7*s,5,2.68,.74)
    for(let i=96;i<138;i+=2)ellipse(i,8*s,4,3.61,.93)
    ellipse(136.78,s*19.2,2.21,2.44,.9)
    ellipse(149.684,s*7.42,2.27,2.12,.86)
    ellipse(126.4,s*(s<0?19.172:18.846),2.37,2.4,.83)
    for(let i=117;i<=136;i+=2)ellipse(i,19.7*s,3.13,1.35,.49)
  }
  const shade=new T.CanvasTexture(b);shade.flipY=false
  for(const [surface,m] of Object.entries(mats)){
    const key=surface==='lowerWall'?'ashlar':surface
    if(m.isMeshBasicMaterial)continue
    const floor=key==='floor'||key==='bottola'||key==='archinto'||key==='dialStone'||key==='acanthus'||key==='runner'||key==='stemmi'
    m.customProgramCacheKey=()=>surface
    m.onBeforeCompile=shader=>{
      shader.uniforms.inChancel=setup
      shader.uniforms.footprint={value:shade}
      if(key==='stone'||key==='capitals'){
        shader.uniforms.organDetails={value:mats.organVault.map}
        shader.fragmentShader='uniform sampler2D organDetails;\n'+shader.fragmentShader
      }
      if(floor){
        Object.assign(shader.uniforms,mirror)
        shader.fragmentShader='uniform mat4 onMarble; uniform float polished; uniform sampler2D reflected;\n'+shader.fragmentShader
      }
      shader.vertexShader='varying vec3 church;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        church=(modelMatrix*
        #ifdef USE_INSTANCING
          instanceMatrix*
        #endif
        vec4(transformed,1.)).xyz;
        ${key==='ashlar'?`
           vec3 blockNormal=abs(objectNormal);
           float courseU=blockNormal.x>.9?church.z:church.x+church.z*sign(objectNormal.x*objectNormal.z)*.637;
           vMapUv=vec2(courseU,blockNormal.y>.94?church.z:church.y)/17.55;
           vBumpMapUv=vMapUv;
        `:''}
      `)
      shader.fragmentShader='varying vec3 church; uniform sampler2D footprint; uniform float inChancel;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 p=church;
        float side=abs(p.z),bx=abs(mod(p.x-1.6,9.6)-4.8);
        float distanceToWall=abs(side-28.);
        float ao=texture2D(footprint,(p.xz+vec2(0.,40.))/vec2(160.,80.)).r;
        float sun=exp(-.105*pow(abs(mod(p.x-.34*side+18.,9.6)-4.8),2.));
        float heightSoft=smoothstep(0.,21.,p.y);
        vec3 light=vec3(.36,.395,.46)+vec3(.225,.18,.137)*heightSoft;
        light+=vec3(.19,.215,.26)*sun*(1.-smoothstep(2.,29.,distanceToWall));
        light+=vec3(.5,.43,.33)*exp(-.15*abs(p.y-24.5)-.18*abs(side-9.6));
        light*=.71+.42*smoothstep(0.,2.,p.y)+.13*sun;
        float apseFalloff=smoothstep(121.,139.,p.x)*smoothstep(10.,18.,p.y);
        light*=mix(vec3(1.),vec3(.419,.473,.421),apseFalloff);
        light*=mix(vec3(.72,.717,.66),vec3(1.),smoothstep(17.,41.,p.x));
        light+=vec3(.12,.114,.082)*(1.-smoothstep(2.,9.,p.x))*(1.-smoothstep(3.,10.,side));
        float chapels=smoothstep(34.,39.,side)*(1.-smoothstep(5.,9.4,abs(p.x-97.6)));
        light*=mix(vec3(1.),vec3(1.31,1.25,1.16),chapels);
        light+=vec3(.19,.15,.095)*exp(-.115*abs(p.y-24.)-.19*abs(side-40.))*chapels;
        float metal=exp(-.082*dot((p.xz-vec2(97.6,-29.5)),(p.xz-vec2(97.6,-29.5))));
        light+=vec3(.315,.374,.411)*metal;
        // V06–08 and V32–34. Spill is concentrated on the icon and
        // at the foot of the mensa, not on the full width of the bay.
        float inSideChapel=smoothstep(50.1,51.1,p.x)*(1.-smoothstep(76.5,77.81,p.x))*smoothstep(22.7,26.,side);
        float altPanel=exp(-.304*bx*bx-.081*(p.y-3.23)*(p.y-3.23));
        float altBase=exp(-.29*bx*bx-.867*abs(p.y-.84)-.44*abs(side-26.31));
        light+=inSideChapel*(vec3(.482,.419,.304)*altPanel+vec3(1.601,.921,.417)*altBase);
        vec2 northBay=p.xz-vec2(143.861,-12.737);
        float marbleU=dot(northBay,vec2(.73854,.67421));
        float marbleD=dot(northBay,vec2(-.67421,.73854));
        float oldTestament=(1.-smoothstep(.45,1.33,abs(marbleD)))*
              (1.-smoothstep(7.38,8.3,abs(marbleU)))*(1.-smoothstep(5.65,9.4,p.y));
        vec2 bannerPos=p.xz-vec2(143.82,12.73);
        light+=vec3(.516,.478,.476)*exp(-.235*dot(bannerPos,bannerPos)-.55*abs(p.y-2.33));
        ${key==='aisleAltars'?`
          light*=vec3(1.23,1.26,1.25)*(1.+.26*exp(-.09*abs(p.x-78.)-.19*abs(p.z-34.)));
        `:''}
        outgoingLight*=light;
        ${key==='tarchetta'||key==='bay35'||key==='respond'||key==='ashlar'||key==='stone'?`
          float fifth=exp(-.014*pow(abs(p.x-44.8),2.))*(1.-smoothstep(-27.,-24.,p.z));
          float niche=exp(-1.576*pow(abs(p.x-44.8),2.)-.91*pow(abs(p.y-2.36),2.));
          ${key==='bay35'?'outgoingLight*=1.49;':''}
          outgoingLight*=mix(vec3(1.),vec3(1.52,1.635,1.698)+vec3(1.77,1.83,1.077)*niche,fifth);
        `:''}
        ${key==='ashlar'||key==='respond'?`
          outgoingLight*=.78+.22*smoothstep(.15,1.8,p.y);
          outgoingLight*=vec3(1.046,1.071,1.087);
          float inAisle=smoothstep(22.,27.,side)*(1.-smoothstep(78.,81.,p.x));
          float reflected=exp(-.64*abs(p.y-1.14));
          outgoingLight*=1.+inAisle*(.12+.29*reflected);
          ${key==='respond'?'outgoingLight*=vec3(1.51,1.57,1.48)*(.915+reflected*.99);':''}
        `:''}
        ${key==='northAshlar'||key==='southAshlar'?`
          float shadow=1.-.39*exp(-2.2*abs(p.x-126.4));
          float board=max(abs(p.x-${key==='northAshlar'?'128.591':'129.266'})-${key==='northAshlar'?'.98':'.565'},abs(p.y-2.53)-.91);
          shadow*=1.-.385*exp(-11.*max(board,0.));
          float foot=.837+.242*smoothstep(.025,.43,p.y);
          outgoingLight*=shadow*foot*${key==='northAshlar'?'vec3(1.21,1.115,1.018)':'vec3(1.77,1.81,1.82)'};
        `:''}
        ${key==='pierAshlar'?`
          float base=1.-smoothstep(1.14,1.295,p.y);
          float foot=1.-smoothstep(.83,2.36,p.y);
          vec3 ambient=vec3(.789,.797,.854)*diffuseColor.rgb;
          outgoingLight=mix(outgoingLight,ambient,p.z<0.?.198:.07);
          vec3 trunk=p.z<0.?vec3(3.11,3.274,3.581):vec3(1.787,1.695,1.705);
          vec3 socle=p.z<0.?vec3(4.876,5.213,5.288):vec3(4.018,3.838,3.739);
          outgoingLight*=mix(trunk,socle,base)*(.86+.14*foot);
        `:''}
        ${key==='northAshlar'?`
          float caseShade=1.-.476*exp(-12.*max(0.,abs(marbleU-.062)-1.423));
          float edgeShade=1.-.37*exp(-4.*abs(p.y-4.508));
          outgoingLight*=mix(vec3(1.),vec3(2.222,2.331,2.473)*caseShade*edgeShade,oldTestament);
        `:''}
        ${key==='stone'?`
          float edge=abs(marbleU-.0749);
          float face=(1.-smoothstep(1.49,1.625,edge))*(1.-smoothstep(4.48,4.653,p.y));
          float baseLight=1.97*(1.-smoothstep(.385,1.87,p.y));
          vec3 tone=vec3(1.148,1.09,.986)*(2.32+baseLight+1.37*face+1.17*baseLight*face);
          outgoingLight=mix(outgoingLight,outgoingLight*tone+diffuseColor.rgb*(.112+.116*face),oldTestament);
        `:''}
        ${key==='vestry'||key==='stone'||key==='southAshlar'?`
          // Warm pools visible in Dell'Orto's 2026 full-height view.
          vec2 gateUV=vec2(p.x-123.811,p.y-4.685);
          float beam=smoothstep(18.14,18.52,p.z)*(1.-smoothstep(19.24,19.64,p.z));
          float shaft=exp(-.9*gateUV.x*gateUV.x-.076*gateUV.y*gateUV.y);
          vec2 upper=gateUV-vec2(.029,2.736);
          float crown=exp(-2.3*dot(upper,upper));
          ${key==='vestry'?`
            float upperFall=smoothstep(3.42,6.51,p.y);
            float footFall=1.-smoothstep(2.98,3.32,p.y);
            outgoingLight*=1.-beam*footFall*.27;
            outgoingLight+=diffuseColor.rgb*beam*vec3(.263,.268,.286)*
              (.61+shaft-.29*crown+.615*upperFall-.56*footFall)*(1.-.66*footFall);
          `:key==='southAshlar'?`
            float fin=abs(abs(gateUV.x+.047)-.985);
            float post=exp(-41.*fin*fin)*smoothstep(4.4,4.84,p.y)*(1.-smoothstep(7.35,7.62,p.y));
            float contact=exp(-13.*max(0.,abs(gateUV.x)-1.11))*(1.-smoothstep(4.27,4.64,p.y));
            float arch=exp(-7.*max(abs(gateUV.x)+.562*gateUV.y-.746,0.))*smoothstep(4.3,4.62,p.y);
            outgoingLight*=1.+beam*(.772*shaft+1.37*crown-.366*post-.317*contact-.218*arch);
          `:`
            float leaf=(1.-smoothstep(1.28,1.421,abs(gateUV.x)))*smoothstep(4.21,4.73,p.y)*(1.-smoothstep(7.54,7.83,p.y));
            outgoingLight+=diffuseColor.rgb*leaf*beam*(.257+.153*shaft+.069*crown);
          `}
        `:''}
        ${key==='rosario'?`
          vec2 dossier=p.xz-vec2(143.86101,12.73717);
          float gx=dot(dossier,vec2(-.738538,.674212));
          float de=dot(dossier,vec2(-.674212,-.738538));

          float lintel=1.-smoothstep(.018,.182,abs(p.y-4.381));
          float caseEdge=max(abs(gx+.09)-1.385,abs(p.y-2.314)-1.899);
          float tabletEdge=max(abs(gx-2.294)-.719,abs(p.y-2.602)-1.007);
          float carvingEdge=max(abs(gx+2.221)-.614,abs(p.y-2.33)-.896);
          float contact=1.-.62*exp(-8.1*max(0.,caseEdge))-.41*exp(-16.*max(0.,tabletEdge))
                           -.342*exp(-19.*max(0.,carvingEdge))-.32*lintel;
          // Registered stone already contains the camera's diffuse exposure.
          // Keep directional light on the reliefs and bronze profiles.
          if(${onPlate('eastShaft')}){
            outgoingLight=outgoingLight*.436+diffuseColor.rgb*vec3(1.367,1.433,1.542);
          }else if(${onPlate('eastFoot')}){
            outgoingLight=outgoingLight*.491+diffuseColor.rgb*vec3(1.31,1.361,1.493);
          }else if(${onPlate('gospelWall')}){
            outgoingLight=outgoingLight*.408+diffuseColor.rgb*vec3(.851,.874,.891);
            outgoingLight*=max(.294,contact)*(.86+.147*smoothstep(.02,1.15,p.y));
          }else if(${onPlate('gospelLip')}){
            outgoingLight=outgoingLight*.652+diffuseColor.rgb*vec3(.689,.718,.739);
          }else if(${onPlate('silk')}){
            outgoingLight*=vec3(.51,.498,.532);
          }else if(${onPlate('pieta')}){
            outgoingLight*=vec3(1.179,.966,.731);
          }else if(${onPlate('elisa')}||${onPlate('massimo')}){
            outgoingLight=outgoingLight*.7+diffuseColor.rgb*vec3(.67,.618,.578);
          }else{
            float dark=1.-smoothstep(.012,.051,diffuseColor.r);
            outgoingLight*=vec3(1.176,1.123,1.078);
            outgoingLight+=dark*vec3(.0029,.0037,.0047);
          }
        `:''}
        ${key==='stone'||key==='iron'||key==='oak'?`
          vec2 GP=p.xz-vec2(143.86101,12.73717);
          float gU=dot(GP,vec2(-.738538,.674212));
          float gD=dot(GP,vec2(-.674212,-.738538));
          float G=(1.-smoothstep(.59,1.217,abs(gD)))*(1.-smoothstep(6.356,7.1,abs(gU)))*
                      (1.-smoothstep(5.7,9.169,p.y));
          ${key==='stone'?`
            outgoingLight=mix(outgoingLight,outgoingLight*3.105+diffuseColor.rgb*.259,G);
          `:`
            outgoingLight+=vec3(.0078,.0081,.0086)*G;
          `}
        `:''}
        ${key==='apseTablets'?`
          float onWood=1.-smoothstep(1.07,1.148,abs(marbleU-.0749));
          outgoingLight*=mix(vec3(1.),vec3(1.97,1.86,1.77)-vec3(.941,.945,.914)*onWood,oldTestament);
        `:''}
        ${key==='southAshlar'?`
          outgoingLight*=mix(vec3(2.27,2.01,1.826),vec3(1.),smoothstep(.45,2.138,p.y));
        `:''}
        ${key==='vestry'?`
          float top=smoothstep(4.,8.,p.y);
          vec3 local=vec3(1.92,1.878,1.692)+.484*top;
          outgoingLight*=local;
          outgoingLight+=diffuseColor.rgb*vec3(.088,.076,.062);
        `:''}
        ${key==='wallArt'?`
          if(p.z>0.&&p.y<1.6)outgoingLight*=vec3(3.524,4.077,5.109);
          if(p.z>0.&&p.y>=1.6&&p.y<3.5){
            outgoingLight=mix(.823*outgoingLight+.026*vec3(1.,.956,.91),vec3(dot(outgoingLight,vec3(.23,.716,.054))),.232);
          }
          if(p.z<0.&&p.x>127.5&&p.x<129.7&&p.y<3.665){
            float f=abs(dot(normalize(cameraPosition-p),vec3(0.,0.,1.)));
            outgoingLight*=.249+.481*smoothstep(.72,.96,f);
          }
        `:''}
        ${key==='shaft'?`
          float shaftTop=smoothstep(14.,21.,p.y);
          float foot=smoothstep(1.2,4.65,p.y);
          float window=smoothstep(5.,25.,side);
          float shaftShade=.42+.46*window+.15*foot-.106*shaftTop;
          float high=(1.-smoothstep(.1,2.48,abs(p.y-27.43)))*window;
          outgoingLight*=vec3(.92,.958,.98)*(shaftShade+high*.88);
        `:''}
        ${key==='iron'?`
          float bar=(1.-smoothstep(.051,.081,abs(p.x-140.)))*
                    (1.-smoothstep(.061,.119,abs(p.y-23.978)))*(1.-smoothstep(3.4,3.87,side));
          float glow=.59+1.4*exp(-2.*abs(p.z-.38))+.62*exp(-5.*abs(p.z-2.25));
          float grazing=clamp((p.y-23.964)*16.5,0.,1.);
          outgoingLight+=bar*(.092+grazing)*glow*vec3(.346,.415,.534);
        `:''}
        ${key==='choirFigures'?`
          vec3 face=normalize(inverseTransformDirection(normal,viewMatrix));
          float shade=clamp(.59-.26*face.x+.19*face.y-.13*face.z*sign(p.z),0.,1.);
          outgoingLight=outgoingLight*.842+diffuseColor.rgb*(.35+.682*shade);
          outgoingLight*=.712+.721*smoothstep(.047,.289,diffuseColor.g);
        `:''}
        ${key==='capitals'?`
          outgoingLight*=(.55+.44*smoothstep(26.,114.,p.x))+.39*(1.-smoothstep(2.8,5.7,p.x));
          outgoingLight*=.67+.46*smoothstep(18.46,19.32,p.y);
        `:''}
        ${floor?`
          outgoingLight*=.145+.855*ao;
          float farFloor=smoothstep(134.7,136.,p.x);
          outgoingLight*=mix(vec3(1.),vec3(1.198,1.161,1.077),farFloor);
          float ambulatory=smoothstep(117.,121.,p.x)*(1.-smoothstep(131.,135.,p.x))*smoothstep(10.1,14.76,side);
          outgoingLight*=mix(vec3(1.),vec3(1.574,1.693,1.714),ambulatory);
          outgoingLight+=vec3(.019,.021,.024)*ambulatory*ao;
          float v35=(1.-smoothstep(4.,5.,abs(p.x-44.8)))*(1.-smoothstep(-25.,-22.,p.z));
          outgoingLight*=1.+.69*v35*(1.-smoothstep(-28.8,-24.,p.z));
          float spill=sun*exp(-.092*distanceToWall);
          outgoingLight*=vec3(3.47,3.82,4.13)*(1.30+.85*spill-.34*smoothstep(65.,124.,p.x));
          float westBay=exp(-.41*max(.0,p.x-17.))*smoothstep(5.,13.,side);
          outgoingLight*=mix(vec3(1.),vec3(1.28,1.52,1.81),westBay);
          outgoingLight+=vec3(.014,.012,.01)*ao*(.2+.8*sun)*exp(-.42*side);
          if(polished>.5){
            vec4 marbleClip=onMarble*vec4(p,1.);
            vec2 marbleUV=.5+.5*marbleClip.xy/max(.0001,marbleClip.w);
            float nv=max(.0,dot(normalize(cameraPosition-p),vec3(0.,1.,0.)));
            float graz=pow(1.-nv,4.);
            float rough=clamp(.53+.35*diffuseColor.r+.08*sin(p.x*2.36+p.z*4.1),.43,1.);
            vec3 glint=textureLod(reflected,clamp(marbleUV,.0005,.9995),1.12+2.*rough).rgb;
            vec3 sharp=textureLod(reflected,clamp(marbleUV,.0005,.9995),.92).rgb;
            float fresnel=.043+.24*graz;
            outgoingLight=outgoingLight*(1.-.66*fresnel)+mix(sharp,glint,rough)*fresnel;
          }
        `:''}
        ${key==='baseCourse'?`
          vec3 N=normalize(inverseTransformDirection(normal,viewMatrix));
          vec3 V=normalize(cameraPosition-p);
          vec3 R=reflect(-V,N);
          float returnLight=smoothstep(.0,.29,R.y)*(1.-smoothstep(.7,.97,R.y));
          float slit=abs(sin(2.9*atan(R.x,R.z)+.061*p.x));
          float glint=pow(max(.0,R.y),3.)+.42*returnLight;
          float lastSurface=1.-smoothstep(.2,.78,p.y);
          outgoingLight*=vec3(.7,.72,.71)*(.42+.42*N.y+.33*smoothstep(0.,.2,p.y));
          outgoingLight+=vec3(.44,.357,.242)*glint*(.09+.91*pow(slit,17.))*(.88-.17*lastSurface);
          outgoingLight*=1.-.27*exp(-60.*p.y);
        `:''}
        ${key==='stone'?`
          outgoingLight*=.55+.45*smoothstep(0.,1.7,p.y);
          float choir=smoothstep(92.,111.,p.x)*(1.-smoothstep(8.,18.,side))*(1.-smoothstep(12.,22.,p.y));
          outgoingLight*=mix(vec3(1.),vec3(.538,.58,.58),choir);
          float stepLight=(1.-smoothstep(1.2,1.92,p.y))*smoothstep(95.9,97.,p.x)*(1.-smoothstep(8.,11.,side));
          outgoingLight*=1.+stepLight*.553;
          outgoingLight*=.7+.3*smoothstep(.0,.34,abs(p.y-18.7));
          ${westLight}
          float west=1.-smoothstep(1.62,2.01,p.x);
          float panel=abs(side-4.55);
          float sunspot=1.-smoothstep(0.,4.,panel);
          outgoingLight*=mix(vec3(1.),vec3(.915,.944,.836)*(.947-.41*sunspot*(1.-smoothstep(14.,20.,p.y))),west);
          outgoingLight*=1.-.47*(1.-smoothstep(1.6,16.,p.x))*(1.-smoothstep(.23,1.6,abs(side-9.6)));
          float pierLamp=exp(-.52*abs(p.x-1.81)-.44*abs(side-9.6)-.088*abs(p.y-18.9));
          outgoingLight+=vec3(.099,.085,.066)*pierLamp;
          float inlay=step(.978,fract(p.y*2.38));
          outgoingLight*=1.-.22*inlay*(1.-smoothstep(24.,28.,p.y));
        `:''}
        ${key==='oak'||key==='gold'?`
          float grain=(1.-smoothstep(.003,.018,fwidth(p.y)))*sin(p.y*173.+4.*sin(p.x*.91+p.z*1.7)+2.*sin(p.z*11.));
          float fine=fract(sin(dot(floor(p.xy*221.+p.yz*329.),vec2(41.7,13.9)))*872.2);
          outgoingLight*=.677+.089*grain+.16*fine;
        `:''}
        ${choirSpill(key)}
        ${axialLight(key,floor)}
        #include <opaque_fragment>
      `)
      if(surface==='lowerWall')lowerWall(shader,m.lowerCourses)
      if(key==='shaft'||key==='stone'||key==='capitals')naveLight(shader,mats.aisle,key)
    }
  }
}
