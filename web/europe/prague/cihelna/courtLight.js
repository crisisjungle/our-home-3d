import * as T from 'three'
import {axes} from './skin.js'
import {parkBulbs} from './parkFurniture.js'
import {bulbs} from './yardGarden.js'
import {eagleLight} from './eagle.js'
import {faces} from './corner.js'
import {lightPole} from './museum.js'

const swanLight=faces[1](13.968,9.45,.219)

// Wall lanterns, the freestanding lantern and window spill on the paving.
// Only apply the warm evening to the yard, never the river side of the roof.
export function courtLight(kind){
  const reflected=['sett','dress','render','joinery','still','bronze'].includes(kind)
  const points=bulbs.map(p=>'vec3('+p.map(x=>x.toFixed(4)).join(',')+')')
  return `
    if(quay.z<-251. && quay.x> -82.3){
      float warm=${parkBulbs.map(([x,,z])=>'pool(vec3('+x.toFixed(2)+',4.7,'+z.toFixed(2)+'),vec3(4.97,5.48,4.97))').join('+')};
      float amber=warm+pool(vec3(-53.2,6.62,-288.04),vec3(5.,4.6,6.));
      float lanterns=courtSky.x;
      day+=${kind==='parkPaving'?'day':'source'}*amber*lanterns*vec3(.721,.246,.047);
      ${kind==='lamp'?'day=mix(day,vec3(3.49,1.437,.241),lanterns);':''}
      lit+=${kind==='parkPaving'?'day':'source'}*amber*vec3(.831,.348,.048);
      ${kind==='lamp'?'lit=vec3(2.32,.927,.126);':''}
    }
    vec2 offsetCourt=quay.xz-vec2(-70.7,-173.5);
    vec2 plane=vec2(dot(offsetCourt,vec2(-.772091,.635512)),dot(offsetCourt,vec2(-.635512,-.772091)));
    if(plane.y> -4. && plane.x> -17. && plane.x<38. && quay.y<20.8){
      float courtyard=smoothstep(-4.,-.5,plane.y)*max(smoothstep(-9.,-3.,plane.x),smoothstep(-16.,-11.,plane.x)*(1.-smoothstep(-82.,-77.,quay.x)));
      float eve=courtSky.x;
      float reach=smoothstep(5.63,6.913,quay.y)*(1.-smoothstep(10.,11.82,quay.y));
      float foot=smoothstep(3.12,4.83,quay.y)*(1.-smoothstep(7.35,9.81,quay.y));
      float pier=pool(vec3(-84.65,7.84,-175.75),vec3(7.37,3.54,7.37));
      float spotA=pool(vec3(-72.951,8.77,-172.025),vec3(2.431,2.563,2.634));
      float spotB=pool(vec3(-82.238,8.77,-164.381),vec3(2.414,2.518,2.632));
      float sconces=(spotA+spotB)*reach;
      float window=exp(-.99*abs(plane.y-1.297))*exp(-.306*abs(plane.x-6.63))*reach;
      float warmStep=pool(vec3(-87.,8.2,-165.),vec3(6.,2.91,5.31));
      float square=pool(vec3(-90.3,6.91,-178.83),vec3(8.3,3.11,8.23));
      float returnWall=pool(vec3(-95.,6.67,-162.),vec3(6.1,3.84,5.11));
      float left=pool(vec3(-78.5,7.481,-181.4),vec3(5.41,3.68,6.2));
      float entry=pool(vec3(-99.,7.12,-175.3),vec3(5.2,3.61,5.9));
      float lamps=.982*pier+1.69*sconces+.493*window+.345*warmStep+.495*square+.69*returnWall+.57*left+.731*entry;
      float nearL=pool(${points[0]},vec3(3.57,4.22,3.72));
      float highL=pool(${points[1]},vec3(4.58,4.81,4.29));
      float gardenL=pool(${points[2]},vec3(4.12,4.15,4.61));
      float stepsL=pool(${points[3]},vec3(3.4,3.9,3.8));
      float barL=pool(${points[4]},vec3(3.03,3.11,2.78));
      float closeL=pool(${points[4]},vec3(1.096,1.146,1.131));
      float doorL=pool(vec3(-96.56,8.29,-185.61),vec3(4.61,2.94,4.626));
      float laneL=pool(vec3(-90.46,8.76,-196.14),vec3(4.03,3.76,6.814));
      float lamps2=nearL*.767+highL*1.54+gardenL*2.911+stepsL*.569+barL*1.742+closeL*3.243+doorL*.728+laneL*.459;
      vec3 illum=vec3(.923,.356,.051)*lamps*(.397+.603*foot)+vec3(1.,.428,.077)*lamps2;
      illum+=vec3(.18,.125,.135)*smoothstep(3.,9.,plane.y)*max(0.,1.-abs(quay.y-9.6)*.064);

      vec3 frost=vec3(.012,.015,.026)*(.739+.261*wall);
      vec3 diffuse=${reflected?'day/(.714+1.149*sunlight)':'source'};
      vec3 glowing=diffuse*(illum+frost)+vec3(.00139,.00111,.00247);
      vec3 copper=day*vec3(.896,.726,.649)+diffuse*vec3(.526,.187,.041)*(sconces*.88+window*.313+left*.254);
      ${kind==='courtPane'?`
        float attic=smoothstep(9.961,10.278,quay.y);
        vec2 unit=fract(vec2((plane.x+.096)*1.714,(quay.y-.269)*1.875));
        float curtain=.66+.34*cos(unit.x*12.61);
        copper=mix(copper*.472,vec3(.803,.251,.024)*curtain+day*.29,attic);
        glowing=source*(.332+.45*curtain)+vec3(.019,.009,.004);
        float shop=step(quay.x,-86.)*step(quay.z,-180.);
        glowing*=1.-.767*attic*(1.-shop);
        glowing+=reflected*(.051+.055*lamps2);
        glowing+=vec3(.711,.226,.031)*smoothstep(.301,.71,source.r)*shop;
      `:''}
      ${kind==='lamp'?`
        glowing=source.r>.694?vec3(3.97,2.21,.826):lit;
        copper=vec3(.043,.039,.036);
        glowing*=1.-.987*eve;
      `:''}
      ${kind==='tile'?`
        copper=day*vec3(.794,.628,.704)+vec3(.039,.008,.007)*reach;
        glowing*=.67;
      `:''}
      ${kind==='still'?`
        vec2 water=quay.xz;
        float ripple=grain(water*vec2(97.,28.)+vec2(.832,-.33)*courtSky.y);
        vec3 refl=reflect(normalize(quay-cameraPosition),vec3(0.,1.,0.));
        vec3 dir=normalize(vec3(-84.651,10.49,-175.749)-quay);
        float width=pow(max(0.,dot(refl,dir)),52.);
        copper=day*vec3(.12,.286,.661)+vec3(.98,.431,.031)*width*pow(ripple,2.177);
        glowing=vec3(.018,.011,.009)+vec3(2.854,.919,.153)*width*pow(ripple,4.);
      `:''}
      ${kind==='sett'?`
        float bands=abs(sin(1.617*plane.x+1.243*plane.y-.147));
        float shaft=(1.-smoothstep(.221,.566,bands))*exp(-.055*(plane.x-6.)*(plane.x-6.)-.149*(plane.y-8.8)*(plane.y-8.8));
        copper+=vec3(.462,.228,.056)*shaft;
        copper+=vec3(.026,.006,.001)*pow(grain(quay.xz*6.31),3.);
      `:''}
      float fade=courtyard;
      day=mix(day,copper,fade*eve);
      lit=mix(lit,glowing,fade);
    }
    if(quay.x> -104.75&&quay.x< -95.62&&quay.z< -206.81&&quay.z> -256.63&&quay.y<14.84){
      vec2 swan=quay.xz-vec2(-103.4367,-206.9939);
      float bay=dot(swan,vec2(.0275685,-.99961992));
      float streetWall=dot(swan,vec2(.99961992,.0275685))+.378;
      vec3 lamp=quay.z> -233.?vec3(${swanLight.map(x=>x.toFixed(4)).join(',')}):vec3(${eagleLight.map(x=>x.toFixed(4)).join(',')});
      float bracket=pool(lamp,vec3(1.317,1.14,1.23));
      float door=pool(lamp-vec3(-.23,2.63,0.),vec3(1.712,2.57,2.113));
      float pub=pool(vec3(-102.241,7.01,-230.71),vec3(2.14,2.517,2.268));
      float sway=pool(vec3(-103.178,9.03,-211.242),vec3(2.22,1.136,2.027));
      float signA=pool(vec3(-102.822,8.785,-227.672),vec3(.417,.794,.874));
      float signB=pool(vec3(-102.506,8.787,-235.818),vec3(.456,.581,.713));
      float spill=.697*bracket+.327*door+.866*pub+.24*sway+.543*signA+.113*signB;
      ${kind==='surface'?`
        if(abs(streetWall)<.01){
          // Scored joints terminate in the reveals on either side of the openings.
          vec2 tile=vec2((bay-.362)/.963,(quay.y-8.094)/.356);
          tile.x+=.5*mod(floor(tile.y),2.);
          vec2 edge=.5-abs(fract(tile)-.5);
          vec2 joint=1.-smoothstep(vec2(.002),vec2(.008,.024)+min(fwidth(tile)*.614,.22),edge);
          float line=max(.83*joint.x,joint.y);
          float grout=step(8.094,quay.y)*step(quay.y,11.317)*line*(1.-smoothstep(.12,.51,fwidth(tile.y)));
          vec3 plaster=vec3(.64,.659,.723)*(1.-grout*.363);
          day*=plaster;
          lit*=plaster;
        }
      `:''}
      vec3 amber=source*vec3(.984,.337,.054)*spill;
      day=mix(day,day*vec3(.762,.79,.864)+amber*.497,courtSky.x);
      lit+=amber;
      ${kind==='courtPane'?`
        if(source.r>.69){
          float light=exp(-4.7*abs(quay.y-9.533));
          vec3 inner=vec3(1.362,.537,.036)*(.193+light);
          day=mix(day,.614*day+inner,courtSky.x);
          lit+=inner;
        }
      `:''}
      ${kind==='lamp'?`
        vec3 sight=normalize(cameraPosition-quay);
        float dist=length(cross(sight,lamp-quay));
        float vertical=quay.y-lamp.y;
        float hot=exp(-27.*dist*dist-5.*(vertical-.13)*(vertical-.13));
        float wick=.53+.47*cos(12.*vertical-2.);
        vec3 light=vec3(1.237,.229,.026)*(.77+.71*wick)+vec3(2.046,.815,.024)*hot;
        bool board=quay.z< -225.&&quay.z> -237.;
        if(board)light=quay.z< -232.?vec3(.36,.268,.168):vec3(1.923,1.226,.537);
        lit=light;
        day=mix(day,light,courtSky.x);
      `:''}
    }
  `
}
export function lanternFlare(state,hour){
  const g=new T.BufferGeometry()
  const lamps=[[lightPole[0],10.449,lightPole[2]],
    axes.Q2(2.675,9.106,.292),axes.Q2(14.704,9.106,.292),...bulbs,swanLight,eagleLight,...parkBulbs]
  g.setAttribute('position',new T.Float32BufferAttribute(lamps.flat(),3))
  g.setAttribute('extent',new T.Float32BufferAttribute([4.107,2.668,2.678,3.927,3.738,4.16,3.431,4.137,2.964,2.771,...parkBulbs.map(()=>3.72)],1))
  const height={value:720}
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{height,night:state.night,courtSky:hour},
    vertexShader:`
      uniform float height,night;
      uniform vec2 courtSky;
      attribute float extent;
      varying float power;
      void main(){
        vec4 a=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*a;
        float street=step(position.z,-216.);
        power=clamp(night+(.7*street-.15+.73*step(position.z,-253.))*courtSky.x,0.,1.)*(1.-smoothstep(43.,65.,-a.z));
        gl_PointSize=clamp(.5*height*projectionMatrix[1][1]*extent/max(.13,-a.z),1.,227.);
      }
    `,
    fragmentShader:`
      varying float power;
      void main(){
        vec2 q=gl_PointCoord*2.-1.;
        float s=dot(q,q);
        float ray=abs(sin(4.*atan(q.y+.0001,q.x)+.712))*sqrt(s);
        float star=exp(-ray*26.-s*4.46);
        float haze=exp(-s*7.17);
        float a=.293*star+.184*haze+1.166*exp(-s*92.);
        gl_FragColor=vec4(1.,.341,.025,a*power);
      }
    `
  })
  const glow=new T.Points(g,mat)
  glow.name='Cihelná · lucerny'
  const vp=new T.Vector4()
  glow.onBeforeRender=renderer=>{renderer.getCurrentViewport(vp);height.value=vp.w}
  return glow
}
