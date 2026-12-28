import * as T from 'three'
import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import {occlusion} from '../../prague/vitus/occlusion.js'
import stream from './indirect.bin'

export function illuminate(group,maps,emitters){
  const bytes=unzlibSync(stream)
  const accepted=occlusion(group,bytes)
  group.userData.indirect=accepted
  group.userData.windows=emitters.length
  const night={value:0}
  let next=8
  for(const mesh of group.children){
    const g=mesh.geometry
    const name=mesh.material.name
    const plaster=name==='plaster',glass=name==='glass'||name==='acrylic'
    const c=g.attributes.color.array
    const a=g.attributes.position.array
    for(let j=0;j<c.length;j+=3){
      const occ=accepted?bytes[next]/128:1
      const access=accepted?bytes[next+1]/255:.14
      next+=2
      const x=a[j],y=a[j+1],z=a[j+2]
      const lower=y<.113
      const white=plaster&&c[j+1]>.368*occ
      const plasterRoom=.646+.216*T.MathUtils.smoothstep(y,2.,16.)+.696*access
      const contact=glass?1:plaster?(white?.282:.169):lower?.184:.667
      let gain=(contact/occ+1-contact)*(plaster?plasterRoom:.847+.276*access)
      if(!glass){
        if(x<7.068&&y<8.751)gain*=.778
        if(x<32&&Math.abs(z)<4.52&&y<1.352)gain*=.723
        if(x>32&&x<45&&y>17.029)gain*=1.136
        if(name==='high')gain*=1.18
        c[j]*=gain*(white?1.024:1)
        c[j+1]*=gain
        c[j+2]*=gain*(white?1.081:1.032)
      }
    }
    if(glass)continue
    const m=mesh.material
    const start='varying vec3 svPosition;\nvarying float svWindow;\nuniform float night;\n'
    m.customProgramCacheKey=()=> 'saviour-interior-'+name
    m.onBeforeCompile=shader=>{
      shader.uniforms.night=night
      shader.vertexShader='attribute float windowAccess;\n'+start+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nsvPosition=position; svWindow=windowAccess;')
      shader.fragmentShader=start+shader.fragmentShader
        .replace('#include <map_fragment>',plaster?
          'vec4 stone=diffuseColor;\n#include <map_fragment>\ndiffuseColor=mix(diffuseColor,stone,.61);':
          '#include <map_fragment>')
        .replace('#include <opaque_fragment>',`
        vec3 p=svPosition;
        float crossing=exp(-.011*(p.x-38.67)*(p.x-38.67));
        float highAltar=exp(-.023*(p.x-60.31)*(p.x-60.31));
        float choir=smoothstep(47.,58.,p.x);
        float depth=abs(p.z);
        float aisles=smoothstep(4.41,8.91,depth);
        float low=1.-smoothstep(1.69,12.41,p.y);
        float west=1.-smoothstep(1.,9.,p.x);
        float ray=.5+.5*cos((p.x+.23*p.z)*.979);
        float floorGlow=low*(.42*aisles+.26*crossing)*ray*ray;
        // In the sightline to the altar the drum is much brighter than
        // either barrel. The side returns of the stone piers are shaded.
        float pierHeight=1.-smoothstep(4.8,10.3,p.y);
        float drum=smoothstep(10.,18.,p.y);
        float pillar=smoothstep(2.21,4.69,depth)*(1.-smoothstep(6.48,7.39,depth));
        float westernPews=smoothstep(6.,9.,p.x)*(1.-smoothstep(30.,34.,p.x))
          *smoothstep(.946,1.133,depth)*(1.-smoothstep(.91,1.27,p.y));
        float shade=.573-.18*pierHeight+.453*crossing*(.474+.808*drum)
          +.219*aisles*ray*ray+.311*highAltar-.138*pillar;
        shade=mix(shade,.356,westernPews*(1.-aisles));
        shade*=1.-.238*west*(1.-drum);
        // Daylight entering through the octagon first reaches its
        // pendentives. The barrel vaults beyond receive a much smaller
        // solid angle and are shadowed by the rear edges of the arches.
        vec3 N=inverseTransformDirection(normal,viewMatrix);
        vec3 fromRing=vec3(38.52422,18.675,0.)-p;
        float range=dot(fromRing,fromRing);
        float flux=21.81/(21.81+range);
        float facing=clamp(dot(N,fromRing)*inversesqrt(range+.01),0.,1.);
        float clear=1.-smoothstep(4.71,5.76,max(abs(fromRing.x),depth));
        float above=smoothstep(17.52,19.16,p.y);
        // Test the sight line to the glazing centre against the actual
        // near rim of the next arch. The choir has a lower opening than
        // the nave. A broad source gives a penumbra at the turn of the rib.
        float axial=abs(fromRing.x);
        float distanceToArch=axial-4.684;
        float t=clamp(distanceToArch/max(.1,axial),0.,1.);
        float z=depth*(1.-t)/4.6846;
        float h=11.654+(p.x<38.524?5.736:4.906)*sqrt(max(0.,1.-z*z));
        float screen=smoothstep(-.82,.82,mix(p.y,23.312,t)-h)
          *smoothstep(0.,1.32,distanceToArch);
        float field=.139+.426*svWindow+.243*flux;
        field*=1.-screen*(p.x>38.524?.673:.261);
        float direct=clear*smoothstep(4.,12.,p.y)*(.365+.76*facing+.46*svWindow);
        direct*=.135+.865*smoothstep(-.82,.089,N.y+.46*facing);
        float portal=mix(field+direct,1.13+.41*svWindow,above*clear);
        // Limit the transfer to the plaster, stone and artwork on the
        // load-bearing piers and vaults. Preserve lamps and aisle lighting.
        float interior=${plaster||name==="lime"?"1.":"0."}*(1.-smoothstep(6.33,8.52,depth))*smoothstep(6.82,11.21,p.x)
          *(1.-smoothstep(56.41,60.63,p.x))*smoothstep(.43,1.781,p.y);
        float occlusion=mix(1.,clamp(portal,.064,1.398),interior);
        float indirect=interior*(1.-smoothstep(.2,.861,portal));
        vec3 reflectedPlaster=mix(vec3(1.),vec3(1.091,.95,.813),indirect);
        outgoingLight*=mix(shade*occlusion*reflectedPlaster,vec3(.81+.093*drum),night);
        vec3 V=normalize(cameraPosition-p);
        float polished=pow(max(0.,dot(N,normalize(V+vec3(.32,.66,.613)))),39.);
        float grazing=pow(clamp(1.-dot(V,N),0.,1.),3.);
        float reflected=westernPews*(1.-aisles)*(.022*grazing+.073*polished);
        reflected+=.027*polished*(1.-smoothstep(.002,.13,p.y));
        outgoingLight+=vec3(1.,.872,.68)*reflected*(1.-.638*night);
        outgoingLight+=diffuseColor.rgb*vec3(.271,.209,.127)*west*low;
        vec3 ambient=vec3(.187,.191,.211)*floorGlow;
        vec3 altar=vec3(1.,.71,.38)*(.562*highAltar+.106*choir);
        vec3 transept=vec3(1.,.698,.441)*(.251*crossing+.37*aisles*ray*ray);
        outgoingLight+=diffuseColor.rgb*mix(ambient,altar+transept,night);
        #include <opaque_fragment>`)
    }
  }
  const sky=new T.HemisphereLight(0xfffefe,0xe5dcd0,2.468)
  const day=new T.DirectionalLight(0xfffdfa,.791)
  day.position.set(2.844,10.274,6.677)
  group.add(sky,day)
  return (t,n)=>{
    night.value=n
    sky.intensity=2.468-1.521*n
    day.intensity=.791-.713*n
    maps.glass.color.setRGB(1.72-1.66*n,1.761-1.653*n,1.883-1.661*n)
    for(const key of ['plaster','wood','high','lime']){
      maps[key].color.setRGB(1-.113*n,1-.166*n,1-.293*n)
    }
  }
}
