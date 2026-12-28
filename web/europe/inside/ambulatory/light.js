import {monumentLight} from './martin-light.js'

// V20. The original dark outer band was shared with the side of the
// choir. Keep light on the marble at the sill and the base of the lamp.
// The removable timber enclosure throws a broad shadow, not a dark square.
export function axialLight(key,floor){
  return choirEnd(key,floor)+monumentLight(key)
}
function choirEnd(key,floor){
  if(floor)return `
    float throughRaza=smoothstep(139.,145.,p.x)*(1.-smoothstep(5.5,8.,side));
    float chip=smoothstep(.026,.231,dot(outgoingLight,vec3(.2126,.7152,.0722)));
    float arabesque=smoothstep(.032,.135,outgoingLight.r-outgoingLight.b);
    outgoingLight*=mix(vec3(1.),vec3(.814,.815,.927)+vec3(2.437,2.144,1.961)*chip+
                            vec3(1.077,.87,.773)*arabesque,throughRaza);
    float baseShadow=1.-.632*smoothstep(148.91,149.811,p.x);
    float lampAO=exp(-9.63*length((p.xz-vec2(148.488,.015))*vec2(1.351,1.)));
    float boardAO=0.;
    if(p.x>146.&&side<6.53&&inChancel>.5){
      vec2 bound=abs(vec2(p.x-148.81,min(abs(side-2.52),abs(side-5.02))))-vec2(.64,.96);
      boardAO=exp(-4.97*length(max(bound,vec2(0.))));
      outgoingLight*=1.-.794*lampAO-.753*boardAO;
    }
    outgoingLight*=mix(1.,baseShadow,throughRaza);
  `
  if(key==='canopies')return `
    // The sloping marble and vertical face wash out near the two
    // floodlights. The underside of the ribbed capital stays in shade.
    float middle=smoothstep(5.96,6.746,side);
    float wash=exp(-.154*abs(p.y-22.2)-.733*abs(side-6.096));
    float spread=exp(-.215*abs(p.y-22.)-1.594*abs(side-8.54));
    vec3 N=normalize(inverseTransformDirection(normal,viewMatrix));
    float sculpt=clamp(.62-.25*N.x+.46*dot(N,vec3(0.,.85,-.61*sign(p.z))),.18,1.17);
    vec3 highlight=vec3(1.13,1.07,1.21)*(2.41*wash+.37*spread);
    vec3 bounce=vec3(.792,.591,.422)*(1.-middle*.611)*(.322+.684*sculpt);
    outgoingLight=outgoingLight*vec3(1.26,.951,.751)*(1.-.717*middle)
      +diffuseColor.rgb*(highlight*(.47+.53*sculpt)+bounce);
    outgoingLight*=vec3(.917,.839,.744)*(1.-.516*middle);
  `
  if(key==='jambLight')return `
    float spot=clamp(.54+.46*dot(normalize(inverseTransformDirection(normal,viewMatrix)),
      vec3(-.327,.502,-.782*sign(p.z))),0.,1.);
    outgoingLight*=vec3(.677,.467,.321)*(.461+1.01*spot);
    outgoingLight+=diffuseColor.rgb*vec3(.166,.131,.098)*spot*spot;
  `
  if(!['carlo','northAshlar','stone','oak','alloy','iron','apseTablets'].includes(key))return ''
  const axial=`
    float slopingBehindBust=smoothstep(4.293,4.65,p.y)*(1.-smoothstep(5.698,5.82,p.y));
    float underApse=smoothstep(146.88,147.98,p.x)*(1.-smoothstep(6.32,7.24,side))*
                       (1.-smoothstep(5.55,5.91,p.y))*(1.-.84*slopingBehindBust);
    float bounce=exp(-.231*pow(abs(p.y-2.016),2.));
    float pillarBase=1.-smoothstep(1.22,1.71,p.y);
    float poolLight=exp(-1.335*pow(abs(p.z-.061),2.)-.17*pow(abs(p.y-3.42),2.));
    float wingAO=exp(-3.6*max(0.,min(abs(side-2.49)-.87,abs(side-5.0)-.81))
                      -2.3*max(0.,p.y-2.775))*inChancel;
  `
  if(key==='carlo')return axial+`
    bool warmWood=side>1.53&&p.x<148.608;
    if(warmWood){
      outgoingLight=outgoingLight*vec3(1.111,1.482,1.638)+diffuseColor.rgb*vec3(.795,.918,.913)+vec3(.0123,.0097,.0086);
    }else{
      float metalDark=1.-smoothstep(.03,.141,diffuseColor.g);
      outgoingLight=outgoingLight*.724+diffuseColor.rgb*(.78+.27*poolLight)*vec3(.931,.821,.743);
      float arm=smoothstep(.59,.763,side)*(1.-smoothstep(1.093,1.247,side));
      float cape=smoothstep(2.235,2.882,p.y)*(1.-smoothstep(3.335,3.784,p.y))*arm;
      vec3 dimCloak=outgoingLight*(.675+.366*smoothstep(.217,.859,outgoingLight.g));
      outgoingLight=mix(outgoingLight,dimCloak*vec3(1.172,.961,.808),cape);
      float hollow=smoothstep(3.67,3.94,p.y)*(1.-smoothstep(.284,.49,side));
      outgoingLight*=vec3(1.+.317*poolLight,1.+.151*poolLight,1.)*(1.-.58*hollow);
      outgoingLight*=1.-.172*smoothstep(3.91,4.214,p.y);
      outgoingLight*=1.-.504*wingAO*smoothstep(149.,149.66,p.x);
      outgoingLight+=vec3(.0043,.0039,.0037)*metalDark;
    }
  `
  if(key==='stone')return axial+`
    float brightSill=smoothstep(4.4,4.67,p.y);
    float caseFoot=1.-smoothstep(.28,.67,p.y);
    vec3 limestone=diffuseColor.rgb*vec3(.875,.784,.677);
    vec3 marble=outgoingLight*(1.976+.43*bounce)+limestone*(.779+.552*pillarBase+1.512*brightSill);
    float albedo=.5+.5*smoothstep(.058,.43,diffuseColor.g);
    marble+=vec3(.066,.052,.042)*albedo+vec3(.191,.153,.119)*(brightSill+caseFoot*.77);
    float plinth=(1.-smoothstep(.36,1.537,side))*caseFoot;
    marble+=vec3(.354,.289,.231)*plinth;
    marble*=1.-.386*wingAO;
    outgoingLight=mix(outgoingLight,marble,underApse);
    float jamb=smoothstep(147.43,149.022,p.x)*smoothstep(4.22,4.621,side)
            *(1.-smoothstep(8.53,9.276,side))*smoothstep(5.617,6.662,p.y);
    vec3 N=normalize(inverseTransformDirection(normal,viewMatrix));
    float facing=clamp(.42-.36*N.x+.34*N.y-.3*N.z*sign(p.z),.12,1.);
    float lampEdge=exp(-.23*abs(p.y-23.14)-1.62*abs(side-6.14));
    vec3 cut=outgoingLight*vec3(1.43,1.13,.775)+diffuseColor.rgb*
       (.066+facing*(.42+1.86*lampEdge))*vec3(1.24,.969,.685);
    outgoingLight=mix(outgoingLight,cut,jamb);
  `
  if(key==='northAshlar'||key==='apseTablets')return axial+`
    float nearBevel=exp(-13.*abs(p.y-4.225));
    vec3 wallColour=outgoingLight*1.337+diffuseColor.rgb*vec3(.706,.658,.595);
    float brightFace=smoothstep(1.,1.8,p.y)*smoothstep(.064,.359,diffuseColor.g);
    wallColour*=.926+.19*bounce-.231*nearBevel-.524*wingAO+1.265*brightFace*(1.-wingAO);
    outgoingLight=mix(outgoingLight,wallColour,underApse);
  `
  if(key==='oak')return axial+`
    vec3 around=outgoingLight*vec3(1.37,1.43,1.63)+vec3(.009,.0065,.0056);
    float topRim=.5+.5*normalize(inverseTransformDirection(normal,viewMatrix)).y;
    around+=vec3(.149,.132,.114)*pow(topRim,6.)*smoothstep(2.45,2.67,p.y);
    vec2 inward=abs(vec2(p.x-148.908,min(abs(side-2.52),abs(side-5.01))));
    float nicheAO=(1.-smoothstep(.27,.449,inward.x))*(1.-smoothstep(.4,.565,inward.y));
    float frontLight=(1.-smoothstep(148.233,148.566,p.x))*.91+.09;
    float topFlat=float(p.z<-1.52&&p.z>-3.56&&p.y>2.757&&p.y<2.79);
    around*=vec3(.537,.632,.717)+frontLight*vec3(1.337,1.53,1.768);
    around+=vec3(.0086,.0053,.0037)*bounce*frontLight;
    around+=vec3(1.132,1.067,.939)*topFlat;
    outgoingLight=mix(outgoingLight,around*(1.-.87*nicheAO),underApse);
  `
  return axial+`
    outgoingLight=mix(outgoingLight,outgoingLight*1.414+vec3(.008,.0075,.0069),underApse);
  `
}
