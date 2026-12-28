// The arc of the ambulatory already has its own lighting. This adjustment
// concerns the two small wall fields next to the vestries. Coordinates and
// light are attached to the masonry, unchanged when the visitor turns.
export function monumentLight(key){
  if(key==='southAshlar')return `
    if(abs(p.z-19.2)<.005&&p.x>126.46&&p.x<134.25&&p.y>1.27&&p.y<15.1){
      float lateral=p.x-129.242;
      float edge=smoothstep(126.46,127.64,p.x)*(1.-smoothstep(129.84,134.25,p.x));
      float falloff=smoothstep(1.27,4.22,p.y)*(1.-smoothstep(7.46,15.1,p.y));
      float east=smoothstep(-.85,.87,lateral);
      float lower=exp(-.49*(p.y-4.18)*(p.y-4.18));
      float leftSlab=exp(-1.06*(p.y-6.07)*(p.y-6.07));
      float gain=.061+(.112+.134*east)*lower+(.046+.083*east)*leftSlab;
      float border=max(abs(lateral)-.858,abs(p.y-6.39)-1.762);
      float tablet=max(abs(lateral)-.942,abs(p.y-4.055)-.558);
      float contact=1.-.46*exp(-18.*max(0.,min(border,tablet)));
      vec3 weather=vec3(.979,1.036,.921)*dot(outgoingLight,vec3(.213,.715,.072));
      float field=edge*falloff;
      outgoingLight=mix(outgoingLight,weather,.84*field)*pow(gain*contact,field);
    }
  `
  if(key==='northAshlar')return `
    if(abs(p.z+19.2)<.005&&p.x>126.45&&p.x<132.1&&p.y<6.74){
      float edge=smoothstep(126.45,127.39,p.x)*(1.-smoothstep(130.02,131.55,p.x));
      float outer=smoothstep(129.32,130.44,p.x);
      float falloff=smoothstep(.065,1.14,p.y)*(1.-smoothstep(3.69-.46*outer,6.74-1.83*outer,p.y));
      vec2 ground=(p.xy-vec2(128.69,1.49))*vec2(.954,1.733);
      vec2 sideWall=(p.xy-vec2(129.98,2.36))*vec2(1.16,1.144);
      vec2 bounce=(p.xy-vec2(130.85,3.83))*vec2(1.30,1.27);
      float gain=.244+3.54*exp(-dot(ground,ground))+1.91*exp(-dot(sideWall,sideWall))+
        1.73*exp(-dot(bounce,bounce));
      vec3 silver=vec3(1.025,1.012,.945)*dot(outgoingLight,vec3(.213,.715,.072));
      outgoingLight=mix(outgoingLight,silver,.788*edge*falloff)*pow(gain,edge*falloff);
    }
  `
  if(key==='pierAshlar')return `
    if(p.z<-18.08&&p.x>126.37&&p.x<127.49&&p.y<7.86){
      float returnSide=smoothstep(126.37,126.84,p.x);
      float falloff=smoothstep(.19,1.08,p.y)*(1.-smoothstep(4.02,7.86,p.y));
      float band=exp(-.91*(p.y-2.13)*(p.y-2.13));
      vec3 gain=vec3(.041,.045,.051)+vec3(.064,.080,.092)*band;
      outgoingLight*=pow(gain,vec3(returnSide*falloff));
    }
  `
  if(key==='pontiffs')return `
    if(p.z>18.18&&abs(p.x-129.242)<.964&&p.y>4.57&&p.y<8.23){
      float lower=1.-smoothstep(5.36,5.52,p.y);
      float rise=smoothstep(6.56,7.14,p.y);
      float inner=1.-smoothstep(.45,.735,abs(p.x-129.242));
      float back=smoothstep(18.92,19.11,p.z);
      float upper=1.-.251*rise-.085*rise*back*inner;
      vec3 N=normalize(inverseTransformDirection(normal,viewMatrix));
      // The two stops have dark returns. The undersides of the foliage
      // are consistently lighter than the narrow side faces.
      float stop=smoothstep(.69,.75,abs(p.x-129.242))*(1.-smoothstep(4.95,5.045,p.y));
      float base=.997+.347*max(0.,-N.y)+.136*max(0.,-N.x)-.12*max(0.,N.x);
      float foliage=base+.337*stop;
      outgoingLight*=vec3(1.02,1.052,1.056)*upper*mix(1.,foliage,lower);
      // The exposed floral runs have a little less contrast than the
      // textured model. Reduce the response on bright facets, preserving
      // shading in the recesses and the absence of light at night.
      float frame=max(lower,smoothstep(.60,.68,abs(p.x-129.242)));
      float marble=dot(outgoingLight,vec3(.213,.715,.072));
      outgoingLight*=mix(1.,.899+.034/(.129+marble),frame);
    }
  `
  if(key==='wallArt')return `
    if(p.z>19.02&&abs(p.x-129.242)<.931&&p.y>3.53&&p.y<4.61){
      // The two angled photographs differ in exposure. Preserve the
      // 3439 lettering with a single compromise for the white marble.
      float foot=1.-smoothstep(3.563,3.88,p.y);
      outgoingLight*=vec3(2.482,3.133,4.413)*(1.+.213*foot);
    }
    if(p.z<-18.91&&abs(p.x-128.632)<1.077&&p.y>1.69&&p.y<3.57){
      float lower=1.-smoothstep(1.88,2.91,p.y);
      float sidePanel=smoothstep(128.82,128.94,p.x);
      float top=smoothstep(2.91,3.59,p.y);
      float central=1.22+2.74*lower-.45*top;
      float gain=mix(central,1.97+.48*lower,sidePanel);
      outgoingLight*=vec3(1.037,1.146,1.141)*(p.x<127.828?3.69:gain);
    }
  `
  if(key==='caseGlass')return `
    if(p.z<-18.91&&abs(p.x-128.632)<1.077&&p.y>1.69&&p.y<3.57){
      diffuseColor.a*=p.x<127.828?.12:.59;
    }
  `
  if(key==='gold')return `
    if(p.z<-18.91&&abs(p.x-128.632)<1.077&&p.y>1.48&&p.y<3.57){
      outgoingLight*=vec3(1.026,1.085,1.235)*(.99+1.78*(1.-smoothstep(1.62,2.38,p.y)));
    }
  `
  if(key==='iron')return `
    // Exposed fold between the two oxidised retainers.
    if(p.z>18.99&&abs(p.x-129.25)<.66&&p.y>3.409&&p.y<3.479){
      float metal=smoothstep(.25,.51,diffuseColor.g);
      outgoingLight*=mix(vec3(1.),vec3(3.922,3.771,3.453),metal);
    }
  `
  if(key==='stone')return `
    if(p.z>18.62&&abs(p.x-129.242)<1.02&&p.y>=3.475&&p.y<8.18){
      // The generic 42 cm stone courses in shade.js cross the plain
      // slab behind the head. Cancel their joint only on this surface.
      if(abs(p.z-19.115)<.001&&p.y>=5.68&&p.y<7.294&&abs(p.x-129.242)<.628)
        outgoingLight/=1.-.22*inlay;
      float shelf=1.-smoothstep(3.523,3.588,p.y);
      float upper=smoothstep(5.4,5.72,p.y);
      float crown=smoothstep(7.73,7.91,p.y);
      vec3 under=vec3(2.17,3.037,4.301);
      vec3 trim=mix(under,vec3(1.074,1.184,1.266),upper);
      trim=mix(trim,vec3(2.08,2.95,3.42),crown);
      float back=smoothstep(4.64,4.72,p.y)*(1.-smoothstep(5.04,5.42,p.y));
      outgoingLight*=trim*(1.+.797*shelf-.173*back);
      vec3 neutral=vec3(1.017,1.019,.916)*dot(outgoingLight,vec3(.213,.715,.072));
      outgoingLight=mix(outgoingLight,neutral,.673*smoothstep(5.68,6.92,p.y));
    }
    if(p.z<-18.91&&abs(p.x-128.632)<1.077&&p.y>1.70&&p.y<1.75){
      outgoingLight*=vec3(2.648,3.062,3.736);
    }
  `
  return ''
}
