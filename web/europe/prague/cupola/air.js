// Equirectangular directions in the calibrated cameras, in city axes.
// Film response has been removed from the measured RGB. See exposure.py.
// A window into a given day does not carry its exposure to the river.
import {Vector3} from 'three'
const sun=(x,y,z)=>new Vector3(x,y,z).normalize()
// id, sunlight, direct and diffuse intensity offsets, and fill.
// V72 uses the measured shadows of pole 180329. For the other clear
// views the almanac gives the first estimate. V25 follows the clock.
const air={
 crown185:[1,sun(.963734,.223739,-.145456),1.61,.37],
 crown72:[2,sun(.469826,.687286,.553987),1.88,.06],
 trinity149:[3,null,1.17,-.03],
 crown25:[4,sun(-.169924,.312512,.934592),1.68,-.17],
 crown10:[5,sun(-.494084,.712611,.498064),-1.9,.69],
 crown157:[6,sun(.047595,.799996,.598114),1.45,.081],
 ridge88:[7,sun(-.698146,.301382,.649431),.47,.164],
 // 30 Apr 2017, 15:47:27 CEST. Westering sun over the ridge.
 roof29:[8,sun(-.647117,.654874,.390359),1.07,-.64],
 // Metadata times interpreted as local summer time. Diffuse daylight on
 // Mostecká, 17 Aug 2019, 15:08. Broken clouds on 20 July 2016, 14:35.
 roof19:[9,sun(-.491904,.716244,.495000),-1.99,.54],
 roof16:[10,sun(-.344105,.827709,.443271),.92,-.34],
 // 8 Oct 2016 13:44 and 16 Sep 2012 17:29. EXIF interpreted as CEST.
 // The first frame is overcast, the other looks into reflected western light.
 e2:[11,sun(-.236744,.519929,.820747),-2.46,.824],
 u0:[12,sun(-.928576,.256504,.268240),1.152,.134]
}
export function plateSun(camera,day,dir,settings){
  const key=camera.userData.calendar
  const row=air[key]
  const p=camera.position
  let f=0
  if(row){
    const tower=row[0]>=8&&row[0]<=10
    const range=tower?Math.hypot(p.x+337.011,p.z+92.804,p.y-35.555):Math.hypot(p.x+581,p.z+167,Math.max(0,p.y-54))
    const k=row[0]===9?178:tower?39:row[0]===7?651:row[0]===5?276:row[0]===4?209:row[0]===6?172:116
    const u=Math.min(1,Math.max(0,(range-k)/(tower?107:152)))
    f=day*(1-u*u*(3-2*u))
    if(f&&row[1])dir.lerp(row[1],f).normalize()
  }
  // x indexes the sky, y fades it out, z and w adjust local lighting.
  if(f)settings.set(row[0],f,row[2]*f,row[3]*f)
  else settings.set(0,0,0,0)
  camera.userData.plateLight=settings
}

export const plateSky=`
  if(plateLight.y>0.){
    float k=plateLight.x;
    float h=1.-clamp(v.y,0.,1.);
    float a=h*h;
    vec3 noon=col;
    if(k==1.){
      // Polarised cyan backdrop at 07:15. The red channel is clipped.
      noon=max(vec3(.003,.066,.218),vec3(.003,.047,.273)+a*vec3(.019,.574,.840)-v.x*vec3(.0,.132,.211));
    }else if(k==2.){
      noon=vec3(.0388,.1391,.4425)+a*vec3(.1505,.385,.5464)+v.x*vec3(.0039,.0186,.057);
    }else if(k==3.){
      noon=max(vec3(.003,.026,.11),vec3(.0273,.0946,.2713)+a*vec3(.0518,.2117,.4261)+v.x*vec3(.0426,.1357,.2905));
    }else if(k==4.){
      noon=vec3(.11,.203,.499)+a*vec3(.091,.145,.181)+cloud*.109;
    }else if(k==5.){
      vec3 base=mix(vec3(.445,.51,.716),vec3(.619,.696,.968),smoothstep(.165,.316,v.y));
      noon=base+clamp(cloud-.451,vec3(-.33),vec3(.53))*.285;
      noon+=vec3(.412,.373,.259)*(1.-smoothstep(.06,.151,v.y));
    }else if(k==6.){
      noon=vec3(.009,.024,.059)+a*a*vec3(.106,.286,.567);
      float cloudiness=smoothstep(.38,.865,cloud.g)*smoothstep(.55,.82,h);
      noon=mix(noon,cloud*vec3(.91,.976,1.026),cloudiness);
    }
    if(k==9.||k==10.){
      // Portrait and rectilinear wide-angle views share a world-angle
      // grid, with independent angular bounds and illumination.
      vec2 dir=vec2(atan(-v.z,-v.x),asin(clamp(v.y,-1.,1.)));
      vec2 cell=k==9.?(dir-vec2(-.12,.026))/vec2(.66,.418):
                      (dir-vec2(-.13,.025))/vec2(1.74,.606);
      vec4 sampleLight=texture2D(westSky,cell);
      vec2 edge=min(cell,1.-cell);
      float confidence=sampleLight.a*smoothstep(.004,.044,edge.x)*smoothstep(.001,.08,edge.y);
      vec3 level=sampleLight.rgb*.976;
      vec3 shoulder=max(vec3(0.),level-.69);
      level=min(vec3(.69),level)-.42*log(max(vec3(.065),1.-shoulder/.31));
      vec3 field=col;
      if(k==9.){
        field=mix(vec3(.791,.765,.746),vec3(.552,.598,.741),smoothstep(.03,.237,v.y));
        field+=.131*clamp(cloud-.459,vec3(-.33),vec3(.61));
      }
      col=mix(col,mix(field,level,confidence),plateLight.y);
    }
    if(k==8.){
      // V29 is used to measure light, with every building, bird and
      // tree excluded. Rotate and look up without moving this field.
      vec2 angle=vec2(atan(-v.z,-v.x),asin(clamp(v.y,-1.,1.)));
      vec2 cell=(angle-vec2(-.258,.048))/vec2(1.44,.288);
      vec4 sky=texture2D(westSky,cell);
      vec2 incident=min(cell,1.-cell);
      float known=sky.a*smoothstep(0.,.014,incident.x)*smoothstep(0.,.082,incident.y);
      vec3 base=mix(vec3(.49,.557,.621),vec3(.682,.77,.838),smoothstep(.045,.296,v.y));
      base+=clamp(cloud-.446,vec3(-.28),vec3(.62))*.192;
      vec3 level=sky.rgb*1.027;
      vec3 recovery=max(vec3(0.),level-.69);
      level=min(vec3(.69),level)-.42*log(max(vec3(.071),1.-recovery/.31));
      level=mix(vec3(dot(level,vec3(.213,.715,.072))),level,.909);
      vec3 view=mix(col,mix(base,level,known),
          smoothstep(-.39,-.258,angle.x)*(1.-smoothstep(1.19,1.32,angle.x))*(1.-smoothstep(.327,.45,angle.y)));
      col=mix(col,view,plateLight.y);
    }
    if(k==11.||k==12.){
      // Channel medians in the visible sky opening. No recorded
      // silhouettes or clouds are pasted over the live street.
      float glow=smoothstep(.14,.53,v.y);
      vec3 diffuse=vec3(1.36,1.368,1.404)+.118*glow;
      vec3 late=mix(vec3(.382,.797,1.653),vec3(.434,.813,1.719),glow);
      late+=vec3(.248,.18,.033)*smoothstep(.47,.82,v.z);
      vec3 sky=(k==11.?diffuse:late)+clamp(cloud-.449,vec3(-.31),vec3(.43))*(k==11.?.078:.143);
      sky=mix(horizon,sky,smoothstep(.022,.147,v.y));
      col=mix(col,sky,plateLight.y);
    }
    if(k<=6.){
      noon=mix(horizon,noon,smoothstep(-.016,.095,v.y));
      noon+=vec3(1.,.854,.688)*(.294*pow(sun,12.)+.993*pow(sun,164.)+1.35*pow(sun,2900.));
      col=mix(col,noon,plateLight.y);
    }
  }
`
