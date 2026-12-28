// The municipality's integrated mesh is already photographed in sunlight.
// Preserve that illumination, blending the live light only in part, and
// use the host scene's fog, shadow maps and colour management.
import * as THREE from 'three'
import {parkCut} from './cihelna/parkGround.js'
import {courtCut} from './cihelna/court.js'
import {quayCut} from './cihelna/quay.js'
import { stoneMap, applyStone } from './masonry.js'
import { gableSurface } from './gables.js'

const pair = (x,y) => 'vec2(' + x.toFixed(4) + ', ' + y.toFixed(4) + ')'

function mapShader(atlas, ground) {
  const [details, width, height] = atlas.details
  const lod = details.map(([x, z, w, h, u, v], i) => {
    const check = 'all(lessThan(abs(P - ' + pair(x + w / 2, z + h / 2) + '), ' + pair(w / 2 - .8, h / 2 - .8) + '))'
    const uv = '(P - ' + pair(x - u / 10, z - v / 10) + ') / pitch'
    return (i ? 'else ' : '') + 'if (' + check + ') c = textureGrad(fineMap,' + uv + ', dx / pitch, dz / pitch).rgb;'
  }).join('\n')
  const tiles = atlas.tiles.map(([x, z, pitch, w, h], i) =>
    'textureGrad(cityMap' + i + ', (P - ' + pair(x,z) + ') / size, dx / size, dz / size).rgb')
  const [,,step,w,h] = atlas.tiles[0]
  const center = atlas.tiles.length / 2
  const choose = row => center === 3
    ? `if (P.x < -427.5) c = ${tiles[row]};
       else if (P.x < 427.5) c = ${tiles[row + 1]};
       else c = ${tiles[row + 2]};`
    : `if (P.x < 0.) c = ${tiles[row]};
       else c = ${tiles[row + 1]};`
  const focus = (atlas.focus || []).map(([x,z,p,w,h],i) => {
    const extent = pair(p*w,p*h)
    return `{
      vec2 from = P - ${pair(x,z)};
      vec2 border = min(from,${extent} - from);
      float edgeFalloff = min(border.x,border.y);
      if (edgeFalloff>0.) {
        vec3 detail = textureGrad(focus${i},from / ${extent},dx / ${extent},dz / ${extent}).rgb;
        c = mix(c,detail,smoothstep(0.,6.,edgeFalloff));
      }
    }`
  }).join('\n')
  return `
    vec2 P = praguePosition.xz;
    vec2 size = ${pair(w * step, h * step)};
    vec2 dx = dFdx(P), dz = dFdy(P);
    vec3 c;
    if (P.y < 0.) { ${choose(0)} }
    else { ${choose(center)} }
    ${focus}
    vec2 pitch = ${pair(width / 10,height / 10)};
    ${lod}
    ${ground ? `
      vec2 gradA=dFdx(pragueCliffUv), gradB=dFdy(pragueCliffUv);
      ${quayCut()}
      ${courtCut()}
      ${parkCut()}
      // The upper terrace, sunken court and museum steps have surveyed
      // levels of their own. The coarse terrain bridged the gap.
      if (abs(P.x-172.)<16. && abs(P.y-12.)<8.) {
        vec2 c0=mat2(24.,-6.5,6.5,24.)*(P-vec2(160.,5.9))/length(vec2(24.,6.5));
        float c1=c0.y+.44275;
        if(c0.x>-.174 && c0.x<23.941 && c1>-.03 && c1<4.951-.0254*c0.x) discard;
        if(c0.x>24.429 && c0.x<27.463 && c1>.002 && c1<5.177) discard;
      }
      if (pragueCliffUv.x>0.) c = textureGrad(quayMap,pragueCliffUv,gradA,gradB).rgb;
      if (!pragueOriginal) {
        float f = texture2D(replacement, P / vec2(2560.,1600.)+.5).r;
        if (f>.001) {
          // 10 m square of exposed stone from Staroměstské náměstí.
          vec2 patchPoint = vec2(673.,-113.) + abs(mod(P,20.)-10.);
          vec3 stone = textureGrad(fineMap,(patchPoint - ${pair(555,-323)}) / pitch, dx / pitch, dz / pitch).rgb;
          c = mix(c, stone, f);
        }
      }
    ` : ''}
    // Daytime Prague roofs under warm sunlight tend to be clipped in the
    // aerial exposure. Protect white walls while restoring red tile contrast.
    float tile = smoothstep(.067,.27,c.r-c.g)*smoothstep(.03,.14,c.g-c.b);
    c*=mix(vec3(1.),vec3(.88,.67,.68),tile);
    diffuseColor.rgb *= c;
  `
}

export async function loadPhotos(images) {
  const loader = new THREE.TextureLoader()
  const list = await Promise.all(Object.entries(images).map(async ([key,url]) => {
    const texture = await loader.loadAsync(url)
    texture.flipY = false
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = key === 'horizon' ? 2 : 6
    if (['cobbles','parapet','pierStone','hood','timber','column','span'].includes(key)) {
      texture.wrapS = texture.wrapT = THREE.MirroredRepeatWrapping
      texture.anisotropy = 12
      if (key === 'cobbles') {
        texture.wrapT = THREE.RepeatWrapping
        texture.anisotropy = 16
      }
    }
    texture.name = 'Prague · ' + key
    return [key, texture]
  }))
  return Object.fromEntries(list)
}

// In the exposed western telephoto lenses only, compensate the
// blue-grey shadows of the midday survey. Weight walls towards
// the low afternoon light and leave the foreground close-ups alone.
const hillLight=`
  vec3 raking=ridgeWeather;
  float val=dot(raking,vec3(1.));
  if(val>.001){
    float d=distance(cameraPosition,praguePosition);
    float facing=max(0.,-inverseTransformDirection(normal,viewMatrix).x);
    float lift=smoothstep(365.,817.,d);
    vec3 tintHill=raking.x*vec3(1.083,.547,.242)+raking.y*vec3(1.06,.521,.194)+raking.z*vec3(.559,.352,.079);
    float s=.61+.39*facing;
    vec3 shade=vec3(.024,.008,.002)*val;
    outgoingLight+=lift*(min(outgoingLight,vec3(.527))*tintHill*s+shade);
  }
`

// In blue hour the quay is in deep shade. The exterior lamps expose
// parts of the castle. Model their spill in the measured world frame.
const bankGrade=`
  if(terraceExposure>0.){
    float pier=step(-311.,praguePosition.x)*step(praguePosition.x,145.)*
      (1.-smoothstep(11.,22.,abs(praguePosition.z-.21*praguePosition.x-2.)));
    vec3 backlit=vec3(.001,.006,.019)+outgoingLight*vec3(.139,.201,.321);
    outgoingLight=mix(outgoingLight,backlit,pier*terraceExposure);
  }
  if(bankLight.x>0.){
    vec3 at=praguePosition;
    vec3 dusk=outgoingLight;
    vec3 base=diffuseColor.rgb;
    float endOfDay=bankLight.y;
    float roof=abs(inverseTransformDirection(normal,viewMatrix).y);
    float nightfall=1.-endOfDay;
    vec3 reflected=vec3(.005,.004,.004)+vec3(.004,.006,.018)*nightfall;
    vec3 unlit=base*reflected+.0017;
    float bank=1.-smoothstep(23.,66.,at.y);
    dusk=mix(dusk,unlit*.82,bank);
    // River end of Cihelná. Two different pools of artificial light.
    float terrace=spotP(vec2(-76.,-154.),vec2(11.2,9.));
    float r=spotP(vec2(-53.,-187.),vec2(3.5,5.8));
    dusk+=base*exp(-.69*abs(at.y-8.3))*(
       vec3(.79,.77,.71)*terrace+vec3(.7,.25,.04)*r);
    if(at.x< -382. && at.z< -220.){
      float wall=1.-smoothstep(.25,.7,roof);
      float palace=smoothstep(59.,68.,at.y)*(1.-smoothstep(84.,91.,at.y));
      float bastion=spotP(vec2(-429.,-607.),vec2(54.,65.));
      float choir=spotP(vec2(-759.,-487.),vec2(37.,42.));
      float west=spotP(vec2(-824.,-462.),vec2(21.,20.));
      float south=spotP(vec2(-783.,-457.),vec2(10.,10.));
      float church=spotP(vec2(-786.,-482.),vec2(96.,63.))*smoothstep(88.,109.,at.y);
      // Leave the choir roof dark. The pointed tops of the west towers
      // rise out of the flood and the south side is lit from below.
      vec3 structure=mix(unlit,dusk,wall);
      float reach=mix(1.,.126,choir);
      vec3 warm=vec3(1.,.485,.119);
      vec3 litStone=(sqrt(base)*.469+base*.62)*warm;
      float westShaft=smoothstep(91.,108.,at.y)*(1.-smoothstep(121.,143.,at.y));
      float shaft=smoothstep(92.,106.,at.y)*(1.-smoothstep(123.,161.,at.y));
      vec3 steeple=litStone*(.975*west*westShaft+.473*south*shaft);
      dusk=mix(dusk,structure*reach+unlit*.631+steeple,church);
      dusk=mix(dusk,unlit*1.62,bastion*.91);
      dusk=mix(dusk,unlit*1.2,(1.-wall)*palace*.92);
      // South-facing fronts of the east wing are interrupted by two
      // darker groups of trees, then a last warm patch before the tower.
      float east=smoothstep(-690.,-672.,at.x)*(1.-smoothstep(-460.,-444.,at.x));
      float shed=smoothstep(48.,59.,at.y)*(1.-smoothstep(81.6,86.,at.y));
      float below=1.-smoothstep(64.,78.,at.y);
      float eastShade=1.-smoothstep(-594.,-571.,at.x);
      float copse=spotP(vec2(-493.,-544.),vec2(11.,22.));
      float glow=spotP(vec2(-470.8,-553.45),vec2(10.8,11.6));
      float cones=pow(.5+.5*cos(.528*at.x-.243*at.z+1.44),5.);
      float occlusion=.27+.73*smoothstep(-615.,-547.,at.x);
      vec3 middle=dusk*mix(.858,.343,eastShade)*(1.-.8*copse);
      middle+=litStone*(.482*occlusion*cones*below+.064)*(1.-.85*copse);
      vec3 finish=litStone*(1.117+1.683*cones*below)+unlit;
      dusk=mix(dusk,mix(middle,finish,glow),east*wall*shed);
    }
    float plaster=spotP(vec2(-82.7,-271.9),vec2(8.15,5.26));
    dusk+=base*plaster*vec3(1.,.354,.151)*(.126+.567*exp(-.731*abs(at.y-6.732)));
    outgoingLight=mix(outgoingLight,dusk,bankLight.x);
  }
`
const uniforms = `
  uniform vec3 ridgeWeather;
  uniform vec4 towerLight;
  varying vec3 praguePosition;
  varying vec2 pragueCliffUv;
  uniform sampler2D quayMap;
  uniform float pragueNight;
  uniform vec2 bankLight;
  uniform float terraceExposure;
  uniform float treeRange;
  uniform bool bareCourt;
  uniform bool barePark;
  uniform bool pragueOriginal;
  uniform bool pragueOutlook;
  uniform sampler2D cityMap0, cityMap1, cityMap2, cityMap3, cityMap4, cityMap5;
  uniform sampler2D focus0, focus1, focus2, focus3, fineMap, replacement;

  // The long castle front faces south-east. Its floodlights run along
  // the lower terraces, not across the roof planes in the photo.
  float wallWashP(vec2 a,vec2 b,float width){
    vec2 d=b-a;
    vec2 p=praguePosition.xz-a;
    float t=clamp(dot(p,d)/dot(d,d),0.,1.);
    return 1.-smoothstep(width*.52,width,length(p-t*d));
  }
  float spotP(vec2 center, vec2 radius) {
    vec2 q = (praguePosition.xz-center)/radius;
    return 1.0 - smoothstep(.6, 1.4, dot(q,q));
  }
`

function nightLighting(wall, canopy, distant, building) {
  return `
    vec3 photograph = diffuseColor.rgb;
    float blue = pragueNight;
    // On the west-facing tower panorama the east walls are in shade.
    // The IPR atlas already contains direct sunlight from a different hour.
    vec3 baked = .52 * outgoingLight + photograph * mix(vec3(.55),vec3(.032,.048,.09),blue);
    if(towerLight.x==8.){
      vec3 towerShade=outgoingLight*.648+photograph*vec3(.188,.191,.208);
      baked=mix(baked,towerShade,towerLight.y);
    }
    outgoingLight = baked;
    ${canopy ? 'outgoingLight *= vec3(.96,1.,.93);' : ''}
    if (blue > .001) {
      vec3 flood = vec3(1.,.505,.151);
      vec2 courtWest = vec2(-965.,-348.);
      vec2 courtEast = vec2(-675.,-455.);
      vec2 whiteTower = vec2(-565.,-508.);
      float relief = 1.-.91*smoothstep(.18,.72,abs(inverseTransformDirection(normal,viewMatrix).y));
      ${building ? 'outgoingLight *= mix(1.,.24+.38*relief,blue);' : ''}
      float castle = max(wallWashP(courtWest,courtEast,73.),
                         wallWashP(courtEast,whiteTower,70.));
      castle = max(castle,wallWashP(whiteTower,vec2(-493.,-566.),55.));
      castle *= smoothstep(49.,72.,praguePosition.y)*(1.-smoothstep(88.,103.,praguePosition.y));
      float stone = smoothstep(.08,.48,photograph.g/max(.01,photograph.r));
      castle *= (.18+.82*stone)*relief;
      float bank = spotP(vec2(-107.,-180.),vec2(54.,26.))*
                   (1.-smoothstep(6.,11.,praguePosition.y));
      float steeples = spotP(vec2(-785.,-483.),vec2(90.,58.)) +
                       spotP(vec2(-591.,-164.),vec2(54.,39.)) +
                       spotP(vec2(789.,-136.),vec2(51.,32.)) +
                       spotP(vec2(630.,-59.),vec2(41.,32.)) +
                       spotP(vec2(147.,34.),vec2(25.,28.)) +
                       spotP(vec2(-316.,-72.),vec2(37.,26.));
      float onBridge = step(-311.,praguePosition.x)*step(praguePosition.x,145.)*
           (1.-smoothstep(7.,19.,abs(praguePosition.z-.21*praguePosition.x-2.0)));
      float terrace = spotP(vec2(-69.,-160.),vec2(13.,15.))*exp(-abs(praguePosition.y-7.3)*.45);
      // Juandev, Cross Square, February 2021. The ochre wash of the
      // Knights' church is warmer than the pediment of the Holy Saviour.
      float saraph = spotP(vec2(193.,11.),vec2(21.,15.));
      float salvator = spotP(vec2(224.7,26.8),vec2(14.,26.));
      float monastery = wallWashP(vec2(146.,4.),vec2(183.,12.),7.);
      float angleP = relief*smoothstep(7.,13.,praguePosition.y)*(1.-smoothstep(32.,42.,praguePosition.y));
      outgoingLight += (photograph+.183*sqrt(photograph))*blue*angleP*(
        vec3(1.,.607,.267)*(saraph*1.88+monastery*1.16)+
        vec3(1.,.858,.679)*salvator*mix(1.04,2.41,smoothstep(16.,23.,praguePosition.y)));
      float amount = .008 + castle*.69 + steeples*.98*relief + bank*.13 + terrace*.23;
      float rhythm = pow(abs(sin(praguePosition.x*.1036)),7.);
      amount += onBridge*(.06+.31*rhythm);
      outgoingLight += flood * photograph * amount * blue * ${canopy ? '.08' : '1.'};
      outgoingLight += flood * sqrt(photograph) * blue * castle * .245;
      ${wall ? `
        // Only emissive accents on contrasting dark panes in observed walls.
        float l = dot(photograph, vec3(.21,.72,.07));
        float area = dot(textureLod(map,vMapUv,1.75).rgb,vec3(.21,.72,.07));
        float pane = smoothstep(.045,.21,area-l)*(1.-smoothstep(.11,.22,l))*smoothstep(.01,.036,l);
        outgoingLight += vec3(1.,.485,.15)*pane*.28*blue*(1.-onBridge);
      ` : ''}
      ${distant ? `
        float lit = smoothstep(.46,.83,photograph.r);
        outgoingLight += vec3(.64,.39,.14)*lit*.23*blue;
      ` : ''}
    }
  `
}

export function material(key, atlas, textures, state) {
  if (key === 'obeliskCrown') return new THREE.MeshStandardMaterial({color:0xffcd53,emissive:0x726027,metalness:.31,roughness:.26,side:THREE.DoubleSide})
  if (key === 'finials') return new THREE.MeshStandardMaterial({color:0x6e5841,metalness:.56,roughness:.54,side:THREE.DoubleSide})
  const distant = key === 'distant'
  const wall = key.startsWith('wall')
  const canopy = key.startsWith('canopy')
  const outlook = key.startsWith('outlook')
  const scan = key.startsWith('survey') || key.startsWith('frontage') || key.startsWith('awning') || outlook
  const bridge = key === 'deck' || key === 'edge' || key === 'cap'
  const weir = key === 'weir'
  const stone = stoneMap(key,textures)
  const projected = !stone && !weir && !wall && !distant && !scan && !canopy && !bridge
  const map = stone || (bridge ? key === 'deck' ? textures.cobbles : textures.parapet
    : distant ? textures.horizon : weir || wall || scan || canopy ? textures[key] : null)
  const mat = new THREE.MeshLambertMaterial({ map: map || null, flatShading: true, side: THREE.DoubleSide })
  if (weir) {
    mat.transparent = true
    mat.depthWrite = false
    mat.forceSinglePass = true
  }
  mat.name = 'Prague · ' + key
  mat.customProgramCacheKey = () => 'prague-' + (wall ? 'facade' : key.startsWith('archFace') ? 'archFace' : key)
  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, {
      pragueNight: state.night,
      terraceExposure:state.terraceExposure||{value:0},
      bankLight: state.bank||{value:new THREE.Vector2()},
      ridgeWeather: state.ridgeLight,
      towerLight: state.plateLight,
      treeRange: state.treeRange,
      barePark: state.barePark||{value:false},
      bareCourt: state.bareCourt||{value:false},
      pragueOriginal: state.original,
      pragueOutlook: state.outlook,
      cityMap0: { value: textures.map0 },
      cityMap1: { value: textures.map1 },
      cityMap2: { value: textures.map2 },
      cityMap3: { value: textures.map3 },
      cityMap4: { value: textures.map4 },
      cityMap5: { value: textures.map5 },
      focus0: { value: textures.focus0 },
      focus1: { value: textures.focus1 },
      focus2: { value: textures.focus2 },
      focus3: { value: textures.focus3 },
      fineMap: { value: textures.detail },
      quayMap: { value: textures.quay || textures.detail },
      replacement: { value: state.mask },
    })
    shader.vertexShader = 'varying vec3 praguePosition; varying vec2 pragueCliffUv;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\npraguePosition = position; pragueCliffUv = uv;')
    shader.fragmentShader = uniforms + shader.fragmentShader.replace('#include <opaque_fragment>',
      nightLighting(wall, canopy, distant, wall || scan || key === 'roofs') +
      (wall || scan || key==='roofs' ? hillLight : '')+bankGrade+'\n#include <opaque_fragment>')
    if (projected) shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', mapShader(atlas,key === 'terrain'))
    if (canopy) shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      // Near tree crowns are represented by measured foliage samples only.
      // Fade the coarse scan into that silhouette towards the far skyline.
      float d = distance(cameraPosition, praguePosition);
      if(d<treeRange)discard;
      if(barePark&&all(lessThan(abs(praguePosition.xz-vec2(-34.,-282.)),vec2(34.,56.))))discard;
      if(bareCourt&&all(lessThan(abs(praguePosition.xz-vec2(-97.,-171.)),vec2(5.2,5.2))))discard;
      if(bankLight.x>.1&&abs(praguePosition.x+56.)<26.&&abs(praguePosition.z+215.)<17.)discard;
      vec3 cell = floor(praguePosition * 22.);
      float stipple = fract(52.982 * fract(dot(cell,vec3(.0671,.0362,.0058))));
      if (stipple > smoothstep(treeRange,2.*treeRange,d)) discard;
      #include <map_fragment>
    `)
    if (wall) shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      // Recover shadow detail on the pale facade facing the river, retaining
      // the original positions of all four rows of windows and pilasters.
      vec2 bankPixel = (praguePosition.xz-vec2(-78.76,-232.33));
      if(abs(bankPixel.x+.0214*bankPixel.y)<.26 && abs(bankPixel.y)<24.63 && praguePosition.y<22.44){
        vec3 prior = diffuseColor.rgb;
        float baseLuminance = dot(textureLod(map,vMapUv,4.1).rgb,vec3(.21,.72,.07));
        vec3 restored = clamp(prior + .85*(prior-vec3(baseLuminance)),0.,1.);
        diffuseColor.rgb = mix(prior,restored,.88)*.68;
      }
    `)
    if (wall) gableSurface(shader,textures.gable)
    if (stone) applyStone(shader,key,textures)
    if (bridge) {
      const surface = key === 'deck' ? `
        // UV follows the physical length of the curved bridge. Keep the
        // six-course bands on the crossing only, outside the flared ramps
        // and the two side terraces of the seventh pier.
        float crossRoad = (vMapUv.y-.5)*16.;
        float distAcross = abs(crossRoad);
        float station = vMapUv.x*560.;
        vec2 p = vec2(crossRoad/9.216+.5,-station/4.32);
        vec2 gx = dFdx(p), gy = dFdy(p);
        vec3 stone = textureGrad(map,p,gx,gy).rgb;
        float band = smoothstep(2.52,2.68,distAcross)*(1.-smoothstep(3.34,3.51,distAcross));
        float mainDeck = smoothstep(-318.,-303.,praguePosition.x)*(1.-smoothstep(138.,147.,praguePosition.x));
        float offRoad = max(smoothstep(4.65,5.75,distAcross),band*(1.-mainDeck));
        if (offRoad>.001){
          // Same recorded fan pitch as the centre, continued into the bays.
          float centre = mod(crossRoad+1.4175,2.835)-1.4175;
          vec3 fan = textureGrad(map,vec2(centre/9.216+.5,p.y),gx,gy).rgb;
          stone = mix(stone,fan,offRoad);
        }
        diffuseColor.rgb *= stone * (1.-.13*smoothstep(3.75,4.48,distAcross)*mainDeck);
      ` : key === 'edge' ? `
        vec2 p = vec2(vMapUv.x*512./2.33,1.-(vMapUv.y-.25)*2./1.10);
        diffuseColor.rgb *= texture2D(map,p).rgb*.92;
      ` : `
        vec2 p = vec2(vMapUv.x*512./2.33,abs(vMapUv.y-.5)*14.);
        diffuseColor.rgb *= texture2D(map,p).rgb*1.38;
      `
      shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', surface)
    }
    if (outlook || distant) {
      const station = state.station
      let crop = distant ? 'if(abs(praguePosition.x)<1280. && abs(praguePosition.z)<800.) discard;' : ''
      if (distant) {
        shader.uniforms.sightMatrix=state.sightMatrix
        shader.uniforms.sightActive=state.sight
        shader.fragmentShader='uniform mat4 sightMatrix; uniform bool sightActive;\n'+shader.fragmentShader
        crop+=`
          if(sightActive){
            vec3 sheet=(sightMatrix*vec4(praguePosition,1.)).xyz;
            if(sheet.z>900. && sheet.z<4930. && abs(sheet.x/sheet.z-.5)<.49)discard;
          }
        `
      }
      if (station) {
        const eye = new THREE.Vector3().fromArray(station.p)
        const fwd = new THREE.Vector3().fromArray(station.look).sub(eye).normalize()
        const up = new THREE.Vector3().fromArray(station.up)
        const right = fwd.clone().cross(up).normalize()
        const v = a => 'vec3(' + a.toArray().map(x=>x.toFixed(7)).join(',') + ')'
        const angle = Math.tan(station.fov*Math.PI/360)
        crop += `
          if (pragueOutlook) {
            vec3 delta = praguePosition - ${v(eye)};
            float ahead = dot(delta,${v(fwd)});
            bool south = praguePosition.z>799.99 && ahead>0. &&
              abs(dot(delta,${v(right)})) < ahead*${(angle*2.13).toFixed(7)} &&
              abs(dot(delta,${v(up)})) < ahead*${(angle*1.18).toFixed(7)};
            if (${distant ? '' : '!'}south) discard;
          }
        `
      }
      const treatment = outlook ? `
        vec3 c = diffuseColor.rgb;
        float terra = smoothstep(.042,.22,c.r-c.g)*smoothstep(.02,.15,c.g-c.b);
        c *= mix(vec3(.89),vec3(.90,.51,.63),terra);
        diffuseColor.rgb = c;
      ` : ''
      shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>',
        crop+'\n#include <map_fragment>\n'+treatment)
    }
  }
  return mat
}
