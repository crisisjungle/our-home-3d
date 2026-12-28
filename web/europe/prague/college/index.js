import * as T from 'three'
import {masonry} from '../vitus/mesh.js'
import {sheets,tone,counts} from './grid.js'
import {palace} from './palace.js'
import {attachOverhang} from './roof.js'
import {shops} from './shops.js'
import {eagle} from './eagle.js'
import face from './gromling.webp'
import side from './returns.webp'
import door from './portal.webp'
import attic from './parapet.webp'
export {maskCollege} from './grid.js'

// Join the setback faces to the existing roof edge. The first two
// corners meet neighbouring IPR buildings. Do not alter the surveys.
function seams(b){
 const edges={
   W:[[-558.25,22.98,-141.70],[-547.85,22.98,-141.10]],
   L:[[-547.85,22.98,-141.10],[-544.35,22.97,-151.5]],
   S:[[-544.35,22.97,-151.5],[-531.20,23.43,-144.6]],
   E:[[-531.20,23.43,-144.6],[-518.35,22.97,-167.55]],
   N:[[-518.35,22.97,-167.55],[-538.95,22.62,-179.45]],
 }
 for(const [k,[a,c]]of Object.entries(edges)){
   const f=sheets[k],base=k==='L'||k==='W'?22.751:22.299
   const p=f.line(0,base),q=f.line(f.line.w,base)
   b.face('stone',p,q,c,a,tone.carve)
   for(const [m,n] of [[a,p],[c,q]]){
     const bottom=v=>[v[0],10.77,v[2]]
     if((k==='W'&&m===a)||(k==='N'&&m===c)){
       const x=k==='W'?62:1054
       b.face(f.key,m,n,bottom(n),bottom(m),.94,
          [[x-16,283],[x,284],[x,818],[x-16,818]].map(q=>f.uv(...q)))
     }
   }
 }
 // A narrow infill closes the shortened party wall on both sides
 // at the IPR party-wall apex under the eaves of 4 and 5.
 const f=sheets.S,p=f(f.left,265),r=[-544.50,25.37,-155.15]
 b.face(f.key,p,r,[r[0],10.77,r[2]],[p[0],10.77,p[2]],.78,
   [[52,263],[66,164],[66,800],[52,800]].map(q=>f.uv(...q)))
 b.face('stone',p,r,edges.S[0],null,tone.carve)
}

export function streetGeometry(materials){
 const group=new T.Group()
 group.name='Grömlingovský palác 5/28 · Dům U Bílého orla 4/27'
 const b=masonry(group,materials)
 seams(b)
 palace(b)
 shops(b)
 eagle(b)
 b.finish()
 for(const m of group.children){
   m.name=m.name.replace('Vitus','Malostranské náměstí 5/28 + 4/27')
   m.castShadow=m.receiveShadow=true
 }
 return group
}

// The old night exposure has a strong amber wash near the street lamp.
// Apply it to the actual plaster, never to the outstanding shop logos.
// The first, third, fourth and fifth east arches are lit in Mikuláš night 1.
function finish(key,map,night,plateLight){
 const mat=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide})
 mat.customProgramCacheKey=()=>'Grömling.'+key
 mat.onBeforeCompile=shader=>{
   shader.uniforms.uCollegeNight=night
   shader.uniforms.plateLight=plateLight
   shader.vertexShader='varying vec3 vCollege;\n'+shader.vertexShader.replace(
     '#include <begin_vertex>','#include <begin_vertex>\nvCollege=position;')
   let pane=''
   if(key==='shop')pane=`
     vec2 texel=vMapUv*vec2(2048.,1472.)/1.75;
     float u=texel.x;
     float v=texel.y;
     vec3 bulb=u<249.?vec3(3.2,2.873,3.68):
       u<452.?vec3(.012,.002,.001):u<670.?vec3(.93,.382,.168):
       u<933.?vec3(2.54,1.868,.798):vec3(2.823,1.32,.386);
     float center=u<249.?170.:u<452.?387.:u<670.?600.:u<933.?801.:1002.;
     float x=abs(u-center);
     float paneWidth=u<249.?48.:u<452.?44.:u<670.?46.:u<933.?41.:43.;
     float pane=1.-smoothstep(paneWidth-8.,paneWidth-2.,x);
     float head=smoothstep(695.,719.,v);
     float base=1.-smoothstep(763.,804.,v);
     float grid=(.066+.934*smoothstep(.31,1.43,x))*(.23+.77*smoothstep(.49,1.76,abs(v-753.)));
     float details=clamp(.158+.968*sqrt(8.*diffuseColor.r),.12,1.51);
     float transom=.019+.192*sqrt(diffuseColor.g);
     float glass=mix(transom,(.18+.817*base)*grid*details,head);
     outgoingLight+=bulb*(.057+.943*pane)*glass*uCollegeNight;
     `
   if(key==='cafe')pane=`
     vec3 fromDoor=p-vec3(-546.810,13.204,-146.98);
     float cafeGlass=1.-smoothstep(.8,1.17,length(fromDoor.xz));
     float cafeMark=smoothstep(.024,.093,diffuseColor.g);
     outgoingLight+=mix(vec3(.012,.003,.001),vec3(.042,.061,.105)*(.39+cafeMark),cafeGlass)*uCollegeNight;
   `
   if(key==='returns'||key==='gromling'||key==='parapet')pane=`
     // Two illuminated panes in the night exposure. Use scene position
     // so a reflection copied into an unseen bay never generates a lamp.
     vec3 fromLeft=(p-vec3(-546.97,21.21,-146.84))*vec3(4.2,2.16,2.4);
     vec3 fromEast=(p-vec3(-529.56,16.68,-149.13))*vec3(2.6,2.15,2.14);
     vec3 fromAttic=(p-vec3(-523.22,24.53,-160.98))*vec3(3.66,3.43,2.94);
     float room=1.69*exp(-dot(fromLeft,fromLeft))+.86*exp(-dot(fromEast,fromEast))
        +.47*exp(-dot(fromAttic,fromAttic));
     outgoingLight+=vec3(1.3,.73,.326)*room*uCollegeNight;
   `
   if(key==='lamp')pane='outgoingLight+=vec3(2.78,1.71,.732)*uCollegeNight;'
   if(key==='portal')pane=`
     vec2 pDoor=vMapUv*vec2(1920.,2136.);
     float transom=smoothstep(399.,459.,pDoor.y)*(1.-smoothstep(895.,956.,pDoor.y));
     float pattern=smoothstep(.16,.52,diffuseColor.r);
     outgoingLight+=vec3(.655,.279,.049)*transom*pattern*uCollegeNight;
   `
   shader.fragmentShader='varying vec3 vCollege; uniform float uCollegeNight;uniform vec4 plateLight;\n'+
     shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 p=vCollege;
     vec3 delta=(p-vec3(-527.47,20.76,-152.78))*vec3(.224,.251,.216);
     float lamp=exp(-dot(delta,delta));
     vec3 corner=(p-vec3(-553.64,16.82,-141.98))*vec3(.144,.201,.245);
     float nearLamp=exp(-dot(corner,corner));
     vec3 glow=vec3(.947,.341,.075)+lamp*vec3(2.08,.854,.203)+nearLamp*vec3(2.43,1.105,.187);
     vec3 sun=.28*outgoingLight+.761*diffuseColor.rgb;
     vec3 amber=.17*outgoingLight+glow*diffuseColor.rgb;
     // Match the lower E and N plaster to the overcast G16 attic.
     // Neither the adjacent 4/27 faces nor the shopfronts share this wash.
     ${key==='parapet'?'amber*=.582;':key==='gromling'?
        'sun*=mix(vec3(1.),vec3(1.55,1.73,1.432),smoothstep(14.55,15.3,p.y));':key==='returns'?
        'if(vMapUv.x>.4&&vMapUv.y<.452)sun*=mix(vec3(1.),vec3(1.175,1.44,1.58),smoothstep(14.55,15.3,p.y));':''}
     // The August plate resolves the south restaurant front in full
     // sun. For the opposite morning exposure use the north parapet.
     if(plateLight.x==2.||plateLight.x==1.){
       vec3 d=diffuseColor.rgb;
       float side=plateLight.x==2.?smoothstep(-145.8,-142.65,p.z):1.;
       vec3 beam=plateLight.x==2.?vec3(2.22,1.981,1.866):vec3(2.1,1.967,1.688);
       vec3 plaster=d*(plateLight.x==2.?.721:1.29)+reflectedLight.directDiffuse*beam;
       sun=mix(sun,plaster,plateLight.y*side);
     }
     outgoingLight=mix(sun,amber,uCollegeNight);
     ${pane}
     #include <opaque_fragment>`)
 }
 return mat
}

export async function college(group,meshes,header,state){
 const replaced=counts(header)
 if(!replaced)throw Error('Run maskCollege before building the street')
 const loader=new T.TextureLoader()
 const [main,other,portal,parapet]=await Promise.all([face,side,door,attic].map(url=>loader.loadAsync(url)))
 for(const m of [main,other,portal,parapet]){
   m.colorSpace=T.SRGBColorSpace
   m.flipY=false
   m.anisotropy=12
 }
 const materials={}
 for(const [key,map]of Object.entries({gromling:main,returns:other,shop:main,cafe:other,portal,parapet,lamp:null,stone:null})){
   materials[key]=finish(key,map,state.night,state.plateLight)
 }
 for(const key of ['gromling','returns','portal','parapet']){
   const m=materials[key]
   m.addEventListener('dispose',()=>m.map.dispose())
 }
 attachOverhang(group,meshes,header)
 const street=streetGeometry(materials)
 street.userData.replaced=replaced
 group.add(street)
}
