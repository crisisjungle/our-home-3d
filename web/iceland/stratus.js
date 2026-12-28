// Effective extinction from two oblique passes during the same dusk.
// The moving volume is sampled in kilometres. Its two stored quantities
// are optical thickness and scattered sunlight, never screen colours.
import * as T from 'three'
import {inflateMap} from './decode.js'
import data from './stratus.json'

const {nx,ny,bounds,az,el}=data,nz=22
export function cloudBank(){
  const controls=inflateMap(data.optics)
  if(controls.length!==nx*ny*2)throw Error('Invalid stratus field')
  const values=new Uint8Array(nx*ny*nz*2)
  const step=(bounds[1]-bounds[0])/nz
  const profile=new Float32Array(nz)
  for(let j=0;j<ny;j++){
    const elevation=el[0]+(el[1]-el[0])*(j+.5)/ny
    const angle=Math.max(.009,Math.sin(elevation*Math.PI/180))
    const peak=.688+.266*T.MathUtils.smoothstep(elevation,1,14)
    const width=.056+.046*T.MathUtils.smoothstep(elevation,3,17)
    for(let i=0;i<nx;i++){
      const o=i+nx*j,depth=controls[2*o]*4.65/255
      const sun=controls[2*o+1]/255
      const centre=peak+.017*Math.sin(i*.138+j*.272)-.029*Math.sin(i*.071-j*.112)-.019*Math.min(2.,depth)
      const sigma=width*(1.+.074*depth)
      let weight=0
      for(let k=0;k<nz;k++){
        const h=(bounds[0]+(k+.5)*step-centre)/sigma
        // Taller sunlit lobes and a sharper rain-dark underside.
        weight+=profile[k]=Math.exp(-h*h*(h<0?.718:.376))
      }
      const gain=depth*angle/(weight*step)
      for(let k=0;k<nz;k++){
        const at=(k*nx*ny+o)*2
        const extinction=Math.min(1,Math.sqrt(profile[k]*gain/9))
        values[at]=Math.round(255*extinction)
        values[at+1]=Math.round(255*extinction*sun)
      }
    }
  }
  const field=new T.Data3DTexture(values,nx,ny,nz)
  field.format=T.RGFormat
  field.minFilter=field.magFilter=T.LinearFilter
  field.needsUpdate=true
  return field
}

export const stratus=`
// Orthogonal components are east, north, up. Advect the bank at the
// apparent velocity of the low cloud near the start of the flight,
// following a slow arc to keep a long visit within the surveyed sector.
uniform highp sampler3D duskBank;
vec3 autumnColumn(vec3 baseSky,vec3 look){
  vec3 ray=vec3(-look.x,look.z,look.y);
  float dt=seconds-15.5;
  vec3 origin=.001*vec3(-cameraPosition.x,cameraPosition.z,cameraPosition.y);
  vec2 travel=vec2(.006,.004)*138.*sin(dt/138.)+vec2(-.004,.006)*39.*(1.-cos(dt/138.));
  origin.xy+=travel-vec2(.0,.248);
  float elevation=ray.z;
  float zenith=1.-smoothstep(.337,.491,elevation);
  float range=smoothstep(.141,.356,ray.y);
  float limit=zenith*smoothstep(.003,.032,elevation)*range;
  limit*=1.-smoothstep(.315,.882,origin.z);
  if(limit<=.0001)return baseSky;

  float stepZ=(${bounds[1]}-${bounds[0]})/18.;
  float ds=stepZ/elevation;
  float begin=(${bounds[0]}-origin.z)/elevation;
  float pivot=clamp((.882-origin.z)/elevation,begin,begin+ds*17.);
  vec3 middle=origin+ray*pivot;
  vec2 direction=vec2(atan(middle.x,middle.y),atan(middle.z-.091,length(middle.xy)))*57.29578;
  // The final illuminated edge twists away from the prevailing wind.
  // Vary the edge with height so turning towards the sunset does not
  // reveal the end of the measured sector as one vertical boundary.
  float sunset=direction.x+.583*(direction.y-9.)+4.75*sin(.43*direction.y+dt*.015);
  float margin=smoothstep(-48.,-14.,sunset)*(1.-smoothstep(51.,72.,direction.x));
  margin*=1.-smoothstep(19.,26.7,direction.y);
  limit*=margin;
  if(limit<=.001)return baseSky;

  vec3 wind=vec3(.00029,-.00052,.00046)*dt;
  // Curl from the direction of the advected scatterer. A ground-plane
  // texture would stretch into straight horizontal stripes near the rim.
  vec3 parcel=normalize(vec3(middle.xy,middle.z-.091));
  parcel.z*=1.18;
  vec4 broad=textureLod(cloudNoise,parcel*.533+wind,0.)-.5;
  vec4 small=textureLod(cloudNoise,parcel*1.427+.046*broad.xyz-.7*wind,0.)-.5;
  vec4 fine=textureLod(cloudNoise,parcel*3.86+.031*small.xyz+.46*wind,0.)-.5;
  vec4 wisp=textureLod(cloudNoise,parcel*9.42+.013*fine.xyz-.38*wind,0.)-.5;
  float ragged=clamp(length(middle.xy)*.15,.68,1.38);
  vec3 tear=(.046*broad.xyz+.051*small.xyz+.018*fine.xyz+.012*wisp.xyz)*ragged;
  tear.z*=.84;
  vec3 q=origin+ray*(begin+.5*ds);
  float solar=0.,transmission=1.;
  float edge=.089*broad.w+.057*small.w+.036*fine.w+.022*wisp.w;
  for(int j=0;j<18;j++){
    vec3 here=q+tear;
    float rad=length(here.xy);
    vec2 phi=vec2(atan(here.x,here.y),atan(here.z-.091,rad))*57.29578;
    vec2 uv=(phi-vec2(${az[0]}.0,${el[0]}.0))/vec2(${az[1]-az[0]}.0,${el[1]-el[0]}.0);
    float height=(q.z-${bounds[0]})/(${bounds[1]}-${bounds[0]});
    vec2 f=textureLod(duskBank,vec3(uv,height),0.).rg;
    if(f.r>.0001){
      float density=9.*f.r*f.r*clamp(1.-2.09*edge,.69,1.38);
      float opacity=1.-exp(-ds*density);
      float sun=1.45714*f.g/f.r-.2;
      solar+=transmission*opacity*(sun+.58*edge);
      transmission*=1.-opacity;
    }
    q+=ray*ds;
  }
  vec3 sky=mix(vec3(.033,.077,.154),vec3(.504,.751,.863),transmission);
  sky+=max(-.094,solar)*vec3(.253,.072,-.009);
  float sidelit=pow(max(.0,dot(look,sunDir)),21.);
  sky+=vec3(.124,.057,.026)*sidelit*(.52+transmission+.61*edge);
  float opening=smoothstep(.031,.146,elevation);
  float left=1.-smoothstep(7.,24.,direction.x);
  float outer=left*(1.-smoothstep(.188,.329,elevation));
  float rim=exp(-sq((direction.y-1.21)/.51));
  sky+=vec3(.168,.121,-.01)*rim*left;
  sky+=vec3(-.013,.006,.027)*outer*(.57+.43*opening);
  sky+=vec3(.013,.028,.034)*(1.-left)*opening;
  // Shield the high wisps from direct light. A narrow opening over
  // the fjord lights the edge of the cloud bank from behind.
  float window=exp(-sq((direction.y-8.15)/3.37))*smoothstep(28.,47.,direction.x);
  sky+=window*vec3(.031,.059,.066);
  // A second band catches grazing light just past the right shoulder.
  float copper=exp(-sq((direction.y-10.46+.84*small.z+.54*fine.x)/1.47)-
                    sq((direction.x-27.8)/7.52));
  sky+=vec3(.063,.025,-.009)*copper*(.39+.73*transmission+.26*solar);
  float shade=exp(-sq((direction.y-7.6)/2.73))*left;
  sky+=vec3(.002,.004,.007)*shade;
  float broken=exp(-sq((direction.y-5.57)/.68))*smoothstep(25.,54.,direction.x);
  sky+=vec3(.052,.011,.014)*broken*max(0.,small.x+fine.w+solar-.45);
  sky+=vec3(.821,.979,.964)*edge*(.179+.416*transmission);
  return mix(baseSky,max(vec3(.007),sky),limit);
}
`
